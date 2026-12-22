/** Every shape the pieces make (docs/46-pieces.md): the name, a website, a phone, the projects' walls, the services, a
 *  number, whatever a visitor types. About four units tall, standing on z = 0, facing the viewer (-y). */
import { CREAM, GREY, INK, Kit, LIME, STRIDE, qAxis } from './kit';
import { clamp, lerp, mix3, smooth, type V3 } from './gl';

export interface Size { tall: boolean }
export type Shape = (k: Kit, s: Size) => void;
/** Pictures on tiles: which layer of the picture stack. */
export const PIC = { krish: 0, nest: 1, samp: 2, face: 3 };

/* ── Lettering ── */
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
const LAM = 'M0 710 256 0 390 0 646 710 532 710 323 103 113 710Z';
/** One letter from an outline. */
function letter(k: Kit, d: string, x0: number, x1: number, at: V3, h: number, o: { rows: number; d: number; c: V3; g?: number; e?: number; layers?: number; bold?: number }): void {
  const p = new Path2D(d), pad = 30, W = x1 - x0 + pad * 2, H = 710, b = o.bold ?? 34;
  k.cut((c) => {
    c.translate(pad - x0, b / 2);
    c.scale(1, (H - b) / H);
    c.lineWidth = b;
    c.lineJoin = 'miter';
    c.fill(p);
    c.stroke(p);
  }, W, H, { x: at[0], y: at[1], z: at[2], h, rows: o.rows, d: o.d, c: o.c, g: o.g, e: o.e, layers: o.layers ?? 2, brick: 2.7 });
}
export const logo: Shape = (k) => {
  const H = 1.62, gap = 0.34, wide = 7.9;
  let g = 1;
  word.forEach((row, r) => {
    const a = row[0][1], b = row[row.length - 1][2], s = wide / (b - a), z = r ? 0 : H + gap;
    for (const [d, x0, x1, lam] of row) {
      const x = ((x0 + x1) / 2 - a) * s - wide / 2;
      k.pivots[g] = [x, 0, z + H / 2];
      letter(k, d, x0, x1, [x, 0, z], H, { rows: 24, d: 0.62, c: lam ? LIME : CREAM, g: g++, e: lam ? 0.55 : 0 });
    }
  });
};
/** The name in one line, for the foot of every page (two lines on a phone). */
export const line: Shape = (k, size) => {
  if (size.tall) return logo(k, size);
  const all = word.flat(), a = all[0][1], b = all[all.length - 1][2], H = 1, s = 10.7 / (b - a);
  all.forEach(([d, x0, x1, lam], i) => letter(k, d, x0, x1, [((x0 + x1) / 2 - a) * s - 5.35, 0, 0], H, { rows: 18, d: 0.4, c: lam ? LIME : CREAM, g: i + 1, e: lam ? 0.55 : 0 }));
};
export const lam: Shape = (k) => letter(k, LAM, 0, 646, [0, 0, 0], 4.2, { rows: 40, d: 1, c: LIME, e: 0.4, g: 1, layers: 3 });

/** Words and numbers, in the site's own typeface at its heaviest; long ones take a second line. */
export function sign(text: string, c: V3 = CREAM, opts: { e?: number; width?: number; height?: number; rows?: number } = {}): Shape {
  return (k, s) => {
    const F = '800 100px Geist, "Geist Fallback", Arial, sans-serif', m = document.createElement('canvas').getContext('2d')!;
    m.font = F;
    const width = (l: string) => m.measureText(l).width - 3 * (l.length - 1);
    const words = text.toUpperCase().split(' ');
    let lines = [words.join(' ')];
    const max = s.tall ? 7 : 11;
    if (words.length > 1 && lines[0].length > max) {
      // The split that leaves the two lines most alike
      const cut = words.slice(1).map((_, i) => i + 1).sort((a, b) => Math.max(width(words.slice(0, a).join(' ')), width(words.slice(a).join(' '))) - Math.max(width(words.slice(0, b).join(' ')), width(words.slice(b).join(' '))))[0];
      lines = [words.slice(0, cut).join(' '), words.slice(cut).join(' ')];
    }
    // Two lines on a wide screen stay clear of the menu; on a phone the letters stay clear of the edges as they turn
    const W = opts.width ?? (s.tall ? 4.7 : 7.6), cap = 72, wide = Math.max(...lines.map(width));
    const h = Math.min((W / wide) * cap, (opts.height ?? (s.tall || lines.length < 2 ? 2.7 : 2.2)) / lines.length), scale = h / cap, lead = h * 1.2;
    let g = 1;
    lines.forEach((l, i) => {
      const z = (lines.length - 1 - i) * lead;
      let x = (-width(l) * scale) / 2;
      for (const ch of l) {
        const w = m.measureText(ch).width;
        if (ch !== ' ') {
          const gi = Math.min(10, g++), cx = x + (w * scale) / 2;
          k.pivots[gi] ??= [cx, 0, z + h / 2];
          k.cut((q) => {
            q.font = F;
            q.fillText(ch, 6, cap + 14);
          }, w + 12, cap + 28, { x: cx, y: 0, z: z - 14 * scale, h: h * ((cap + 28) / cap), rows: opts.rows ?? Math.round(clamp(h * 15, 14, 32)), d: Math.min(0.7, h * 0.42), c, g: gi, e: opts.e, layers: 2, brick: 2.4 });
        }
        x += (w - 3) * scale;
      }
    });
  };
}

/* ── Screens ── */
const hill = (u: number, v: number, dark: V3, sun: V3, sky: V3): V3 => {
  if (v < 0.3 + 0.16 * Math.sin(u * 5.2 + 0.6)) return dark;
  if (v < 0.42 + 0.14 * Math.sin(u * 4.1 + 3.4)) return mix3(dark, sky, 0.35);
  return (u - 0.7) ** 2 * 1.7 + (v - 0.68) ** 2 < 0.032 ? sun : sky;
};
/** A big pointing arrow, the one that clicks. */
function cursor(k: Kit, x: number, y: number, z: number, h: number, g: number, c = CREAM): void {
  k.pivots[g] = [x, y, z];
  k.cut((q) => {
    q.beginPath();
    for (const [a, b] of [[8, 4], [8, 78], [26, 62], [38, 92], [52, 86], [40, 57], [64, 57]] as const) q.lineTo(a, b);
    q.closePath();
    q.lineJoin = 'round';
    q.lineWidth = 7;
    q.fill();
    q.stroke();
  }, 72, 100, { x: x + h * 0.36, y, z: z - h, h, rows: 14, d: h * 0.3, c, g, layers: 1, brick: 2 });
}
export const site: Shape = (k) => {
  const f = -0.2;
  k.pivots[1] = k.pivots[2] = k.pivots[3] = [0, 0, 2.1];
  k.slab(0, 0.1, 2.1, 6.4, 4.2, INK, { g: 1, round: 0.24, d: 0.13, px: 0.36, pz: 0.2 });
  for (let i = 0; i < 3; i++) k.add(-2.9 + i * 0.2, f + 0.12, 3.98, 0.055, 0.05, 0.055, i ? GREY : LIME, { g: 1 });
  k.slab(0.1, f + 0.12, 3.98, 2.6, 0.13, mix3(INK, GREY, 0.45), { g: 1, d: 0.05, px: 0.36, pz: 0.13 });
  letter(k, LAM, 0, 646, [-2.72, f, 3.36], 0.3, { rows: 6, d: 0.16, c: LIME, g: 1, layers: 1 });
  for (let i = 0; i < 4; i++) k.slab(1.05 + i * 0.52, f, 3.5, 0.36, 0.1, CREAM, { g: 1, d: 0.05, px: 0.18, pz: 0.1 });
  k.slab(-1.62, f - 0.08, 2.83, 2.5, 0.34, CREAM, { g: 1, d: 0.12, px: 0.32, pz: 0.17 });
  k.slab(-1.92, f - 0.08, 2.4, 1.9, 0.34, CREAM, { g: 1, d: 0.12, px: 0.32, pz: 0.17 });
  k.slab(-1.77, f, 2.05, 2.2, 0.1, GREY, { g: 1, d: 0.05, px: 0.36, pz: 0.1 });
  k.slab(-1.97, f, 1.88, 1.8, 0.1, GREY, { g: 1, d: 0.05, px: 0.36, pz: 0.1 });
  k.pivots[4] = [-2.2, f - 0.14, 1.5];
  k.slab(-2.2, f - 0.14, 1.5, 1.34, 0.36, LIME, { g: 4, d: 0.14, px: 0.3, pz: 0.12, e: 0.12 });
  k.slab(1.45, f - 0.16, 2.35, 2.9, 1.94, (u, v) => hill(u, v, INK, LIME, CREAM), { g: 2, d: 0.13, px: 0.16, pz: 0.108, bond: false, gap: 0.008 });
  for (let i = 0; i < 3; i++) {
    const x = -2 + i * 2;
    k.slab(x, f - 0.1, 0.72, 1.82, 0.84, CREAM, { g: 3, d: 0.1, px: 0.26, pz: 0.14 });
    k.slab(x - 0.45, f - 0.26, 0.92, 0.7, 0.14, i === 1 ? LIME : INK, { g: 3, d: 0.05, px: 0.24, pz: 0.14 });
    k.slab(x - 0.2, f - 0.24, 0.62, 1.2, 0.08, GREY, { g: 3, d: 0.04, px: 0.3, pz: 0.08 });
  }
  cursor(k, -1.8, -1.1, 1.5, 1.1, 5, INK);
  k.orbit(93, 4.1, 7.0, 2.4, 5.2, [INK, INK, CREAM], 0.075);
};
export const phone: Shape = (k) => {
  const f = -0.24;
  k.pivots[1] = k.pivots[2] = k.pivots[3] = [0, 0, 2.3];
  k.slab(0, 0.05, 2.3, 2.36, 4.6, INK, { g: 1, round: 0.42, d: 0.2, px: 0.26, pz: 0.153 });
  k.slab(0, f, 4.3, 0.6, 0.12, GREY, { g: 1, d: 0.04, px: 0.2, pz: 0.12 });
  k.slab(0, f - 0.04, 3.34, 1.96, 1.44, (u, v) => hill(u, v, mix3(INK, GREY, 0.25), LIME, CREAM), { g: 2, d: 0.09, px: 0.123, pz: 0.12, bond: false, gap: 0.008 });
  k.slab(-0.14, f - 0.04, 2.36, 1.68, 0.24, CREAM, { g: 1, d: 0.09, px: 0.28, pz: 0.12 });
  k.slab(-0.36, f - 0.04, 2.05, 1.24, 0.24, CREAM, { g: 1, d: 0.09, px: 0.28, pz: 0.12 });
  k.slab(-0.12, f, 1.78, 1.7, 0.09, GREY, { g: 1, d: 0.04, px: 0.3, pz: 0.09 });
  k.pivots[4] = [0, f - 0.1, 1.36];
  k.slab(0, f - 0.1, 1.36, 1.92, 0.44, LIME, { g: 4, d: 0.13, px: 0.24, pz: 0.11, e: 0.1 });
  for (let i = 0; i < 2; i++) k.slab(-0.5 + i, f - 0.04, 0.68, 0.92, 0.66, CREAM, { g: 3, d: 0.07, px: 0.23, pz: 0.11 });
  k.orbit(105, 2.5, 5.0, 2.3, 5.4, [INK, INK, LIME, GREY], 0.07);
};
export const booked: Shape = (k) => {
  k.pivots[1] = [0, 0, 2.1];
  k.slab(0, 0.12, 1.85, 4.3, 3.7, CREAM, { g: 1, round: 0.3, d: 0.18, px: 0.32, pz: 0.168 });
  k.slab(0, -0.12, 3.34, 4.3, 0.72, LIME, { g: 1, d: 0.2, px: 0.32, pz: 0.18, e: 0.2 });
  for (const x of [-1.2, 1.2]) k.clad((a, b, c) => Math.hypot(Math.hypot(b + 0.1, c - 3.72) - 0.3, a - x) - 0.085, [x - 0.2, -0.6, 3.2], [x + 0.2, 0.4, 4.2], { pitch: 0.11, c: INK, g: 1 });
  for (let r = 0; r < 4; r++)
    for (let i = 0; i < 6; i++) {
      const x = -1.75 + i * 0.7, z = 2.52 - r * 0.66;
      if (r === 2 && i === 3) continue;
      k.slab(x, -0.12, z, 0.52, 0.48, mix3(INK, GREY, (r * 5 + i * 3) % 4 ? 0.12 : 0.5), { g: 1, d: 0.06, px: 0.17, pz: 0.12, gap: 0.006 });
    }
  k.pivots[2] = [0.35, -0.4, 1.2];
  k.slab(0.35, -0.5, 1.2, 1.24, 1.16, LIME, { g: 2, d: 0.2, px: 0.2, pz: 0.145, e: 0.35, round: 0.18 });
  tickMark(k, 0.35, -0.82, 0.86, 0.7, 2, INK);
  k.orbit(93, 3.3, 5.6, 2.2, 5, [CREAM, LIME, INK, CREAM], 0.07);
};
function tickMark(k: Kit, x: number, y: number, z: number, h: number, g: number, c: V3, d = h * 0.25, rows = 12): void {
  k.cut((q) => {
    q.lineWidth = 22;
    q.lineCap = q.lineJoin = 'round';
    q.beginPath();
    q.moveTo(14, 50);
    q.lineTo(40, 76);
    q.lineTo(92, 18);
    q.stroke();
  }, 106, 92, { x, y, z, h, rows, d, c, g, layers: 1, brick: 2 });
}
export const tick: Shape = (k) => {
  k.pivots[1] = [0, 0, 2];
  tickMark(k, 0, 0, 0, 3.9, 1, LIME, 0.9, 34);
  k.orbit(105, 3.3, 5.6, 2.2, 4.8, [CREAM, LIME, CREAM], 0.075);
};

/* ── The projects: one wall of tiles, the real website on it ── */
export function wall(layer: number): Shape {
  return (k, s) => {
    const p = s.tall ? 0.142 : 0.158, nx = s.tall ? 20 : 50, nz = s.tall ? 40 : 31, W = nx * p, H = nz * p, mx = s.tall ? 9 : 19, mz = s.tall ? 9 : 7, z0 = 0.12 + (s.tall ? 3 : 4) * p;
    k.uv = [1 / W, 1 / H];
    for (let j = -(s.tall ? 3 : 4); j < nz + mz; j++)
      for (let i = -mx; i < nx + mx; i++) {
        const x = (i + 0.5) * p - W / 2, z = (j + 0.5) * p + z0, on = i >= 0 && i < nx && j >= 0 && j < nz;
        // The wall bends round towards you at its ends
        const c = 0.034, y = -c * x * x, q = qAxis(0, 0, 1, -Math.atan(2 * c * x));
        if (on) k.add(x, y - 0.14, z, p * 0.496, 0.1, p * 0.496, INK, { q, img: [(i + 0.5) / nx, (j + 0.5) / nz, layer] });
        else {
          const r = Math.max(-i, i - nx + 1, -j, j - nz + 1, 0), keep = k.rnd(), out = r / Math.max(mx, mz);
          if (keep < out * 0.85) continue;
          const deep = k.rnd() ** 3 * 0.5;
          k.add(x, y + 0.12 - deep, z, p * 0.46, 0.1, p * 0.46, keep > 0.985 ? LIME : mix3(INK, GREY, 0.02 + 0.1 * k.rnd()), { q, e: keep > 0.985 ? 0.8 : 0 });
        }
      }
  };
}
/** Mann's own portrait, one tile per spot, standing out from the wall as a face does. */
export const face: Shape = (k, s) => {
  const n = s.tall ? 52 : 60, W = 5.2, p = W / n;
  k.uv = [1 / W, 1 / W];
  for (let j = 0; j < n; j++)
    for (let i = 0; i < n; i++) {
      const u = (i + 0.5) / n, v = (j + 0.5) / n;
      // Out at the edges the picture breaks up and drifts off
      const r = Math.hypot((u - 0.5) * 1.02, (v - 0.46) * 0.98), edge = clamp((r - 0.4) / 0.24), gone = k.rnd();
      if (gone < edge * edge * 1.15) continue;
      const head = Math.max(0, 1 - ((u - 0.49) / 0.2) ** 2 - ((v - 0.6) / 0.27) ** 2), body = Math.max(0, 1 - ((u - 0.5) / 0.5) ** 2 - ((v - 0.02) / 0.34) ** 2);
      const nose = Math.exp(-(((u - 0.485) / 0.035) ** 2) - ((v - 0.53) / 0.06) ** 2) * 0.14;
      const y = -Math.sqrt(head) * 0.8 - Math.sqrt(body) * 0.42 - nose - edge * k.rnd() * 0.9, sz = lerp(0.497, 0.3, edge);
      k.add((u - 0.5) * W * (1 + edge * 0.08), y, v * W + 0.05, p * sz, 0.12, p * sz, INK, { img: [u, v, PIC.face] });
    }
  k.orbit(74, 3.4, 5.2, 2.6, 5, [LIME, CREAM, INK], 0.055);
};

/* ── Things ── */
const rbox = (x: number, y: number, z: number, a: number, b: number, c: number, r: number) => {
  const p = Math.abs(x) - a + r, q = Math.abs(y) - b + r, s = Math.abs(z) - c + r;
  return Math.hypot(Math.max(p, 0), Math.max(q, 0), Math.max(s, 0)) + Math.min(Math.max(p, q, s), 0) - r;
};
const smin = (a: number, b: number, k: number) => {
  const h = Math.max(k - Math.abs(a - b), 0) / k;
  return Math.min(a, b) - h * h * k * 0.25;
};
const cap = (x: number, y: number, z: number, a: V3, b: V3, r: number) => {
  const p: V3 = [x - a[0], y - a[1], z - a[2]], d: V3 = [b[0] - a[0], b[1] - a[1], b[2] - a[2]];
  const h = clamp((p[0] * d[0] + p[1] * d[1] + p[2] * d[2]) / (d[0] ** 2 + d[1] ** 2 + d[2] ** 2));
  return Math.hypot(p[0] - d[0] * h, p[1] - d[1] * h, p[2] - d[2] * h) - r;
};
/** Looking you up: a magnifying glass with an answer in it. */
export const search: Shape = (k) => {
  k.pivots[1] = [0, 0, 2.2];
  k.pivots[2] = [-0.35, 0, 2.7];
  k.clad((x, y, z) => Math.hypot(Math.hypot(x + 0.35, z - 2.7) - 1.45, y) - 0.25, [-2.2, -0.4, 0.8], [1.5, 0.4, 4.6], { pitch: 0.135, c: INK, g: 1 });
  k.clad((x, y, z) => cap(x, y, z, [0.86, 0, 1.5], [1.9, 0, 0.42], 0.31), [0.4, -0.5, 0], [2.4, 0.5, 2], { pitch: 0.135, c: CREAM, g: 1 });
  k.cut((q) => {
    q.beginPath();
    q.moveTo(50, 0);
    q.quadraticCurveTo(56, 44, 100, 50);
    q.quadraticCurveTo(56, 56, 50, 100);
    q.quadraticCurveTo(44, 56, 0, 50);
    q.quadraticCurveTo(44, 44, 50, 0);
    q.fill();
  }, 100, 100, { x: -0.35, y: 0, z: 1.6, h: 2.2, rows: 26, d: 0.5, c: CREAM, g: 2, layers: 2, brick: 2 });
  k.orbit(93, 3.1, 5.4, 2.2, 4.8, [INK, CREAM, INK], 0.07);
};
/** On the map. */
export const pin: Shape = (k) => {
  k.pivots[1] = [0, 0, 2];
  k.pivots[2] = [0, 0, 3];
  const R = 1.38, h = 2.75, b = (0.07 - R) / h, a = Math.sqrt(1 - b * b);
  const body = (x: number, y: number, z: number) => {
    const q = Math.hypot(x, y * 1.35), w = z - 0.12, t = -b * q + a * w;
    return t < 0 ? Math.hypot(q, w) - 0.07 : t > a * h ? Math.hypot(q, w - h) - R : q * a + w * b - 0.07;
  };
  k.clad((x, y, z) => Math.max(body(x, y, z), 0.62 - Math.hypot(x, z - 2.98)), [-1.6, -1.3, 0], [1.6, 1.3, 4.4], { pitch: 0.142, c: INK, g: 1 });
  k.clad((x, y, z) => Math.hypot(x, y, z - 2.98) - 0.5, [-0.6, -0.6, 2.3], [0.6, 0.6, 3.6], { pitch: 0.12, c: CREAM, g: 2 });
  for (let i = 0; i < 3; i++) for (let a2 = 0; a2 < 28 + i * 14; a2++) {
    const t = (a2 / (28 + i * 14)) * 6.2832, r = 0.95 + i * 0.62;
    k.add(Math.cos(t) * r, Math.sin(t) * r, 0.03, 0.075, 0.045, 0.03, INK, { q: qAxis(0, 0, 1, t + 1.5708), g: 3 + i });
  }
  k.orbit(68, 3.3, 5.4, 2.4, 4.4, [INK, CREAM, INK], 0.07);
};
/** The call you missed, answered: a handset with the sound coming out of it. */
export const call: Shape = (k) => {
  k.pivots[1] = [0, 0, 2.1];
  const c = Math.cos(0.72), s = Math.sin(0.72);
  const f = (x0: number, y: number, z0: number) => {
    const zz = z0 - 2.15, x = x0 * c + zz * s, z = -x0 * s + zz * c;
    const bar = Math.max(rbox(Math.hypot(x, z + 2.1) - 2.72, y, 0, 0.2, 0.3, 9, 0.18), Math.abs(x) - 1.75);
    const end = Math.min(rbox(x - 1.52, y, z - 0.02, 0.44, 0.46, 0.52, 0.2), rbox(x + 1.52, y, z - 0.02, 0.44, 0.46, 0.52, 0.2));
    return smin(bar, end, 0.28);
  };
  k.clad(f, [-2.3, -0.7, 0], [2.3, 0.7, 4.4], { pitch: 0.138, c: (p) => {
    const zz = p[2] - 2.15, x = p[0] * c + zz * s, z = -p[0] * s + zz * c;
    return Math.abs(x) > 1.1 && z < -0.22 ? CREAM : INK;
  }, g: 1 });
  for (let i = 0; i < 3; i++) {
    k.pivots[2 + i] = [1.2, 0, 3.1];
    const r = 0.72 + i * 0.36, n = 7 + i * 4;
    for (let a = 0; a < n; a++) {
      const t = lerp(-0.62, 0.62, a / (n - 1)) + 0.72;
      k.add(1.2 + Math.cos(t) * r, 0, 3.1 + Math.sin(t) * r, 0.075, 0.13, 0.085, CREAM, { q: qAxis(0, 1, 0, -t), g: 2 + i });
    }
  }
  k.orbit(87, 3.3, 5.4, 2.2, 4.6, [INK, CREAM, INK], 0.07);
};
/** A message on its way: three dots, someone typing. */
export const chat: Shape = (k) => {
  const f = (x: number, y: number, z: number) => smin(rbox(x, y, z - 2.55, 2.3, 0.5, 1.35, 0.48), cap(x, y, z, [-1.35, 0, 1.5], [-1.95, 0, 0.4], 0.16), 0.5);
  k.pivots[1] = [0, 0, 2.3];
  k.clad(f, [-2.6, -0.8, 0], [2.6, 0.8, 4.2], { pitch: 0.165, c: INK, g: 1 });
  for (let i = 0; i < 3; i++) {
    const x = (i - 1) * 1.12;
    k.pivots[2 + i] = [x, -0.6, 2.55];
    k.clad((a, b, c) => Math.hypot(a - x, b + 0.62, c - 2.55) - 0.36, [x - 0.5, -1.2, 2], [x + 0.5, 0, 3.1], { pitch: 0.105, c: CREAM, g: 2 + i });
  }
  k.orbit(93, 3.5, 5.6, 2.4, 4.6, [INK, CREAM, INK], 0.07);
};
export const lock: Shape = (k) => {
  k.pivots[1] = [0, 0, 2];
  k.clad((x, y, z) => rbox(x, y, z - 1.3, 1.45, 0.6, 1.25, 0.3), [-1.7, -0.9, 0], [1.7, 0.9, 2.8], { pitch: 0.16, c: LIME, g: 1, e: 0.08 });
  k.clad((x, y, z) => (z > 2.95 ? Math.hypot(Math.hypot(x, z - 2.95) - 0.92, y) : Math.hypot(Math.abs(x) - 0.92, y)) - 0.23, [-1.3, -0.4, 2.5], [1.3, 0.4, 4.3], { pitch: 0.135, c: CREAM, g: 1 });
  k.clad((x, y, z) => Math.min(Math.hypot(x, y + 0.62, z - 1.5) - 0.3, rbox(x, y + 0.62, z - 1.02, 0.1, 0.12, 0.4, 0.05)), [-0.4, -1, 0.5], [0.4, -0.3, 1.9], { pitch: 0.1, c: INK, g: 1 });
  k.orbit(81, 3.1, 5.2, 2.2, 4.4, [CREAM, LIME, INK], 0.07);
};
export const heart: Shape = (k) => {
  k.pivots[1] = [0, 0, 2];
  const f = (x0: number, y0: number, z0: number) => {
    const x = Math.abs(x0) / 2, z = (z0 - 0.15) / 2, y = y0 * 0.62;
    const d = x + z > 1 ? Math.hypot(x - 0.25, z - 0.75) - Math.SQRT2 / 4 : Math.min(Math.hypot(x, z - 1), Math.hypot(x - Math.max(x + z, 0) / 2, z - Math.max(x + z, 0) / 2)) * Math.sign(x - z);
    return (Math.hypot(Math.max(d + 0.32, 0), y) + Math.min(d + 0.32, 0) - 0.32) * 1.7;
  };
  k.clad(f, [-1.9, -1.2, 0], [1.9, 1.2, 3.2], { pitch: 0.14, c: INK, g: 1 });
  k.orbit(93, 2.9, 5.2, 2, 4.4, [INK, CREAM, INK], 0.07);
};

/* ── Places and patterns ── */
/** Toronto from the lake. */
export const city: Shape = (k, s) => {
  const span = s.tall ? 3.4 : 6.6;
  const tower = (x: number, y: number, w: number, d: number, h: number) => {
    const nx = Math.max(2, Math.round(w / 0.17)), nz = Math.round(h / 0.17), c = mix3(INK, GREY, 0.04 + k.rnd() * 0.22);
    for (let j = 0; j < nz; j++) for (let i = 0; i < nx; i++) {
      const lit = k.rnd() > 0.86;
      k.add(x - w / 2 + ((i + 0.5) * w) / nx, y, (j + 0.5) * 0.17, w / nx / 2 - 0.009, d / 2, 0.076, lit ? (k.rnd() > 0.5 ? LIME : CREAM) : c, { e: lit ? 0.55 : 0 });
    }
  };
  const cn = s.tall ? 0.7 : 1.5;
  for (let x = -span; x < span; ) {
    const w = 0.42 + k.rnd() * 0.55, edge = 1 - (Math.abs(x) / span) ** 2, h = 0.7 + edge * (0.8 + k.rnd() * 1.9);
    if (Math.abs(x + w / 2 - cn) > 0.42 + w / 2) tower(x + w / 2, k.rnd() * 0.9, w, 0.5, h);
    x += w + 0.05;
  }
  // The CN Tower, and the dome beside it
  for (let j = 0; j < 40; j++) {
    const z = j * 0.095 + 0.05, w = 0.055 + 0.2 * (1 - j / 40) ** 2;
    k.add(cn, -0.6, z, w, w, 0.043, CREAM);
  }
  for (const [z, w, c] of [[3.72, 0.2, CREAM], [3.8, 0.34, CREAM], [3.88, 0.38, LIME], [3.96, 0.34, CREAM], [4.05, 0.2, CREAM]] as [number, number, V3][]) for (let i = 0; i < 12; i++) {
    const a = (i / 12) * 6.2832;
    k.add(cn + Math.cos(a) * w * 0.74, -0.6 + Math.sin(a) * w * 0.74, z, w * 0.26, w * 0.2, 0.036, c, { q: qAxis(0, 0, 1, a), e: c === LIME ? 0.9 : 0 });
  }
  for (let j = 0; j < 17; j++) k.add(cn, -0.6, 4.14 + j * 0.095, 0.055 * (1 - j / 22), 0.055 * (1 - j / 22), 0.043, j > 14 ? LIME : CREAM, { e: j > 14 ? 1 : 0 });
  k.clad((x, y, z) => Math.hypot(x - cn - 0.98, y + 0.7, z * 1.3) - 0.62, [cn + 0.2, -1.5, 0.02], [cn + 1.8, 0.2, 0.6], { pitch: 0.12, c: CREAM });
};
/** One small push: dominoes, each a little bigger than the last, all the way round and up to a giant. */
export const dominoes: Shape = (k, s) => {
  const n = 27, small = 0.085, big = s.tall ? 1.3 : 1.55, R = s.tall ? 2.35 : 3.1, half = Array.from({ length: n }, (_, i) => small * (big / small) ** (i / (n - 1)));
  const steps = half.map((h, i) => (i ? (h + half[i - 1]) * 0.5 : 0)), sum = steps.reduce((a, b) => a + b, 0), from = -2.62, to = 2.05;
  let run = 0;
  half.forEach((h, i) => {
    run += steps[i];
    const a = lerp(from, to, run / sum), r = R * lerp(1.08, 0.94, run / sum);
    k.add(Math.cos(a) * r, Math.sin(a) * r + 0.4, h, h * 0.54, h * 0.13, h, i === n - 1 ? CREAM : INK, { q: qAxis(0, 0, 1, a), e: i / (n - 1) });
  });
};
/** Up, a step at a time. */
export const stairs: Shape = (k, s) => {
  const n = 8, w = s.tall ? 0.56 : 0.84, x0 = -((n - 1) * w) / 2;
  for (let i = 0; i < n; i++) for (let y = 0; y < 3; y++) k.slab(x0 + i * w, -0.4 + y * 0.4, 0.19 * (i + 1), w - 0.03, 0.38 * (i + 1), i === n - 1 ? LIME : mix3(CREAM, GREY, (n - 1 - i) * 0.05), { d: 0.185, px: w / 2, pz: 0.19, g: 1 });
  letter(k, LAM, 0, 646, [x0 + (n - 1) * w, 0, 0.38 * n + 0.04], 1.25, { rows: 16, d: 0.42, c: LIME, e: 0.5, g: 2, layers: 2 });
  k.pivots[2] = [x0 + (n - 1) * w, 0, 0.38 * n + 0.6];
  k.scatter(60, 3, 6, [CREAM, LIME, INK]);
};
void STRIDE;
