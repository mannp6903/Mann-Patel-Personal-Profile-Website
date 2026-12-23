"""Shared modelling for the film on Home (docs/48-film.md). Every model is made here from numbers, with Blender's Python
module (pip install bpy): lofts, lathes and bevelled boxes, then ambient occlusion baked into the vertices, then packed
into one small gzip file the site reads (src/film/mesh.ts).

    python tools/film/<model>.py            writes src/assets/film/<model>.bin
"""
import bpy, bmesh, gzip, json, math, struct, sys
import numpy as np
from pathlib import Path

OUT = Path(__file__).resolve().parents[2] / 'src' / 'assets' / 'film'
TAU = math.tau


def reset():
    bpy.ops.wm.read_factory_settings(use_empty=True)


def mesh(name, verts, faces, smooth=True, uvs=None, mat=None):
    """A mesh from points and faces. uvs: one (u, v) per vertex. mat: the name of the material the site gives it."""
    me = bpy.data.meshes.new(name)
    me.from_pydata([tuple(map(float, v)) for v in verts], [], [tuple(map(int, f)) for f in faces])
    if uvs is not None:
        layer = me.uv_layers.new(name='uv')
        for l in me.loops:
            layer.data[l.index].uv = tuple(uvs[l.vertex_index])
    ob = bpy.data.objects.new(name, me)
    bpy.context.collection.objects.link(ob)
    ob['mat'] = mat or name
    if smooth:
        me.shade_smooth()
    return ob


def loft(name, rings, closed=True, caps=(True, True), uv=False, **k):
    """Skin over rings of the same number of points (each ring an N×3 array)."""
    rings = [np.asarray(r, float) for r in rings]
    n = len(rings[0]); m = len(rings)
    wrap = closed and uv
    if wrap:  # the seam needs its own column, so a picture can go all the way round
        rings = [np.vstack([r, r[:1]]) for r in rings]; n += 1
    v = np.vstack(rings); f = []
    cols = n if (closed and not wrap) else n - 1
    for i in range(m - 1):
        for j in range(cols):
            a, b = i * n + j, i * n + (j + 1) % n
            f.append((a, b, b + n, a + n))
    if caps[0]: f.append(tuple(reversed(range(n - (1 if wrap else 0)))))
    if caps[1]: f.append(tuple((m - 1) * n + j for j in range(n - (1 if wrap else 0))))
    uvs = None
    if uv:
        uvs = [(i / (m - 1), j / (n - 1)) for i in range(m) for j in range(n)]
    ob = mesh(name, v, f, uvs=uvs, **k)
    if all(caps) and closed:  # a closed shape: its outside faces out, whichever way the rings ran
        bm = bmesh.new(); bm.from_mesh(ob.data); vol = bm.calc_volume(signed=True)
        if vol < 0: bmesh.ops.reverse_faces(bm, faces=bm.faces)
        bm.to_mesh(ob.data); bm.free()
    return ob


def lathe(name, profile, seg=64, axis='z', **k):
    """Turns a profile [(radius, height), …] round an axis."""
    rings = []
    for r, h in profile:
        a = np.linspace(0, TAU, seg, endpoint=False); c, s = r * np.cos(a), r * np.sin(a); z = np.full(seg, h)
        rings.append(np.column_stack({'z': (c, s, z), 'x': (z, c, s), 'y': (s, z, c)}[axis]))
    return loft(name, rings, **k)


def smooth_profile(points, steps=8):
    """A Catmull-Rom curve through the points, so a few numbers give a flowing outline."""
    p = np.asarray(points, float); p = np.vstack([2 * p[0] - p[1], p, 2 * p[-1] - p[-2]]); out = []
    for i in range(1, len(p) - 2):
        for t in np.linspace(0, 1, steps, endpoint=False):
            a, b, c, d = p[i - 1:i + 3]
            out.append(0.5 * (2 * b + (c - a) * t + (2 * a - 5 * b + 4 * c - d) * t * t + (3 * b - a - 3 * c + d) * t ** 3))
    out.append(p[-2])
    return np.array(out)


def box(name, size, at=(0, 0, 0), bevel=0.05, seg=4, rot=(0, 0, 0), **k):
    """A box with rounded edges."""
    bm = bmesh.new(); bmesh.ops.create_cube(bm, size=1)
    bmesh.ops.scale(bm, vec=size, verts=bm.verts)
    if bevel:
        bmesh.ops.bevel(bm, geom=bm.edges[:], offset=bevel, segments=seg, profile=0.5, affect='EDGES', clamp_overlap=True)
    me = bpy.data.meshes.new(name); bm.to_mesh(me); bm.free()
    ob = bpy.data.objects.new(name, me); bpy.context.collection.objects.link(ob)
    ob.location = at; ob.rotation_euler = rot; ob['mat'] = k.get('mat', name)
    finish(ob)
    return ob


def rounded(w, h, r, seg=10):
    """The outline of a rounded rectangle, anticlockwise."""
    out = []
    for cx, cy, a0 in ((w / 2 - r, h / 2 - r, 0), (-w / 2 + r, h / 2 - r, .25), (-w / 2 + r, -h / 2 + r, .5), (w / 2 - r, -h / 2 + r, .75)):
        for t in np.linspace(0, .25, seg + 1):
            out.append((cx + r * math.cos((a0 + t) * TAU), cy + r * math.sin((a0 + t) * TAU)))
    return np.array(out)


def slab(name, outline, depth, bevel=0.05, seg=5, uv=None, **k):
    """A flat shape with thickness (along z) and rounded edges: the outline shrinks as it reaches each face."""
    o = np.asarray(outline, float); prev, nxt = np.roll(o, 1, 0), np.roll(o, -1, 0)
    t = nxt - prev; t /= np.linalg.norm(t, axis=1)[:, None]; nrm = np.column_stack([t[:, 1], -t[:, 0]])
    rings = []
    for i in range(seg + 1):
        a = i / seg * math.pi / 2; rings.append((bevel * (1 - math.sin(a)), -depth / 2 + bevel * (1 - math.cos(a))))
    prof = rings + [(d, -z) for d, z in reversed(rings)]
    return loft(name, [np.column_stack([o - nrm * d, np.full(len(o), z)]) for d, z in prof], **k)


def solid(ch, body, DEEP, R, arc=13):
    """A flat shape (shapely) with thickness: drawn in by R, then swept with a ball of that size, so every outer corner is
    round and every inner one crisp. Stands up, facing -y, centred on x."""
    from mathutils import Vector
    from mathutils.geometry import tessellate_polygon
    from shapely.geometry.polygon import orient
    lo, _, hi, _ = body.bounds; core = body.buffer(-R, join_style='mitre', mitre_limit=20).simplify(.0012); mid = (lo + hi) / 2
    V, N, F = [], [], []; steps = 7 if R > .07 else 5; phi = np.linspace(0, math.pi / 2, steps); rise = DEEP / 2 - R
    if core.is_empty: raise SystemExit(f'{ch} is too thin for R')
    for poly in getattr(core, 'geoms', [core]):
        poly = orient(poly, 1.0); rings = [np.array(r.coords)[:-1] for r in (poly.exterior, *poly.interiors)]
        for p in rings:
            d = np.roll(p, -1, 0) - p; d /= np.linalg.norm(d, axis=1)[:, None]; n = np.column_stack([d[:, 1], -d[:, 0]]); cols = []
            for i in range(len(p)):
                a, b = n[i - 1], n[i]; turn = math.atan2(a[0] * b[1] - a[1] * b[0], a @ b)
                if turn > math.radians(20):
                    k = max(2, round(turn / math.radians(arc)))
                    for t in np.linspace(0, turn, k + 1): c, s = math.cos(t), math.sin(t); q = np.array([a[0] * c - a[1] * s, a[0] * s + a[1] * c]); cols.append((p[i], q, q))
                else:
                    m = (a + b) / (1 + a @ b)
                    if turn < -math.radians(20): cols += [(p[i], m, a), None, (p[i], m, b)]  # an inner corner: a clean line
                    else: cols.append((p[i], m, (a + b) / np.linalg.norm(a + b)))
            base = len(V); real = [c for c in cols if c is not None]; cut = set(); j = 0
            for c in cols:
                if c is None: cut.add(j - 1)
                else: j += 1
            prof = [(math.cos(f), rise + R * math.sin(f), math.sin(f)) for f in phi[::-1]] + [(math.cos(f), -rise - R * math.sin(f), -math.sin(f)) for f in phi]
            for v, m, q in real:
                for c, z, nz in prof: V.append((*(v + m * R * c), z)); N.append((*(q * c), nz))
            L = len(prof); K = len(real)
            for i in range(K):
                if i in cut: continue
                a, b = base + i * L, base + (i + 1) % K * L
                for t in range(L - 1): F += [(a + t, a + t + 1, b + t + 1), (a + t, b + t + 1, b + t)]
        tri = tessellate_polygon([[Vector((*q, 0)) for q in r] for r in rings]); flat = np.vstack(rings)
        for sgn in (1, -1):
            base = len(V); V += [(*q, sgn * DEEP / 2) for q in flat]; N += [(0, 0, sgn)] * len(flat)
            for t in tri:
                x, y, z = (flat[i] for i in t); up = (y[0] - x[0]) * (z[1] - x[1]) - (y[1] - x[1]) * (z[0] - x[0]) > 0; F.append(tuple(base + i for i in (t if up == (sgn > 0) else t[::-1])))
    V, N = np.array(V), np.array(N); V[:, 0] -= mid
    ob = mesh(ch, np.column_stack([V[:, 0], -V[:, 2], V[:, 1]]), F); ob.data.normals_split_custom_set_from_vertices(np.column_stack([N[:, 0], -N[:, 2], N[:, 1]]))
    return ob, lo, hi


def finish(ob, angle=35):
    """Smooth shading that keeps real corners sharp, with flat faces staying flat."""
    bpy.context.view_layer.objects.active = ob
    for o in bpy.context.selected_objects: o.select_set(False)
    ob.select_set(True)
    ob.data.shade_smooth()
    m = ob.modifiers.new('n', 'WEIGHTED_NORMAL'); m.keep_sharp = True; m.weight = 80
    ob.data.set_sharp_from_angle(angle=math.radians(angle))
    return ob


def dice(ob, step):
    """Cuts big flat faces into squares, so the shade kept in the points has somewhere to sit."""
    bm = bmesh.new(); bm.from_mesh(ob.data)
    for ax in range(3):
        c = [v.co[ax] for v in bm.verts]; lo, hi = min(c), max(c); n = int((hi - lo) / step)
        for i in range(1, n + 1):
            p = [0, 0, 0]; q = [0, 0, 0]; p[ax] = lo + (hi - lo) * i / (n + 1); q[ax] = 1
            bmesh.ops.bisect_plane(bm, geom=bm.verts[:] + bm.edges[:] + bm.faces[:], plane_co=p, plane_no=q, dist=1e-5)
    bm.to_mesh(ob.data); bm.free()
    return ob


def tube(name, path, r, seg=16, **k):
    """A round tube along a path; r may be one number or one per point."""
    p = np.asarray(path, float); t = np.gradient(p, axis=0); t /= np.linalg.norm(t, axis=1)[:, None]
    up = np.array([0, 0, 1.0]); n = np.cross(t[0], up) if abs(t[0] @ up) < .95 else np.cross(t[0], [0, 1.0, 0]); n /= np.linalg.norm(n); rings = []
    a = np.linspace(0, TAU, seg, endpoint=False); rr = np.broadcast_to(r, len(p))
    for i in range(len(p)):
        n = n - t[i] * (n @ t[i]); n /= np.linalg.norm(n); b = np.cross(t[i], n)
        rings.append(p[i] + rr[i] * (np.cos(a)[:, None] * n + np.sin(a)[:, None] * b))
    return loft(name, rings, **k)


def move(ob, at=(0, 0, 0), rot=(0, 0, 0), scale=(1, 1, 1)):
    ob.location = at; ob.rotation_euler = rot; ob.scale = scale if hasattr(scale, '__len__') else (scale,) * 3
    return ob


def apply_all():
    bpy.ops.object.select_all(action='SELECT')
    bpy.context.view_layer.objects.active = bpy.context.selected_objects[0]
    bpy.ops.object.convert(target='MESH')
    bpy.ops.object.transform_apply(location=True, rotation=True, scale=True)


def bake_ao(samples=48, distance=1.2, floor=None):
    """How much open sky each point sees, kept in the vertices: soft shade in every crease without a texture."""
    sc = bpy.context.scene; sc.render.engine = 'CYCLES'; sc.cycles.device = 'CPU'; sc.cycles.samples = samples
    if sc.world is None: sc.world = bpy.data.worlds.new('w')
    sc.world.light_settings.distance = distance
    plane = None
    if floor is not None:
        bpy.ops.mesh.primitive_plane_add(size=200, location=(0, 0, floor)); plane = bpy.context.object; plane['mat'] = '_'
    obs = [o for o in bpy.data.objects if o.type == 'MESH' and o is not plane]
    m = bpy.data.materials.new('bake')
    for o in obs:
        o.data.materials.clear(); o.data.materials.append(m)
        if 'ao' not in o.data.color_attributes: o.data.color_attributes.new('ao', 'FLOAT_COLOR', 'POINT')
        o.data.color_attributes.active_color = o.data.color_attributes['ao']
    for o in obs:
        bpy.ops.object.select_all(action='DESELECT'); o.select_set(True); bpy.context.view_layer.objects.active = o
        bpy.ops.object.bake(type='AO', target='VERTEX_COLORS')
    if plane: bpy.data.objects.remove(plane)


def pack(name, extra=None):
    """Everything in the scene, joined by material, in one gzip file: a JSON head, then the numbers. z-up becomes y-up."""
    groups = {}
    for o in bpy.data.objects:
        if o.type != 'MESH' or o['mat'] == '_': continue
        me = o.data; me.calc_loop_triangles(); n = len(me.loops)
        co = np.empty(len(me.vertices) * 3, np.float32); me.vertices.foreach_get('co', co); co = co.reshape(-1, 3)
        li = np.empty(n, np.int32); me.loops.foreach_get('vertex_index', li)
        no = np.empty(n * 3, np.float32); me.corner_normals.foreach_get('vector', no); no = no.reshape(-1, 3)
        uv = np.zeros((n, 2), np.float32)
        if me.uv_layers: b = np.empty(n * 2, np.float32); me.uv_layers[0].data.foreach_get('uv', b); uv = b.reshape(-1, 2)
        ao = np.ones(len(me.vertices), np.float32)
        if 'ao' in me.color_attributes:
            c = np.empty(len(me.vertices) * 4, np.float32); me.color_attributes['ao'].data.foreach_get('color', c); ao = c.reshape(-1, 4)[:, 0]
        tri = np.empty(len(me.loop_triangles) * 3, np.int32); me.loop_triangles.foreach_get('loops', tri)
        pos = co[li]; pos = np.column_stack([pos[:, 0], pos[:, 2], -pos[:, 1]]); no = np.column_stack([no[:, 0], no[:, 2], -no[:, 1]])
        g = groups.setdefault(o['mat'], []); g.append((pos, no, uv, ao[li], tri))
    head, blobs, at = [], [], 0
    total_v = total_t = 0
    for mat, gs in groups.items():
        base = 0; P, N, U, A, T = [], [], [], [], []
        for p, n, u, a, t in gs: P.append(p); N.append(n); U.append(u); A.append(a); T.append(t + base); base += len(p)
        p, n, u, a, t = map(np.concatenate, (P, N, U, A, T))
        lo, hi = p.min(0), p.max(0); span = np.maximum(hi - lo, 1e-6); ulo, uhi = u.min(0), u.max(0); us = np.maximum(uhi - ulo, 1e-6)
        q = np.round((p - lo) / span * 65535).astype(np.uint16); qn = np.round(np.clip(n, -1, 1) * 127).astype(np.int8)
        qa = np.round(np.clip(a, 0, 1) * 127).astype(np.int8); qu = np.round((u - ulo) / us * 65535).astype(np.uint16)
        rec = np.column_stack([q, qu]).astype(np.uint16); key = np.concatenate([rec.view(np.uint8).reshape(len(q), 10), np.column_stack([qn, qa]).view(np.uint8).reshape(len(q), 4)], 1)
        _, idx, inv = np.unique(key, axis=0, return_index=True, return_inverse=True); inv = inv.reshape(-1)
        order = np.argsort(idx); rank = np.empty_like(order); rank[order] = np.arange(len(order)); idx = idx[order]; tri = rank[inv][t].astype(np.uint32)
        parts = [q[idx].tobytes() + b'\0' * (-len(q[idx].tobytes()) % 4), np.column_stack([qn, qa])[idx].astype(np.int8).tobytes(), qu[idx].tobytes(), (tri.astype(np.uint16) if len(idx) < 65536 else tri).tobytes()]
        off = []
        for b in parts:
            b += b'\0' * (-len(b) % 4); off.append(at); blobs.append(b); at += len(b)
        head.append(dict(m=mat, v=len(idx), i=len(tri), o=off, lo=[round(float(x), 5) for x in lo], s=[round(float(x), 5) for x in span], u=[round(float(x), 5) for x in (*ulo, *us)]))
        total_v += len(idx); total_t += len(tri) // 3
    h = json.dumps(dict(parts=head, **(extra or {})), separators=(',', ':')).encode(); h += b' ' * (-len(h) % 4)
    raw = struct.pack('<I', len(h)) + h + b''.join(blobs)
    OUT.mkdir(parents=True, exist_ok=True); f = OUT / f'{name}.bin'; f.write_bytes(gzip.compress(raw, 9, mtime=0))
    print(f'{name}: {total_v} points, {total_t} triangles, {f.stat().st_size / 1024:.0f} KB, parts {[(g["m"], g["i"] // 3) for g in head]}')
