"""Lights the street in Cycles, one light group at a time, and writes street.bin, street.json and ground.webp.
   python bake.py <work dir> [samples] [groups]   (groups: which to bake this run, e.g. 0,1,2; results are cached per group)
   python bake.py <work dir> export <public dir>"""
import sys, os, json, math, gzip, time
import numpy as np
import build as B
import bpy
import rig
from kit import *

work = sys.argv[1]
os.makedirs(work, exist_ok=True)
exporting = sys.argv[2] == 'export'
IN_PLACE = ['street', 'sign', 'door', 'flip', 'lease'] + [f'obj{i}' for i in range(5)]
ALONE = ['tram', 'plane', 'body', 'head', 'armL', 'armR', 'legL', 'legR']
FAR = 400
# Where probes stand along the pavement: the walking customer takes light from the nearest two.
PROBE_X = [round(-30 + i * .5, 2) for i in range(129)]
DIRS = [(1, 0, 0), (-1, 0, 0), (0, 1, 0), (0, -1, 0), (0, 0, 1), (0, 0, -1)]

obs, A = B.build()
for n, p in dict(door=A['door'], flip=A['flip'], lease=A['lease']).items():
    obs[n].location = p
for i, p in enumerate(A['shelf']):
    obs[f'obj{i}'].location = p
alone_at = dict(tram=(0, 0, 0), plane=(20, 0, 5), body=(30, 0, 0), head=(30, 0, 1.28), armL=(34, 0, 3), armR=(36, 0, 3), legL=(38, 0, 3), legR=(40, 0, 3))
for n, p in alone_at.items():
    obs[n].location = (FAR + p[0], p[1], p[2])
bpy.context.view_layer.update()


def arrays(ob):
    me = ob.data
    nl, nv, nf = len(me.loops), len(me.vertices), len(me.polygons)
    co = np.empty(nv * 3, np.float32); me.vertices.foreach_get('co', co); co = co.reshape(-1, 3)
    lv = np.empty(nl, np.int32); me.loops.foreach_get('vertex_index', lv)
    cn = np.empty(nl * 3, np.float32); me.corner_normals.foreach_get('vector', cn); cn = cn.reshape(-1, 3)
    st = np.empty(nf, np.int32); me.polygons.foreach_get('loop_start', st)
    to = np.empty(nf, np.int32); me.polygons.foreach_get('loop_total', to)
    fn = np.empty(nf * 3, np.float32); me.polygons.foreach_get('normal', fn); fn = fn.reshape(-1, 3)
    fc = np.empty(nf * 3, np.float32); me.polygons.foreach_get('center', fc); fc = fc.reshape(-1, 3)
    kind = np.empty(nf, np.int32); me.attributes['kind'].data.foreach_get('value', kind)
    eg = np.empty(nf, np.float32); me.attributes['emi'].data.foreach_get('value', eg)
    es = np.empty(nf, np.float32); me.attributes['emis'].data.foreach_get('value', es)
    col = np.empty(nl * 4, np.float32); me.color_attributes['Col'].data.foreach_get('color', col); col = col.reshape(-1, 4)[:, :3]
    return dict(co=co, lv=lv, cn=cn, st=st, to=to, fn=fn, fc=fc, kind=kind, eg=eg, es=es, col=col, at=np.array(ob.location, np.float32))


def seen(a, name):
    """Drop faces that can't face any place the camera goes."""
    if name in ALONE or name.startswith('obj') or name in ('door', 'flip', 'lease'):
        return np.ones(len(a['st']), bool)
    pts = np.array([(x, y, z) for x in (-34, -24, -16, -10, -3, 3, 7, 12, 17, 24, 34) for y in (-24, -13, -5, -1.4) for z in (.9, 2.2, 5, 15.5)], np.float32)
    keep = np.zeros(len(a['st']), bool)
    for p in pts:
        keep |= ((p - a['fc'] - a['at']) * a['fn']).sum(1) > 0
    # The camera also goes a little way into the studio
    for x in (4, 7, 10):
        d = np.array((x, .6, 1.7), np.float32) - a['fc'] - a['at']
        keep |= ((d * a['fn']).sum(1) > 0) & (a['fc'][:, 1] > .7) & (np.abs(a['fc'][:, 0] - 6.8) < 4.6) & (a['fc'][:, 2] < 3.7)
    return keep


D = {n: arrays(obs[n]) for n in [*IN_PLACE, *ALONE, 'skyline']}
for n, a in D.items():
    a['keep'] = seen(a, n)
print('faces kept', {n: f"{int(a['keep'].sum())}/{len(a['keep'])}" for n, a in D.items() if n in ('street', 'skyline', 'sign')})


def shell():
    """The faces to light, each pulled in a little from its edges and lifted off the surface, so a corner that sits
    inside another shape doesn't come out black."""
    V, F, N = [], [], []
    base = 0
    spans = {}
    c0 = 0
    for n in [*IN_PLACE, *ALONE]:
        a = D[n]
        ks = np.nonzero(a['keep'])[0]
        loops = np.concatenate([np.arange(a['st'][i], a['st'][i] + a['to'][i]) for i in ks])
        fi = np.repeat(ks, a['to'][ks])
        p = a['co'][a['lv'][loops]]
        c = a['fc'][fi]
        d = c - p
        ln = np.linalg.norm(d, axis=1, keepdims=True) + 1e-6
        p = p + d / ln * np.minimum(ln * .3, .035) + a['fn'][fi] * .003 + a['at']
        V.append(p)
        N.append(a['cn'][loops])
        k = 0
        for t in a['to'][ks]:
            F.append(tuple(range(base + k, base + k + t)))
            k += t
        spans[n] = (c0, c0 + len(loops))
        a['loops'], a['fi'] = loops, fi
        base += len(loops)
        c0 += len(loops)
    # probes: six little squares each
    P, PN = [], []
    s = .02
    for x in PROBE_X:
        for d in DIRS:
            d = Vector(d)
            u = d.orthogonal().normalized() * s
            w = d.cross(u).normalized() * s
            o = Vector((x, -1.9, 1.05)) + d * .12
            q = [o - u - w, o + u - w, o + u + w, o - u + w]
            P += [tuple(v) for v in q]
            PN += [tuple(d)] * 4
            F.append((base, base + 1, base + 2, base + 3))
            base += 4
    spans['probe'] = (c0, c0 + len(P))
    V.append(np.array(P, np.float32))
    N.append(np.array(PN, np.float32))
    V, N = np.concatenate(V), np.concatenate(N)
    me = bpy.data.meshes.new('shell')
    me.from_pydata(V.tolist(), [], F)
    me.polygons.foreach_set('use_smooth', np.ones(len(F), bool))
    me.normals_split_custom_set(N.tolist())
    me.color_attributes.new('bake', 'FLOAT_COLOR', 'POINT')
    ob = bpy.data.objects.new('shell', me)
    bpy.context.scene.collection.objects.link(ob)
    for k in ('visible_diffuse', 'visible_glossy', 'visible_shadow', 'visible_transmission', 'visible_volume_scatter'):
        setattr(ob, k, False)
    return ob, spans, len(V)


def occluders():
    """The real shapes, without the bulbs and globes: those are where the light comes from."""
    m = rig.material('m', emission=False)
    for n in [*IN_PLACE, *ALONE]:
        ob = obs[n]
        a = D[n]
        dead = np.nonzero(a['es'] >= .99)[0]
        if n != 'sign' and len(dead):
            bm = bmesh.new()
            bm.from_mesh(ob.data)
            bm.faces.ensure_lookup_table()
            bmesh.ops.delete(bm, geom=[bm.faces[i] for i in dead], context='FACES')
            bm.to_mesh(ob.data)
            bm.free()
        ob.data.materials.append(m)
    obs['skyline'].hide_render = True


import bmesh
sh, spans, total = shell()
print('corners to light', total)

if not exporting:
    samples = int(sys.argv[2]) if len(sys.argv) > 2 else 64
    groups = [int(g) for g in sys.argv[3].split(',')] if len(sys.argv) > 3 else range(9)
    occluders()
    g = rig.ground()
    white = rig.material('w', (.8, .8, .8))
    sh.data.materials.append(white)
    gm = rig.material('g', (.16, .18, .24))
    W, H = 2048, 512
    img = bpy.data.images.new('ground', W, H, float_buffer=True)
    t = gm.node_tree.nodes.new('ShaderNodeTexImage')
    t.image = img
    gm.node_tree.nodes.active = t
    g.data.materials.append(gm)
    G = rig.lights(A)
    sc = bpy.context.scene
    rig.cycles(samples, 64, 64, denoise=False)
    sc.cycles.max_bounces = 4
    sc.cycles.diffuse_bounces = 3
    sc.cycles.sample_clamp_indirect = 4
    sc.render.bake.use_pass_direct = sc.render.bake.use_pass_indirect = True
    sc.render.bake.use_pass_color = False
    sc.render.bake.margin = 4
    for i in groups:
        t0 = time.time()
        rig.world((1, 1, 1), 1 if i == SKY else 0)
        for q, ls in G.items():
            for o in ls:
                o.hide_render = q != i
        for ob, target, name in ((sh, 'VERTEX_COLORS', 'v'), (g, 'IMAGE_TEXTURES', 'g')):
            bpy.ops.object.select_all(action='DESELECT')
            ob.select_set(True)
            bpy.context.view_layer.objects.active = ob
            sc.cycles.samples = samples if name == 'v' else samples * 2
            bpy.ops.object.bake(type='DIFFUSE', target=target, pass_filter={'DIRECT', 'INDIRECT'})
        c = np.empty(total * 4, np.float32)
        sh.data.color_attributes['bake'].data.foreach_get('color', c)
        px = np.empty(W * H * 4, np.float32)
        img.pixels.foreach_get(px)
        lum = np.array([.3, .5, .2], np.float32)
        np.save(f'{work}/v{i}.npy', c.reshape(-1, 4)[:, :3] @ lum)
        np.save(f'{work}/g{i}.npy', px.reshape(H, W, 4)[..., :3] @ lum)
        print(f'group {i} in {time.time() - t0:.0f}s, mean {np.load(f"{work}/v{i}.npy").mean():.3f}', flush=True)
    sys.exit()

# ── Export ───────────────────────────────────────────────────────────────────────────────────────────────────────────
out = sys.argv[3]
os.makedirs(out, exist_ok=True)
L = np.stack([np.load(f'{work}/v{i}.npy') for i in range(9)], 1)
GR = np.stack([np.load(f'{work}/g{i}.npy') for i in range(9)], 0)
scale = []
for i in range(9):
    a = np.concatenate([L[: spans['probe'][0], i], GR[i].ravel()])
    a = a[a > 1e-4]
    scale.append(float(np.percentile(a, 99.6)))
scale = np.array(scale)
print('scales', scale.round(2))
palette, pal_index = [], {}


def pal(col):
    key = np.round(col * 4095).astype(np.int64)
    k = key[:, 0] * 2 ** 26 + key[:, 1] * 2 ** 13 + key[:, 2]
    u, first, inv = np.unique(k, return_index=True, return_inverse=True)
    m = []
    for q, f in zip(u, first):
        if int(q) not in pal_index:
            pal_index[int(q)] = len(palette)
            palette.append([round(float(v), 4) for v in col[f]])
        m.append(pal_index[int(q)])
    return np.array(m, np.uint8)[inv]


def octa(n):
    n = n / (np.abs(n).sum(1, keepdims=True) + 1e-9)
    x, y = n[:, 0].copy(), n[:, 1].copy()
    neg = n[:, 2] < 0
    ox, oy = (1 - np.abs(y)) * np.where(x >= 0, 1, -1), (1 - np.abs(x)) * np.where(y >= 0, 1, -1)
    x[neg], y[neg] = ox[neg], oy[neg]
    return np.clip(np.round(np.stack([x, y], 1) * 127), -127, 127).astype(np.int8)


blob, meta = [], {}
offset = 0


def put(a):
    global offset
    b = a.tobytes()
    blob.append(b)
    o = offset
    offset += len(b)
    return o


def delta(col):
    return np.diff(col, prepend=col[:1] * 0).astype(col.dtype)


def planes16(a):
    a = a.astype(np.uint16)
    return np.concatenate([(a & 255).astype(np.uint8), (a >> 8).astype(np.uint8)])


for n in [*IN_PLACE, *ALONE, 'skyline']:
    a = D[n]
    if n == 'skyline':
        ks = np.nonzero(a['keep'])[0]
        loops = np.concatenate([np.arange(a['st'][i], a['st'][i] + a['to'][i]) for i in ks])
        fi = np.repeat(ks, a['to'][ks])
        light = np.zeros((len(loops), 9), np.float32)
    else:
        loops, fi, ks = a['loops'], a['fi'], np.nonzero(a['keep'])[0]
        light = L[spans[n][0]:spans[n][1]].copy()
    vi, nq = a['lv'][loops], octa(a['cn'][loops])
    # Average the light where faces share a corner and a normal: less noise, and corners weld
    key = vi.astype(np.int64) * 65536 + (nq[:, 0].astype(np.int64) + 128) * 256 + (nq[:, 1].astype(np.int64) + 128)
    u, inv = np.unique(key, return_inverse=True)
    cnt = np.bincount(inv)
    fid = np.repeat(np.arange(len(ks)), a['to'][ks])
    fn_ = np.bincount(fid)
    for c in range(9):
        v = light[:, c]
        # A corner buried in its neighbour bakes black: lift it towards the rest of its face
        rest = (np.bincount(fid, v)[fid] - v) / np.maximum(fn_[fid] - 1, 1)
        v = np.where(v < .3 * rest, .55 * rest, v)
        for _ in range(2):
            v = (np.bincount(inv, v) / cnt)[inv]
            v = .55 * v + .45 * (np.bincount(fid, v) / fn_)[fid]
        light[:, c] = (np.bincount(inv, v) / cnt)[inv]
    lq = np.round(np.sqrt(np.clip(light / scale, 0, 1)) * 63).astype(np.uint8) * 4
    lo, hi = a['co'].min(0), a['co'].max(0)
    span = float((hi - lo).max())
    pq = np.round((a['co'][vi] - lo) / span * 65535).astype(np.uint16)
    pc = pal(a['col'][loops])
    es = np.round(np.clip(a['es'][fi], 0, 1) * 255).astype(np.uint8)
    eg = a['eg'][fi].astype(np.uint8)
    kd = a['kind'][fi].astype(np.uint8)
    row = np.concatenate([pq.view(np.uint8).reshape(-1, 6), nq.view(np.uint8), pc[:, None], kd[:, None], eg[:, None], es[:, None], lq], 1)
    view = np.ascontiguousarray(row).view(np.dtype((np.void, row.shape[1]))).ravel()
    _, first, inv = np.unique(view, return_index=True, return_inverse=True)
    # triangles (fans: every face is a triangle or a convex quad)
    tris, k = [], 0
    for t in a['to'][ks]:
        for q in range(1, t - 1):
            tris.append((k, k + q, k + q + 1))
        k += t
    tris = inv[np.array(tris, np.int64)]
    tris = tris[(tris[:, 0] != tris[:, 1]) & (tris[:, 1] != tris[:, 2]) & (tris[:, 0] != tris[:, 2])]
    flat = tris.ravel()
    # Renumber vertices by first use
    _, fu = np.unique(flat, return_index=True)
    order = flat[np.sort(fu)]
    remap = np.full(len(first), -1, np.int64)
    remap[order] = np.arange(len(order))
    idx = remap[flat]
    src = first[order]
    high = np.maximum.accumulate(np.concatenate([[-1], idx]))[:-1] + 1
    code = high - idx
    nv, ni = len(order), len(idx)
    e = dict(v=nv, i=ni, min=[round(float(v), 4) for v in lo], span=round(span, 5))
    e['pos'] = [put(planes16(delta(pq[src, c]))) for c in range(3)]
    e['nor'] = [put(nq[src, c]) for c in range(2)]
    e['mat'] = [put(x[src]) for x in (pc, kd, eg, es)]
    e['light'] = [put(delta(lq[src, c])) if lq[:, c].any() else -1 for c in range(9)]
    e['idx'] = put(np.concatenate([(code & 255).astype(np.uint8), ((code >> 8) & 255).astype(np.uint8), (code >> 16).astype(np.uint8)]))
    meta[n] = e
pr = L[spans['probe'][0]:spans['probe'][1]].reshape(len(PROBE_X), 6, 4, 9).mean(2) / scale
# Smooth along the street
kern = np.array([1, 2, 3, 2, 1]) / 9
pad = np.pad(pr, ((2, 2), (0, 0), (0, 0)), 'edge')
pr = sum(kern[i] * pad[i:len(pr) + i] for i in range(5))
pq = np.round(np.sqrt(np.clip(pr / 1.5, 0, 1)) * 255).astype(np.uint8)
meta['probe'] = dict(x0=PROBE_X[0], step=.5, n=len(PROBE_X), at=put(pq))
raw = b''.join(blob)
gz = gzip.compress(raw, 9, mtime=0)
open(f'{out}/street.bin', 'wb').write(gz)
json.dump(dict(scale=[round(float(v), 4) for v in scale], palette=palette, meshes={k: v for k, v in meta.items() if k != 'probe'}, probe=meta['probe'], anchors=A, bytes=len(raw)), open(f'{out}/street.json', 'w'), separators=(',', ':'))
from PIL import Image, ImageFilter
# The ground's light: nine grey tiles in one picture, three by three
sheet = Image.new('L', (3072, 768))
for i in range(9):
    g = np.sqrt(np.clip(GR[i] / scale[i], 0, 1))
    im = Image.fromarray((g[::-1] * 255).astype(np.uint8)).filter(ImageFilter.MedianFilter(3)).resize((1024, 256), Image.LANCZOS).filter(ImageFilter.GaussianBlur(.7))
    sheet.paste(im, (1024 * (i % 3), 256 * (i // 3)))
sheet.save(f'{out}/ground.webp', quality=84, method=6)
print({n: (m['v'], m['i'] // 3) for n, m in meta.items() if n != 'probe'})
print('raw', len(raw) // 1024, 'KB, gzip', len(gz) // 1024, 'KB, colours', len(palette))
