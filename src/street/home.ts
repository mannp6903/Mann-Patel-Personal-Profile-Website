/** Home's night walk (docs/45-the-street.md): the page scrolls as any page does; where you are on it is where you are on
 *  the street. Each [data-stop] section names a shot; the camera rests while the section is pinned and walks between. */
import { Stage } from './stage';
import { between, shots, tallness, type Shot, type ShotName } from './shots';
import { clamp, lin, lerp, smooth, type V3 } from './gl';

const root = document.documentElement;
const host = document.querySelector<HTMLElement>('[data-street]')!;
interface Stop { el: HTMLElement; shot: Shot; name: ShotName; top: number; end: number; near: number; side: string; time: number }
const stops: Stop[] = [...document.querySelectorAll<HTMLElement>('[data-stop]')].map((el) => ({
  el, name: el.dataset.stop as ShotName, shot: shots[el.dataset.stop as ShotName] as Shot, top: 0, end: 0, near: -1,
  side: el.dataset.side ?? 'left', time: Number(el.dataset.time),
}));
let vh = innerHeight, target = 0, pos = 0, tall = 0;

function measure(): void {
  vh = host.clientHeight || innerHeight;
  tall = tallness(host.clientWidth, vh);
  for (const s of stops) {
    s.top = s.el.offsetTop;
    s.end = Math.max(s.top, s.top + s.el.offsetHeight - vh);
  }
  read();
}
/** Scroll position as a place on the walk: 2.4 is four tenths of the way from stop 2 to stop 3. */
function place(y: number): number {
  for (let i = 0; i < stops.length - 1; i++) {
    if (y < stops[i].end) return i;
    if (y < stops[i + 1].top) return i + (y - stops[i].end) / (stops[i + 1].top - stops[i].end);
  }
  return stops.length - 1;
}
/** How far through a stop's pinned stretch the page is, 0 to 1. */
const within = (name: ShotName) => {
  const s = stops.find((x) => x.name === name);
  return s ? clamp((scrollY - s.top) / Math.max(1, s.end - s.top)) : 0;
};

/* ── The words, the shade behind them, the clock and the lit windows ── */
const shades = [...document.querySelectorAll<HTMLElement>('[data-shade]')];
const clock = document.querySelector<HTMLElement>('[data-night-clock]');
const windows = [...document.querySelectorAll<HTMLAnchorElement>('[data-window]')];
const row = document.querySelector<HTMLElement>('[data-walk]');
const slider = document.querySelector<HTMLInputElement>('[data-walk-to]');
let shown = '', at = -1;
/** The words and their shade fade only over the live street; over the stills it was unseen work at every scroll. */
let fades = false;
host.addEventListener('street:live', () => ((fades = true), read()));
function read(): void {
  target = place(scrollY);
  const y = scrollY;
  const weight: Record<string, number> = { left: 0, right: 0, sky: 0, none: 0 };
  let here = 0;
  stops.forEach((s, i) => {
    if (y >= s.top - vh / 2) here = i;
    if (!fades) return;
    const off = y < s.top ? s.top - y : y > s.end ? y - s.end : 0;
    const near = Math.round((1 - smooth(clamp((off / vh - 0.2) / 0.42))) * 50) / 50;
    if (near !== s.near) {
      s.near = near;
      s.el.style.setProperty('--near', String(near));
    }
    weight[s.side] = Math.max(weight[s.side], near);
  });
  if (fades) for (const el of shades) el.style.opacity = String(weight[el.dataset.shade!] ?? 0);
  if (here !== at) {
    at = here;
    windows.forEach((w, i) => {
      w.parentElement!.classList.toggle('is-lit', i <= here);
      w.parentElement!.classList.toggle('is-here', i === here);
      if (i === here) w.setAttribute('aria-current', 'step');
      else w.removeAttribute('aria-current');
    });
    if (slider) (slider.value = String(here)), slider.setAttribute('aria-valuetext', windows[here].textContent!.trim());
  }
  const i = Math.floor(target), t = target - i;
  const min = Math.round(lerp(stops[i].time, stops[Math.min(i + 1, stops.length - 1)].time, t)) % 1440;
  const h = Math.floor(min / 60), text = `${h % 12 || 12}:${String(min % 60).padStart(2, '0')} ${h < 12 ? 'AM' : 'PM'}`;
  if (clock && text !== shown) clock.textContent = shown = text;
  stage.nudge();
}

/* ── Under a thumb the windows are one control: drag along them and the night goes by; let go and you're at the nearest stop ── */
const walkTo = (n: number, how: ScrollBehavior = 'instant') => {
  const i = Math.min(Math.floor(n), stops.length - 2);
  scrollTo({ top: lerp(stops[i].top, stops[i + 1].top, n - i), behavior: how });
};
const calm = matchMedia('(prefers-reduced-motion: reduce)');
let drag = -1;
const under = (x: number) => {
  const r = row!.getBoundingClientRect(), w = r.width / windows.length;
  return clamp((x - r.left - w / 2) / (r.width - w)) * (stops.length - 1);
};
row?.addEventListener('pointerdown', (e) => {
  if (e.pointerType === 'mouse') return;
  row.setPointerCapture(e.pointerId);
  walkTo((drag = under(e.clientX)));
});
row?.addEventListener('pointermove', (e) => {
  if (drag >= 0) walkTo((drag = under(e.clientX)));
});
const settle = () => {
  if (drag >= 0) walkTo(Math.round(drag), calm.matches ? 'instant' : 'smooth');
  drag = -1;
};
row?.addEventListener('pointerup', settle);
row?.addEventListener('pointercancel', settle);
slider?.addEventListener('input', () => walkTo(Number(slider.value)));

/* ── The empty shop: whatever you type goes up in lights ── */
const form = document.querySelector<HTMLFormElement>('[data-yours]');
const input = form?.querySelector<HTMLInputElement>('input[type="text"]');
const flat = document.querySelector<HTMLElement>('[data-yours-sign]');
const hello = document.querySelector<HTMLElement>('[data-hello]');
const KEY = 'street:name';
let name = '', neon: V3 = lin('#ff6a4d'), lit = 0, since = 0, burst = -1, redraw = 0;
const clean = (s: string) => s.replace(/\s+/g, ' ').trim().slice(0, 24);
function put(next: string): void {
  if (next === name) return;
  if (next && !name) (since = stage.time), (burst = 0);
  if (!next) burst = -1;
  name = next;
  try {
    if (name) sessionStorage.setItem(KEY, name);
    else sessionStorage.removeItem(KEY);
  } catch { /* private browsing: the sign still lights, the form just isn't filled in */ }
  if (flat) flat.textContent = name || flat.dataset.yoursSign!;
  if (hello) hello.textContent = name ? `Good morning, ${name}.` : 'Good morning.';
  root.classList.toggle('has-name', !!name);
  clearTimeout(redraw);
  redraw = window.setTimeout(() => (stage.world?.sign(name), stage.nudge()), 60);
}
function colour(): void {
  const on = form?.querySelector<HTMLInputElement>('input[type="radio"]:checked');
  if (!on) return;
  neon = lin(getComputedStyle(root).getPropertyValue(`--neon-${on.value}`).trim());
  stage.world?.sign(name);
  stage.nudge();
}
input?.addEventListener('input', () => put(clean(input.value)));
form?.addEventListener('change', colour);
form?.addEventListener('submit', (e) => {
  e.preventDefault();
  if (!name) return input?.focus();
  location.assign(form.action + (form.dataset.hash ?? ''));
});

/* ── The five services: the one you point at (or scroll to) lifts off its plinth ── */
const rows = [...document.querySelectorAll<HTMLElement>('[data-thing]')];
let held = -1, thing = -1, slide = 0;
rows.forEach((r, i) => {
  r.addEventListener('pointerenter', () => (held = i));
  r.addEventListener('pointerleave', () => (held = -1));
  r.addEventListener('focusin', () => (held = i));
  r.addEventListener('focusout', () => (held = -1));
});

/* ── Each frame ── */
/** The rooftop sign comes on letter by letter once, the first time the live street appears. */
const spark = (i: number, t: number) => {
  const at = 0.5 + i * 0.13 + (i === 1 || i === 5 ? 0.9 : 0), d = t - at;
  if (t < 0.25) return 1 - t * 3.6;
  if (d < 0) return 0.1;
  return d < 0.34 ? (Math.sin(d * 78 + i) > 0.1 ? 1.15 : 0.18) : 1;
};
let born = -1;
const stage: Stage = new Stage(host, {
  update(L, t, dt) {
    const d = target - pos;
    pos += d * (1 - Math.exp(-dt * (Math.abs(d) > 1.5 ? 7 : 4.6)));
    if (Math.abs(d) < 0.0004) pos = target;
    const i = Math.min(Math.floor(pos), stops.length - 1), j = Math.min(i + 1, stops.length - 1);
    between(L, stops[i].shot, stops[j].shot, smooth(smooth(pos - i) * 0.35 + (pos - i) * 0.65), tall);
    if (born < 0) born = t;
    L.letters = Array.from({ length: 9 }, (_, k) => (scrollY < vh && t - born < 4 ? spark(k, t - born) : 1));
    // Krish's own page scrolls inside its window while you stand there
    L.scroll.krish = lerp(L.scroll.krish, within('krish') * 0.55, 1 - Math.exp(-dt * 3));
    // The things on the plinths
    const shop = stops.findIndex((s) => s.name === 'studio');
    const next = held >= 0 ? held : Math.abs(pos - shop) < 0.25 ? Math.min(4, Math.floor(within('studio') * 5)) : -1;
    if (next !== thing) {
      thing = next;
      rows.forEach((r, k) => r.classList.toggle('is-up', k === thing));
    }
    L.thing = thing;
    // A narrow window can't hold all five, so the camera slides along the shelf to the one in hand
    const reach = clamp(1 - Math.abs(pos - shop) * 2.2);
    slide += ((thing < 0 ? 0 : (thing - 2) * lerp(0.12, 1.25, tall)) * reach - slide) * (1 - Math.exp(-dt * 3.4));
    L.eye[0] += slide;
    L.aim[0] += slide;
    // The empty shop
    lit += ((name ? 1 : 0) - lit) * (1 - Math.exp(-dt * 5));
    const on = t - since, buzz = name && on < 0.7 ? (Math.sin(on * 61) * Math.sin(on * 23) > -0.15 ? 1 : 0.15) : 1;
    L.neon = neon;
    L.neonOn = lit * buzz;
    L.power.yours = Math.max(lit * buzz, stops[j].name === 'morning' && i !== j ? (pos - i) * lit : 0);
    L.tint = name ? [lerp(0.72, neon[0], 0.8 * lit), lerp(0.74, neon[1], 0.8 * lit), lerp(0.8, neon[2], 0.8 * lit)] : [0.72, 0.74, 0.8];
    L.lease = 1 - lit;
    L.flip = smooth(clamp(name ? (on - 0.5) * 1.8 : 0));
    if (burst >= 0) burst = burst > 5 ? -1 : burst + dt;
    L.burst = burst;
  },
});

/* ── Pause ── */
const pause = document.querySelector<HTMLButtonElement>('[data-street-pause]');
pause?.addEventListener('click', () => {
  const on = pause.getAttribute('aria-pressed') !== 'true';
  pause.setAttribute('aria-pressed', String(on));
  stage.pause(on);
});

// The first measurement is the observer's own first call: it comes right after the browser's layout, before that frame is
// painted. Measuring here instead made a slow phone lay the page out twice (gate M7, 22 Dec 2026).
let placed = false;
new ResizeObserver(() => {
  measure();
  if (placed) return;
  placed = true;
  pos = target;
  addEventListener('scroll', read, { passive: true });
}).observe(document.body);
// A name typed before this script ran, or kept from before (the browser's Back button): the sign has it either way
try {
  if (input && !input.value) input.value = sessionStorage.getItem(KEY) ?? '';
} catch { /* nothing kept */ }
if (input?.value) put(clean(input.value));
void stage.start().then((ok) => {
  if (ok) colour(); // the browser may have kept another colour ticked; this also puts the name up
});
