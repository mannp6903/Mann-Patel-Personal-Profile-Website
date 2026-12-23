/** The colours each page opens in (docs/48-film.md): the page, the header and the browser's own bar all read it. */
export type Room = 'ink' | 'lime' | 'paper';
const lime = ['/about/', '/services/', '/contact/', '/contact/received/', '/free-check/', '/start/', '/start/fit/', '/start/booked/', '/start/resources/'];
const ink = ['/', '/404/', '/work/', '/work/krish-consultancy/'];
export function roomFor(path: string): Room {
  const p = path.endsWith('/') ? path : `${path}/`;
  return lime.includes(p) || p.startsWith('/web-design-') ? 'lime' : ink.includes(p) ? 'ink' : 'paper';
}
export const barColour = { ink: '#0b0b0a', lime: '#d4f84a', paper: '#f2f1ec' } as const;
