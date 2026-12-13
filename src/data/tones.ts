/**
 * Round 17 "Colour" (13 Dec 2026, docs/37-colour.md) gave each service a tone; round 19 (13 Dec 2026,
 * docs/39-black-white-lime.md) cut the palette to three colours, black, white and lime, at Mann's request. Lime keeps
 * every place it had in round 17 (Websites, the free check, the second of every four in a list); what was sky, coral or
 * lilac is now mono, the page's ink (black by day, white at night). The colours live in src/styles/tokens.css
 * (.tone-*).
 */
import type { PackageId } from './packages';

export type Tone = 'lime' | 'mono';

/**
 * The order a list of things without a service (places, chapters, details) takes the tones in: lime once in every
 * four, as in round 17, so each screen of Home keeps at most one lime mark (gate C1).
 */
export const toneCycle: Tone[] = ['mono', 'lime', 'mono', 'mono'];

/** The tone for the i-th item of a list that is not coded by service. */
export const toneAt = (i: number): Tone => toneCycle[((i % toneCycle.length) + toneCycle.length) % toneCycle.length];

/** Websites and the free check, the main offer and the first step, are lime; the other services are black and white. */
export const packageTone: Record<PackageId, Tone> = {
  'local-visibility': 'mono',
  'website-launch': 'lime',
  'website-enquiry': 'mono',
  'website-fix': 'mono',
  care: 'mono',
  'check-up': 'lime',
};

/** The class that sets a tone's colours on an element and everything inside it. */
export const toneClass = (t: Tone) => `tone-${t}`;

/**
 * Round 18 "Showcase" (docs/38-showcase-and-pricing.md): each project's scene on Home and /work/ stands in front of a
 * disc. Since round 19 the discs alternate lime and black, the opposite of each site's own screens (Krish's and Nest &
 * Rest's are dark, so their discs are lime; Samp's is light, so its disc is black).
 */
export const projectTone: Record<'krish' | 'samp' | 'nest-and-rest', Tone> = {
  krish: 'lime',
  samp: 'mono',
  'nest-and-rest': 'lime',
};
