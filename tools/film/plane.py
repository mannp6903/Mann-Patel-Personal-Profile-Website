"""The airliner in Krish's sky. 10 units long, nose along +x."""
import sys; sys.path.insert(0, __file__.rsplit('/', 1)[0])
from kit import *

reset()
R = .62


def body():
    # station x, radius, centre height: a round nose, a straight tube, a tail that sweeps up
    st = smooth_profile([(5.0, .02, -.13), (4.93, .16, -.125), (4.7, .315, -.095), (4.3, .46, -.05), (3.8, .565, -.015), (3.2, .612, 0), (2.4, R, 0), (0, R, 0), (-1.6, R, 0), (-2.5, .575, .04), (-3.4, .44, .15), (-4.2, .285, .275), (-4.75, .15, .36), (-5.0, .06, .39)], 6)
    a = np.linspace(0, TAU, 56, endpoint=False) - math.pi / 2  # the seam is under the belly
    return loft('body', [np.column_stack([np.full(56, x), r * np.cos(a), z + r * 1.04 * np.sin(a)]) for x, r, z in st], uv=True, mat='body')


def foil(chord, thick, n=22, camber=.02):
    """A wing's cross-section, from the trailing edge over the top and back."""
    t = (1 - np.cos(np.linspace(0, math.pi, n))) / 2
    y = 5 * thick * (.2969 * np.sqrt(t) - .126 * t - .3516 * t ** 2 + .2843 * t ** 3 - .1036 * t ** 4); c = camber * 4 * t * (1 - t)
    up = np.column_stack([-t, c + y])[::-1]; lo = np.column_stack([-t, c - y])[1:-1]
    return np.vstack([up, lo]) * chord


def wing(name, st, side, mat):
    """st: (out along y, x of the leading edge, z, chord, thickness, lean of the section in turns)."""
    rings = []
    for y, x, z, c, th, lean in st:
        f = foil(c, th); up = np.array([0, -math.sin(lean * TAU) , math.cos(lean * TAU)])
        rings.append(np.array([[x + p[0], y, z] for p in f]) + f[:, 1:2] * up)
    r = np.array(rings); r[:, :, 1] *= side
    ob = loft(name, list(r) if side < 0 else [q[::-1] for q in r], mat=mat)
    return ob


W = smooth_profile([(.3, 1.35, -.33, 2.35, .125, 0), (1.0, .93, -.27, 1.85, .115, 0), (1.9, .42, -.19, 1.36, .105, 0), (3.2, -.28, -.05, .98, .1, 0), (4.6, -1.02, .12, .66, .095, .01), (5.02, -1.26, .2, .55, .09, .06), (5.24, -1.44, .38, .46, .085, .15), (5.36, -1.68, .74, .32, .08, .2), (5.42, -1.92, 1.06, .17, .08, .215)], 5)
T = smooth_profile([(.05, -3.55, .3, 1.15, .1, 0), (1.0, -4.15, .4, .78, .095, 0), (1.95, -4.72, .5, .44, .09, 0)], 5)
body()
for s in (1, -1):
    wing('wing', W, s, 'wing'); wing('tailplane', T, s, 'wing')
    # flap-track fairings: the small pods under the trailing edge
    for y, x, z, l in ((1.55, -.62, -.28, .62), (2.6, -.93, -.15, .54), (3.6, -1.2, -.03, .44)):
        move(lathe('pod', [(max(.002, .055 * math.sin(t * math.pi) ** .6), l * (t - .5)) for t in np.linspace(0, 1, 14)], 14, 'x', mat='wing'), (x, y * s, z), scale=(1, .8, 1.15))
    # engines: a cowl with a bright lip, a fan, a cone behind
    ex, ey, ez = 1.12, 1.78 * s, -.68
    cowl = smooth_profile([(.285, .62), (.318, .66), (.352, .63), (.386, .46), (.392, .1), (.36, -.32), (.3, -.62), (.285, -.62), (.29, -.4)], 6)
    move(lathe('cowl', [(r, h) for r, h in cowl], 56, 'x', caps=(False, False), mat='cowl'), (ex, ey, ez))
    lip = smooth_profile([(.27, .5), (.283, .615), (.319, .665), (.356, .632), (.372, .56)], 6)
    move(lathe('lip', [(r + .002, h + .002) for r, h in lip], 56, 'x', caps=(False, False), mat='chrome'), (ex, ey, ez))
    move(lathe('duct', [(.29, .55), (.28, .4), (.28, .3)], 48, 'x', caps=(False, False), mat='dark'), (ex, ey, ez))
    for i in range(22):  # fan blades
        a = i / 22 * TAU; q = np.array([(.0, .07), (.0, .278)]); w = .034
        v = [(.03, r, -w * (.5 + r * 2.2)) for r in (.07, .17, .278)] + [(-.03, r, w * (.5 + r * 2.2)) for r in (.07, .17, .278)]
        v = [(x, y * math.cos(a) - z * math.sin(a), y * math.sin(a) + z * math.cos(a)) for x, y, z in v]
        move(mesh('blade', v, [(0, 1, 4, 3), (1, 2, 5, 4), (3, 4, 1, 0), (4, 5, 2, 1)], mat='fan'), (ex + .33, ey, ez))
    move(lathe('spinner', [(.001, .16), (.03, .14), (.062, .08), (.082, 0), (.085, -.05)], 28, 'x', caps=(False, False), mat='chrome'), (ex + .34, ey, ez))
    move(lathe('core', smooth_profile([(.2, -.45), (.19, -.62), (.15, -.78), (.09, -.9), (.075, -.86), (.04, -1.02), (.002, -1.1)], 4), 40, 'x', caps=(False, False), mat='chrome'), (ex, ey, ez))
    move(lathe('back', [(.29, -.42), (.1, -.42)], 40, 'x', caps=(False, False), mat='dark'), (ex, ey, ez))
    loft('pylon', [np.column_stack([foil(c, th)[:, 0] + x, foil(c, th, camber=0)[:, 1] + ey, np.full(len(foil(c, th)), z)]) for x, z, c, th in ((ex + .42, ez + .3, 1.15, .07), (ex + .2, ez + .42, 1.2, .07), (ex - .12, -.2, 1.25, .06))], mat='wing')
# fin: the same section, standing up
F = smooth_profile([(-2.55, .42, 1.95, .09), (-3.05, .86, 1.62, .09), (-3.5, 1.35, 1.32, .09), (-4.3, 2.25, .82, .085), (-4.42, 2.38, .7, .06)], 5)
loft('fin', [np.column_stack([foil(c, th, camber=0)[:, 0] + x, foil(c, th, camber=0)[:, 1], np.full(len(foil(c, th)), z)]) for x, z, c, th in F], uv=True, mat='fin')
# belly fairing where the wings join
b = smooth_profile([(1.9, .05), (1.55, .36), (.9, .58), (0, .62), (-.9, .56), (-1.6, .32), (-2.0, .05)], 5); a = np.linspace(0, TAU, 40, endpoint=False)
loft('belly', [np.column_stack([np.full(40, x), r * 1.12 * np.cos(a), -.32 + r * .72 * np.sin(a)]) for x, r in b], mat='belly')
apply_all()
bake_ao(40, 1.0)
pack('plane')
