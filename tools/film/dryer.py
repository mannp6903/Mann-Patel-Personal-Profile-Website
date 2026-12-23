"""Samp's hair dryer: a glossy barrel with metal at both ends. It blows along +x; about 6 units long."""
import sys; sys.path.insert(0, __file__.rsplit('/', 1)[0])
from kit import *

reset()
# barrel: a long smooth curve, wider at the back
lathe('barrel', [(r, h) for h, r in smooth_profile([(-1.72, 1.0), (-1.6, 1.1), (-1.2, 1.17), (-.5, 1.12), (.4, .96), (1.2, .82), (1.66, .765), (1.72, .74)], 9)], 88, 'x', caps=(False, False), mat='shell')
for x, r, w, t in ((-1.76, 1.03, .16, .075), (1.76, .75, .17, .07)):  # metal rings
    a = np.linspace(0, TAU, 14, endpoint=False)
    lathe('ring', [(r + t * math.sin(q) * (1 if math.sin(q) > 0 else .6), x + w / 2 * math.cos(q)) for q in np.append(a, TAU)][::-1], 88, 'x', caps=(False, False), mat='metal')
# back: a dark dome behind a grille
lathe('dome', [(1.0, -1.74), (.8, -1.84), (.45, -1.92), (.002, -1.95)][::-1], 56, 'x', caps=(False, False), mat='dark')
dx = lambda r: -2.0 - .2 * (1 - (r / .98) ** 2)
for r in np.linspace(.16, .94, 8):
    c = np.linspace(0, TAU, 73); tube('grille', np.column_stack([np.full(73, dx(r)), r * np.cos(c), r * np.sin(c)]), .022, 7, caps=(False, False), mat='metal')
for i in range(20):
    a = i / 20 * TAU; rr = np.linspace(.16, 1.0, 9); tube('spoke', np.column_stack([[dx(q) + .02 for q in rr], rr * math.cos(a), rr * math.sin(a)]), .018, 6, mat='metal')
lathe('cap', [(.001, -2.31), (.1, -2.3), (.165, -2.25), (.18, -2.17), (.15, -2.12)], 32, 'x', caps=(False, False), mat='metal')
# nozzle: round where it joins, a wide slot at the tip
def rr_ring(w, h, n=88, p=4.0):
    a = np.linspace(0, TAU, n, endpoint=False); c, s = np.cos(a), np.sin(a); k = (np.abs(c / w) ** p + np.abs(s / h) ** p) ** (-1 / p); return np.column_stack([k * c, k * s])
N = smooth_profile([(1.84, .70, .70, 2), (2.05, .70, .68, 2.1), (2.5, .78, .52, 2.6), (3.0, .93, .3, 3.4), (3.28, 1.0, .2, 4), (3.34, .985, .185, 4)], 7)
I = [(3.33, .945, .145, 4), (2.9, .82, .2, 3)]
loft('nozzle', [np.column_stack([np.full(88, x), rr_ring(w, h, p=p)[:, 0], rr_ring(w, h, p=p)[:, 1]]) for x, w, h, p in [*N, *I]], caps=(False, True), mat='dark2')
# handle: leans back a little, rounder at the bottom
H = smooth_profile([(-.42, -.72, .50, .40), (-.46, -1.0, .43, .36), (-.54, -1.4, .385, .335), (-.68, -2.1, .38, .33), (-.84, -2.8, .40, .34), (-.93, -3.2, .41, .345), (-.96, -3.32, .37, .31)], 8)
loft('handle', [np.column_stack([x + rr_ring(a, b, 56, 2.5)[:, 0], rr_ring(a, b, 56, 2.5)[:, 1], z + rr_ring(a, b, 56, 2.5)[:, 0] * .2]) for x, z, a, b in H], mat='shell')
loft('foot', [np.column_stack([x + rr_ring(a, b, 56, 2.5)[:, 0], rr_ring(a, b, 56, 2.5)[:, 1], z + rr_ring(a, b, 56, 2.5)[:, 0] * .2]) for x, z, a, b in ((-.945, -3.27, .40, .34), (-.95, -3.3, .43, .365), (-.965, -3.4, .43, .365), (-.97, -3.44, .39, .33))], mat='metal')
for z, m in ((-1.32, 'metal'), (-1.72, 'metal')):  # two sliding switches on the front of the handle
    x = -.54 + (z + 1.4) * .2 + .37; box('switch', (.1, .2, .26), (x, 0, z), .045, 4, (0, .2, 0), mat=m)
box('plate', (.06, .3, .92), (-.255, 0, -1.52), .03, 3, (0, .2, 0), mat='dark2')
# cord
t = np.linspace(0, 1, 70); P = np.array([(-.98, 0, -3.42), (-1.15, .02, -4.2), (-1.9, .15, -4.9), (-3.4, .5, -5.0), (-5.5, .9, -4.2), (-8.5, 1.0, -4.6)])
from math import comb
B = sum(comb(5, i) * (t ** i * (1 - t) ** (5 - i))[:, None] * P[i] for i in range(6)); tube('cord', B, np.interp(t, [0, .03, .08, 1], [.13, .11, .065, .065]), 12, mat='dark2')
apply_all(); bake_ao(40, 1.0); pack('dryer')
