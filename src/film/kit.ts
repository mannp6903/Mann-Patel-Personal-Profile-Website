/** What every world of the film shares (docs/48-film.md): loading the models, light, materials and the painted backdrop. */
import {
  BackSide, BufferAttribute, BufferGeometry, Color, DataTexture, DoubleSide, Group, LinearFilter, LinearMipmapLinearFilter, Mesh, MeshBasicMaterial,
  MeshPhysicalMaterial, MeshStandardMaterial, PerspectiveCamera, PlaneGeometry, PMREMGenerator, Scene, ShaderMaterial, SphereGeometry, SRGBColorSpace,
  Texture, Vector2, Vector3, Vector4, type IUniform, type MeshPhysicalMaterialParameters, type Object3D, type WebGLProgramParametersWithUniforms, type WebGLRenderer,
} from 'three';
import { turn } from './turn';

export const INK = '#0b0b0a', CREAM = '#f2f1ec', LIME = '#d4f84a';
export const TAU = Math.PI * 2;
export const clamp = (v: number, a = 0, b = 1) => Math.min(b, Math.max(a, v));
export const mix = (a: number, b: number, t: number) => a + (b - a) * t;
/** 0 before a, 1 after b, smooth between. */
export const ramp = (a: number, b: number, v: number) => {
  const t = clamp((v - a) / (b - a));
  return t * t * (3 - 2 * t);
};
export const outCubic = (t: number) => 1 - (1 - clamp(t)) ** 3;
export const inCubic = (t: number) => clamp(t) ** 3;
/** Overshoots a little, then settles. */
export const spring = (t: number) => (t <= 0 ? 0 : t >= 1 ? 1 : 1 - Math.cos(t * Math.PI * 2.6) * Math.exp(-t * 5.2));
/** The same numbers every time. */
export function dice(seed: number): () => number {
  let s = seed >>> 0;
  return () => {
    s = (s + 0x6d2b79f5) >>> 0;
    let t = Math.imul(s ^ (s >>> 15), 1 | s);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/* ── Models (tools/film/kit.py packs them) ── */
interface Part { m: string; v: number; i: number; o: number[]; lo: number[]; s: number[]; u: number[] }
export interface Model {
  parts: Record<string, BufferGeometry>;
  /** For letters: where each begins and ends, and how far on the next one stands. */
  glyphs?: Record<string, [number, number, number]>;
}
export async function model(url: string): Promise<Model> {
  const r = await fetch(url);
  if (!r.ok || !r.body) throw new Error(`${r.status} ${url}`);
  const raw = await new Response(r.body.pipeThrough(new DecompressionStream('gzip'))).arrayBuffer();
  await turn.come();
  const n = new DataView(raw).getUint32(0, true), head = JSON.parse(new TextDecoder().decode(new Uint8Array(raw, 4, n))) as { parts: Part[] } & Omit<Model, 'parts'>;
  const at = 4 + n, parts: Model['parts'] = {};
  for (const p of head.parts) {
    const g = new BufferGeometry(), q = new Uint16Array(raw, at + p.o[0], p.v * 3), nn = new Int8Array(raw, at + p.o[1], p.v * 4), u = new Uint16Array(raw, at + p.o[2], p.v * 2);
    const pos = new Float32Array(p.v * 3), nor = new Int8Array(p.v * 4), uv = new Float32Array(p.v * 2), ao = new Uint8Array(p.v);
    for (let i = 0; i < p.v; i++) {
      for (let k = 0; k < 3; k++) (pos[i * 3 + k] = p.lo[k] + (q[i * 3 + k] / 65535) * p.s[k]), (nor[i * 4 + k] = nn[i * 4 + k]);
      uv[i * 2] = p.u[0] + (u[i * 2] / 65535) * p.u[2];
      uv[i * 2 + 1] = p.u[1] + (u[i * 2 + 1] / 65535) * p.u[3];
      ao[i] = Math.max(0, nn[i * 4 + 3]) * 2;
    }
    g.setAttribute('position', new BufferAttribute(pos, 3));
    g.setAttribute('normal', new BufferAttribute(nor, 4, true));
    g.setAttribute('uv', new BufferAttribute(uv, 2));
    g.setAttribute('shade', new BufferAttribute(ao, 1, true));
    g.setIndex(new BufferAttribute(p.v < 65536 ? new Uint16Array(raw, at + p.o[3], p.i) : new Uint32Array(raw, at + p.o[3], p.i), 1));
    g.computeBoundingSphere();
    g.computeBoundingBox();
    parts[p.m] = g;
  }
  return { ...head, parts };
}
export async function picture(url: string, srgb = true): Promise<Texture> {
  const r = await fetch(url);
  if (!r.ok) throw new Error(`${r.status} ${url}`);
  // From the file itself, not from an <img>: that one is unpacked while the page waits
  const bmp = await createImageBitmap(await r.blob(), { imageOrientation: 'flipY', premultiplyAlpha: 'none' });
  await turn.come();
  const t = new Texture(bmp);
  t.flipY = false;
  if (srgb) t.colorSpace = SRGBColorSpace;
  t.minFilter = LinearMipmapLinearFilter;
  t.magFilter = LinearFilter;
  t.anisotropy = 8;
  t.needsUpdate = true;
  return t;
}
/** Soft random numbers for the shaders: one small repeating picture. */
export function grain(): DataTexture {
  const n = 128, r = dice(7), d = new Uint8Array(n * n * 4);
  for (let i = 0; i < d.length; i++) d[i] = r() * 256;
  const t = new DataTexture(d, n, n);
  t.wrapS = t.wrapT = 1000;
  t.magFilter = LinearFilter;
  t.minFilter = LinearMipmapLinearFilter;
  t.generateMipmaps = true;
  t.needsUpdate = true;
  return t;
}

/* ── Materials ── */
/** Shade that was worked out beforehand (the soft dark of a crease), kept in each point. */
export function shaded<T extends MeshStandardMaterial>(m: T, more?: (s: WebGLProgramParametersWithUniforms) => void, key = ''): T {
  m.onBeforeCompile = (s) => {
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute float shade; varying float vShade;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvShade = shade;');
    s.fragmentShader = s.fragmentShader
      .replace('#include <common>', '#include <common>\nvarying float vShade;')
      .replace('#include <aomap_fragment>', 'float sh = mix(vShade, vShade * vShade, 0.35); reflectedLight.indirectDiffuse *= sh; reflectedLight.indirectSpecular *= mix(sh, 1.0, 0.15); reflectedLight.directDiffuse *= mix(sh, 1.0, 0.45);');
    more?.(s);
  };
  m.customProgramCacheKey = () => `shaded${key}`;
  return m;
}
export const gloss = (p: MeshPhysicalMaterialParameters) => new MeshPhysicalMaterial({ roughness: 0.3, metalness: 0, clearcoat: 1, clearcoatRoughness: 0.04, ...p });

/* ── Light: a studio of glowing panels, photographed once into the reflections ── */
/** What photographs the studios: one for all of them, as getting it ready takes longer than using it. */
let camera: { of: WebGLRenderer; by: PMREMGenerator } | null = null;
export function packUp(): void {
  camera?.by.dispose();
  camera = null;
}
export interface Panel { at: [number, number, number]; size: [number, number]; c: string; power: number; roll?: number }
export function studio(r: WebGLRenderer, o: { top: string; mid: string; low: string; power?: number; panels: Panel[] }): Texture {
  if (camera?.of !== r) packUp(), (camera = { of: r, by: new PMREMGenerator(r) });
  const s = new Scene(), geo = new SphereGeometry(40, 48, 32), p = o.power ?? 1;
  s.add(new Mesh(geo, new ShaderMaterial({
    side: BackSide,
    uniforms: { a: { value: new Color(o.top) }, b: { value: new Color(o.mid) }, c: { value: new Color(o.low) }, k: { value: p } },
    vertexShader: 'varying vec3 d; void main(){ d = normalize(position); gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
    fragmentShader: 'uniform vec3 a, b, c; uniform float k; varying vec3 d; void main(){ float y = normalize(d).y; vec3 q = y > 0.0 ? mix(b, a, smoothstep(0.0, 0.75, y)) : mix(b, c, smoothstep(0.0, 0.5, -y)); gl_FragColor = vec4(q * k, 1.0); }',
  })));
  for (const q of o.panels) {
    const m = new Mesh(new PlaneGeometry(...q.size), new MeshBasicMaterial({ color: new Color(q.c).multiplyScalar(q.power), side: DoubleSide }));
    m.position.set(...q.at);
    m.lookAt(0, 0, 0);
    m.rotateZ(q.roll ?? 0);
    s.add(m);
  }
  const t = camera!.by.fromScene(s, 0.012, 0.1, 100).texture;
  s.traverse((x) => x instanceof Mesh && (x.geometry.dispose(), (x.material as ShaderMaterial).dispose()));
  return t;
}

/** A dark studio, for lacquer: a long strip light above, a tall one each side, and two slanted ones that run across the face. */
export const darkroom = (r: WebGLRenderer, k = 1): Texture => studio(r, {
  top: '#2b2c28', mid: '#0d0d0c', low: '#050505',
  panels: [
    { at: [-8, 11, 10], size: [15, 4], c: '#ffffff', power: 7 * k }, { at: [14, 4, 6], size: [2, 15], c: '#fff6e6', power: 9 * k }, { at: [-15, 3, 2], size: [2, 14], c: '#ffffff', power: 6 * k },
    { at: [2, 12, -9], size: [22, 3], c: '#ffffff', power: 6 * k }, { at: [4, -8, 13], size: [18, 3], c: LIME, power: 0.7 },
    { at: [-3.4, 3.6, 17], size: [26, 1.7], c: '#ffffff', power: 13 * k, roll: -0.5 }, { at: [2.6, 1.2, 17], size: [26, 0.5], c: '#ffffff', power: 10 * k, roll: -0.5 },
  ],
});

/* ── The painted backdrop: a full-window picture made by a few lines of arithmetic, in exact screen colours ── */
export const FULL = 'uniform vec4 part; varying vec2 vUv; void main(){ vUv = part.xy + (position.xy * 0.5 + 0.5) * part.zw; gl_Position = vec4(position.xy, 1.0, 1.0); }';
/** The part of the window that is drawn, from its lower left corner. All of it, but for a still picture with some to spare
 *  on every side (tools/film/stills.mjs). */
export const part = new Vector4(0, 0, 1, 1);
export const hex = (c: string) => new Color().setStyle(c, '').convertLinearToSRGB();
/** A colour as the screen shows it, for shaders that write the screen directly. */
export function flat(c: string): Vector3 {
  const n = parseInt(c.slice(1), 16);
  return new Vector3(((n >> 16) & 255) / 255, ((n >> 8) & 255) / 255, (n & 255) / 255);
}
export function backdrop(body: string, uniforms: Record<string, IUniform>): Mesh<PlaneGeometry, ShaderMaterial> {
  const m = new Mesh(new PlaneGeometry(2, 2), new ShaderMaterial({
    uniforms: { t: { value: 0 }, asp: { value: 1 }, part: { value: part }, ...uniforms }, vertexShader: FULL, depthTest: false, depthWrite: false, toneMapped: false,
    fragmentShader: `uniform float t, asp; ${Object.entries(uniforms).map(([k, v]) => `uniform ${v.value instanceof Vector3 ? 'vec3' : v.value instanceof Vector2 ? 'vec2' : v.value instanceof Texture ? 'sampler2D' : 'float'} ${k};`).join(' ')} varying vec2 vUv;
      float hash(vec2 p){ return fract(sin(dot(p, vec2(12.9898, 78.233))) * 43758.5453); }
      void main(){ vec2 p = vUv; vec3 c; ${body} c += (hash(gl_FragCoord.xy) - 0.5) / 255.0 * 1.6; gl_FragColor = vec4(c, 1.0); }`,
  }));
  m.frustumCulled = false;
  m.renderOrder = -1000;
  return m;
}

/* ── A world ── */
export interface Seat { x: number; y: number; w: number; h: number }
/** How much of the room under the words the subject may fill from top to bottom, and how much of what is left is above it
 *  (Still.astro and tools/film/stills.mjs do the same sum). */
export const FILL = 0.96, REST = 0.4;
export interface Now {
  /** Progress through its own stretch of the page, 0 to 1. */ p: number;
  /** Arriving, 0 to 1, and leaving, 0 to 1. */ come: number; go: number;
  t: number; dt: number;
  /** Where the pointer is, −1 to 1, eased; and how much it is being used. */ x: number; y: number; on: number;
  w: number; h: number; tall: boolean;
  /** Real pixels to a page pixel. */ dpr: number;
  /** The box the page's layout keeps free for the subject ([data-seat]): its middle and size, as parts of the window. */
  seat: Seat | null;
  /** How far the words beside it have been scrolled up, in windows. */ lift?: number;
}
export abstract class World {
  readonly scene = new Scene();
  readonly cam = new PerspectiveCamera(34, 1, 0.05, 220);
  /** Turned off on slower machines. */
  fine = true;
  /** Something in it is at work that has to be seen moving evenly, or nothing in it moves at all. Most worlds just drift. */
  moving = false;
  quiet = false;
  /** Begin nothing new: something heavy is being prepared (play.ts). */
  hold = false;
  abstract load(r: WebGLRenderer): Promise<void>;
  abstract update(n: Now): void;
  /** Tapped or clicked, −1 to 1 across the window. True if something answered. */
  tap(_x: number, _y: number): boolean {
    return false;
  }
  /** On a tall window, the room it has been given and where in it the subject stands, as parts of the window
   *  (tools/film/stills.mjs and tests/e2e/film.spec.ts read it). */
  held: Seat | null = null;
  /** On a tall window the words are above the subject. `fov` is a view, and `box` where it would show the subject: its
   *  middle from the top, its width and height, all in window heights. This is the view and the middle for `frame` that put
   *  the subject in the room under the words instead: as wide as they are, unless that is too tall for it. */
  protected beneath(n: Now, fov: number, box: { y: number; w: number; h: number }): [fov: number, y: number] {
    if (!n.tall || !n.seat) return [this.open(n, fov), 0.5];
    const { seat: s } = n, asp = n.w / n.h, size = clamp(Math.min((s.w * asp) / box.w, (s.h * FILL) / box.h), 0.3, 1.4), h = box.h * size, top = s.y - s.h / 2 + (s.h - h) * REST;
    this.held = { x: 0.5, y: top + h / 2, w: (box.w * size) / asp, h };
    // Leaving, it goes to the middle of the window again
    const k = 1 - clamp(n.go / 0.5) ** 2, z = mix(1, size, k);
    return [(Math.atan(Math.tan((fov * Math.PI) / 360) / z) * 360) / Math.PI, mix(0.5, top + h / 2 - (box.y - 0.5) * size, k)];
  }
  /** Beside the words, how far to the right things stand, 0 to 1. A squarer window than 8:5 keeps that one's composition. */
  protected wide(n: Now): number {
    return clamp((Math.max(n.w / n.h, 1.6) - 0.6) / 1.1);
  }
  /** The view for that: it opens as the window gets squarer, so a scene never takes more of its width from the words. */
  protected open(n: Now, fov: number): number {
    return n.tall ? fov : (Math.atan(Math.tan((fov * Math.PI) / 360) * Math.max(1, (1.6 * n.h) / n.w)) * 360) / Math.PI;
  }
  /** Puts what stands at the middle of the scene elsewhere on the window: `x` and `y` are where, as parts of it. */
  protected frame(n: Now, fov: number, x = 0.5, y = 0.5): void {
    const c = this.cam;
    c.fov = fov;
    c.aspect = n.w / n.h;
    c.setViewOffset(n.w, n.h, (0.5 - x + part.x) * n.w, (0.5 - y + (n.lift ?? 0) + 1 - part.y - part.w) * n.h, part.z * n.w, part.w * n.h);
  }
}
export function each(o: Object3D, f: (m: Mesh) => void): void {
  o.traverse((x) => x instanceof Mesh && f(x));
}
/** A model's parts, each in its material, as one group. */
export function dress(m: Model, mats: Record<string, MeshStandardMaterial | ShaderMaterial>): Group {
  const g = new Group();
  for (const [k, geo] of Object.entries(m.parts)) {
    if (!mats[k]) throw new Error(`No material for ${k}`);
    const q = new Mesh(geo, mats[k]);
    q.name = k;
    g.add(q);
  }
  return g;
}
