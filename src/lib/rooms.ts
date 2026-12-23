/** The colours each page opens in (docs/48-film.md): the page, the header and the browser's own bar all read it. */
export type Room = 'ink' | 'lime' | 'paper';
const lime = ['/about/', '/services/', '/contact/', '/contact/received/', '/free-check/', '/start/', '/start/fit/', '/start/booked/', '/start/resources/'];
const ink = ['/', '/404/', '/work/', '/work/krish-consultancy/'];
export function roomFor(path: string): Room {
  const p = path.endsWith('/') ? path : `${path}/`;
  return lime.includes(p) || p.startsWith('/web-design-') ? 'lime' : ink.includes(p) ? 'ink' : 'paper';
}
/** Pages that open in a world of their own (src/components/film/World.astro). It is behind the header too, which has no ground
 *  there until words go under it. */
export const opensInWorld = (path: string): boolean => path === '/' || path.startsWith('/about') || path.startsWith('/work') || path.startsWith('/websites-for-');
export const barColour = { ink: '#0b0b0a', lime: '#d4f84a', paper: '#f2f1ec' } as const;
