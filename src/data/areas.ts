/**
 * Area pages (SEO audit Phase 3, 14 Nov 2026; docs/seo/PLAN.md B2): /web-design-<slug>/, rendered by
 * src/pages/web-design-[area].astro. Scarborough first: Samp Hair & Spa is there. Mann is based in North York (26 Dec 2026).
 * North York added in the Nov 2026 audit fixes, with every neighbourhood listed, and published 15 Nov 2026.
 * Markham, Pickering, East York and Ajax added 16 Nov 2026 (competitor gap work) as drafts, waiting for Mann's
 * neighbourhoods (docs/26-competitor-gap-hireadrian.md).
 *
 * A page is an unpublished draft while `neighbourhoods` is null or empty, or while `localExample` is null (needed but
 * not supplied yet): built in previews (with a "To confirm" note) and in `astro dev`, never in production, the sitemap
 * or a link from another page. scripts/seo-check.mjs and the e2e suite read these from this file, so keep them written
 * as `slug: '…'`, `neighbourhoods: null` / `neighbourhoods: ['…']` and `localExample: null` / `localExample: '…'`.
 */
import type { Faq } from './service-pages';
import { packageById, priceLabel, type PackageId } from './packages';

const price = (id: PackageId) => priceLabel(packageById(id)!).text;

export interface Area {
  /** The address is /web-design-<slug>/. */
  slug: string;
  name: string;
  /** Page title for search results (" | Mann Patel" is added; 47 characters at most). */
  title: string;
  description: string;
  eyebrow: string;
  h1: string;
  /** The H1 split into display lines; the last one is set in lime. Must join back to `h1`. */
  lines: string[];
  lead: string;
  /**
   * Neighbourhoods served, exactly as Mann lists them. Never invented. null (or empty) = not supplied yet,
   * and the page stays an unpublished draft.
   * SEO audit, 20 Dec 2026: the list is no longer shown on the page (34 and 53 names read as keyword stuffing). It
   * stays here as Mann's confirmation of where he works, and as the switch that publishes the page; `local` says
   * where in the area, in a few plain sentences.
   */
  neighbourhoods: string[] | null;
  /**
   * SEO audit, 20 Dec 2026: two or three plain sentences on where in the area, naming only places with a real reason
   * (where Mann is based or has lived and worked, a project there), every fact already on the site (About, the case
   * studies). Shown under "Where in <name>?". Left out = the list above shows instead (drafts show a "To confirm" note).
   */
  local?: string[];
  /** The line above the neighbourhood list. Default: "Every neighbourhood in <name>, including:". */
  neighbourhoodsLead?: string;
  /**
   * The place written out in full for the neighbourhoods heading, "Neighbourhoods I serve in <placeName>." (SEO audit,
   * 1 Dec 2026: "Scarborough" alone also brings up the UK). Left out = the heading stays "Neighbourhoods I serve."
   */
  placeName?: string;
  /**
   * Guides listed with the services under "What I do" (SEO audit, 1 Dec 2026): the guide's id (its file name) and the
   * link text. Each shows only while its guide is published (src/lib/published.ts). The key is `id`, not `slug`:
   * scripts/seo-check.mjs reads every `slug: '…'` in this file as an area page.
   */
  guides?: { id: string; label: string }[];
  /**
   * One or two sentences on a real project in this area, exactly as Mann words it (Nov 2026 audit fixes), shown under
   * "Local work" with the projects whose location names the area. Leave it out where those projects say enough (the
   * Scarborough page). null = needed but not supplied: the page stays a draft, and previews show a "To confirm" note.
   */
  localExample?: string | null;
  /**
   * "What I found in <name>" (SEO report follow-up, 19 Nov 2026): a few short lines from Mann's own local checks, such
   * as the after-hours call study (src/content/guides/how-scarborough-businesses-answer-after-hours.md). Totals only,
   * never a business's name, exactly as Mann words them, with `how` saying what was checked and when.
   * Left out = no block on the page. Never filled with guesses or other people's statistics.
   */
  localFindings?: { points: string[]; how: string };
  /**
   * "Cut" (21 Dec 2026, docs/44-cut.md): one worked example from a real project in this area, step by step, every step
   * already shown in that project's case study (its demo and captures). Not a client result and not a promise: the
   * page labels it as an example. Left out = no example block.
   */
  example?: { q: string; lead: string; steps: { k: string; v: string }[]; note: string; href: string; link: string };
  faqs: Faq[];
}

export const areaIsDraft = (a: Pick<Area, 'neighbourhoods' | 'localExample'>) =>
  !a.neighbourhoods || a.neighbourhoods.length === 0 || a.localExample === null;
export const areaPath = (a: Pick<Area, 'slug'>) => `/web-design-${a.slug}/`;

export const areas: Area[] = [
  {
    slug: 'scarborough',
    name: 'Scarborough',
    // SEO audit, 1 Dec 2026: "Toronto" as well as "Ontario", since "Scarborough" alone also brings up the UK, Maine and Australia.
    title: 'Web Design in Scarborough, Toronto, Ontario',
    description:
      'Web designer for small businesses in Scarborough, Ontario: websites, Google Business Profile setup and online booking, with published prices.',
    eyebrow: 'Scarborough, Toronto',
    h1: 'Web design in Scarborough, Ontario',
    lines: ['Web design in', 'Scarborough, Ontario'],
    placeName: 'Scarborough, Toronto',
    guides: [{ id: 'how-much-does-a-website-cost-in-toronto', label: 'What a website costs in Toronto' }],
    // From About (#story) and the case studies (Samp Hair & Spa; Nest & Rest Cleaning). Mann approved the first sentence on
    // 26 Dec 2026; the others are to be confirmed by him.
    local: [
      'I’m based next door in North York, and I used to work here in Scarborough as a security guard at the Pan Am Sports Centre.',
      'The salon website I’m building now is for Samp Hair & Spa on Painted Post Drive.',
      'My own cleaning business, Nest & Rest, will serve homes in Scarborough when it opens in summer 2027.',
    ],
    lead: 'I’m Mann Patel, a web designer for small businesses in Scarborough, Ontario. I build websites, set up Google Business Profiles and connect online booking here and across Toronto and the GTA, with my prices published. I work in English, Gujarati and Hindi.',
    // "Cut" (21 Dec 2026): the salon request, as the Samp Hair & Spa design preview's booking card works (its case study:
    // BookingPath and the demo). The service names are the salon's own; the times are the demo's sample list.
    example: {
      q: 'Example: a salon appointment request',
      lead: 'How a customer asks a Scarborough salon for a time from their phone, on the design preview I’m building for Samp Hair & Spa.',
      steps: [
        { k: 'Choose', v: 'A service, in the salon’s own words: Haircut & styling.' },
        { k: 'Pick', v: 'A day and a time. Days the salon is closed are shown as closed.' },
        { k: 'Leave', v: 'A name and a phone number or email, so the salon can reply.' },
        { k: 'Then', v: 'The salon confirms by phone or email. A request isn’t an appointment until it does, and calling is one tap away.' },
      ],
      note: 'A design preview, not launched and not a paid engagement. The salon takes bookings its own way.',
      href: '/work/samp-hair-spa/#samp-demo',
      link: 'Try the booking card',
    },
    // Mann serves every neighbourhood in Scarborough (15 Nov 2026). Names as Toronto uses them, checked against
    // Wikipedia's neighbourhood articles; Centennial (= Port Union) and Scarborough Junction (= Kennedy Park) are
    // left out as second names for the same places. 16 Nov 2026: Cedarbrae, Glen Andrew and Golfdale added from the
    // City's official neighbourhood list. The page says "including", so the list needn't be exhaustive.
    neighbourhoods: [
      'Agincourt',
      'Bendale',
      'Birch Cliff',
      'Bridlewood',
      'Cedarbrae',
      'Clairlea',
      'Cliffcrest',
      'Cliffside',
      'Dorset Park',
      'Eglinton East',
      'Glen Andrew',
      'Golden Mile',
      'Golfdale',
      'Guildwood',
      'Highland Creek',
      'Ionview',
      'Kennedy Park',
      'L’Amoreaux',
      'Malvern',
      'Maryvale',
      'Milliken',
      'Morningside',
      'Morningside Heights',
      'Oakridge',
      'Port Union',
      'Rouge',
      'Scarborough City Centre',
      'Scarborough Village',
      'Steeles',
      'Tam O’Shanter–Sullivan',
      'West Hill',
      'West Rouge',
      'Wexford',
      'Woburn',
    ],
    faqs: [
      {
        q: 'Are you in Scarborough, Ontario, or Scarborough in England?',
        a: 'Scarborough, Ontario, in the east end of Toronto. I’m a web designer based next door in North York, and I work with small businesses across Toronto and the GTA.',
      },
      {
        q: 'Do you only work with businesses in Scarborough?',
        a: 'No. I’m based in North York and work with small businesses across Toronto and the GTA, with a focus on North York and Scarborough.',
      },
      {
        q: 'Can you help my Scarborough business show up on Google Maps?',
        a: 'I set up or clean up your Google Business Profile, make your other listings match and give you a simple routine for asking every customer for a genuine review. Google decides local rankings, so no one can promise a position; you get a before-and-after snapshot of what changed.',
      },
      {
        q: 'What does a website cost?',
        a: `My prices are published: a website of up to five pages is ${price('website-launch')} CAD plus tax, a website with online booking and one follow-up workflow is ${price('website-enquiry')}, and Google Business Profile setup is ${price('local-visibility')}. Domain, hosting and tool subscriptions are billed to you directly by each provider.`,
      },
    ],
  },
  {
    // Nov 2026 audit fixes: scaffolded with the Scarborough page's structure and its own copy. Every sentence below is
    // already true elsewhere on the site (based in North York; working across Toronto and the GTA with a focus on
    // Scarborough and North York; Nest & Rest Cleaning serves North York; the published prices and the free check).
    // It stays an unpublished draft (not built in production, not in the sitemap, not linked) until both TODOs are done.
    slug: 'north-york',
    name: 'North York',
    title: 'North York Web Designer for Small Businesses',
    description:
      'Web designer based in North York, Toronto: websites, Google Business Profile setup and online booking for small businesses, with published prices.',
    eyebrow: 'North York, Toronto',
    h1: 'A web designer for North York small businesses',
    lines: ['A web designer for', 'North York small businesses'],
    guides: [{ id: 'how-much-does-a-website-cost-in-toronto', label: 'What a website costs in Toronto' }],
    lead: 'I’m Mann Patel, a web designer based in North York who works with small businesses here and across Toronto and the GTA. I build websites, set up Google Business Profiles and connect online booking, and my prices are published. I work with owners in English, Gujarati or Hindi.',
    // "Cut" (21 Dec 2026): a North York condo, priced the way my own business's website does it (the Nest & Rest case
    // study: the area check and the price builder, verified on the live site on 18 Dec 2026).
    example: {
      q: 'Example: a North York condo cleaning price',
      lead: 'How a condo owner in North York checks the area and gets a price before any form, on the website of my own cleaning business, Nest & Rest.',
      steps: [
        { k: 'Area', v: 'Postal code M2N 5W9: accepted, North York is in the area.' },
        { k: 'Home', v: 'A condo with 1 bedroom and 1 bathroom, regular clean.' },
        { k: 'Price', v: '$116 for the first visit, then $145.' },
        { k: 'Booking', v: 'The website is live; appointments open in summer 2027. Until then the same page offers a waitlist.' },
      ],
      note: 'My own business, not a client. The price is the website’s estimate before any contact details.',
      href: '/work/nest-and-rest-cleaning/#try',
      link: 'Try the area check and the price',
    },
    // From About (#story) and the Nest & Rest case study. Mann approved the first sentence on 26 Dec 2026; the other is to
    // be confirmed by him.
    local: [
      'I’m based in North York. While I studied, my first job was at a Subway here, and I moved back later.',
      'My own cleaning business, Nest & Rest, will serve homes in North York as well as Scarborough when it opens in summer 2027.',
    ],
    // Mann serves every neighbourhood in North York (15 Nov 2026: "include all"). Names of the former City of North
    // York's neighbourhoods as Toronto uses them. 16 Nov 2026: checked against the City's official neighbourhood list
    // (via Wikipedia's "List of neighbourhoods in Toronto"); places it names that were missing were added under their
    // everyday names (e.g. "Bedford Park-Nortown" as Bedford Park and Nortown). The page says "including".
    neighbourhoods: [
      'Amesbury',
      'Armour Heights',
      'Avondale',
      'Banbury',
      'Bathurst Manor',
      'Bayview Village',
      'Bayview Woods–Steeles',
      'Bedford Park',
      'Black Creek',
      'Bridle Path',
      'Brookhaven',
      'Clanton Park',
      'Don Mills',
      'Don Valley Village',
      'Downsview',
      'Englemount',
      'Fenside',
      'Flemingdon Park',
      'Glen Park',
      'Glenfield–Jane Heights',
      'Graydon Hall',
      'Henry Farm',
      'Hillcrest Village',
      'Hoggs Hollow',
      'Humber Summit',
      'Humbermede',
      'Humberlea',
      'Jane and Finch',
      'Lansing',
      'Lawrence Heights',
      'Lawrence Manor',
      'Ledbury Park',
      'Maple Leaf',
      'Newtonbrook',
      'North York Centre',
      'Nortown',
      'O’Connor Hills',
      'Oakdale–Beverly Heights',
      'Oriole',
      'Parkway Forest',
      'Parkwoods',
      'Pelmo Park',
      'Pleasant View',
      'Rustic',
      'St. Andrew–Windfields',
      'Sunnybrook',
      'Victoria Village',
      'Westgate',
      'Westminster–Branson',
      'Willowdale',
      'Wilson Heights',
      'York Mills',
      'York University Heights',
    ],
    // Published 15 Nov 2026 at Mann's request ("make it live"). The local work shown is Nest & Rest Cleaning, which
    // serves North York (its case study says so). TODO(Mann), optional: one or two sentences on a North York project in
    // your words; add them as `localExample: '…'` and they appear under "Local work".
    faqs: [
      {
        q: 'Do you work with businesses in North York?',
        a: 'Yes. I’m based in North York, and it’s one of the two areas I focus on, with Scarborough. I also work with small businesses across the rest of Toronto and the GTA.',
      },
      {
        q: 'How do you help a North York business get found on Google Maps?',
        a: 'Usually by starting with your Google Business Profile: the right category, services, hours and service area, real photos, and a routine for asking customers for genuine reviews. Your other listings are made to match. Google decides local rankings, so no one can promise a position; you see a before-and-after snapshot of what changed.',
      },
      {
        q: 'How much is a website?',
        a: `The prices are published. Up to five pages costs ${price('website-launch')} CAD plus tax; with online booking and one follow-up workflow, ${price('website-enquiry')}; Google Business Profile and listings set up, ${price('local-visibility')}. Your domain, hosting and tool subscriptions are billed to you by each provider, never marked up.`,
      },
      {
        q: 'Can I start with something smaller?',
        a: 'Yes. The free website and Google check is open to owners in Toronto and the GTA: I look you up the way a customer would and send a short written list of fixes, most important first, with no obligation.',
      },
    ],
  },
  {
    // Competitor gap work (16 Nov 2026): the Scarborough page's structure with its own copy. Every sentence is already
    // true elsewhere on the site (based in North York, working across Toronto and the GTA, the published prices and the
    // free check). Markham is in York Region, north of Scarborough.
    // A draft until Mann lists the neighbourhoods he serves here: not built in production, not in the sitemap, not linked.
    // TODO(Mann): the Markham neighbourhoods you serve, exactly as you would write them, and optionally one or two
    // sentences on a real Markham project as `localExample: '…'`.
    slug: 'markham',
    name: 'Markham',
    title: 'Web Design in Markham, Ontario',
    description:
      'Web designer for small businesses in Markham, Ontario: websites, Google Business Profile setup and online booking, with published prices.',
    eyebrow: 'Markham, York Region',
    h1: 'Web design in Markham, Ontario',
    lines: ['Web design in', 'Markham, Ontario'],
    lead: 'I’m Mann Patel, a web designer based in North York who works with small businesses in Markham and across Toronto and the GTA. I build websites, set up Google Business Profiles and connect online booking, and my prices are published.',
    neighbourhoods: null,
    faqs: [
      {
        q: 'Do you work with businesses in Markham?',
        a: 'Yes. I’m based in North York and work with small businesses across Toronto and the GTA, Markham included. Every account I set up, from your domain to your Google Business Profile, stays in your name.',
      },
      {
        q: 'How much does a website cost in Markham?',
        a: `The same as anywhere else I work: my prices are published. A website of up to five pages is ${price('website-launch')} CAD plus tax; with online booking and one follow-up workflow, ${price('website-enquiry')}; Google Business Profile and listings set up, ${price('local-visibility')}.`,
      },
      {
        q: 'Can you help my Markham business show up on Google Maps?',
        a: 'I set up or clean up your Google Business Profile, make your other listings match and give you a routine for asking every customer for a genuine review. Google decides local rankings, so no one can promise a position; you get a before-and-after snapshot of what changed.',
      },
      {
        q: 'Where do I start?',
        a: 'With the free website and Google check: I look you up the way a customer in Markham would and send a short written list of fixes, most important first, with no obligation.',
      },
    ],
  },
  {
    // Competitor gap work (16 Nov 2026): the Scarborough page's structure with its own copy. Every sentence is already
    // true elsewhere on the site (based in North York, working across Toronto and the GTA, the published prices and the
    // free check). Pickering is in Durham Region, east of Scarborough.
    // A draft until Mann lists the neighbourhoods he serves here: not built in production, not in the sitemap, not linked.
    // TODO(Mann): the Pickering neighbourhoods you serve, exactly as you would write them, and optionally one or two
    // sentences on a real Pickering project as `localExample: '…'`.
    slug: 'pickering',
    name: 'Pickering',
    title: 'Web Design in Pickering, Ontario',
    description:
      'Web designer for small businesses in Pickering, Ontario: websites, Google Business Profile setup and online booking, with published prices.',
    eyebrow: 'Pickering, Durham Region',
    h1: 'Web design in Pickering, Ontario',
    lines: ['Web design in', 'Pickering, Ontario'],
    lead: 'I’m Mann Patel, a web designer based in North York who works with small businesses in Pickering and across Toronto and the GTA. I build websites, set up Google Business Profiles and connect online booking, and my prices are published.',
    neighbourhoods: null,
    faqs: [
      {
        q: 'Do you work with businesses in Pickering?',
        a: 'Yes. I’m based in North York and work with small businesses across Toronto and the GTA, including Pickering. You deal with me directly, from the first brief to the handover.',
      },
      {
        q: 'What does a website cost?',
        a: `My prices are published: up to five pages is ${price('website-launch')} CAD plus tax, and a website with online booking and one follow-up workflow is ${price('website-enquiry')}. If your current site mostly works, fixing one problem is ${price('website-fix')}, by size.`,
      },
      {
        q: 'How do you help a Pickering business get found on Google?',
        a: 'Usually by starting with your Google Business Profile: the right category, your services, hours and service area, real photos, and a routine for asking customers for genuine reviews. Your other listings are made to match. Google decides local rankings, so no one can promise a position.',
      },
      {
        q: 'Is there a free option to start?',
        a: 'Yes. The free website and Google check is open to owners in Toronto and the GTA: a short written list of fixes, most important first, with no obligation to buy anything.',
      },
    ],
  },
  {
    // Competitor gap work (16 Nov 2026): the Scarborough page's structure with its own copy. Every sentence is already
    // true elsewhere on the site (based in North York, working across Toronto and the GTA, the published prices and the
    // free check). East York is a former borough of Toronto, west of Scarborough.
    // A draft until Mann lists the neighbourhoods he serves here: not built in production, not in the sitemap, not linked.
    // TODO(Mann): the East York neighbourhoods you serve, exactly as you would write them, and optionally one or two
    // sentences on a real East York project as `localExample: '…'`.
    slug: 'east-york',
    name: 'East York',
    title: 'Web Design in East York, Toronto',
    description:
      'Web designer for small businesses in East York, Toronto: websites, Google Business Profile setup and online booking, with published prices.',
    eyebrow: 'East York, Toronto',
    h1: 'Web design in East York, Toronto',
    lines: ['Web design in', 'East York, Toronto'],
    lead: 'I’m Mann Patel, a web designer based in North York who works with small businesses in East York and across Toronto and the GTA. I build websites, set up Google Business Profiles and connect online booking, and my prices are published.',
    neighbourhoods: null,
    faqs: [
      {
        q: 'Do you work with businesses in East York?',
        a: 'Yes. East York is part of Toronto, and I work with small businesses across Toronto and the GTA from my base in North York.',
      },
      {
        q: 'How much is a website for an East York business?',
        a: `The prices are published. Up to five pages costs ${price('website-launch')} CAD plus tax; with online booking and one follow-up workflow, ${price('website-enquiry')}; Google Business Profile and listings set up, ${price('local-visibility')}. Your domain, hosting and tool subscriptions are billed to you by each provider, never marked up.`,
      },
      {
        q: 'Can you redesign the website I already have?',
        a: 'Yes. A redesign of up to five pages is the same Website package as a new site, on the domain you already own. If most of your site works, a single fix costs less, and I’ll say so.',
      },
      {
        q: 'Where do I start?',
        a: 'With the free website and Google check: I look you up the way a customer would and send a short written list of fixes, most important first.',
      },
    ],
  },
  {
    // Competitor gap work (16 Nov 2026): the Scarborough page's structure with its own copy. Every sentence is already
    // true elsewhere on the site (based in North York, working across Toronto and the GTA, the published prices and the
    // free check). Ajax is in Durham Region, east of Pickering.
    // A draft until Mann lists the neighbourhoods he serves here: not built in production, not in the sitemap, not linked.
    // TODO(Mann): the Ajax neighbourhoods you serve, exactly as you would write them, and optionally one or two
    // sentences on a real Ajax project as `localExample: '…'`.
    slug: 'ajax',
    name: 'Ajax',
    title: 'Web Design in Ajax, Ontario',
    description:
      'Web designer for small businesses in Ajax, Ontario: websites, Google Business Profile setup and online booking, with published prices.',
    eyebrow: 'Ajax, Durham Region',
    h1: 'Web design in Ajax, Ontario',
    lines: ['Web design in', 'Ajax, Ontario'],
    lead: 'I’m Mann Patel, a web designer based in North York who works with small businesses in Ajax and across Toronto and the GTA. I build websites, set up Google Business Profiles and connect online booking, and my prices are published.',
    neighbourhoods: null,
    faqs: [
      {
        q: 'Do you work with businesses in Ajax?',
        a: 'Yes. I’m based in North York and work with small businesses across Toronto and the GTA, Ajax included. Everything I set up is in your name, and you get every login at handover.',
      },
      {
        q: 'What does a website cost?',
        a: `My prices are published: ${price('website-launch')} CAD plus tax for a website of up to five pages, ${price('website-enquiry')} with online booking and one follow-up workflow, and ${price('local-visibility')} for your Google Business Profile and listings.`,
      },
      {
        q: 'Can you help my Ajax business show up on Google Maps?',
        a: 'I set up or clean up your Google Business Profile, make your listings match and give you a simple routine for genuine reviews. Google decides local rankings, so no one can promise a position; you see a before-and-after snapshot of what changed.',
      },
      {
        q: 'Can I start with something smaller?',
        a: 'Yes. The free website and Google check costs nothing and comes with no obligation: a short written list of fixes, most important first.',
      },
    ],
  },
];
