# SEO and AI search audit fixes (2 Dec 2026)

The on-site fixes from the 1 Dec 2026 SEO and AI search audit of mannpatel.me. The audit read Search Console for 9 to
29 Nov 2026: 101 clicks, nearly all for "mann patel". Four pages sat near page 1: the missed-call guide (position 9.6
for "salon missed call text back"), Pricing (6.3), Enquiry follow-up (9.1) and the ChatGPT guide (10.4). The two area
pages ranked 76 to 91. The build had no axe-core violations, so this round is titles, links, schema and a few missing
facts. No redesign, no new dependencies, and every draft stays a draft.

Off-site steps (Bing, directory profiles, the review routine) are in
[`seo/OFFSITE-CHECKLIST.md`](seo/OFFSITE-CHECKLIST.md), section 12. Inputs only Mann can supply are in
[`OWNER-INPUTS.md`](OWNER-INPUTS.md), "From the SEO and AI search audit (1 Dec 2026)".

## What changed, and why

| # | Change | Why | Files |
| --- | --- | --- | --- |
| 1 | **Titles.** Cost guide: "How Much Does a Website Cost in Toronto? (2026)", H1 "How much does a website cost in Toronto in 2026?". Redesign guide: "Website Redesign Cost in Toronto (2026)", H1 "How much does a website redesign cost in Toronto in 2026?". Both `updated: 2026-12-02`. Missed-call guide: "Salon & Cleaner Missed-Call Text-Back (Canada)". AI page: "ChatGPT & AI Search Optimization in Toronto", H1 "ChatGPT and AI search optimization for Toronto businesses". Scarborough: "Web Design in Scarborough, Toronto, Ontario", and its neighbourhoods H2 now reads "Neighbourhoods I serve in Scarborough, Toronto." | Put the searched words first, with the year where searchers use one. The AI page ranked 41.5 for "chatgpt optimization toronto" without saying ChatGPT anywhere. | `src/content/guides/how-much-does-a-website-cost-in-toronto.md`, `src/content/guides/website-redesign-cost-toronto.md`, `src/content/guides/missed-call-text-back-for-salons-and-cleaners.md`, `src/data/service-pages.ts`, `src/data/areas.ts` (title and a new optional `placeName`), `src/pages/web-design-[area].astro`, `tests/e2e/site.spec.ts` |
| 2 | **Home H1** "Web design and Google listings for Toronto small businesses." (was "Websites and…"). Phrase, line and `.stop` spans unchanged. | The H1 now says the title's main term. | `src/components/home/Hero.astro`, `scripts/seo-check.mjs`, `tests/e2e/site.spec.ts`, `tests/e2e/design-gates.spec.ts` |
| 3 | **Internal links**, inside existing lists and sentences: both industry pages and the Samp case study → the missed-call guide; Home and Google Listing Setup → the ChatGPT guide; Home's "What I do" lead → the website redesign page; footer Services column → Website redesign; both area pages → the website cost guide. | Send more of the site's link weight to the pages already close to page 1. | `src/data/industry-pages.ts` and `src/components/IndustryPage.astro` (optional `guides`), `src/content/work/samp-hair-spa.md`, `src/components/home/ServiceSummary.astro`, `src/data/service-pages.ts` and `src/pages/services/[slug].astro` (optional `moreGuides`), `src/components/Footer.astro`, `src/data/areas.ts` and `src/pages/web-design-[area].astro` (optional `guides`) |
| 4 | **Missed-call guide:** a new H2 "Missed-call text-back for cleaning companies" (with a sample labelled fictional) and one question with its answer: "Does missed-call text-back work for a one-person cleaning business?". `updated: 2026-12-02`. | The guide ranks for salons; this gives cleaning searches a section of their own. Every sentence restates a fact already on the site. | `src/content/guides/missed-call-text-back-for-salons-and-cleaners.md` |
| 5 | **"Looking for Samp Hair & Spa?" box.** New optional `clientListingUrl` in the work collection; when set, the case study opens with the box, linking "Google Maps". Empty for now, so nothing shows. | People searching the salon's name land on the case study; this sends them to the salon. | `src/content.config.ts`, `src/pages/work/[id].astro`, `docs/OWNER-INPUTS.md` |
| 6 | **Languages.** Person `availableLanguage: ['English', 'Gujarati', 'Hindi']`; "I work in English, Gujarati and Hindi." on About (Replies and timing), Contact (Prefer to talk?) and the end of the Scarborough lead. | A fact the site left out, and one that matters to many Scarborough customers. | `src/lib/seo.ts`, `src/pages/about.astro`, `src/pages/contact/index.astro`, `src/data/areas.ts` |
| 7 | **CreativeWork** on each case study, beside the breadcrumbs: name, author (the Person @id), about (`kind`), url, dateModified (`checked`), creativeWorkStatus (Launched / In progress / Prototype) and, for a public, reachable site only, a `workExample` WebSite. The Offer catalog is unchanged. | Lets search engines and AI tools tie each project to Mann. | `src/pages/work/[id].astro` |
| 8 | **/terms/ noindex** (as /free-check/), and out of the sitemap. /privacy/ is unchanged. | A legal page doesn't need to rank. | `src/pages/terms.astro`, `astro.config.mjs`, `scripts/prelaunch-check.mjs` |
| 9 | **Docs:** this report; section 12 of the off-site checklist; the two owner inputs. Then, at Mann's request: `DESIGN.md`'s headline notes say "Web design and", and `public/llms.txt` uses the new titles and the languages. | | `docs/32-seo-audit-dec-2026.md`, `docs/seo/OFFSITE-CHECKLIST.md`, `docs/OWNER-INPUTS.md`, `DESIGN.md`, `public/llms.txt` |
| – | **Two type errors fixed** (already on the base branch): ActionBar's `show` wrapped in `Boolean()`, and the H6 gate's `lcp` typed `Element \| null`. No change in behaviour. | `npm run check` has to pass. | `src/components/ActionBar.astro`, `tests/e2e/design-gates.spec.ts` |

## Decisions along the way

- **Approved by Mann (2 Dec 2026).** These changes went beyond the brief's list, so I asked first:
  - the sitemap filter in `astro.config.mjs` (build config), because `noindex` alone left /terms/ in the sitemap;
  - an allowance in `scripts/prelaunch-check.mjs`, because /terms/ is linked from the footer and /privacy/, and the
    check failed any linked noindex page;
  - the two type fixes;
  - the /contact/ phone-length budget in `tests/e2e/site.spec.ts`, from 3.75 to 4.25 screens (it already failed at
    3.98 before this round);
  - a youtube.com skip in the CI link check (`.github/workflows/ci.yml`), beside LinkedIn and Instagram: on both
    CI runs for this pull request, every link check error was the footer's YouTube link, "HTTP/2 protocol error".
    The link itself is unchanged.
- **The FAQ answer is a question heading.** Guides have no FAQ field or FAQPage markup. The answer sits under an H3
  question, the way the Business Profile guide asks its questions, so no template changed. FAQPage markup for guides
  could come later.
- **Guide links use the key `id`, not `slug`.** `scripts/seo-check.mjs` reads every `slug: '…'` in `src/data/areas.ts`
  as an area page. A `slug` key made it look for a page called `/web-design-how-much-does-a-website-cost-in-toronto/`.
- **The Scarborough H2** names the place through a new optional `placeName` (only Scarborough sets it). North York's
  heading is unchanged.
- **The headline at 320 px.** "Web design and" is 293 px wide in a 288 px column at 320 px, so below 360 px the
  headline now sets in six lines: "Web design / and Google / listings / for Toronto / small / businesses." The H8 gate
  expects that. From 360 px up it is the same four lines as before.
- **The visitor box wording** is the salon's, as briefed ("the website I'm building for the salon"). If another client
  page ever sets `clientListingUrl`, the wording needs to follow it.

## Checks run (2 Dec 2026)

| Check | Result |
| --- | --- |
| `npm run check` | 0 errors, 0 warnings (9 hints, all in the generated `dist-consent/` folder) |
| `npm test` | 20 files, 177 tests passed |
| `PUBLIC_SITE_URL=https://mannpatel.me SITE_INDEXING=true SITE_MODE=production npm run build` | Passed |
| `npm run check:seo` (on that build) | 0 errors, 2 warnings: the /privacy/ description is 158 characters, and /services/ has 857 words |
| `npm run build:cloudflare` (CI's build, with the pre-launch check) | Pre-launch check 0 errors. The 2 warnings are Worker secrets a local build can't see. |
| `npx playwright test --trace off` (preview build, as in CI) | 253 of 254 passed on the first run. The one failure, "/contact/ stays under 3.75 phone screens", already failed on the base branch in CI (3.98 screens, Actions run 46529565372); the language line adds 22 px (4.00). Mann chose to raise that budget to 4.25 (2 Dec 2026), and the test then passed. |
| Built titles | The five new titles appear exactly. Longest of the 32 pages: 60 characters (the cost guide). |
| Home H1 | "Web design and Google listings for Toronto small businesses." |
| Internal links | No broken links between pages. Missed-call guide: linked from 5 pages (/guides/, enquiry follow-up, both industry pages, the Samp case study). ChatGPT guide: 4 (/, /guides/, AI search optimization, Google Listing Setup). Cost guide: 8, both area pages included. |
| JSON-LD | Parses on /, /work/samp-hair-spa/ and /work/nest-and-rest-cleaning/. The Person on / lists English, Gujarati and Hindi. Both case studies carry CreativeWork; only Nest & Rest has a workExample (nestnrestcleaning.com). |
| /terms/ and /privacy/ | /terms/ "noindex, nofollow" and absent from `sitemap-0.xml`. /privacy/ is indexed and listed. |
| Drafts | The after-hours study and the Markham, Pickering, East York and Ajax pages are not built in production. |
| Hero headline (`npm run qa:design`, plus a per-line measurement) | 360, 390, 768 and 1440 px: four lines ("Web design and / Google listings / for Toronto / small businesses."), every word inside the column, no overflow and no sideways scroll. |

## Follow-ups (not done here)

- FAQPage markup for guides, if guides get an FAQ field.
- The repository has no `main` branch, so the pull request targets the default branch, `ccr-96e3375f-xynmc5`.
