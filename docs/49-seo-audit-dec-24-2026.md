# SEO audit fixes (24 Dec 2026)

The on-site fixes from the SEO audit of mannpatel.me on 24 Dec 2026. The 22–23 December redesign (up to commit `9c05b95`)
kept the site fast and sound, but removed words and links that searches need: Home went from 652 words to 179, and pages
linking to the Scarborough page from 37 to 9. This round puts back the few that matter.

The design did not change: no 3D scene (`src/film`), colour, font, page address, price, page title, menu or headline.
No dependency was added. Every new sentence is Mann's own text from the audit or a fact the site already stated. No
`Review` or `AggregateRating` markup was added.

What only Mann can do is in [`OWNER-INPUTS.md`](OWNER-INPUTS.md), "From the SEO audit (24 Dec 2026)", and
[`seo/OFFSITE-CHECKLIST.md`](seo/OFFSITE-CHECKLIST.md), section 14. The text to paste is in
[`seo/OFFSITE-COPY.md`](seo/OFFSITE-COPY.md).

## What changed, and why

| # | Change | Why | Files |
| --- | --- | --- | --- |
| 1 | **Home says who it's for.** The line under the headline adds "Websites and local SEO for small businesses." It is set a little smaller in short windows and on the smallest phones, so the button stays on the first screen. Home's structured data lists the five prices the page shows. | Home never said "local SEO" or "small businesses". | `src/pages/index.astro` |
| 2 | **Project lines say what each business is:** a travel and visa firm, home cleaning, a Scarborough salon. | "My client. Live now." says nothing about the work. | `src/data/jobs.ts` |
| 3 | **Guide summaries on /guides/**, from each guide's own description. | The page showed only titles. | `src/pages/guides/[...index].astro` |
| 4 | **Links to the area pages.** "Scarborough, Toronto" in the footer is the link, in the same words on the same line. Service and trade pages name and link North York. The two area pages link each other, and two case studies link the places they mention. | North York had one page linking to it. | `Footer.astro`, `IndustryPage.astro`, `services/[slug].astro`, `web-design-[area].astro`, two case studies |
| 5 | **Two pages answer sooner.** The missed-call guide shows its sample text right after the opening (moved whole; only its heading changed). Google Listing Setup first answers what the setup costs. | People search for exactly those two things. | the guide, `src/data/service-pages.ts` |
| 6 | **Opening hours and the Google profile on /contact/**, inside "What happens next?", and the same hours in the business data. | The profile lists hours; the site didn't. | `src/data/site.ts`, `src/lib/seo.ts`, `src/pages/contact/index.astro` |
| 7 | **Seneca Polytechnic**, the school's current name, on About and in the structured data. | It said Seneca College. | `src/pages/about.astro`, `src/lib/seo.ts` |
| 8 | **Reviews can appear on Home:** up to two, after the last scene. The list is empty, so nothing shows. | The first real review then needs one edit. | `src/pages/index.astro` |
| 9 | **Two new checks in `npm run check:seo`.** `key page links` sets the fewest pages that must link to each of seven pages; `home says` lists the words Home must contain. Both fail the check. | The redesign removed links and words, and nothing noticed. | `scripts/seo-check.mjs` |
| 10 | **Documents for the off-site work.** | | this file, `OWNER-INPUTS.md`, `email-dns.md`, `README.md`, `seo/` |

## Before and after

Measured on production builds of `9c05b95` and of this branch.

| | Before | After |
| --- | --- | --- |
| Words on Home (`<main>`) | 174 | 192 |
| Words on Work | 41 | 52 |
| Words on Guides | 102 | 303 |
| Pages linking to /web-design-scarborough/ | 9 | 37 |
| Pages linking to /web-design-north-york/ | 1 | 11 |
| Pages linking to web design, enquiry follow-up and local visibility (each) | 15 | 15 |
| Pages linking to salons and spas, and to cleaning companies (each) | 9 | 9 |

The audit's own count was 179 → 197 on Home and 102 → 305 on Guides. The counting differs a little; Home grew by the same
18 words in both.

## Decisions along the way

- **The attached patch was used, with two corrections.**
  1. On /contact/ it linked "See my Google Business Profile". The brief says to link the last four words, so "See" is
     outside the link.
  2. Its footer changed `<span>` to `<p>` but left the phone rule on `span`. On phones from about 380 px wide the phone
     number jumped up beside the name and the email dropped to a line of its own. The rule now follows the `<p>`, so the
     rows are where they were.
- **Skipped, because the setting was blank or off:** Toronto market prices (`MARKET_PRICES` is `no`), the review link, the
  reply time, Samp's Maps link, the Facebook Page and the directory links. Instagram stays `mannpatel.frames`.
- **Tests changed: only those the brief names.** The line under the headline (`site.spec.ts` in two places, `film.spec.ts` in
  one), the three project lines, three word limits (Home 120 → 140, Work 45 → 55, Guides 160 → 360) and the school's name
  (`structured-data.test.ts`, `site.spec.ts`).
- **Two waits made longer, with Mann's yes (26 Dec 2026):** in `film.spec.ts`, tabbing to another world and Back to the same place
  wait up to 40 s, not 5, like their neighbours. GitHub's machines have no graphics chip and stall for seconds while the 3D
  loads. What the two tests check is the same.
- **The DMARC value in `email-dns.md` is now the simpler starting one.** The table also asked for strict alignment
  (`adkim=s; aspf=s`), which can wait for clean reports. DNS itself was not touched.
- **CI now runs `check:seo`** on the production build it already makes (`.github/workflows/ci.yml`), added at Mann's request
  after the brief. An error fails the run; warnings don't. The Cloudflare build doesn't call it, so merge only when CI is
  green.
- **The bubble picture has a middle size for phones** (`bubble-tall-900.avif`, 32 KB; ordinary phones fetched the 1200px one,
  48 KB). CI's first full run failed on it: the Nest & Rest case study's main content came at 1,807 ms, over the 1,800 ms
  limit. The live version had the same fault: on both, 3 of 8 runs here took one more round trip (about 1,810 ms instead of
  1,660). With the new size, 0 of 16 did. Same picture, from the same tool (`tools/film/stills.mjs`); the limit is unchanged,
  and `film.test.ts` now checks the weight of each world's picture on an ordinary phone.
- **Seen, not changed:** in the reviews strip (already on other pages) there is a space before each comma in the line under a
  quote. It shows only once there is a review, and it wasn't in this brief.

## Checks run (24 Dec 2026)

| Check | Result |
| --- | --- |
| Baseline, commit `9c05b95`: `npm run check`, `npm test` | 0 errors, 0 warnings (5 hints); 24 files, 216 tests passed. |
| `npm run check` | 0 errors, 0 warnings (5 hints). |
| `npm test` | 24 files, 217 tests passed (one is new: the weight of a phone's first picture). |
| Production build + `npm run check:seo` | 0 errors, 15 warnings (empty alt text on decorative pictures; the same 15 as on `9c05b95`). |
| The two new checks, run on a production build of `9c05b95` | They fail four times, as they should: Scarborough linked from 9 pages (30 needed), North York from 1 (10 needed), and Home never says "local seo" or "small businesses". |
| `npm run build:cloudflare` | Passed. Pre-launch check 0 errors, 2 warnings (`ENQUIRY_TO_EMAIL` and `FORM_TOKEN_SECRET`, Worker secrets a local build can't see). The IndexNow step couldn't read the live sitemap from this session. |
| `npm run check:seo` on the `build:cloudflare` output, as CI runs it | 0 errors, the same 15 warnings. With the North York links taken out of a copy of that build, it fails. |
| Home's structured data (production build) | The five prices the page shows ($1,950, $3,350, $650, $450–$850, $149 a month) and the hours, 09:00 to 23:00 on all seven days. |
| The reviews strip on Home | Looked at once with two temporary entries, at 390 and 1440 px, with still pictures and with 3D: in place, nothing cut off. The entries were never committed; with none, nothing renders. |
| Screenshots of Home, Work, Guides and Contact at 320, 390 and 1440 px | Nothing cut off, overlapping or scrolling sideways. The free-check button is on Home's first screen, also at 360 × 640, 844 × 390, 1024 × 500 and 1366 × 650. |
| `npx playwright test --trace off` | 345 of 345 passed on the final code, run as three separate parts at the same time (film 66; design gates, round 16 and cut 73; site 206). An earlier run was stopped partway because the footer changed; until then it had one failure, M7 (no frame over 50 ms at 4× CPU slowdown), while builds ran on the same machine. M7 passed in the full run. The pinned Playwright expects a newer Chromium than this container has, so the run used a temporary config, not committed, that only sets `executablePath`. |
| `src/film`, `package.json`, `package-lock.json` | Unchanged. |

## Going live, and undoing it

- **Preview:** check out `seo-audit-2026-12-24`, run `npm ci`, `npm run build`, then `npm run preview`, and open
  http://localhost:4321. A preview build is noindex and also shows drafts.
- **Publish:** merge the pull request into the production branch (`ccr-96e3375f-xynmc5`). Cloudflare builds and deploys
  it. Then run `npm run check:redirects` against the live site, and request indexing for the pages listed in
  [`seo/OFFSITE-CHECKLIST.md`](seo/OFFSITE-CHECKLIST.md), section 14.
- **Undo:** in the Cloudflare dashboard, Workers & Pages → `mann-patel-website` → Deployments → the last good version →
  Rollback (immediate). Then revert the merge commit in git, or a single commit: each one is one topic. The version
  before this one is `9c05b95`.
- **Then leave it alone for four weeks**, so Search Console can show what these changes did.
