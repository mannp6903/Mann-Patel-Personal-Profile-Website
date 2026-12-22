/** Opens the fold a link points at (/pricing/#fit, /services/web-design/#sp-faq), now and on later hash changes. */
const openFold = () => {
  let id = '';
  try {
    id = decodeURIComponent(location.hash.slice(1));
  } catch {
    return;
  }
  const el = id ? document.getElementById(id) : null;
  if (!el) return;
  const shut: HTMLDetailsElement[] = [];
  const own = el instanceof HTMLDetailsElement ? el : el.querySelector<HTMLDetailsElement>(':scope > [data-fold]');
  if (own && !own.open) shut.push(own);
  for (let d = el.parentElement?.closest('details'); d; d = d.parentElement?.closest('details')) if (!d.open) shut.push(d);
  if (!shut.length) return;
  // At once, not sliding: a row that opens (and the one that shuts for it) would carry the target away from where it was
  // scrolled to. So `data-jump` holds the slide (global.css) until the page stands still.
  const root = document.documentElement;
  root.dataset.jump = '';
  shut.forEach((d) => (d.open = true));
  const land = () => el.scrollIntoView({ block: 'start', behavior: 'instant' });
  land();
  requestAnimationFrame(() => {
    land();
    requestAnimationFrame(() => delete root.dataset.jump);
  });
};
openFold();
addEventListener('hashchange', openFold);
export {};
