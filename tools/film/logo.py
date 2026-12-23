"""Mann's logo in 3D, from the logo's own outlines (public/favicon.svg, the artwork of public/brand/mann-patel-logo.png):
every letter in its own place, the slanted break in both Λ's, edges only just softened. The block is 2 letters tall; one
letter is 1 unit.
    python tools/film/logo.py"""
import re, sys; sys.path.insert(0, __file__.rsplit('/', 1)[0])
from kit import *
from shapely.geometry import LineString, Point, Polygon
from shapely.ops import polygonize, unary_union

DEEP, R = .34, .034
svg = (Path(__file__).resolve().parents[2] / 'public' / 'favicon.svg').read_text()


def loops(d):
    """The closed outlines in a path made of M, L, H, V, Q, C and Z, in either case."""
    tok = re.findall(r'[A-Za-z]|-?\d*\.?\d+(?:e-?\d+)?', d); i = 0; out = []; cur = []; x = y = 0; cmd = ''; num = lambda: float(tok[i])
    def take(n):
        nonlocal i
        v = [float(t) for t in tok[i:i + n]]; i += n; return v
    while i < len(tok):
        if tok[i].isalpha(): cmd = tok[i]; i += 1
        rel = cmd.islower(); c = cmd.upper(); ox, oy = (x, y) if rel else (0, 0)
        if c == 'Z': out.append(np.array(cur)); x, y = cur[0]; cur = []; continue
        if c == 'M': a, b = take(2); x, y = a + ox, b + oy; cur = [(x, y)]; cmd = 'l' if rel else 'L'
        elif c == 'L': a, b = take(2); x, y = a + ox, b + oy; cur.append((x, y))
        elif c == 'H': x = take(1)[0] + ox; cur.append((x, y))
        elif c == 'V': y = take(1)[0] + oy; cur.append((x, y))
        elif c == 'Q':
            a, b, e, f = take(4); p0 = (x, y)
            for t in np.linspace(0, 1, 13)[1:]: cur.append(tuple((1 - t) ** 2 * p0[k] + 2 * t * (1 - t) * (a + ox, b + oy)[k] + t * t * (e + ox, f + oy)[k] for k in (0, 1)))
            x, y = e + ox, f + oy
        elif c == 'C':
            v = take(6); p0 = (x, y); q = [(v[j] + ox, v[j + 1] + oy) for j in (0, 2, 4)]
            for t in np.linspace(0, 1, 15)[1:]: cur.append(tuple((1 - t) ** 3 * p0[k] + 3 * t * (1 - t) ** 2 * q[0][k] + 3 * t * t * (1 - t) * q[1][k] + t ** 3 * q[2][k] for k in (0, 1)))
            x, y = q[2]
        else: raise SystemExit(f'{cmd} in the logo')
    return out


def filled(l):
    """What the browser fills: everything an outline goes round, even where it crosses itself (the L does)."""
    ring = LineString([*l, l[0]]); out = []
    for f in polygonize(unary_union([ring])):
        q = np.array(f.representative_point().coords[0]); v = l - q; w = np.roll(v, -1, 0)
        turns = np.arctan2(v[:, 0] * w[:, 1] - v[:, 1] * w[:, 0], (v * w).sum(1)).sum() / TAU
        if abs(turns) > .5: out.append(f)
    return unary_union(out).buffer(0).simplify(.01)


pieces = []
for attrs in re.findall(r'<path\b([^>]*)>', svg):
    d = re.search(r'\sd="([^"]+)"', attrs)
    lime = 'd4f84a' in attrs.lower()
    if d:
        for l in loops(d[1]): pieces.append((filled(l), lime))
holes = [p for p, _ in pieces if any(q is not p and q.buffer(.01).contains(p) for q, _ in pieces)]
solids = [(p.difference(unary_union([h for h in holes if p.buffer(.01).contains(h)])) if any(p.buffer(.01).contains(h) for h in holes) else p, lime) for p, lime in pieces if not any(p is h for h in holes)]
x0, y0, x1, y1 = unary_union([p for p, _ in solids]).bounds; mid = (x0 + x1) / 2
rows = [[], []]
for p, lime in solids: rows[0 if (p.bounds[1] + p.bounds[3]) / 2 < (y0 + y1) / 2 else 1].append((p, lime))
letters = []
for r in rows:  # the two pieces of a Λ are one letter
    r.sort(key=lambda q: q[0].bounds[0]); row = []
    for p, lime in r:
        if lime and row and row[-1][1]: row[-1] = (unary_union([row[-1][0], p]), True)
        else: row.append((p, lime))
    letters.append(row)
cap = max(p.bounds[3] - p.bounds[1] for p, _ in letters[0]); word = ['MΛNN', 'PΛTEL']; assert [len(r) for r in letters] == [4, 5], [len(r) for r in letters]
from shapely.affinity import affine_transform
reset(); meta = []
for r, row in enumerate(letters):
    for i, (p, lime) in enumerate(row):
        q = affine_transform(p, [1 / cap, 0, 0, -1 / cap, -mid / cap, y1 / cap]); a, b, c, e = q.bounds; foot = min(o.bounds[1] for o in [q])
        ob, lo, hi = solid(f'{r}{i}', affine_transform(q, [1, 0, 0, 1, 0, -foot]), DEEP, R, 24); ob['mat'] = f'{r}{i}'
        m = dict(ch=word[r][i], x=round((lo + hi) / 2, 4), y=round(foot, 4), w=round(hi - lo, 4), lime=lime)
        if lime:  # the opening under the Λ: the inner corner, and the inner edges at the foot
            legs = q.intersection(Polygon([(a, foot + .02), (c, foot + .02), (c, foot + .03), (a, foot + .03)])); g = sorted(getattr(legs, 'geoms', [legs]), key=lambda s: s.bounds[0]); inner = (g[0].bounds[2], g[-1].bounds[0]); mx = (inner[0] + inner[1]) / 2
            col = q.intersection(Polygon([(mx - .001, foot), (mx + .001, foot), (mx + .001, e), (mx - .001, e)])); m['door'] = [round(inner[0] - (lo + hi) / 2, 4), round(inner[1] - (lo + hi) / 2, 4), round(mx - (lo + hi) / 2, 4), round(col.bounds[1] - foot, 4)]
        meta.append(m); print(m)
pack('logo', dict(logo=dict(w=round((x1 - x0) / cap, 4), h=round((y1 - y0) / cap, 4), letters=meta)))
