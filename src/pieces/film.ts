/** A page's film (docs/46-pieces.md). The page scrolls like any page; each [data-scene] section names one shape, or
 *  several, and where you are on the page is how far the pieces have flown from one to the next. */
import { Stage, settled, wantsLive } from './stage';
import { clamp, lerp, smooth, type V3 } from './gl';
import { CREAM, INK, LIME } from './kit';
import { sceneBy, scenes, stillAt, type Scene, type Tone } from './scenes';
import { barColour, roomClass } from './places';
import { sign } from './shapes';

const root = document.documentElement;
const film = document.querySelector<HTMLElement>('[data-film]')!;
const host = film.querySelector<HTMLElement>('[data-film-view]')!;

interface Part { el: HTMLElement; top: number; end: number; near: number; keys: number[] }
/** One shape on the page's timeline: it holds from `from` to `to`, then the pieces leave for the next. */
interface Key { name: string; part: number; from: number; to: number }
const parts: Part[] = [];
const keys: Key[] = [];
film.querySelectorAll<HTMLElement>('[data-scene]').forEach((el, i) => {
  const names = el.dataset.scene!.split(' ');
  parts.push({ el, top: 0, end: 0, near: -1, keys: names.map((_, j) => keys.length + j) });
  names.forEach((name) => keys.push({ name, part: i, from: 0, to: 0 }));
});
let vh = innerHeight, target = 0, pos = 0;

function measure(): void {
  vh = host.clientHeight || innerHeight;
  const base = film.getBoundingClientRect().top + scrollY;
  for (const p of parts) {
    p.top = base + p.el.offsetTop;
    p.end = Math.max(p.top, p.top + p.el.offsetHeight - vh);
    // Several shapes share the section's stretch: each holds for a while, and they change in between
    const n = p.keys.length, step = (p.end - p.top) / Math.max(1, n + (n - 1) * 0.9);
    p.keys.forEach((k, j) => {
      keys[k].from = n > 1 ? p.top + j * step * 1.9 : p.top;
      keys[k].to = n > 1 ? keys[k].from + step : p.end;
    });
  }
  read();
}
/** Scroll position as a place in the film: 2.4 is four tenths of the way from shape 2 to shape 3. */
function place(y: number): number {
  for (let i = 0; i < keys.length - 1; i++) {
    if (y <= keys[i].to) return i;
    if (y < keys[i + 1].from) return i + (y - keys[i].to) / (keys[i + 1].from - keys[i].to);
  }
  return keys.length - 1;
}
const toneOf = (i: number): Tone => (keys[i].name === 'yours' ? room : sceneBy(keys[i].name).tone);

/* ── The words, the header's colour and the row of bricks ── */
const bricks = [...film.querySelectorAll<HTMLAnchorElement>('[data-brick]')];
const row = film.querySelector<HTMLElement>('[data-bricks]');
const slider = film.querySelector<HTMLInputElement>('[data-bricks-to]');
const hud = film.querySelector<HTMLElement>('[data-hud]');
const header = document.querySelector<HTMLElement>('[data-header]');
const follows = header?.classList.contains('hdr--home');
const bar = document.querySelector<HTMLMetaElement>('meta[name="theme-color"]');
let here = -1, dressed: Tone | '' = '';
function dress(tone: Tone): void {
  if (tone === dressed) return;
  dressed = tone;
  const c = roomClass[tone];
  for (const el of follows ? [header, hud] : [hud]) {
    el?.classList.remove('ink', 'lime', 'paper');
    el?.classList.add(c);
  }
  if (follows) bar?.setAttribute('content', barColour[c]);
}
function read(): void {
  const y = scrollY, live = stage.state === 'live';
  target = place(y);
  let at = 0;
  parts.forEach((p, i) => {
    if (y >= p.top - vh / 2) at = i;
    if (!live) return;
    const off = y < p.top ? p.top - y : y > p.end ? y - p.end : 0;
    // Gone before the pieces cross them, back once they have landed
    const near = Math.round((1 - smooth(clamp((off / vh - 0.1) / 0.36))) * 50) / 50;
    if (near !== p.near) p.el.style.setProperty('--near', String((p.near = near)));
  });
  if (live) dress(toneOf(Math.min(keys.length - 1, Math.round(target + 0.02))));
  else dress(toneOf(parts[parts.reduce((n, p, i) => (y + 36 >= p.top ? i : n), 0)].keys[0]));
  if (at !== here) {
    here = at;
    parts.forEach((p, i) => p.el.classList.toggle('is-here', i === here));
    bricks.forEach((b, i) => {
      b.parentElement!.classList.toggle('is-laid', i <= here);
      if (i === here) b.setAttribute('aria-current', 'step');
      else b.removeAttribute('aria-current');
    });
    if (slider) (slider.value = String(here)), slider.setAttribute('aria-valuetext', bricks[here].textContent!.trim());
  }
  if (live) stage.nudge();
}

/* Under a thumb the bricks are one control: drag along them and the film runs; let go and you're at the nearest scene. */
const calm = matchMedia('(prefers-reduced-motion: reduce)');
const goTo = (n: number, how: ScrollBehavior = 'instant') => {
  const i = Math.min(Math.floor(n), parts.length - 2);
  if (i >= 0) scrollTo({ top: lerp(parts[i].top, parts[i + 1].top, n - i), behavior: how });
};
let drag = -1;
const under = (x: number) => {
  const r = row!.getBoundingClientRect(), w = r.width / bricks.length;
  return clamp((x - r.left - w / 2) / (r.width - w)) * (parts.length - 1);
};
row?.addEventListener('pointerdown', (e) => {
  if (e.pointerType === 'mouse') return;
  row.setPointerCapture(e.pointerId);
  goTo((drag = under(e.clientX)));
});
row?.addEventListener('pointermove', (e) => {
  if (drag >= 0) goTo((drag = under(e.clientX)));
});
const settle = () => {
  if (drag >= 0) goTo(Math.round(drag), calm.matches ? 'instant' : 'smooth');
  drag = -1;
};
row?.addEventListener('pointerup', settle);
row?.addEventListener('pointercancel', settle);
slider?.addEventListener('input', () => goTo(Number(slider.value)));

/* ── Lists whose rows each have a shape: point at one and the pieces go and make it ── */
const rows = [...film.querySelectorAll<HTMLElement>('[data-shape]')];
let held = -1, up = -1;
for (const r of rows) {
  const k = keys.findIndex((x) => x.name === r.dataset.shape && parts[x.part].el.contains(r));
  const hold = () => ((held = k), stage.nudge()), let_ = () => ((held = -1), stage.nudge());
  r.addEventListener('pointerenter', (e) => e.pointerType === 'mouse' && hold());
  r.addEventListener('pointerleave', let_);
  r.addEventListener('focusin', () => r.matches(':focus-visible, :has(:focus-visible)') && hold());
  r.addEventListener('focusout', let_);
}

/* ── The visitor's own name, in bricks as they type it ── */
const form = film.querySelector<HTMLFormElement>('[data-yours]');
const input = form?.querySelector<HTMLInputElement>('input[type="text"]');
const flat = film.querySelector<HTMLElement>('[data-yours-sign]');
const last = film.querySelector<HTMLElement>('[data-hello]');
const KEY = 'pieces:name';
let name = '', room: Tone = 'ink', redraw = 0;
/** The sign is rebuilt under a second name each time, so the pieces can fly from the old one to the new. */
let sign0 = 'yours', sign1 = 'yours', swap = 1;
const clean = (s: string) => s.replace(/\s+/g, ' ').trim().slice(0, 24);
const colours: Record<Tone, V3> = { ink: LIME, lime: INK, cream: INK };
function rebuild(): void {
  const w = stage.world;
  if (!w || !form) return;
  sign0 = sign1;
  sign1 = sign0 === 'yours:a' ? 'yours:b' : 'yours:a';
  const s: Scene = { ...scenes.yours, shape: sign(name || 'Your name', colours[room], { e: room === 'ink' ? 0.3 : 0 }), tone: room, fly: [0.35, 0.7, -1, 1] };
  w.define(sign1, s);
  swap = 0;
  stage.nudge();
}
function put(next: string): void {
  if (next === name) return;
  name = next;
  try {
    if (name) sessionStorage.setItem(KEY, name);
    else sessionStorage.removeItem(KEY);
  } catch { /* private browsing: the sign still changes, the form just isn't filled in */ }
  if (flat) flat.textContent = name;
  if (last) last.textContent = name ? `One message builds ${name}.` : last.dataset.hello!;
  clearTimeout(redraw);
  redraw = window.setTimeout(rebuild, 70);
}
input?.addEventListener('input', () => put(clean(input.value)));
form?.addEventListener('change', (e) => {
  const on = e.target as HTMLInputElement;
  if (on.type !== 'radio') return;
  room = on.value as Tone;
  const part = form.closest('[data-scene]')!;
  part.classList.remove('ink', 'lime', 'paper');
  part.classList.add(roomClass[room]);
  rebuild();
  read();
});
form?.addEventListener('submit', (e) => {
  e.preventDefault();
  if (!name) return input?.focus();
  location.assign(form.action + (form.dataset.hash ?? ''));
});

/* ── Each frame ── */
const stage: Stage = new Stage(host, film, {
  begin(w) {
    pos = target = place(scrollY);
    sign0 = sign1 = 'yours';
    swap = 1;
    if (name || room !== 'ink') rebuild();
    // The rest of the shapes, one at a time, while the page is idle
    const todo = keys.map((k) => k.name);
    const next = () => {
      const n = todo.shift();
      if (!n || stage.world !== w) return;
      w.make(n);
      'requestIdleCallback' in window ? requestIdleCallback(next) : setTimeout(next, 60);
    };
    setTimeout(next, 400);
  },
  update(L, _t, dt) {
    const goal = held >= 0 && Math.abs(target - held) < parts[keys[held].part].keys.length ? held : target, d = goal - pos;
    pos += d * (1 - Math.exp(-dt * (Math.abs(d) > 1.5 ? 7 : 4.4)));
    if (Math.abs(d) < 0.0006) pos = goal;
    const i = Math.min(Math.floor(pos), keys.length - 1), j = Math.min(i + 1, keys.length - 1), f = pos - i;
    const made = (k: number, n: string) => (keys[k].name === 'yours' ? n : keys[k].name);
    if (swap < 1 && dt > 0) swap = Math.min(1, swap + dt * 1.5);
    if (keys[i].name === 'yours' && swap < 1 && f < 0.02) (L.a = sign0), (L.b = sign1), (L.t = swap);
    else (L.a = made(i, sign1)), (L.b = made(j, sign1)), (L.t = f);
    const at = (k: number) => clamp((scrollY - keys[k].from) / Math.max(1, keys[k].to - keys[k].from));
    L.at = keys[i].to > keys[i].from ? [at(i), at(j)] : [0.5, 0.5];
    if (rows.length) {
      const now = f < 0.5 ? i : j;
      if (now !== up) (up = now), rows.forEach((r) => r.classList.toggle('is-up', keys[up].name === r.dataset.shape));
    }
  },
});
stage.time = stillAt(keys[0].name);

/* ── Play and pause ── */
const button = film.querySelector<HTMLButtonElement>('[data-film-button]');
function label(): void {
  if (!button) return;
  const live = stage.state === 'live', on = live && !stage.paused;
  button.dataset.state = on ? 'pause' : 'play';
  button.setAttribute('aria-label', on ? 'Pause the animation' : live ? 'Play the animation' : 'Play the 3D animation');
  button.toggleAttribute('data-busy', stage.state === 'loading');
}
button?.addEventListener('click', (e) => {
  e.stopPropagation();
  if (stage.state === 'live') stage.pause(!stage.paused), label();
  else void stage.start();
});
let greeted = false;
stage.onState = (s) => {
  label();
  if (s === 'live' && !greeted) {
    greeted = true;
    split();
    // It was a picture until now: a wave through the pieces says it isn't
    setTimeout(() => stage.world?.shock(0, 0.1), 250);
  }
  parts.forEach((p) => ((p.near = -1), s !== 'live' && p.el.style.removeProperty('--near')));
  read();
};
/** Headings arrive a word at a time, turning up like bricks being laid. The first one is already there. */
function split(): void {
  for (const p of parts.slice(1)) {
    for (const h of p.el.querySelectorAll<HTMLElement>('[data-words]')) {
      let i = 0;
      for (const t of [...h.childNodes]) {
        if (t.nodeType !== 3) continue;
        const out = document.createDocumentFragment();
        for (const word of t.textContent!.split(/(\s+)/)) {
          if (!word.trim()) out.append(word);
          else {
            const s = document.createElement('span');
            s.className = 'word';
            s.style.setProperty('--i', String(i++));
            s.textContent = word;
            out.append(s);
          }
        }
        t.replaceWith(out);
      }
    }
  }
}

// The first measurement is the observer's own first call: it comes right after the browser's layout, before that frame is
// painted. Measuring here instead made a slow phone lay the page out twice (gate M7, 22 Dec 2026).
let placed = false;
new ResizeObserver(() => {
  measure();
  if (placed) return;
  placed = true;
  addEventListener('scroll', read, { passive: true });
}).observe(document.body);
// A name typed before this ran, or kept from before (the browser's Back button)
try {
  if (input && !input.value) input.value = sessionStorage.getItem(KEY) ?? '';
} catch { /* nothing kept */ }
if (input?.value) put(clean(input.value));
const picked = form?.querySelector<HTMLInputElement>('input[type="radio"]:checked');
if (picked && picked.value !== room) picked.dispatchEvent(new Event('change', { bubbles: true }));

void settled().then(async () => {
  if (wantsLive() && (await stage.start())) return;
  if (await stage.can()) film.classList.add('can-play');
  label();
});
