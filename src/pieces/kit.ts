/** Builds shapes out of pieces (docs/47-sharp.md). A shape is a list of small rounded boxes: where each one sits, which
 *  way it faces, its size, colour, glow and the group it moves with. Everything here is made in the browser from a few
 *  lines of code, so a new shape costs no download. */
import { lin, type V3 } from './gl';

export type Q = [number, number, number, number];
/** Floats per piece: place and group, turn, half-size and glow, colour (or a spot on a picture). */
export const STRIDE = 16;
export const INK = lin('#191917'), CREAM = lin('#f2f1ec'), LIME = lin('#d4f84a'), GREY = lin('#8d8c86');

/** The same "random" numbers every time, so a still picture and the live scene match. */
export function dice(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export interface Opts { q?: Q; g?: number; e?: number; img?: [number, number, number] }
export class Kit {
  n = 0;
  data = new Float32Array(STRIDE * 2048);
  rnd = dice(7);
  /** Pivots by group: what a group turns about. */
  pivots: V3[] = [];
  /** How the pictures lie on the tiles: picture widths and heights per unit. */
  uv: [number, number] = [0, 0];

  /** One piece: its centre, its half-sizes, its colour. */
  add(x: number, y: number, z: number, hx: number, hy: number, hz: number, c: V3, o: Opts = {}): void {
    if ((this.n + 1) * STRIDE > this.data.length) {
      const d = new Float32Array(this.data.length * 2);
      d.set(this.data);
      this.data = d;
    }
    const q = o.q ?? [0, 0, 0, 1];
    this.data.set([x, y, z, o.g ?? 0, ...q, hx, hy, hz, o.e ?? 0, ...(o.img ? [o.img[0], o.img[1], 0, -1 - o.img[2]] : [...c, 0])], this.n++ * STRIDE);
  }

  /** A flat slab laid out of bricks, upright and facing the viewer: x and z are its middle, w and h its size. */
  slab(x: number, y: number, z: number, w: number, h: number, c: V3 | ((u: number, v: number) => V3 | null), o: Opts & { px?: number; pz?: number; d?: number; gap?: number; bond?: boolean; round?: number } = {}): void {
    const nz = Math.max(1, Math.round(h / (o.pz ?? 0.16))), nx = Math.max(1, Math.round(w / (o.px ?? 0.3)));
    const sz = h / nz, sx = w / nx, gap = o.gap ?? 0.012, d = o.d ?? 0.09;
    for (let j = 0; j < nz; j++) {
      const off = o.bond !== false && j % 2 && nx > 1 ? 0.5 : 0;
      for (let i = 0; i < nx + (off ? 1 : 0); i++) {
        const a = Math.max(0, i - off), b = Math.min(nx, i - off + 1);
        if (b - a < 0.05) continue;
        const px = x - w / 2 + ((a + b) / 2) * sx, pz = z - h / 2 + (j + 0.5) * sz;
        let hx = ((b - a) * sx) / 2 - gap, cx = px;
        if (o.round) {
          // Rounded corners: rows near the top and bottom are trimmed to the curve
          const r = o.round, dz = Math.max(0, Math.abs(pz - z) - (h / 2 - r)), lim = w / 2 - r + Math.sqrt(Math.max(0, r * r - dz * dz));
          const l = Math.max(px - hx, x - lim), R = Math.min(px + hx, x + lim);
          if (R - l < 0.03) continue;
          hx = (R - l) / 2;
          cx = (R + l) / 2;
        }
        const col = typeof c === 'function' ? c((cx - x) / w + 0.5, (pz - z) / h + 0.5) : c;
        if (col) this.add(cx, y, pz, hx, d, sz / 2 - gap, col, o);
      }
    }
  }

  /** Anything a 2D canvas can draw, cut into rows of bricks: letters, names, numbers. `paint` draws in a box W wide and H
   *  high (y down); the shape stands on z, centred on x. */
  cut(paint: (c: CanvasRenderingContext2D) => void, W: number, H: number, s: { x: number; y: number; z: number; h: number; rows: number; d: number; c: V3; g?: number; e?: number; brick?: number; layers?: number; gap?: number }): void {
    const K = 7, k = (s.rows * K) / H, w = Math.ceil(W * k), cv = document.createElement('canvas');
    cv.width = w;
    cv.height = s.rows * K;
    const g = cv.getContext('2d', { willReadFrequently: true })!;
    g.scale(k, k);
    paint(g);
    const px = g.getImageData(0, 0, w, cv.height).data, u = s.h / cv.height, rh = s.h / s.rows, gap = s.gap ?? rh * 0.07;
    const L = (s.brick ?? 2.6) * rh, layers = s.layers ?? 1, dl = s.d / layers;
    for (let r = 0; r < s.rows; r++) {
      const y = r * K + (K >> 1), a = (x: number) => (x < 0 || x >= w ? 0 : px[(y * w + x) * 4 + 3] / 255);
      let from = -1;
      for (let x = 0; x <= w; x++) {
        const on = a(x) > 0.5;
        if (on && from < 0) from = x - (a(x) - 0.5) / Math.max(0.01, a(x) - a(x - 1));
        if (!on && from >= 0) {
          const to = x - 1 + (a(x - 1) - 0.5) / Math.max(0.01, a(x - 1) - a(x));
          const l = (from + 0.5) * u, len = (to - from) * u + u;
          from = -1;
          if (len < rh * 0.35) continue;
          const m = Math.max(1, Math.round(len / L));
          // Laid like bricks: every other row starts with a half
          const cuts = [0];
          if (m > 1) for (let i = 1; i <= m; i++) cuts.push(Math.min(1, (i - (r % 2 ? 0.5 : 0)) / m));
          if (cuts[cuts.length - 1] < 0.999) cuts.push(1);
          for (let i = 1; i < cuts.length; i++) {
            const p = cuts[i - 1] * len, q = cuts[i] * len;
            if (q - p < rh * 0.2) continue;
            for (let j = 0; j < layers; j++)
              this.add(s.x - (W * k * u) / 2 + l + (p + q) / 2, s.y + (j - (layers - 1) / 2) * dl, s.z + s.h - (r + 0.5) * rh, (q - p) / 2 - gap, dl / 2 - (layers > 1 ? gap : 0), rh / 2 - gap, s.c, { g: s.g, e: s.e });
          }
        }
      }
    }
  }

  /** Puts the shape in `slots` places, sorted from left to right so that pieces flow from one shape to the next instead of
   *  crossing. Spare places hold a piece of no size inside a neighbour: it splits off when the next shape needs it. */
  pack(slots: number, order: (d: Float32Array, i: number) => number = (d, i) => d[i * STRIDE] + d[i * STRIDE + 2] * 0.35): Float32Array {
    const out = new Float32Array(slots * STRIDE), n = Math.min(this.n, slots);
    if (!n) return out;
    const by = Float32Array.from({ length: this.n }, (_, i) => order(this.data, i)), idx = Array.from({ length: this.n }, (_, i) => i).sort((a, b) => by[a] - by[b]);
    let last = -1;
    for (let i = 0; i < slots; i++) {
      const k = Math.floor((i * n) / slots), src = idx[this.n > slots ? Math.floor((k * this.n) / slots) : k] * STRIDE;
      out.set(this.data.subarray(src, src + STRIDE), i * STRIDE);
      if (k === last) out.fill(0, i * STRIDE + 8, i * STRIDE + 11);
      last = k;
    }
    return out;
  }
}
