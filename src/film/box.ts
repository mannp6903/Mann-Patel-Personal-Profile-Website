/** One thing in 3D in a box among a page's words (docs/48-film.md, src/components/film/Box.astro): a few letters, or a price
 *  on its disc. Its picture stands in the box from the first paint; the live one takes its place on the same background. */
import { fill } from './flat';
import { Player, clean, kept, rows } from './play';
import type { Reel } from './reel';
import type { Room } from '../lib/rooms';

const box = document.querySelector<HTMLElement>('[data-box]')!;
const host = box.querySelector<HTMLElement>('[data-box-view]')!;
const flat = box.querySelector<HTMLElement>('[data-yours-flat]');
const first = box.dataset.say!, asks = box.dataset.asks, tone = box.dataset.tone as Room;
const isPrice = box.dataset.box === 'prices';
let seen = true, said = '', hello = asks === 'hello' ? clean(kept()) : '', held = { text: first, unit: box.dataset.unit ?? '' };

/** What stands there now: the answer once a form is sent, a hello to whoever is filling it in, or the row pointed at. */
const now = () => said || (hello ? `HI ${hello.toUpperCase()}` : held.text);
const ratio = () => box.clientWidth / Math.max(1, box.clientHeight);
function tellWorld(r: Reel): void {
  if (isPrice) r.world('prices')!.show(held.text, held.unit);
  else r.world('sign')!.say(now(), ratio());
  play.due = true;
}
/** The same in type or in its own picture, for where nothing is live. */
function tell(): void {
  if (isPrice) box.querySelectorAll<HTMLElement>('[data-still-for]').forEach((p) => (p.hidden = p.dataset.stillFor !== held.text));
  else if (flat) box.classList.toggle('is-yours', now() !== first), fill(flat, now() === first ? '' : now(), box);
  if (play.reel) tellWorld(play.reel);
}

const play = new Player({
  ids: [isPrice ? 'prices' : 'sign'], host, area: box.closest<HTMLElement>('[data-room]')!,
  seen: () => seen,
  measure() {
    const a = box.getBoundingClientRect(), b = host.getBoundingClientRect();
    play.at.seats = [b.width && b.height ? { x: (a.left + a.width / 2 - b.left) / b.width, y: (a.top + a.height / 2 - b.top) / b.height, w: a.width / b.width, h: a.height / b.height } : null];
  },
  locate: () => {},
  spot(x, y) {
    const b = host.getBoundingClientRect();
    return [((x - b.left) / b.width) * 2 - 1, 1 - ((y - b.top) / b.height) * 2];
  },
  tell(r) {
    if (isPrice) r.world('prices')!.plain();
    else r.world('sign')!.tone = tone;
    tellWorld(r);
  },
  ready: () => box.classList.add('is-ready'),
  ends: () => (box.classList.remove('is-ready'), tell()),
});
new IntersectionObserver((e) => ((seen = e.at(-1)!.isIntersecting), play.wake())).observe(host);
// A box that changes shape may break its words into other lines
new ResizeObserver(() => tell()).observe(box);

if (asks === 'rows') rows([...document.querySelectorAll<HTMLElement>('[data-shape]')], (r) => ((held = { text: r.dataset.shape!, unit: r.dataset.unit ?? '' }), tell()));
if (asks === 'hello') document.querySelectorAll<HTMLInputElement>('[data-hello]').forEach((el) => el.addEventListener('input', () => ((hello = clean(el.value).split(' ')[0].slice(0, 12)), tell())));
document.addEventListener('film:say', (e) => ((said = (e as CustomEvent<string>).detail), tell()));
tell();
