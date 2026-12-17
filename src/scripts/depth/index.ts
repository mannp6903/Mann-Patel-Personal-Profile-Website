/**
 * Round 20 "Depth" (docs/41-depth.md): starts the 3D layer. In every page's first load, so it holds only the gate and
 * the list of scenes; each scene, Three.js and GSAP are separate files fetched when a scene is about to be seen.
 *
 * A scene is an element with data-depth="<name>", an empty, aria-hidden slot over (or under) the HTML that already says
 * everything. The scene's module draws into the slot; if anything fails, the slot stays empty and the page is as it was.
 */
import { chooseDepth, onIntent, readEnv, type DepthMode } from './gate';

export type LiveMode = Exclude<DepthMode, 'off'>;
export type SceneModule = { mount: (slot: HTMLElement, mode: LiveMode) => Promise<void> | void };

const scenes: Record<string, () => Promise<SceneModule>> = {
  lambda: () => import('./lambda'),
  map: () => import('./map'),
  devices: () => import('./devices'),
  booked: () => import('./booked'),
  logo: () => import('./logo'),
};

/** Mounts each scene once, when its slot comes within a screen of the window. */
function boot(mode: LiveMode) {
  document.documentElement.dataset.depth = mode;
  // Smooth wheel scrolling, with a mouse only (src/scripts/depth/smooth.ts).
  if (mode === 'full') import('./smooth').then((m) => m.start()).catch(() => {});
  const slots = [...document.querySelectorAll<HTMLElement>('[data-depth]')].filter((s) => scenes[s.dataset.depth!]);
  if (!slots.length) return;
  const io = new IntersectionObserver(
    (entries) => {
      for (const e of entries) {
        if (!e.isIntersecting) continue;
        io.unobserve(e.target);
        const slot = e.target as HTMLElement;
        scenes[slot.dataset.depth!]()
          .then((m) => m.mount(slot, mode))
          .then(() => slot.setAttribute('data-depth-on', ''))
          .catch(() => {
            // A decorative slot (aria-hidden) is emptied; one that holds the page's own content keeps it as written.
            if (slot.getAttribute('aria-hidden') === 'true') slot.replaceChildren();
            slot.setAttribute('data-depth-failed', '');
          });
      }
    },
    { rootMargin: '100% 0px' },
  );
  for (const s of slots) io.observe(s);
}

const mode = chooseDepth(readEnv());
if (mode === 'full') onIntent(() => boot('full'), ['pointermove', 'pointerdown', 'wheel', 'touchstart', 'keydown', 'scroll'], 3500);
else if (mode === 'lite') onIntent(() => boot('lite'), ['touchstart', 'scroll', 'pointerdown']);
