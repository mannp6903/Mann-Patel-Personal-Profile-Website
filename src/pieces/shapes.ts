/** Every shape the bricks make (docs/47-sharp.md): the name, any words or number, and a wall that holds a picture. Letters
 *  stand on the floor (z = 0) in rows, like the letters of a sign, facing the viewer (-y); a picture's wall is flat. */
import { INK, Kit } from './kit';
import { clamp, type V3 } from './gl';

export interface Size { tall: boolean }
export type Shape = (k: Kit, s: Size) => void;
/** Pictures on bricks: which layer of the picture stack. */
export const PIC = { krish: 0, nest: 1, samp: 2, face: 3 };
/** Courses of bricks in a letter, how deep a letter is for its height, and how far one row stands behind another. */
const ROWS = 13, DEEP = 0.42, BACK = 1.84;

/* ── The name ── */
/** The MΛNN PΛTEL outlines (src/components/ui/Wordmark.astro, the small cut), two lines of about the same width. */
const word: [string, number, number, boolean?][][] = [
  [
    ['M86 710V0H234L445 583L656 0H804V710H696V190L505 709H385L194 190V710Z', 86, 804],
    ['M1055 710 1311 0 1445 0 1552 298 1455 327 1378 103 1168 710ZM1574 358 1701 710 1587 710 1476 387Z', 1055, 1701, true],
    ['M1942 710V0H2079L2407 579V0H2515V710H2373L2050 144V710Z', 1942, 2515],
    ['M2867 710V0H3004L3332 579V0H3440V710H3298L2975 144V710Z', 2867, 3440],
  ],
  [
    ['M4182 710V0H4447Q4569 0 4637 59Q4705 117 4705 221Q4705 290 4674 340Q4643 391 4586 418Q4528 444 4447 444H4290V710ZM4290 346H4444Q4517 346 4555 314Q4593 283 4593 221Q4593 160 4555 129Q4517 99 4444 99H4290Z', 4182, 4705],
    ['M4873 710 5129 0 5263 0 5370 298 5273 327 5196 103 4986 710ZM5392 358 5519 710 5405 710 5294 387Z', 4873, 5519, true],
    ['M5814 710V99H5596V0H6140V99H5922V710Z', 5596, 6140],
    ['M6418 710V0H6880V99H6526V306H6868V402H6526V611H6888V710Z', 6418, 6888],
    ['M7227 710V0H7335V670L7278 611H7681V710Z', 7227, 7681],
  ],
];
/** One letter from an outline. */
function letter(k: Kit, d: string, x0: number, x1: number, at: V3, h: number, o: { rows: number; d: number; c: V3; g?: number; e?: number; layers?: number; bold?: number }): void {
  const p = new Path2D(d), pad = 30, W = x1 - x0 + pad * 2, H = 710, b = o.bold ?? 50;
  k.cut((c) => {
    c.translate(pad - x0, b / 2);
    c.scale(1, (H - b) / H);
    c.lineWidth = b;
    c.lineJoin = 'miter';
    c.fill(p);
    c.stroke(p);
  }, W, H, { x: at[0], y: at[1], z: at[2], h, rows: o.rows, d: o.d, c: o.c, g: o.g, e: o.e, layers: o.layers ?? 2, brick: 2.8 });
}
/** MΛNN stands behind PΛTEL. */
export const name = (c: V3, lam: V3): Shape => (k, size) => {
  // On a tall window the rows stand further apart, to use its height
  const H = 1.9, wide = 8.6, back = size.tall ? 2.5 : BACK;
  let g = 1;
  word.forEach((row, r) => {
    const a = row[0][1], b = row[row.length - 1][2], s = wide / (b - a), y = (r ? -0.5 : 0.5) * H * back;
    for (const [d, x0, x1, l] of row) {
      const x = ((x0 + x1) / 2 - a) * s - wide / 2;
      k.pivots[g] = [x, y, H / 2];
      letter(k, d, x0, x1, [x, y, 0], H, { rows: ROWS, d: H * DEEP, c: l ? lam : c, g: g++ });
    }
  });
};

/* ── Any words ── */
/** The heaviest cut of the page's own typeface: straight sides and flat curves, so it lays well in brick. */
export const LETTERS = '600 100px Anybody';
/** Splits words over up to `n` rows so the longest row is as short as it can be. */
function split(words: string[], n: number, width: (l: string) => number): string[] {
  if (n < 2 || words.length < 2) return [words.join(' ')];
  let best = [words.join(' ')], w = Infinity;
  for (let i = 1; i < words.length; i++) {
    const l = [words.slice(0, i).join(' '), ...split(words.slice(i), n - 1, width)], m = Math.max(...l.map(width));
    if (m < w) (w = m), (best = l);
  }
  return best;
}
/** Words and numbers, one row standing behind another when they are long. */
export function sign(text: string, c: V3, o: { max?: number } = {}): Shape {
  return (k, s) => {
    const m = document.createElement('canvas').getContext('2d')!, cap = 72, air = 9;
    m.font = `${LETTERS}, Arial, sans-serif`;
    const width = (l: string) => m.measureText(l).width + air * (l.length - 1);
    const words = text.toUpperCase().split(' ').filter(Boolean), all = words.join(' ').length, most = s.tall ? 7 : 8;
    const lines = split(words, all <= most ? 1 : all <= most * 2.4 ? 2 : 3, width);
    const wide = Math.max(...lines.map(width)), h = Math.min((8.6 / wide) * cap, o.max ?? 3), scale = h / cap;
    let g = 1;
    lines.forEach((l, i) => {
      const y = ((lines.length - 1) / 2 - i) * h * BACK;
      let x = (-width(l) * scale) / 2;
      for (const ch of l) {
        const w = m.measureText(ch).width;
        if (ch !== ' ') {
          const gi = Math.min(25, g++), cx = x + (w * scale) / 2;
          k.pivots[gi] ??= [cx, y, h / 2];
          k.cut((q) => {
            q.font = m.font;
            q.fillText(ch, 6, cap + 14);
            // A hair thinner than on the page: bricks are blunt, and the holes in 9, 0 and & have to stay open. A comma
            // is thickened instead, or its tail is lost and it reads as a point
            const dot = ',.'.includes(ch);
            q.globalCompositeOperation = dot ? 'source-over' : 'destination-out';
            q.lineWidth = dot ? 6 : 5;
            q.strokeText(ch, 6, cap + 14);
          }, w + 12, cap + 28, { x: cx, y, z: -14 * scale, h: h * ((cap + 28) / cap), rows: Math.round((15 * (cap + 28)) / cap), d: clamp(h * 0.34, 0.16, 0.9), c, g: gi, layers: 2, brick: 2.8 });
        }
        x += (w + air) * scale;
      }
    });
  };
}

/* ── Pictures ── */
/** A wall of bricks with a picture across it. `ratio`: the picture's width for its height. */
export function wall(layer: number, ratio: (tall: boolean) => number): Shape {
  return (k, s) => {
    const a = ratio(s.tall), H = Math.sqrt(38 / a), W = H * a, n = Math.floor(Math.sqrt((s.tall ? 3650 : 5400) / (2 / a))), nz = Math.round((n * 2) / a), dx = W / n, dz = H / nz;
    k.uv = [1 / W, 1 / H];
    for (let j = 0; j < nz; j++)
      for (let i = 0, off = j % 2 ? 0.5 : 0; i < n + (off ? 1 : 0); i++) {
        const x0 = Math.max(0, i - off), x1 = Math.min(n, i - off + 1), x = (x0 + x1) / 2;
        k.add(x * dx - W / 2, 0, (j + 0.5) * dz, ((x1 - x0) * dx * 0.95) / 2, 0.09, (dz * 0.93) / 2, INK, { img: [x / n, (j + 0.5) / nz, layer] });
      }
  };
}
