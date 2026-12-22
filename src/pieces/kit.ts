/** Builds shapes out of pieces (docs/46-pieces.md). A shape is a list of small rounded boxes: where each one sits, which
 *  way it faces, its size, colour, glow and the group it moves with. Everything here is made in the browser from a few
 *  lines of code, so a new shape costs no download. */
import { lin, type V3 } from './gl';

export type Q = [number, number, number, number];
/** Floats per piece: place and group, turn, half-size and glow, colour (or a spot on a picture). */
export const STRIDE = 16;
export const INK = lin('#191917'), CREAM = lin('#f2f1ec'), LIME = lin('#d4f84a'), GREY = lin('#8d8c86');

export const qAxis = (x: number, y: number, z: number, a: number): Q => {
  const s = Math.sin(a / 2);
  return [x * s, y * s, z * s, Math.cos(a / 2)];
};
export const qMul = (a: Q, b: Q): Q => [
  a[3] * b[0] + a[0] * b[3] + a[1] * b[2] - a[2] * b[1],
  a[3] * b[1] - a[0] * b[2] + a[1] * b[3] + a[2] * b[0],
  a[3] * b[2] + a[0] * b[1] - a[1] * b[0] + a[2] * b[3],
  a[3] * b[3] - a[0] * b[0] - a[1] * b[1] - a[2] * b[2],
];
/** The turn that puts a box's own axes on x, y and z (three unit vectors at right angles). */
export function qBasis(x: V3, y: V3, z: V3): Q {
  const t = x[0] + y[1] + z[2];
  if (t > 0) {
    const s = Math.sqrt(t + 1) * 2;
    return [(y[2] - z[1]) / s, (z[0] - x[2]) / s, (x[1] - y[0]) / s, s / 4];
  }
  if (x[0] > y[1] && x[0] > z[2]) {
    const s = Math.sqrt(1 + x[0] - y[1] - z[2]) * 2;
    return [s / 4, (y[0] + x[1]) / s, (z[0] + x[2]) / s, (y[2] - z[1]) / s];
  }
  if (y[1] > z[2]) {
    const s = Math.sqrt(1 + y[1] - x[0] - z[2]) * 2;
    return [(y[0] + x[1]) / s, s / 4, (z[1] + y[2]) / s, (z[0] - x[2]) / s];
  }
  const s = Math.sqrt(1 + z[2] - x[0] - y[1]) * 2;
  return [(z[0] + x[2]) / s, (z[1] + y[2]) / s, s / 4, (x[1] - y[0]) / s];
}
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

  /** A solid described by a distance function, clad in small tiles that follow its surface. */
  clad(f: (x: number, y: number, z: number) => number, lo: V3, hi: V3, s: { pitch: number; thick?: number; c: V3 | ((p: V3, n: V3) => V3); g?: number; e?: number; fill?: number }): void {
    const p = s.pitch, st = p / 2, th = s.thick ?? p * 0.22, half = p * (s.fill ?? 0.46), min = (p * 0.93) ** 2;
    const seen = new Map<number, number[]>(), key = (x: number, y: number, z: number) => (Math.floor(x / p) + 512) * 1048576 + (Math.floor(y / p) + 512) * 1024 + Math.floor(z / p) + 512;
    const grad = (x: number, y: number, z: number): V3 => {
      const h = 0.004, a = f(x + h, y, z) - f(x - h, y, z), b = f(x, y + h, z) - f(x, y - h, z), c = f(x, y, z + h) - f(x, y, z - h), l = Math.hypot(a, b, c) || 1;
      return [a / l, b / l, c / l];
    };
    for (let z = lo[2]; z <= hi[2]; z += st)
      for (let y = lo[1]; y <= hi[1]; y += st)
        for (let x = lo[0]; x <= hi[0]; x += st) {
          let d = f(x, y, z);
          if (Math.abs(d) > st * 0.95) continue;
          let q: V3 = [x, y, z], n = grad(x, y, z);
          for (let i = 0; i < 2; i++) {
            q = [q[0] - n[0] * d, q[1] - n[1] * d, q[2] - n[2] * d];
            d = f(...q);
            n = grad(...q);
          }
          if (Math.abs(d) > p * 0.2) continue;
          let clash = false;
          for (let i = -1; i <= 1 && !clash; i++)
            for (let j = -1; j <= 1 && !clash; j++)
              for (let k = -1; k <= 1 && !clash; k++) {
                const l = seen.get(key(q[0] + i * p, q[1] + j * p, q[2] + k * p));
                if (l) for (let m = 0; m < l.length; m += 3) if ((l[m] - q[0]) ** 2 + (l[m + 1] - q[1]) ** 2 + (l[m + 2] - q[2]) ** 2 < min) clash = true;
              }
          if (clash) continue;
          const id = key(...q), l = seen.get(id);
          if (l) l.push(...q);
          else seen.set(id, [...q]);
          // The tile's upright edge stays as upright as the surface lets it
          const up: V3 = Math.abs(n[2]) > 0.9 ? [0, 1, 0] : [0, 0, 1], k = up[0] * n[0] + up[1] * n[1] + up[2] * n[2];
          const v: V3 = [up[0] - n[0] * k, up[1] - n[1] * k, up[2] - n[2] * k], m = Math.hypot(...v);
          const V: V3 = [v[0] / m, v[1] / m, v[2] / m], U: V3 = [V[1] * n[2] - V[2] * n[1], V[2] * n[0] - V[0] * n[2], V[0] * n[1] - V[1] * n[0]];
          this.add(...q, half, half, th, typeof s.c === 'function' ? s.c(q, n) : s.c, { q: qBasis(U, V, n), g: s.g, e: s.e });
        }
  }

  /** Loose pieces lying about on the ground, thinning out with distance. */
  scatter(count: number, r0: number, r1: number, c: V3[], size = 0.07, z = 0): void {
    for (let i = 0; i < count; i++) {
      const a = this.rnd() * 6.2832, r = r0 + (r1 - r0) * this.rnd() ** 1.6, s = size * (0.6 + this.rnd() * 0.8);
      this.add(Math.cos(a) * r, Math.sin(a) * r * 0.7, z + s * 0.5, s * 1.3, s, s * 0.5, c[Math.floor(this.rnd() * c.length)], { q: qAxis(0, 0, 1, this.rnd() * 3.14) });
    }
  }
  /** Loose pieces in the air around a shape; they turn slowly with the last group. */
  orbit(count: number, r0: number, r1: number, z: number, dz: number, c: V3[], size = 0.06): void {
    for (let i = 0; i < count; i++) {
      const a = this.rnd() * 6.2832, r = r0 + (r1 - r0) * this.rnd(), s = size * (0.5 + this.rnd());
      const q = qMul(qAxis(0, 0, 1, this.rnd() * 6), qAxis(1, 0, 0, this.rnd() * 6));
      this.add(Math.cos(a) * r, Math.sin(a) * r, z + (this.rnd() - 0.5) * dz, s, s, s * 0.45, c[Math.floor(this.rnd() * c.length)], { q, g: 11 });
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
