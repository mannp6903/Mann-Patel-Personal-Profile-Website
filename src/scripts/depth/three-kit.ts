/**
 * Round 20 "Depth" (docs/41-depth.md): what every 3D scene shares.
 *
 * - createStage: one canvas in a scene's slot, sized to it, that draws only while something moves (a scene's frame
 *   callbacks say so) and only while it is on screen. Nothing runs on its own clock once the scene is still (gate M2,
 *   WCAG 2.2.2). If the GPU drops the context, the canvas goes and the HTML under it is the page.
 * - chromeMatcap: chrome as a painted sphere (a "matcap"): the light a polished surface shows for each direction it
 *   faces, in the brand's cream and lime. One texture lookup per pixel, so it is cheap to compile and to draw on any
 *   phone (a lit, reflective metal took over a second to set up on a software renderer).
 * - glyphShapes: a wordmark outline (glyphs.ts) as Three.js shapes, to extrude.
 * - liquidChrome: that chrome, rippling like liquid while it moves, then settling.
 */
import {
  CanvasTexture,
  Color,
  type Material,
  type Mesh,
  MeshMatcapMaterial,
  type Object3D,
  PerspectiveCamera,
  Scene,
  type Shape,
  SRGBColorSpace,
  type Texture,
  WebGLRenderer,
} from 'three';
import { SVGLoader } from 'three/addons/loaders/SVGLoader.js';

/** A frame callback: dt in seconds; returns true while it still has movement to finish. */
export type Frame = (dt: number) => boolean;

export interface Stage {
  slot: HTMLElement;
  canvas: HTMLCanvasElement;
  renderer: WebGLRenderer;
  scene: Scene;
  camera: PerspectiveCamera;
  /** Draw at least one more frame (and keep going while frame callbacks report movement). */
  invalidate: () => void;
  onFrame: (fn: Frame) => void;
  onResize: (fn: (w: number, h: number) => void) => void;
  /** The visible height and width of the plane at the origin, in scene units. */
  view: () => { w: number; h: number };
  size: () => { w: number; h: number };
  dispose: () => void;
}

export function createStage(slot: HTMLElement, opts: { dpr: number; fov?: number; z?: number }): Stage {
  const canvas = document.createElement('canvas');
  canvas.setAttribute('aria-hidden', 'true');
  canvas.className = 'depth-canvas';
  const renderer = new WebGLRenderer({ canvas, antialias: true, alpha: true, powerPreference: 'high-performance' });
  renderer.setPixelRatio(Math.min(devicePixelRatio || 1, opts.dpr));
  renderer.setClearColor(0x000000, 0);
  slot.append(canvas);

  const scene = new Scene();
  const camera = new PerspectiveCamera(opts.fov ?? 30, 1, 0.1, 200);
  camera.position.set(0, 0, opts.z ?? 10);

  const frames: Frame[] = [];
  const resizers: ((w: number, h: number) => void)[] = [];
  let w = 1;
  let h = 1;
  let raf = 0;
  let last = 0;
  let visible = false;
  let gone = false;

  const tick = (now: number) => {
    raf = 0;
    if (gone) return;
    const dt = last ? Math.min((now - last) / 1000, 1 / 20) : 1 / 60;
    last = now;
    let more = false;
    for (const f of frames) more = f(dt) || more;
    renderer.render(scene, camera);
    if (more && visible) raf = requestAnimationFrame(tick);
    else last = 0;
  };
  const invalidate = () => {
    if (!raf && visible && !gone) raf = requestAnimationFrame(tick);
  };

  const ro = new ResizeObserver(() => {
    const r = slot.getBoundingClientRect();
    w = Math.max(1, Math.round(r.width));
    h = Math.max(1, Math.round(r.height));
    renderer.setSize(w, h, false);
    camera.aspect = w / h;
    camera.updateProjectionMatrix();
    for (const fn of resizers) fn(w, h);
    invalidate();
  });
  ro.observe(slot);
  const io = new IntersectionObserver(([e]) => {
    visible = e.isIntersecting;
    if (visible) invalidate();
  });
  io.observe(slot);
  const back = (e: PageTransitionEvent) => e.persisted && invalidate();
  addEventListener('pageshow', back);

  const dispose = () => {
    if (gone) return;
    gone = true;
    cancelAnimationFrame(raf);
    ro.disconnect();
    io.disconnect();
    removeEventListener('pageshow', back);
    scene.traverse((o: Object3D) => {
      const m = o as Mesh;
      m.geometry?.dispose();
      const mats = (Array.isArray(m.material) ? m.material : m.material ? [m.material] : []) as Material[];
      mats.forEach((x) => {
        (x as MeshMatcapMaterial).matcap?.dispose();
        (x as MeshMatcapMaterial).map?.dispose();
        x.dispose();
      });
    });
    renderer.dispose();
    // Everything the scene put in its slot goes with it, and the slot says so (a scene with room of its own gives it back).
    slot.replaceChildren();
    slot.removeAttribute('data-depth-on');
    slot.setAttribute('data-depth-failed', '');
  };
  // The GPU can take the context back (a driver reset, too many tabs): then the page is the HTML under the slot.
  canvas.addEventListener('webglcontextlost', dispose, { once: true });

  return {
    slot,
    canvas,
    renderer,
    scene,
    camera,
    invalidate,
    onFrame: (fn) => frames.push(fn),
    // A late listener still gets the size the slot already has.
    onResize: (fn) => {
      resizers.push(fn);
      if (w > 1 || h > 1) fn(w, h);
    },
    view: () => {
      const vh = 2 * camera.position.z * Math.tan((camera.fov * Math.PI) / 360);
      return { w: vh * camera.aspect, h: vh };
    },
    size: () => ({ w, h }),
    dispose,
  };
}

export interface Finish {
  /** The face turned to the viewer. */
  base: string;
  /** The overhead light. */
  light: string;
  /** The dark horizon line that makes it read as metal. */
  shade: string;
  /** The edges. */
  rim: string;
}

/** Paints a chrome sphere for MeshMatcapMaterial (256px). */
export function chromeMatcap(f: Finish): CanvasTexture {
  const n = 256;
  const c = document.createElement('canvas');
  c.width = c.height = n;
  const g = c.getContext('2d')!;
  const r = n / 2;
  g.save();
  g.beginPath();
  g.arc(r, r, r, 0, Math.PI * 2);
  g.clip();
  // Sky to ground: light overhead, the base across the middle, the dark horizon just below it, the rim colour beneath.
  const sky = g.createLinearGradient(0, 0, 0, n);
  sky.addColorStop(0, f.light);
  sky.addColorStop(0.34, f.base);
  sky.addColorStop(0.56, f.base);
  sky.addColorStop(0.63, f.shade);
  sky.addColorStop(0.72, f.base);
  sky.addColorStop(1, f.rim);
  g.fillStyle = sky;
  g.fillRect(0, 0, n, n);
  // The edges catch the room's light.
  const rim = g.createRadialGradient(r, r, r * 0.62, r, r, r);
  rim.addColorStop(0, 'rgba(0,0,0,0)');
  rim.addColorStop(1, f.rim);
  g.globalAlpha = 0.85;
  g.fillStyle = rim;
  g.fillRect(0, 0, n, n);
  // A soft window highlight, top left.
  g.globalAlpha = 0.9;
  const hot = g.createRadialGradient(r * 0.62, r * 0.48, 0, r * 0.62, r * 0.48, r * 0.42);
  hot.addColorStop(0, f.light);
  hot.addColorStop(1, 'rgba(255,255,255,0)');
  g.fillStyle = hot;
  g.fillRect(0, 0, n, n);
  g.restore();
  const tex = new CanvasTexture(c);
  tex.colorSpace = SRGBColorSpace;
  return tex;
}

/** An outline from glyphs.ts as shapes (in the wordmark's units, y down), holes included. */
export function glyphShapes(d: string): Shape[] {
  const data = new SVGLoader().parse(`<svg xmlns="http://www.w3.org/2000/svg"><path d="${d}"/></svg>`);
  return data.paths.flatMap((p) => SVGLoader.createShapes(p));
}

export interface Liquid {
  material: MeshMatcapMaterial;
  /** How much the surface ripples (0 still, about 0.4 at most). */
  uniforms: { uTime: { value: number }; uAmp: { value: number }; uFreq: { value: number } };
}

/**
 * Chrome (a matcap) whose surface normals are bent by a slowly flowing field, so its light runs across it like liquid
 * while uAmp is up. The field moves only when uTime is advanced (by the scene, while it moves). `freq` is per unit of
 * the geometry's own coordinates.
 */
export function liquidChrome(matcap: Texture, opts: { freq?: number } = {}): Liquid {
  const uniforms = { uTime: { value: 0 }, uAmp: { value: 0.05 }, uFreq: { value: opts.freq ?? 2.2 } };
  const material = new MeshMatcapMaterial({ matcap });
  material.onBeforeCompile = (shader) => {
    Object.assign(shader.uniforms, uniforms);
    shader.vertexShader = shader.vertexShader
      .replace('#include <common>', '#include <common>\nvarying vec3 vObj;')
      .replace('#include <begin_vertex>', '#include <begin_vertex>\nvObj = position;');
    shader.fragmentShader = shader.fragmentShader
      .replace('#include <common>', '#include <common>\nvarying vec3 vObj;\nuniform float uTime;\nuniform float uAmp;\nuniform float uFreq;')
      .replace(
        '#include <normal_fragment_maps>',
        `#include <normal_fragment_maps>
        {
          vec3 q = vObj * uFreq;
          vec3 w = q + 0.65 * sin(q.yzx * 1.7 + vec3(uTime, uTime * 0.8, uTime * 1.3));
          vec3 g = sin(w * 2.3 + sin(w.zxy * 1.4 + uTime * 0.6));
          normal = normalize(normal + uAmp * g);
        }`,
      );
  };
  material.customProgramCacheKey = () => 'liquid-chrome';
  return { material, uniforms };
}

/** Lets the browser paint and handle input between steps of building a scene (no long frames, gate M7 in spirit). */
export const breathe = () => new Promise<void>((r) => setTimeout(r, 0));

/** A colour between two CSS colours (0 → a, 1 → b), as a CSS colour string. */
export const mix = (a: string, b: string, t: number) => new Color(a).lerp(new Color(b), t).getStyle();

/** Approaches `target` from `value` at `rate` per second, frame-rate independent. */
export const damp = (value: number, target: number, rate: number, dt: number) => value + (target - value) * (1 - Math.exp(-rate * dt));
