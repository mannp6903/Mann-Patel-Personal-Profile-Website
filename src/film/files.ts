/** The name of the picture of a 3D thing that stands in a box: letters on a colour ("404-ink"), or a price ("price-1950").
 *  Box.astro, tools/film/stills.mjs and scripts/og-images.mjs all ask here. */
export const boxFile = (say: string, tone: string): string =>
  say.startsWith('$') ? `price-${say.replace(/\D/g, '')}` : `${say.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/-$/, '')}-${tone}`;
