"""The house in the bubble: Nest & Rest's own colours (cream boards, white roof, navy trim, teal door), with a bucket of suds
on the step. The ground is a disc 7 units across."""
import sys; sys.path.insert(0, __file__.rsplit('/', 1)[0])
from kit import *

reset(); rng = np.random.default_rng(5)
W, D, HT, RISE = 3.0, 2.3, 1.42, 1.12  # wide (x), deep (y), wall height, how much the roof rises
lathe('ground', smooth_profile([(3.02, -.62), (3.3, -.52), (3.45, -.3), (3.42, -.1), (3.25, .0), (2.9, .03), (2.0, .035), (1.0, .04), (.002, .04)], 4), 72, 'z', caps=(True, False), mat='snow')
for x, y, r, h in ((-2.5, 1.2, .62, .2), (2.35, 1.35, .7, .24), (2.3, -1.6, .5, .16), (-2.2, -1.7, .42, .13)):
    move(lathe('drift', [(r * math.cos(a), h * math.sin(a)) for a in np.linspace(0, math.pi / 2, 7)], 28, caps=(False, False), mat='snow'), (x, y, .02))
box('plinth', (W + .1, D + .1, .14), (0, 0, .09), .03, 3, mat='stone')
# walls in boards; the front (y = -D/2) and the sides up to the gable
n = 13; bh = HT / n
for i in range(n):
    z = .16 + bh * (i + .5); dice(box('board', (W, D, bh * .98), (0, 0, z), .016, 2, mat='wall'), .3)
m = 10; gh = RISE / m
for i in range(m):  # the gables, at both ends of x
    d = D * (1 - (i + .55) / m); 
    if d > .16: dice(box('gable', (W, d, gh * .98), (0, 0, .16 + HT + gh * (i + .5)), .014, 2, mat='wall'), .4)
for x in (-1, 1):
    for y in (-1, 1): box('corner', (.15, .15, HT), (x * W / 2, y * D / 2, .16 + HT / 2), .03, 3, mat='trim')
# roof: navy board under a thick white quilt
ang = math.atan2(RISE, D / 2); L = math.hypot(D / 2, RISE) + .42
for s in (-1, 1):
    c = (0, s * (D / 4 + .1), .16 + HT + RISE / 2 + .035)
    dice(box('rafter', (W + .62, L, .1), (0, c[1], c[2]), .025, 3, (-s * ang, 0, 0), mat='navy'), .4)
    k = (math.sin(ang) * .14, math.cos(ang) * .14); dice(box('quilt', (W + .7, L + .02, .21), (0, c[1] + s * k[0], c[2] + k[1]), .095, 4, (-s * ang, 0, 0), mat='snow'), .5)
move(tube('ridge', [(x, 0, 0) for x in np.linspace(-(W + .66) / 2, (W + .66) / 2, 9)], .13, 18, mat='snow'), (0, 0, .16 + HT + RISE + .19))
# chimney
box('chimney', (.42, .42, 1.0), (.86, .42, .16 + HT + RISE - .02), .02, 2, mat='brick')
for i in range(5): box('course', (.445, .445, .012), (.86, .42, .16 + HT + RISE + .02 + i * .1), 0, mat='mortar')
box('cap', (.54, .54, .1), (.86, .42, .16 + HT + RISE + .5), .03, 3, mat='trim'); box('capsnow', (.5, .5, .1), (.86, .42, .16 + HT + RISE + .58), .045, 5, mat='snow')


def window(x, y, z, w, h, side=False):
    r = (0, 0, math.pi / 2) if side else (0, 0, 0)
    put = lambda dx, dy, dz: (x + (dy if side else dx), y + (dx if side else dy), z + dz)
    out = 1 if side and x > 0 else -1
    box('glass', (w, .04, h), put(0, .02 * out, 0), 0, 0, r, mat='glass')
    for dx, dz, a, b in ((0, h / 2, w + .16, .09), (0, -h / 2, w + .16, .09), (w / 2, 0, .09, h + .08), (-w / 2, 0, .09, h + .08), (0, 0, .04, h), (0, 0, w, .04)):
        box('frame', (a, .1, b), put(dx, .045 * out, dz), .015, 2, r, mat='trim')
    box('sill', (w + .26, .17, .07), put(0, .08 * out, -h / 2 - .07), .025, 3, r, mat='trim')
    box('sillsnow', (w + .2, .15, .06), put(0, .085 * out, -h / 2 - .015), .028, 2, r, mat='snow')


F = -D / 2; S_ = W / 2
window(-.9, F, 1.0, .62, .66); window(.98, F, 1.0, .62, .66)
for s in (-1, 1): window(s * S_, 0, 1.0, .8, .64, True)
o = lambda s: s * (S_ + .02)
for s in (-1, 1):  # a round window up in each gable
    move(lathe('round', [(.23, 0), (.23, .04)], 32, 'x', mat='glass'), (s * S_ - (.0 if s > 0 else .04), 0, .16 + HT + .38))
    c = np.linspace(0, TAU, 41); tube('hoop', np.column_stack([np.full(41, s * (S_ + .035)), .25 * np.cos(c), .16 + HT + .38 + .25 * np.sin(c)]), .045, 10, caps=(False, False), mat='trim')
# door, porch roof, steps, path
box('door', (.62, .08, 1.12), (.06, F - .02, .16 + .57), .02, 3, mat='teal')
for dz in (.27, -.22): box('panel', (.42, .03, .36), (.06, F - .065, .72 + dz), .012, 3, mat='teal2')
for dx, dz, a, b in ((-.36, 0, .1, 1.2), (.36, 0, .1, 1.2), (0, .6, .82, .1)): box('jamb', (a, .13, b), (.06 + dx, F - .035, .74 + dz), .02, 3, mat='trim')
move(lathe('knob', [(.045 * math.sin(a) + 1e-3, .045 * math.cos(a)) for a in np.linspace(math.pi, 0, 9)], 16, 'y', caps=(False, False), mat='metal'), (.27, F - .11, .7))
box('porch', (1.12, .62, .07), (.06, F - .27, 1.53), .02, 3, (.32, 0, 0), mat='navy'); box('porchsnow', (1.16, .64, .13), (.06, F - .29, 1.615), .06, 4, (.32, 0, 0), mat='snow')
for dx in (-.44, .44): tube('post', [(.06 + dx, F - .47, z) for z in np.linspace(.1, 1.44, 5)], .038, 14, mat='trim')
box('step', (1.05, .6, .16), (.06, F - .32, .1), .035, 4, mat='stone'); box('step2', (.86, .28, .09), (.06, F - .74, .07), .03, 4, mat='stone')
for i, (x, y, r) in enumerate(((.1, -2.2, .2), (-.12, -2.62, .19), (.12, -3.02, .17))): move(lathe('slab', [(r * .92, 0), (r, .02), (r, .045), (r * .93, .06), (.002, .062)], 28, caps=(False, False), mat='stone'), (x, y, .02), scale=(1.25, .85, 1))


def tree(x, y, s):
    tube('trunk', [(x, y, z) for z in np.linspace(0, .4 * s, 3)], .09 * s, 12, mat='bark')
    for i, (r, z, h) in enumerate(((.62, .3, .72), (.5, .72, .64), (.36, 1.1, .6))):
        pr = smooth_profile([(.03, 0), (r * .9, .02), (r, .09), (r * .72, .24 * 1), (r * .3, h * .72), (.03, h), (.002, h + .01)], 4)
        move(lathe('tree', pr, 26, caps=(False, False), mat='tree'), (x, y, z * s), scale=(s,) * 3)
        a = [(q[0] * .8, q[1] + .035) for q in pr if q[1] > h * .3]; move(lathe('treesnow', [(a[0][0] * .7, a[0][1] - .03), *a], 26, caps=(False, False), mat='snow'), (x, y, z * s), scale=(s,) * 3)


tree(-2.25, .35, 1.05); tree(2.45, .1, .82); tree(-1.95, -1.25, .62); tree(2.05, 1.3, 1.15)
# bucket of suds, a brush
B = (.98, F - .5)
move(lathe('bucket', [(.17, 0), (.18, .01), (.225, .34), (.24, .345), (.24, .37), (.215, .37), (.2, .3)], 40, caps=(True, False), mat='yellow'), (*B, .04))
c = np.linspace(0, math.pi, 21); tube('bail', np.column_stack([B[0] + .235 * np.cos(c), np.full(21, B[1]) - .12 * np.sin(c), .39 + .16 * np.sin(c)]), .012, 8, mat='metal')
for i in range(16):
    a = rng.uniform(0, TAU); q = rng.uniform(0, .15); r = rng.uniform(.05, .09)
    bpy.ops.mesh.primitive_uv_sphere_add(segments=14, ring_count=8, radius=r, location=(B[0] + q * math.cos(a), B[1] + q * math.sin(a), .4 + rng.uniform(0, .06) + (.15 - q) * .4)); o_ = bpy.context.object; o_['mat'] = 'suds'; o_.data.shade_smooth()
tube('stick', [(1.42 + t * -.06, F - .16 + t * .1, .1 + t * 1.3) for t in np.linspace(0, 1, 4)], .026, 10, mat='wood'); box('brush', (.36, .13, .11), (1.42, F - .17, .1), .035, 4, mat='teal')
apply_all(); bake_ao(40, .9); pack('house')
