/**
 * Round 20 "Depth" (docs/41-depth.md): smooth wheel scrolling on a laptop or desktop with a mouse (full mode only;
 * touch, keyboard and scrollbar scrolling stay the browser's own). Lenis eases the page to where the wheel sends it and
 * keeps the scroll-driven scenes (ScrollTrigger) in step. It moves the real scroll position, not a transformed copy of
 * the page, so sticky parts, anchors and the browser's own scroll-driven animations work as before.
 *
 * It draws only while the page is gliding: no frame runs once the page is still (nothing on its own clock, gate M2).
 * Anything that scrolls on its own (a menu, a dialog, a strip) keeps its own scrolling.
 */
import Lenis from 'lenis';
import { ScrollTrigger } from './motion';

export function start() {
  if (document.documentElement.classList.contains('lenis')) return;
  const lenis = new Lenis({
    lerp: 0.11,
    smoothWheel: true,
    autoRaf: false,
    anchors: false,
    respectReducedMotion: true,
    stopInertiaOnNavigate: true,
    prevent: (node) => Boolean(node.closest('[data-lenis-prevent], dialog, [role="dialog"], [data-rail]')),
  });
  lenis.on('scroll', () => ScrollTrigger.update());

  // Frames only while gliding (and a few after each wheel turn, while it starts).
  let raf = 0;
  let until = 0;
  const loop = (t: number) => {
    lenis.raf(t);
    raf = lenis.isScrolling || t < until ? requestAnimationFrame(loop) : 0;
  };
  const wake = () => {
    until = performance.now() + 250;
    if (!raf) raf = requestAnimationFrame(loop);
  };
  addEventListener('wheel', wake, { passive: true, capture: true });
  // A page restored from the back/forward cache starts from where it is.
  addEventListener('pageshow', (e) => e.persisted && lenis.resize());
}
