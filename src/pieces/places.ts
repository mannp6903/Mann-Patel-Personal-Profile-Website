/** Which room each page opens in (docs/47-sharp.md): the page, the header's colours and the browser's own bar all read it. */
import type { Tone } from './scenes';

const lime = ['/services/', '/contact/', '/contact/received/', '/free-check/', '/start/', '/start/fit/', '/start/booked/', '/start/resources/'];
const ink = ['/work/'];
export function roomFor(path: string): 'ink' | 'lime' | 'paper' {
  const p = path.endsWith('/') ? path : `${path}/`;
  return lime.includes(p) || p.startsWith('/web-design-') ? 'lime' : ink.some((s) => p.startsWith(s)) || p === '/' || p === '/404/' ? 'ink' : 'paper';
}
export const toneOf = { ink: 'ink', lime: 'lime', paper: 'cream' } as const satisfies Record<string, Tone>;
export const barColour = { ink: '#0b0b0a', lime: '#d4f84a', paper: '#f2f1ec' } as const;
