# SEO audit fixes (13 Dec 2026)

The on-site fixes from the SEO audit of mannpatel.me on 13 Dec 2026, which scored the site 81/100 on-site. The site is
technically strong; the gaps are trust signals, a few on-page details, and switches that wait for Mann's inputs. Every
owner input in the brief was blank, so every switch stays off (`null`), exactly as before: nothing on the site is
guessed. No redesign, no new dependencies, no price changes, and every draft stays a draft.

What only Mann can do is in [`OWNER-INPUTS.md`](OWNER-INPUTS.md), "From the SEO audit (13 Dec 2026)". The off-site steps,
each with a blank for its URL and the date done, are in [`seo/OFFSITE-CHECKLIST.md`](seo/OFFSITE-CHECKLIST.md), section 13.
The monthly AI answer check is logged in [`seo/ai-answer-log.md`](seo/ai-answer-log.md).

## What changed, and why

| # | Change | Why | Files |
| --- | --- | --- | --- |
| 1 | **Krish Consultancy: "I built the website only."** A new optional `scopeNote` in the work collection, shown under the summary at the top of the case study, in the paused note's quiet box. Krish's: "I designed and built this website. I'm not part of Krish Consultancy and don't provide, arrange or vouch for its travel, visa or OCI services." Its description is shorter (168 → 123 characters): "A website in progress for Krish Consultancy, a Nairobi travel and visa firm, with every enquiry sent as a WhatsApp message." `updated: 2026-12-14`. | Krish sells travel, visa and OCI services, so readers mustn't think Mann provides or vouches for them. Google cut the old description off. | `src/content.config.ts`, `src/pages/work/[id].astro`, `src/content/work/krish-consultancy.md`, `tests/e2e/site.spec.ts` |
| 2 | **Three more directory slots.** `businessProfiles` holds `designrush`, `goodfirms` and `yelp` beside `clutch` (each `null`, with a `TODO(Mann)`), and `businessSameAs` includes all four once set. Facebook, the review link, the booking link, the reply time and Samp's `clientListingUrl` are unchanged: their inputs were blank. | Each profile joins the business structured data the day Mann sends its URL, with no code change. | `src/data/site.ts`, `tests/unit/structured-data.test.ts`, `tests/unit/competitor-gap.test.ts` |
| 3 | **Structured data.** The Person's `url` is `https://mannpatel.me/about/` (was the home page), the same value in `personJsonLd()` and `personRef()`, so the full Person and every reference to it (guide author, business founder, WebSite publisher, case-study author) agree. The `@id` stays `https://mannpatel.me/#person`. The business gains `hasMap`: the Business Profile's full Google Maps address (`gbp.mapsUrl`, also in `sameAs`). | On guide pages the author was a bare reference (id and name); now it says where to read about Mann. /about/ carries the full Person as its ProfilePage's `mainEntity`. | `src/lib/seo.ts`, `scripts/seo-check.mjs` (new "Person url" check; `hasMap` on every full business node), `tests/unit/structured-data.test.ts`, `tests/e2e/site.spec.ts` |
| 4 | **Home vs Scarborough: no change.** The input was blank, and this session had no Search Console access, so neither title changed. The question is in `OWNER-INPUTS.md` with the steps to answer it. | The rule for a blank input: change nothing without the data. | `docs/OWNER-INPUTS.md` |
| 5 | **ChatGPT guide title:** "How to Get Your Business Recommended by ChatGPT \| Mann Patel" (exactly 60 characters; was "Showing Up in ChatGPT & AI Overviews"). The H1, the address and the `updated` date are unchanged (the body didn't change). | Use the words people search. | `src/content/guides/how-to-get-recommended-by-chatgpt.md`, `scripts/seo-check.mjs`, `tests/e2e/site.spec.ts` |
| 6 | **Area pages say what the website price buys.** Under the price rows in "What does it cost?" on /web-design-scarborough/ and /web-design-north-york/: "What the $1,950 Website covers: up to five pages, one enquiry path, your own text and photos, two rounds of revisions." Built from the Website package's `priceLabel()`, name and `boundary`, so it can't drift; hidden while that price is unpublished. Beside the "All prices" link: "What a website costs in Toronto, and why" → the cost guide, while the guide is published. | Searchers compare the price with directory prices around $650 without knowing what it covers. | `src/pages/web-design-[area].astro`, `tests/e2e/site.spec.ts` |
| 7 | **/services/ links the guides:** a "Guides" row in the existing "Also" list, "Not sure what you need yet? Read the guides." → /guides/, shown while a guide is published (as the footer link is). Not added to the header menu. | One more way into the guides hub from a page that ranks. | `src/pages/services.astro`, `tests/e2e/site.spec.ts` |
| 8 | **robots.txt: no change.** `AI_TRAINING` was blank. | The rule for a blank input. | – |
| 9 | **Nest & Rest credit link (separate repository).** [mannp6903/nestnrestcleaning#35](https://github.com/mannp6903/nestnrestcleaning/pull/35): "Website by Mann Patel" → https://mannpatel.me/ in that site's footer link list, in its existing style. Its QA suite: 200 passed, 0 failed. No credit links on client sites (Samp, Gondola, Krish). | Nest & Rest is Mann's own business, so the link is his to add; client sites need each owner's OK first. | `tools/build.mjs` and the 36 built pages there |
| 10 | **Docs:** this report; "From the SEO audit (13 Dec 2026)" in the owner inputs; section 13 of the off-site checklist (and a note on section 4); a new AI answer log. | | `docs/40-seo-audit-dec-13-2026.md`, `docs/OWNER-INPUTS.md`, `docs/seo/OFFSITE-CHECKLIST.md`, `docs/seo/ai-answer-log.md` |

## Decisions along the way

- **No change needed Mann's approval.** Nothing outside the brief was changed: no build config, CI, test budget or header
  change. The new e2e assertions and seo-check rules only test what this round added.
- **Krish's `updated` date moved to 14 Dec 2026.** The brief's rule about `updated` is for guides; a case study's
  `updated` is its sitemap `<lastmod>`, and this page's visible text changed (the scope note), so its date moved with it.
- **Where the scope note sits.** Straight under the summary (the H1's lead), before the paused-preview note and the
  design choice, so it is read with the first description of the project. It reuses the paused note's box (`.cs-paused`
  and `.cs-scope` share one rule): no new style.
- **The Person `url` in previews.** A preview build has no site address, so the Person has no `url` there, as before
  (it had none for the home page either). The e2e tests check that every reference agrees and, where a url exists,
  that it is /about/; the unit test and `scripts/seo-check.mjs` check the real value on a production build.
- **Directory URL shapes.** The unit test expects each directory's profile address in its usual form
  (`clutch.co/profile/…`, `www.designrush.com/agency/profile/…`, `www.goodfirms.co/company/…`, `www.yelp.ca/biz/…` or
  `www.yelp.com/biz/…`), https and with no tracking parameters. If a real profile URL has another shape, the test says
  so; widen the pattern then, rather than change the URL.
- **The area sentence's wording.** "What the $1,950 Website covers: …" names the package ("Website", its plain name
  since 22 Nov 2026) and its price from `priceLabel()`, then the `boundary` with its first letter lowered. The cost
  guide is now linked twice on each area page: the existing row under "What do you do?" ("What a website costs in
  Toronto (2026)") and the new link under the prices, as the brief asked.
- **The Guides row's colour.** It takes the next tone in the list's cycle (`toneAt(4)`, mono), so the "Also" list keeps
  its one lime row.
- **No Search Console access.** The claude-seo plugin's `google_auth.py --check gsc` found no credentials, and the
  Windsor.ai connection has only YouTube linked. So task 4 changed nothing.
- **The Nest & Rest sitemap was kept.** That site's build dates every sitemap URL on the day it runs; a footer link
  doesn't change what any page is about, so the pull request leaves `sitemap.xml` as it was.
- **The local browser for the e2e run.** The repository pins `@playwright/test` 1.65.2, which looks for Chromium build
  1255; this container has build 1243 preinstalled. The run used a temporary config (not committed) that only adds
  `launchOptions.executablePath: '/opt/pw-browsers/chromium'` to `playwright.config.ts`. CI installs its own browser,
  so nothing changes there.

## Checks run (14 Dec 2026)

| Check | Result |
| --- | --- |
| `npm run check` | 0 errors, 0 warnings (1 hint), 156 files. |
| `npm test` | 21 files, 193 tests passed. |
| Production build (`PUBLIC_SITE_URL=https://mannpatel.me SITE_INDEXING=true SITE_MODE=production npm run build`) | Passed. |
| `npm run check:seo` (on that build) | 34 HTML pages, 30 in the sitemap. Every check this round touches passes, the new "Person url" check included, and `hasMap` on /, /contact/ and both area pages. **3 errors that already fail on the default branch** (see Follow-ups): the home H1 expectation, /vision/'s BreadcrumbList, and /services/ at 1,085 words (1,075 before). 1 warning: /privacy/'s description, 158 characters. The default branch at 7324790, built the same way, gives the same 3 errors and 2 warnings (/privacy/ and Krish's old 168-character description, now fixed). CI doesn't run this script, so there is no CI run to cite; CI run [49165946320](https://github.com/mannp6903/Mann-Patel-Personal-Profile-Website/actions/runs/49165946320) on 7324790 passed. |
| `npm run build:cloudflare` | Passed. Pre-launch check: 0 errors, 2 warnings (`ENQUIRY_TO_EMAIL` and `FORM_TOKEN_SECRET`, Worker secrets a local build can't see). "29 sitemap pages redirect permanently"; "_redirects leaves /api/ alone". |
| Preview build (`npm run build`) | Passed. |
| `npx playwright test --trace off` (preview build, as CI) | 258 passed, 0 failed, 0 flaky (12.8 minutes). This container has Chromium build 1243 and the pinned Playwright 1.65.2 looks for 1255, so the run used a temporary config (not committed) that points `launchOptions.executablePath` at the preinstalled browser; nothing else differs from `playwright.config.ts`. |
| Titles and descriptions (production build) | 30 indexable pages: longest title 60 characters (the ChatGPT guide); every description 155 or fewer except /privacy/ (158, unchanged). Home: "Web Design & Local SEO in Scarborough, Toronto \| Mann Patel" (unchanged). |
| Sitemap | `sitemap-0.xml`: 30 URLs. /terms/ and /free-check/ are built but not listed; the after-hours study and the Markham, Pickering, East York and Ajax pages are neither built nor listed. |
| Internal links | 0 broken, across every built page. |
| `_redirects` | 34 built pages, 32 lines, every one a 301; a line for every built page except / and the 404 page; no line for /api/. |
| Structured data (production build) | Parses on every page checked (/, /about/, /contact/, the ChatGPT guide, /services/web-design/, /work/krish-consultancy/, /web-design-scarborough/). Every `#person` node's url is `https://mannpatel.me/about/`; `hasMap` is `https://www.google.com/maps?cid=5023923139940890210` (also in `sameAs`); no Review or AggregateRating. |
| Sharing card | The ChatGPT guide's card (`og/p/guides--how-to-get-recommended-by-chatgpt.png`) shows the new title on three lines. Home's title didn't change, so its card didn't either. |
| Nest & Rest QA (`node tools/qa/run.mjs`, its own repository) | 200 passed, 0 failed. |

## Follow-ups (not done here)

- ~~Three `check:seo` errors that already failed on the default branch, and `/privacy/`'s 158-character
  description~~: fixed on 15 Dec 2026, at Mann's request (section below).
- FAQPage markup for guides, still open from the 2 Dec round.
- Off-site checklist section 1 still gives the sitemap's old page count; Search Console should now show about 30.
- GitHub's own "pages build and deployment" job fails at "Build with Jekyll" on every push to the default branch (87
  of its last 90 runs failed and 3 were cancelled, including run 49165944745 on 7324790). The site is served by
  Cloudflare, so this only adds a red cross beside each push; turning GitHub Pages off in the repository settings
  would stop it.

## Follow-up fixes (15 Dec 2026)

At Mann's request, after this round went live: the three `check:seo` errors and the `/privacy/` description. A
production build now gives `check:seo` 0 errors and 1 warning (/services/ at 995 words, over the 650 it aims for; it
was an error at 1,085). Nothing new is said anywhere: one expectation caught up, one piece of markup added, and two
places that said the same thing twice now say it once.

| # | Fix | How | Files |
| --- | --- | --- | --- |
| 1 | **Home H1 expectation** | The script expected the H1 from before round 15 ("Web design and Google listings for Toronto small businesses."); it now expects the page's actual H1, "Hi! I’m Mann Patel, a web designer helping Toronto’s small businesses get found, chosen and booked.", which the e2e tests already expected. The page didn't change. | `scripts/seo-check.mjs` |
| 2 | **/vision/ BreadcrumbList** | The page shows a breadcrumb (Home → Vision), so it now carries the BreadcrumbList too, built the way About's is. | `src/pages/vision.astro`, `tests/e2e/site.spec.ts` |
| 3 | **/services/ under 1,000 words** (1,085 → 995) | (a) Each closed service section wrote its one-line sentence twice: under the name for wide screens, and again at the top of the opened section for phones, with one copy hidden at each width. It is now written once, under the name; on phones it stays hidden until the section is opened, then shows full width under the name in body text, as the phone copy did, and keeps that colour after a tap (screenshots before and after match on desktop and phone). This saves 77 words here and removes the same hidden copy from the three service pages that use these sections (/services/web-design/, /services/local-visibility/ and /services/enquiry-follow-up/). (b) "Website care" left the "Also" list: it was the Website Care price row above it word for word, with the same sentence and the same link to /services/website-care/, which the price row still gives. The 1,000-word limit is unchanged. | `src/components/ServiceDetails.astro`, `src/pages/services.astro`, `tests/e2e/site.spec.ts` |
| 4 | **/privacy/ description** (158 → 138 characters) | "Privacy Policy for mannpatel.me: what the project brief form collects, why, where it goes, how long it is kept, cookies, and your choices." Same meaning; the policy and its "updated" date are unchanged. | `src/pages/privacy.astro`, `tests/e2e/site.spec.ts` (added to the copy table) |

Checks (15 Dec 2026):

| Check | Result |
| --- | --- |
| `npm run check` | 0 errors, 0 warnings. |
| `npm test` | 21 files, 193 tests passed. |
| Production build + `npm run check:seo` | 0 errors, 1 warning (/services/ at 995 words). |
| Titles and descriptions (production build) | 30 indexable pages: longest title 60, longest description 155, none over. |
| `npm run build:cloudflare` | Passed. Pre-launch check 0 errors, 2 warnings (the two Worker secrets a local build can't see); `_redirects` has a 301 for every built page and none for /api/. |
| `npx playwright test --trace off` (preview build) | 260 passed, 0 failed (11.5 minutes). Then one CSS change (the opened sentence on phones keeps the body text colour while the summary is hovered, as it is after a tap): the design gates and the services, copy, structured data, vision, privacy and link tests run again, 106 passed. Same temporary browser setting as on 14 Dec, not committed. |

CI still doesn't run `check:seo`, which is how these three went unnoticed; adding it to `.github/workflows/ci.yml`
(after the production build) would catch the next one, but changing CI is Mann's call.
