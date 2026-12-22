"""The street itself. Run through build.py. Every measurement is in metres; see kit.py for the axes."""
import math, os, random, re
import bmesh
from mathutils import Vector, noise
from kit import *

FONTS = os.environ['STREET_FONTS']
F = lambda n: f'{FONTS}/{n}.ttf'
ALWAYS = 9          # a glow that never switches off
LETTER = 20         # rooftop sign: LETTER + 0..8, one per letter, so each tube can flicker on its own

C = {k: lin(v) for k, v in dict(
    navy='#1b3a6b', navy2='#122a50', gold='#e0a83c', cream='#f1e7d3', nestwall='#efe3cb', nestroof='#2257a4', teal='#1f9488',
    brick='#9a4f3c', brick2='#7c3d30', stone='#b9b2a6', blush='#e9b4bb', plum='#6a2c4c', plum2='#4d1f38', rose='#d9738a',
    tint='#d5d8e2', tint2='#aeb4c4', iron='#20242e', iron2='#343a48', wood='#b9824f', wood2='#80532f', floor='#a8713f',
    wall='#e9dcc5', white='#f3f4f6', coral='#e8593b', skin='#8a5636', skin2='#6d4128', boot='#2b2118', jeans='#2c3f66', scarf='#f0e4c8',
    red='#c63a33', green='#2f6b4a', green2='#3f8a5e', amber='#ffc873', warm='#ffdca8', lime='#d4f84a', letter='#f2f1ec', dark='#0f1420',
    grey='#6d7484', asphalt='#2a2e38', bark='#4a3a32', far='#2a3a66', pink='#ff9eb4', ice='#bfe6f5').items()}

random.seed(11)
anchors = {}


def window(k, x, z, w, h, y=0.0, frame='white', glow=0, power=0.0, bars=(1, 1), sill=True, snow=True, deep=0.16, pane=None):
    """A sash set in an opening of w by h whose lower middle is (x, z)."""
    fr = C[frame] if isinstance(frame, str) else frame
    yy = y + deep
    k.quad([(x - w / 2, yy, z), (x + w / 2, yy, z), (x + w / 2, yy, z + h), (x - w / 2, yy, z + h)], pane or C['warm'], seg=0.5, emi=(glow, power), mat=PANE)
    t = 0.07
    for sx in (-1, 1):
        k.box(x + sx * (w / 2 - t / 2), yy - 0.04, z, t, 0.08, h, fr, bev=0.01)
    for zz in (z, z + h - t):
        k.box(x, yy - 0.04, zz, w, 0.08, t, fr, bev=0.01)
    for i in range(1, bars[0] + 1):
        k.box(x - w / 2 + w * i / (bars[0] + 1), yy - 0.03, z, 0.045, 0.06, h, fr, bev=0.008)
    for j in range(1, bars[1] + 1):
        k.box(x, yy - 0.03, z + h * j / (bars[1] + 1), w, 0.06, 0.045, fr, bev=0.008)
    if sill:
        k.box(x, y - 0.05, z - 0.12, w + 0.28, 0.3, 0.12, fr, bev=0.02)
        if snow:
            k.snow(x, y - 0.06, z - 0.01, w + 0.2, 0.24, 0.09, seed=x)


def lamp(k, x, y=-3.05, h=4.5):
    k.cyl(x, y, 0.1, 0.2, 0.28, C['iron'], r2=0.13, n=12)
    k.cyl(x, y, 0.35, 0.075, h - 0.4, C['iron'], r2=0.055, n=10)
    k.cyl(x, y, 1.05, 0.1, 0.1, C['iron2'], n=12)
    k.tube([(x - 0.62, y, h - 0.28), (x - 0.5, y, h - 0.42), (x, y, h - 0.32), (x + 0.5, y, h - 0.42), (x + 0.62, y, h - 0.28)], 0.032, C['iron'])
    for s in (-0.62, 0.62):
        k.cyl(x + s, y, h - 0.3, 0.075, 0.1, C['iron'], n=12)
        k.ball(x + s, y, h - 0.02, 0.21, C['warm'], n=16, emi=(STREET, 1.0))
        k.cyl(x + s, y, h + 0.15, 0.17, 0.1, C['iron'], r2=0.03, n=14)
        k.ball(x + s, y, h + 0.22, 0.12, WHITE, n=12, s=(1.35, 1.35, 0.55), mat=SNOW)
    anchors.setdefault('lamps', []).append([x, y, h])


def tree(k, x, y, h=4.6, seed=0, lights=True):
    rnd = random.Random(seed)
    tips = []

    def grow(p, d, ln, r, depth):
        pts = [p]
        for i in range(3):
            d = (d + Vector((rnd.uniform(-.16, .16), rnd.uniform(-.16, .16), rnd.uniform(0, .12)))).normalized()
            pts.append(pts[-1] + d * ln / 3)
        k.tube(pts, r, C['bark'], n=7 if depth > 2 else 5)
        if depth <= 3:
            mid = pts[1]
            k.ball(mid.x, mid.y, mid.z + r * 0.8, r * 1.15, WHITE, n=7, s=(1.8, 1.2, 0.6), mat=SNOW)
        if depth == 0:
            tips.append(pts[-1])
            return
        if depth < 3 and lights:
            tips.append(pts[2])
        for _ in range(3 if depth > 2 else 2):
            a = rnd.uniform(0, 6.283)
            s = Vector((math.cos(a), math.sin(a), 0)) * rnd.uniform(.5, .95)
            grow(pts[-1], (d + s).normalized(), ln * rnd.uniform(.62, .78), r * .62, depth - 1)
    grow(Vector((x, y, 0.05)), Vector((0, 0, 1)), h * 0.36, 0.13, 4)
    if lights:
        for t in tips:
            if rnd.random() < 0.75:
                k.ball(t.x, t.y, t.z, 0.045, C['amber'], n=6, emi=(STREET, 1.0))
    k.mound(x, y, 0.13, 1.5, 1.3, 0.3, seed=seed)


def string_lights(k, a, b, sag, n, grp, cols, r=0.055):
    a, b = Vector(a), Vector(b)
    pts = []
    for i in range(n + 1):
        t = i / n
        p = a.lerp(b, t)
        p.z -= sag * 4 * t * (1 - t)
        pts.append(p)
    k.tube(pts, 0.012, C['iron'], n=4)
    for i, p in enumerate(pts[1:-1]):
        k.ball(p.x, p.y, p.z - 0.07, r, C[cols[i % len(cols)]], n=8, s=(1, 1, 1.25), emi=(grp, 1.0))


def krish(k):
    x0, x1, cx = -21.6, -14.1, -17.85
    arches = [(-20.2), (-17.85), (-15.5)]
    k.wall(x0, x1, 0.12, 7.0, 0, 0.32, C['navy'], holes=[(-21.05, -16.15, 0.62, 3.25), (-15.75, -14.7, 0.12, 2.75)] + [(a - .55, a + .55, 4.95, 6.45) for a in arches])
    # Side walls and roof
    k.box(x0 + 0.15, 4, 0.1, 0.3, 7.6, 7.2, C['navy2'], seg=0.6)
    k.box(x1 - 0.15, 4, 0.1, 0.3, 7.6, 7.2, C['navy2'], seg=0.6)
    k.box(cx, 4, 6.9, 7.5, 7.8, 0.2, C['navy2'], seg=0.8, snow=True)
    # Deco parapet: steps, and gold fins fanning over the middle
    k.box(cx, 0.1, 7.0, 7.7, 0.5, 0.4, C['navy'], bev=0.04, snow=True)
    k.box(cx, 0.1, 7.35, 4.6, 0.46, 0.42, C['navy'], bev=0.04, snow=True)
    k.box(cx, 0.1, 7.72, 2.5, 0.42, 0.4, C['navy'], bev=0.04)
    k.snow(cx, 0.1, 8.1, 2.5, 0.44, 0.16, seed=4)
    for i in range(-4, 5):
        a = i * 17
        k.box(cx + math.sin(math.radians(a)) * 0.62, -0.16, 7.36 + 0.3 * math.cos(math.radians(a)), 0.055, 0.06, 0.62, C['gold'], bev=0.012, r=rot(y=a))
    for x in (x0 + 0.22, x1 - 0.22, -15.95):
        top = 7.0 if x != -15.95 else 3.4
        k.box(x, -0.07, 0.12, 0.34, 0.16, top - 0.1, C['navy2'], bev=0.03)
        for s in (-0.07, 0.07):
            k.box(x + s, -0.17, 0.5, 0.035, 0.05, top - 0.9, C['gold'], bev=0.01)
    for a in arches:
        window(k, a, 4.95, 1.1, 1.5, frame='gold', glow=KRISH, power=0.55, bars=(1, 2))
        k.box(a, -0.05, 6.5, 1.35, 0.12, 0.12, C['gold'], bev=0.02)
    # Window surround, base, sign
    k.box(-18.6, -0.06, 0.12, 5.1, 0.2, 0.42, C['navy2'], bev=0.03)
    k.box(-18.6, -0.1, 0.52, 5.2, 0.34, 0.1, C['gold'], bev=0.02)
    k.snow(-18.6, -0.12, 0.61, 5.1, 0.28, 0.08, seed=2)
    for x in (-21.05, -16.15):
        k.box(x, 0.0, 0.6, 0.1, 0.14, 2.7, C['gold'], bev=0.02)
    k.box(-18.6, 0.0, 3.2, 5.0, 0.14, 0.1, C['gold'], bev=0.02)
    k.box(cx, -0.09, 3.5, 7.1, 0.24, 0.98, C['navy2'], bev=0.04)
    for z in (3.5, 4.42):
        k.box(cx, -0.14, z, 7.2, 0.28, 0.06, C['gold'], bev=0.015)
    k.snow(cx, -0.14, 4.48, 7.1, 0.28, 0.12, seed=1)
    k.text('KRISH CONSULTANCY', F('Limelight'), 0.62, cx, -0.235, 3.77, C['gold'], depth=0.07, fit=6.5, track=1.05, emi=(KRISH, 0.55))
    # Door
    k.box(-15.22, 0.2, 0.12, 1.02, 0.08, 2.6, C['navy2'], bev=0.02)
    k.quad([(-15.6, 0.15, 0.75), (-14.84, 0.15, 0.75), (-14.84, 0.15, 2.5), (-15.6, 0.15, 2.5)], C['warm'], emi=(KRISH, 0.7), mat=PANE)
    k.box(-15.52, 0.08, 1.15, 0.05, 0.08, 0.6, C['gold'], bev=0.015)
    k.box(-15.22, -0.35, 0.1, 1.5, 0.75, 0.1, C['stone'], bev=0.03, snow=True)
    # Inside: warm walls, brass pendants, a shelf of small globes behind the screen
    room(k, x0 + .3, x1 - .3, 2.4, C['cream'], C['floor'], KRISH, h=3.3)
    for x in (-20.6, -16.6):
        pendant(k, x, 0.9, 2.75, KRISH, 'gold')
    # Rooftop globe
    gx, gy, gz = -19.6, 2.6, 9.0
    k.cyl(gx, gy, 7.1, 0.5, 0.35, C['navy2'], r2=0.34, n=20)
    k.cyl(gx, gy, 7.4, 0.08, 0.7, C['gold'], n=10)
    k.ball(gx, gy, gz, 0.98, C['ice'], n=28, emi=(KRISH, 0.12))
    for a in (0, 45, 90, 135):
        k.tube([(gx + 1.0 * math.sin(t) * math.cos(math.radians(a)), gy + 1.0 * math.sin(t) * math.sin(math.radians(a)), gz + 1.0 * math.cos(t)) for t in [i * math.pi / 16 for i in range(33)]], 0.018, C['gold'])
    for z in (-0.5, 0, 0.5):
        r = math.sqrt(1 - z * z)
        k.tube([(gx + r * math.cos(t), gy + r * math.sin(t), gz + z) for t in [i * math.pi / 16 for i in range(33)]], 0.018, C['gold'])
    k.ball(gx, gy, gz + 0.86, 0.55, WHITE, n=14, s=(1, 1, 0.4), mat=SNOW)
    anchors['globe'] = [gx, gy, gz]
    # Luggage by the door
    for (x, y, w, h, c, a) in ((-13.95, -0.55, 0.62, 0.8, 'coral', 8), (-14.32, -0.95, 0.5, 0.52, 'gold', -14)):
        k.box(x, y, 0.16, w, 0.3, h, C[c], bev=0.06, segs=2, r=rot(z=a))
        for s in (-0.16, 0.16):
            k.box(x + s, y - 0.01, 0.16, 0.05, 0.33, h + 0.01, C['boot'], bev=0.01, r=rot(z=a))
        k.tube([(x - .1, y, .16 + h), (x - .1, y, .26 + h), (x + .1, y, .26 + h), (x + .1, y, .16 + h)], 0.022, C['boot'])
        k.snow(x, y, 0.15 + h, w * .8, 0.24, 0.07, seed=x)
    anchors['screenK'] = [-18.6, 0.34, 1.93, 4.1, 2.5625]
    screen_frame(k, *anchors['screenK'], C['iron'])


def room(k, x0, x1, depth, wall, floor, grp, h=3.3, y0=0.32):
    y1 = y0 + depth
    x0, x1 = x0 + 0.03, x1 - 0.03
    k.quad([(x0, y0, 0.16), (x1, y0, 0.16), (x1, y1, 0.16), (x0, y1, 0.16)], floor, mat=WOOD, seg=0.3)
    k.quad([(x0, y1, 0.16), (x1, y1, 0.16), (x1, y1, h), (x0, y1, h)], wall, seg=0.3)
    k.quad([(x0, y0, 0.16), (x0, y1, 0.16), (x0, y1, h), (x0, y0, h)], wall, seg=0.35)
    k.quad([(x1, y1, 0.16), (x1, y0, 0.16), (x1, y0, h), (x1, y1, h)], wall, seg=0.35)
    k.quad([(x0, y1, h), (x1, y1, h), (x1, y0, h), (x0, y0, h)], C['white'], seg=0.4)


def pendant(k, x, y, z, grp, col, r=0.17, top=3.3):
    k.tube([(x, y, top), (x, y, z + 0.1)], 0.012, C['iron'], n=5)
    k.cyl(x, y, z - 0.04, r, 0.17, C[col], r2=0.05, n=16, caps=False)
    k.ball(x, y, z - 0.03, r * 0.5, C['warm'], n=10, emi=(grp, 1.0))


def screen_frame(k, x, y, z, w, h, col):
    b = 0.07
    for sx in (-1, 1):
        k.box(x + sx * (w / 2 + b / 2), y + 0.03, z - h / 2 - b, b, 0.09, h + 2 * b, col, bev=0.015)
    for zz in (z - h / 2 - b, z + h / 2):
        k.box(x, y + 0.03, zz, w, 0.09, b, col, bev=0.015)


def nest(k):
    x0, x1, cx = -13.3, -6.95, -10.12
    top, peak = 3.75, 6.55
    k.wall(x0, x1, 0.12, top, 0, 0.3, C['nestwall'], holes=[(-12.75, -9.55, 0.78, 2.86), (-8.95, -7.85, 0.34, 2.66)])
    k.prism([(x0, top), (x1, top), (cx, peak)], 0.0, 0.3, C['nestwall'], seg=0.25, smooth=False)
    k.box(x0 + .15, 3.6, 0.1, 0.3, 6.9, top - .1, C['nestwall'], seg=0.5)
    k.box(x1 - .15, 3.6, 0.1, 0.3, 6.9, top - .1, C['nestwall'], seg=0.5)
    # Clapboard lines
    for z in [0.45 + 0.34 * i for i in range(17)]:
        half = (x1 - x0) / 2 if z < top else (x1 - x0) / 2 * max(0, (peak - z) / (peak - top))
        if half < 0.4:
            continue
        spans = [(cx - half, cx + half)]
        for (a, b, lo, hi) in ((-12.88, -9.42, .62, 3.0), (-9.05, -7.75, .3, 2.76)):
            if lo < z < hi:
                spans = [s for (p, q) in spans for s in ((p, min(q, a)), (max(p, b), q)) if s[1] - s[0] > .05]
        for (p, q) in spans:
            k.box((p + q) / 2, -0.012, z, q - p, 0.03, 0.03, C['cream'], bev=0)
    # The roof: two thick slopes with snow, blue boards along the gable
    ang = math.degrees(math.atan2(peak - top, (x1 - x0) / 2))
    ln = math.hypot(peak - top, (x1 - x0) / 2) + 0.62
    for s in (-1, 1):
        mx, mz = cx + s * (ln / 2) * math.cos(math.radians(ang)), peak + 0.14 - (ln / 2) * math.sin(math.radians(ang))
        k.box(mx, 3.0, mz - 0.09, ln, 7.4, 0.18, C['nestroof'], bev=0.03, r=rot(y=s * ang), seg=0.4)
        k.snow(mx + s * 0.1 * math.sin(math.radians(ang)), 3.0, mz + 0.03, ln - 0.1, 7.35, 0.34, seg=0.3, seed=s, bev=0.2) if False else None
        bm = bmesh.new()
        bmesh.ops.create_cube(bm, size=1)
        bmesh.ops.transform(bm, matrix=Matrix.Diagonal((ln - 0.04, 7.5, 0.32, 1)), verts=bm.verts)
        bmesh.ops.bevel(bm, geom=bm.edges[:], offset=0.12, segments=3, affect='EDGES', profile=0.5)
        split_long(bm, 0.28)
        for v in bm.verts:
            v.co.z += noise.noise(Vector((v.co.x * .8 + s * 9, v.co.y * .8, 1))) * 0.09
        k.L.add(bm, WHITE, mat=SNOW, m=Matrix.Translation((mx + s * 0.23 * math.sin(math.radians(ang)), 3.0, mz + 0.23 * math.cos(math.radians(ang)))) @ rot(y=s * ang))
    # Fairy lights under the gable boards
    for s in (-1, 1):
        a = (cx + s * 0.1, -0.74, peak - 0.18)
        e = (cx + s * (ln * math.cos(math.radians(ang)) - 0.05), -0.74, peak + 0.02 - ln * math.sin(math.radians(ang)) - 0.12)
        string_lights(k, a, e, 0.05, 15, NEST, ['warm', 'coral', 'ice', 'amber', 'teal'], r=0.06)
    # Round attic window
    k.cyl(cx, 0.0, 4.75, 0.55, 0.14, C['nestroof'], n=32, axis='y')
    k.cyl(cx, -0.05, 4.75, 0.43, 0.08, C['warm'], n=32, axis='y', emi=(NEST, 0.8), mat=PANE)
    k.box(cx, -0.1, 4.33, 0.05, 0.04, 0.84, C['nestroof'], bev=0.01)
    k.box(cx, -0.1, 4.725, 0.84, 0.04, 0.05, C['nestroof'], bev=0.01)
    # Shop window
    for x in (-12.75, -9.55):
        k.box(x, -0.03, 0.7, 0.14, 0.2, 2.24, C['white'], bev=0.02)
    k.box(-11.15, -0.03, 2.8, 3.5, 0.2, 0.16, C['white'], bev=0.02)
    k.box(-11.15, -0.1, 0.64, 3.6, 0.36, 0.14, C['white'], bev=0.03)
    k.snow(-11.15, -0.12, 0.77, 3.5, 0.3, 0.1, seed=6)
    k.box(-11.15, -0.18, 0.24, 3.2, 0.34, 0.32, C['nestroof'], bev=0.03)
    k.snow(-11.15, -0.18, 0.55, 3.1, 0.32, 0.12, seed=9)
    # Hanging sign
    k.box(-11.15, -0.13, 3.08, 3.3, 0.1, 0.78, C['nestroof'], bev=0.05, segs=2)
    k.text('Nest & Rest', F('Fredoka'), 0.56, -11.15, -0.2, 3.28, C['white'], depth=0.06, fit=2.9, emi=(NEST, 0.5))
    k.snow(-11.15, -0.13, 3.85, 3.2, 0.18, 0.1, seed=12)
    # Teal door with its step and porch light
    k.box(-8.4, 0.16, 0.34, 1.08, 0.09, 2.3, C['teal'], bev=0.02)
    for z in (0.55, 1.05):
        for s in (-.25, .25):
            k.box(-8.4 + s, 0.1, z, 0.36, 0.04, 0.4, C['teal'], bev=0.02)
    k.quad([(-8.78, 0.1, 1.62), (-8.02, 0.1, 1.62), (-8.02, 0.1, 2.42), (-8.78, 0.1, 2.42)], C['warm'], emi=(NEST, 0.8), mat=PANE)
    k.ball(-8.0, 0.06, 1.35, 0.045, C['gold'], n=10)
    for x in (-8.99, -7.81):
        k.box(x, -0.02, 0.3, 0.12, 0.16, 2.44, C['white'], bev=0.02)
    k.box(-8.4, -0.02, 2.66, 1.4, 0.2, 0.14, C['white'], bev=0.02)
    k.box(-8.4, -0.4, 0.1, 1.6, 0.9, 0.22, C['stone'], bev=0.03, snow=True)
    k.ball(-7.45, -0.14, 2.35, 0.11, C['warm'], n=12, emi=(NEST, 1.0))
    k.box(-7.45, -0.08, 2.43, 0.12, 0.2, 0.06, C['iron'], bev=0.01)
    # Chimney
    k.box(-8.3, 2.2, 5.0, 0.75, 0.75, 1.75, C['brick'], bev=0.03, mat=BRICK)
    k.box(-8.3, 2.2, 6.7, 0.92, 0.92, 0.14, C['stone'], bev=0.03)
    k.snow(-8.3, 2.2, 6.83, 0.9, 0.9, 0.2, seed=3)
    anchors['chimney'] = [-8.3, 2.2, 6.95]
    room(k, x0 + .3, x1 - .3, 2.2, C['ice'], C['floor'], NEST, h=3.1)
    for x in (-12.4, -9.9):
        pendant(k, x, 0.95, 2.62, NEST, 'white', top=3.1)
    # Bucket and broom
    k.cyl(-7.3, -0.6, 0.15, 0.17, 0.34, C['teal'], r2=0.22, n=18, bev=0.012)
    k.tube([(-7.52, -.6, .47), (-7.5, -.6, .68), (-7.3, -.6, .78), (-7.1, -.6, .68), (-7.08, -.6, .47)], 0.013, C['iron2'])
    k.tube([(-7.05, -0.35, 0.2), (-7.0, -0.05, 1.75)], 0.024, C['wood'])
    k.box(-7.06, -0.4, 0.14, 0.34, 0.12, 0.24, C['gold'], bev=0.03, r=rot(x=-10))
    snowman(k, -13.0, -1.0)
    anchors['screenN'] = [-11.15, 0.3, 1.82, 3.05, 1.90625]
    screen_frame(k, *anchors['screenN'], C['nestroof'])


def snowman(k, x, y):
    for z, r in ((0.42, 0.36), (0.93, 0.26), (1.3, 0.19)):
        k.ball(x, y, z, r, WHITE, n=20, s=(1, 1, 0.94), mat=SNOW)
    k.cyl(x, y, 1.42, 0.24, 0.04, C['nestroof'], n=22, r=rot(y=8), bev=0.01)
    k.cyl(x + .01, y, 1.45, 0.15, 0.24, C['nestroof'], n=22, r=rot(y=8), bev=0.02)
    k.cyl(x, y - 0.25, 1.29, 0.035, 0.22, C['coral'], r2=0.004, n=8, axis='y')
    for s in (-1, 1):
        k.ball(x + s * .07, y - .17, 1.36, 0.02, C['dark'], n=8)
        k.tube([(x + s * .22, y, .98), (x + s * .42, y - .05, 1.12), (x + s * .52, y - .05, 1.28)], 0.014, C['bark'])
    for z in (0.86, 1.0):
        k.ball(x, y - .26, z, 0.024, C['dark'], n=8)
    k.tube([(x + .17 * math.cos(t), y + .17 * math.sin(t), 1.15) for t in [i * math.pi / 8 for i in range(17)]], 0.045, C['teal'])
    k.box(x + .1, y - .2, 0.85, 0.09, 0.05, 0.3, C['teal'], bev=0.015, r=rot(y=-8))


def samp(k):
    x0, x1, cx = -6.2, 1.2, -2.5
    ups = [-4.7, -2.5, -0.3]
    k.wall(x0, x1, 0.12, 6.5, 0, 0.32, C['blush'], holes=[(-5.7, -1.35, 0.62, 3.2), (-0.85, 0.3, 0.12, 2.75)] + [(u - .5, u + .5, 5.0, 6.15) for u in ups])
    k.box(x0 + .15, 4, 0.1, 0.3, 7.6, 6.4, C['blush'], seg=0.6)
    k.box(x1 - .15, 4, 0.1, 0.3, 7.6, 6.4, C['blush'], seg=0.6)
    # Mansard with two dormers
    k.box(cx, 0.05, 6.45, 7.7, 0.7, 0.22, C['cream'], bev=0.04, snow=True)
    pts = [(0.05, 6.66), (0.85, 8.35), (7.6, 8.35), (7.6, 6.66)]
    bm = bmesh.new()
    a = [bm.verts.new((x0, p[0], p[1])) for p in pts]
    b = [bm.verts.new((x1, p[0], p[1])) for p in pts]
    bm.faces.new(a)
    bm.faces.new(b[::-1])
    for i in range(4):
        bm.faces.new((a[i], b[i], b[(i + 1) % 4], a[(i + 1) % 4])[::-1])
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    split_long(bm, 0.35)
    k.L.add(bm, C['plum'], smooth=False)
    for r in range(5):
        z = 6.75 + r * 0.32
        k.box(cx, 0.05 + (z - 6.66) * 0.473 - 0.01, z, 7.4, 0.05, 0.035, C['plum2'], bev=0)
    k.snow(cx, 4.0, 8.33, 7.5, 6.6, 0.26, seg=0.4, seed=21)
    k.box(cx, 0.86, 8.3, 7.5, 0.14, 0.12, C['cream'], bev=0.02)
    for u in (-4.0, -1.0):
        k.box(u, 0.62, 6.8, 1.15, 1.0, 1.0, C['cream'], bev=0.03)
        k.prism([(u - .72, 7.78), (u + .72, 7.78), (u, 8.28)], 0.02, 1.2, C['plum'], bev=0.02)
        k.prism([(u - .74, 7.86), (u, 8.38), (u + .74, 7.86), (u, 8.52)], 0.0, 1.2, WHITE, mat=SNOW, bev=0.02)
        k.quad([(u - .36, 0.11, 6.95), (u + .36, 0.11, 6.95), (u + .36, 0.11, 7.68), (u - .36, 0.11, 7.68)], C['pink'], emi=(SAMP, 0.6), mat=PANE)
        k.box(u, 0.1, 6.95, 0.04, 0.04, 0.73, C['cream'], bev=0)
    for u in ups:
        window(k, u, 5.0, 1.0, 1.15, frame='cream', glow=SAMP, power=0.55, bars=(1, 1), pane=C['pink'])
        k.prism([(u - .66, 6.2), (u + .66, 6.2), (u + .5, 6.36), (u - .5, 6.36)], -0.12, 0.0, C['cream'], bev=0.015)
    # Sign
    k.box(cx, -0.06, 3.98, 6.9, 0.14, 0.84, C['cream'], bev=0.05, segs=2)
    k.text('Samp Hair & Spa', F('Italiana'), 0.66, cx, -0.17, 4.2, C['plum'], depth=0.05, bev=0.012, fit=6.0)
    k.snow(cx, -0.08, 4.8, 6.8, 0.2, 0.1, seed=17)
    # Scalloped awning
    n = 14
    aw0, aw1 = -5.95, -1.1
    for i in range(n):
        a, b = aw0 + (aw1 - aw0) * i / n, aw0 + (aw1 - aw0) * (i + 1) / n
        c = C['rose'] if i % 2 == 0 else C['cream']
        k.quad([(a, -1.0, 3.38), (b, -1.0, 3.38), (b, -0.02, 3.93), (a, -0.02, 3.93)], c, seg=0.3, mat=CLOTH)
        k.quad([(a, -0.02, 3.92), (b, -0.02, 3.92), (b, -1.0, 3.37), (a, -1.0, 3.37)], c, seg=0.3, mat=CLOTH)
        r = (b - a) / 2
        k.prism([(a, 3.385), (b, 3.385)] + [((a + b) / 2 + r * math.cos(t), 3.22 - r * .7 * math.sin(t)) for t in [j * math.pi / 8 for j in range(9)]], -1.015, -0.995, c, seg=0.3, mat=CLOTH)
    k.snow(-3.52, -0.36, 3.78, 4.7, 0.62, 0.13, seed=23)
    # Mirror bulbs all round the window
    wx0, wx1, wz0, wz1 = -5.7, -1.35, 0.62, 3.2
    for x in (wx0, wx1):
        k.box(x, -0.03, wz0 - .08, 0.2, 0.18, wz1 - wz0 + .16, C['cream'], bev=0.03)
    k.box((wx0 + wx1) / 2, -0.03, wz1 - .06, wx1 - wx0 + .2, 0.18, 0.16, C['cream'], bev=0.03)
    k.box((wx0 + wx1) / 2, -0.07, wz0 - .12, wx1 - wx0 + .4, 0.3, 0.16, C['cream'], bev=0.03)
    k.box((wx0 + wx1) / 2, -0.05, 0.12, wx1 - wx0 + .1, 0.16, 0.4, C['plum'], bev=0.03)
    for i in range(9):
        for x in (wx0, wx1):
            k.ball(x, -0.16, wz0 + .16 + i * .29, 0.055, C['warm'], n=10, emi=(SAMP, 1.0))
    for i in range(1, 15):
        k.ball(wx0 + (wx1 - wx0) * i / 15, -0.16, wz1 + .02, 0.055, C['warm'], n=10, emi=(SAMP, 1.0))
    # Door, with the card that says so: it's a preview
    k.box(-0.275, 0.18, 0.12, 1.12, 0.09, 2.62, C['plum'], bev=0.02)
    k.cyl(-0.275, 0.12, 1.62, 0.36, 0.05, C['pink'], n=28, axis='y', emi=(SAMP, 0.7), mat=PANE, r=None)
    k.box(0.16, 0.08, 1.0, 0.05, 0.08, 0.5, C['gold'], bev=0.015)
    for x in (-0.95, 0.4):
        k.box(x, -0.02, 0.12, 0.16, 0.16, 2.76, C['cream'], bev=0.03)
    k.box(-0.275, -0.02, 2.82, 1.55, 0.22, 0.16, C['cream'], bev=0.03)
    k.box(-0.275, -0.35, 0.1, 1.6, 0.75, 0.1, C['stone'], bev=0.03, snow=True)
    # Clipped bushes in pots
    for x in (-1.12 + 0.05, 0.78):
        k.cyl(x, -0.42, 0.14, 0.2, 0.42, C['cream'], r2=0.27, n=20, bev=0.015)
        k.cyl(x, -0.42, 0.5, 0.03, 0.35, C['bark'], n=8)
        k.ball(x, -0.42, 1.05, 0.3, C['green'], n=16)
        k.ball(x, -0.42, 1.2, 0.27, WHITE, n=14, s=(1, 1, 0.62), mat=SNOW)
    room(k, x0 + .3, x1 - .3, 2.4, C['blush'], C['floor'], SAMP, h=3.4)
    for x in (-5.2, -1.8):
        pendant(k, x, 0.95, 2.8, SAMP, 'rose', top=3.4)
    anchors['screenS'] = [-3.525, 0.34, 1.93, 3.9, 2.4375]
    screen_frame(k, *anchors['screenS'], C['plum'])


def studio(k, sign):
    x0, x1, cx = 2.0, 11.6, 6.8
    H = 13.0
    cols, rows = [3.35, 5.65, 7.95, 10.25], [(4.95, 1.75), (7.65, 1.75), (10.3, 1.7)]
    k.wall(x0, x1, 0.12, H, 0, 0.34, C['brick'], holes=[(2.55, 11.05, 0.4, 3.62)] + [(c - .58, c + .58, z, z + h) for c in cols for z, h in rows], seg=0.3, mat=BRICK)
    for x in (x0 + .15, x1 - .15):
        k.box(x, 4.6, 0.1, 0.3, 8.6, H - .1, C['brick2'], seg=0.7, mat=BRICK)
    k.box(cx, 4.6, H - .2, 9.4, 8.8, 0.2, C['stone'], seg=0.8, snow=True)
    k.snow(cx, 4.6, H, 9.3, 8.4, 0.2, seg=0.6, seed=31)
    lit = {(0, 0): .75, (2, 0): .5, (1, 1): .85, (3, 1): .25, (0, 2): .35, (2, 2): .7}
    for i, c in enumerate(cols):
        for j, (z, h) in enumerate(rows):
            window(k, c, z, 1.16, h, frame='cream', glow=STUDIO if (i, j) in lit else ALWAYS, power=lit.get((i, j), 0.03), bars=(1, 1), pane=C['warm'] if (i, j) in lit else C['far'])
            k.box(c, -0.04, z + h, 1.5, 0.12, 0.24, C['stone'], bev=0.02)
            k.prism([(c - .1, z + h - .01), (c + .1, z + h - .01), (c + .15, z + h + .32), (c - .15, z + h + .32)], -0.14, -0.02, C['stone'], bev=0.012)
    # Cornices
    k.box(cx, -0.16, H - .28, 9.9, 0.55, 0.3, C['stone'], bev=0.04)
    k.box(cx, -0.22, H, 10.1, 0.68, 0.16, C['stone'], bev=0.03)
    k.snow(cx, -0.2, H + .15, 10.0, 0.6, 0.16, seed=33)
    for i in range(17):
        k.box(x0 + .1 + i * (9.4 / 16), -0.13, H - .62, 0.16, 0.3, 0.36, C['stone'], bev=0.02)
    # Shopfront: iron frame, a long transom, a name on the fascia
    k.box(cx, -0.1, 3.62, 9.5, 0.3, 0.86, C['iron'], bev=0.04)
    k.box(cx, -0.18, 4.46, 9.7, 0.48, 0.12, C['iron2'], bev=0.03)
    k.snow(cx, -0.18, 4.57, 9.6, 0.42, 0.13, seed=35)
    k.text('Web design studio', F('TiltWarp'), 0.52, cx, -0.29, 3.88, C['letter'], depth=0.07, fit=6, emi=(STUDIO, 0.75))
    for x in (2.55, 11.05):
        k.box(x, 0.0, 0.12, 0.2, 0.3, 3.55, C['iron'], bev=0.03)
    for x in (4.68, 6.8, 8.92):
        k.box(x, 0.06, 3.05, 0.05, 0.08, 0.6, C['iron2'], bev=0.01)
    k.box(cx, 0.06, 3.02, 8.5, 0.09, 0.07, C['iron2'], bev=0.012)
    k.box(cx, -0.02, 0.12, 8.6, 0.3, 0.3, C['iron'], bev=0.03)
    k.snow(cx, -0.1, 0.4, 8.4, 0.22, 0.08, seed=37)
    # Inside: a workshop. Plank floor, a plinth for the five services, a desk still lit
    room(k, x0 + .3, x1 - .3, 5.0, C['wall'], C['floor'], STUDIO, h=3.6, y0=0.34)
    anchors['shelf'] = [[3.6 + 1.6 * i, 1.75, 1.0] for i in range(5)]
    for (x, y, z) in anchors['shelf']:
        k.cyl(x, y, 0.16, 0.42, 0.8, C['white'], n=28, bev=0.03)
        k.cyl(x, y, 0.94, 0.47, 0.06, C['wood'], n=28, bev=0.015)
        pendant(k, x, y - 0.1, 2.72, STUDIO, 'iron2', r=0.19, top=3.6)
    k.box(9.6, 4.35, 0.9, 2.3, 0.95, 0.08, C['wood'], bev=0.02)
    for sx in (-1.05, 1.05):
        for sy in (-.38, .38):
            k.box(9.6 + sx, 4.35 + sy, 0.16, 0.07, 0.07, 0.75, C['wood2'], bev=0.01)
    k.box(9.5, 4.55, 1.28, 1.05, 0.05, 0.62, C['iron'], bev=0.02)
    k.box(9.5, 4.57, 0.97, 0.08, 0.05, 0.33, C['iron2'], bev=0.01)
    k.quad([(9.02, 4.515, 1.32), (9.98, 4.515, 1.32), (9.98, 4.515, 1.86), (9.02, 4.515, 1.86)], C['ice'], emi=(STUDIO, 0.9))
    k.box(9.5, 4.15, 0.98, 0.5, 0.17, 0.025, C['white'], bev=0.008)
    k.cyl(10.4, 4.3, 0.98, 0.05, 0.12, C['coral'], n=14, bev=0.008)
    k.cyl(9.5, 3.55, 0.6, 0.28, 0.09, C['teal'], n=20, bev=0.03)
    k.cyl(9.5, 3.55, 0.16, 0.04, 0.45, C['iron2'], n=8)
    k.box(9.5, 3.32, 0.95, 0.5, 0.07, 0.5, C['teal'], bev=0.05, segs=2)
    # Shelf of books and a big plant
    for z in (1.75, 2.35):
        k.box(3.9, 5.15, z, 2.6, 0.32, 0.06, C['wood'], bev=0.01)
        x = 2.7
        rnd = random.Random(z)
        while x < 5.05:
            w, h = rnd.uniform(.05, .11), rnd.uniform(.24, .42)
            if rnd.random() < .82:
                k.box(x + w / 2, 5.15, z + .06, w, 0.2, h, C[rnd.choice(['coral', 'teal', 'navy', 'gold', 'cream', 'plum', 'rose', 'white'])], bev=0.006)
            x += w + .008
    k.cyl(3.0, 4.5, 0.16, 0.26, 0.5, C['white'], r2=0.32, n=22, bev=0.02)
    rnd = random.Random(5)
    for i in range(16):
        a, t = rnd.uniform(0, 6.28), rnd.uniform(.35, 1)
        p = Vector((3.0, 4.5, 0.62))
        q = p + Vector((math.cos(a) * .3 * t, math.sin(a) * .3 * t, .75 + .5 * (1 - t)))
        e = q + Vector((math.cos(a) * .34, math.sin(a) * .34, -.05 + .25 * (1 - t)))
        k.tube([p, p.lerp(q, .5) + Vector((0, 0, .08)), q], 0.012, C['green'], n=5)
        k.ball((q.x + e.x) / 2, (q.y + e.y) / 2, (q.z + e.z) / 2, 0.24, C['green2'], n=10, s=(1, .42, .1), r=rot(z=math.degrees(a), y=18))
    # The frame for Mann's portrait, on the back wall
    anchors['portrait'] = [6.75, 5.24, 2.12, 1.72, 2.15]
    px, py, pz, pw, ph = anchors['portrait']
    for sx in (-1, 1):
        k.box(px + sx * (pw / 2 + .04), py + .02, pz - ph / 2 - .08, .08, .1, ph + .16, C['iron'], bev=0.01)
    for zz in (pz - ph / 2 - .08, pz + ph / 2):
        k.box(px, py + .02, zz, pw, .1, .08, C['iron'], bev=0.01)
    fire_escape(k)
    # The rooftop sign: a scaffold, and the wordmark's own outlines from Wordmark.astro
    letters = [(d, 'lam' in rest) for d, rest in re.findall(r"d: '([^']+)', c: \d+(.*?)\}", open(os.environ['STREET_WORDMARK']).read().split('const small')[0], re.S)]
    if len(letters) != 9:
        letters = [(d, 'lam' in rest) for d, rest in re.findall(r"d: '([^']+)',\s*c: \d+(.*?)\}", open(os.environ['STREET_WORDMARK']).read().split('const small')[0], re.S)]
    assert len(letters) == 9, len(letters)
    ks = Kit(sign)
    s1, s2 = 9.7 / 3487, 9.7 / 3679
    z2, z1 = 14.0, 14.0 + 710 * s2 + 0.42
    for i, (d, lam) in enumerate(letters):
        first = i < 4
        ks.path(d, s1 if first else s2, cx - 4.85, 0.55, z1 if first else z2, C['lime'] if lam else C['letter'], depth=0.34, bev=0.02, ox=92 if first else 4393, emi=(LETTER + i, 1.0))
    top = z1 + 710 * s1
    anchors['sign'] = [cx, 0.55, z2, z1, top, 9.7]
    for x in [cx - 4.6 + 9.2 * i / 6 for i in range(7)]:
        k.box(x, 0.95, H + .1, 0.1, 0.1, top - H - .15, C['iron2'], bev=0.012)
        k.tube([(x, 0.95, top - .6), (x, 3.2, H + .15)], 0.045, C['iron'])
    for z in (z2 - .16, z2 + .85, z1 - .2, z1 + 1.0, top + .02):
        k.box(cx, 0.88, z, 9.6, 0.1, 0.1, C['iron2'], bev=0.012)
        k.snow(cx, 0.88, z + .09, 9.5, 0.12, 0.06, seed=z)
    for i in range(6):
        a, b = cx - 4.6 + 9.2 * i / 6, cx - 4.6 + 9.2 * (i + 1) / 6
        k.tube([(a, 1.0, z2), (b, 1.0, z1 - .2)] if i % 2 else [(b, 1.0, z2), (a, 1.0, z1 - .2)], 0.025, C['iron'], n=4)
        k.tube([(a, 1.0, z1), (b, 1.0, top)] if i % 2 == 0 else [(b, 1.0, z1), (a, 1.0, top)], 0.025, C['iron'], n=4)


def fire_escape(k):
    c = C['iron']
    xa, xb, yo = 7.25, 10.95, -1.05
    lv = [4.72, 7.42, 10.08]
    for z in lv:
        for i in range(15):
            k.box(xa + (xb - xa) * (i + .5) / 15, yo / 2, z - .04, 0.1, abs(yo) - .02, 0.03, c, bev=0)
        for y in (yo, -0.04):
            k.box((xa + xb) / 2, y, z - .06, xb - xa, 0.05, 0.07, c, bev=0.008)
        for zz in (z + .5, z + .95):
            k.tube([(xa, -0.02, zz), (xa, yo, zz), (xb, yo, zz), (xb, -0.02, zz)], 0.02, c, n=5)
        for i in range(16):
            x = xa + (xb - xa) * i / 15
            k.box(x, yo, z, 0.022, 0.022, 0.95, c, bev=0)
        for x in (xa + .1, xb - .1):
            k.tube([(x, -0.02, z - .75), (x, yo + .1, z - .06)], 0.025, c, n=5)
        k.snow((xa + xb) / 2, yo / 2 - .1, z - .01, xb - xa - .2, 0.6, 0.09, seed=z + 40)
    for a, b, s in ((lv[0], lv[1], 1), (lv[1], lv[2], -1)):
        p, q = (xa + .5, xb - .7) if s > 0 else (xb - .5, xa + .7)
        for y in (yo + .16, yo + .56):
            k.tube([(p, y, a), (q, y, b - .05)], 0.025, c, n=5)
        for i in range(1, 11):
            t = i / 11
            k.box(p + (q - p) * t, yo + .36, a + (b - .05 - a) * t, 0.18, 0.4, 0.022, c, bev=0)


def yours(k, door, flip, lease):
    x0, x1, cx = 12.4, 19.6, 16.0
    T = dict(mat=TINT)
    k.wall(x0, x1, 0.12, 5.7, 0, 0.32, C['tint'], holes=[(12.95, 17.25, 0.62, 3.16), (17.72, 18.98, 0.12, 2.86)], **T)
    k.box(x0 + .15, 4, 0.1, 0.3, 7.6, 5.7, C['tint2'], seg=0.6, **T)
    k.box(x1 - .15, 4, 0.1, 0.3, 7.6, 5.7, C['tint2'], seg=0.5, **T)
    k.box(cx, 4, 5.6, 7.2, 7.8, 0.2, C['tint2'], seg=0.8, snow=True)
    k.box(cx, -0.05, 5.62, 7.6, 0.55, 0.26, C['tint2'], bev=0.05, **T)
    k.box(cx, -0.1, 5.86, 7.8, 0.68, 0.14, C['tint'], bev=0.03, **T)
    k.snow(cx, -0.08, 5.98, 7.7, 0.62, 0.2, seed=51)
    k.snow(cx, 4.2, 5.78, 7.0, 7.4, 0.3, seg=0.5, seed=52)
    for x in (x0 + .24, x1 - .24, 17.48):
        k.box(x, -0.07, 0.12, 0.36, 0.18, 5.5 if x != 17.48 else 3.1, C['tint2'], bev=0.03, **T)
        k.box(x, -0.09, 0.12, 0.44, 0.24, 0.34, C['tint2'], bev=0.03, **T)
    k.box(15.1, -0.05, 0.12, 4.4, 0.16, 0.42, C['tint2'], bev=0.03, **T)
    k.box(15.1, -0.09, 0.52, 4.5, 0.32, 0.1, C['white'], bev=0.02)
    k.snow(15.1, -0.1, 0.61, 4.4, 0.28, 0.1, seed=54)
    for x in (12.95, 17.25):
        k.box(x, 0, 0.6, 0.1, 0.14, 2.6, C['white'], bev=0.02)
    k.box(15.1, 0, 3.1, 4.4, 0.14, 0.1, C['white'], bev=0.02)
    # The blank sign: waiting for a name
    k.box(cx, -0.08, 3.98, 6.7, 0.2, 1.42, C['dark'], bev=0.05, segs=2)
    for z in (3.94, 5.38):
        k.box(cx, -0.1, z, 6.85, 0.26, 0.06, C['iron2'], bev=0.015)
    k.snow(cx, -0.1, 5.43, 6.8, 0.24, 0.1, seed=55)
    anchors['neon'] = [cx, -0.26, 4.7, 6.2, 1.15]
    # Awning, in the visitor's colour
    n = 12
    for i in range(n):
        a, b = 12.8 + 4.6 * i / n, 12.8 + 4.6 * (i + 1) / n
        c, m = (C['white'], CLOTH) if i % 2 else (C['tint'], TINT)
        k.quad([(a, -1.05, 3.3), (b, -1.05, 3.3), (b, -0.02, 3.86), (a, -0.02, 3.86)], c, seg=0.3, mat=m)
        k.quad([(a, -0.02, 3.85), (b, -0.02, 3.85), (b, -1.05, 3.29), (a, -1.05, 3.29)], c, seg=0.3, mat=m)
        k.box((a + b) / 2, -1.05, 3.06, b - a, 0.02, 0.25, c, bev=0, mat=m)
    k.snow(15.1, -0.36, 3.7, 4.4, 0.62, 0.13, seed=57)
    # Inside, dark until someone moves in: counter, shelves, lamps, flowers
    room(k, x0 + .3, x1 - .3, 3.4, C['wall'], C['floor'], YOURS, h=3.4)
    k.box(14.6, 2.1, 0.16, 2.7, 0.6, 0.95, C['tint'], bev=0.04, mat=TINT)
    k.box(14.6, 2.1, 1.11, 2.86, 0.74, 0.07, C['wood'], bev=0.02)
    for z in (1.5, 2.1, 2.65):
        k.box(15.2, 3.55, z, 4.4, 0.28, 0.05, C['wood'], bev=0.01)
        rnd = random.Random(z * 7)
        x = 13.15
        while x < 17.2:
            r = rnd.uniform(.06, .11)
            h = rnd.uniform(.14, .3)
            k.cyl(x + r, 3.55, z + .05, r, h, C[rnd.choice(['white', 'coral', 'teal', 'gold', 'rose', 'ice', 'cream'])], n=14, bev=0.012)
            x += 2 * r + rnd.uniform(.04, .16)
    for x in (13.6, 15.1, 16.6):
        pendant(k, x, 1.5, 2.55, YOURS, 'gold', top=3.4)
    k.cyl(13.7, 2.05, 1.18, 0.09, 0.24, C['white'], n=14, bev=0.01)
    rnd = random.Random(3)
    for i in range(14):
        a = rnd.uniform(0, 6.28)
        r = rnd.uniform(.03, .2)
        k.ball(13.7 + r * math.cos(a), 2.05 + r * math.sin(a), 1.62 + rnd.uniform(-.08, .1), 0.06, C[rnd.choice(['coral', 'rose', 'white', 'gold'])], n=8)
        k.tube([(13.7, 2.05, 1.4), (13.7 + r * math.cos(a), 2.05 + r * math.sin(a), 1.6)], 0.008, C['green'], n=4)
    for x in (17.68, 19.02):
        k.box(x, -0.02, 0.12, 0.1, 0.18, 2.84, C['white'], bev=0.02)
    k.box(18.35, -0.02, 2.86, 1.45, 0.2, 0.14, C['white'], bev=0.02)
    k.box(18.35, -0.4, 0.1, 1.5, 0.8, 0.09, C['stone'], bev=0.03, snow=True)
    # The door, hinged on its left edge
    d = Kit(door)
    for x in (0.05, 1.19):
        d.box(x, 0, 0, 0.1, 0.06, 2.66, C['tint'], bev=0.012, mat=TINT)
    for z, h in ((0, 0.5), (2.5, 0.16)):
        d.box(0.62, 0, z, 1.2, 0.06, h, C['tint'], bev=0.012, mat=TINT)
    d.box(1.1, -0.07, 1.05, 0.035, 0.05, 0.5, C['gold'], bev=0.012)
    anchors['door'] = [17.73, 0.2, 0.16]
    fl = Kit(flip)
    fl.box(0, 0, -0.2, 0.66, 0.03, 0.4, C['white'], bev=0.012)
    fl.text('Closed', F('TiltWarp'), 0.17, 0, -0.022, -0.06, C['coral'], depth=0.012, bev=0)
    fl.text('Open', F('TiltWarp'), 0.21, 0, 0.022, -0.075, C['green'], depth=0.012, bev=0, r=rot(z=180))
    anchors['flip'] = [18.35, 0.12, 1.72]
    ls = Kit(lease)
    ls.box(0, 0, -0.42, 2.1, 0.04, 0.84, C['white'], bev=0.012)
    ls.text('For lease', F('TiltWarp'), 0.42, 0, -0.03, 0.0, C['coral'], depth=0.02, bev=0)
    ls.text('Someone’s midnight customers', F('Fredoka'), 0.13, 0, -0.03, -0.26, C['dark'], depth=0.01, bev=0, fit=1.85)
    anchors['lease'] = [15.1, 0.24, 1.75]


def extras(k):
    # Neighbours closing the street at both ends
    for (x0, x1, h, c) in ((-31, -22.2, 9.2, 'grey'), (25.6, 35, 8.4, 'far')):
        hs = [(x, z) for x in [x0 + 1.3 + 1.9 * i for i in range(int((x1 - x0) / 1.9))] for z in (4.4, 6.6)]
        k.wall(x0, x1, 0.12, h, 0, 0.3, C[c], holes=[(x - .5, x + .5, z, z + 1.4) for x, z in hs], seg=0.5, mat=BRICK)
        k.box((x0 + x1) / 2, 3.6, h - .15, x1 - x0, 7, 0.2, C[c], seg=1.2, snow=True)
        k.box(x0 + .1, 3.6, 0.1, 0.2, 7, h, C[c], seg=0.9, mat=BRICK)
        k.box(x1 - .1, 3.6, 0.1, 0.2, 7, h, C[c], seg=0.9, mat=BRICK)
        k.box((x0 + x1) / 2, -0.1, h, x1 - x0 + .3, 0.5, 0.2, C['stone'], bev=0.03, snow=True)
        k.box((x0 + x1) / 2, -0.06, 3.2, x1 - x0 - .4, 0.16, 0.6, C['iron2'], bev=0.03, snow=True)
        k.box((x0 + x1) / 2, -0.04, 0.3, x1 - x0 - .8, 0.06, 2.7, C['iron2'], bev=0.02)
        for i in range(9):
            k.box((x0 + x1) / 2, -0.09, 0.45 + i * .28, x1 - x0 - .9, 0.05, 0.05, C['iron'], bev=0)
        for i, (x, z) in enumerate(hs):
            on = (i * 7) % 5 == 0
            window(k, x, z, 1.0, 1.4, frame='stone', glow=ALWAYS, power=.55 if on else .03, bars=(1, 1), pane=C['amber'] if on else C['far'])
    # Alley between Krish and Nest, and between the others
    for (a, b, h) in ((-14.1, -13.3, 3.2), (-6.95, -6.2, 3.4), (1.2, 2.0, 3.6), (11.6, 12.4, 3.4)):
        k.box((a + b) / 2, 1.2, 0.1, b - a, 0.2, h, C['brick2'], seg=0.4, mat=BRICK)
        k.snow((a + b) / 2, 1.2, h + .09, b - a, 0.3, 0.15, seed=a)
        k.mound((a + b) / 2, 0.4, 0.13, b - a + .2, 1.6, 0.5, seed=a)
    # Kerb, far kerb
    for y in (-3.62, -11.6):
        k.box(2, y, 0, 72, 0.2, 0.17, C['stone'], bev=0.03, seg=0.5)
    rnd = random.Random(8)
    # Ploughed snow along the kerb, with gaps where people cross
    x = -30
    while x < 34:
        w = rnd.uniform(1.8, 3.4)
        if not any(abs(x + w / 2 - g) < 1.5 for g in (-18.6, -8.4, 6.8, 18.3)):
            k.mound(x + w / 2, -3.9, 0.0, w, 1.35, rnd.uniform(.3, .55), seed=x)
        x += w * rnd.uniform(.8, 1.15)
    x = -34
    while x < 38:
        w = rnd.uniform(3.5, 7)
        k.mound(x + w / 2, -13.4, 0.0, w * 1.3, 4.2, rnd.uniform(.6, 1.15), seed=x + 100)
        x += w * .8
    for x in (-22.0, -13.7, 1.62, 12.02, 20.1):
        lamp(k, x)
    # Streetcar wires, and lights strung across the street
    for y in (-6.0, -9.2):
        k.tube([(x, y, 6.15) for x in range(-36, 40, 2)], 0.014, C['iron'], n=4)
    for x in (-24.5, -7.0, 11.9, 24.5):
        k.tube([(x, -0.2, 6.9), (x, -6, 6.3), (x, -9.2, 6.3), (x, -12.6, 6.9)], 0.014, C['iron'], n=4)
    string_lights(k, (-13.7, -3.05, 4.9), (1.62, -3.05, 4.9), 0.85, 26, STREET, ['amber'])
    string_lights(k, (1.62, -3.05, 4.9), (12.02, -3.05, 4.9), 0.7, 18, STREET, ['amber'])
    string_lights(k, (-22.0, -3.05, 4.9), (-13.7, -3.05, 4.9), 0.6, 15, STREET, ['amber'])
    string_lights(k, (12.02, -3.05, 4.9), (20.1, -3.05, 4.9), 0.6, 15, STREET, ['amber'])
    # Hydrant
    hx, hy = -6.6, -2.9
    k.cyl(hx, hy, 0.13, 0.15, 0.07, C['red'], n=16)
    k.cyl(hx, hy, 0.2, 0.11, 0.42, C['red'], n=16)
    k.ball(hx, hy, 0.63, 0.125, C['red'], n=14)
    k.cyl(hx, hy, 0.48, 0.05, 0.36, C['gold'], n=10, axis='x')
    k.ball(hx, hy, 0.75, 0.13, WHITE, n=10, s=(1, 1, .5), mat=SNOW)
    # Bench
    bx, by = -3.5, -2.7
    for i in range(4):
        k.box(bx, by - .2 + i * .13, 0.55, 1.7, 0.1, 0.045, C['wood'], bev=0.012)
    for i in range(3):
        k.box(bx, by - .3, 0.72 + i * .15, 1.7, 0.045, 0.11, C['wood'], bev=0.012)
    for s in (-.72, .72):
        k.tube([(bx + s, by + .25, .13), (bx + s, by + .2, .54), (bx + s, by - .24, .54), (bx + s, by - .32, 1.15)], 0.028, C['iron'])
        k.tube([(bx + s, by - .26, .54), (bx + s, by - .32, .13)], 0.028, C['iron'])
    k.snow(bx, by, 0.59, 1.6, 0.42, 0.12, seed=61)
    # Bicycle leaning on the studio
    bike(k, 2.95, -0.42)
    # Post and paper boxes
    for (x, c) in ((11.95, 'teal'), (12.5, 'gold')):
        k.box(x, -2.65, 0.32, 0.42, 0.4, 0.72, C[c], bev=0.04)
        k.box(x, -2.87, 0.62, 0.3, 0.02, 0.28, C['dark'], bev=0.01)
        for s in (-.15, .15):
            k.box(x + s, -2.65, 0.13, 0.05, 0.3, 0.2, C['iron'], bev=0.01)
        k.snow(x, -2.65, 1.03, 0.4, 0.38, 0.13, seed=x)
    # Phone box, for the contact page
    bx, by = 21.9, -1.1
    for sx in (-.5, .5):
        for sy in (-.5, .5):
            k.box(bx + sx, by + sy, 0.13, 0.09, 0.09, 2.35, C['navy'], bev=0.015)
    k.box(bx, by, 0.12, 1.12, 1.12, 0.1, C['navy2'], bev=0.02)
    k.box(bx, by, 2.42, 1.18, 1.18, 0.42, C['navy'], bev=0.05, segs=2)
    k.snow(bx, by, 2.82, 1.14, 1.14, 0.24, seed=71)
    k.text('Phone', F('TiltWarp'), 0.27, bx, by - .6, 2.54, C['letter'], depth=0.03, emi=(STREET, 0.95))
    k.box(bx, by + .5, 0.2, 0.95, 0.05, 2.2, C['navy2'], bev=0.01)
    k.box(bx, by + .38, 1.0, 0.42, 0.2, 0.72, C['iron2'], bev=0.03)
    k.box(bx + .08, by + .26, 1.2, 0.2, 0.03, 0.26, C['stone'], bev=0.01)
    k.tube([(bx - .12, by + .2, 1.14), (bx - .12, by + .16, 1.35), (bx - .12, by + .2, 1.56)], 0.035, C['dark'], n=8)
    k.box(bx, by, 2.36, 0.8, 0.8, 0.05, C['warm'], bev=0.01, emi=(STREET, 0.9))
    for sx in (-.5, .5):
        for z in (0.9, 1.6):
            k.box(bx + sx, by, z, 0.03, 0.95, 0.03, C['navy'], bev=0)
    anchors['phone'] = [bx, by, 1.4]
    tree(k, 24.3, -1.0, 5.0, seed=4)
    tree(k, 22.9, 2.6, 5.6, seed=9)
    tree(k, 20.9, 3.0, 5.2, seed=14)
    tree(k, -23.4, -1.6, 4.8, seed=21)
    k.mound(23, 3, 0.1, 7.5, 7.5, 0.55, seed=81)


def bike(k, x, y):
    c = C['teal']
    r = 0.33
    a, b = (x, y, .13 + r), (x + 1.02, y, .13 + r)
    for (wx, wy, wz) in (a, b):
        k.tube([(wx + r * math.cos(t), wy, wz + r * math.sin(t)) for t in [i * math.pi / 14 for i in range(29)]], 0.022, C['dark'], n=6)
        for i in range(7):
            t = i * math.pi / 7
            k.tube([(wx - r * math.cos(t), wy, wz - r * math.sin(t)), (wx + r * math.cos(t), wy, wz + r * math.sin(t))], 0.004, C['stone'], n=3)
    crank, seat, head = (x + .44, y, .42), (x + .32, y, .95), (x + .86, y, .98)
    for p, q in ((crank, seat), (seat, head), (crank, head), (a, crank), (a, seat), (head, b)):
        k.tube([p, q], 0.018, c, n=6)
    k.tube([(x + .3, y, .93), (x + .28, y, 1.05)], 0.014, C['stone'], n=5)
    k.box(x + .28, y, 1.05, 0.26, 0.12, 0.05, C['wood2'], bev=0.02)
    k.tube([(x + .86, y, .97), (x + .84, y, 1.12), (x + .84, y - .24, 1.14)], 0.014, C['stone'], n=5)
    k.tube([(x + .84, y, 1.12), (x + .84, y + .24, 1.14)], 0.014, C['stone'], n=5)
    k.snow(x + .28, y, 1.1, .24, .12, .06, seed=91)


def skyline(k):
    rnd = random.Random(42)
    for row, (y, lo, hi, step) in enumerate(((34, 9, 17, 7.5), (56, 15, 28, 9), (84, 22, 44, 11))):
        x = -95 - row * 22
        while x < 105 + row * 22:
            w = rnd.uniform(step * .55, step * .95)
            h = rnd.uniform(lo, hi) * (1.15 if abs(x - 10) < 45 else .75)
            if not (row == 2 and abs(x - 25) < 9):
                k.box(x, y + rnd.uniform(-3, 3), 0, w, w, h, C['far'], bev=0, seg=0, emi=(ALWAYS, 0.2 + .3 * rnd.random()))
                if rnd.random() < .45:
                    k.box(x, y, h, w * .5, w * .5, h * .09, C['far'], bev=0, seg=0)
            x += w * rnd.uniform(1.0, 1.3)
    # The tower
    x, y = 25, 80
    k.cyl(x, y, 0, 2.1, 41, C['far'], r2=0.75, n=12, seg=0)
    k.cyl(x, y, 37.6, 1.0, 1.0, C['far'], r2=2.7, n=20, seg=0)
    k.cyl(x, y, 38.6, 2.9, 1.3, C['far'], n=20, seg=0, emi=(ALWAYS, 1.0))
    k.cyl(x, y, 39.9, 2.5, 1.0, C['far'], r2=1.0, n=20, seg=0)
    k.cyl(x, y, 41, 0.75, 6.5, C['far'], r2=0.5, n=10, seg=0)
    k.cyl(x, y, 47.4, 0.85, 0.6, C['far'], n=12, seg=0, emi=(ALWAYS, 1.0))
    k.cyl(x, y, 48, 0.32, 10, C['far'], r2=0.05, n=8, seg=0)


def tram(k):
    L, W = 13.0, 2.4
    for i, (z, h, c) in enumerate(((0.42, 0.95, 'red'), (1.36, 0.16, 'cream'), (2.55, 0.34, 'red'))):
        k.box(0, 0, z, L, W, h, C[c], bev=0.12 if c == 'red' else 0.03, segs=3, seg=1.0)
    k.box(0, 0, 2.86, L - .7, W - .5, 0.22, C['cream'], bev=0.09, segs=3, seg=1.0)
    k.snow(0, 0, 3.06, L - 1.2, W - .8, 0.14, seg=0.5, seed=5)
    k.box(0, 0, 1.45, L - .1, W - .1, 1.15, C['warm'], bev=0.1, segs=2, seg=0.8, emi=(ALWAYS, 0.85), mat=PANE)
    for i in range(12):
        x = -L / 2 + .35 + i * (L - .7) / 11
        for y in (-W / 2, W / 2):
            k.box(x, y, 1.42, 0.13, 0.05, 1.2, C['red'], bev=0.01, seg=0)
    for x in (-3.2, 3.2):
        for s in (-.42, .42):
            k.box(x + s, -W / 2 - .01, 0.5, 0.78, 0.05, 2.0, C['cream'], bev=0.02, seg=0)
            k.box(x + s, -W / 2 - .03, 1.1, 0.56, 0.03, 1.25, C['warm'], bev=0.01, seg=0, emi=(ALWAYS, 0.7), mat=PANE)
    for x in (-4.4, 4.4):
        k.box(x, 0, 0.12, 2.4, 1.9, 0.34, C['iron'], bev=0.05, seg=0)
        for s in (-.7, .7):
            for y in (-1, 1):
                k.cyl(x + s, y, 0.3, 0.3, 0.12, C['iron2'], n=18, axis='y', bev=0.015)
    for s in (-1, 1):
        k.ball(s * L / 2, 0, 0.98, 0.15, C['warm'], n=12, emi=(ALWAYS, 1.0))
    k.box(0, -W / 2 - .02, 2.56, 4.0, 0.04, 0.3, C['dark'], bev=0.01, seg=0)
    k.text('OPEN ALL NIGHT', F('TiltWarp'), 0.24, 0, -W / 2 - .045, 2.63, C['amber'], depth=0.01, bev=0, emi=(ALWAYS, 1.0))
    k.tube([(-.6, 0, 3.1), (.5, 0, 4.6), (-.5, 0, 6.1)], 0.03, C['iron'])
    k.box(-.5, 0, 6.1, 0.08, 1.2, 0.04, C['iron'], bev=0.01, seg=0)


def plane(k):
    w = C['white']
    k.cyl(0, 0, 0, 0.115, 1.0, w, n=18, axis='x')
    k.ball(0.5, 0, 0, 0.115, w, n=16, s=(1.7, 1, 1))
    k.cyl(-.68, 0, 0.02, 0.03, 0.4, w, r2=0.113, n=16, axis='x')
    for s in (-1, 1):
        for (pts, z, t) in (([(.18, 0), (-.08, 0), (-.34, .82), (-.22, .82)], -.03, .022), ([(-.62, 0), (-.8, 0), (-.92, .3), (-.82, .3)], .04, .016)):
            bm = bmesh.new()
            a = [bm.verts.new((px, s * py, z)) for px, py in pts]
            b = [bm.verts.new((px, s * py, z + t)) for px, py in pts]
            bm.faces.new(a)
            bm.faces.new(b[::-1])
            for i in range(4):
                bm.faces.new((a[i], a[(i + 1) % 4], b[(i + 1) % 4], b[i]))
            bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
            k.L.add(bm, w)
        k.cyl(.06, s * .3, -.09, 0.045, 0.2, C['gold'], n=12, axis='x')
    k.prism([(-.62, .05), (-.84, .05), (-.96, .38), (-.84, .38)], -.012, .012, C['gold'])
    k.box(0, 0, -0.005, 1.0, 0.236, 0.02, C['gold'], bev=0, seg=0)


def customer(parts):
    """A person in an orange parka and a cream toque, about 1.65 m, facing the viewer. Each limb hangs from its joint."""
    b = Kit(parts['body'])
    b.cyl(0, 0, 0.56, 0.27, 0.12, C['coral'], r2=0.29, n=22, bev=0.03)
    b.ball(0, 0, 0.88, 0.3, C['coral'], n=24, s=(1, .84, 1.18))
    b.ball(0, 0, 1.12, 0.2, C['coral'], n=20, s=(1.05, .85, .9))
    b.tube([(0, -.252, .6), (0, -.262, .8), (0, -.24, 1.0), (0, -.17, 1.18)], 0.012, C['scarf'], n=5)
    for s in (-1, 1):
        b.box(s * .14, -.225, 0.68, 0.12, 0.04, 0.12, C['red'], bev=0.015)
    b.tube([(.155 * math.cos(t), .13 * math.sin(t), 1.25 + .02 * math.sin(t)) for t in [i * math.pi / 8 for i in range(17)]], 0.055, C['scarf'], n=8)
    b.box(.09, -.2, 0.98, 0.09, 0.05, 0.26, C['scarf'], bev=0.02, r=rot(y=-10))
    h = Kit(parts['head'])
    h.ball(0, 0, .16, 0.165, C['skin'], n=24, s=(1, .95, 1.06))
    h.ball(0, .01, .235, 0.178, C['cream'], n=24, s=(1, .98, .85))
    h.tube([(.168 * math.cos(t), .01 + .162 * math.sin(t), .2 - .012 * math.sin(t)) for t in [i * math.pi / 10 for i in range(21)]], 0.036, C['scarf'], n=8)
    h.ball(0, .02, .42, 0.062, C['white'], n=12)
    for s in (-1, 1):
        h.ball(s * .058, -.148, .135, 0.016, C['dark'], n=8, s=(1, .6, 1.25))
        h.ball(s * .162, .02, .12, 0.03, C['skin2'], n=8, s=(.5, 1, 1))
        h.ball(s * .085, -.135, .085, 0.024, C['rose'], n=8, s=(1, .4, .7))
    h.ball(0, -.165, .105, 0.02, C['skin2'], n=8)
    h.tube([(-.035, -.151, .06), (0, -.158, .048), (.035, -.151, .06)], 0.006, C['boot'], n=4)
    l = Kit(parts['armL'])
    l.tube([(0, 0, .02), (-.03, 0, -.12), (-.045, -.01, -.28), (-.04, -.02, -.42)], 0.068, C['coral'], n=10)
    l.ball(0, 0, .02, 0.07, C['coral'], n=12)
    l.ball(-.04, -.02, -.46, 0.066, C['scarf'], n=12, s=(.9, 1, 1.15))
    r = Kit(parts['armR'])
    r.tube([(0, 0, .02), (.05, -.02, -.12), (.055, -.05, -.2), (.03, -.15, -.2), (-.02, -.26, -.14)], 0.066, C['coral'], n=10)
    r.ball(0, 0, .02, 0.07, C['coral'], n=12)
    r.ball(-.03, -.285, -.12, 0.062, C['scarf'], n=12)
    r.box(-.05, -.315, -.13, 0.085, 0.016, 0.17, C['dark'], bev=0.008, r=rot(x=-28))
    r.box(-.05, -.3, -.12, 0.07, 0.006, 0.145, C['ice'], bev=0.0, r=rot(x=-28), emi=(ALWAYS, 1.0))
    for s, n in ((-1, 'legL'), (1, 'legR')):
        g = Kit(parts[n])
        g.tube([(0, 0, .05), (0, 0, -.2), (0, 0, -.42)], 0.088, C['jeans'], n=12)
        g.cyl(0, 0, -.6, 0.085, 0.24, C['boot'], r2=0.095, n=16, bev=0.02)
        g.ball(0, -.07, -.565, 0.09, C['boot'], n=14, s=(.9, 1.45, .7))
        g.cyl(0, 0, -.4, 0.105, 0.05, C['scarf'], n=16, bev=0.02)


def objects(o):
    """The five services, as things on a plinth. Each stands on z = 0, about 0.85 m tall."""
    # 1 Website: a page with a shop's awning
    k = Kit(o[0])
    k.box(0, 0, 0.0, 0.5, 0.3, 0.04, C['wood2'], bev=0.012)
    k.box(0, 0, 0.04, 0.78, 0.07, 0.66, C['white'], bev=0.03, segs=2)
    k.box(0, -.037, 0.6, 0.74, 0.012, 0.07, C['navy'], bev=0.005)
    for i, c in enumerate(('coral', 'gold', 'teal')):
        k.ball(-.32 + i * .055, -.047, .635, 0.014, C[c], n=8)
    k.box(-.17, -.04, .43, .34, .012, .06, C['dark'], bev=.005)
    k.box(-.22, -.04, .35, .24, .012, .06, C['dark'], bev=.005)
    k.box(-.25, -.045, .16, .18, .02, .08, C['lime'], bev=.012, emi=(ALWAYS, .5))
    k.box(.2, -.04, .14, .28, .012, .36, C['ice'], bev=.01, emi=(ALWAYS, .3))
    for i in range(8):
        a = -.42 + i * .105
        c = C['coral'] if i % 2 == 0 else C['white']
        k.prism([(a, .72), (a + .105, .72), (a + .105, .74), (a, .74)], -.2, -.03, c)
        k.quad([(a, -.21, .70), (a + .105, -.21, .70), (a + .105, .03, .83), (a, .03, .83)], c)
        k.box(a + .0525, -.21, .645, .105, .01, .06, c, bev=.004)
    # 2 Booking: a calendar with one day taken
    k = Kit(o[1])
    k.box(0, .02, 0, .72, .22, .05, C['wood2'], bev=.015)
    k.box(0, 0, .05, .74, .06, .72, C['white'], bev=.03, segs=2, r=rot(x=8))
    k.box(0, -.0, .6, .75, .075, .17, C['coral'], bev=.03, segs=2, r=rot(x=8))
    for s in (-.2, .2):
        k.tube([(s, -.05, .72), (s, -.06, .82), (s, .06, .84), (s, .08, .74)], .016, C['iron2'], n=8)
    for r in range(4):
        for c in range(5):
            on = (r, c) == (2, 3)
            z = .5 - r * .115
            k.box(-.27 + c * .135, -.022 - (.4 - z) * .14, z - .045, .1, .02 if not on else .045, .085, C['lime'] if on else C['stone'], bev=.01, r=rot(x=8), emi=(ALWAYS, .75 if on else 0))
    k.cyl(.46, -.2, 0, .14, .03, C['wood2'], n=20, bev=.008)
    k.ball(.46, -.2, .03, .115, C['gold'], n=20, s=(1, 1, .8))
    k.cyl(.46, -.2, .115, .014, .035, C['gold'], n=8)
    # 3 Search: a lens over the answers
    k = Kit(o[2])
    for i, (w, c) in enumerate(((.7, 'white'), (.7, 'white'), (.7, 'white'))):
        z = .08 + i * .2
        k.box(-.04, .06, z, w, .05, .155, C[c], bev=.025, segs=2)
        k.box(-.26, .03, z + .045, .07, .02, .07, C[('teal', 'rose', 'gold')[i]], bev=.01)
        k.box(-.02, .032, z + .085, .32, .012, .026, C['navy'], bev=0)
        k.box(-.07, .032, z + .04, .22, .012, .02, C['stone'], bev=0)
    k.box(0, .06, 0, .6, .24, .05, C['wood2'], bev=.015)
    lx, lz = .12, .54
    k.tube([(lx + .23 * math.cos(t), -.1, lz + .23 * math.sin(t)) for t in [i * math.pi / 16 for i in range(33)]], .03, C['gold'], n=10)
    k.cyl(lx, -.1, lz, .215, .012, C['ice'], n=32, axis='y', emi=(ALWAYS, .22))
    k.tube([(lx + .165, -.1, lz - .165), (lx + .23, -.1, lz - .23)], .028, C['gold'], n=10)
    k.tube([(lx + .22, -.1, lz - .22), (lx + .42, -.1, lz - .42)], .042, C['navy'], n=12)
    # 4 Profiles: a pin on its corner of the map
    k = Kit(o[3])
    k.box(0, 0, 0, .78, .6, .05, C['cream'], bev=.02)
    for (x, y, w, d, c) in ((-.22, .14, .24, .2, 'green2'), (.2, -.14, .28, .18, 'ice'), (.22, .16, .2, .14, 'stone'), (-.2, -.15, .2, .16, 'stone')):
        k.box(x, y, .045, w, d, .025, C[c], bev=.008)
    prof = [(0, .0), (.03, .06), (.1, .2), (.17, .34), (.205, .46), (.2, .55), (.165, .64), (.1, .7), (0, .72)]
    bm = bmesh.new()
    n = 28
    rings = [[bm.verts.new((r * math.cos(6.28318 * i / n), r * math.sin(6.28318 * i / n), z + .06)) for i in range(n)] for r, z in prof[1:-1]]
    lo, hi = bm.verts.new((0, 0, .06)), bm.verts.new((0, 0, .78))
    for i in range(n):
        j = (i + 1) % n
        bm.faces.new((lo, rings[0][j], rings[0][i]))
        bm.faces.new((hi, rings[-1][i], rings[-1][j]))
        for a, b in zip(rings, rings[1:]):
            bm.faces.new((a[i], a[j], b[j], b[i]))
    k.L.add(bm, C['coral'])
    k.cyl(0, -.185, .56, .09, .05, C['white'], n=24, axis='y', bev=.012)
    # 5 Calls answered: a telephone
    k = Kit(o[4])
    k.box(0, 0, 0, .7, .5, .06, C['teal'], bev=.03, segs=2)
    k.prism([(-.3, .05), (.3, .05), (.2, .34), (-.2, .34)], -.2, .2, C['teal'], bev=.035)
    k.cyl(0, -.2, .2, .13, .05, C['cream'], n=26, axis='y', bev=.012)
    for i in range(9):
        a = math.radians(-60 + i * 33)
        k.cyl(.088 * math.sin(a), -.23, .2 + .088 * math.cos(a), .02, .02, C['teal'], n=10, axis='y')
    k.tube([(-.3, 0, .42), (-.22, 0, .49), (0, 0, .51), (.22, 0, .49), (.3, 0, .42)], .045, C['cream'], n=12)
    for s in (-1, 1):
        k.cyl(s * .3, 0, .33, .085, .1, C['cream'], r2=.06, n=18, bev=.015)
    for i, r in enumerate((.14, .22, .3)):
        for s in (-1, 1):
            k.tube([(s * (.34 + r * math.cos(t)), -.02, .55 + r * math.sin(t)) for t in [math.radians(-28 + q * 8) for q in range(8)]], .014, C['lime'], n=6, emi=(ALWAYS, .9 - .25 * i))
