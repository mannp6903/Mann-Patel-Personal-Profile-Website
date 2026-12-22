/** The street, drawn. One canvas, one state object (`Look`): Home and the inner pages only change the state
 *  (docs/45-the-street.md). */
import { clamp, drop, invert, lerp, lin, look, mix3, mul, persp, place, Prog, target, type M4, type Target, type V3 } from './gl';
import { loadStreet, STRIDE, unpackMesh, type StreetInfo } from './data';
import * as S from './shaders';

export type Group = 'sky' | 'sun' | 'street' | 'roof' | 'krish' | 'nest' | 'samp' | 'studio' | 'yours';
export const GROUPS: Group[] = ['sky', 'sun', 'street', 'roof', 'krish', 'nest', 'samp', 'studio', 'yours'];

export interface Mood {
  top: V3; mid: V3; hor: V3; fog: V3; sky: V3; sun: V3; street: V3; haze: V3; snow: V3;
  fogD: number; stars: number; sunK: number; cloud: number; exp: number; windows: number; bloom: number;
  /** How much the shops' and the sign's own light counts. */
  lit: number;
}
const m = (o: Mood) => o;
export const MOODS = {
  night: m({ top: lin('#070d26'), mid: lin('#122256'), hor: lin('#2d3f86'), fog: lin('#1b2b63'), sky: [0.062, 0.108, 0.27], sun: [0, 0, 0], street: [1, 0.6, 0.27], haze: lin('#22367a'), snow: [0.5, 0.62, 1], fogD: 0.0105, stars: 1, sunK: 0, cloud: 0.55, exp: 1.25, windows: 1, bloom: 0.62, lit: 1 }),
  late: m({ top: lin('#060a1e'), mid: lin('#0f1b48'), hor: lin('#2a2f72'), fog: lin('#171f4c'), sky: [0.05, 0.08, 0.22], sun: [0, 0, 0], street: [1, 0.6, 0.27], haze: lin('#1f2a66'), snow: [0.5, 0.6, 1], fogD: 0.0105, stars: 1, sunK: 0, cloud: 0.5, exp: 1.28, windows: 0.75, bloom: 0.62, lit: 1 }),
  early: m({ top: lin('#101a47'), mid: lin('#3a3a80'), hor: lin('#c27a86'), fog: lin('#4b4684'), sky: [0.12, 0.13, 0.27], sun: [0.05, 0.022, 0.014], street: [0.9, 0.54, 0.25], haze: lin('#4d4a8c'), snow: [0.75, 0.72, 0.95], fogD: 0.0105, stars: 0.35, sunK: 0.25, cloud: 0.8, exp: 1.2, windows: 0.6, bloom: 0.58, lit: 0.9 }),
  dawn: m({ top: lin('#4f79c4'), mid: [1.05, 0.52, 0.42], hor: [1.75, 1.02, 0.46], fog: [1.3, 0.72, 0.4], sky: [0.36, 0.38, 0.52], sun: [1.75, 1.0, 0.5], street: [0.12, 0.07, 0.03], haze: lin('#b583a8'), snow: [1, 0.93, 0.88], fogD: 0.0092, stars: 0, sunK: 1.25, cloud: 1, exp: 0.95, windows: 0.18, bloom: 0.5, lit: 0.5 }),
} as const;
export type MoodName = keyof typeof MOODS;
export function mixMood(a: Mood, b: Mood, t: number): Mood {
  if (t <= 0) return a;
  if (t >= 1) return b;
  const o = {} as Record<string, unknown>;
  for (const k of Object.keys(a) as (keyof Mood)[]) {
    const x = a[k], y = b[k];
    o[k] = typeof x === 'number' ? lerp(x, y as number, t) : mix3(x as V3, y as V3, t);
  }
  return o as unknown as Mood;
}

/** Everything that can change from one frame to the next. */
export interface Look {
  eye: V3; aim: V3; fov: number; shift: [number, number];
  mood: Mood;
  power: Record<Exclude<Group, 'sky' | 'sun' | 'street'>, number>;
  letters: number[];
  tint: V3; neon: V3; neonOn: number;
  walkX: number; walkYaw: number; walkY: number; gaze: number;
  tramX: number;
  door: number; flip: number; lease: number;
  /** Which of the five things on the plinths is being talked about (-1: none). */
  thing: number;
  scroll: { krish: number; nest: number; samp: number };
  burst: number;
  tilt: number; fade: number; wind: number;
}
const WARM: Record<Exclude<Group, 'sky' | 'sun' | 'street'>, V3> = {
  roof: [0.9, 0.97, 0.62], krish: [1, 0.7, 0.36], nest: [1, 0.8, 0.54], samp: [1, 0.56, 0.62], studio: [1, 0.79, 0.55], yours: [1, 0.72, 0.42],
};
export function restLook(): Look {
  return {
    eye: [6, -20, 3], aim: [6, 0, 8], fov: 40, shift: [0, 0], mood: MOODS.night,
    power: { roof: 1, krish: 1, nest: 1, samp: 1, studio: 1, yours: 0 }, letters: Array(9).fill(1),
    tint: [0.72, 0.74, 0.8], neon: lin('#ff6a4d'), neonOn: 0, walkX: 13.6, walkYaw: 0, walkY: -2, gaze: 0, tramX: 90, door: 0, flip: 0, lease: 1, thing: -1,
    scroll: { krish: 0, nest: 0, samp: 0 }, burst: -1, tilt: 1, fade: 1, wind: 0,
  };
}

export interface Assets {
  bin: string; json: string; ground: string; krish: string; nest: string; samp: string; portrait: string; neonFont: string;
}
interface Tier { dpr: number; msaa: number; refl: number; snow: number; bloom: number; tilt: boolean }
export const TIERS: Tier[] = [
  { dpr: 1, msaa: 0, refl: 0, snow: 350, bloom: 4, tilt: false },
  { dpr: 1.25, msaa: 2, refl: 0.3, snow: 600, bloom: 5, tilt: false },
  { dpr: 1.5, msaa: 4, refl: 0.4, snow: 1000, bloom: 5, tilt: true },
  { dpr: 1.75, msaa: 4, refl: 0.5, snow: 1700, bloom: 6, tilt: true },
];
interface Mesh { vao: WebGLVertexArrayObject; n: number; box: [number, number, number, number]; mat: M4; mats?: M4[] }
interface Pic { tex: WebGLTexture; w: number; h: number }

const SUN_BACK: V3 = [-0.335, 0.93, 0.15];
const PARTS: [string, V3][] = [['body', [0, 0, 0]], ['head', [0, 0, 1.28]], ['armL', [-0.3, 0, 1.12]], ['armR', [0.3, 0, 1.12]], ['legL', [-0.12, 0, 0.65]], ['legR', [0.12, 0, 0.65]]];
const LIT = [...'krish nest samp studio yours'.split(' ')] as ('krish' | 'nest' | 'samp' | 'studio' | 'yours')[];

export class World {
  look: Look = restLook();
  ready = false;
  /** Film grain; off for the still pictures, which compress better without it. */
  grain = 0.022;
  tier: number;
  private gl: WebGL2RenderingContext;
  private info!: StreetInfo;
  private meshes: Record<string, Mesh> = {};
  private pics: Record<string, Pic> = {};
  private prog!: Record<'mesh' | 'ground' | 'sky' | 'quad' | 'halo' | 'snow' | 'burst' | 'down' | 'up' | 'final', Prog>;
  private probes!: Uint8Array;
  private pal!: Float32Array;
  private W = 0;
  private H = 0;
  private ms: { fb: WebGLFramebuffer; c: WebGLRenderbuffer; d: WebGLRenderbuffer } | null = null;
  private hdr: Target | null = null;
  private mirror: Target | null = null;
  private chain: Target[] = [];
  private empty: WebGLVertexArrayObject;
  private neonText = '';
  private neonFont: FontFace | null = null;
  private stride = 0;
  private lastWalk = 13.6;
  private samples = 0;
  private lost = false;

  static supported(): boolean {
    return 'DecompressionStream' in window && 'WebGL2RenderingContext' in window;
  }

  constructor(readonly canvas: HTMLCanvasElement, private assets: Assets, tier: number) {
    const gl = canvas.getContext('webgl2', { alpha: false, antialias: false, depth: false, powerPreference: 'high-performance' });
    if (!gl || !(gl.getExtension('EXT_color_buffer_float') || gl.getExtension('EXT_color_buffer_half_float'))) throw new Error('no float targets');
    gl.getExtension('OES_texture_float_linear');
    this.gl = gl;
    this.tier = tier;
    this.empty = gl.createVertexArray()!;
    canvas.addEventListener('webglcontextlost', (e) => {
      e.preventDefault();
      this.lost = true;
      canvas.dispatchEvent(new CustomEvent('street:lost'));
    });
  }

  /** What draws this machine's 3D; software renderers get the still pictures. */
  static renderer(): string {
    const gl = document.createElement('canvas').getContext('webgl2');
    if (!gl) return '';
    const x = gl.getExtension('WEBGL_debug_renderer_info');
    const name = String(gl.getParameter(x ? x.UNMASKED_RENDERER_WEBGL : gl.RENDERER) || 'unknown');
    gl.getExtension('WEBGL_lose_context')?.loseContext();
    return name;
  }

  async load(): Promise<void> {
    const gl = this.gl;
    const P = (v: string, f: string) => new Prog(gl, v, f);
    this.prog = {
      mesh: P(S.meshVS, S.meshFS), ground: P(S.groundVS, S.groundFS), sky: P(S.triVS, S.skyFS), quad: P(S.quadVS, S.quadFS), halo: P(S.haloVS, S.haloFS),
      snow: P(S.snowVS, S.snowFS), burst: P(S.burstVS, S.burstFS), down: P(S.triVS, S.downFS), up: P(S.triVS, S.upFS), final: P(S.triVS, S.finalFS),
    };
    const a = this.assets;
    const [{ info, raw }] = await Promise.all([
      loadStreet(a.bin, a.json),
      this.picture('ground', a.ground, true),
      this.picture('krish', a.krish),
      this.picture('nest', a.nest),
      this.picture('samp', a.samp),
      this.picture('portrait', a.portrait),
      (async () => {
        try {
          const f = new FontFace('Street Neon', `url(${a.neonFont}) format('woff2')`);
          await f.load();
          document.fonts.add(f);
          this.neonFont = f;
        } catch {
          /* the sign falls back to a system face */
        }
      })(),
    ]);
    this.info = info;
    this.pal = new Float32Array(96 * 3);
    info.palette.forEach((c, i) => this.pal.set(c, i * 3));
    this.probes = raw.slice(info.probe.at, info.probe.at + info.probe.n * 54);
    for (const [name, mi] of Object.entries(info.meshes)) {
      const { verts, index } = unpackMesh(raw, mi);
      const vao = gl.createVertexArray()!;
      gl.bindVertexArray(vao);
      gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
      gl.bufferData(gl.ARRAY_BUFFER, verts, gl.STATIC_DRAW);
      const at = (i: number, n: number, t: number, norm: boolean, o: number) => {
        gl.enableVertexAttribArray(i);
        gl.vertexAttribPointer(i, n, t, norm, STRIDE, o);
      };
      at(0, 3, gl.UNSIGNED_SHORT, true, 0);
      at(1, 2, gl.BYTE, true, 6);
      at(2, 4, gl.UNSIGNED_BYTE, false, 8);
      at(3, 4, gl.UNSIGNED_BYTE, true, 12);
      at(4, 4, gl.UNSIGNED_BYTE, true, 16);
      at(5, 1, gl.UNSIGNED_BYTE, true, 20);
      gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, gl.createBuffer());
      gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, index, gl.STATIC_DRAW);
      this.meshes[name] = { vao, n: mi.i, box: [...mi.min, mi.span], mat: place(0, 0, 0) };
      // Give the page a breath between the big uploads
      await new Promise((r) => setTimeout(r));
    }
    gl.bindVertexArray(null);
    for (const [k, p] of Object.entries(this.prog)) {
      const err = p.check();
      if (err) throw new Error(`${k}: ${err}`);
    }
    this.sign('');
    this.ready = true;
  }

  private async picture(name: string, url: string, plain = false): Promise<void> {
    const img = new Image();
    img.decoding = 'async';
    img.src = url;
    await img.decode();
    const gl = this.gl, tex = gl.createTexture()!;
    gl.bindTexture(gl.TEXTURE_2D, tex);
    gl.pixelStorei(gl.UNPACK_ALIGNMENT, 1);
    if (plain) gl.texImage2D(gl.TEXTURE_2D, 0, gl.R8, gl.RED, gl.UNSIGNED_BYTE, img);
    else gl.texImage2D(gl.TEXTURE_2D, 0, gl.SRGB8_ALPHA8, gl.RGBA, gl.UNSIGNED_BYTE, img);
    if (!plain) gl.generateMipmap(gl.TEXTURE_2D);
    const an = gl.getExtension('EXT_texture_filter_anisotropic');
    if (an && !plain) gl.texParameterf(gl.TEXTURE_2D, an.TEXTURE_MAX_ANISOTROPY_EXT, 8);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, plain ? gl.LINEAR : gl.LINEAR_MIPMAP_LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    this.pics[name] = { tex, w: img.naturalWidth, h: img.naturalHeight };
  }

  /** Bends a name into glass tubes: red channel the tube, green its glow. */
  sign(text: string): void {
    const t = text.trim() || 'Your name here';
    if (t === this.neonText) return;
    this.neonText = t;
    const w = 1536, h = 288, c = document.createElement('canvas');
    c.width = w;
    c.height = h;
    const x = c.getContext('2d')!;
    const face = this.neonFont ? "'Street Neon'" : 'ui-rounded, system-ui, sans-serif';
    const fit = (s: string, max: number, big: number) => {
      x.font = `${big}px ${face}`;
      const k = Math.min(1, max / x.measureText(s).width);
      return Math.max(24, big * k);
    };
    // One line if it reads, otherwise two
    let lines = [t], size = fit(t, w - 170, 186);
    if (size < 118 && t.includes(' ')) {
      const words = t.split(' ');
      let best = 1, gap = Infinity;
      for (let i = 1; i < words.length; i++) {
        const d = Math.abs(words.slice(0, i).join(' ').length - words.slice(i).join(' ').length);
        if (d < gap) (gap = d), (best = i);
      }
      const two = [words.slice(0, best).join(' '), words.slice(best).join(' ')];
      const s2 = Math.min(...two.map((l) => fit(l, w - 170, 118)));
      if (s2 > size) (lines = two), (size = s2);
    }
    x.fillStyle = '#000';
    x.fillRect(0, 0, w, h);
    x.globalCompositeOperation = 'lighter';
    x.font = `${size}px ${face}`;
    x.textAlign = 'center';
    x.textBaseline = 'middle';
    const y0 = h / 2 - ((lines.length - 1) * size * 1.02) / 2 + size * 0.04;
    lines.forEach((l, i) => {
      const y = y0 + i * size * 1.02;
      // The glow is a shadow thrown from text drawn off the canvas
      for (const [b, a] of [[size * 0.42, 0.75], [size * 0.16, 0.7], [size * 0.05, 0.5]] as const) {
        x.shadowColor = `rgba(0,255,0,${a})`;
        x.shadowBlur = b;
        x.shadowOffsetX = w * 2;
        x.fillStyle = '#0f0';
        x.fillText(l, w / 2 - w * 2, y);
      }
      x.shadowColor = 'transparent';
      x.shadowOffsetX = 0;
      x.fillStyle = '#f00';
      x.fillText(l, w / 2, y);
    });
    const gl = this.gl, tex = this.pics.neon?.tex ?? gl.createTexture()!;
    gl.bindTexture(gl.TEXTURE_2D, tex);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, c);
    gl.generateMipmap(gl.TEXTURE_2D);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    this.pics.neon = { tex, w, h };
  }

  resize(cssW: number, cssH: number, dprOverride?: number): void {
    const gl = this.gl, T = TIERS[this.tier];
    let dpr = dprOverride ?? Math.min(window.devicePixelRatio || 1, T.dpr);
    // Never more than about 3.2 million pixels, whatever the screen
    dpr = Math.min(dpr, Math.sqrt(3.2e6 / Math.max(1, cssW * cssH)));
    const w = Math.max(2, Math.round(cssW * dpr)), h = Math.max(2, Math.round(cssH * dpr));
    const samples = Math.min(T.msaa, gl.getParameter(gl.MAX_SAMPLES) as number);
    if (w === this.W && h === this.H && samples === this.samples && this.hdr) return;
    this.W = this.canvas.width = w;
    this.H = this.canvas.height = h;
    this.samples = samples;
    drop(gl, this.hdr);
    drop(gl, this.mirror);
    this.chain.forEach((t) => drop(gl, t));
    if (this.ms) {
      gl.deleteFramebuffer(this.ms.fb);
      gl.deleteRenderbuffer(this.ms.c);
      gl.deleteRenderbuffer(this.ms.d);
    }
    this.hdr = target(gl, w, h);
    const fb = gl.createFramebuffer()!, c = gl.createRenderbuffer()!, d = gl.createRenderbuffer()!;
    gl.bindFramebuffer(gl.FRAMEBUFFER, fb);
    gl.bindRenderbuffer(gl.RENDERBUFFER, c);
    gl.renderbufferStorageMultisample(gl.RENDERBUFFER, samples, gl.RGBA16F, w, h);
    gl.framebufferRenderbuffer(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.RENDERBUFFER, c);
    gl.bindRenderbuffer(gl.RENDERBUFFER, d);
    gl.renderbufferStorageMultisample(gl.RENDERBUFFER, samples, gl.DEPTH_COMPONENT24, w, h);
    gl.framebufferRenderbuffer(gl.FRAMEBUFFER, gl.DEPTH_ATTACHMENT, gl.RENDERBUFFER, d);
    this.ms = { fb, c, d };
    this.mirror = T.refl ? target(gl, Math.max(2, Math.round(w * T.refl)), Math.max(2, Math.round(h * T.refl)), { depth: true, mips: true }) : null;
    this.chain = [];
    for (let i = 0, bw = w >> 1, bh = h >> 1; i < T.bloom && bw > 4 && bh > 4; i++, bw >>= 1, bh >>= 1) this.chain.push(target(gl, bw, bh));
  }

  private tri(): void {
    this.gl.drawArrays(this.gl.TRIANGLES, 0, 3);
  }

  /** Light colour per group, right now. */
  private groups(): Float32Array {
    const L = this.look, M = L.mood, s = this.info.scale, o = new Float32Array(27);
    const put = (i: number, c: V3, k: number) => o.set([c[0] * k * s[i], c[1] * k * s[i], c[2] * k * s[i]], i * 3);
    put(0, M.sky, 1);
    put(1, M.sun, 1);
    put(2, M.street, 1);
    put(3, WARM.roof, L.power.roof * M.lit * (L.letters.reduce((a, b) => a + b, 0) / 9));
    LIT.forEach((g, i) => put(4 + i, g === 'yours' ? mix3(WARM.yours, L.neon, 0.3) : WARM[g], L.power[g] * M.lit));
    return o;
  }

  render(time: number, dt = 1 / 60): void {
    if (!this.ready || this.lost || !this.hdr || !this.ms) return;
    const { gl, look: L, prog: P } = this;
    const M = L.mood, T = TIERS[this.tier];
    const aspect = this.W / this.H;
    const proj = persp(L.fov, aspect, 0.25, 320, L.shift[0], L.shift[1]);
    const view = look(L.eye, L.aim);
    const vp = mul(proj, view);
    const flipM = place(0, 0, 0);
    flipM[10] = -1;
    const vpR = mul(proj, mul(view, flipM));
    const G = this.groups();
    this.pose(time, dt);

    // 1. What the wet road sees: the street upside down, small
    if (this.mirror) {
      gl.bindFramebuffer(gl.FRAMEBUFFER, this.mirror.fb);
      gl.viewport(0, 0, this.mirror.w, this.mirror.h);
      this.scene(vpR, view, G, time, true);
      gl.bindTexture(gl.TEXTURE_2D, this.mirror.tex);
      gl.generateMipmap(gl.TEXTURE_2D);
    }

    // 2. The street
    gl.bindFramebuffer(gl.FRAMEBUFFER, this.ms.fb);
    gl.viewport(0, 0, this.W, this.H);
    this.scene(vp, view, G, time, false);
    P.ground.use().m('uVP', vp).tex('uLight', 0, this.pics.ground.tex).tex('uRefl', 1, this.mirror?.tex ?? null).a3('uG', G)
      .f('uCam', ...L.eye).f('uFog', ...M.fog).f('uFogD', M.fogD).f('uSkyC', ...M.sky).f('uRes', this.W, this.H).f('uTime', time).f('uReflK', this.mirror ? 1 : 0)
      .f('uBlob', L.walkX, L.walkY, 0.5, 1).f('uTram', L.tramX, -7.6, 6.3, 1.1);
    gl.bindVertexArray(this.empty);
    gl.drawArrays(gl.TRIANGLES, 0, 18);

    // 3. Light in the air: glows, snow, paper
    gl.enable(gl.BLEND);
    gl.depthMask(false);
    gl.blendFunc(gl.ONE, gl.ONE);
    this.halos(vp, view);
    gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
    const px = (this.H / 2) / Math.tan((L.fov * Math.PI) / 360);
    P.snow.use().m('uVP', vp).f('uCam', ...L.eye).f('uFwd', -view[2], -view[6], -view[10]).f('uTime', time).f('uPx', px).f('uWind', L.wind).f('uC', M.snow[0] * 0.62, M.snow[1] * 0.62, M.snow[2] * 0.62);
    gl.bindVertexArray(this.empty);
    gl.drawArrays(gl.POINTS, 0, T.snow);
    if (L.burst >= 0 && L.burst < 5) {
      P.burst.use().m('uVP', vp).f('uT', L.burst).f('uPx', px).f('uK', ...L.neon);
      gl.drawArrays(gl.POINTS, 0, 420);
    }
    gl.disable(gl.BLEND);
    gl.depthMask(true);

    // 4. Resolve, bloom, finish
    gl.bindFramebuffer(gl.READ_FRAMEBUFFER, this.ms.fb);
    gl.bindFramebuffer(gl.DRAW_FRAMEBUFFER, this.hdr.fb);
    gl.blitFramebuffer(0, 0, this.W, this.H, 0, 0, this.W, this.H, gl.COLOR_BUFFER_BIT, gl.NEAREST);
    gl.invalidateFramebuffer(gl.READ_FRAMEBUFFER, [gl.COLOR_ATTACHMENT0, gl.DEPTH_ATTACHMENT]);
    gl.disable(gl.DEPTH_TEST);
    gl.bindVertexArray(this.empty);
    let from = this.hdr;
    P.down.use();
    this.chain.forEach((t, i) => {
      gl.bindFramebuffer(gl.FRAMEBUFFER, t.fb);
      gl.viewport(0, 0, t.w, t.h);
      P.down.tex('uT', 0, from.tex).f('uPx', 1 / from.w, 1 / from.h).f('uFirst', i ? 0 : 1);
      this.tri();
      from = t;
    });
    gl.enable(gl.BLEND);
    gl.blendFunc(gl.ONE, gl.ONE);
    P.up.use();
    for (let i = this.chain.length - 1; i > 0; i--) {
      const a = this.chain[i], b = this.chain[i - 1];
      gl.bindFramebuffer(gl.FRAMEBUFFER, b.fb);
      gl.viewport(0, 0, b.w, b.h);
      P.up.tex('uT', 0, a.tex).f('uPx', 1 / a.w, 1 / a.h).f('uK', 0.8);
      this.tri();
    }
    gl.disable(gl.BLEND);
    gl.bindFramebuffer(gl.FRAMEBUFFER, null);
    gl.viewport(0, 0, this.W, this.H);
    P.final.use().tex('uT', 0, this.hdr.tex).tex('uB', 1, this.chain[0].tex).f('uExp', M.exp).f('uBloom', M.bloom * 0.3).f('uTime', time)
      .f('uTilt', T.tilt ? L.tilt : 0).f('uRes', this.W, this.H).f('uFade', L.fade).f('uGrain', this.grain);
    this.tri();
  }

  /** The walker's step, the door, the things on the plinths. */
  private pose(time: number, dt: number): void {
    const L = this.look, A = this.info.anchors, mesh = this.meshes;
    const step = L.walkX - this.lastWalk;
    this.lastWalk = L.walkX;
    this.stride += Math.abs(step) * 3.6;
    const speed = clamp(Math.abs(step) / Math.max(dt, 1e-3) / 1.1);
    const sw = Math.sin(this.stride) * 0.62 * speed;
    const bob = Math.abs(Math.cos(this.stride)) * 0.035 * speed + Math.sin(time * 1.6) * 0.006;
    const yaw = L.walkYaw, c = Math.cos(yaw), s = Math.sin(yaw);
    for (const [n, j] of PARTS) {
      const tip = n === 'legL' ? sw : n === 'legR' ? -sw : n === 'armL' ? -sw * 0.8 : n === 'armR' ? sw * 0.14 : n === 'head' ? -0.03 + Math.sin(time * 0.9) * 0.015 : speed * -0.05;
      const turn = n === 'head' ? L.gaze : 0;
      const h = 0.14 + j[2] + (n.startsWith('leg') ? bob * 0.4 : bob);
      mesh[n].mat = place(L.walkX + j[0] * c - j[1] * s, L.walkY + j[0] * s + j[1] * c, h, yaw + turn, tip);
    }
    mesh.tram.mat = place(L.tramX, -7.6, 0);
    const G = A.globe, t = time * 0.42, r = 1.75;
    mesh.plane.mat = place(G[0] + Math.cos(t) * r, G[1] + Math.sin(t) * r, G[2] + 0.25 + Math.sin(t * 2) * 0.12, t + Math.PI / 2, 0.22, 0.85);
    mesh.door.mat = place(A.door[0], A.door[1], A.door[2], L.door * 1.25);
    mesh.flip.mat = place(A.flip[0], A.flip[1] - 0.05, A.flip[2], L.flip * Math.PI);
    mesh.lease.mat = place(A.lease[0], A.lease[1], A.lease[2] - (1 - L.lease) * 1.75, 0, 0, Math.max(0.001, L.lease));
    A.shelf.forEach((p, i) => {
      const on = L.thing === i ? 1 : 0;
      const o = mesh[`obj${i}`];
      const k = ((o as Mesh & { k?: number }).k = lerp((o as Mesh & { k?: number }).k ?? 0, on, 1 - Math.exp(-dt * 6)));
      o.mat = place(p[0], p[1] - k * 0.12, p[2] + k * (0.1 + Math.sin(time * 1.8) * 0.02), Math.sin(time * 0.6 + i) * 0.07 + k * Math.sin(time * 1.1) * 0.3, 0, 1 + k * 0.22);
    });
  }

  private scene(vp: M4, view: M4, G: Float32Array, time: number, mirror: boolean): void {
    const { gl, look: L, prog: P } = this, M = L.mood;
    gl.disable(gl.BLEND);
    gl.disable(gl.CULL_FACE);
    gl.enable(gl.DEPTH_TEST);
    gl.depthMask(true);
    gl.depthFunc(gl.LEQUAL);
    gl.clearDepth(1);
    gl.clear(gl.DEPTH_BUFFER_BIT);
    const clip = mirror ? 0.02 : -9;

    // Meshes first (they cover most of the sky), then the sky behind them
    const p = P.mesh.use();
    p.m('uVP', vp).a3('uPal', this.pal).a3('uG', G).f('uTint', ...L.tint).f('uCam', ...(mirror ? ([L.eye[0], L.eye[1], -L.eye[2]] as V3) : L.eye)).f('uFog', ...M.fog).f('uFogD', M.fogD)
      .f('uTime', time).f('uHazeK', M.windows).f('uClip', clip).f('uHaze', ...M.haze).f('uSkyC', ...M.sky).f('uSelf', 1)
      .f('uSunD', 0.6, -0.72, 0.36).f('uSunC', M.sun[0] * 0.9, M.sun[1] * 0.9, M.sun[2] * 0.9);
    const pow = new Float32Array(29);
    pow[2] = 1.5 + 6.5 * clamp(M.street[0]);
    pow[3] = 1;
    LIT.forEach((g, i) => (pow[4 + i] = L.power[g] * (0.25 + 3.4 * M.lit)));
    pow[9] = 3.1;
    for (let i = 0; i < 9; i++) pow[20 + i] = 0.02 + L.letters[i] * L.power.roof * 2.5 * (0.35 + 0.65 * M.lit);
    p.a1('uPow', pow);
    const draw = (n: string) => {
      const o = this.meshes[n];
      p.m('uM', o.mat).f('uBox', ...o.box);
      gl.bindVertexArray(o.vao);
      gl.drawElements(gl.TRIANGLES, o.n, gl.UNSIGNED_INT, 0);
    };
    p.f('uProbe', 0).f('uSkyline', 0);
    for (const n of ['street', 'sign', 'door', 'flip']) draw(n);
    if (L.lease > 0.01) draw('lease');
    // Only when the camera is near enough to see them
    if (!mirror) for (let i = 0; i < 5; i++) draw(`obj${i}`);
    p.f('uProbe', 1).a3('uCube', this.cube(L.walkX, G));
    for (const [n] of PARTS) draw(n);
    p.a3('uCube', this.cube(-19.5, G, 0.8, [0.3, 0.26, 0.2]));
    draw('plane');
    if (Math.abs(L.tramX) < 60) {
      p.a3('uCube', this.cube(clamp(L.tramX, -28, 32), G, 0.8, [0.05, 0.05, 0.05]));
      draw('tram');
    }
    p.f('uProbe', 0).f('uSkyline', 1);
    draw('skyline');
    this.pictures(vp, clip, time);

    const rot = view.slice();
    rot[12] = rot[13] = rot[14] = 0;
    const proj = persp(L.fov, this.W / this.H, 0.25, 320, L.shift[0], L.shift[1]);
    if (mirror) (rot[8] *= -1), (rot[9] *= -1), (rot[10] *= -1);
    P.sky.use().m('uInv', invert(mul(proj, rot))).f('uTop', ...M.top).f('uMid', ...M.mid).f('uHor', ...M.hor).f('uSunC', 1, 0.62, 0.36).f('uSunD', ...SUN_BACK)
      .f('uStars', mirror ? 0 : M.stars).f('uTime', time).f('uSunK', M.sunK).f('uFlip', 1).f('uCloud', M.cloud);
    gl.bindVertexArray(this.empty);
    this.tri();
  }

  private pictures(vp: M4, clip: number, time: number): void {
    const { gl, look: L, prog: P, info } = this, M = L.mood, A = info.anchors;
    const q = P.quad.use().m('uVP', vp).f('uCam', ...L.eye).f('uFog', ...M.fog).f('uFogD', M.fogD).f('uSkyC', ...M.sky).f('uClip', clip).f('uTime', time);
    gl.bindVertexArray(this.empty);
    const put = (a: number[], dy: number) => q.f('uC', a[0], a[1] + dy, a[2]).f('uS', a[3], a[4]);
    const show = (name: 'krish' | 'nest' | 'samp', a: number[]) => {
      const pic = this.pics[name];
      const span = Math.min(1, (a[4] / a[3]) * (pic.w / pic.h));
      put(a, 0).i('uMode', 0).tex('uT', 0, pic.tex).f('uSpan', span).f('uAt', L.scroll[name] * (1 - span)).f('uPower', L.power[name] * lerp(0.62, 0.95, M.lit));
      gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
    };
    show('krish', A.screenK);
    show('nest', A.screenN);
    show('samp', A.screenS);
    const lit = 0.16 + L.power.studio * 0.78 * M.lit;
    put(A.portrait, 0).i('uMode', 1).tex('uT', 0, this.pics.portrait.tex).f('uK', lit, lit * 0.96, lit * 0.9);
    gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
    gl.enable(gl.BLEND);
    gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
    gl.depthMask(false);
    put(A.neon, -0.03).i('uMode', 2).tex('uT', 0, this.pics.neon.tex).f('uK', ...L.neon).f('uPower', L.neonOn);
    gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
    gl.depthMask(true);
    gl.disable(gl.BLEND);
  }

  /** Light arriving from six sides at a place on the pavement. */
  private cube(x: number, G: Float32Array, k = 1, add: V3 = [0, 0, 0]): Float32Array {
    const { x0, step, n } = this.info.probe, f = clamp((x - x0) / step, 0, n - 1.001), i = Math.floor(f), t = f - i, o = new Float32Array(18);
    for (let d = 0; d < 6; d++)
      for (let g = 0; g < 9; g++) {
        const a = this.probes[(i * 6 + d) * 9 + g] / 255, b = this.probes[((i + 1) * 6 + d) * 9 + g] / 255;
        const v = lerp(a * a, b * b, t) * 1.5 * k;
        for (let c = 0; c < 3; c++) o[d * 3 + c] += v * G[g * 3 + c];
      }
    for (let d = 0; d < 6; d++) for (let c = 0; c < 3; c++) o[d * 3 + c] += add[c];
    return o;
  }

  private halos(vp: M4, view: M4): void {
    const { gl, look: L, prog: P, info } = this, M = L.mood, A = info.anchors;
    const h: number[] = [], c: number[] = [];
    const add = (x: number, y: number, z: number, r: number, col: V3, k: number) => {
      if (h.length < 48 * 4 && k > 0.004) h.push(x, y, z, r), c.push(col[0] * k, col[1] * k, col[2] * k);
    };
    const sk = M.street[0] * 0.55;
    for (const [x, y, z] of A.lamps) for (const s of [-0.62, 0.62]) add(x + s, y, z - 0.02, 1.7, [1, 0.62, 0.3], sk);
    add(-7.45, -0.14, 2.35, 0.8, WARM.nest, 0.3 * L.power.nest * M.lit);
    const [sx, sy, z2, z1] = A.sign, r = L.power.roof * M.lit;
    for (let i = 0; i < 4; i++) add(sx - 3.6 + i * 2.4, sy, z1 + 1, 3.6, i === 1 ? [0.7, 1, 0.12] : [0.85, 0.9, 0.8], 0.17 * r * L.letters[i]);
    for (let i = 0; i < 5; i++) add(sx - 4 + i * 2, sy, z2 + 1, 3.6, i === 1 ? [0.7, 1, 0.12] : [0.85, 0.9, 0.8], 0.17 * r * L.letters[4 + i]);
    const N = A.neon;
    for (let i = 0; i < 4; i++) add(N[0] - 2.1 + i * 1.4, N[1], N[2], 2.4, L.neon, 0.16 * L.neonOn);
    if (Math.abs(L.tramX) < 60) for (const s of [-1, 1]) add(L.tramX + s * 6.6, -7.6, 0.98, 1.5, [1, 0.85, 0.6], 0.5);
    const n = h.length / 4;
    P.halo.use().m('uVP', vp).a4('uH', new Float32Array(h)).a3('uHC', new Float32Array(c)).f('uRight', view[0], view[4], view[8]).f('uUp', view[1], view[5], view[9]).f('uCam', ...L.eye);
    gl.bindVertexArray(this.empty);
    gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, 4, n);
  }

  /** The five plinths' places on the page's canvas, 0 to 1 (for labels that point at them). */
  onScreen(p: V3): [number, number] {
    const L = this.look, vp = mul(persp(L.fov, this.W / this.H, 0.25, 320, L.shift[0], L.shift[1]), look(L.eye, L.aim));
    const w = vp[3] * p[0] + vp[7] * p[1] + vp[11] * p[2] + vp[15];
    return [((vp[0] * p[0] + vp[4] * p[1] + vp[8] * p[2] + vp[12]) / w) * 0.5 + 0.5, 0.5 - ((vp[1] * p[0] + vp[5] * p[1] + vp[9] * p[2] + vp[13]) / w) * 0.5];
  }

  dispose(): void {
    this.gl.getExtension('WEBGL_lose_context')?.loseContext();
  }
}
