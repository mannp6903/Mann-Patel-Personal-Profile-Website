/**
 * The public offer ("Cut", 21 Dec 2026, docs/44-cut.md): five services, in this order, everywhere they are listed
 * (Home, /services/, the menu and the footer). One typed model in place of the three-offer lists that Home and
 * /services/ hard-coded. The structured data still lists the priced packages (src/lib/seo.ts → serviceCatalog), which
 * is what an Offer with a price needs; the pricing page names each package beside its service.
 *
 * Each row maps onto what already exists, so nothing downstream changes meaning:
 * - `page`: the focused service page (src/data/service-pages.ts), or the AI receptionist pilot.
 * - `packages`: the priced packages (src/data/packages.ts) that deliver it. May be empty: never assume one exists.
 * - `groups`: the internal service areas (src/data/services.ts → GroupId) it belongs to.
 * - `enquiry`: the preselection the contact form understands (?package= and ?service=, src/lib/enquiry/options.ts).
 *
 * The AI receptionist is a pilot. Its detail page is a preview (built only where drafts are shown, src/lib/published.ts);
 * a release build links the row to the project brief with the pilot preselected, and no offer markup or sitemap entry
 * names it.
 */
import type { GroupId } from './services';
import type { PackageId } from './packages';
import { packageById, priceLabel } from './packages';

export type OfferId = 'web-design' | 'booking' | 'search' | 'profiles' | 'ai-receptionist';

export interface Offer {
  id: OfferId;
  /** The row's name, as the brief sets it. */
  name: string;
  /** The buyer's question the detail page opens with. */
  question: string;
  /** The detail page's slug under /services/. */
  slug: 'web-design' | 'enquiry-follow-up' | 'ai-search-optimization' | 'local-visibility' | 'ai-receptionist';
  /** The one action on the detail page. */
  action: string;
  packages: PackageId[];
  groups: GroupId[];
  /** What the contact form preselects for this offer. */
  enquiry: { package?: PackageId; service?: string };
  /** Case studies that show it (src/content/work ids). */
  work: string[];
  pilot?: boolean;
}

export const offers: readonly Offer[] = [
  {
    id: 'web-design',
    name: 'Website Design & Redesign',
    question: 'Do I need a new site, or can you improve this one?',
    slug: 'web-design',
    action: 'Plan my website',
    packages: ['website-launch', 'website-fix', 'care'],
    groups: ['booked'],
    enquiry: { package: 'website-launch' },
    work: ['krish-consultancy', 'nest-and-rest-cleaning', 'samp-hair-spa'],
  },
  {
    id: 'booking',
    name: 'Websites That Book Appointments',
    question: 'Can customers choose a time while I’m busy?',
    slug: 'enquiry-follow-up',
    action: 'Plan my booking flow',
    packages: ['website-enquiry'],
    groups: ['answered'],
    enquiry: { package: 'website-enquiry', service: 'booking' },
    work: ['samp-hair-spa', 'krish-consultancy'],
  },
  {
    id: 'search',
    name: 'AEO, GEO & SEO',
    question: 'What will customers find when they search for my business?',
    slug: 'ai-search-optimization',
    action: 'Request a search review',
    packages: [],
    groups: ['found'],
    enquiry: { service: 'area-search' },
    work: ['nest-and-rest-cleaning'],
  },
  {
    id: 'profiles',
    name: 'ChatGPT & Google Business Profiles',
    question: 'Can people find my correct hours, services and booking link?',
    slug: 'local-visibility',
    action: 'Check my eligibility',
    packages: ['local-visibility'],
    groups: ['found'],
    enquiry: { package: 'local-visibility', service: 'business-profile' },
    work: [],
  },
  {
    id: 'ai-receptionist',
    name: 'AI Receptionist',
    question: 'What happens when I miss a call?',
    slug: 'ai-receptionist',
    action: 'Discuss a pilot',
    packages: [],
    groups: ['answered'],
    enquiry: { service: 'ai-receptionist' },
    work: [],
    pilot: true,
  },
];

/** The contact form address that preselects an offer (always /contact/, so the canonical never changes). */
export function enquiryHref(o: Offer): string {
  const q = new URLSearchParams();
  if (o.enquiry.package) q.set('package', o.enquiry.package);
  if (o.enquiry.service) q.set('service', o.enquiry.service);
  const s = q.toString();
  return `/contact/${s ? `?${s}` : ''}#brief`;
}

/**
 * Where an offer's row links: its detail page, or, for the pilot in a release build, the brief with it preselected.
 * `pilotPage` is whether the pilot's own page is built (src/lib/published.ts → showDrafts: previews only). Kept as an
 * argument so this file stays free of build-time modules (the unit tests read it directly).
 */
export function offerHref(o: Offer, pilotPage: boolean): string {
  if (o.pilot && !pilotPage) return enquiryHref(o);
  return `/services/${o.slug}/`;
}

/**
 * The price line for an offer, from the shared price data: a fixed price, a range, a monthly figure, or "Quoted by
 * scope". Never "Free": the free check is its own thing (src/data/packages.ts → checkUp).
 */
export function offerPrice(o: Offer): { text: string; quoted: boolean } {
  const main = o.packages.map((id) => packageById(id)).find((p) => p && !p.free && p.price.unit === 'one-time');
  if (!main) return { text: o.pilot ? 'Pilot, quoted by scope' : 'Quoted by scope', quoted: true };
  const l = priceLabel(main);
  if (!l.approved) return { text: 'Quoted by scope', quoted: true };
  return { text: main.price.max ? l.text : `${l.text} CAD`, quoted: false };
}

/** The five rows as the menu, the footer and the lists read them. */
export function publicServices(pilotPage: boolean) {
  return offers.map((o) => ({ id: o.id, name: o.name, href: offerHref(o, pilotPage), pilot: Boolean(o.pilot), question: o.question }));
}

export const offerBySlug = (slug: string) => offers.find((o) => o.slug === slug);
