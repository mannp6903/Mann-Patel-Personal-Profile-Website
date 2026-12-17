/**
 * Round 20 "Depth" (docs/41-depth.md): which version of the 3D layer a visitor gets, and when it starts.
 *
 * - off: reduced motion, Save-Data, or no WebGL. The page is the still page it always was.
 * - full: a mouse, a window at least 1024px wide, and a machine that isn't small (when the browser says).
 * - lite: everything else (phones, tablets, small machines): the same scenes, drawn at a lower resolution.
 *
 * This file is in every page's first load, so it stays tiny: it decides, and imports nothing.
 */
export type DepthMode = 'full' | 'lite' | 'off';

export interface DepthEnv {
  reducedMotion: boolean;
  saveData: boolean;
  webgl: boolean;
  finePointer: boolean;
  /** The window's width in CSS pixels. */
  width: number;
  /** navigator.deviceMemory (GB), where the browser gives it. */
  memory?: number;
  /** navigator.hardwareConcurrency, where the browser gives it. */
  cores?: number;
}

export function chooseDepth(e: DepthEnv): DepthMode {
  if (e.reducedMotion || e.saveData || !e.webgl) return 'off';
  const strong = (e.memory ?? 8) >= 4 && (e.cores ?? 8) >= 4;
  return e.finePointer && e.width >= 1024 && strong ? 'full' : 'lite';
}

/** What this browser says about itself. */
export function readEnv(): DepthEnv {
  const nav = navigator as Navigator & { deviceMemory?: number; connection?: { saveData?: boolean } };
  return {
    reducedMotion: matchMedia('(prefers-reduced-motion: reduce)').matches,
    saveData: Boolean(nav.connection?.saveData),
    webgl: 'WebGL2RenderingContext' in window,
    finePointer: matchMedia('(hover: hover) and (pointer: fine)').matches,
    width: innerWidth,
    memory: nav.deviceMemory,
    cores: nav.hardwareConcurrency || undefined,
  };
}

/**
 * Runs `start` once, on the visitor's first sign of intent: the pointer moving, the wheel, a touch, a key, a scroll.
 * With `idleMs`, also that long after the page's load event when nothing has happened, at an idle moment. Nothing here
 * runs in the first frames, so the page's first paint and its first seconds stay the page's own (gates P2 and M7).
 */
export function onIntent(start: () => void, events: string[], idleMs?: number) {
  let done = false;
  const go = () => {
    if (done) return;
    done = true;
    for (const e of events) removeEventListener(e, go, true);
    start();
  };
  for (const e of events) addEventListener(e, go, { capture: true, passive: true });
  if (idleMs === undefined) return;
  const later = () =>
    setTimeout(() => ('requestIdleCallback' in window ? requestIdleCallback(go, { timeout: 2000 }) : go()), idleMs);
  if (document.readyState === 'complete') later();
  else addEventListener('load', later, { once: true });
}
