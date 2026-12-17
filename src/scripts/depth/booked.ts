/**
 * Round 20 "Depth", "Booked" (docs/41-depth.md): the booking moment on Home's "Booking and replies"
 * (src/components/home/BookedCard.astro), and the prices in "What I do" counting up to themselves.
 *
 * The card is written in its finished state. Here, before it is seen, it is set back to a new request, folded flat; when
 * it comes into view it folds out (a CSS 3D hinge), its time settles out of a scramble, then Confirm is pressed: the
 * pill becomes a circle (MorphSVG), the tick draws itself (DrawSVG) and the request says Confirmed. Once, then it stays.
 * If the card is already on screen when this runs, it is left as it is.
 *
 * The prices count up from zero when they come into view, in a copy laid over them for the eye; the real price under it
 * is what screen readers and the page's text have all along.
 */
import { DrawSVGPlugin } from 'gsap/DrawSVGPlugin';
import { MorphSVGPlugin } from 'gsap/MorphSVGPlugin';
import { ScrambleTextPlugin } from 'gsap/ScrambleTextPlugin';
import type { LiveMode } from './index';
import { EASE, gsap, ScrollTrigger } from './motion';
import { sec } from './tokens';

gsap.registerPlugin(DrawSVGPlugin, MorphSVGPlugin, ScrambleTextPlugin);

export function mount(slot: HTMLElement, _mode: LiveMode) {
  const card = slot.querySelector<HTMLElement>('.bk__card');
  const shape = slot.querySelector<SVGPathElement>('.bk__shape');
  const label = slot.querySelector<SVGTextElement>('.bk__label');
  const tick = slot.querySelector<SVGPathElement>('.bk__tick');
  const state = slot.querySelector<HTMLElement>('.bk__state');
  const time = slot.querySelector<HTMLElement>('[data-time]');
  if (!card || !shape || !label || !tick || !state || !time) throw new Error('booked: card parts missing');
  const section = slot.closest('section');
  if (section) countPrices(section);

  // Already in view: leave the finished moment as it is.
  if (slot.getBoundingClientRect().top < innerHeight) return;

  const done = { time: time.textContent ?? '', state: state.dataset.done ?? '' };
  gsap.set(card, { rotationX: -84, y: -8, opacity: 0.4 });
  gsap.set(shape, { morphSVG: shape.dataset.pill! });
  gsap.set(label, { autoAlpha: 1 });
  gsap.set(tick, { drawSVG: '0%' });
  state.textContent = state.dataset.new ?? '';
  time.textContent = done.time.replace(/[0-9A-Za-z]/g, '·');

  const tl = gsap.timeline({ paused: true });
  tl.to(card, { rotationX: 0, y: 0, opacity: 1, duration: sec('--dur-5'), ease: EASE.out })
    .to(time, { duration: sec('--dur-5'), scrambleText: { text: done.time, chars: '0123456789', speed: 0.6 } }, `-=${sec('--dur-3')}`)
    // The press: the button dips, its word goes, the pill closes into a circle and the tick is drawn in it.
    .to(shape, { scale: 0.94, transformOrigin: '50% 50%', duration: sec('--dur-1'), ease: EASE.inOut })
    .to(label, { autoAlpha: 0, duration: sec('--dur-1') }, '<')
    .to(shape, { scale: 1, morphSVG: shape.dataset.circle!, duration: sec('--dur-4'), ease: EASE.spring })
    .to(tick, { drawSVG: '100%', duration: sec('--dur-3'), ease: EASE.out }, `-=${sec('--dur-2')}`)
    .to(state, { duration: sec('--dur-3'), scrambleText: { text: done.state, chars: 'lowerCase', speed: 0.8 } }, '<');
  ScrollTrigger.create({ trigger: slot, start: 'top 82%', once: true, onEnter: () => tl.play() });
}

/** Each price's first amount counts up from 0 when it comes into view, over the real text (which keeps its place). */
function countPrices(section: Element) {
  for (const el of section.querySelectorAll<HTMLElement>('[data-price]')) {
    const text = el.textContent ?? '';
    const m = /\$([\d,]+)/.exec(text);
    if (!m || el.getBoundingClientRect().top < innerHeight) continue;
    const target = Number(m[1].replace(/,/g, ''));
    const before = text.slice(0, m.index + 1);
    const after = text.slice(m.index + m[0].length);
    const n = { v: 0 };
    ScrollTrigger.create({
      trigger: el,
      start: 'top 90%',
      once: true,
      onEnter: () => {
        const ghost = document.createElement('span');
        ghost.className = 'count-ghost';
        ghost.setAttribute('aria-hidden', 'true');
        // Inline, so it wins over the price's own colour; the copy keeps that colour.
        el.style.setProperty('--count-ink', getComputedStyle(el).color);
        el.style.color = 'transparent';
        el.classList.add('is-counting');
        el.append(ghost);
        const show = () => (ghost.textContent = `${before}${Math.round(n.v).toLocaleString('en-CA')}${after}`);
        show();
        gsap.to(n, {
          v: target,
          duration: sec('--dur-5') * 1.25,
          ease: EASE.out,
          onUpdate: show,
          onComplete: () => {
            ghost.remove();
            el.classList.remove('is-counting');
            el.style.removeProperty('color');
          },
        });
      },
    });
  }
}
