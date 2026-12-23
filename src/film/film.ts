/** A page of worlds (docs/48-film.md). Each [data-world] is an ordinary section with its words and a still picture. Where
 *  the device can, one fixed canvas behind them draws the same worlds live, and scrolling moves the camera through them.
 *  Native scrolling throughout: nothing here ever moves the page. */
import { Player, clamp, clean, keep, kept, ramp, rows } from './play';
import type { At, Id, Reel } from './reel';

const root = document.documentElement;
const film = document.querySelector<HTMLElement>('[data-reel]')!;
const host = film.querySelector<HTMLElement>('[data-reel-view]')!;
interface Part { el: HTMLElement; id: Id; long: boolean; say: HTMLElement; seat: HTMLElement | null; top: number; h: number; box: At['seats'][number]; shown: number }
const parts: Part[] = [...film.querySelectorAll<HTMLElement>('[data-world]')].map((el) => ({
  el, id: el.dataset.world as Id, long: el.hasAttribute('data-long'), say: el.querySelector<HTMLElement>('[data-say]')!, seat: el.querySelector<HTMLElement>('[data-seat]'), top: 0, h: 1, box: null, shown: 1,
}));
/** Where a world that has no stretch of its own stands still: its subject has arrived. */
const REST: Partial<Record<Id, number>> = { sky: 0.94, bubble: 0.98, hair: 0.98 };
let vw = 1, vh = 1, ch = 1;

/* ── Where things are ── */
function measure(): void {
  (vw = innerWidth), (vh = innerHeight), (ch = host.clientHeight || innerHeight);
  const y = scrollY;
  for (const q of parts) {
    const b = q.el.getBoundingClientRect();
    (q.top = b.top + y), (q.h = b.height);
    const s = q.seat?.getBoundingClientRect(), o = q.el.firstElementChild!.getBoundingClientRect();
    q.box = s && s.width && ch ? { x: (s.left + s.width / 2) / vw, y: (s.top - o.top + s.height / 2) / ch, w: s.width / vw, h: s.height / ch } : null;
  }
  play.at.seats = parts.map((q) => q.box);
}
/** Which world the window is in, how far through it, and how far on the way to the next: that takes one window's height. */
function locate(): void {
  const y = scrollY, at = play.at, rest = (q: Part, p: number) => (q.long ? p : (REST[q.id] ?? 0));
  for (let i = 0; i < parts.length; i++) {
    const q = parts[i], own = q.top + q.h - vh, next = parts[i + 1];
    at.q = next ? rest(next, 0) : 0;
    if (y <= own || !next) return void Object.assign(at, { i, p: rest(q, own > q.top + 2 ? clamp((y - q.top) / (own - q.top)) : 0), s: 0 });
    if (y < next.top) return void Object.assign(at, { i, p: rest(q, 1), s: clamp((y - own) / vh) });
  }
}
let on = -1, dim = false;
/** The words of a world fade as the camera leaves it (at once: they would slide up over the letters, or under the header); the
 *  header takes the colour of the one in front. */
function dress(): void {
  const reel = play.reel!, at = play.at, front = reel.front(at, true);
  parts.forEach((q, i) => {
    const o = !reel.ready[i] ? 1 : i === at.i ? (at.s && reel.ready[i + 1] ? 1 - ramp(0.01, 0.1, at.s) : 1) : i === at.i + 1 ? ramp(0.64, 0.95, at.s) : 1;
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
/** Keeps the visitor where they are while sections change height. */
function holding(change: () => void): void {
  const y = scrollY, q = parts.find((o) => o.el.getBoundingClientRect().bottom > 1), top = q?.el.getBoundingClientRect().top ?? 0, was = q?.el.offsetHeight ?? 0;
  change();
  if (y <= 2 || !q) return;
  // Someone deep in a section that got shorter goes to its end. Otherwise only if something above moved it: setting the
  // place would cut short a scroll that is on its way
  const is = q.el.offsetHeight, to = q.el.getBoundingClientRect().top + scrollY - (is < was ? Math.max(top, Math.min(0, innerHeight - is)) : top);
  if (Math.abs(to - scrollY) > 1) scrollTo({ top: to, behavior: 'instant' });
}

/* ── What the visitor makes: their own name, and the price they point at ── */
const input = film.querySelector<HTMLInputElement>('[data-yours]');
const priced = [...film.querySelectorAll<HTMLElement>('details[data-shape]')];
let mine = '', held: HTMLElement | null = priced[0] ?? null;
function tellWorlds(r: Reel): void {
  const b = parts.find((q) => q.id === 'name')?.box;
  void r.world('name')?.say(mine, b ? (b.w * vw) / (b.h * ch) : 2);
  if (held) r.world('prices')?.show(held.dataset.shape!, held.dataset.unit ?? '');
  play.due = true;
}
function tell(): void {
  const flat = film.querySelector<HTMLElement>('[data-yours-flat]');
  if (flat) (flat.textContent = mine), flat.closest('[data-world]')!.classList.toggle('is-yours', !!mine);
  film.querySelectorAll<HTMLElement>('[data-still-for]').forEach((p) => (p.hidden = p.dataset.stillFor !== held?.dataset.shape));
  if (play.reel) tellWorlds(play.reel);
}
function put(next: string): void {
  if (next === mine) return;
  mine = next;
  keep(mine);
  tell();
}

const play = new Player({
  ids: parts.map((q) => q.id), host, area: film, measure, locate, tell: tellWorlds, drawn: dress,
  seen: () => scrollY < film.offsetTop + film.offsetHeight,
  spot: (x, y) => [(x / vw) * 2 - 1, 1 - (y / ch) * 2],
  begins: () => root.classList.contains('film-on') || holding(() => root.classList.add('film-on')),
  ready: (i) => parts[i].el.classList.add('is-ready'),
  ends() {
    if (root.classList.contains('film-on')) holding(() => root.classList.remove('film-on'));
    parts.forEach((q) => (q.el.classList.remove('is-ready'), q.el.removeAttribute('data-on'), q.el.removeAttribute('data-dark'), (q.say.style.opacity = ''), (q.shown = 1)));
    on = -1;
    document.dispatchEvent(new Event('film:on'));
  },
});
new ResizeObserver(() => play.reel && (measure(), (play.due = true))).observe(film);

input?.addEventListener('input', () => put(clean(input.value)));
// Enter in the field goes where the button beside it goes
input?.form?.addEventListener('submit', (e) => {
  e.preventDefault();
  const to = input.form!.querySelector<HTMLAnchorElement>('a[href]');
  if (to) location.assign(to.href);
});
rows(priced, (r) => ((held = r), tell()));
priced[0]?.classList.add('is-up');
if (input) {
  if (!input.value) input.value = kept();
  put(clean(input.value));
}
