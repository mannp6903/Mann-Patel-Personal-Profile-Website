"""Letters for any words but Mann's name (that is the logo: logo.py): Anybody (SIL Open Font License), a heavy, narrow cut, with depth and rounded edges. One capital is 1 unit tall.
    python tools/film/letters.py <anybody-latin-standard-normal.woff2>"""
import sys; sys.path.insert(0, __file__.rsplit('/', 1)[0])
from kit import *
from fontTools.ttLib import TTFont
from fontTools.varLib.instancer import instantiateVariableFont
from fontTools.pens.recordingPen import DecomposingRecordingPen
from fontTools.pens.boundsPen import BoundsPen
from shapely.geometry import Polygon

font = instantiateVariableFont(TTFont(sys.argv[1]), {'wght': 780, 'wdth': 78}); gs = font.getGlyphSet(); cmap = font.getBestCmap()
bp = BoundsPen(gs); gs[cmap[ord('H')]].draw(bp); CAP = bp.bounds[3]
DEEP, R = .42, .042  # how thick a letter is, and how round its edges are


def outline(ch, flip=False):
    pen = DecomposingRecordingPen(gs); gs[cmap[ord(ch)]].draw(pen); loops, pts = [], []
    f = lambda p: np.array([p[0] / CAP, (1 - p[1] / CAP) if flip else p[1] / CAP])
    for op, a in pen.value:
        if op == 'moveTo': pts = [f(a[0])]
        elif op == 'lineTo': pts.append(f(a[0]))
        elif op == 'qCurveTo':
            on = [f(p) for p in a]
            for i in range(len(on) - 1):
                c = on[i]; e = on[i + 1] if i == len(on) - 2 else (on[i] + on[i + 1]) / 2; s0 = pts[-1]
                for t in np.linspace(0, 1, 7)[1:]: pts.append((1 - t) ** 2 * s0 + 2 * t * (1 - t) * c + t * t * e)
        elif op == 'curveTo':
            s0 = pts[-1]; b, c, e = map(f, a)
            for t in np.linspace(0, 1, 11)[1:]: pts.append((1 - t) ** 3 * s0 + 3 * t * (1 - t) ** 2 * b + 3 * t * t * (1 - t) * c + t ** 3 * e)
        elif op in ('closePath', 'endPath'): loops.append(np.array(pts))
    shape_ = None
    for l in sorted(loops, key=lambda l: -abs(Polygon(l).area)):  # a loop inside another is a hole
        q = Polygon(l).buffer(0); shape_ = q if shape_ is None else (shape_.difference(q) if shape_.contains(q.representative_point()) else shape_.union(q))
    return shape_


def build(name, chars):
    reset(); meta = {}
    for ch in chars:
        src = 'V' if ch == 'Λ' else ch; ob, lo, hi = solid(ch, outline(src, ch == 'Λ'), DEEP, R); ob['mat'] = ch; adv = gs[cmap[ord(src)]].width / CAP
        meta[ch] = [round(lo, 4), round(hi, 4), round(adv, 4)]
    pack(name, dict(glyphs=meta))


build('type', 'ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789$,.&\'-!+?')
