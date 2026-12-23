/** The film on a page (docs/48-film.md). Each [data-world] is an ordinary section with its words and a still picture. Where
 *  the device can, one fixed canvas behind them draws the same worlds live, and scrolling moves the camera through them.
 *  Native scrolling throughout: nothing here ever moves the page. */
import { able, asked, handed, possible, settled, startTier, wantsLive } from './able';
import type { At, Id, Reel } from './reel';

const clamp = (v: number, a = 0, b = 1) => Math.min(b, Math.max(a, v));
const ramp = (a: number, b: number, v: number) => clamp((v - a) / (b - a)) ** 2 * (3 - 2 * clamp((v - a) / (b - a)));
const root = document.documentElement;
const film = document.querySelector<HTMLElement>('[data-reel]')!;
const host = film.querySelector<HTMLElement>('[data-reel-view]')!;
interface Part { el: HTMLElement; id: Id; say: HTMLElement; seat: HTMLElement | null; top: number; h: number; box: At['seats'][number]; shown: number }
const parts: Part[] = [...film.querySelectorAll<HTMLElement>('[data-world]')].map((el) => ({
  el, id: el.dataset.world as Id, say: el.querySelector<HTMLElement>('[data-say]')!, seat: el.querySelector<HTMLElement>('[data-seat]'), top: 0, h: 1, box: null, shown: 1,
}));

type State = 'still' | 'loading' | 'live';
let state: State = 'still', reel: Reel | null = null, canvas: HTMLCanvasElement | null = null, paused = false;
let raf = 0, last = 0, time = 0, touched = 0, skip = false, vw = 1, vh = 1, ch = 1;
const at: At = { i: 0, p: 0, s: 0, t: 0, dt: 0, x: 0, y: 0, on: 0, seats: [] };
const aim = { x: 0, y: 0, on: 0 };

/* ── Where things are ── */
function measure(): void {
  (vw = innerWidth), (vh = innerHeight);
  const y = scrollY;
  for (const q of parts) {
    const b = q.el.getBoundingClientRect();
    (q.top = b.top + y), (q.h = b.height);
    const s = q.seat?.getBoundingClientRect(), o = q.el.firstElementChild!.getBoundingClientRect();
    q.box = s && s.width && ch ? { x: (s.left + s.width / 2) / vw, y: (s.top - o.top + s.height / 2) / ch, w: s.width / vw, h: s.height / ch } : null;
  }
  at.seats = parts.map((q) => q.box);
}
/** Which world the window is in, how far through it, and how far on the way to the next: that takes one window's height. */
function locate(y: number): void {
  for (let i = 0; i < parts.length; i++) {
    const q = parts[i], own = q.top + q.h - vh, next = parts[i + 1];
    if (y <= own || !next) return void Object.assign(at, { i, p: own > q.top + 2 ? clamp((y - q.top) / (own - q.top)) : 0, s: 0 });
    if (y < next.top) return void Object.assign(at, { i, p: 1, s: clamp((y - own) / vh) });
  }
}
let on = -1, dim = false;
/** The words of a world fade as the camera leaves it; the header takes the colour of the one in front. */
function dress(): void {
  const front = reel!.front(at, true);
  parts.forEach((q, i) => {
    const o = !reel!.ready[i] ? 1 : i === at.i ? (at.s && reel!.ready[i + 1] ? 1 - ramp(0.02, 0.24, at.s) : 1) : i === at.i + 1 ? ramp(0.64, 0.95, at.s) : 1;
    if (Math.abs(o - q.shown) < 0.004 && (o === q.shown || (o > 0 && o < 1))) return;
    q.shown = o;
    q.say.style.opacity = o === 1 ? '' : o.toFixed(3);
  });
  const over = scrollY < film.offsetTop + film.offsetHeight - 40 ? front : -1;
  // Behind the sweep of hair, whatever is in front is dark
  const dark = parts[at.i].id === 'hair' && at.s > 0.2 && at.s < 0.8;
  if (over === on && dark === dim) return;
  (on = over), (dim = dark);
  parts.forEach((q, i) => (q.el.toggleAttribute('data-on', i === over), q.el.toggleAttribute('data-dark', i === over && dark)));
  document.dispatchEvent(new Event('film:on'));
}

/* ── The clock ── */
function wake(): void {
  const go = state === 'live' && !document.hidden && scrollY < film.offsetTop + film.offsetHeight;
  if (go && !raf) (last = performance.now()), (raf = requestAnimationFrame(loop));
  else if (!go && raf) cancelAnimationFrame(raf), (raf = 0);
}
let moved = -1;
function loop(now: number): void {
  raf = requestAnimationFrame(loop);
  const ms = now - last, y = scrollY, still = y === moved;
  // Nobody has moved for a while: half the frames are enough for clouds
  if (still && now - touched > 9000 && (skip = !skip)) return;
  last = now;
  if (!still) (moved = y), (touched = now);
  const dt = Math.min(ms, 60) / 1000, e = 1 - Math.exp(-dt * 4.5);
  const lean = Math.abs(aim.x - at.x) + Math.abs(aim.y - at.y) + Math.abs(aim.on - at.on);
  if (paused && still && lean < 0.002 && !due) return;
  due = false;
  if (!paused) time += dt;
  Object.assign(at, { t: time, dt, x: at.x + (aim.x - at.x) * e, y: at.y + (aim.y - at.y) * e, on: at.on + (aim.on - at.on) * (1 - Math.exp(-dt * (aim.on ? 8 : 2.5))) });
  locate(y);
  reel!.draw(at);
  dress();
  if (now - touched < 9000) judge(ms);
}
let due = true;

/* ── Keeping the frame rate up ── */
let sum = 0, count = 0, slow = 0, before = 0, capped = false;
/** Takes a step down in sharpness when frames run long. A phone saving its battery shows 30 frames a second whatever it is
 *  given, so if a step down changes nothing, it goes back up and stays. */
function judge(ms: number): void {
  if (ms > 250 || !reel) return;
  sum += ms;
  if (++count < 45) return;
  const avg = sum / count;
  count = sum = 0;
  const step = (n: number) => ((reel!.tier += n), size());
  if (before && !capped) {
    if (avg > 30 && avg < 36 && Math.abs(avg - before) < 1.5) (capped = true), step(1);
    before = 0;
    return;
  }
  slow = avg > (capped ? 40 : 23) ? slow + 1 : 0;
  if (slow >= 2 && reel.tier > 0) (slow = 0), (before = avg), step(-1);
  else if (slow >= 6 && reel.tier === 0 && avg > 70) end();
}
function size(): void {
  if (!reel) return;
  ch = host.clientHeight || innerHeight;
  measure();
  reel.resize(host.clientWidth || innerWidth, ch);
  due = true;
  wake();
}

/* ── Live or still ── */
const set = (s: State) => ((state = s), label());
/** Keeps the visitor where they are while sections change height. */
function holding(change: () => void): void {
  const y = scrollY, q = parts.find((o) => o.el.getBoundingClientRect().bottom > 1), top = q?.el.getBoundingClientRect().top ?? 0;
  change();
  if (y > 2 && q) scrollTo({ top: q.el.getBoundingClientRect().top + scrollY - Math.max(top, -(q.el.offsetHeight - innerHeight)), behavior: 'instant' });
}
async function start(): Promise<boolean> {
  if (state !== 'still') return state === 'live';
  if (!able()) return false;
  set('loading');
  const c = document.createElement('canvas');
  c.className = 'reel__canvas';
  let r: Reel;
  try {
    const { Reel } = await import('./reel');
    const onto = handed(c);
    r = new Reel(onto ? new OffscreenCanvas(2, 2) : c, parts.map((q) => q.id), startTier(), onto);
    r.lost = () => reel === r && end();
    ch = host.clientHeight || innerHeight;
    measure();
    r.resize(host.clientWidth || innerWidth, ch);
    // The world the visitor is in first, then the one after it, then the rest, one at a time
    locate(scrollY);
    tellWorlds(r);
    await r.load(at.i, parts[at.i].box);
  } catch (e) {
    if (asked() === 'live') console.warn('film:', e);
    set('still');
    return false;
  }
  reel = r;
  canvas = c;
  host.append(c);
  root.classList.contains('film-on') || holding(() => root.classList.add('film-on'));
  measure();
  locate(scrollY);
  reel.draw(at);
  requestAnimationFrame(() => {
    if (reel !== r) return;
    root.classList.add('film-live');
    parts[at.i].el.classList.add('is-ready');
    set('live');
    touched = performance.now();
    r.world('name')?.wave();
    wake();
    void rest(r);
  });
  watch();
  return true;
}
async function rest(r: Reel): Promise<void> {
  for (;;) {
    const near = parts.map((_, i) => i).filter((i) => !r.ready[i]).sort((a, b) => Math.abs(a - at.i - 0.6) - Math.abs(b - at.i - 0.6))[0];
    if (near === undefined || reel !== r) return;
    await new Promise<void>((f) => ('requestIdleCallback' in window ? requestIdleCallback(() => f(), { timeout: 600 }) : setTimeout(f, 60)));
    try {
      await r.load(near, parts[near].box);
    } catch (e) {
      // That world keeps its still picture; so does everything after it that has not come yet
      if (asked() === 'live') console.warn('film:', e);
      return;
    }
    if (reel !== r) return;
    parts[near].el.classList.add('is-ready');
    due = true;
  }
}
function end(): void {
  if (raf) cancelAnimationFrame(raf), (raf = 0);
  reel?.end();
  reel = null;
  canvas?.remove();
  holding(() => root.classList.remove('film-live', 'film-on'));
  parts.forEach((q) => (q.el.classList.remove('is-ready'), q.el.removeAttribute('data-on'), q.el.removeAttribute('data-dark'), (q.say.style.opacity = ''), (q.shown = 1)));
  on = -1;
  document.dispatchEvent(new Event('film:on'));
  set('still');
}
let watching = false;
function watch(): void {
  if (watching) return;
  watching = true;
  new ResizeObserver(size).observe(host);
  new ResizeObserver(() => (measure(), (due = true))).observe(film);
  addEventListener('scroll', wake, { passive: true });
  document.addEventListener('visibilitychange', wake);
  const point = (x: number, y: number) => ((aim.x = clamp((x / vw) * 2 - 1, -1, 1)), (aim.y = clamp(1 - (y / ch) * 2, -1, 1)), (aim.on = 1), (touched = performance.now()));
  addEventListener('pointermove', (e) => e.pointerType === 'mouse' && point(e.clientX, e.clientY), { passive: true });
  root.addEventListener('pointerleave', () => (aim.x = aim.y = aim.on = 0));
  // A thumb touches the letters and the bubbles; it does not swing the camera about while the page scrolls
  addEventListener('touchmove', (e) => e.touches[0] && (point(e.touches[0].clientX, e.touches[0].clientY), (aim.x *= 0.3), (aim.y *= 0.3)), { passive: true });
  for (const n of ['touchend', 'touchcancel'] as const) addEventListener(n, () => (aim.x = aim.y = aim.on = 0), { passive: true });
  film.addEventListener('click', (e) => {
    if ((e.target as Element).closest('a, button, input, summary, label') || !reel) return;
    reel.tap(at, (e.clientX / vw) * 2 - 1, 1 - (e.clientY / ch) * 2);
    due = true;
  });
  matchMedia('(prefers-reduced-motion: reduce)').addEventListener('change', (e) => e.matches && state === 'live' && end());
}

/* ── What the visitor makes: their own name, and the price they point at ── */
const KEY = 'pieces:name';
const input = film.querySelector<HTMLInputElement>('[data-yours]');
const rows = [...film.querySelectorAll<HTMLElement>('[data-price]')].filter((r) => r.matches('details'));
const clean = (s: string) => s.replace(/\s+/g, ' ').trim().slice(0, 24);
let mine = '', held: HTMLElement | null = rows[0] ?? null;
function tellWorlds(r: Reel): void {
  const n = parts.find((q) => q.id === 'name'), b = n?.box;
  void r.world('name')?.say(mine, b ? (b.w * vw) / (b.h * ch) : 2);
  if (held) r.world('prices')?.show(held.dataset.price!, held.dataset.unit ?? '');
  due = true;
}
function tell(): void {
  const flat = film.querySelector<HTMLElement>('[data-yours-flat]');
  if (flat) (flat.textContent = mine), flat.closest('[data-world]')!.classList.toggle('is-yours', !!mine);
  film.querySelectorAll<HTMLElement>('[data-still-for]').forEach((p) => (p.hidden = p.dataset.stillFor !== held?.dataset.price));
  if (reel) tellWorlds(reel);
}
function put(next: string): void {
  if (next === mine) return;
  mine = next;
  try {
    if (mine) sessionStorage.setItem(KEY, mine);
    else sessionStorage.removeItem(KEY);
  } catch { /* private browsing: the letters still change, the contact form just isn't filled in */ }
  tell();
}
input?.addEventListener('input', () => put(clean(input.value)));
// Enter in the field goes where the button beside it goes
input?.form?.addEventListener('submit', (e) => {
  e.preventDefault();
  const to = input.form!.querySelector<HTMLAnchorElement>('a[href]');
  if (to) location.assign(to.href);
});
const hold = (r: HTMLElement) => {
  if (r === held) return;
  held = r;
  rows.forEach((q) => q.classList.toggle('is-up', q === r));
  tell();
};
for (const r of rows) {
  r.addEventListener('pointerenter', (e) => e.pointerType === 'mouse' && hold(r));
  r.addEventListener('focusin', () => hold(r));
  r.addEventListener('toggle', () => (r as HTMLDetailsElement).open && hold(r));
}
rows[0]?.classList.add('is-up');

/* ── Play and pause ── */
const buttons = document.querySelectorAll<HTMLButtonElement>('[data-film-button]');
function label(): void {
  const live = state === 'live', going = live && !paused;
  for (const b of buttons) {
    b.dataset.state = going ? 'pause' : 'play';
    b.setAttribute('aria-label', going ? 'Pause the animation' : live ? 'Play the animation' : 'Play the 3D animation');
    b.toggleAttribute('data-busy', state === 'loading');
  }
}
for (const b of buttons) b.addEventListener('click', () => {
  if (state === 'live') (paused = !paused), (due = true), label();
  else void start();
});

/* ── Begin ── */
let kept = '';
try {
  kept = sessionStorage.getItem(KEY) ?? '';
} catch { /* nothing kept */ }
if (input && !input.value) input.value = kept;
put(clean(input?.value || kept));
void settled().then(async () => {
  if (wantsLive() && (await start())) return;
  if (root.classList.contains('film-on') && state === 'still') holding(() => root.classList.remove('film-on'));
  if (possible() && able()) root.classList.add('can-play');
  label();
});
