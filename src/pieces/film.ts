/** The bricks on a page (docs/47-sharp.md). Each [data-spot] is a box in the ordinary layout, with a picture of its shape in
 *  it. Where the device can, one set of bricks takes the pictures' place and flies from spot to spot as you reach them:
 *  always all the way, so wherever you stop there is a finished shape. */
import { Stage, settled, wantsLive } from './stage';
import { clamp } from './gl';
import { STILL, isPicture, sceneBy, type Tone } from './scenes';
import type { Box, World } from './world';

const film = document.querySelector<HTMLElement>('[data-film]')!;
const host = film.querySelector<HTMLElement>('[data-film-view]')!;

/* ── The page: its rooms from top to bottom, and the spots in them ── */
interface Room { el: HTMLElement; tone: Tone; top: number; end: number }
interface Spot { el: HTMLElement; name: string; tone: Tone; picture: boolean; box: Box; built: boolean; sticks: boolean }
const toneOf = (el: Element | null): Tone => (el?.classList.contains('lime') ? 'lime' : el?.classList.contains('paper') ? 'cream' : 'ink');
const rooms: Room[] = [...film.querySelectorAll<HTMLElement>('[data-room]')].map((el) => ({ el, tone: toneOf(el), top: 0, end: 0 }));
const spots: Spot[] = [...film.querySelectorAll<HTMLElement>('[data-spot]')].map((el) => {
  const name = el.dataset.spot!;
  return { el, name, tone: toneOf(el.closest('[data-room]')), picture: isPicture(name), box: { x: 0, y: 0, w: 1, h: 1 }, built: false, sticks: false };
});
function place(s: Spot, o: DOMRect): void {
  const b = s.el.getBoundingClientRect();
  s.box = { x: b.left - o.left, y: b.top - o.top, w: b.width, h: b.height };
}
/** Places on the page, measured from the top of the film. */
function measure(): void {
  const o = film.getBoundingClientRect();
  for (const r of rooms) {
    const b = r.el.getBoundingClientRect();
    r.top = b.top - o.top;
    r.end = b.bottom - o.top;
  }
  for (const s of spots) {
    place(s, o);
    s.sticks = [s.el, s.el.closest('[data-sticks]')].some((el) => el && getComputedStyle(el).position === 'sticky');
  }
  stage.wake();
}

/* ── What the visitor makes: their own name, and the price they point at ── */
const KEY = 'pieces:name';
const input = film.querySelector<HTMLInputElement>('[data-yours]');
const clean = (s: string) => s.replace(/\s+/g, ' ').trim().slice(0, 24);
let mine = '', hello = '', held = '', said = '';
const rows = [...film.querySelectorAll<HTMLElement>('[data-shape]')];
/** What a spot holds right now: the visitor's name, a hello, the price they point at, or its own shape. */
function nameOf(s: Spot): string {
  const asks = s.el.dataset.asks, who = (hello || mine).toUpperCase();
  if (said && (asks === 'hello' || asks === 'sent')) return said;
  if (asks === 'name' && mine) return mine.toUpperCase();
  if (asks === 'hello' && who) return `HI ${who}`;
  if (asks === 'rows' && held) return held;
  return s.name;
}
const shapeOf = (s: Spot) => `${nameOf(s)}@${s.tone}`;
/** The same in type, for where there are no live bricks. */
function tell(): void {
  for (const s of spots) {
    const flat = s.el.querySelector('[data-yours-flat]'), n = nameOf(s);
    if (!flat) continue;
    flat.textContent = n === s.name ? '' : n;
    s.el.classList.toggle('is-yours', n !== s.name);
  }
  stage.wake();
}
function put(next: string): void {
  if (next === mine) return;
  mine = next;
  try {
    if (mine) sessionStorage.setItem(KEY, mine);
    else sessionStorage.removeItem(KEY);
  } catch { /* private browsing: the bricks still change, the contact form just isn't filled in */ }
  tell();
}
input?.addEventListener('input', () => put(clean(input.value)));
// On the contact page they greet whoever is filling in the form, and answer once it is sent
document.querySelectorAll<HTMLInputElement>('[data-hello]').forEach((el) => el.addEventListener('input', () => ((hello = clean(el.value).split(' ')[0].slice(0, 12)), tell())));
document.addEventListener('pieces:say', (e) => ((said = (e as CustomEvent<string>).detail), tell()));
// Enter in the field goes where the button beside it goes
input?.form?.addEventListener('submit', (e) => {
  e.preventDefault();
  const to = input.form!.querySelector<HTMLAnchorElement>('a[href]');
  if (to) location.assign(to.href);
});
function hold(shape: string): void {
  if (!shape || shape === held) return;
  held = shape;
  rows.forEach((r) => r.classList.toggle('is-up', r.dataset.shape === held));
  tell();
}
for (const r of rows) {
  r.addEventListener('pointerenter', (e) => e.pointerType === 'mouse' && hold(r.dataset.shape!));
  r.addEventListener('focusin', () => hold(r.dataset.shape!));
  r.addEventListener('toggle', () => (r as HTMLDetailsElement).open && hold(r.dataset.shape!));
}

/* ── From spot to spot ── */
interface Stop { spot: Spot; id: string }
let now: Stop, next: Stop | null = null, t = 0, clock = STILL, shut = 0;
/** The spot nearest the middle of the window; the one the bricks are at keeps them a little longer. */
function wanted(y: number): Stop {
  const mid = y + innerHeight / 2, at = (next ?? now).spot;
  // Two pictures side by side: the second is built as soon as the first one stands, and then the bricks stay
  const seen = (s: Spot) => clamp((Math.min(s.box.y + s.box.h, y + innerHeight) - Math.max(s.box.y, y)) / Math.min(s.box.h, innerHeight));
  if (!next && at.picture && at.built) {
    const other = spots.find((s) => s.picture && !s.built && seen(s) > 0.6);
    if (other) return { spot: other, id: shapeOf(other) };
  }
  let best = spots[0], d = Infinity;
  for (const s of spots) {
    const c = s.box.y + s.box.h / 2, e = Math.abs(c - mid) - (s === at ? innerHeight * 0.06 : 0);
    if (e < d) (d = e), (best = s);
  }
  if (best !== at && best.picture && best.built && at.picture && seen(at) > 0.5) best = at;
  return { spot: best, id: shapeOf(best) };
}
const same = (a: Stop, b: Stop) => a.id === b.id && a.spot === b.spot;
function built(s: Spot): void {
  s.built = true;
  s.el.classList.add('is-built');
}
const stage: Stage = new Stage(host, film, {
  begin(w: World) {
    const y = Math.max(0, -film.getBoundingClientRect().top);
    now = { spot: spots[0], id: '' };
    next = null;
    now = wanted(y);
    t = shut = 0;
    // Pictures already passed, and the one on screen, are there; the rest wait for their bricks
    for (const s of spots) if (s.picture && (s === now.spot || s.box.y < y)) built(s);
    clock = STILL + 0.5;
    // The other shapes, one at a time, while the page is idle
    const todo = spots.map(shapeOf);
    const make = () => {
      const id = todo.shift();
      if (!id || stage.world !== w) return;
      w.make(id);
      'requestIdleCallback' in window ? requestIdleCallback(make) : setTimeout(make, 60);
    };
    setTimeout(make, 400);
  },
  update(L, y, dt) {
    const stuck = spots.filter((s) => s.sticks);
    if (stuck.length) {
      const o = film.getBoundingClientRect();
      stuck.forEach((s) => place(s, o));
    }
    const want = wanted(y);
    if (next) {
      // Finish the flight first, sooner if the page has already moved on
      const typed = next.spot === now.spot;
      t += (dt / (typed ? 0.62 : 1.3)) * (same(want, next) ? 1 : 2.2);
      if (t >= 1) (now = next), (next = null), (t = 0), (clock = STILL), (shut = 0);
    }
    if (!next && !same(want, now)) (next = want), (t = 0);
    // Passed before the bricks could get there: the picture is simply there
    for (const s of spots) if (s.picture && !s.built && s !== now.spot && s !== next?.spot && s.box.y + s.box.h / 2 < y + innerHeight / 2) built(s);
    const act = !stage.paused && !!sceneBy(...split(now.id)).act;
    if (!next && act) clock += dt;
    // A picture that has landed closes its seams, and the page's own image takes over
    const lands = !next && now.spot.picture;
    if (lands && shut < 1) {
      shut = clamp(shut + dt / 0.25);
      if (shut === 1) built(now.spot);
    }
    const at = (s: Spot): Box => ({ ...s.box, y: s.box.y - y });
    const edge = rooms.find((r) => r.end > y && r.end < y + innerHeight), i = edge ? rooms.indexOf(edge) : rooms.findIndex((r) => r.end > y);
    Object.assign(L, {
      a: now.id, b: next?.id ?? now.id, t, boxA: at(now.spot), boxB: at((next ?? now).spot), clockA: clock, clockB: STILL, flat: next ? 0 : shut,
      up: rooms[Math.max(0, i)].tone, down: rooms[Math.min(rooms.length - 1, Math.max(0, i) + 1)].tone, edge: edge ? edge.end - y : 1e5,
    });
    return !!next || act || (lands && shut < 1);
  },
});
function split(id: string): [string, Tone] {
  const i = id.lastIndexOf('@');
  return [id.slice(0, i), id.slice(i + 1) as Tone];
}

/* ── Play and pause ── */
const buttons = document.querySelectorAll<HTMLButtonElement>('[data-film-button]');
function label(): void {
  const live = stage.state === 'live', on = live && !stage.paused;
  for (const b of buttons) {
    b.dataset.state = on ? 'pause' : 'play';
    b.setAttribute('aria-label', on ? 'Pause the animation' : live ? 'Play the animation' : 'Play the 3D animation');
    b.toggleAttribute('data-busy', stage.state === 'loading');
  }
}
for (const b of buttons) b.addEventListener('click', (e) => {
  e.stopPropagation();
  if (stage.state === 'live') stage.pause(!stage.paused), label();
  else void stage.start();
});
stage.onState = (s) => {
  label();
  // No bricks to bring them: every picture is simply there
  if (s !== 'live') spots.forEach((p) => p.el.classList.remove('is-built'));
};

/* ── Begin ── */
// The first measurement is the observer's own first call: it comes right after the browser's layout, before that frame is
// painted. Measuring here instead made a slow phone lay the page out twice (gate M7, 22 Dec 2026).
let placed = false;
new ResizeObserver(() => {
  measure();
  if (placed) return;
  placed = true;
  addEventListener('scroll', () => stage.wake(), { passive: true });
}).observe(film);
// A name typed before this ran, or kept from before (the browser's Back button)
let kept = '';
try {
  kept = sessionStorage.getItem(KEY) ?? '';
} catch { /* nothing kept */ }
if (input && !input.value) input.value = kept;
put(clean(input?.value || kept));

void settled().then(async () => {
  if (wantsLive() && (await stage.start())) return;
  if (await stage.can()) document.documentElement.classList.add('can-play');
  label();
});
