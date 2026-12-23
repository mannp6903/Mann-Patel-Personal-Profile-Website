/** Should this visitor get live 3D, and what can their machine draw? Shared by everything that moves (docs/48-film.md). */
type Conn = Navigator & { connection?: { saveData?: boolean; effectiveType?: string }; deviceMemory?: number };

/** `?film=live` and `?film=still` choose by hand. */
export const asked = () => new URLSearchParams(location.search).get('film');
export const possible = () => 'WebGL2RenderingContext' in window && asked() !== 'still';
/** Would this visitor want it moving without being asked? These answers cost nothing. */
export function wantsLive(): boolean {
  if (!possible()) return false;
  if (asked() === 'live') return true;
  if (matchMedia('(prefers-reduced-motion: reduce)').matches) return false;
  const n = navigator as Conn;
  return !(n.connection?.saveData || /(^|-)2g|3g/.test(n.connection?.effectiveType ?? '') || (n.deviceMemory ?? 8) < 2);
}
/** What draws this machine's 3D ('' for nothing). Asked once the page has settled, and only once: it takes a moment on a
 *  slow phone (gate M7). */
let drawnBy: string | null = null;
let asking: WebGL2RenderingContext | null = null;
export const gpu = (): string => (drawnBy ??= ask());
/** Starting a 3D context and asking it things are the two slow halves: this is the first, a few frames ahead of the second. */
export async function meet(): Promise<void> {
  if (drawnBy !== null || !possible()) return;
  asking = document.createElement('canvas').getContext('webgl2');
  await new Promise((r) => setTimeout(r, 90));
}
function ask(): string {
  const gl = asking ?? document.createElement('canvas').getContext('webgl2');
  asking = null;
  if (!gl) return '';
  const x = gl.getExtension('WEBGL_debug_renderer_info');
  const name = String(gl.getParameter(x ? x.UNMASKED_RENDERER_WEBGL : gl.RENDERER) || 'unknown');
  gl.getExtension('WEBGL_lose_context')?.loseContext();
  return name;
}
const SOFTWARE = /swiftshader|llvmpipe|software|basic render|paravirtual/i;
/** Real graphics, or someone insisting. */
export const able = (): boolean => possible() && !!gpu() && (!SOFTWARE.test(gpu()) || asked() === 'live');
/** How sharp to begin: 0 to 3. */
export function startTier(): number {
  const n = navigator as Conn;
  if ((n.deviceMemory ?? 8) < 4 || (n.hardwareConcurrency || 8) < 4) return 1;
  if (Math.min(screen.width, screen.height) < 700) return 2;
  // The sharpest only where it is certain to run smoothly; an ordinary laptop starts in the middle
  if (/intel.*(hd|uhd)/i.test(gpu())) return 1;
  return /nvidia|geforce|radeon (rx|pro)|apple/i.test(gpu()) ? 3 : 2;
}
/** The page has loaded and gone quiet. */
export const settled = async (): Promise<void> => {
  await new Promise<void>((r) => (document.readyState === 'complete' ? r() : addEventListener('load', () => r(), { once: true })));
  // A frame of its own: the page's first script and its first measurement have just been
  await new Promise<void>((r) => requestAnimationFrame(() => setTimeout(r)));
  await new Promise<void>((r) => ('requestIdleCallback' in window ? requestIdleCallback(() => r(), { timeout: 900 }) : setTimeout(r, 250)));
};
/** Chrome cuts whatever stands in front of a 3D canvas out of it, but upside down: the header left a strip of nothing at the
 *  bottom, the name field a hole in the name (Chrome 158, 22 Dec 2026). A canvas that is only handed finished pictures is
 *  not cut. Only Chrome and its relatives have `userAgentData`. */
export const handed = (c: HTMLCanvasElement) => ('userAgentData' in navigator && 'OffscreenCanvas' in window ? c.getContext('bitmaprenderer') : null);
