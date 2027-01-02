/** A page of worlds (docs/48-film.md). Each [data-world] is an ordinary section with its words and a still picture. Where
 *  the device can, one canvas behind them draws the same worlds live.
 *
 *  Scrolling chooses the world; the change to it is then played, start to finish, in about a second. So wherever a visitor
 *  stops there is one finished picture with its words, never half of two. Native scrolling throughout: every world is held
 *  in the window for a stretch of the page (World.astro), at the very place it has on the plain page, so nothing jumps when
 *  the 3D starts or stops. */
import { fill } from './flat';
import { Player, clamp, clean, keep, kept, rows } from './play';
import type { At, Id, Reel } from './reel';

const root = document.documentElement;
const film = document.querySelector<HTMLElement>('[data-reel]')!;
const host = film.querySelector<HTMLElement>('[data-reel-view]')!;
interface Part { el: HTMLElement; id: Id; inn: HTMLElement; seat: HTMLElement | null; top: number; box: At['seats'][number]; /** How far its own subject has arrived, 0 to 1. */ here: number }
const parts: Part[] = [...film.querySelectorAll<HTMLElement>('[data-world]')].map((el) => ({
  el, id: el.dataset.world as Id, inn: el.querySelector<HTMLElement>('[data-in]')!, seat: el.querySelector<HTMLElement>('[data-seat]'), top: 0, box: null, here: 0,
}));
/** Seconds to leave each world for the next. */
const TURN: Partial<Record<Id, number>> = { build: 1.1, sky: 0.95, bubble: 0.95, hair: 0.9, prices: 0.8 };
/** Where the website a world shows starts from, and where it has arrived; and the seconds that takes. */
const REST: Partial<Record<Id, number>> = { sky: 0.94, bubble: 0.98, hair: 0.98 }, FROM = 0.36, ARRIVE = 1;
let vw = 1, vh = 1, ch = 1;

/* ── Where things are ── */
function measure(): void {
  (vw = innerWidth), (vh = innerHeight), (ch = host.clientHeight || innerHeight);
  const y = scrollY;
  for (const q of parts) {
    // Words taller than the window are read by scrolling before the world lets go (World.astro)
    const set = `${q.inn.offsetHeight}px`;
    if (q.inn.style.getPropertyValue('--tall') !== set) q.inn.style.setProperty('--tall', set);
  }
  for (const q of parts) {
    q.top = q.el.getBoundingClientRect().top - parseFloat(getComputedStyle(q.el).marginTop) + y;
    const s = q.seat?.getBoundingClientRect(), o = q.inn.getBoundingClientRect();
    q.box = s && s.width && ch ? { x: (s.left + s.width / 2) / vw, y: (s.top - o.top + s.height / 2) / ch, w: s.width / vw, h: s.height / ch } : null;
  }
  play.at.seats = parts.map((q) => q.box);
}
/** The world the visitor has scrolled to: half-way to the next one, it is the next. One that has not loaded is an ordinary
 *  picture coming up from below, so that one has to have arrived. */
function goal(): number {
  const ready = play.reel?.ready ?? [];
  let i = 0;
  for (let k = 1; k < parts.length; k++) if (parts[k].top <= scrollY + (ready[k - 1] && ready[k] ? vh / 2 : 3)) i = k;
  return i;
}
/** What is shown, in worlds: 1 is the second one, 1.5 is half-way through the change to the third. */
let shown = -1, drift = 0;
function locate(): void {
  const { at, reel, calm } = play, go = goal(), dt = play.gone;
  const [a, b] = shown < go ? [Math.floor(shown), go] : [go, Math.ceil(shown)];
  // Straight there: at the start, while paused, and across anything that has not loaded
  if (shown < 0 || calm || !reel || parts.some((_, i) => i >= a && i <= b && !reel.ready[i])) {
    if (shown < 0 || !reel || reel.ready[go]) (shown = go), (parts[go].here = 1);
  } else {
    const far = go - shown, i = Math.floor(far > 0 ? shown : shown - 1e-6), v = Math.max(1 / (TURN[parts[clamp(i, 0, parts.length - 1)].id] ?? 1.1), Math.abs(far) / 1.3);
    shown = Math.abs(far) <= v * dt ? go : shown + Math.sign(far) * v * dt;
  }
  const i = Math.floor(shown), f = shown - i;
  parts.forEach((q, k) => ((k === i && !f) || (k === i + 1 && f > 0.35)) && (q.here = Math.min(1, q.here + dt / ARRIVE)));
  const p = (q?: Part) => (q && REST[q.id] ? FROM + (REST[q.id]! - FROM) * q.here : 0);
  // Words taller than the window carry what stands beside them along
  const v = host.getBoundingClientRect().top, lift = (q?: Part) => (q ? Math.max(0, (v - q.inn.getBoundingClientRect().top) / ch) : 0);
  // Scrolling is always answered: within a world, the camera rises a little
  const next = parts[go + 1]?.top ?? parts[go].top + vh, want = calm ? 0 : clamp((scrollY - parts[go].top) / Math.max(1, next - parts[go].top) + 0.5) - 0.5;
  drift += (want - drift) * (1 - Math.exp(-dt * 7));
  Object.assign(at, { i, s: f * 0.6 + f * f * (3 - 2 * f) * 0.4, p: p(parts[i]), q: p(parts[i + 1]), lift: lift(parts[i]), next: lift(parts[i + 1]), drift });
}
/** Mann's photo stands on the website being built: where that leans or comes nearer, so does he. (Further in, he is out of
 *  sight with the words.) */
const stands = film.querySelector<HTMLElement>('[data-stands]');
function stand(): void {
  const m = play.reel?.world('build')?.stand;
  if (stands && m && !play.at.i && play.at.s < 0.45) stands.style.transform = `matrix(${m.map((v, k) => (v * [1, 1, 1, 1, vw, ch][k]).toFixed(4)).join(',')})`;
}
/** The next world has to come to the front, its words with it, and the website it shows. */
function turning(): 'soon' | 'now' | null {
  const go = goal();
  return !play.reel?.ready[go] ? 'now' : shown !== go || parts[go].here < 1 ? 'soon' : null;
}
let was = '';
/** The words of a world are there when it is, and gone before it goes; the header takes the colour of the one in front. */
function dress(): void {
  stand();
  const reel = play.reel!, at = play.at, go = goal(), front = reel.ready[go] ? reel.front(at, true) : go;
  const says = !reel.ready[go] || Math.abs(shown - go) < 0.4 ? go : -1;
  // Behind the sweep of hair, whatever is in front is dark
  const dark = parts[at.i].id === 'hair' && at.s > 0.2 && at.s < 0.8;
  const now = `${front} ${dark} ${says} ${go}`;
  if (now === was) return;
  was = now;
  parts[says]?.el.setAttribute('data-met', '');
  parts.forEach((q, i) => (q.el.toggleAttribute('data-gone', i < go), q.el.toggleAttribute('data-said', i === says), q.el.toggleAttribute('data-on', i === front), q.el.toggleAttribute('data-dark', i === front && dark)));
  document.dispatchEvent(new Event('film:on'));
}
/* ── What the visitor makes: their own name, and the price they point at ── */
const input = film.querySelector<HTMLInputElement>('[data-yours]');
const priced = [...film.querySelectorAll<HTMLElement>('details[data-shape]')];
let mine = '', held: HTMLElement | null = priced[0] ?? null;
function tellWorlds(r: Reel): void {
  r.world('build')?.say(mine);
  if (held) r.world('prices')?.show(held.dataset.shape!, held.dataset.unit ?? '');
  play.due = true;
}
const flat = film.querySelector<HTMLElement>('[data-yours-flat]');
function tell(): void {
  if (flat) flat.closest('[data-world]')!.classList.toggle('is-yours', !!mine), fill(flat, mine, flat.parentElement!);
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
  ids: parts.map((q) => q.id), host, area: film, measure, locate, turning, tell: tellWorlds, drawn: dress,
  seen: () => film.getBoundingClientRect().bottom > 0,
  spot: (x, y) => [(x / vw) * 2 - 1, 1 - (y / ch) * 2],
  begins: () => root.classList.add('film-on'),
  ready: (i) => parts[i].el.classList.add('is-ready'),
  ends() {
    root.classList.remove('film-on');
    parts.forEach((q) => (q.el.classList.remove('is-ready'), ['data-on', 'data-dark', 'data-said', 'data-gone', 'data-met'].forEach((a) => q.el.removeAttribute(a))));
    (was = ''), (shown = -1);
    stands?.style.removeProperty('transform');
    document.dispatchEvent(new Event('film:on'));
    tell();
    // It stays as pictures: the first scroll fetches all of them, so nobody flicks to an empty world
    if (!(navigator as Navigator & { connection?: { saveData?: boolean } }).connection?.saveData)
      addEventListener('scroll', () => film.querySelectorAll<HTMLImageElement>('.still img').forEach((i) => (i.loading = 'eager')), { once: true, passive: true });
  },
});
const fits = new ResizeObserver(() => (play.reel ? (measure(), (play.due = true)) : tell()));
fits.observe(film);
// The room for a world's subject can change while the page does not: the opening gives some to the question about counting
// visits, and takes it back once that is answered.
for (const { seat } of parts) for (const e of [seat, seat?.parentElement]) if (e) fits.observe(e);
// Tabbing to something in another world goes to that world
film.addEventListener('focusin', (e) => {
  const el = e.target as HTMLElement, q = parts.find((o) => o.el.contains(el));
  if (!play.reel || !q || q === parts[goal()]) return;
  requestAnimationFrame(() => {
    measure();
    scrollTo({ top: q.top, behavior: 'instant' });
    const over = el.getBoundingClientRect().bottom + 16 - innerHeight;
    if (over > 0) scrollBy({ top: over, behavior: 'instant' });
  });
});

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
  // Not under the cursor of someone who is already in the field
  if (!input.value && document.activeElement !== input) input.value = kept();
  put(clean(input.value));
}
