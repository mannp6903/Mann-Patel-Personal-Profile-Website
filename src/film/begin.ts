/** The picture and words first, then what moves them: once the page has loaded, or at the first scroll or tap. */
export function begin(load: () => Promise<unknown>): void {
  let gone = false;
  const go = () => {
    if (gone) return;
    gone = true;
    void load();
  };
  const idle = () => ('requestIdleCallback' in window ? requestIdleCallback(go, { timeout: 800 }) : setTimeout(go, 200));
  const rested = () => requestAnimationFrame(() => setTimeout(idle, 0));
  if (document.readyState === 'complete') rested();
  else addEventListener('load', rested, { once: true });
  addEventListener('scroll', go, { once: true, passive: true });
  addEventListener('pointerdown', go, { once: true, passive: true });
}
