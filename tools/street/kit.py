"""The modelling kit for the street (tools/street/README.md): small primitives that collect into layers.

Every face carries: colour (its own, before light), a glow (which light group it belongs to, how strong) and a
surface kind (plain, brick, snow, tint...), so the browser's one shader can draw the whole street.
Units are metres. X runs along the street, Y away from the viewer, Z up. Shop fronts stand on y = 0.
"""
import math, random
import bpy, bmesh
from mathutils import Vector, Matrix, noise

PLAIN, BRICK, SNOW, TINT, WOOD, GLASS, METAL, PANE, CLOTH = range(9)
# Light groups, in the order the browser reads them.
SKY, SUN, STREET, ROOF, KRISH, NEST, SAMP, STUDIO, YOURS = range(9)


def lin(h):
    """'#rrggbb' to linear RGB."""
    h = h.lstrip('#')
    out = []
    for i in (0, 2, 4):
        c = int(h[i:i + 2], 16) / 255
        out.append(c / 12.92 if c <= 0.04045 else ((c + 0.055) / 1.055) ** 2.4)
    return tuple(out)


WHITE = lin('#eef2fa')


class Layer:
    """Collects triangles for one exported mesh."""

    def __init__(self, name, origin=(0, 0, 0)):
        self.name, self.origin = name, origin
        self.v, self.f, self.col, self.emi, self.mat, self.smooth = [], [], [], [], [], []

    def add(self, bm, col, emi=(0, 0.0), mat=PLAIN, snow=False, smooth=None, m=None):
        if m is not None:
            bm.transform(m)
        bm.normal_update()
        bm.verts.index_update()
        base = len(self.v)
        self.v.extend(v.co.copy() for v in bm.verts)
        for f in bm.faces:
            self.f.append([base + v.index for v in f.verts])
            c = col(f) if callable(col) else col
            k = mat
            if snow and f.normal.z > 0.55:
                c, k = WHITE, SNOW
            self.col.append(c)
            self.emi.append(emi)
            self.mat.append(k)
            self.smooth.append(True if smooth is None else smooth)
        bm.free()

    def mesh(self):
        me = bpy.data.meshes.new(self.name)
        me.from_pydata([tuple(v) for v in self.v], [], self.f)
        ca = me.color_attributes.new('Col', 'FLOAT_COLOR', 'CORNER')
        eg = me.attributes.new('emi', 'FLOAT', 'FACE')
        es = me.attributes.new('emis', 'FLOAT', 'FACE')
        mk = me.attributes.new('kind', 'INT', 'FACE')
        for p in me.polygons:
            c = self.col[p.index]
            for li in p.loop_indices:
                ca.data[li].color = (*c, 1)
            p.use_smooth = self.smooth[p.index]
        eg.data.foreach_set('value', [float(e[0]) for e in self.emi])
        es.data.foreach_set('value', [float(e[1]) for e in self.emi])
        mk.data.foreach_set('value', self.mat)
        me.set_sharp_from_angle(angle=math.radians(38))
        ob = bpy.data.objects.new(self.name, me)
        ob.location = self.origin
        bpy.context.scene.collection.objects.link(ob)
        return ob


def split_long(bm, seg):
    """Cut every edge longer than `seg`, so the light baked at the corners has somewhere to live."""
    if not seg:
        return
    for _ in range(9):
        long = [e for e in bm.edges if e.calc_length() > seg]
        if not long:
            break
        bmesh.ops.subdivide_edges(bm, edges=long, cuts=1, use_grid_fill=True, smooth=0)
        ng = [f for f in bm.faces if len(f.verts) > 4]
        if ng:
            bmesh.ops.triangulate(bm, faces=ng)


def rot(z=0, x=0, y=0):
    return Matrix.Rotation(math.radians(z), 4, 'Z') @ Matrix.Rotation(math.radians(y), 4, 'Y') @ Matrix.Rotation(math.radians(x), 4, 'X')


class Kit:
    def __init__(self, layer):
        self.L = layer

    # x, y are centres; z is the underside.
    def box(self, x, y, z, w, d, h, col, bev=0.02, seg=0.35, segs=1, r=None, **k):
        bm = bmesh.new()
        bmesh.ops.create_cube(bm, size=1)
        bmesh.ops.transform(bm, matrix=Matrix.Diagonal((w, d, h, 1)), verts=bm.verts)
        b = min(bev, w * 0.45, d * 0.45, h * 0.45)
        if b > 0.002:
            bmesh.ops.bevel(bm, geom=bm.edges[:], offset=b, segments=segs, affect='EDGES', profile=0.5)
        split_long(bm, seg)
        self.L.add(bm, col, m=Matrix.Translation((x, y, z + h / 2)) @ (r or Matrix()), **k)

    def cyl(self, x, y, z, rad, h, col, n=20, r2=None, axis='z', bev=0, seg=0.4, r=None, caps=True, **k):
        bm = bmesh.new()
        bmesh.ops.create_cone(bm, cap_ends=caps, segments=n, radius1=rad, radius2=rad if r2 is None else r2, depth=h)
        if bev:
            rim = [e for e in bm.edges if abs(e.verts[0].co.z - e.verts[1].co.z) < 1e-5 and abs(abs(e.verts[0].co.z) - h / 2) < 1e-5]
            bmesh.ops.bevel(bm, geom=rim, offset=bev, segments=2, affect='EDGES', profile=0.5)
        split_long(bm, seg)
        m = {'z': Matrix(), 'x': rot(y=90), 'y': rot(x=90)}[axis]
        off = h / 2 if axis == 'z' else 0
        self.L.add(bm, col, m=Matrix.Translation((x, y, z + off)) @ (r or Matrix()) @ m, **k)

    def ball(self, x, y, z, rad, col, n=16, s=(1, 1, 1), r=None, **k):
        bm = bmesh.new()
        bmesh.ops.create_uvsphere(bm, u_segments=n, v_segments=max(6, n * 2 // 3), radius=rad)
        self.L.add(bm, col, m=Matrix.Translation((x, y, z)) @ (r or Matrix()) @ Matrix.Diagonal((*s, 1)), **k)

    def snow(self, x, y, z, w, d, h, seg=0.22, wob=0.35, seed=0, bev=None):
        """A soft cap of snow: a well-rounded slab with an uneven top."""
        bm = bmesh.new()
        bmesh.ops.create_cube(bm, size=1)
        bmesh.ops.transform(bm, matrix=Matrix.Diagonal((w, d, h, 1)), verts=bm.verts)
        b = min(bev or h * 0.75, w * 0.42, d * 0.42, h * 0.8)
        top = [e for e in bm.edges if max(v.co.z for v in e.verts) > 0]
        bmesh.ops.bevel(bm, geom=top, offset=b, segments=3, affect='EDGES', profile=0.5)
        split_long(bm, seg)
        for v in bm.verts:
            if v.co.z > -h * 0.3:
                q = Vector((x + v.co.x, y + v.co.y, seed)) * 1.1
                v.co.z += noise.noise(q) * h * wob * (0.5 + v.co.z / h)
        self.L.add(bm, WHITE, mat=SNOW, m=Matrix.Translation((x, y, z + h / 2)))

    def mound(self, x, y, z, w, d, h, n=14, seed=0, col=WHITE):
        """A heap of ploughed snow."""
        bm = bmesh.new()
        bmesh.ops.create_grid(bm, x_segments=max(6, int(w / 0.28)), y_segments=max(6, int(d / 0.28)), size=0.5)
        for v in bm.verts:
            a, b = v.co.x * 2, v.co.y * 2
            q = max(0.0, 1 - (abs(a) ** 2.6 + abs(b) ** 2.6))
            n1 = noise.noise(Vector((x + v.co.x * w, y + v.co.y * d, seed + 3)) * 0.9)
            v.co.z = (q ** 0.62) * h * (0.82 + 0.5 * n1) - 0.03
            v.co.x *= w
            v.co.y *= d
        self.L.add(bm, col, mat=SNOW, m=Matrix.Translation((x, y, z)))

    def prism(self, pts, y0, y1, col, bev=0.0, seg=0.4, r=None, at=(0, 0, 0), **k):
        """An outline in x and z, pulled from y0 to y1."""
        bm = bmesh.new()
        vs = [bm.verts.new((px, y0, pz)) for px, pz in pts]
        f = bm.faces.new(vs)
        ext = bmesh.ops.extrude_face_region(bm, geom=[f])
        bmesh.ops.translate(bm, verts=[g for g in ext['geom'] if isinstance(g, bmesh.types.BMVert)], vec=(0, y1 - y0, 0))
        bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
        if bev:
            bmesh.ops.bevel(bm, geom=bm.edges[:], offset=bev, segments=1, affect='EDGES', profile=0.5)
        ng = [q for q in bm.faces if len(q.verts) > 4]
        if ng:
            bmesh.ops.triangulate(bm, faces=ng, ngon_method='BEAUTY')
        split_long(bm, seg)
        self.L.add(bm, col, m=Matrix.Translation(at) @ (r or Matrix()), **k)

    def wall(self, x0, x1, z0, z1, y, depth, col, holes=(), seg=0.24, **k):
        """A flat front with openings; each opening gets its reveal."""
        xs = sorted({x0, x1, *(h[0] for h in holes), *(h[1] for h in holes)})
        zs = sorted({z0, z1, *(h[2] for h in holes), *(h[3] for h in holes)})
        inside = lambda cx, cz: any(h[0] < cx < h[1] and h[2] < cz < h[3] for h in holes)
        bm = bmesh.new()
        quad = lambda *p: bm.faces.new([bm.verts.new(q) for q in p])
        for i in range(len(xs) - 1):
            for j in range(len(zs) - 1):
                a, b, c, d = xs[i], xs[i + 1], zs[j], zs[j + 1]
                if not inside((a + b) / 2, (c + d) / 2):
                    quad((a, y, c), (b, y, c), (b, y, d), (a, y, d))
        for a, b, c, d in holes:
            quad((a, y, c), (a, y, d), (a, y + depth, d), (a, y + depth, c))
            quad((b, y, d), (b, y, c), (b, y + depth, c), (b, y + depth, d))
            quad((a, y, d), (b, y, d), (b, y + depth, d), (a, y + depth, d))
            quad((a, y + depth, c), (b, y + depth, c), (b, y, c), (a, y, c))
        bmesh.ops.remove_doubles(bm, verts=bm.verts, dist=1e-4)
        split_long(bm, seg)
        self.L.add(bm, col, smooth=False, **k)

    def quad(self, p, col, seg=0.3, **k):
        bm = bmesh.new()
        bm.faces.new([bm.verts.new(q) for q in p])
        split_long(bm, seg)
        self.L.add(bm, col, smooth=False, **k)

    def tube(self, pts, rad, col, n=6, **k):
        bm = bmesh.new()
        pts = [Vector(p) for p in pts]
        rings = []
        for i, p in enumerate(pts):
            t = (pts[min(i + 1, len(pts) - 1)] - pts[max(i - 1, 0)]).normalized()
            u = t.cross(Vector((0, 0, 1)) if abs(t.z) < 0.9 else Vector((1, 0, 0))).normalized()
            w = t.cross(u)
            rings.append([bm.verts.new(p + (u * math.cos(a) + w * math.sin(a)) * rad) for a in (2 * math.pi * q / n for q in range(n))])
        for a, b in zip(rings, rings[1:]):
            for i in range(n):
                bm.faces.new((a[i], a[(i + 1) % n], b[(i + 1) % n], b[i]))
        bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
        self.L.add(bm, col, **k)

    def curve_mesh(self, cu, col, m, seg=0.5, **k):
        ob = bpy.data.objects.new('t', cu)
        bpy.context.scene.collection.objects.link(ob)
        me = bpy.data.meshes.new_from_object(ob.evaluated_get(bpy.context.evaluated_depsgraph_get()))
        bm = bmesh.new()
        bm.from_mesh(me)
        bmesh.ops.remove_doubles(bm, verts=bm.verts, dist=1e-4)
        split_long(bm, seg)
        self.L.add(bm, col, m=m, **k)
        bpy.data.objects.remove(ob)
        bpy.data.meshes.remove(me)

    def text(self, s, font, size, x, y, z, col, depth=0.05, bev=0.008, align='CENTER', track=1.0, r=None, fit=None, res=3, **k):
        """Raised letters standing on the xz plane, facing the viewer. z is the baseline."""
        cu = bpy.data.curves.new('t', 'FONT')
        cu.body, cu.font, cu.size, cu.extrude, cu.bevel_depth = s, bpy.data.fonts.load(font, check_existing=True), size, depth / 2, bev
        cu.bevel_resolution, cu.resolution_u, cu.align_x, cu.space_character = 0, res, align, track
        if fit:
            ob = bpy.data.objects.new('m', cu)
            bpy.context.scene.collection.objects.link(ob)
            bpy.context.view_layer.update()
            w = ob.dimensions.x
            bpy.data.objects.remove(ob)
            cu.size *= min(1, fit / w)
        self.curve_mesh(cu, col, Matrix.Translation((x, y, z)) @ (r or Matrix()) @ rot(x=90), **k)

    def path(self, d, scale, x, y, z, col, depth=0.2, bev=0.012, ox=0, **k):
        """An SVG outline (M L H V Q Z, absolute), as raised letters. Used for the wordmark."""
        import re
        tok = re.findall(r'[MLHVQZ]|-?\d+(?:\.\d+)?', d)
        subs, cur, p, i, cmd = [], [], (0, 0), 0, None
        num = lambda: float(tok[i])
        while i < len(tok):
            if tok[i].isalpha():
                cmd = tok[i]
                i += 1
                if cmd == 'Z':
                    subs.append(cur)
                    cur = []
                    continue
            if cmd in 'ML':
                q = (float(tok[i]), float(tok[i + 1]))
                i += 2
                if cmd == 'M':
                    cmd = 'L'
                cur.append(q)
            elif cmd == 'H':
                q = (float(tok[i]), p[1])
                i += 1
                cur.append(q)
            elif cmd == 'V':
                q = (p[0], float(tok[i]))
                i += 1
                cur.append(q)
            elif cmd == 'Q':
                c, q = (float(tok[i]), float(tok[i + 1])), (float(tok[i + 2]), float(tok[i + 3]))
                i += 4
                for s in range(1, 7):
                    t = s / 6
                    cur.append(tuple((1 - t) ** 2 * a + 2 * t * (1 - t) * b + t * t * e for a, b, e in zip(p, c, q)))
            p = q
        cu = bpy.data.curves.new('p', 'CURVE')
        cu.dimensions, cu.fill_mode, cu.extrude, cu.bevel_depth, cu.bevel_resolution = '2D', 'BOTH', depth / 2, bev, 0
        for pts in subs:
            if pts[0] == pts[-1]:
                pts = pts[:-1]
            sp = cu.splines.new('POLY')
            sp.points.add(len(pts) - 1)
            for a, (px, py) in zip(sp.points, pts):
                a.co = ((px - ox) * scale, (710 - py) * scale, 0, 1)
            sp.use_cyclic_u = True
        self.curve_mesh(cu, col, Matrix.Translation((x, y, z)) @ rot(x=90), seg=0.6, **k)
