/** Puts the pieces on a page (docs/46-pieces.md): live 3D or the still pictures, loading after the page has, keeping the
 *  frame rate up, and drawing nothing while nobody is looking. */
import type { Look, Pics, World } from './world';
import { clamp } from './gl';
import { tallness } from './scenes';
import krishWide from '../assets/pieces/pics/krish-wide.webp?url';
import nestWide from '../assets/pieces/pics/nest-wide.webp?url';
import sampWide from '../assets/pieces/pics/samp-wide.webp?url';
import krishTall from '../assets/pieces/pics/krish-tall.webp?url';
import nestTall from '../assets/pieces/pics/nest-tall.webp?url';
import sampTall from '../assets/pieces/pics/samp-tall.webp?url';
import face from '../assets/pieces/pics/face.webp?url';

const pics: Pics = { wide: [krishWide, nestWide, sampWide], tall: [krishTall, nestTall, sampTall], face };
type Conn = Navigator & { connection?: { saveData?: boolean; effectiveType?: string }; deviceMemory?: number };

const asked = () => new URLSearchParams(location.search).get('pieces');
/** `?pieces=live` and `?pieces=still` choose by hand. */
const possible = () => 'WebGL2RenderingContext' in window && asked() !== 'still';
/** Would this visitor want it moving without being asked? These answers cost nothing. */
export function wantsLive(): boolean {
  if (!possible()) return false;
  if (asked() === 'live') return true;
  if (matchMedia('(prefers-reduced-motion: reduce)').matches) return false;
  const n = navigator as Conn;
  return !(n.connection?.saveData || /(^|-)2g|3g/.test(n.connection?.effectiveType ?? '') || (n.deviceMemory ?? 8) < 2);
}
/** What draws this machine's 3D ('' for nothing). Asked once the page has settled, and only once: it takes a moment on a
 *  slow phone (gate M7). */
let drawnBy: string | null = null;
const renderer = (): string => (drawnBy ??= ask());
function ask(): string {
  const gl = document.createElement('canvas').getContext('webgl2');
  if (!gl) return '';
  const x = gl.getExtension('WEBGL_debug_renderer_info');
  const name = String(gl.getParameter(x ? x.UNMASKED_RENDERER_WEBGL : gl.RENDERER) || 'unknown');
  gl.getExtension('WEBGL_lose_context')?.loseContext();
  return name;
}
const SOFTWARE = /swiftshader|llvmpipe|software|basic render|paravirtual/i;
function startTier(gpu: string): number {
  const n = navigator as Conn;
  if ((n.deviceMemory ?? 8) < 4 || (n.hardwareConcurrency || 8) < 4) return 1;
  if (Math.min(screen.width, screen.height) < 700) return 2;
  return /intel.*(hd|uhd)/i.test(gpu) ? 1 : 3;
}
/** The page has loaded and gone quiet. */
export const settled = async (): Promise<void> => {
  await new Promise<void>((r) => (document.readyState === 'complete' ? r() : addEventListener('load', () => r(), { once: true })));
  // A frame of its own: the page's first script and its first measurement have just been
  await new Promise<void>((r) => requestAnimationFrame(() => setTimeout(r)));
  await new Promise<void>((r) => ('requestIdleCallback' in window ? requestIdleCallback(() => r(), { timeout: 900 }) : setTimeout(r, 250)));
};

export interface Actor {
  /** Sets the look before each frame. `t`: seconds of running time; `dt`: the last step. */
  update(look: Look, t: number, dt: number, world: World): void;
  /** The scene is on screen (again): anything made for this visitor goes in now. */
  begin?(world: World): void;
}
export type State = 'still' | 'loading' | 'live';

export class Stage {
  world: World | null = null;
  time = 0;
  paused = false;
  state: State = 'still';
  onState: (s: State) => void = () => {};
  private raf = 0;
  private last = 0;
  private seen = true;
  private slow = 0;
  private count = 0;
  private sum = 0;
  private before = 0;
  private capped = false;
  private pointer: [number, number] = [0, 0];
  private lean: [number, number] = [0, 0];
  private push = 0;
  private pushing = 0;
  private fine = false;
  private tall = false;
  private canvas: HTMLCanvasElement | null = null;
  private watching = false;

  /** `host` holds the canvas; `span` is the part of the page the scene belongs to. */
  constructor(readonly host: HTMLElement, readonly span: HTMLElement, private actor: Actor) {}

  private set(s: State): void {
    this.state = s;
    this.onState(s);
  }
  /** Could it run here if someone asked? */
  async can(): Promise<boolean> {
    if (!possible()) return false;
    const gpu = renderer();
    return !!gpu && (!SOFTWARE.test(gpu) || asked() === 'live');
  }
  /** Loads the pieces; `pieces-live` on <html> says they are running. */
  async start(): Promise<boolean> {
    if (this.state !== 'still') return this.state === 'live';
    const gpu = renderer();
    if (!gpu || (SOFTWARE.test(gpu) && asked() !== 'live')) return false;
    this.set('loading');
    const canvas = document.createElement('canvas');
    canvas.className = 'film__canvas';
    canvas.setAttribute('aria-hidden', 'true');
    this.tall = tallness(this.host.clientWidth, this.host.clientHeight) > 0.5;
    try {
      const { World } = await import('./world');
      const w = new World(canvas, pics, startTier(gpu), this.tall);
      // The letters are drawn from the page's own typeface, at its heaviest
      await Promise.all([w.ready(), w.pictures(), document.fonts.load('800 40px Geist')]);
      this.world = w;
    } catch (e) {
      if (asked() === 'live') console.warn('pieces:', e);
      this.set('still');
      return false;
    }
    canvas.addEventListener('pieces:lost', () => this.end());
    this.canvas = canvas;
    this.host.append(canvas);
    this.actor.begin?.(this.world);
    this.size();
    this.watch();
    this.draw(0);
    this.slow = this.count = this.sum = 0;
    requestAnimationFrame(() => {
      document.documentElement.classList.add('pieces-live');
      this.set('live');
      this.wake();
    });
    return true;
  }
  private watch(): void {
    if (this.watching) return;
    this.watching = true;
    new ResizeObserver(() => this.size()).observe(this.host);
    new IntersectionObserver(([e]) => ((this.seen = e.isIntersecting), this.wake())).observe(this.span);
    document.addEventListener('visibilitychange', () => this.wake());
    this.fine = matchMedia('(hover: hover) and (pointer: fine)').matches;
    const at = (x: number, y: number): [number, number] => {
      const r = this.host.getBoundingClientRect();
      return [((x - r.left) / r.width) * 2 - 1, 1 - ((y - r.top) / r.height) * 2];
    };
    // A mouse leans the camera and parts the pieces; so does a thumb, while it is down
    addEventListener('pointermove', (e) => {
      if (!this.fine && e.pointerType !== 'mouse') return;
      this.pointer = at(e.clientX, e.clientY);
      this.pushing = 1;
    }, { passive: true });
    document.documentElement.addEventListener('pointerleave', () => (this.pushing = 0));
    const touch = (e: TouchEvent) => {
      const t = e.touches[0];
      if (t) (this.pointer = at(t.clientX, t.clientY)), (this.pushing = 1);
    };
    this.span.addEventListener('touchstart', touch, { passive: true });
    this.span.addEventListener('touchmove', touch, { passive: true });
    for (const n of ['touchend', 'touchcancel'] as const) addEventListener(n, () => (this.pushing = 0), { passive: true });
    this.span.addEventListener('click', (e) => {
      const p = at(e.clientX, e.clientY);
      this.world?.shock(p[0], p[1]);
      this.nudge();
    });
    matchMedia('(prefers-reduced-motion: reduce)').addEventListener('change', (e) => e.matches && this.end());
  }

  end(): void {
    cancelAnimationFrame(this.raf);
    this.raf = 0;
    document.documentElement.classList.remove('pieces-live');
    this.canvas?.remove();
    this.world = null;
    this.set('still');
  }

  size(): void {
    const { clientWidth: w, clientHeight: h } = this.host;
    if (!this.world || !w || !h) return;
    // Turned on its side: the shapes themselves are different, so begin again
    if (this.state === 'live' && tallness(w, h) > 0.5 !== this.tall) {
      this.end();
      void this.start();
      return;
    }
    this.world.resize(w, h);
    if (!this.raf) this.draw(0);
  }

  pause(on: boolean): void {
    this.paused = on;
    this.wake();
  }
  /** One more frame while paused (the page scrolled, or a name was typed). */
  nudge(): void {
    if (!this.world || this.raf) return;
    this.raf = requestAnimationFrame((n) => {
      this.raf = 0;
      this.last = n;
      this.draw(0.05);
      // It may have been the running film that was asked for in the meantime, while this frame held its place
      this.wake();
    });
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
  /** Takes a step down when frames run long: sharpness first, then the floor's reflections. A phone saving its battery
   *  shows 30 frames a second whatever it is given, so if a step down changes nothing, it goes back up and stays. */
  private judge(ms: number): void {
    if (ms > 250) return;
    this.sum += ms;
    if (++this.count < 45) return;
    const avg = this.sum / this.count, w = this.world;
    this.count = this.sum = 0;
    if (!w) return;
    if (this.before && !this.capped) {
      if (avg > 30 && avg < 36 && Math.abs(avg - this.before) < 1.5) {
        this.capped = true;
        w.tier += 1;
        this.size();
      }
      this.before = 0;
      return;
    }
    this.slow = avg > (this.capped ? 40 : 23) ? this.slow + 1 : 0;
    if (this.slow >= 2 && w.tier > 0) {
      this.slow = 0;
      this.before = avg;
      w.tier -= 1;
      this.size();
    } else if (this.slow >= 6 && w.tier === 0 && avg > 70) this.end();
  }

  draw(dt: number): void {
    const w = this.world;
    if (!w) return;
    if (!this.paused) this.time += dt;
    const k = 1 - Math.exp(-dt * 3.2);
    this.lean[0] += ((this.fine ? this.pointer[0] : 0) - this.lean[0]) * k;
    this.lean[1] += ((this.fine ? -this.pointer[1] : 0) - this.lean[1]) * k;
    this.push += (this.pushing - this.push) * (1 - Math.exp(-dt * (this.pushing ? 9 : 2.6)));
    w.point(this.pointer[0], this.pointer[1], clamp(this.push));
    w.look.tall = tallness(this.host.clientWidth, this.host.clientHeight);
    w.look.lean = [clamp(this.lean[0], -1, 1), clamp(this.lean[1], -1, 1)];
    this.actor.update(w.look, this.time, dt, w);
    w.render(this.time);
  }
}
