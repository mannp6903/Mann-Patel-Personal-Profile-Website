/** Draws the pieces: a small WebGL 2 renderer written for this site, no 3D library (docs/46-pieces.md). One box, drawn a
 *  few thousand times; one lamp with soft shadows; a glossy floor; light that spills from anything that glows. */
import { Prog, clamp, drop, invert, lerp, look, mix3, mul, persp, target, type M4, type Target, type V3 } from './gl';
import { Kit, STRIDE, type Q } from './kit';
import { rooms, sceneBy, type Cam, type Groups, type Scene } from './scenes';
import { backFS, brightFS, depthFS, depthVS, floorFS, floorVS, lastFS, pieceFS, pieceVS, quadVS } from './shaders';

export interface Pics { wide: string[]; tall: string[]; face: string }
/** Everything that can change from one frame to the next. */
export interface Look {
  a: string; b: string; t: number;
  /** How far through each of the two scenes the page is. */
  at: [number, number];
  tall: number;
  /** Where the camera leans, and how far the change of room has opened. */
  lean: [number, number];
  head: number;
  push: number;
  zoom: number;
}
const LAYERS = 20;

export class World {
  readonly look: Look = { a: 'logo', b: 'logo', t: 0, at: [0.5, 0.5], tall: 0, lean: [0, 0], head: 1, push: 0, zoom: 0 };
  /** 3: everything; 2: phones; 1: no floor reflections; 0: fewer pieces of light too. */
  tier: number;
  grain = 0.022;
  readonly slots: number;
  private gl: WebGL2RenderingContext;
  private p: Record<'piece' | 'depth' | 'floor' | 'back' | 'bright' | 'last', Prog>;
  private F: WebGLTexture;
  private pic: WebGLTexture;
  private layer = new Map<string, number>();
  private used: string[] = [];
  private made = new Map<string, { piv: Float32Array; uv: [number, number] }>();
  private custom = new Map<string, Scene>();
  private box: { vao: WebGLVertexArrayObject; n: number };
  private none: WebGLVertexArrayObject;
  private shadow: { fb: WebGLFramebuffer; tex: WebGLTexture; size: number; cmp: WebGLSampler; raw: WebGLSampler };
  private ms: { fb: WebGLFramebuffer; c: WebGLRenderbuffer; d: WebGLRenderbuffer } | null = null;
  private hdr: Target | null = null;
  private mir: Target | null = null;
  private glow: Target | null = null;
  private w = 0;
  private h = 0;
  private aspect = 1;
  private shocks: { p: V3; at: number }[] = [];
  private ptr: { x: number; y: number; on: number } = { x: 0, y: 0, on: 0 };
  private ray: { o: V3; d: V3 } = { o: [0, -10, 2], d: [0, 1, 0] };
  private G = { q: new Float32Array(96), t: new Float32Array(96), p: new Float32Array(96) };
  private time = 0;
  private picsReady = false;

  constructor(readonly canvas: HTMLCanvasElement, private pics: Pics, tier: number, private tallShape: boolean) {
    const gl = canvas.getContext('webgl2', { antialias: false, alpha: false, depth: false, powerPreference: 'high-performance' });
    if (!gl || !(gl.getExtension('EXT_color_buffer_float') || gl.getExtension('EXT_color_buffer_half_float'))) throw new Error('no half-float canvas');
    this.gl = gl;
    this.tier = tier;
    this.slots = 256 * (tallShape ? 15 : 22);
    canvas.addEventListener('webglcontextlost', () => canvas.dispatchEvent(new Event('pieces:lost')));
    this.p = {
      piece: new Prog(gl, pieceVS, pieceFS), depth: new Prog(gl, depthVS, depthFS), floor: new Prog(gl, floorVS, floorFS),
      back: new Prog(gl, quadVS, backFS), bright: new Prog(gl, quadVS, brightFS), last: new Prog(gl, quadVS, lastFS),
    };
    // Shapes: four rows of numbers per 256 pieces, one layer per shape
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
    const { gl } = this, src = [...(this.tallShape ? this.pics.tall : this.pics.wide), this.pics.face];
    const [W, H] = this.tallShape ? [768, 1024] : [1440, 1024];
    const maps = await Promise.all(src.map(async (u) => createImageBitmap(await (await fetch(u)).blob(), { resizeWidth: W, resizeHeight: H, resizeQuality: 'high' })));
    gl.bindTexture(gl.TEXTURE_2D_ARRAY, this.pic);
    gl.texStorage3D(gl.TEXTURE_2D_ARRAY, Math.floor(Math.log2(W)) + 1, gl.SRGB8_ALPHA8, W, H, maps.length);
    maps.forEach((m, i) => {
      gl.texSubImage3D(gl.TEXTURE_2D_ARRAY, 0, 0, 0, i, W, H, 1, gl.RGBA, gl.UNSIGNED_BYTE, m);
      m.close();
    });
    gl.generateMipmap(gl.TEXTURE_2D_ARRAY);
    gl.texParameteri(gl.TEXTURE_2D_ARRAY, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR);
    gl.texParameteri(gl.TEXTURE_2D_ARRAY, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D_ARRAY, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    const an = gl.getExtension('EXT_texture_filter_anisotropic');
    if (an) gl.texParameterf(gl.TEXTURE_2D_ARRAY, an.TEXTURE_MAX_ANISOTROPY_EXT, 8);
    this.picsReady = true;
  }

  scene(n: string): Scene {
    return this.custom.get(n) ?? sceneBy(n);
  }
  /** Adds a scene made on the spot (a visitor's name, a price), or replaces it. */
  define(n: string, s: Scene): void {
    this.custom.set(n, s);
    this.made.delete(n);
  }
  has(n: string): boolean {
    return this.made.has(n);
  }
  /** Builds a shape and sends it over; a few milliseconds, once. */
  make(n: string): void {
    if (this.made.has(n)) return;
    const { gl } = this, k = new Kit(), s = this.scene(n);
    s.shape(k, { tall: this.tallShape });
    if (k.n > this.slots) console.warn('pieces:', n, k.n, 'of', this.slots);
    let l = this.layer.get(n);
    if (l === undefined) {
      if (this.used.length < LAYERS) l = this.used.length;
      else {
        // The shape seen longest ago gives up its place
        const old = this.used.find((u) => u !== this.look.a && u !== this.look.b)!;
        l = this.layer.get(old)!;
        this.layer.delete(old);
        this.made.delete(old);
        this.used.splice(this.used.indexOf(old), 1);
      }
      this.layer.set(n, l);
      this.used.push(n);
    }
    // Four floats at a time, piece by piece, into four rows
    const d = k.pack(this.slots), rows = this.slots / 256, out = new Float32Array(d.length);
    for (let r = 0; r < rows; r++) for (let x = 0; x < 256; x++) for (let c = 0; c < 4; c++) out.set(d.subarray((r * 256 + x) * STRIDE + c * 4, (r * 256 + x) * STRIDE + c * 4 + 4), ((r * 4 + c) * 256 + x) * 4);
    gl.bindTexture(gl.TEXTURE_2D_ARRAY, this.F);
    gl.texSubImage3D(gl.TEXTURE_2D_ARRAY, 0, 0, 0, l, 256, rows * 4, 1, gl.RGBA, gl.FLOAT, out);
    const piv = new Float32Array(48);
    k.pivots.forEach((v, i) => v && piv.set(v, i * 4));
    this.made.set(n, { piv, uv: k.uv });
  }

  /** The pointer, -1 to 1 across the canvas; `on` how strongly it pushes. */
  point(x: number, y: number, on: number): void {
    this.ptr = { x, y, on };
  }
  /** A wave through the pieces from where the page was pressed. */
  shock(x: number, y: number): void {
    const r = this.cast(x, y), s = Math.abs(r.d[1]) < 0.01 ? 10 : -r.o[1] / r.d[1], p: V3 = [r.o[0] + r.d[0] * s, 0, Math.max(0.2, r.o[2] + r.d[2] * s)];
    this.shocks = [{ p, at: this.time }, ...this.shocks].slice(0, 3);
  }
  private vp: M4 = new Float32Array(16);
  private cast(x: number, y: number): { o: V3; d: V3 } {
    const m = invert(this.vp), un = (z: number): V3 => {
      const v = [x, y, z, 1], o = [0, 1, 2, 3].map((r) => m[r] * v[0] + m[4 + r] * v[1] + m[8 + r] * v[2] + m[12 + r]);
      return [o[0] / o[3], o[1] / o[3], o[2] / o[3]];
    };
    const a = un(-1), b = un(1), d: V3 = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], l = Math.hypot(...d);
    return { o: a, d: [d[0] / l, d[1] / l, d[2] / l] };
  }

  resize(w: number, h: number, dpr = Math.min(devicePixelRatio || 1, [1, 1.25, 1.5, 1.75][this.tier] ?? 1.5)): void {
    const { gl } = this, most = [0.9e6, 1.4e6, 1.7e6, 3.2e6][this.tier] ?? 2e6, k = Math.min(dpr, Math.sqrt(most / (w * h)));
    this.w = Math.max(2, Math.round(w * k));
    this.h = Math.max(2, Math.round(h * k));
    this.aspect = w / h;
    this.canvas.width = this.w;
    this.canvas.height = this.h;
    for (const t of [this.hdr, this.mir, this.glow]) drop(gl, t);
    if (this.ms) {
      gl.deleteFramebuffer(this.ms.fb);
      gl.deleteRenderbuffer(this.ms.c);
      gl.deleteRenderbuffer(this.ms.d);
    }
    this.hdr = target(gl, this.w, this.h);
    this.mir = this.tier >= 2 ? target(gl, this.w >> 1, this.h >> 1, { mips: true, depth: true }) : null;
    this.glow = target(gl, Math.max(8, this.w >> 2), Math.max(8, this.h >> 2), { mips: true });
    const s = Math.min(this.tier >= 1 ? 4 : 2, (gl.getInternalformatParameter(gl.RENDERBUFFER, gl.RGBA16F, gl.SAMPLES) as Int32Array)[0] ?? 0);
    const fb = gl.createFramebuffer()!, c = gl.createRenderbuffer()!, d = gl.createRenderbuffer()!;
    gl.bindFramebuffer(gl.FRAMEBUFFER, fb);
    gl.bindRenderbuffer(gl.RENDERBUFFER, c);
    gl.renderbufferStorageMultisample(gl.RENDERBUFFER, s, gl.RGBA16F, this.w, this.h);
    gl.framebufferRenderbuffer(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.RENDERBUFFER, c);
    gl.bindRenderbuffer(gl.RENDERBUFFER, d);
    gl.renderbufferStorageMultisample(gl.RENDERBUFFER, s, gl.DEPTH_COMPONENT24, this.w, this.h);
    gl.framebufferRenderbuffer(gl.FRAMEBUFFER, gl.DEPTH_ATTACHMENT, gl.RENDERBUFFER, d);
    this.ms = { fb, c, d };
  }

  render(time: number): void {
    const { gl, look: L, p } = this;
    if (!this.hdr || !this.ms || !this.glow) return;
    this.time = time;
    this.make(L.a);
    this.make(L.b);
    const A = this.scene(L.a), B = this.scene(L.b), k = L.a === L.b ? 0 : clamp(L.t);
    // The camera: from one scene's place to the next, swinging a little wide in between
    const cam = (s: Scene): Cam => blend(s.wide, s.tall, L.tall), c = blend(cam(A), cam(B), k * k * (3 - 2 * k)), mid = Math.sin(k * Math.PI);
    const d = Math.hypot(c.eye[0] - c.aim[0], c.eye[1] - c.aim[1]);
    const eye: V3 = [c.eye[0] + L.lean[0] * d * 0.09 + mid * d * 0.12, c.eye[1] - mid * d * 0.08 + L.zoom * d * 0.1, Math.max(0.35, c.eye[2] - L.lean[1] * d * 0.05 + mid * d * 0.05)];
    const sh = c.sh ?? [0, 0], view = look(eye, c.aim), vp = (this.vp = mul(persp(c.fov, this.aspect, 1, 90, sh[0], sh[1]), view));
    this.ray = this.cast(this.ptr.x, this.ptr.y);
    // The lamp, up and to the left
    const sun: V3 = [-0.42, -0.62, 0.66], sl = Math.hypot(...sun), S: V3 = [sun[0] / sl, sun[1] / sl, sun[2] / sl], R = 7.6;
    const lv = look([S[0] * 20, S[1] * 20, S[2] * 20 + 1.6], [0, 0, 1.6]), lp = new Float32Array([1 / R, 0, 0, 0, 0, 1 / R, 0, 0, 0, 0, -1 / 17, 0, 0, 0, -20 / 17, 1]) as M4, lm = mul(lp, lv);
    this.groups(0, A, L.a, time, L.at[0]);
    this.groups(1, B, L.b, time, L.at[1]);

    gl.enable(gl.DEPTH_TEST);
    gl.enable(gl.CULL_FACE);
    gl.disable(gl.BLEND);
    gl.bindVertexArray(this.box.vao);
    // 1. What the lamp sees
    gl.bindFramebuffer(gl.FRAMEBUFFER, this.shadow.fb);
    gl.viewport(0, 0, this.shadow.size, this.shadow.size);
    gl.clear(gl.DEPTH_BUFFER_BIT);
    gl.cullFace(gl.FRONT);
    this.moves(p.depth.use().m('uVP', lm), A, B, k);
    this.boxes();
    gl.cullFace(gl.BACK);

    const rA = rooms[A.tone], rB = rooms[B.tone], hyp = Math.hypot(this.aspect * (1 + Math.abs(sh[0])), 1 + Math.abs(sh[1])) + 0.05, wide = clamp((k - 0.16) / 0.6), open = A.tone === B.tone || k <= 0 ? 0 : wide * wide * (3 - 2 * wide) * hyp;
    const room = (q: Prog, w: number, h: number) => q.f('uRes', w, h).f('uBgA', ...rA.bg).f('uBgB', ...rB.bg).f('uRoomA', ...rA.look).f('uRoomB', ...rB.look).f('uWipe', sh[0] * this.aspect, sh[1], open);
    const lamp = (q: Prog) => {
      gl.bindSampler(2, this.shadow.cmp);
      gl.bindSampler(3, this.shadow.raw);
      q.tex('uS', 2, this.shadow.tex).tex('uSd', 3, this.shadow.tex).m('uL', lm).f('uSh', 1.5, 0.034, 0.03, [6, 8, 10, 16][this.tier] ?? 10);
    };
    const pieces = (q: Prog, m: M4, mir: number, w: number, h: number) => {
      q.use().m('uVP', m).f('uMirror', mir).f('uSun', ...S).f('uScreen', 1.02).f('uEye', eye[0], eye[1], eye[2] * mir);
      room(q, w, h);
      lamp(q);
      gl.activeTexture(gl.TEXTURE1);
      gl.bindTexture(gl.TEXTURE_2D_ARRAY, this.pic);
      q.i('uPic', 1);
      this.moves(q, A, B, k);
      this.boxes();
    };
    // 2. The floor's reflection
    const glossy = Math.max(rA.look[1], rB.look[1]) > 0.02 && this.mir;
    if (this.mir) {
      gl.bindFramebuffer(gl.FRAMEBUFFER, this.mir.fb);
      gl.viewport(0, 0, this.mir.w, this.mir.h);
      gl.clearColor(0, 0, 0, 0);
      gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
      if (glossy) {
        gl.cullFace(gl.FRONT);
        pieces(p.piece, vp, -1, this.mir.w, this.mir.h);
        gl.cullFace(gl.BACK);
        gl.bindTexture(gl.TEXTURE_2D, this.mir.tex);
        gl.generateMipmap(gl.TEXTURE_2D);
      }
    }
    // 3. The picture
    gl.bindFramebuffer(gl.FRAMEBUFFER, this.ms.fb);
    gl.viewport(0, 0, this.w, this.h);
    gl.clear(gl.DEPTH_BUFFER_BIT);
    pieces(p.piece, vp, 1, this.w, this.h);
    gl.bindVertexArray(this.none);
    gl.disable(gl.CULL_FACE);
    room(p.floor.use(), this.w, this.h).m('uVP', vp).f('uEye', ...eye).f('uRefl', glossy ? 1 : 0).tex('uM', 4, this.mir?.tex ?? null);
    lamp(p.floor);
    gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
    gl.depthFunc(gl.LEQUAL);
    room(p.back.use(), this.w, this.h);
    gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
    gl.depthFunc(gl.LESS);
    gl.bindSampler(2, null);
    gl.bindSampler(3, null);
    gl.bindFramebuffer(gl.READ_FRAMEBUFFER, this.ms.fb);
    gl.bindFramebuffer(gl.DRAW_FRAMEBUFFER, this.hdr.fb);
    gl.blitFramebuffer(0, 0, this.w, this.h, 0, 0, this.w, this.h, gl.COLOR_BUFFER_BIT, gl.NEAREST);
    gl.invalidateFramebuffer(gl.READ_FRAMEBUFFER, [gl.COLOR_ATTACHMENT0, gl.DEPTH_ATTACHMENT]);
    // 4. Light that spills, and the finish
    gl.disable(gl.DEPTH_TEST);
    gl.bindFramebuffer(gl.FRAMEBUFFER, this.glow.fb);
    gl.viewport(0, 0, this.glow.w, this.glow.h);
    p.bright.use().tex('uC', 0, this.hdr.tex);
    gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
    gl.bindTexture(gl.TEXTURE_2D, this.glow.tex);
    gl.generateMipmap(gl.TEXTURE_2D);
    gl.bindFramebuffer(gl.FRAMEBUFFER, null);
    gl.viewport(0, 0, this.w, this.h);
    room(p.last.use(), this.w, this.h).tex('uC', 0, this.hdr.tex).tex('uG', 1, this.glow.tex).f('uEnd', 1, time % 7, this.grain, 0);
    gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
  }

  private boxes(): void {
    this.gl.drawElementsInstanced(this.gl.TRIANGLES, this.box.n, this.gl.UNSIGNED_BYTE, 0, this.slots);
  }
  private groups(w: number, s: Scene, name: string, t: number, at: number): void {
    const { q, t: T, p } = this.G, o = w * 48;
    for (let i = 0; i < 12; i++) (q.set([0, 0, 0, 1], o + i * 4), T.set([0, 0, 0, 1], o + i * 4));
    p.set(this.made.get(name)!.piv, o);
    const G: Groups = { set: (g, v) => (q.set(v.q ?? ([0, 0, 0, 1] as Q), o + g * 4), T.set([v.x ?? 0, v.y ?? 0, v.z ?? 0, v.s ?? 1], o + g * 4)) };
    s.move?.(G, t, at);
  }
  private moves(q: Prog, A: Scene, B: Scene, k: number): void {
    const { gl, look: L } = this;
    gl.activeTexture(gl.TEXTURE0);
    gl.bindTexture(gl.TEXTURE_2D_ARRAY, this.F);
    q.i('uF', 0).i('uA', this.layer.get(L.a)!).i('uB', this.layer.get(L.b)!).f('uT', k).f('uTime', this.time).f('uHead', L.head);
    q.a4('uGQ[0]', this.G.q).a4('uGT[0]', this.G.t).a4('uGP[0]', this.G.p);
    q.a4('uAct[0]', new Float32Array([...(A.act ?? [0, 0, 0]), 0, ...(B.act ?? [0, 0, 0]), 0]));
    q.a2('uUV[0]', new Float32Array([...this.made.get(L.a)!.uv, ...this.made.get(L.b)!.uv]));
    const f = B.fly ?? [0.8, 1, -1, 1];
    q.f('uFly', ...f).f('uFlip', A.flip && B.flip ? 1 : 0);
    q.f('uRo', ...this.ray.o).f('uRd', ...this.ray.d).f('uPt', 0.95, this.ptr.on, A.tone === 'ink' ? 0.35 : 0.05, 0);
    const s = new Float32Array(12);
    this.shocks.forEach((x, i) => s.set([...x.p, this.time - x.at], i * 4));
    q.a4('uShock[0]', s);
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
    gl.texStorage2D(gl.TEXTURE_2D, 1, gl.DEPTH_COMPONENT24, size, size);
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
  get ok(): boolean {
    return this.picsReady;
  }
}
function blend(a: Cam, b: Cam, t: number): Cam {
  const p = a.sh ?? [0, 0], q = b.sh ?? [0, 0];
  return { eye: mix3(a.eye, b.eye, t), aim: mix3(a.aim, b.aim, t), fov: lerp(a.fov, b.fov, t), sh: [lerp(p[0], q[0], t), lerp(p[1], q[1], t)] };
}
