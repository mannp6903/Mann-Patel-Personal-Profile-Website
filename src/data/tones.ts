/**
 * Round 17 "Colour" (13 Dec 2026, docs/37-colour.md): the four tones and what each one codes. A service keeps its tone
 * everywhere it appears (Home, /services/, /pricing/, the calculator), so the colour tells a visitor which service a
 * price or a line belongs to. The colours themselves live in src/styles/tokens.css (.tone-*).
 */
import type { PackageId } from './packages';

export type Tone = 'lime' | 'sky' | 'coral' | 'lilac';

/** The order a list of things without a service (places, chapters, details) takes the tones in. */
export const toneCycle: Tone[] = ['sky', 'lime', 'coral', 'lilac'];

/** The tone for the i-th item of a list that is not coded by service. */
export const toneAt = (i: number): Tone => toneCycle[((i % toneCycle.length) + toneCycle.length) % toneCycle.length];

/**
 * Found (Google listings) is sky, chosen (Websites) is lime, booked (Booking and replies) is coral, and the work that
 * keeps a site right after launch (Website Fix, Website Care) is lilac. The free check is lime, the main action's
 * colour.
 */
export const packageTone: Record<PackageId, Tone> = {
  'local-visibility': 'sky',
  'website-launch': 'lime',
  'website-enquiry': 'coral',
  'website-fix': 'lilac',
  care: 'lilac',
  'check-up': 'lime',
};

/** The class that sets a tone's colours on an element and everything inside it. */
export const toneClass = (t: Tone) => `tone-${t}`;

/**
 * Round 18 "Showcase" (13 Dec 2026, docs/38-showcase-and-pricing.md): each project's scene on Home and /work/ is lit
 * by the tone nearest its own website: Krish Consultancy's sunset (coral), Samp's plum (lilac), Nest & Rest's sky-blue
 * bar (sky). Lime stays the site's own mark, so no project takes it.
 */
export const projectTone: Record<'krish' | 'samp' | 'nest-and-rest', Tone> = {
  krish: 'coral',
  samp: 'lilac',
  'nest-and-rest': 'sky',
};
