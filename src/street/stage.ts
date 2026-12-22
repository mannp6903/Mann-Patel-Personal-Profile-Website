/** Puts the street on a page: decides between live 3D and the still pictures, loads after the page has painted, keeps the
 *  frame rate up, and stops drawing whenever nobody is looking (docs/45-the-street.md). */
import type { Assets, World } from './world';
import type { Look } from './look';
import { clamp } from './gl';
import bin from '../assets/street/street.bin?url';
import json from '../assets/street/street.json?url';
import ground from '../assets/street/ground.webp?url';
import krish from '../assets/street/krish.webp?url';
import nest from '../assets/street/nest.webp?url';
import samp from '../assets/street/samp.webp?url';
import portrait from '../assets/street/portrait.webp?url';

const assets: Assets = { bin, json, ground, krish, nest, samp, portrait, neonFont: '/fonts/tilt-neon.sub.woff2' };

type Conn = Navigator & { connection?: { saveData?: boolean; effectiveType?: string }; deviceMemory?: number };

const asked = () => new URLSearchParams(location.search).get('street');
/** Live 3D, or the still pictures? These answers cost nothing; `?street=live` and `?street=still` choose by hand. */
export function wantsLive(): boolean {
  const q = asked();
  if (q === 'still' || !('DecompressionStream' in window && 'WebGL2RenderingContext' in window)) return false;
  if (q === 'live') return true;
  if (matchMedia('(prefers-reduced-motion: reduce)').matches) return false;
  const n = navigator as Conn;
  if (n.connection?.saveData || /(^|-)2g|3g/.test(n.connection?.effectiveType ?? '')) return false;
  return (n.deviceMemory ?? 8) >= 3 && (n.hardwareConcurrency || 4) >= 4;
}
/** What draws this machine's 3D ('' for nothing). Asked once the page has settled: it takes a moment on a slow phone. */
function renderer(): string {
  const gl = document.createElement('canvas').getContext('webgl2');
  if (!gl) return '';
  const x = gl.getExtension('WEBGL_debug_renderer_info');
  const name = String(gl.getParameter(x ? x.UNMASKED_RENDERER_WEBGL : gl.RENDERER) || 'unknown');
  gl.getExtension('WEBGL_lose_context')?.loseContext();
  return name;
}
const SOFTWARE = /swiftshader|llvmpipe|software|basic render|paravirtual/i;
function startTier(gpu: string): number {
  if (Math.min(screen.width, screen.height) < 700) return 2;
  return /intel.*(hd|uhd)/i.test(gpu) ? 1 : 3;
}

export interface Actor {
  /** Changes the look before each frame. `t` is seconds of running time, `dt` the last step. */
  update(look: Look, t: number, dt: number, world: World): void;
}

export class Stage {
  world: World | null = null;
  time = 8;
  paused = false;
  private raf = 0;
  private last = 0;
  private seen = true;
  private slow = 0;
  private count = 0;
  private sum = 0;
  private pointer: [number, number] = [0, 0];
  private at: [number, number] = [0, 0];
  private canvas: HTMLCanvasElement | null = null;

  constructor(readonly host: HTMLElement, private actor: Actor) {}

  /** Loads the street once the page has settled; `live` on <html> says it is running. */
  async start(): Promise<boolean> {
    if (!wantsLive()) return false;
    await new Promise<void>((r) => (document.readyState === 'complete' ? r() : addEventListener('load', () => r(), { once: true })));
    await new Promise<void>((r) => ('requestIdleCallback' in window ? requestIdleCallback(() => r(), { timeout: 900 }) : setTimeout(r, 250)));
    const gpu = renderer();
    if (!gpu || (SOFTWARE.test(gpu) && asked() !== 'live')) return false;
    const canvas = document.createElement('canvas');
    canvas.className = 'street__canvas';
    canvas.setAttribute('aria-hidden', 'true');
    try {
      const { World } = await import('./world');
      const w = new World(canvas, assets, startTier(gpu));
      await w.load();
      this.world = w;
    } catch (e) {
      if (asked() === 'live') console.warn('street:', e);
      return false;
    }
    canvas.addEventListener('street:lost', () => this.end());
    this.canvas = canvas;
    this.host.append(canvas);
    this.size();
    new ResizeObserver(() => this.size()).observe(this.host);
    new IntersectionObserver(([e]) => ((this.seen = e.isIntersecting), this.wake())).observe(this.host);
    document.addEventListener('visibilitychange', () => this.wake());
    if (matchMedia('(hover: hover) and (pointer: fine)').matches)
      addEventListener('pointermove', (e) => (this.pointer = [(e.clientX / innerWidth) * 2 - 1, (e.clientY / innerHeight) * 2 - 1]), { passive: true });
    matchMedia('(prefers-reduced-motion: reduce)').addEventListener('change', (e) => e.matches && this.end());
    this.draw(1 / 60);
    requestAnimationFrame(() => {
      document.documentElement.classList.add('street-live');
      this.host.dispatchEvent(new CustomEvent('street:live', { bubbles: true }));
    });
    this.wake();
    return true;
  }

  private end(): void {
    cancelAnimationFrame(this.raf);
    this.raf = 0;
    document.documentElement.classList.remove('street-live');
    this.canvas?.remove();
    this.world = null;
  }

  size(): void {
    const { clientWidth: w, clientHeight: h } = this.host;
    if (!this.world || !w || !h) return;
    this.world.resize(w, h);
    if (!this.raf) this.draw(0);
  }

  pause(on: boolean): void {
    this.paused = on;
    this.wake();
  }

  /** Ask for one more frame while paused (the page scrolled, or a name was typed). */
  nudge(): void {
    if (this.world && !this.raf) this.raf = requestAnimationFrame((n) => ((this.raf = 0), (this.last = n), this.draw(0.05)));
  }

  private wake(): void {
    const go = !!this.world && this.seen && !document.hidden && !this.paused;
    if (go && !this.raf) {
      this.last = performance.now();
      this.raf = requestAnimationFrame(this.loop);
    } else if (!go && this.raf) {
      cancelAnimationFrame(this.raf);
      this.raf = 0;
    }
  }

  private loop = (now: number): void => {
    const ms = now - this.last;
    this.last = now;
    this.raf = requestAnimationFrame(this.loop);
    this.draw(Math.min(ms, 60) / 1000);
    this.judge(ms);
  };

  /** Drops a step when frames run long: sharpness first, then reflections. */
  private judge(ms: number): void {
    if (ms > 250) return;
    this.sum += ms;
    if (++this.count < 45) return;
    const avg = this.sum / this.count;
    this.count = this.sum = 0;
    this.slow = avg > 23 ? this.slow + 1 : 0;
    const w = this.world;
    if (this.slow >= 2 && w && w.tier > 0) {
      this.slow = 0;
      w.tier -= 1;
      this.size();
    } else if (this.slow >= 6 && w && w.tier === 0 && avg > 60) this.end();
  }

  draw(dt: number): void {
    const w = this.world;
    if (!w) return;
    if (!this.paused) this.time += dt;
    const k = 1 - Math.exp(-dt * 3.2);
    this.at[0] += (this.pointer[0] - this.at[0]) * k;
    this.at[1] += (this.pointer[1] - this.at[1]) * k;
    this.actor.update(w.look, this.time, dt, w);
    // Leaning to look: the eye moves a little with the pointer, the aim much less
    const L = w.look, d = Math.hypot(L.eye[0] - L.aim[0], L.eye[1] - L.aim[1], L.eye[2] - L.aim[2]);
    const a = clamp(d * 0.045, 0.05, 0.9);
    L.eye = [L.eye[0] + this.at[0] * a + Math.sin(this.time * 0.31) * a * 0.12, L.eye[1], L.eye[2] - this.at[1] * a * 0.55 + Math.sin(this.time * 0.23) * a * 0.08];
    L.gaze = this.at[0] * 0.7;
    w.render(this.time, dt);
  }
}
