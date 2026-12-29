# Owner inputs: what Mann needs to decide or supply

Everything below is tracked in code. Unverified **claims** are wrapped in `<Confirm>` (production builds fail until they're resolved). Missing **optional** items use `<PreviewNote>` (shown in previews only). Run `grep -rn "Confirm note\|confirm:\|Confirm:\|PreviewNote note" src` to list them.

## From the SEO report (26 Dec 2026)

Record: [`50-seo-report-dec-26-2026.md`](50-seo-report-dec-26-2026.md).

**Where the business is based: answered.** Mann, 26 Dec 2026: **North York**. The whole site says so now, and Mann approved
the two sentences about himself on the Scarborough and North York pages. The place is `profile.location` in `src/data/site.ts`;
it is also written out in `src/lib/seo.ts`, `src/data/` (areas, faqs, says), `public/llms.txt` and on Home and About.

**Do this the day it goes live:** change your Google Business Profile to North York (service area only, address hidden), and
paste the new description from [`seo/OFFSITE-COPY.md`](seo/OFFSITE-COPY.md). Google may ask you to verify it again.

**Still waiting for you:**

| What | Turns on |
| --- | --- |
| Your Google review link, Facebook Page, reply time and directory profiles (the table below) | SEO-05 |
| The first real reviews, each with permission to publish. Home is at its word limit, so tell me too if it may go past 140 words for them | SEO-06 |
| Gondola Hair Design: the owner's written permission, then what was built, the dates, the address, what they had before and screenshots | SEO-07 |
| Samp Hair & Spa: the preview's open accessibility items fixed, and the launch | SEO-08 |
| A real North York project | SEO-09 |
| The 30 after-hours calls | SEO-10 |

## From the SEO audit (24 Dec 2026)

Record: [`49-seo-audit-dec-24-2026.md`](49-seo-audit-dec-24-2026.md). These settings were still blank, so nothing shows
for them yet. Send any of them and it goes in one line:

| Setting | Where it goes | What it turns on |
| --- | --- | --- |
| `REVIEW_LINK`: your Google "Ask for reviews" link | `gbp.reviewUrl` in `src/data/site.ts` | "or leave a Google review if we’ve worked together" on /contact/, under "What happens next?" |
| `REPLY_TIME`, in your own words (for example "I reply within one business day") | `profile.contact.replyTime` in `src/data/site.ts` | That line on /contact/ |
| `SAMP_MAPS_LINK`: Samp Hair & Spa's Google Maps link | `clientListingUrl` in `src/content/work/samp-hair-spa.md` | "Looking for the salon? Find it on Google Maps" on its case study |
| `FACEBOOK_PAGE`: your business Page's URL | `social` → facebook in `src/data/site.ts` | A Facebook link on /about/ and /vision/, and the business `sameAs` |
| `DIRECTORY_LINKS`: your Clutch, DesignRush, GoodFirms and Yelp profile URLs | `businessProfiles` in `src/data/site.ts` | Each joins the business `sameAs`. `https://`, no tracking parameters |

Two settings have a value and can change later:

- `MARKET_PRICES` is `no`: the cost guide keeps only your own prices. `yes` adds a small table of other companies'
  published Toronto prices, each with its source.
- ~~`INSTAGRAM`~~ **Done (29 Dec 2026):** the site links to `mannpatel.me`, which now has posts. YouTube stays
  `mannpatel.frames`.

**Please check your opening hours.** /contact/ and the structured data now say 9 AM to 11 PM, every day, as your Google
profile did on 24 Dec 2026. If they change, change `gbp.hours` in `src/data/site.ts` and the profile together.

**Only you can do these:** section 14 of [`seo/OFFSITE-CHECKLIST.md`](seo/OFFSITE-CHECKLIST.md), with the text to paste
in [`seo/OFFSITE-COPY.md`](seo/OFFSITE-COPY.md).

## From the SEO audit (20 Dec 2026)

Record: [`43-seo-audit-dec-20-2026.md`](43-seo-audit-dec-20-2026.md). The booking link was already set (19 Dec). Two
inputs were blank, so the work that needs them waits:

| Input | Where it goes | What it turns on |
| --- | --- | --- |
| Facebook Page URL | `social` → facebook in `src/data/site.ts` | The Facebook button, the About entry and the business `sameAs` (unchanged from 13 Dec) |
| A real testimonial, with the client's permission to publish it | `reviews` in `src/data/reviews.ts`: the exact words, the name as they agreed to show it, the source (Google review or written), the date, **how and when they agreed** (`permission`, for example "Email, 2027-01-05"), and optionally their area and the project (`project: 'samp-hair-spa'`) | The reviews strip on Home, the services, pricing, area and trade pages, and that project's case study. No review markup is added for your own business |

**Please check the area sentences.** The Scarborough and North York pages no longer list neighbourhoods; they say where
in the area in a few sentences, taken from About and the case studies. Each is marked "To be confirmed by Mann" in
`src/data/areas.ts` (`local`). Tell me if any of these is wrong, or if you'd rather leave it out:

1. ~~Scarborough: "I used to work here as a security guard at the Pan Am Sports Centre."~~ **Approved in its new wording, 26 Dec 2026.**
2. Scarborough: "The salon website I'm building now is for Samp Hair & Spa on Painted Post Drive."
3. ~~North York: "While I studied, my first job was at a Subway in North York, and I moved back here later."~~ **Approved in its new wording, 26 Dec 2026.**

**The home page title:** ~~unchanged~~ changed on 26 Dec 2026 to "Toronto Web Designer for Small Businesses | Mann Patel".

**Only you can do these:**

1. After the merge, run `npm run check:redirects` from your computer (it checks the live redirects keep `?utm_`
   parameters), and in Search Console request indexing for /, /services/web-design/, /services/enquiry-follow-up/ and
   /about/, whose titles changed.
2. The first time a client agrees to be quoted, save how and when they agreed (an email or a screenshot of the
   message) before the words go on the site.

## From the inbound system (19 Dec 2026)

Steps in [`tools/inbound-followup/README.md`](../tools/inbound-followup/README.md); why in [`42-inbound-system.md`](42-inbound-system.md).

1. ~~Cal.com event~~ Done 19 Dec 2026: `https://cal.com/mannpate.me/intro-call` is `bookingUrl`. The missing "l" is in the Cal.com username (checked 22 Dec 2026: this address works, the `mannpatel` ones are 404). To fix it, change the username in Cal.com and `bookingUrl` together. Still to do in Cal.com, once `/start/booked/` is live: **Redirect on booking** → `https://mannpatel.me/start/booked/` (forward parameters on), and a 15-minute buffer after each call (the slots are back to back).
2. The Leads sheet and Apps Script; `ENQUIRY_WEBHOOK_URL` in Cloudflare; the Cal.com webhook; then `followUpEmails = true` (`src/data/inbound.ts`) in the same deploy.
3. A mailing address for the follow-up emails' footer (CASL), for example a PO box.
4. Optional: a 60-second hello video for the thank-you page (`welcomeVideo`).
5. GA4: mark `qualify_lead` and `booking_complete` as key events.

## Upgrade report, Phase 2 (22 Nov 2026)

Detail: [`docs/30-upgrade-report-phase-2.md`](30-upgrade-report-phase-2.md). The packages are now **Google Listing Setup**,
**Website** and **Website + Booking** (plus Website Fix and Website Care), at the same prices. Still yours to supply:
typical durations for the five project steps (shown on Home's process line once you confirm them) and a reply time
(`profile.contact.replyTime`).

## Before the 25 Nov 2026 launch (upgrade report, Phase 1)

Detail and a draft message: [`docs/29-upgrade-report-phase-1.md`](29-upgrade-report-phase-1.md#what-only-mann-can-do-phase-1).

1. **Book a 15-minute call:** create the link (Cal.com or a Google Calendar appointment schedule) and paste it into
   `bookingUrl` in `src/data/site.ts`. The button then appears in the hero, the footer, the phone bar, /contact/,
   /pricing/ and the area pages (until then the phone bar offers "Call").
2. **Message the Samp owner today** for words you may publish and permission to photograph the salon.
3. **Fix the Samp preview's 31 contrast items and 1 ARIA attribute**, re-test, and update the case study row.
4. **Recapture Samp** after the fixes (desktop and phone).
5. **Set `gbp.reviewUrl`** from Google Business Profile → "Ask for reviews".
6. **Decide the services phone:** keep "Your business" (the reader's own), or show the Samp screen for the website step
   with an honest "Request sent" ending (its site takes appointment requests, not instant bookings).

## The short set of questions (highest impact first)

0. **Switch on direct enquiry delivery (the main blocker, 8 Nov 2026 audit).** The live form reports
   `connected: false` because the Worker secret **`ENQUIRY_TO_EMAIL`** isn't set. Turn on Email Routing,
   verify your inbox as a destination, add the secret, then send one real free check and one real brief
   to yourself (`docs/14` §5, `docs/05` §1), or run `npm run check:enquiry -- https://mannpatel.me --send --reply-to <you>`
   which sends both, marked “[Delivery test]” (round 10). Until then the forms say so honestly and offer the email app
   or “Copy my brief”.

1. ~~Nest & Rest website is down~~ **Resolved:** the site was back online later on 31 Oct 2026. The case study now uses fresh captures of the live site. (Still recommended: add the domain as a *verified domain* in GitHub Pages settings.)
2. ~~How was the Nest & Rest site built?~~ **Answered (31 Oct 2026): built from scratch by Mann.** Nest & Rest has no paying clients yet; bookings open in summer 2027, and the site now says so everywhere.
3. ~~Concept samples~~ **Answered (31 Oct 2026): removed.** Kettle & Crumb and Northline Plumbing are gone from the site; the Work page shows only real projects (Nest & Rest, Samp Hair & Spa).
4. ~~Public contact details~~ **Answered (1 Nov 2026; phone added 9 Nov 2026):** the public email is **info@mannpatel.me** (`profile.contact.email` in `src/data/site.ts`). Your **phone number** (supplied 9 Nov 2026) is stored **encoded** in `profile.contact.phoneKey` (reversed digits in base64, so it isn't plain text in this public repository) and drives the **Call / WhatsApp / Text** buttons in the footer, the phone menu, the hero (desktop), every closing call to action and the contact page. Since 14 Nov 2026 (SEO audit, your decision) pages show it **in full** (647-978-6903, tap to call) in the footer and on /contact/, and the business structured data lists it (+1-647-978-6903), so it matches your Google Business Profile and directory listings. The build variable `PUBLIC_CONTACT_PHONE` still overrides it if you ever change numbers. **Check WhatsApp is set up on that number.**
4b. **Social links (9 Nov 2026).** **LinkedIn** (`linkedin.com/in/mannp6903`) and **GitHub** are linked, as buttons in the footer and on About (LinkedIn also in the phone menu) and in the structured data. **Instagram: send the link** and set `url` for `instagram` in `src/data/site.ts` → `social`; the button (icon ready) then appears in the footer, About and the phone menu. Facebook works the same way. Unset profiles are never shown (no dead buttons).
5. ~~Domain~~ **Answered (31 Oct 2026): mannpatel.me** (your domain; replaces the earlier mannpatel.ca plan). Set as the production URL in `scripts/build-cloudflare.mjs` and `wrangler.jsonc`. Owner action: add it to Cloudflare (see `docs/05` §4).
6. ~~Public location wording~~ **Answered (31 Oct 2026): based in Toronto, serving the GTA.** The hero says "Mann Patel · Toronto" and the FAQ says you work with small businesses across the GTA. (Clients outside the GTA aren't mentioned; tell me if you want to add remote work.)
7. ~~Portrait~~ **Done (31 Oct 2026; updated 8 Nov 2026):** the cut-out is drawn as the signal-line portrait in the home hero, the 404 page style and the share image ("Show photo" switches to the real photo); phones also show a small round face photo beside your name. The full street photo is only on the About page (removed from the home page at your request).
8. ~~Your story~~ **Answered (31 Oct 2026):** the About page now tells Mann's story (Palana → Seneca → Saint John → Thunder Bay → North York → Walmart → Nest & Rest), with the depression and the lost job described plainly. Edit it any time in `src/pages/about.astro`.
9. ~~AI tools FAQ~~ **Answered (31 Oct 2026): accurate**, published as written.
10. ~~Privacy details~~ **Decided (31 Oct 2026, Mann: "do whatever is best"; updated 1 Nov 2026):** Cloudflare hosts the site and delivers each enquiry by email (Cloudflare Email, no Resend), Google (Gmail) hosts the inbox; both are named on the Privacy page, which also covers calls, texts and WhatsApp. Enquiries that don't become projects are deleted from your inbox within 12 months. **Your part:** the Email Routing steps in `docs/05` §1, and once a year delete enquiry emails older than 12 months.
11. **Pricing (round 10: packages decided, prices not yet).** You chose the four bounded packages from the competitor
    brief (Website Launch, Website + Enquiry System, Local Visibility Setup, Website Care) and to keep prices out of this
    public repository until you have costed them. Until then every price line says “Written quote after a short brief” (changed from “Quoted after your free check” on 11 Nov 2026) and
    `/pricing/` is built but not linked, not in the sitemap and `noindex`. **To publish:** cost each package (hours ×
    your rate + expenses + margin; the audit's cost check is a starting point), then set `price.amount` in
    `src/data/packages.ts`. The cards, the comparison table, the service pages, the structured data, the sitemap and the
    links to `/pricing/` all update from that one change. Confirm tax treatment in your quotes.
12. ~~Brand name~~ **Answered (31 Oct 2026): "Mann Patel".** No studio name.

13. ~~Samp Hair & Spa permission~~ **Answered (31 Oct 2026): yes**, the work-in-progress preview can be shown on the site. The project appears as *In progress* with a link to the Lovable preview. (Keep the salon's agreement in writing on file.)

## From the 11 Nov 2026 audit (only Mann can do these)

Full detail: [`docs/23-website-audit/`](23-website-audit/). Issue IDs refer to `Mann_Patel_Prioritized_Improvements.csv`.

1. **Prove the forms deliver (MP-004).** The live endpoint reports `connected: true`, but nobody has yet confirmed that a brief
   reaches your inbox. Run `npm run check:enquiry -- https://mannpatel.me --send --reply-to <your address>`, confirm both
   “[Delivery test]” emails arrive and that replying goes to the reply-to address, and note the date here.
2. **Finish and launch Samp Hair & Spa (MP-015), then ask for a testimonial (MP-003).** Fix the 31 contrast issues and the
   ARIA issue, launch on the salon’s domain, re-run the tests, and ask the owner for a short written testimonial with
   permission to publish it. This is the first third-party proof the site can show.
3. **Cost and approve “from” prices (MP-005).** Set `price.amount` in `src/data/packages.ts`; everything else updates itself.
4. **Search Console and a one-sheet enquiry log (MP-013).** Verify the domain, submit `/sitemap.xml`, and log each enquiry:
   date, source, type, qualified, outcome.
5. **Answer four questions.** Had you lived in Thunder Bay before Saint John (MP-012)? What reply time can you keep
   (MP-024)? Do you meet clients in person (Business Profile eligibility, MP-014)? Is there relevant training or experience
   you are willing to publish on About?
6. **Cloudflare dashboard (MP-018, MP-019).** Add the “Redirect from WWW to root” rule; confirm “Always Use HTTPS” is on.
   HSTS is now sent by the site itself (six months, no preload; SEO audit Phase 4, 14 Nov 2026), so leave the dashboard's
   HSTS setting off to avoid two different values. **Content Security Policy:** it runs in report-only mode first, so
   nothing can break. After the deploy, open a few pages in Chrome with DevTools → Console and look for messages starting
   “[Report Only] Refused to…”. If there are none after a week (or only ones you recognise), ask me to switch it to
   enforcing: it is one word in `src/lib/security-headers.ts`.
7. **Free-check experiment (MP-023).** Keep the hero button as it is and log each check. After ten delivered checks, if fewer
   than one led to a paid quote request, make “Start a project” the main hero button.

## From the SEO audit, Phase 3 (14 Nov 2026)

Plan and status: [`docs/seo/PLAN.md`](seo/PLAN.md). These pages wait on you; nothing about them is invented.

1. ~~List the Scarborough neighbourhoods you serve~~ **Done (15 Nov 2026): every neighbourhood in Scarborough.**
   `/web-design-scarborough/` is published with 31 neighbourhood names (Toronto's usual names, checked against
   Wikipedia's neighbourhood articles), introduced as "Every neighbourhood in Scarborough, including". Edit the list
   in `src/data/areas.ts`; emptying it takes the page back to a draft.
2. **Read the five guides on the live site.** All five in `src/content/guides/` were **published on 14 Nov 2026** at your
   request ("make everything live"): the cost guide, the Google Business Profile guide, getting recommended by ChatGPT
   and Google AI Overviews, missed-call text-back for salons and cleaners, and the Google Maps checklist. Tell me
   anything to change. Things only you have were left out rather than invented, and can be added: a real example from
   your own AI checks, screenshots from a real check, your phone provider's prices. To unpublish one, set
   `draft: true`. New guides: write them in `src/content/guides/`, then set `draft: false` and `published: YYYY-MM-DD`.
3. **After each publish:** deploy, then request indexing in Search Console for the new address (see
   [`docs/seo/OFFSITE-CHECKLIST.md`](seo/OFFSITE-CHECKLIST.md)).

## From the competitor gap work (16 Nov 2026)

Plan and status: [`docs/26-competitor-gap-hireadrian.md`](26-competitor-gap-hireadrian.md). Each item below is built and
hidden until you send it; nothing is guessed.

1. **YouTube channel URL** → `src/data/site.ts` → `youtubeUrl`. Turns on the YouTube button (footer, About), the About
   "Find me elsewhere" entry and the structured data `sameAs`.
2. **Booking link for a free 15-minute call** (Google Calendar appointment schedule or Cal.com) → `bookingUrl`. Turns on
   "Book a free 15-minute call" on /contact/, /pricing/ and the area pages (a plain link that opens in a new tab).
3. **Google review link** (Business Profile → "Ask for reviews") → `gbp.reviewUrl`. Turns on "Clients: leave a Google
   review" in the footer.
4. **Facebook Page URL** → `social` → facebook. Turns on the Facebook button, the About entry and the business `sameAs`.
5. **Neighbourhoods** for Markham, Pickering, East York and Ajax (`src/data/areas.ts`), plus an optional local-project
   line each. Those four pages stay drafts until then.
6. **Landing page design** (which package covers it, or drop it) and **a larger-site tier** (name, price, page limit, or
   skip): not built until you decide.

## From the SEO report follow-up (19 Nov 2026)

Record: [`docs/25-seo-report-followup.md`](25-seo-report-followup.md). Built and switched off until you supply them:

1. **Decisions D1 to D13** in the master prompt (Facebook Page, review link, Enquiry Setup and Enquiry Care prices, a
   "Stay found" price, text-back and confirmation-email checks, hero line, "AI" wording, print add-ons, reviews). Every
   task that needs one was skipped.
2. **Demo line** → build variable `PUBLIC_DEMO_PHONE` (a separate number for the fictional Example Cleaning Co.). Turns
   on the "Try it" box on `/services/enquiry-follow-up/`. Set it only after testing the text-back from another phone.
3. **Demo videos** → `src/data/videos.ts` (with a thumbnail and a word-for-word transcript). Turns on "Watch it work"
   and the video structured data on the same page.
4. **After-hours study** → run the calls, fill in
   `src/content/guides/how-scarborough-businesses-answer-after-hours.md`, then publish it, and add `localFindings` to
   the Scarborough (and North York) entries in `src/data/areas.ts` for the "What I found" block.

## From the SEO and AI search audit (1 Dec 2026)

Record: [`docs/32-seo-audit-dec-2026.md`](32-seo-audit-dec-2026.md). Off-site steps (Bing, directory profiles, the review
routine): [`docs/seo/OFFSITE-CHECKLIST.md`](seo/OFFSITE-CHECKLIST.md), section 12.

1. **Samp Hair & Spa Google Maps link for `clientListingUrl`** → add it to the front matter of
   `src/content/work/samp-hair-spa.md` (`clientListingUrl: https://...`). The case study then opens with a "Looking for
   Samp Hair & Spa?" box that sends people who want the salon itself to its Google Maps listing. Nothing shows until
   then.
2. **Make the 30 after-hours calls** so the drafted study can be published:
   `src/content/guides/how-scarborough-businesses-answer-after-hours.md` (`draft: true`, `outline: true`). Its "The
   method" section lists what to write down first (the search, how the 30 were picked) and what to log on each call.
   Then fill in the results table with totals only, write each section from those totals, and set `outline: false`,
   `draft: false` and a `published` date. It stays a draft until then; nothing in it is guessed.

## From the SEO audit (13 Dec 2026)

Record: [`docs/40-seo-audit-dec-13-2026.md`](40-seo-audit-dec-13-2026.md). Off-site steps, each with a blank for its URL
and the date done: [`docs/seo/OFFSITE-CHECKLIST.md`](seo/OFFSITE-CHECKLIST.md), section 13. Monthly AI answer check:
[`docs/seo/ai-answer-log.md`](seo/ai-answer-log.md).

**Inputs this round could have used.** All of them were blank, so each switch stays off (`null`), exactly as before.
None is done yet. Send any of them and it goes in one line:

| Input | Where it goes | What it turns on |
| --- | --- | --- |
| Facebook Page URL | `social` → facebook in `src/data/site.ts` | The Facebook button, the About entry and the business `sameAs` |
| Google review link (Business Profile → "Ask for reviews" → copy link) | `gbp.reviewUrl` | "Clients: leave a Google review" in the footer |
| Booking link (Cal.com or a Google Calendar appointment page) | `bookingUrl` | "Book a 15-minute call" in the hero, footer, phone bar, /contact/, /pricing/ and the area pages |
| Reply time, in your own words (for example "I reply within one business day") | `profile.contact.replyTime` | The line on /contact/ and in the footer |
| Clutch, DesignRush, GoodFirms and Yelp profile URLs | `businessProfiles` (`clutch`, `designrush`, `goodfirms`, `yelp`) | Each joins the business `sameAs`. Profile URLs only: `https://`, no tracking parameters |
| Samp Hair & Spa's Google Maps link | `clientListingUrl` in `src/content/work/samp-hair-spa.md` | The "Looking for Samp Hair & Spa?" box on its case study |
| ~~Which page should win searches with "scarborough" in them: `home`, `scarborough`, `both` or `unknown`~~ **Settled 26 Dec 2026: `scarborough`** | Decides the home page's title | `scarborough` or `both`: the home title becomes "Toronto Web Designer for Small Businesses \| Mann Patel" (Scarborough's title, the home H1 and description stay). `home`: no change |
| AI training: `allow` or `disallow` | `src/pages/robots.txt.ts` | A `Content-Signal` line in the production robots.txt (`ai-train=yes` or `ai-train=no`; search and AI answers stay allowed) |

**The Scarborough question: answered 26 Dec 2026** (Mann is based in North York; see the top of this file). It was: The home page ("Web Design & Local SEO in
Scarborough, Toronto") and /web-design-scarborough/ ("Web Design in Scarborough, Toronto, Ontario") target the same
search, and the Scarborough page ranked around 76 to 91. This session had no Search Console access, so nothing was
changed. In Search Console → Performance → Search results, last 28 days: filter Query → contains "scarborough", then
open the Pages tab for each query and note which page it lands on. Then tell me `home`, `scarborough`, `both` or
`unknown`.

**Only you can do these:**

1. **Google reviews from Samp, Krish and Gondola**, once the review link is set (`gbp.reviewUrl`): send each owner the
   link the same day you ask, ask once and follow up once at most, offer nothing in return.
2. **Bing Webmaster Tools → "Import from Google Search Console"** (one click: brings the site and the sitemap).
3. **Search Console → Indexing → Pages:** record how many of the 30 sitemap URLs are indexed, and why any are not.
4. **Directory and map profiles**, with an identical name, phone and URL (the table at the top of
   `docs/seo/OFFSITE-CHECKLIST.md`): Bing Places, Apple Business Connect, Yelp, Clutch, DesignRush and GoodFirms. Send
   me each profile URL; Yelp, Clutch, DesignRush and GoodFirms then join the business structured data.
5. **Complete the Business Profile:** your services with their published prices, 10 or more real photos, and a post
   every week.
6. **Launch Samp on its own domain**, then ask the owner for a footer credit ("Website by Mann Patel") and a written
   testimonial with permission to publish it.
7. **Gondola Hair Design case study:** it needs the owner's permission, what was built, the dates, its status and
   screenshots. Nothing about it is on the site until then.
8. **North York:** a project or a real local detail for the North York page.
9. **The 30 after-hours calls** for the drafted study
   (`src/content/guides/how-scarborough-businesses-answer-after-hours.md`, still a draft).
10. **Merge the Nest & Rest credit link** (**done 15 Dec 2026**, merged at your request and published): a separate pull request,
    [mannp6903/nestnrestcleaning#35](https://github.com/mannp6903/nestnrestcleaning/pull/35), adds "Website by Mann
    Patel" → https://mannpatel.me/ to that site's footer (your own business, so the link is yours to add). Merging it
    to `main` publishes it (GitHub Pages). Credit links on client sites (Samp, Gondola, Krish) wait for each owner's OK.

## Accounts and live actions (only Mann can do these)

| Action | Why | Where it's explained |
| --- | --- | --- |
| Create the Cloudflare Worker from this GitHub repo | Hosting + the enquiry form | `docs/05` §4 |
| Add **mannpatel.me** to Cloudflare (nameservers) | Real URL, email sender, Search Console | `docs/05` §4 |
| Email Routing on + verify your inbox + create `info@mannpatel.me` + Secret `ENQUIRY_TO_EMAIL` | Make the form deliver to your inbox; receive mail at info@ | `docs/05` §1 |
| Build variable `PUBLIC_CONTACT_PHONE` | Turn on the Call / WhatsApp / Text buttons | `docs/05` §4 step 5 |
| Live test with sample data | Prove delivery end to end | `docs/05` §1 |
| Search Console Domain property + sitemap | Indexing visibility | `docs/05` §3 |
| GA4 property (optional) | Measurement | `docs/05` §2 |
| *(Optional)* Business mailbox to send *from* info@ (e.g. Google Workspace, or Gmail "Send mail as") | Reply from info@ instead of Gmail | `docs/05` §5 |

## Where to edit content

| Content | File |
| --- | --- |
| Name, intro, location, contact details, portrait, businesses | `src/data/site.ts` |
| Services (all copy) | `src/data/services.ts` |
| Packages, boundaries, third-party costs and prices (one source) | `src/data/packages.ts` |
| Focused service pages (web design, local visibility, enquiry follow-up) | `src/data/service-pages.ts` |
| Fictional walkthrough (home and enquiry follow-up page) | `src/components/EnquiryDemo.astro` |
| FAQ | `src/data/faqs.ts` |
| Case studies | `src/content/work/*.md` |
| Industry pages (cleaning companies, salons and spas) | `src/data/industry-pages.ts` |
| Area pages (Scarborough) and their neighbourhoods, plus "What I found" (`localFindings`) | `src/data/areas.ts` |
| Demo videos on the enquiry page | `src/data/videos.ts` |
| Missed-call calculator (labels, limits, arithmetic) | `src/lib/missed-calls.ts` |
| Guides (drafts until `draft: false`) | `src/content/guides/*.md` |
| About story and principles | `src/pages/about.astro` |
| Home hero wording | `src/components/home/Hero.astro` |
| Example phone screens (fictional salon) | `src/components/home/PhoneScreen.astro` |
| Project screenshots, alt text and captions | `src/data/captures.ts` |
| Colours, fonts, spacing (design tokens) | `src/styles/tokens.css` (documented in `DESIGN.md`) |
| Privacy Policy | `src/pages/privacy.astro` |
| Terms of Use | `src/pages/terms.astro` |
