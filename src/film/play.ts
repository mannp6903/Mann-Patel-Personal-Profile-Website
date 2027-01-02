/** What is the same wherever the film plays (docs/48-film.md): deciding if this device should, starting and ending it, the
 *  clock, where the pointer is, keeping the frame rate up, and the play button. film.ts plays a page of worlds behind the
 *  words; box.ts plays one thing in a box among them. */
import { able, asked, handed, meet, possible, settled, startTier, wantsLive } from './able';
import { Pace } from './pace';
import { turn } from './turn';
import type { At, Id, Reel } from './reel';

export const clamp = (v: number, a = 0, b = 1) => Math.min(b, Math.max(a, v));
export const ramp = (a: number, b: number, v: number) => clamp((v - a) / (b - a)) ** 2 * (3 - 2 * clamp((v - a) / (b - a)));
const root = document.documentElement;

export interface Show {
  ids: Id[];
  /** The canvas goes in here and is as large as it. */
  host: HTMLElement;
  /** What can be touched. */
  area: HTMLElement;
  /** Whether any of it is in the window. */
  seen: () => boolean;
  /** Where things are on the page. */
  measure: () => void;
  /** Writes the visitor's place into `at`. */
  locate: () => void;
  /** A point of the window as −1 to 1 across the canvas. */
  spot: (x: number, y: number) => [number, number];
  /** What the visitor has made or chosen, before anything is fetched. */
  tell: (r: Reel) => void;
  begins?: () => void;
  ready: (i: number) => void;
  /** On the way to another world: `soon` when it is there and only has to come to the front, `now` when it still has to be
   *  prepared. */
  turning?: () => 'soon' | 'now' | null;
  drawn?: () => void;
  ends: () => void;
}

export class Player {
  state: 'still' | 'loading' | 'live' = 'still';
  reel: Reel | null = null;
  readonly at: At = { i: 0, p: 0, q: 0, s: 0, t: 0, dt: 0, x: 0, y: 0, on: 0, seats: [], lift: 0, next: 0, drift: 0 };
  /** Draw at least once more, even while paused. */
  due = true;
  private canvas: HTMLCanvasElement | null = null;
  private aim = { x: 0, y: 0, on: 0 };
  /** Seconds since the last frame, as they were (`at.dt` is kept short, for what swings). */
  gone = 0;
  private paused = false;
  /** Paused by the visitor: changes happen at once. */
  get calm(): boolean {
    return this.paused;
  }
  private raf = 0;
  private last = 0;
  private time = 0;
  private touched = 0;
  private moved = -1;
  private pace = new Pace([]);
  private gaps: number[] = [];
  /** Worlds are still being prepared, and that takes longer than a frame. */
  private busy = false;
  /** Some have not come yet. */
  private coming = false;
  /** Pictures drawn so far. */
  private count = 0;
  private watching = false;
  private buttons = document.querySelectorAll<HTMLButtonElement>('[data-film-button]');

  constructor(private show: Show) {
    for (const b of this.buttons) b.addEventListener('click', () => {
      if (this.state === 'live') (this.paused = !this.paused), (this.due = true), this.label();
      else void this.start();
    });
    void settled().then(() => (this.feel(), meet())).then(async () => {
      if (wantsLive() && (await this.start())) return;
      if (this.state === 'still') show.ends();
      if (possible() && able()) root.classList.add('can-play');
      this.label();
    });
  }

  /** How fast the screen is, from a few frames before there is any 3D. */
  private feel(): void {
    let last = 0;
    const f = (t: number) => {
      if (last) this.gaps.push(t - last);
      last = t;
      if (this.gaps.length < 24 && this.state !== 'live') requestAnimationFrame(f);
    };
    if (possible()) requestAnimationFrame(f);
  }

  /* ── Live or still ── */
  async start(): Promise<boolean> {
    if (this.state !== 'still') return this.state === 'live';
    if (!able()) return false;
    this.set('loading');
    const { show, at } = this, c = document.createElement('canvas');
    c.className = 'reel__canvas';
    let r: Reel;
    try {
      const { Reel } = await import('./reel');
      const onto = handed(c);
      r = new Reel(onto ? new OffscreenCanvas(2, 2) : c, show.ids, startTier(), onto);
      r.lost = () => this.reel === r && this.end();
      show.measure();
      r.resize(show.host.clientWidth || innerWidth, show.host.clientHeight || innerHeight);
      // The world the visitor is in first, then the one after it, then the rest, one at a time
      show.locate();
      show.tell(r);
      await r.load(at.i, at.seats[at.i]);
    } catch (e) {
      if (asked() === 'live') console.warn('film:', e);
      this.set('still');
      return false;
    }
    this.reel = r;
    this.canvas = c;
    show.host.append(c);
    show.begins?.();
    show.measure();
    show.locate();
    r.draw(at);
    requestAnimationFrame(() => {
      if (this.reel !== r) return;
      root.classList.add('film-live');
      show.ready(at.i);
      // Its words are marked as showing before the first paint, not with the next frame
      show.drawn?.();
      this.pace = new Pace(this.gaps);
      this.set('live');
      this.touched = performance.now();
      r.world('build')?.wave();
      r.world('sign')?.wave();
      this.wake();
      void this.rest(r);
    });
    this.watch();
    return true;
  }
  /** The other worlds, one at a time. Fetching one costs nothing, but preparing it stops the page for a moment, so that waits
   *  for a moment when nothing in front of the visitor moves: the crane works on, and they are prepared in its pauses. The next
   *  world comes to the front first too, with its words. Whoever scrolls to one that is not there needs it now. */
  private async rest(r: Reel): Promise<void> {
    const wait = (ms: number) => new Promise<void>((f) => setTimeout(f, ms));
    let late = 0;
    const hold = (on: boolean) => {
      clearTimeout(late);
      this.busy = on;
      r.worlds.forEach((w) => (w.hold = on));
      // (Not for long, where the rest of it is still on its way)
      if (on) late = window.setTimeout(() => hold(false), 4000);
    };
    turn.come = async () => {
      // A picture first, however long one takes here: a change of sign that is due begins with it
      for (let n = 0, was = this.count; n < 40 && this.count === was && this.raf && !this.paused; n++) await wait(25);
      for (let n = 0; n < 60 && !this.paused; n++) {
        const to = this.show.turning?.();
        if (to ? to === 'now' : !r.worlds[this.at.i].moving) break;
        await wait(100);
      }
      hold(true);
    };
    this.coming = true;
    try {
      await this.fetch(r, () => hold(false));
    } finally {
      this.coming = false;
      hold(false);
      turn.come = async () => {};
    }
  }
  private async fetch(r: Reel, done: () => void): Promise<void> {
    for (;;) {
      const i = this.at.i, near = r.ids.map((_, k) => k).filter((k) => !r.ready[k]).sort((a, b) => Math.abs(a - i - 0.6) - Math.abs(b - i - 0.6))[0];
      if (near === undefined || this.reel !== r) return;
      await new Promise<void>((f) => ('requestIdleCallback' in window ? requestIdleCallback(() => f(), { timeout: 600 }) : setTimeout(f, 60)));
      try {
        await r.load(near, this.at.seats[near]);
      } catch (e) {
        // That world keeps its still picture; so does everything after it that has not come yet
        if (asked() === 'live') console.warn('film:', e);
        return;
      }
      if (this.reel !== r) return;
      done();
      this.show.ready(near);
      this.due = true;
    }
  }
  end(): void {
    if (this.raf) cancelAnimationFrame(this.raf), (this.raf = 0);
    this.reel?.end();
    this.reel = null;
    this.canvas?.remove();
    root.classList.remove('film-live');
    this.show.ends();
    this.set('still');
  }
  private set(s: Player['state']): void {
    this.state = s;
    this.label();
  }
  private label(): void {
    const live = this.state === 'live', going = live && !this.paused;
    for (const b of this.buttons) {
      b.dataset.state = going ? 'pause' : 'play';
      b.setAttribute('aria-label', going ? 'Pause the animation' : live ? 'Play the animation' : 'Play the 3D animation');
      b.toggleAttribute('data-busy', this.state === 'loading');
    }
  }

  /* ── The clock ── */
  wake = (): void => {
    const go = this.state === 'live' && !document.hidden && this.show.seen();
    if (go && !this.raf) (this.last = performance.now()), (this.raf = requestAnimationFrame(this.loop));
    else if (!go && this.raf) cancelAnimationFrame(this.raf), (this.raf = 0);
  };
  private loop = (now: number): void => {
    this.raf = requestAnimationFrame(this.loop);
    const { at, aim, reel } = this, ms = now - this.last, still = scrollY === this.moved;
    const lean = Math.abs(aim.x - at.x) + Math.abs(aim.y - at.y) + Math.abs(aim.on - at.on);
    // Half the frames are enough while nothing moves, and only then
    const quiet = still && lean < 0.002 && !at.s && now - this.touched > 1000 && reel!.worlds[at.i].quiet;
    if (!this.pace.time(ms, quiet)) return;
    this.last = now;
    if (!still) (this.moved = scrollY), (this.touched = now);
    const dt = Math.min(ms, 60) / 1000, e = 1 - Math.exp(-dt * 4.5);
    if (this.paused && still && lean < 0.002 && !this.due) return;
    this.due = false;
    this.gone = Math.min(ms, 400) / 1000;
    // While nothing moves nothing can jump, so a rest is as long as it is for the visitor, whatever held the page up
    if (!this.paused) this.time += quiet ? ms / 1000 : dt;
    Object.assign(at, { t: this.time, dt, x: at.x + (aim.x - at.x) * e, y: at.y + (aim.y - at.y) * e, on: at.on + (aim.on - at.on) * (1 - Math.exp(-dt * (aim.on ? 8 : 2.5))) });
    this.show.locate();
    reel!.draw(at);
    this.count++;
    this.show.drawn?.();
    if (!quiet && !this.busy) this.judge(ms);
  };

  /* ── Keeping the frame rate up ── */
  private judge(ms: number): void {
    const r = this.reel;
    // Fetching and unpacking the others is work too: until that is done, nobody can say that the 3D itself is too much
    if (!r || (r.tier === 0 && this.coming)) return;
    const want = this.pace.judge(ms, r.tier === 0);
    if (want === 'less') r.tier--, this.size();
    else if (want) this.end();
  }
  size = (): void => {
    const { reel, show } = this;
    if (!reel) return;
    show.measure();
    reel.resize(show.host.clientWidth || innerWidth, show.host.clientHeight || innerHeight);
    this.due = true;
    this.wake();
  };

  /* ── The window and the hand ── */
  private watch(): void {
    if (this.watching) return;
    this.watching = true;
    const { aim, show } = this, away = () => (aim.x = aim.y = aim.on = 0);
    new ResizeObserver(this.size).observe(show.host);
    addEventListener('scroll', this.wake, { passive: true });
    document.addEventListener('visibilitychange', this.wake);
    const point = (x: number, y: number) => {
      const [a, b] = show.spot(x, y);
      Object.assign(aim, { x: clamp(a, -1, 1), y: clamp(b, -1, 1), on: Math.abs(a) < 1 && Math.abs(b) < 1 ? 1 : 0 });
      this.touched = performance.now();
    };
    addEventListener('pointermove', (e) => e.pointerType === 'mouse' && this.raf && point(e.clientX, e.clientY), { passive: true });
    root.addEventListener('pointerleave', away);
    // A thumb touches the letters and the bubbles; it does not swing the camera about while the page scrolls
    addEventListener('touchmove', (e) => e.touches[0] && this.raf && (point(e.touches[0].clientX, e.touches[0].clientY), (aim.x *= 0.3), (aim.y *= 0.3)), { passive: true });
    for (const n of ['touchend', 'touchcancel'] as const) addEventListener(n, away, { passive: true });
    show.area.addEventListener('click', (e) => {
      if ((e.target as Element).closest('a, button, input, summary, label') || !this.reel) return;
      this.reel.tap(this.at, ...show.spot(e.clientX, e.clientY));
      this.due = true;
    });
    matchMedia('(prefers-reduced-motion: reduce)').addEventListener('change', (e) => e.matches && this.state === 'live' && this.end());
  }
}

/* ── What the visitor makes ── */
const KEY = 'film:name';
export const clean = (s: string) => s.replace(/\s+/g, ' ').trim().slice(0, 24);
/** The name typed on this visit, if any. It never leaves the browser. */
export function kept(): string {
  try {
    return sessionStorage.getItem(KEY) ?? '';
  } catch {
    return '';
  }
}
export function keep(name: string): void {
  try {
    if (name) sessionStorage.setItem(KEY, name);
    else sessionStorage.removeItem(KEY);
  } catch { /* private browsing: the letters still change, the contact form just isn't filled in */ }
}
/** Rows that say what is shown: the one pointed at, tabbed to or opened. */
export function rows(all: HTMLElement[], hold: (r: HTMLElement) => void): void {
  let held: HTMLElement | null = null;
  const take = (r: HTMLElement) => {
    if (r === held) return;
    held = r;
    all.forEach((q) => q.classList.toggle('is-up', q === r));
    hold(r);
  };
  for (const r of all) {
    r.addEventListener('pointerenter', (e) => e.pointerType === 'mouse' && take(r));
    r.addEventListener('focusin', () => take(r));
    r.addEventListener('toggle', () => (r as HTMLDetailsElement).open && take(r));
  }
}
