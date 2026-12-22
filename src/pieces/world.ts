/** Draws the bricks: a small WebGL 2 renderer written for this site, no 3D library (docs/47-sharp.md). One box, drawn a few
 *  thousand times, in sunlight. The canvas is clear, so the page's own colours are the floor the letters stand on. */
import { Prog, clamp, invert, lens, look, mul, type M4, type V3 } from './gl';
import { Kit, STRIDE } from './kit';
import { STILL, rooms, sceneBy, type Scene, type Tone } from './scenes';
import { GROUPS, depthFS, depthVS, floorFS, floorVS, pieceFS, pieceVS } from './shaders';

export interface Pics { wide: string[]; tall: string[]; face: string }
/** A box on the page, in the canvas's own CSS pixels. */
export interface Box { x: number; y: number; w: number; h: number }
/** Everything that can change from one frame to the next. */
export interface Look {
  /** The shape now, the next one, and how far from one to the other. */
  a: string; b: string; t: number;
  boxA: Box; boxB: Box;
  /** Each shape's own clock, in seconds since it was built: its letters turn by it. */
  clockA: number; clockB: number;
  /** The rooms above and below a line across the window, and where the line is. */
  up: Tone; down: Tone; edge: number;
  lean: [number, number];
  /** 1: a picture is finished, flat and in its own colours. */
  flat: number;
}
interface Made { piv: Float32Array; uv: [number, number]; mid: V3; r: number; to: [number, number]; frame: [number, number, number, number]; scene: Scene }
const LAYERS = 12;
const SUN: V3 = [-0.42, -0.62, 0.66], SL = Math.hypot(...SUN), S: V3 = [SUN[0] / SL, SUN[1] / SL, SUN[2] / SL];
const none: Box = { x: 0, y: 0, w: 1, h: 1 };

export class World {
  readonly look: Look = { a: '', b: '', t: 0, boxA: none, boxB: none, clockA: STILL, clockB: STILL, up: 'ink', down: 'ink', edge: 0, lean: [0, 0], flat: 0 };
  /** 3: everything; 2: phones; 1 and 0: softer edges, rougher shadows. */
  tier: number;
  lost: () => void = () => {};
  readonly slots: number;
  private gl: WebGL2RenderingContext;
  private p: Record<'piece' | 'depth' | 'floor', Prog>;
  private F: WebGLTexture;
  private pic: WebGLTexture;
  private layer = new Map<string, number>();
  private used: string[] = [];
  private made = new Map<string, Made>();
  private box: { vao: WebGLVertexArrayObject; n: number };
  private none: WebGLVertexArrayObject;
  private shadow: { fb: WebGLFramebuffer; tex: WebGLTexture; size: number; cmp: WebGLSampler; raw: WebGLSampler };
  private w = 1;
  private h = 1;
  private shocks: { p: V3; at: number }[] = [];
  private ptr = { x: 0, y: 0, on: 0 };
  private vp: M4 = new Float32Array(16);
  private time = 0;

  /** `onto`: the page's own canvas, when the bricks are drawn on one that isn't on the page (see Stage.start). */
  constructor(readonly canvas: HTMLCanvasElement | OffscreenCanvas, private pics: Pics, tier: number, private tall: boolean, private onto: ImageBitmapRenderingContext | null = null) {
    const gl = canvas.getContext('webgl2', { antialias: true, alpha: true, powerPreference: 'high-performance' }) as WebGL2RenderingContext | null;
    if (!gl) throw new Error('no WebGL 2');
    this.gl = gl;
    this.tier = tier;
    this.slots = 256 * (tall ? 15 : 22);
    canvas.addEventListener('webglcontextlost', () => this.lost());
    this.p = { piece: new Prog(gl, pieceVS, pieceFS), depth: new Prog(gl, depthVS, depthFS), floor: new Prog(gl, floorVS, floorFS) };
    // Shapes: four rows of numbers per 256 bricks, one layer per shape
    this.F = gl.createTexture()!;
    gl.bindTexture(gl.TEXTURE_2D_ARRAY, this.F);
    gl.texStorage3D(gl.TEXTURE_2D_ARRAY, 1, gl.RGBA32F, 256, (this.slots / 256) * 4, LAYERS);
    for (const k of [gl.TEXTURE_MIN_FILTER, gl.TEXTURE_MAG_FILTER]) gl.texParameteri(gl.TEXTURE_2D_ARRAY, k, gl.NEAREST);
    this.pic = gl.createTexture()!;
    this.box = this.block();
    this.none = gl.createVertexArray()!;
    this.shadow = this.lamp(tier >= 3 ? 2048 : 1024);
  }
  /** Programs compile side by side; this waits for them without holding the page. */
  async ready(): Promise<void> {
    const { gl } = this, x = gl.getExtension('KHR_parallel_shader_compile');
    if (x) while (!Object.values(this.p).every((p) => gl.getProgramParameter(p.p, x.COMPLETION_STATUS_KHR))) await new Promise((r) => setTimeout(r, 16));
    for (const [n, p] of Object.entries(this.p)) {
      const e = p.check();
      if (e) throw new Error(`${n}: ${e}`);
    }
  }
  /** The projects' screens and the portrait, stacked in one texture. */
  async pictures(): Promise<void> {
    const { gl } = this, src = [...(this.tall ? this.pics.tall : this.pics.wide), this.pics.face];
    const [W, H] = this.tall ? [768, 1024] : [1440, 1024];
    const maps = await Promise.all(src.map(async (u) => createImageBitmap(await (await fetch(u)).blob(), { resizeWidth: W, resizeHeight: H, resizeQuality: 'high' })));
    gl.bindTexture(gl.TEXTURE_2D_ARRAY, this.pic);
    gl.texStorage3D(gl.TEXTURE_2D_ARRAY, Math.floor(Math.log2(W)) + 1, gl.SRGB8_ALPHA8, W, H, maps.length);
    maps.forEach((m, i) => {
      gl.texSubImage3D(gl.TEXTURE_2D_ARRAY, 0, 0, 0, i, W, H, 1, gl.RGBA, gl.UNSIGNED_BYTE, m);
      m.close();
    });
    gl.generateMipmap(gl.TEXTURE_2D_ARRAY);
    gl.texParameteri(gl.TEXTURE_2D_ARRAY, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR);
    for (const k of [gl.TEXTURE_WRAP_S, gl.TEXTURE_WRAP_T]) gl.texParameteri(gl.TEXTURE_2D_ARRAY, k, gl.CLAMP_TO_EDGE);
    const an = gl.getExtension('EXT_texture_filter_anisotropic');
    if (an) gl.texParameterf(gl.TEXTURE_2D_ARRAY, an.TEXTURE_MAX_ANISOTROPY_EXT, 8);
  }

  /** Builds a shape ('name@lime') and sends it over; a few milliseconds, once. */
  make(id: string): Made {
    const had = this.made.get(id);
    if (had) return had;
    const { gl } = this, k = new Kit(), cut = id.lastIndexOf('@'), scene = sceneBy(id.slice(0, cut), id.slice(cut + 1) as Tone);
    scene.shape(k, { tall: this.tall });
    if (k.n > this.slots) console.warn('pieces:', id, k.n, 'of', this.slots);
    let l = this.used.length;
    if (l >= LAYERS) {
      // The shape made longest ago gives up its place
      const old = this.used.find((u) => u !== this.look.a && u !== this.look.b)!;
      l = this.layer.get(old)!;
      this.layer.delete(old);
      this.made.delete(old);
      this.used.splice(this.used.indexOf(old), 1);
    }
    this.layer.set(id, l);
    this.used.push(id);
    // Four floats at a time, brick by brick, into four rows
    const d = k.pack(this.slots), rows = this.slots / 256, out = new Float32Array(d.length);
    for (let r = 0; r < rows; r++) for (let x = 0; x < 256; x++) for (let c = 0; c < 4; c++) out.set(d.subarray((r * 256 + x) * STRIDE + c * 4, (r * 256 + x) * STRIDE + c * 4 + 4), ((r * 4 + c) * 256 + x) * 4);
    gl.bindTexture(gl.TEXTURE_2D_ARRAY, this.F);
    gl.texSubImage3D(gl.TEXTURE_2D_ARRAY, 0, 0, 0, l, 256, rows * 4, 1, gl.RGBA, gl.FLOAT, out);
    const piv = new Float32Array(GROUPS * 4);
    k.pivots.forEach((v, i) => v && piv.set(v, i * 4));
    // Its middle and its size, and the window it needs from where the camera stands
    const lo: V3 = [1e9, 1e9, 1e9], hi: V3 = [-1e9, -1e9, -1e9];
    for (let i = 0; i < k.n; i++) for (let c = 0; c < 3; c++) {
      const v = k.data[i * STRIDE + c], h = k.data[i * STRIDE + 8 + c];
      lo[c] = Math.min(lo[c], v - h);
      hi[c] = Math.max(hi[c], v + h);
    }
    const mid: V3 = [(lo[0] + hi[0]) / 2, (lo[1] + hi[1]) / 2, (lo[2] + hi[2]) / 2], r = Math.hypot(hi[0] - mid[0], hi[1] - mid[1], hi[2] - mid[2]) + 0.2;
    const m: Made = { piv, uv: k.uv, mid, r, to: [Math.max(0.5, hi[0]), Math.max(0.5, hi[2])], frame: [1e9, 1e9, -1e9, -1e9], scene };
    const V = look(this.eye(m, 0, 0), mid), f = m.frame;
    for (let i = 0; i < k.n; i++) for (const a of [-1, 1]) for (const b of [-1, 1]) {
      const o = i * STRIDE, x = k.data[o] + a * k.data[o + 8], y = k.data[o + 1] - k.data[o + 9], z = k.data[o + 2] + b * k.data[o + 10];
      const w = -(V[2] * x + V[6] * y + V[10] * z + V[14]), u = (V[0] * x + V[4] * y + V[8] * z + V[12]) / w, v = (V[1] * x + V[5] * y + V[9] * z + V[13]) / w;
      f[0] = Math.min(f[0], u);
      f[1] = Math.min(f[1], v);
      f[2] = Math.max(f[2], u);
      f[3] = Math.max(f[3], v);
    }
    this.made.set(id, m);
    return m;
  }
  private eye(m: Made, yaw: number, pitch: number): V3 {
    const c = (this.tall && m.scene.tallCam) || m.scene.cam, a = c.yaw + yaw, b = c.pitch + pitch;
    return [m.mid[0] - Math.sin(a) * Math.cos(b) * c.far, m.mid[1] - Math.cos(a) * Math.cos(b) * c.far, Math.max(0.3, m.mid[2] + Math.sin(b) * c.far)];
  }
  /** How wide a shape stands for its height, as the camera sees it. */
  ratio(id: string): number {
    const f = this.make(id).frame;
    return (f[2] - f[0]) / (f[3] - f[1]);
  }
  /** The view that puts a shape in a box, as large as fits. */
  private view(m: Made, box: Box, yaw: number, pitch: number): { vp: M4; eye: V3 } {
    const f = m.frame, k = Math.min(box.w / (f[2] - f[0]), box.h / (f[3] - f[1])), eye = this.eye(m, yaw, pitch);
    const x = box.x + box.w / 2 - ((f[0] + f[2]) / 2) * k, y = box.y + box.h / 2 + ((f[1] + f[3]) / 2) * k;
    return { vp: mul(lens(k, x, y, this.w, this.h, 1, 60), look(eye, m.mid)), eye };
  }

  /** The pointer, -1 to 1 across the canvas; `on` how strongly it pushes. */
  point(x: number, y: number, on: number): void {
    this.ptr = { x, y, on };
  }
  /** A wave through the bricks from where the page was pressed. */
  shock(x: number, y: number): void {
    const r = this.cast(x, y), s = Math.abs(r.d[1]) < 0.01 ? 10 : -r.o[1] / r.d[1], p: V3 = [r.o[0] + r.d[0] * s, 0, Math.max(0.2, r.o[2] + r.d[2] * s)];
    this.shocks = [{ p, at: this.time }, ...this.shocks].slice(0, 3);
  }
  /** Is a wave still running? */
  get waving(): boolean {
    return this.shocks.some((s) => this.time - s.at < 2.2);
  }
  private cast(x: number, y: number): { o: V3; d: V3 } {
    const m = invert(this.vp), un = (z: number): V3 => {
      const o = [0, 1, 2, 3].map((r) => m[r] * x + m[4 + r] * y + m[8 + r] * z + m[12 + r]);
      return [o[0] / o[3], o[1] / o[3], o[2] / o[3]];
    };
    const a = un(-1), b = un(1), d: V3 = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], l = Math.hypot(...d);
    return { o: a, d: [d[0] / l, d[1] / l, d[2] / l] };
  }

  resize(w: number, h: number, dpr = Math.min(devicePixelRatio || 1, [1, 1.35, 2, 2][this.tier] ?? 2)): void {
    const most = [0.9e6, 1.4e6, 2.2e6, 4.4e6][this.tier] ?? 3e6, k = Math.min(dpr, Math.sqrt(most / (w * h)));
    this.w = w;
    this.h = h;
    this.canvas.width = Math.max(2, Math.round(w * k));
    this.canvas.height = Math.max(2, Math.round(h * k));
  }

  render(time: number): void {
    const { gl, look: L, p } = this, W = this.canvas.width, H = this.canvas.height;
    if (!L.a) return;
    this.time = time;
    const k = L.a === L.b && L.boxA === L.boxB ? 0 : clamp(L.t), A = this.make(L.a), B = k > 0 ? this.make(L.b) : A;
    // Each stands in its own spot. A picture comes in at an angle and ends up square to the page.
    const lean = (m: Made, on: number): [number, number] => (m.scene.picture ? [0.5 * (1 - on) ** 2, 0.3 * (1 - on) ** 2] : [L.lean[0] * 0.13, -L.lean[1] * 0.07]);
    const va = this.view(A, L.boxA, ...lean(A, 1)), vb = k > 0 ? this.view(B, L.boxB, ...lean(B, k)) : va;
    this.vp = k > 0.5 ? vb.vp : va.vp;
    const ray = this.cast(this.ptr.x, this.ptr.y);
    const lamp = (m: Made): M4 => mul(new Float32Array([1 / m.r, 0, 0, 0, 0, 1 / m.r, 0, 0, 0, 0, -1 / 17, 0, 0, 0, -20 / 17, 1]), look([m.mid[0] + S[0] * 20, m.mid[1] + S[1] * 20, m.mid[2] + S[2] * 20], m.mid));
    const la = lamp(A), lb = k > 0 ? lamp(B) : la;
    const moves = (q: Prog) => {
      gl.activeTexture(gl.TEXTURE0);
      gl.bindTexture(gl.TEXTURE_2D_ARRAY, this.F);
      q.use().i('uF', 0).i('uA', this.layer.get(L.a)!).i('uB', this.layer.get(k > 0 ? L.b : L.a)!).f('uT', k).f('uFlat', L.flat);
      const piv = new Float32Array(GROUPS * 8), s = new Float32Array(12);
      piv.set(A.piv);
      piv.set(B.piv, GROUPS * 4);
      this.shocks.forEach((x, i) => s.set([...x.p, time - x.at], i * 4));
      const act = (m: Made, clock: number) => (m.scene.act ? [1, m.scene.act, clock] : [0, 1, 0]);
      q.a4('uGP[0]', piv).a3('uAct[0]', new Float32Array([...act(A, L.clockA), ...act(B, k > 0 ? L.clockB : L.clockA)]));
      q.a2('uUV[0]', new Float32Array([...A.uv, ...B.uv])).f('uTo', B.to[0], B.to[1], 1.5).m('uVA', va.vp).m('uVB', vb.vp).m('uLA', la).m('uLB', lb);
      q.f('uRo', ...ray.o).f('uRd', ...ray.d).f('uPt', L.flat > 0 ? 0 : this.ptr.on).a4('uShock[0]', s);
    };
    const boxes = () => gl.drawElementsInstanced(gl.TRIANGLES, this.box.n, gl.UNSIGNED_BYTE, 0, this.slots);

    gl.enable(gl.DEPTH_TEST);
    gl.enable(gl.CULL_FACE);
    gl.disable(gl.BLEND);
    // 1. What the sun sees
    gl.bindVertexArray(this.box.vao);
    gl.bindFramebuffer(gl.FRAMEBUFFER, this.shadow.fb);
    gl.viewport(0, 0, this.shadow.size * 2, this.shadow.size);
    gl.clear(gl.DEPTH_BUFFER_BIT);
    gl.cullFace(gl.FRONT);
    moves(p.depth);
    boxes();
    gl.cullFace(gl.BACK);

    gl.bindFramebuffer(gl.FRAMEBUFFER, null);
    gl.viewport(0, 0, W, H);
    gl.clearColor(0, 0, 0, 0);
    gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
    const sun = (q: Prog) => {
      gl.bindSampler(2, this.shadow.cmp);
      gl.bindSampler(3, this.shadow.raw);
      q.tex('uS', 2, this.shadow.tex).tex('uSd', 3, this.shadow.tex).m('uLA', la).m('uLB', lb).f('uSh', 0.5, 0.011, 0.03, [6, 8, 9, 12][this.tier] ?? 9);
    };
    const up = rooms[L.up], down = rooms[L.down], edge = H * (1 - L.edge / this.h);
    // 2. Shadows on the floor, which is the page
    gl.disable(gl.CULL_FACE);
    gl.enable(gl.BLEND);
    gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
    gl.depthMask(false);
    gl.bindVertexArray(this.none);
    sun(p.floor.use());
    const floor = (m: Made, v: M4, zone: number, on: number) => {
      if (!m.scene.floor || on <= 0.01) return;
      p.floor.m('uV', v).f('uR', 13).f('uFloor', zone, on, 13).f('uEdge2', edge, up.shadow, down.shadow, 0);
      gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
    };
    floor(A, va.vp, 0, k > 0 ? clamp(1 - k * 2.2) : 1);
    if (k > 0) floor(B, vb.vp, 1, clamp(k * 2.2 - 1.2));
    gl.depthMask(true);
    gl.disable(gl.BLEND);
    gl.enable(gl.CULL_FACE);
    // 3. The bricks
    gl.bindVertexArray(this.box.vao);
    moves(p.piece);
    sun(p.piece);
    p.piece.f('uSun', ...S).f('uEA', ...va.eye).f('uEB', ...vb.eye).f('uUp', ...up.bg).f('uDown', ...down.bg).f('uEdge', edge, up.dark, down.dark).i('uPic', 1);
    gl.activeTexture(gl.TEXTURE1);
    gl.bindTexture(gl.TEXTURE_2D_ARRAY, this.pic);
    boxes();
    gl.bindSampler(2, null);
    gl.bindSampler(3, null);
    if (this.onto && !gl.isContextLost()) this.onto.transferFromImageBitmap((this.canvas as OffscreenCanvas).transferToImageBitmap());
  }
  /** One shape alone in a box, for its still picture (tools/pieces/stills.mjs). */
  still(id: string, box: Box): void {
    const L = this.look, tone = id.slice(id.lastIndexOf('@') + 1) as Tone;
    Object.assign(L, { a: id, b: id, t: 0, boxA: box, boxB: box, clockA: STILL, up: tone, down: tone, edge: 0, flat: 0 });
    this.render(0);
  }

  /** A box whose edges are cut at a fixed width whatever its size: 24 corners, 44 triangles, on 44 x 3 indices. */
  private block(): { vao: WebGLVertexArrayObject; n: number } {
    const { gl } = this, v: number[] = [], id = (s: number[], a: number) => ((s[0] > 0 ? 4 : 0) + (s[1] > 0 ? 2 : 0) + (s[2] > 0 ? 1 : 0)) * 3 + a;
    for (const x of [-1, 1]) for (const y of [-1, 1]) for (const z of [-1, 1]) for (let a = 0; a < 3; a++) v.push(x, y, z, a === 0 ? x : 0, a === 1 ? y : 0, a === 2 ? z : 0);
    const tri: number[] = [], pos = (i: number) => [0, 1, 2].map((j) => v[i * 6 + j] + v[i * 6 + 3 + j] * 0.2);
    const face = (...q: number[]) => {
      // Wound to face outwards
      const [a, b, c] = q.map(pos), u = b.map((n, i) => n - a[i]), w = c.map((n, i) => n - a[i]), m = [0, 1, 2].map((i) => q.reduce((s, k) => s + pos(k)[i], 0));
      const n = [u[1] * w[2] - u[2] * w[1], u[2] * w[0] - u[0] * w[2], u[0] * w[1] - u[1] * w[0]], out = n[0] * m[0] + n[1] * m[1] + n[2] * m[2] > 0;
      const o = out ? q : [...q].reverse();
      tri.push(o[0], o[1], o[2]);
      if (o.length > 3) tri.push(o[0], o[2], o[3]);
    };
    const S = [-1, 1];
    for (let a = 0; a < 3; a++) {
      const [b, c] = [(a + 1) % 3, (a + 2) % 3], at = (x: number, y: number, z: number) => { const s = [0, 0, 0]; s[a] = x; s[b] = y; s[c] = z; return s; };
      for (const s of S) face(id(at(s, -1, -1), a), id(at(s, 1, -1), a), id(at(s, 1, 1), a), id(at(s, -1, 1), a));
      for (const s of S) for (const t of S) face(id(at(s, t, -1), a), id(at(s, t, 1), a), id(at(s, t, 1), b), id(at(s, t, -1), b));
    }
    for (const x of S) for (const y of S) for (const z of S) face(id([x, y, z], 0), id([x, y, z], 1), id([x, y, z], 2));
    const vao = gl.createVertexArray()!;
    gl.bindVertexArray(vao);
    gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(v), gl.STATIC_DRAW);
    for (const [i, o] of [[0, 0], [1, 12]]) (gl.enableVertexAttribArray(i), gl.vertexAttribPointer(i, 3, gl.FLOAT, false, 24, o));
    gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, gl.createBuffer());
    gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, new Uint8Array(tri), gl.STATIC_DRAW);
    gl.bindVertexArray(null);
    return { vao, n: tri.length };
  }
  private lamp(size: number): World['shadow'] {
    const { gl } = this, tex = gl.createTexture()!, fb = gl.createFramebuffer()!;
    gl.bindTexture(gl.TEXTURE_2D, tex);
    gl.texStorage2D(gl.TEXTURE_2D, 1, gl.DEPTH_COMPONENT24, size * 2, size);
    gl.bindFramebuffer(gl.FRAMEBUFFER, fb);
    gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.DEPTH_ATTACHMENT, gl.TEXTURE_2D, tex, 0);
    gl.drawBuffers([gl.NONE]);
    const samp = (cmp: boolean) => {
      const s = gl.createSampler()!, f = cmp ? gl.LINEAR : gl.NEAREST;
      gl.samplerParameteri(s, gl.TEXTURE_MIN_FILTER, f);
      gl.samplerParameteri(s, gl.TEXTURE_MAG_FILTER, f);
      gl.samplerParameteri(s, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
      gl.samplerParameteri(s, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
      if (cmp) gl.samplerParameteri(s, gl.TEXTURE_COMPARE_MODE, gl.COMPARE_REF_TO_TEXTURE);
      return s;
    };
    return { fb, tex, size, cmp: samp(true), raw: samp(false) };
  }
}
