import portraitImage from '../assets/mann-patel-portrait.png';

/**
 * Profile and site settings.
 *
 * `null` means "not supplied yet". Components hide anything that is null in
 * production and show a visible "To confirm" note in preview builds.
 * Never put placeholder emails or phone numbers here.
 */

export interface Business {
  name: string;
  url: string;
  /**
   * Does `url` load the real site today? While false, this site never links out to it: mentions go
   * to `caseStudy`, the "Visit" button is hidden and the status reads `pausedStatus`
   * (src/lib/work.ts). Check the address in a browser, then set true and run `npm run images`.
   */
  siteLive: boolean;
  /** When `siteLive` was last checked (YYYY-MM-DD). */
  siteChecked: string;
  /** The case study on this site. */
  caseStudy: string;
  /** Website status shown on cards and the case study while the address is unreachable. */
  pausedStatus: string;
  /** One plain sentence on the case study while the address is unreachable. */
  pausedNote: string;
  role: string;
  area: string;
  description: string;
}

export const profile = {
  name: 'Mann Patel',
  /** Short wordmark used in the header. */
  wordmark: 'Mann Patel',
  headline: 'Web design, local SEO and automation for Toronto businesses.',
  descriptor: 'Local SEO, Google Business Profile, AI search visibility (GEO and AEO), web design and enquiry automation for businesses in Toronto and the GTA',
  intro:
    'I’m Mann Patel, a Toronto web designer and AI automation builder. I help local businesses get found on Google, reply to enquiries faster, and turn website visits into booking requests.',
  /**
   * The one-sentence definition answer engines can quote (answer extractability, 19 Nov 2026). Third person and
   * self-contained, so it still reads right when lifted out of the page. (Home's "at a glance" summary that showed it was
   * removed on 22 Nov 2026, upgrade report R1.1.) It matches
   * the summary that opens public/llms.txt and the Person and business descriptions in the structured data
   * (src/lib/seo.ts): change them together.
   */
  definition:
    'Mann Patel is an independent web designer in Scarborough, Toronto, who builds websites that make booking easy for small service businesses in Toronto and the GTA: website design and redesign, websites that book appointments, AEO, GEO and SEO, and ChatGPT and Google Business Profiles.',
  /**
   * Public location. 14 Nov 2026 (SEO audit): "Based in Scarborough, working across Toronto and the GTA".
   * A district only: never a street address (service-area business).
   */
  location: 'Scarborough',
  serviceArea: 'Toronto and the GTA',
  /**
   * Real portrait only. Since 23 Nov 2026 this is the square portrait Mann supplied (dark background, green
   * glow), used in the home hero and on About, and as public/brand/mann-patel-portrait.jpg for structured data.
   */
  portrait: {
    src: portraitImage,
    alt: 'Mann Patel smiling, in a dark green sweatshirt, against a dark background with a soft green glow.',
  } as null | { src: ImageMetadata; alt: string },
  contact: {
    /** Public business email (Cloudflare Email Routing forwards it to Mann's inbox). */
    email: 'info@mannpatel.me' as null | string,
    /**
     * Mann's business number for Call / WhatsApp / Text (supplied by Mann, 9 Nov 2026), stored encoded
     * (reversed digits, base64). Since 14 Nov 2026 (SEO audit, Mann's decision) pages show it in full as a
     * tap-to-call link and the business structured data lists it, so it matches Google Business Profile
     * and directory listings. The build variable PUBLIC_CONTACT_PHONE overrides it.
     * Set to null to hide the phone. See src/lib/contact.ts.
     */
    phoneKey: 'MzA5Njg3OTc0NjE=' as null | string,
    /**
     * One line on how quickly Mann replies, shown on /contact/ (under "Prefer to talk?") and in the footer's Contact
     * column. Nov 2026 audit fixes. null = not shown.
     * TODO(Mann): your wording, e.g. how soon you reply and on which days. Not written here: it's a promise only you
     * can make.
     */
    replyTime: null as null | string,
  },
};

/**
 * Mann's YouTube channel (competitor gap work, 16 Nov 2026): a button in the footer and on About, in the Person and
 * business structured data (sameAs) and in About's "Find me elsewhere" list, all from this one value.
 * Set 22 Nov 2026: @mannpatel.frames (supplied by Mann, for the 25 Nov 2026 launch). null hides it everywhere.
 */
const youtubeUrl: string | null = 'https://www.youtube.com/@mannpatel.frames';

/**
 * A free 15-minute call (competitor gap work, 16 Nov 2026; upgrade report R7.1, 22 Nov 2026): a "Book a 15-minute
 * call" button (src/components/ui/BookingButton.astro) beside the main action in the hero and the footer close, in the
 * phone action bar, and on /contact/, /contact/received/, /pricing/ and the area pages, opening in a new tab. A plain
 * link: no embed, script or extra dependency.
 * TODO(Mann): your Google Calendar appointment schedule or Cal.com link ("15-minute intro call", 15 minutes, a
 * 15-minute buffer, at least 24 hours' notice). null = no booking button anywhere (the phone bar offers "Call" instead).
 */
// Set 19 Dec 2026: Mann's Cal.com "Intro Call" (15 minutes, Cal Video), supplied by Mann. "mannpate.me" is the username
// in Cal.com itself: on 22 Dec 2026 this address opened the Intro Call and the "mannpatel" spellings were 404s, so change
// it here only together with the username there. In Cal.com, "Redirect on booking" should point to
// https://mannpatel.me/start/booked/ once that page is live (docs/42-inbound-system.md).
export const bookingUrl: string | null = 'https://cal.com/mannpate.me/intro-call';

/**
 * Social profiles. `url: null` = not supplied yet: shown as a greyed placeholder in
 * previews and hidden in production. Only real URLs go into structured data (sameAs).
 */
export const social: { id: 'github' | 'instagram' | 'facebook' | 'linkedin' | 'youtube'; label: string; url: string | null }[] = [
  // LinkedIn supplied by Mann, 9 Nov 2026 (tracking parameters removed).
  { id: 'linkedin', label: 'LinkedIn', url: 'https://www.linkedin.com/in/mannp6903/' },
  // Instagram: mannpatel.frames, Mann's account (confirmed by Mann, 22 Nov 2026, for the 25 Nov 2026 launch). It shows
  // as a button and joins the Person structured data (sameAs).
  { id: 'instagram', label: 'Instagram', url: 'https://www.instagram.com/mannpatel.frames/' },
  { id: 'github', label: 'GitHub', url: 'https://github.com/mannp6903' },
  // TODO(Mann): Facebook Page URL. It then appears as a button, in About's "Find me elsewhere" list and in the business
  // structured data (sameAs).
  { id: 'facebook', label: 'Facebook', url: null },
  // 16 Nov 2026: from `youtubeUrl` above (hidden while it is null).
  { id: 'youtube', label: 'YouTube', url: youtubeUrl },
];
/** Mann's own profiles (Person sameAs). The Facebook Page belongs to the business, below. */
export const sameAs = social.flatMap((s) => (s.url && s.id !== 'facebook' ? [s.url] : []));

/**
 * Google Business Profile (live, supplied by Mann 14 Nov 2026). Service-area business: the home address
 * is hidden on the profile and never published here.
 * - `url`: the share link, used for the visible "on Google Maps" links.
 * - `mapsUrl`: the full Google Maps address of the profile, for the business structured data (sameAs). A short
 *   maps.app.goo.gl link is a redirect, so search engines match the full one more reliably.
 *   15 Nov 2026: the stable cid form, worked out from the share link and checked to open the "Mann Patel" profile.
 */
export const gbp = {
  url: 'https://maps.app.goo.gl/dYccTa9jQJczpeac6',
  mapsUrl: 'https://www.google.com/maps?cid=5023923139940890210' as string | null,
  /**
   * The review link from the Business Profile ("Ask for reviews" / "Get more reviews" → copy the link), for the
   * footer's "Clients: leave a Google review" (16 Nov 2026).
   * TODO(Mann): paste the link Google gives you. null = the footer link is hidden.
   */
  reviewUrl: null as string | null,
};

/**
 * The business's own profiles, for the business structured data only (they are not shown as buttons here).
 * YouTube comes from `youtubeUrl` above. LinkedIn is the personal profile (no separate business page), added
 * 15 Nov 2026 so the business entity links to the same person.
 * Clutch (16 Nov 2026): the business's Clutch directory profile.
 * DesignRush, GoodFirms and Yelp (SEO audit, 13 Dec 2026): the same, for three more directories. Profile URLs only:
 * https://, no tracking parameters (no ?utm_… or ?ref=…). Each joins the business sameAs once set.
 */
export const businessProfiles: {
  youtube: string | null;
  linkedin: string | null;
  clutch: string | null;
  designrush: string | null;
  goodfirms: string | null;
  yelp: string | null;
} = {
  youtube: youtubeUrl,
  linkedin: 'https://www.linkedin.com/in/mannp6903/',
  // TODO(Mann): your Clutch profile URL (https://clutch.co/profile/…). Never guessed: null leaves it out.
  clutch: null,
  // TODO(Mann): your DesignRush profile URL (https://www.designrush.com/agency/profile/…). Never guessed: null leaves it out.
  designrush: null,
  // TODO(Mann): your GoodFirms profile URL (https://www.goodfirms.co/company/…). Never guessed: null leaves it out.
  goodfirms: null,
  // TODO(Mann): your Yelp business page URL (https://www.yelp.ca/biz/…). Never guessed: null leaves it out.
  yelp: null,
};

/** The business logo (512 × 512, from public/favicon.svg by `npm run images`), for the business structured data. */
export const logo = { src: '/brand/mann-patel-logo.png', width: 512, height: 512 } as const;

/**
 * The business's own profiles (business sameAs): Google Business Profile, plus the Facebook Page, YouTube, LinkedIn,
 * Clutch, DesignRush, GoodFirms and Yelp once set.
 */
export const businessSameAs = [
  gbp.mapsUrl ?? gbp.url,
  ...social.flatMap((s) => (s.id === 'facebook' && s.url ? [s.url] : [])),
  ...[
    businessProfiles.youtube,
    businessProfiles.linkedin,
    businessProfiles.clutch,
    businessProfiles.designrush,
    businessProfiles.goodfirms,
    businessProfiles.yelp,
  ].filter((u): u is string => Boolean(u)),
];

export const businesses: Business[] = [
  {
    name: 'Nest & Rest Cleaning',
    url: 'https://nestnrestcleaning.com/',
    // 10 Nov 2026: the growth audit reported a "site not found" page here earlier in the day;
    // rechecked at 10:36 the same morning and the site loads, so the link stays on. If the address
    // ever stops loading, set this to false: every mention then points at the case study instead.
    siteLive: true,
    siteChecked: '2026-12-18',
    caseStudy: '/work/nest-and-rest-cleaning/',
    pausedStatus: 'Launched Oct 2026 · live link paused',
    pausedNote:
      'The public address didn’t load when it was checked on 10 Nov 2026, so the link to it is paused. The screens and tests on this page come from the live site on the dates shown.',
    // 14 Nov 2026: not "Founder" until the business is registered (Mann's call).
    role: 'Getting it ready to open',
    area: 'Scarborough and North York, Toronto',
    description:
      'Home cleaning in Scarborough and North York with prices shown up front, a room-by-room checklist of what’s included, and the owner at the door. The site says “Opening soon” until bookings open in summer 2027, and I’ll clean every home myself while the business grows.',
  },
  {
    // A client's website, not a business of mine: listed here only for its `siteLive` switch (src/lib/work.ts).
    name: 'Krish Consultancy',
    // Launched 17 Dec 2026 at its own address (the github.io preview now forwards there).
    url: 'https://krishconsultancy.org/',
    siteLive: true,
    siteChecked: '2026-12-18',
    caseStudy: '/work/krish-consultancy/',
    pausedStatus: 'Launched Dec 2026 · live link paused',
    pausedNote:
      'The website’s address didn’t load when it was last checked, so the link to it is paused. The screens and tests on this page come from the launched site on the dates shown.',
    role: 'Designed and built it for the owner',
    area: 'Nairobi, Kenya',
    description: 'A travel, visa and OCI consultancy in Nairobi; website live since 17 December 2026.',
  },
];

/**
 * The site's pages in reading order (round 12 "Plain", 10 Dec 2026; relabelled in round 15: the projects page is
 * "Projects", since "Work" is now Home, and About is "Story", the switch's word for it). The footer lists them; the
 * header shows the switch and sideNav instead. Read through visibleNav() (src/lib/published.ts), which leaves out
 * Prices while no price is published.
 */
export const nav = [
  { href: '/work/', label: 'Projects' },
  { href: '/services/', label: 'Services' },
  { href: '/pricing/', label: 'Prices' },
  { href: '/about/', label: 'Story' },
] as const;

/**
 * Round 15 "Day and night" (11 Dec 2026, docs/35-day-and-night.md): the header's switch between the site's two lights.
 * Work is Home, in the day theme (every page about the work is day); Story is About, in the night theme.
 */
export const lights = [
  // 13 Dec 2026: Work opens the projects, so it no longer goes to the same place as the logo.
  { href: '/work/', label: 'Work' },
  { href: '/about/', label: 'Story' },
] as const;

/** Beside the switch on wide screens, and in the phone menu: the three pages a client looks for next. */
export const sideNav = [
  { href: '/services/', label: 'Services' },
  { href: '/pricing/', label: 'Prices' },
  { href: '/contact/', label: 'Contact' },
] as const;

/**
 * Round 15: whether Mann is taking new projects. Shown above the email at the close of Home and Story ("Currently
 * taking new projects"). Set to false (or change the words) when the diary is full; the email and the free check stay.
 */
export const availability = { open: true, text: 'Currently taking new projects in Toronto and the GTA' } as const;

/**
 * Footer-only pages. Round 12: Guides moved here from the main menu (the footer shows it only while a guide is
 * published), beside Vision.
 */
export const footerPages = [
  { href: '/guides/', label: 'Guides' },
  { href: '/vision/', label: 'Vision' },
] as const;

/**
 * One set of action labels, word for word everywhere (upgrade report R7.2, 22 Nov 2026). The primary action is the free
 * check (lime); the secondary is the 15-minute call (ghost, only once bookingUrl is set); the header uses the primary's
 * short form. "Start a project", "Request the free check" and a "Contact" button are retired (Contact stays a link).
 */
export const cta = {
  check: 'Get a free website check',
  checkShort: 'Free check',
  checkHref: '/contact/?package=check-up#check',
  booking: 'Book a 15-minute call',
  brief: 'Send a short brief',
  briefHref: '/contact/#brief',
} as const;

/** The header's button (short label) and the phone menu's (full label). */
export const primaryCta = { href: cta.checkHref, label: cta.check, short: cta.checkShort } as const;
