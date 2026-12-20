# SEO audit fixes (20 Dec 2026)

The on-site fixes from the SEO audit of mannpatel.me on 20 Dec 2026, which scored the home page 65/100. Its goals, in
order: make it clear which "Mann Patel" this is, show more honest proof, strengthen the pages that exist without adding
pages that compete with them, and get more calls, messages and bookings.

This was an improvement pass, not a redesign. No page was added, renamed or removed, no URL changed, no dependency was
added and no price changed. Every new sentence is built from something the site already said (About, a case study, the
package data), so nothing about results, clients or reviews is new. Samp Hair & Spa is still "In progress", Nest & Rest
is still Mann's own business, results are still "not yet measured", and the Krish Consultancy scope note is unchanged.
No `aggregateRating` or `Review` markup was added. The `/start/` pages were not touched: still noindex, unlinked and out
of the sitemap.

Two inputs were blank (the Facebook Page URL and testimonials), so the work that needs them was skipped; the booking
link was already set (19 Dec 2026). What only Mann can do is in [`OWNER-INPUTS.md`](OWNER-INPUTS.md), "From the SEO
audit (20 Dec 2026)".

## What changed, and why

| # | Change | Why | Files |
| --- | --- | --- | --- |
| 1 | **Which Mann Patel.** The Person now `worksFor` the business (`#business`), so the two point at each other; `alumniOf` Seneca College, worded as About words it; and a fuller `disambiguatingDescription`: Scarborough, Toronto, Ontario, mannpatel.me, and that he is opening a cleaning business, Nest & Rest Cleaning. The business's `areaServed` adds the Greater Toronto Area. | There are other people called Mann Patel. Search engines and AI assistants need a few facts that only fit this one. "Is opening", not "founder": no Founder title until the business is registered. Never `worksFor` Nest & Rest. | `src/lib/seo.ts`, `tests/unit/structured-data.test.ts`, `tests/e2e/site.spec.ts` |
| 2 | **The AI search check is part of Google Listing Setup.** The business catalogue listed "AI search visibility check" as its own $650 Offer; it is now a related service with no price of its own, and on /services/ai-search-optimization/ the $650 Offer names the Google Listing Setup it buys. llms.txt says the same. | It read as a second product at the same price. | `src/lib/seo.ts`, `src/pages/services/[slug].astro`, `public/llms.txt` |
| 3 | **Breadcrumb markup matches the visible trail.** Guides and case studies show "Home" first, like every other page; Pricing and the area pages use the visible words ("Prices", "Web design in North York"). 14 mismatches before, none after. | Markup should say what the page shows. | `src/layouts/GuideLayout.astro`, `src/pages/pricing.astro`, `src/pages/web-design-[area].astro`, `src/pages/work/[id].astro` |
| 4 | **The Google Business Profile in the footer.** The last button in "Find me elsewhere", with the map-pin icon, linking the profile's share link (`gbp.url`), as About and the area pages do. Not on the short footer (/contact/ and /start/). | One more place that ties the site to the profile. | `src/components/Footer.astro`, `src/components/SocialLinks.astro` |
| 5 | **Reviews, ready for real ones.** Each review entry records the client's area, how and when they agreed to be quoted, and the project it is about; a review without a recorded permission is never shown. The strip now also sits on the trade pages and, filtered to that project, on each case study. The list is still empty, so nothing shows. | Testimonials were blank. When one arrives, it goes in one place and shows wherever it belongs. | `src/data/reviews.ts`, `src/components/ReviewsStrip.astro`, `src/components/IndustryPage.astro`, `src/pages/work/[id].astro`, `tests/unit/testimonial.test.ts` |
| 6 | **One dated fact under each project on Home**, from its case study: Krish live since 17 Dec 2026 (29 pages, 0 broken links the next day); Samp in progress (the "Open now" badge matched the posted hours in all 4 timed tests, 8 Nov 2026); Nest & Rest live since October 2026 (a price without any contact details asked). | Proof, with dates, that a reader can check on the case study. | `src/content.config.ts` (optional `fact`), `src/components/work/WorkCards.astro`, the three case studies |
| 7 | **One line on who you'd work with**, under the photo on Home: "I studied computer programming at Seneca College. I'm opening my own cleaning business, Nest & Rest, and I built its website from scratch." From 1280px wide it sits beside the price sentence, under the photo, so it adds no row; on smaller screens it is its own line under the sentence. | From About and the Nest & Rest case study; names no tools. | `src/pages/index.astro` |
| 8 | **Titles and descriptions** (all 60 and 155 characters or fewer): /services/web-design/ "Toronto Small Business Web Design from $1,950 \| Mann Patel"; /services/enquiry-follow-up/ "Online Booking & Missed-Call Text-Back, Toronto \| Mann Patel"; /about/ "About Mann Patel, Web Designer in Scarborough, Toronto". The web design, Google listings and booking descriptions open with what it is and its price, read from `src/data/packages.ts`. The Nest & Rest case study's description is 147 characters (was 188). | Say what the page sells, where and for how much, in the words people search. | `src/data/service-pages.ts`, `src/pages/about.astro`, `src/content/work/nest-and-rest-cleaning.md` |
| 9 | **Home headings.** The greeting stays the one H1, with "Web design and local SEO for Toronto small businesses" right under it. "Recent work" → "Recent websites"; "Where I work" → "Web design in Scarborough and North York" (built from the published area pages); "What I do" → "Websites, Google listings and booking"; "Other questions" → "Questions about cost and ownership" (other pages keep theirs). | The home page said who Mann is but not what he does or where. | `src/pages/index.astro`, `src/components/Faq.astro` |
| 10 | **Area pages in sentences.** Scarborough listed 34 neighbourhoods and North York 53. Each now says where in the area in two or three sentences, naming only places with a reason already on the site (About, the Samp case study, Nest & Rest's plans). The lists stay in `src/data/areas.ts` as the switch that publishes a page. | Long lists of place names read as keyword stuffing. | `src/pages/web-design-[area].astro`, `src/data/areas.ts`, `public/llms.txt` |
| 11 | **Trade pages linked from Home and every footer.** Under the projects on Home ("For your trade: …") and in the footer's Services column. In-links to each went from 10 to 37 pages. | They were three clicks away from most pages. | `src/pages/index.astro`, `src/components/Footer.astro` |
| 12 | **"Review management" (#review-management) and "Online booking" (#online-booking)**: their own sections on Google Listing Setup and Website + Booking, linked from /services/, the "Which one do I need?" table on /pricing/, the reviews guide (reviews only) and both trade pages. Each says what you get and what no one can promise ("A booking request is not a booking"; no promise of a number of reviews; no buying, rewarding or asking only happy customers). | Both were mentioned on several pages with nowhere to go. | `src/data/service-pages.ts`, `src/pages/services.astro`, `src/pages/pricing.astro`, `src/components/IndustryPage.astro`, `src/content/guides/how-to-get-more-google-reviews.md` |
| 13 | **A shorter redesign section on /services/web-design/**, "Redesigning the website you have": what it is, two lines and a link to /services/website-redesign/. The redesign cost guide is listed there too. | The two pages said the same thing under nearly the same heading, so they competed for one search. | `src/data/service-pages.ts` |
| 14 | **The Maps and missed-call guides open with the answer**, in their first two sentences, from their own content. Both show 20 December 2026 as updated. The other guides already did, so their dates stay. | A reader (and an AI answer) gets the answer before the story. | the two guides |
| 15 | **"Call 647-978-6903" beside the free check on Home**: a plain link with a phone icon, from the number in the site data, so the lime button stays the main action. Its tap target is 44px tall. A tap is a `phone_click` with location `hero`, like every other call link. | Some people would rather call than fill in a form. | `src/pages/index.astro` |
| 16 | **The hero fits a sideways phone again.** The line under the H1 pushed the free-check button under the consent prompt at 844 × 390 (design gate H7). There the hero now starts a little higher and the line uses body size. | Found by the design gates; fixed before anything else moved. | `src/pages/index.astro` |
| 17 | **Docs:** this report and "From the SEO audit (20 Dec 2026)" in the owner inputs. | | `docs/43-seo-audit-dec-20-2026.md`, `docs/OWNER-INPUTS.md`, `README.md` |

## Decisions along the way

- **The web design title is 58 characters, not the audit's 62.** "Toronto Small Business Web Design from $1,950" with
  " | Mann Patel" is over the 60 the SEO check allows in the audit's order, so the words were reordered.
- **No "founder".** Nest & Rest isn't registered yet, so About, the structured data and the Home line say Mann "is
  opening" it.
- **No new analytics event.** Every call, WhatsApp, email and booking link already sends `phone_click`,
  `whatsapp_click`, `email_click` or `booking_click` with a `location`, and GA4 adds the page. The new call link uses
  the same mechanism.
- **Two phone budgets went up, each with its reason written next to it.** Home 9.25 → 9.75 screens at 390 × 844
  (9.61 measured: the line under the H1, the line on who you'd work with, the project facts, and the trade links on
  Home and in the footer); Google Listing Setup 12.5 → 13 (12.80 measured: the review management section, already
  trimmed to three lines). Every other budget is unchanged, and every page still passes its own. No other test was
  loosened. Where a copy test changed, it changed because the copy did on purpose, and the commit says so.
- **/services/ stays under 1,000 words** (999): the new links read "Review management" and "Online booking".
- **Two things the full browser run caught, both fixed before the pull request.** (1) The review management section
  first took the id `reviews`, which the Reviews entry in that page's service list already had (and which
  /services/#reviews forwards to): two elements with one id. The section is now `#review-management`, and every link
  points there. (2) The line on who you'd work with added a row under the price sentence, so at 1440 × 900 the first
  project started at y=1061, past the 1000 the layout test has allowed since the 8 Nov audit. From 1280px the line now
  sits beside the sentence (the photo already rests above the band there): the first project starts at 995. The
  layout, duplicate-id and anchor-forwarding tests were not changed; this round's own test for the two sections now
  uses the new anchor and checks that each anchor exists once.
- **One more that CI's link check caught.** The footer's Business Profile button first linked the full cid address
  (`gbp.mapsUrl`), which Google answers with 403 Forbidden to link checkers, so CI's lychee step failed on every page.
  `src/data/site.ts` already says the share link (`gbp.url`) is for visible links and the cid address for structured
  data; the button now follows that. CI's exclusion list was not changed. A new test checks the footer button's link.
- **The call link on very small phones.** From 360 × 640 up, both the button and the call link are on the first
  screen. On a 320 × 568 phone the call link sits just below it (its bottom edge at 591px); the button doesn't move.
- **No unused CSS was removed.** The only selectors with no match on a built page belong to parts that show
  conditionally (the neighbourhood list on draft area pages, the video and transcript blocks, the reviews strip), so
  removing them would break those parts.
- **No new characters, so no font re-cut.** Every character the new copy uses is already in the subset.
- **The neighbourhood lists stay in the data.** They are Mann's record of where he works and the switch that publishes
  an area page; only the pages stopped printing them.
- **The local browser for the e2e run.** As on 14 Dec, this container's Chromium is an older build than the pinned
  Playwright expects, so the run used a temporary config (not committed) that only sets `launchOptions.executablePath`.

## Checks run (20 Dec 2026)

| Check | Result |
| --- | --- |
| `npm run check` | 0 errors, 0 warnings (9 hints). |
| `npm test` | 22 files, 207 tests passed. |
| Production build (`PUBLIC_SITE_URL=https://mannpatel.me SITE_INDEXING=true SITE_MODE=production npx astro build`) + `npm run check:seo` | 0 errors, 1 warning: /services/ at 999 words (limit 1,000, aim 600). Before this round: 0 errors, 2 warnings (/services/ at 995 words, and the Nest & Rest description at 188 characters, now 147). |
| Titles and descriptions (production build) | The same 30 indexable pages as before. No duplicate titles or descriptions; none over 60 or 155 characters; one H1 on every page. |
| Structured data (production build) | Parses on all 38 built pages; the Person, the business and the website each defined in full once, referenced everywhere else; no `Review` or `AggregateRating`. |
| Internal links | Lowest in-link count is 4 (the ChatGPT guide). The trade pages went from 10 to 37 pages linking to them; the redesign cost guide from 3 to 4. |
| Sitemap `lastmod` | Moves only for pages whose sources changed in this round; guides use their front-matter dates (the Maps and missed-call guides now 2026-12-20). |
| `npm run build:cloudflare` | Passed. Pre-launch check 0 errors, 2 warnings (`ENQUIRY_TO_EMAIL` and `FORM_TOKEN_SECRET`, Worker secrets a local build can't see). 29 sitemap pages redirect permanently to their trailing-slash address, and `_redirects` leaves /api/ alone; `_headers` carries the security headers and caching rules, unchanged. The IndexNow step couldn't read the live sitemap from this session (no access to the live site); Cloudflare's build can. |
| Redirects keep `?utm_` | The Worker's `canonicalUrl` keeps the query string (unit-tested in `tests/unit/canonical-url.test.ts`). The live check, `npm run check:redirects`, needs the live site, which this session couldn't reach: run it after the deploy. |
| 404 page | `/no-such-page/?utm_source=x` answers 404 with `noindex, nofollow`, the title "Page not found \| Mann Patel", and links home and to the services. |
| Motion | Every animation uses transform, opacity or stroke-dashoffset; with reduced motion the duration tokens are 0. Nothing to change. |
| Fonts | No new characters in the copy, so the subsets were not re-cut. |
| Sharing cards (production build) | The retitled pages' cards show the new titles: web design, booking and About. |
| Screenshots | Home's first screen at 360, 768 and 1440: the line under the H1 and both actions show; the call link sits beside the button at 768 and 1440 and under it at 360. Also looked at: the Scarborough page's sentences, the new pricing rows, the footer at 360. |
| `npx playwright test --trace off` (preview build, as CI) | First full run: 266 passed, 4 failed. Three failures were the duplicate `reviews` id and one was the work starting past y=1000 at 1440 × 900; both are fixed (Decisions, above). Second full run, on the fixed build: 269 passed, 1 failed (14.0 minutes): a check in this round's own test looked on the wrong page. With the check moved, that test and the four from the first run passed (6 of 6). Same temporary browser setting as on 14 Dec, not committed. |
| Lighthouse 13.9.1, mobile, simulated throttling (lab), production build on a local server | Before and after, /, /services/web-design/ and /web-design-scarborough/ score 100 in performance, accessibility, best practices and SEO. LCP before 1.3 s, 1.3 s, 1.1 s; after 1.3 s, 1.3 s, 1.1 s. CLS 0 on all three, before and after. `npm run qa:lighthouse` (/, /services/, /work/nest-and-rest-cleaning/, /contact/): 100 in all four categories on every page, LCP 1.1 to 1.3 s, CLS 0. |

Lighthouse scores are lab results: a simulated mid-range phone on a throttled connection, run against a local server,
not field data from real visitors.

## Going live, and undoing it

- **Preview:** check out the pull request's branch, run `npm install`, `npm run build`, then `npm run preview`, and open
  http://localhost:4321. A preview build is noindex and also shows the draft area pages. The pull request's CI run
  shows the unit, build and browser tests.
- **Publish:** merge the pull request into the production branch (`ccr-96e3375f-xynmc5`); Cloudflare builds and
  deploys it, then pings IndexNow. Then run
  `npm run check:redirects` against the live site (it checks that redirects keep `?utm_` parameters), and ask Search
  Console to recrawl /, /services/web-design/, /services/enquiry-follow-up/ and /about/ (URL Inspection → Request
  indexing) so the new titles show sooner.
- **Undo:** in the Cloudflare dashboard, Workers & Pages → `mann-patel-website` → Deployments → the last good version →
  Rollback (immediate). Then, in git, revert the merge commit, or a single commit (each one is one topic), and merge
  that.
