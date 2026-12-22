/**
 * Form options shared by the browser and the server.
 * Service ids must match src/data/services.ts (a unit test checks this).
 */

export const SERVICE_OPTIONS = [
  // The choices shown first on the form; the specific services below are optional detail. "Cut" (21 Dec 2026): the
  // first five are the five public services, by their public names (src/data/offer.ts); the ids stay, so links and
  // stored leads from before keep their meaning. area-search is new; area-content is an add-on, shown in the detail.
  { id: 'area-website', label: 'Website Design & Redesign', group: 'area', area: 'C' },
  { id: 'area-follow-up', label: 'Websites That Book Appointments', group: 'area', area: 'B' },
  { id: 'area-search', label: 'AEO, GEO & SEO', group: 'area', area: 'S' },
  { id: 'area-found', label: 'ChatGPT & Google Business Profiles', group: 'area', area: 'A' },
  { id: 'area-content', label: 'Print and social content', group: 'area', area: 'D' },
  { id: 'business-profile', label: 'Google Business Profile', group: 'A' },
  { id: 'reviews', label: 'Reviews and review cards', group: 'A' },
  { id: 'listings', label: 'Apple Maps, Bing and AI check', group: 'A' },
  { id: 'local-plan', label: 'Monthly “Stay found” plan', group: 'A' },
  { id: 'missed-calls', label: 'Missed-call text-back', group: 'B' },
  { id: 'enquiry-workflows', label: 'Enquiry list and follow-up', group: 'B' },
  { id: 'booking', label: 'Online booking and reminders', group: 'B' },
  { id: 'integrations', label: 'Connecting my tools', group: 'B' },
  // "Cut" (21 Dec 2026): the fifth public service, a pilot. Preselected by /contact/?service=ai-receptionist#brief.
  { id: 'ai-receptionist', label: 'AI receptionist (pilot)', group: 'B' },
  { id: 'websites', label: 'Website fix-up or new site', group: 'C' },
  { id: 'seo', label: 'Service pages and search basics', group: 'C' },
  { id: 'maintenance', label: 'Monthly care plan', group: 'C' },
  { id: 'print-design', label: 'Flyers, business cards, gift-card artwork', group: 'D' },
  { id: 'social-content', label: 'Posts, Reels, stories, hooks and scripts', group: 'D' },
  { id: 'not-sure', label: 'Help me decide', group: 'other' },
  { id: 'other', label: 'Something else', group: 'other' },
] as const;

/** Must match src/data/packages.ts (a unit test checks). Old ids are mapped in packages.ts. */
export const PACKAGE_OPTIONS = [
  { id: 'website-fix', label: 'Website Fix' },
  { id: 'website-launch', label: 'Website' },
  { id: 'website-enquiry', label: 'Website + Booking' },
  { id: 'local-visibility', label: 'Google Listing Setup' },
  { id: 'care', label: 'Website Care' },
  { id: 'check-up', label: 'Free website and Google check' },
] as const;

export const BUDGET_OPTIONS = [
  { id: 'under-1000', label: 'Under $1,000' },
  { id: '1000-2500', label: '$1,000 – $2,500' },
  { id: '2500-5000', label: '$2,500 – $5,000' },
  { id: 'over-5000', label: 'Over $5,000' },
  { id: 'not-sure', label: 'Not sure yet' },
] as const;

export const TIMEFRAME_OPTIONS = [
  { id: 'asap', label: 'As soon as possible' },
  { id: '1-3-months', label: 'In the next 1–3 months' },
  { id: 'later', label: 'Later than 3 months' },
  { id: 'flexible', label: 'Flexible' },
] as const;

export const SERVICE_IDS: readonly string[] = SERVICE_OPTIONS.map((o) => o.id);
export const PACKAGE_IDS: readonly string[] = PACKAGE_OPTIONS.map((o) => o.id);
export const BUDGET_IDS: readonly string[] = BUDGET_OPTIONS.map((o) => o.id);
export const TIMEFRAME_IDS: readonly string[] = TIMEFRAME_OPTIONS.map((o) => o.id);

export const labelFor = (list: readonly { id: string; label: string }[], id?: string) =>
  list.find((o) => o.id === id)?.label ?? id ?? '';
