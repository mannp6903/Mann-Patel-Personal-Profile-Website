"""Clouds for the film: heaps of round puffs, roughened, then lit from six sides at once, so the site can light the same
picture from wherever the sun is (one light per channel). Pure arithmetic; a few seconds a cloud.
    python tools/film/clouds.py <which 0..7> <outdir>       then clouds-pack.py joins them into two pictures"""
import sys
import numpy as np
from scipy import ndimage as nd
from PIL import Image

which, out = int(sys.argv[1]), sys.argv[2]; rng = np.random.default_rng(100 + which)
NX, NZ, NY = 384, 192, 176  # wide, tall, deep
wide, tall = [(1, 1), (.9, 1.12), (1.08, .74), (.72, 1.0), (1.1, .56), (.95, .9), (.62, .8), (1.05, .66)][which]


def fbm(seed, base, octaves, gain=.5):
    """Soft noise by enlarging small random grids."""
    r = np.random.default_rng(seed); a = np.zeros((NY, NZ, NX), np.float32); g = 1.0; tot = 0
    for o in range(octaves):
        n = base * 2 ** o; s = (max(3, NY * n // NX + 2), max(3, NZ * n // NX + 2), n + 2)
        a += g * nd.zoom(r.random(s, np.float32), (NY / s[0], NZ / s[1], NX / s[2]), order=1 if o > 2 else 2, mode='nearest', grid_mode=True)[:NY, :NZ, :NX]; tot += g; g *= gain
    a = a / tot; return (a - a.mean()) / a.std()


# heaps: large puffs on a flat base, smaller ones budding off their tops
puffs = []
for i in range(9):
    x = rng.normal(0, .4) * .62; x = np.clip(x, -.62, .62); r = (.27 - .16 * abs(x)) * rng.uniform(.75, 1.1); puffs.append((x * wide, rng.uniform(-.14, .14), -.2 + r * .55 * tall, r))
lvl = list(puffs)
for k, (n, f) in enumerate(((9, .55), (7, .5))):
    nxt = []
    for x, y, z, r in lvl:
        for _ in range(n):
            a = rng.uniform(0, 2 * np.pi); u = rng.uniform(-.15, 1); q = np.sqrt(1 - min(u * u, 1)); s = r * f * rng.uniform(.6, 1.15)
            nxt.append((x + r * .85 * q * np.cos(a), y + r * .85 * q * np.sin(a) * .8, z + r * .85 * u * tall, s))
    puffs += nxt; lvl = nxt if k == 0 else lvl
yy, zz, xx = np.meshgrid(np.linspace(-.46, .46, NY, dtype=np.float32), np.linspace(.5, -.5, NZ, dtype=np.float32), np.linspace(-1, 1, NX, dtype=np.float32), indexing='ij')
wob = .034; wx, wy, wz = (fbm(which * 10 + i, 14, 3) * wob for i in range(3))
field = np.full(xx.shape, -9., np.float32)
for x, y, z, r in puffs:  # only the cells near each puff
    ix = slice(max(0, int((x - r - .15 + 1) / 2 * NX)), min(NX, int((x + r + .15 + 1) / 2 * NX))); iz = slice(max(0, int((.5 - z - r - .15) * NZ)), min(NZ, int((.5 - z + r + .15) * NZ))); iy = slice(max(0, int((y - r - .15 + .46) / .92 * NY)), min(NY, int((y + r + .15 + .46) / .92 * NY)))
    c = (iy, iz, ix); d = r - np.sqrt((xx[c] + wx[c] - x) ** 2 + (yy[c] + wy[c] - y) ** 2 + (zz[c] + wz[c] - z) ** 2); field[c] = np.maximum(field[c], d)
fine = fbm(which + 50, 22, 4, .62); d = field + fine * .011
base = -.235 + fbm(which + 70, 6, 2)[:, 0:1, :] * .012; d = np.minimum(d, (zz - base) * .55 + .006 * fine)
edge = np.minimum(np.minimum(1 - np.abs(xx), .5 - np.abs(zz)), .46 - np.abs(yy)); d = np.minimum(d, (edge - .02) * .8)
rho = np.clip(d / .03, 0, 1) ** 1.2 * (0.8 + .2 * np.clip(fine, -1, 1)); rho = nd.gaussian_filter(rho, .6)
cell = 2 / NX; K = 34.0


def reach(axis, flip):
    """How much light gets to each cell from one side; a few softer passes stand in for light that has bounced about."""
    r = np.flip(rho, axis) if flip else rho; t = np.cumsum(r, axis, dtype=np.float32) * cell
    if flip: t = np.flip(t, axis)
    # light doesn't only travel straight: what is beside a cell shades it a little too
    sz = [5, 5, 5]; sz[axis] = 1; t2 = nd.gaussian_filter(t, sz); t = t * .45 + t2 * .55
    return .5 * np.exp(-K * .55 * t) + .32 * np.exp(-K * .16 * t) + .18 * np.exp(-K * .04 * t)


L = [reach(2, False), reach(2, True), reach(1, False), reach(1, True), reach(0, False), reach(0, True)]  # left right top under front back
dt = rho * cell * K; T = np.exp(-np.cumsum(dt, 0) + dt); w = T * (1 - np.exp(-dt)); A = 1 - np.exp(-dt.sum(0)); S = np.maximum(w.sum(0), 1e-5)
img = [(w * l).sum(0) / S for l in L]
# where there is no cloud, carry the nearest colour outwards, so no dark rim appears when the picture is made smaller
idx = nd.distance_transform_edt(A < .02, return_distances=False, return_indices=True); img = [i[tuple(idx)] for i in img]
q = lambda a: np.clip(a * 255 + .5, 0, 255).astype(np.uint8)
Image.fromarray(np.dstack([q(img[0]), q(img[1]), q(img[2])])).save(f'{out}/cloud{which}-a.png'); Image.fromarray(np.dstack([q(img[3]), q(img[4]), q(img[5])])).save(f'{out}/cloud{which}-b.png'); Image.fromarray(q(A)).save(f'{out}/cloud{which}-c.png')
sun = np.array([-.55, .5, .3]); c = lambda col, v: np.array(col)[None, None] * v[..., None]
lit = c((1, .86, .66), 1.5 * (img[0] * .55 + img[2] * .5 + img[4] * .25)) + c((.3, .42, .66), .5 * (img[4] + img[2] * .6 + img[3] * .5)); lit = lit / (1 + lit * .45)
Image.fromarray(q(lit * A[..., None] + np.array([.16, .3, .5]) * (1 - A[..., None]))).save(f'{out}/cloud{which}-look.png'); print('cloud', which, 'covers', round(float((A > .5).mean()), 2))
