/**
 * Small site-wide functions, loaded once by BaseLayout ("Sharp", docs/47-sharp.md): in-page links that glide, the toast the
 * forms use, and the dots under a swipe rail on phones. The bricks are src/pieces.
 */
/** Work that reads the layout waits for an idle moment, after the first frames (gate M7). */
const whenIdle = (fn: () => void) => ('requestIdleCallback' in window ? requestIdleCallback(fn, { timeout: 1000 }) : setTimeout(fn, 1));
const reduced = matchMedia('(prefers-reduced-motion: reduce)');

/* ── Smooth in-page links ───────────────────────────────── */
// Only clicks on in-page links glide; find-in-page, focus moves and scripts jump instantly.
document.addEventListener('click', (e) => {
  if (e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
  const a = (e.target as Element | null)?.closest<HTMLAnchorElement>('a[href^="#"]');
  if (!a || a.hash.length < 2) return;
  const target = document.getElementById(decodeURIComponent(a.hash.slice(1)));
  if (!target) return;
  e.preventDefault();
  target.scrollIntoView({ behavior: reduced.matches ? 'auto' : 'smooth', block: 'start' });
  if (location.hash !== a.hash) {
    history.pushState(null, '', a.hash);
    dispatchEvent(new HashChangeEvent('hashchange'));
  }
  // Move keyboard focus to the target, as a normal in-page link would.
  if (!target.matches('a, button, input, select, textarea, summary, [tabindex]')) target.setAttribute('tabindex', '-1');
  target.focus({ preventScroll: true });
});

/* ── Toast ──────────────────────────────────────────────── */
let toastEl: HTMLElement | null = null;
let toastTimer: number | undefined;
export function toast(message: string) {
  if (!toastEl) {
    toastEl = document.createElement('div');
    toastEl.className = 'toast';
    toastEl.setAttribute('role', 'status');
    document.body.append(toastEl);
  }
  toastEl.textContent = message;
  toastEl.classList.add('is-on');
  clearTimeout(toastTimer);
  toastTimer = window.setTimeout(() => toastEl?.classList.remove('is-on'), 2400);
}

/* ── Swipe rails: dots under each rail on phones ─────────── */
document.querySelectorAll<HTMLElement>('[data-rail]').forEach((rail) => {
  const items = [...rail.children] as HTMLElement[];
  if (items.length < 2) return;
  const dots = document.createElement('div');
  dots.className = 'rail-dots';
  dots.setAttribute('aria-hidden', 'true');
  // The first dot starts current before the dots are on the page, so nothing animates while it loads.
  items.forEach((_, i) => {
    const dot = document.createElement('i');
    if (i === 0) dot.className = 'is-on';
    dots.append(dot);
  });
  rail.after(dots);
  let raf = 0;
  const update = () => {
    raf = 0;
    const left = rail.scrollLeft;
    const first = items[0].offsetLeft;
    let current = 0;
    items.forEach((it, i) => {
      if (Math.abs(it.offsetLeft - first - left) < Math.abs(items[current].offsetLeft - first - left)) current = i;
    });
    // At the far end, the last card is current even if it can't snap to the start.
    if (left + rail.clientWidth >= rail.scrollWidth - 4) current = items.length - 1;
    [...dots.children].forEach((d, i) => d.classList.toggle('is-on', i === current));
  };
  rail.addEventListener('scroll', () => {
    if (!raf) raf = requestAnimationFrame(update);
  }, { passive: true });
  whenIdle(update);
  // A rail with nothing focusable inside gets a tab stop only while it actually scrolls, so
  // keyboard users can move it with the arrow keys and desktop keeps no empty tab stops.
  if (!rail.querySelector('a, button, input, select, textarea, summary')) {
    const sync = () => {
      if (rail.scrollWidth > rail.clientWidth + 1) rail.tabIndex = 0;
      else rail.removeAttribute('tabindex');
    };
    new ResizeObserver(sync).observe(rail);
  }
});
