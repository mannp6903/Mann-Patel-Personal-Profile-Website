/**
 * The inbound system's settings (the inbound system, 19 Dec 2026; docs/42-inbound-system.md): /start/ (the fit check), then
 * /start/fit/ (pick a time), /start/resources/ (free help) and /start/booked/ (the thank-you page Cal.com sends people
 * back to).
 *
 * The booking link itself is `bookingUrl` in src/data/site.ts, shared with every "Book a 15-minute call" button. For
 * the full loop, set it to a Cal.com event and, in that event's settings, turn on "Redirect on booking" to
 * https://mannpatel.me/start/booked/ (forward parameters on). A Cal.com link also gets the visitor's name and email
 * filled in from the fit check.
 */

/**
 * Are the follow-up emails switched on (tools/inbound-followup: the Apps Script is deployed and its web app URL is
 * ENQUIRY_WEBHOOK_URL on Cloudflare)? The privacy page describes the Google Sheet and the follow-up emails only while
 * this is true, so it always says what actually happens.
 * TODO(Mann): set true the day you finish tools/inbound-followup/README.md, in the same deploy.
 */
export const followUpEmails = false;

/**
 * A short hello for the thank-you page: "here's what happens on our call" (60 seconds, filmed on a phone is fine).
 * A YouTube or Instagram link; it opens in a new tab (no embed, so the Content Security Policy needs nothing new).
 * TODO(Mann): film it and paste the link. null = the thank-you page doesn't mention a video.
 */
export const welcomeVideo: { url: string; label: string } | null = null;

/** What the 15-minute call covers, in order (shown on /start/fit/ and /start/booked/). */
export const callAgenda = [
  { name: 'Your business', text: 'Who your customers are, how they find you today and what a new one is worth.' },
  { name: 'The plan', text: 'What to fix or build first, and what it costs from my published prices.' },
  { name: 'Next step', text: 'If you want to go ahead, a written quote by email. If not, no follow-up pressure.' },
] as const;

/** Five minutes of homework that makes the call twice as useful (the thank-you page). */
export const callPrep = [
  'Your website or Google listing link, if you have one',
  'Two or three websites you like, a competitor’s counts',
  'Roughly what one new customer is worth to you',
] as const;

/** The guides offered as free help on /start/resources/, by slug (src/content/guides). Drafts are skipped. */
export const resourceGuides = {
  budget: ['how-much-does-a-website-cost-in-toronto', 'how-to-optimize-google-business-profile', 'how-to-get-more-google-reviews'],
  'not-open': ['google-business-profile-without-a-storefront', 'how-much-does-a-website-cost-in-toronto', 'why-isnt-my-business-on-google-maps'],
  later: ['how-to-optimize-google-business-profile', 'how-to-get-more-google-reviews', 'how-to-get-recommended-by-chatgpt'],
} as const;
