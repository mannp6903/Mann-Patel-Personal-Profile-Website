/** Draws the worlds and the change from each to the next (docs/48-film.md). The page (film.ts) says where the visitor is. */
import { NeutralToneMapping, PCFShadowMap, SRGBColorSpace, WebGLRenderTarget, WebGLRenderer } from 'three';
import { packUp, type Now, type World } from './kit';
import { Cover, both, type Kind } from './cover';
import { BuildWorld } from './build';
import { SkyWorld } from './sky';
import { BubbleWorld } from './bubble';
import { HairWorld } from './hair';
import { PricesWorld } from './prices';
import { HiWorld } from './hi';
import { SignWorld } from './sign';

export const MAKE = { build: BuildWorld, sky: SkyWorld, bubble: BubbleWorld, hair: HairWorld, prices: PricesWorld, hi: HiWorld, sign: SignWorld } as const;
export type Id = keyof typeof MAKE;
/** How each world is left. The website being built is a doorway itself and needs no cover. */
const LEAVE: Partial<Record<Id, Kind>> = { sky: 'clouds', bubble: 'pop', hair: 'sweep', prices: 'flood' };
/** The most pixels drawn at each sharpness. */
const PIXELS = [0.8e6, 1.5e6, 2.6e6, 4.4e6], SHARP = [1, 1.35, 2, 2];

export type At = Pick<Now, 't' | 'dt' | 'x' | 'y' | 'on'> & {
  /** Which world, how far through it, how far into the next, and how far through that one is on arrival. */ i: number; p: number; s: number; q: number; seats: Now['seat'][];
  /** How far its words, and the next one's, have been scrolled up, in windows; and the camera's answer to the scroll, −½ to ½. */ lift: number; next: number; drift: number };

export class Reel {
  readonly r: WebGLRenderer;
  readonly worlds: World[];
  readonly ready: boolean[];
  lost: () => void = () => {};
  private back: WebGLRenderTarget | null = null;
  private cover = new Cover();
  private w = 1;
  private h = 1;
  private dpr = 1;
  constructor(private canvas: HTMLCanvasElement | OffscreenCanvas, readonly ids: Id[], public tier: number, private onto: ImageBitmapRenderingContext | null) {
    this.r = new WebGLRenderer({ canvas, antialias: true, alpha: false, powerPreference: 'high-performance' });
    this.r.toneMapping = NeutralToneMapping;
    this.r.shadowMap.enabled = true;
    this.r.shadowMap.type = PCFShadowMap;
    this.r.info.autoReset = false;
    // Asking after every shader makes the page wait for each of them
    this.r.debug.checkShaderErrors = false;
    canvas.addEventListener('webglcontextlost', (e) => (e.preventDefault(), this.lost()));
    this.worlds = ids.map((id) => new MAKE[id]());
    this.ready = ids.map(() => false);
  }
  world<T extends Id>(id: T): InstanceType<(typeof MAKE)[T]> | undefined {
    return this.worlds[this.ids.indexOf(id)] as InstanceType<(typeof MAKE)[T]> | undefined;
  }
  /** Fetches a world and gets every part of it onto the graphics card, so its first frame is as quick as the rest. */
  async load(i: number, seat: Now['seat'] = null): Promise<void> {
    const w = this.worlds[i];
    if (this.ready[i]) return;
    w.fine = this.tier > 0;
    await w.load(this.r);
    w.update(this.now({ i, p: 0.9, q: 0, s: 0, t: 0, dt: 0, x: 0, y: 0, on: 0, seats: [], lift: 0, next: 0, drift: 0 }, 0.9, 1, 0, seat));
    await this.r.compileAsync(w.scene, w.cam);
    const k = this.kind(i);
    if (k) this.cover.ready(this.r, k);
    const tiny = this.target(4, 4);
    this.r.setRenderTarget(tiny);
    this.r.render(w.scene, w.cam);
    this.r.setRenderTarget(null);
    tiny.dispose();
    this.ready[i] = true;
    if (this.ready.every(Boolean)) packUp();
  }
  private kind(i: number): Kind | null {
    return i >= this.ids.length - 1 || this.ids[i] === 'build' ? null : (LEAVE[this.ids[i]] ?? 'fade');
  }
  /** A picture of a world to use in another: written exactly as the screen would be (that is what the XR flag does). */
  private target(w: number, h: number): WebGLRenderTarget {
    const t = new WebGLRenderTarget(w, h, { samples: this.tier > 0 ? 4 : 0, colorSpace: SRGBColorSpace });
    (t as unknown as { isXRRenderTarget: boolean }).isXRRenderTarget = true;
    // Smoothed edges need the same format on both sides, and the colours are already the screen's: nothing to decode
    t.texture.internalFormat = 'RGBA8';
    return t;
  }
  resize(w: number, h: number, dpr = Math.min(devicePixelRatio || 1, SHARP[this.tier], Math.sqrt(PIXELS[this.tier] / (w * h)))): void {
    (this.w = w), (this.h = h), (this.dpr = dpr);
    this.r.setPixelRatio(dpr);
    this.r.setSize(w, h, false);
    this.back?.dispose();
    this.back = null;
    this.worlds.forEach((q) => (q.fine = this.tier > 0));
  }
  private now(a: At, p: number, come: number, go: number, seat: Now['seat'], lift = come < 1 ? a.next : a.lift): Now {
    return { p, come, go, lift, t: a.t, dt: a.dt, x: a.x, y: a.y - a.drift, on: a.on, w: this.w, h: this.h, dpr: this.canvas.width / this.w, tall: this.w <= this.h, seat };
  }
  /** Which world is in front at this moment, and which one the header's colours should suit: the clouds are light long
   *  before what is behind them is there. */
  front(a: At, header = false): number {
    const at = header ? { build: 0.72, sky: 0.3, bubble: 0.62, hair: 0.5, prices: 0.44, hi: 1, sign: 1 } : { build: 0.62, sky: 0.5, bubble: 0.62, hair: 0.5, prices: 0.5, hi: 1, sign: 1 };
    return a.s >= at[this.ids[a.i]] && this.ready[a.i + 1] ? a.i + 1 : a.i;
  }
  draw(a: At): void {
    const { r, worlds: W } = this, i = a.i, A = W[i], B = this.ready[i + 1] ? W[i + 1] : null, s = B ? a.s : 0, k = this.kind(i);
    // Once the graphics are gone (a phone takes them from a page it puts away) there is nothing to hand over: `lost` is on its way
    if (!this.ready[i] || r.getContext().isContextLost()) return;
    r.info.reset();
    if (s <= 0) {
      A.update(this.now(a, a.p, 1, 0, a.seats[i]));
      r.render(A.scene, A.cam);
    } else {
      const behind = () => {
        this.back ??= this.target(this.canvas.width, this.canvas.height);
        B!.update(this.now(a, a.q, s, 0, a.seats[i + 1]));
        r.setRenderTarget(this.back);
        r.render(B!.scene, B!.cam);
        r.setRenderTarget(null);
        return this.back.texture;
      };
      const one = (n: Now, w: World) => (w.update(n), r.render(w.scene, w.cam));
      if (!k) {
        // The doorway: the next world is seen through the page until the camera is through
        if (s > 0.985) one(this.now(a, a.q, s, 0, a.seats[i + 1]), B!);
        else {
          const u = (A as BuildWorld).door.material.uniforms;
          u.map.value = behind();
          u.size.value.set(this.canvas.width, this.canvas.height);
          one(this.now(a, a.p, 1, s, a.seats[i]), A);
        }
      } else if (both(k) ? s < 0.82 : s < 0.5) {
        const map = both(k) && s > 0.28 ? behind() : null;
        one(this.now(a, a.p, 1, s, a.seats[i]), A);
        this.cover.draw(r, k, s, a.t, this.w / this.h, (A as BubbleWorld).heart?.() ?? [0.5, 0.5], map);
      } else {
        one(this.now(a, a.q, s, 0, a.seats[i + 1]), B!);
        if (!both(k)) this.cover.draw(r, k, s, a.t, this.w / this.h, [0.5, 0.5], null);
      }
    }
    this.onto?.transferFromImageBitmap((this.canvas as OffscreenCanvas).transferToImageBitmap());
  }
  tap(a: At, x: number, y: number): boolean {
    const i = this.front(a);
    return this.ready[i] && this.worlds[i].tap(x, y);
  }
  end(): void {
    packUp();
    this.back?.dispose();
    this.r.dispose();
  }
}
