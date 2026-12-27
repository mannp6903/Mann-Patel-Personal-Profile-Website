# SEO report (26 Dec 2026)

First what was done, then the report itself, word for word. Where the two differ, the first part is right.

## What was done

| Task | Result |
| --- | --- |
| SEO-01 | **Done.** Mann, 26 Dec 2026: the business is based in **North York**. Patch B is applied, and he approved its two sentences about him. |
| SEO-02 | **Done.** Each of Home's five "What’s included" links opens the page that explains that price. No words were added. |
| SEO-03 | **Done.** Three guides show the missed-call guide under "Read next". |
| SEO-04 | **Done.** Samp Hair & Spa is labelled "Hair salon and spa (design preview)". |
| SEO-05 to SEO-10 | **Waiting for Mann.** What each one needs is at the top of [`OWNER-INPUTS.md`](OWNER-INPUTS.md). |
| SEO-11 | **Done.** This file, `README.md`, `OWNER-INPUTS.md` and the two files in [`seo/`](seo/OFFSITE-CHECKLIST.md) that profiles are copied from. |
| SEO-12 | **After the merge**, on the live site. |
| SEO-13 | **Found, and fixed on a branch.** See below. |

### Where the work went beyond the report

- **The East York draft still said "from my base in Scarborough".** Patch B missed it. It isn't published, so nobody saw it.
  It is corrected, and a new unit test fails if any area page, drafts included, names another base than `profile.location`.
- **Code comments that gave the old base** now give the new one.
- **The question of which page should win "scarborough" searches** (open since 13 December) is settled too: Home no longer
  names Scarborough in its title.

### SEO-13: the second repository

`New-site` listed both mannpatel.me and www.mannpatel.me, and also had the live Worker's name. One run of its deploy command
would have replaced the live site. Nothing suggests it deployed by itself: Cloudflare's own build check runs on this
repository, and `New-site` has none. With Mann's yes, its branch `claude/detach-from-mannpatel-me` removes both addresses and
gives it its own Worker name. **It protects the site once that branch is merged there.**

### Checks (26 Dec 2026)

| Check | Result |
| --- | --- |
| Each changed test, run before its change | Failed, as it should: Home’s price links, the Person data, four rules in `check:seo` (Home’s title, description and words, and links to North York) and the new base test |
| `npx astro check` | 0 errors, 0 warnings |
| `npm test` | 218 of 218 passed (one is new) |
| `npm run build:cloudflare` | Passed. Pre-launch check: 0 errors, 2 warnings (two Cloudflare secrets that a local build can't see) |
| `npm run check:seo` on that build | 0 errors, the same 15 warnings (decorative images) |
| Browser tests | 345 of 345 passed, run as three separate parts at the same time (66, 73 and 206), using the installed Chromium instead of the pinned one |
| "Based in Scarborough" or "web designer in Scarborough" in the built pages | 0 found |
| Pages linking to North York, and to Scarborough | 37 (was 11), and 12 (was 37) |
| Pages linking to each of the three main services | 16 (was 15), now including Home |
| Pages linking to the missed-call guide | 8 (was 5) |
| Home’s visible words | 140 or fewer at 390 and 1440 px |
| Screenshots of Home, About and both area pages at 390 and 1440 px | Nothing cut off or scrolling sideways |

### Going live, and undoing it

- **Publish:** merge the pull request when continuous integration is green. Cloudflare builds and deploys it.
- **The same day:** Mann changes the Google Business Profile to North York and pastes the new description from
  [`seo/OFFSITE-COPY.md`](seo/OFFSITE-COPY.md).
- **Then** SEO-12, and request indexing in Search Console for `/`, `/about/`, `/web-design-north-york/`,
  `/web-design-scarborough/` and `/guides/missed-call-text-back-for-salons-and-cleaners/`.
- **Then leave titles, headings and copy alone for four weeks**, so Search Console can show what this changed.
- **Undo:** Cloudflare → Workers & Pages → `mann-patel-website` → Deployments → the last good version → Rollback. Then revert
  the merge commit. The version before this one is `9bb9581`.

---

# mannpatel.me: SEO improvement report for Claude Code

Checked on 26 December 2026, against the live site and commit `9bb9581` (pull request #94, merged the same day).
Repository: `mannp6903/Mann-Patel-Personal-Profile-Website`, branch `ccr-96e3375f-xynmc5`.

This report turns the SEO audit into tasks. The audit could not open the live site, so each of its claims was checked before
it became a task. Several were out of date, and following them would have undone finished work. Section 2 lists those.

## 1. Start here

**The conclusion.** The code is not what holds this site back. The production build passes every check in the repository. What
is missing is a consistent location and outside proof: reviews, real client work and links from other sites. So this report
has few code tasks, and most of the later ones wait for facts from Mann.

**Order of work**

| Task | What | Priority | Status |
| --- | --- | --- | --- |
| SEO-01 | Say one location everywhere | Critical | Needs Mann's answer to Decision 1 |
| SEO-02 | Link Home straight to the service pages | High | Ready |
| SEO-03 | Send links to the guide that already ranks near page one | Medium | Ready |
| SEO-04 | Fix one wrong label on Samp Hair & Spa | Medium | Ready |
| SEO-05 | Switch on the review link and profile links | High | Needs links from Mann |
| SEO-06 | Publish the first real reviews | High | Needs reviews and permission |
| SEO-07 | Add the Gondola Hair Design case study | High | Needs permission and facts |
| SEO-08 | Finish Samp Hair & Spa, then update its page | Medium | Needs the preview fixed and launched |
| SEO-09 | Add a real North York project to the North York page | Medium | Needs a real project |
| SEO-10 | Publish the after-hours calls study | Medium | Needs Mann's call log |
| SEO-11 | Update the repository's own documents | Low | Same pull request as SEO-01 to SEO-04 |
| SEO-12 | Check the live site after deploying | High | After each merge |
| SEO-13 | Make sure no second repository can deploy to the domain | High | Needs access |

**Rules for this work**

1. Read `README.md`, `docs/48-film.md` and `docs/49-seo-audit-dec-24-2026.md` before editing.
2. Put SEO-01 to SEO-04 and SEO-11 in one pull request. Then leave titles, headings and page copy alone for four weeks, so
   Search Console can show what changed. SEO-05 to SEO-10 are facts and proof, so they can ship whenever they are ready.
3. Never invent a review, rating, client, result, date or credential. If a fact is missing, stop and ask Mann.
4. Keep Home at 140 visible words or fewer, counting the header and footer. It is at exactly 140 after SEO-01. Mann asked
   twice for less text on 22 December 2026, and `tests/e2e/film.spec.ts` enforces the limit.
5. Do not change `src/film`, colours, fonts, page addresses or prices.
6. The repository is public. Do not commit a home address, private client details or the filled-in call log.
7. Merge only when continuous integration is green. Cloudflare deploys the production branch on merge.

### Decisions Mann must make

**Decision 1: where is the business based?** The footer puts Mann in Scarborough on every page. The story on `/about/` says
"I moved back to North York", and the North York page says "I moved back here later". Google's guidelines ask for an accurate
address or service area, and distance is one of its main local ranking factors, so the site and the Business Profile should agree.

- **North York (recommended if Mann works from there now):** apply Patch B. Mann updates the Google Business Profile the same
  day. Google may ask him to verify it again.
- **Scarborough:** skip Patch B. Only the title clash described in SEO-01 is left to decide.

Do not apply Patch B until Mann has answered.

**Decision 2: may Gondola Hair Design be named?** See SEO-07. Nothing about it goes on the site before the owner agrees in writing.

## 2. Where the audit was out of date

| The audit said | What is true on 26 December 2026 | What to do |
| --- | --- | --- |
| The live site can't be fetched and may not be indexed | It loads normally. One search tool listed 13 of its pages, including Home, Services, Pricing and both area pages. That tool isn't Google, so 13 is a minimum | Mann reads the real count in Search Console |
| Home should grow to 700–900 words | Mann asked twice for less text. Google says there is no target word count | Do not do this. SEO-02 adds links without adding words |
| Home's heading is "Web design and Google listings for Toronto small businesses" | It is "I build websites.", with the service and place in the line below it | Keep it |
| Krish Consultancy has no case study | `/work/krish-consultancy/` is live, with 1,563 words | Nothing |
| The phone number is masked | It is a plain `tel:` link in the footer and on `/contact/`, and it is in the structured data | Nothing |
| `hasMap` may point to a home address | It points to the Google Business Profile. `check:seo` fails without it | Keep it |
| Replace the structured data with the audit's block | The live data is fuller: five priced offers, hours, areas served, profiles and a Person linked to the business | Do not replace it |
| Replace `robots.txt` | The live file allows crawling, names the AI search bots and lists the sitemap. The pre-launch check requires those bots | Do not replace it |
| Fix the www and http redirects | `http://www.mannpatel.me/about` ends at `https://mannpatel.me/about/`. `src/worker/entry.ts` sends one 301 | Nothing, beyond the check in SEO-12 |
| Say "Not the founder of MxnnCreates" in the Person data | That would tie Mann's name to the other business | Do not do this |
| Remove Nest & Rest from the Person data | It is there to tell Mann apart from others with his name. It does not belong in the Google snippet for `/about/`, though | Patch B removes it from that description only |
| Two repositories claim the domain | The live Home matches this repository. `New-site` could not be opened without a login | SEO-13 |

### What is already good, so leave it alone

| Area | Evidence |
| --- | --- |
| Crawling | 30 pages in the sitemap, all with dates. No page is without an internal link |
| Titles and descriptions | All unique. Every title is 60 characters or fewer and every description 155 or fewer |
| Headings | One main heading on every page |
| Structured data | Every block parses. No self-written reviews, ratings or street address |
| Images | 15 images have empty alt text. All are decorative, so that is correct |
| FAQ markup | Google no longer shows FAQ results. The existing markup does no harm. Add no more for ranking |
| `llms.txt` | Google Search ignores it. Keep it accurate and spend no more time on it |

## 3. Tasks for the first pull request

Both patches were applied to a copy of commit `9bb9581`, built and tested. Section 6 has the results. To pull a patch out of this file
and apply it, run this from the repository root (change both letters for Patch B):

```bash
R=path/to/SEO-REPORT-FOR-CLAUDE-CODE.md
sed -n '/^<!-- PATCH A START -->$/,/^<!-- PATCH A END -->$/p' "$R" | sed '/^<!-- PATCH/d;/^```/d' > /tmp/seo.patch
git apply --check /tmp/seo.patch && git apply /tmp/seo.patch
```

Patch B applies with or without Patch A. If a file has changed since and a patch no longer applies, make the same edits by hand.

### SEO-01: say one location everywhere (Critical, needs Decision 1)

**Problem.** The location is written by hand in 15 files, tests included, and they disagree with the story on `/about/`. A second
problem sits in the same words: the titles of Home and `/web-design-scarborough/` both target "web design Scarborough", so the
two pages compete with each other. `docs/OWNER-INPUTS.md` has had this question open since 13 December.

**Change if the answer is North York.** Apply Patch B in Appendix B. It changes:

| Where | New text |
| --- | --- |
| Home title | `Toronto Web Designer for Small Businesses \| Mann Patel` (54 characters) |
| Home description | `Web designer in Toronto for small service businesses. Websites that make booking easy, from $1,950 CAD. You own the site. Free website check.` (141) |
| Home, line under the heading | `Web designer in North York, Toronto. Websites and local SEO for small businesses.` |
| About title | `About Mann Patel, Web Designer in North York, Toronto` (53) |
| About description | `Mann Patel is a web designer in North York, Toronto. How I work, what I build for small businesses, who owns what, and how I got here.` (134) |
| About heading | `I’m Mann. I build websites in North York.` |
| North York page | Opens with "I’m based here." |
| Scarborough page | Keeps its title and heading. Opens with "I’m next door, in North York." |
| Footer | `Mann Patel, North York, Toronto`, linked to `/web-design-north-york/` |
| Structured data | `addressLocality`, `homeLocation` and `disambiguatingDescription` say North York |
| `public/llms.txt` | Four lines |
| `scripts/seo-check.mjs` | The expected Home copy, and the link minimums for the two area pages swapped (30 for North York, 10 for Scarborough) |
| Tests | One unit test and the browser tests that quote the old words |

Ask Mann to approve two sentences before merging, because they are about him:

- "I’m based next door in North York, and I used to work here in Scarborough as a security guard at the Pan Am Sports Centre."
- "I’m based in North York. While I studied, my first job was at a Subway here, and I moved back later."

**Cost to know about.** The footer now links to the North York page, so pages linking to Scarborough fall from 37 to 12. Adding
"Also Scarborough" to the footer was tried, and it took Home to 142 words, over the limit.

**Change if the answer is Scarborough.** Skip Patch B. Ask Mann whether Home should still stop competing with the Scarborough
page. If yes, change only the Home title to the one above, in `src/pages/index.astro`, `scripts/seo-check.mjs` and
`tests/e2e/site.spec.ts` (the copy list and the `toHaveTitle` check).

**Done when**

- `grep -rniE "based in scarborough|web designer in scarborough" dist/client` finds nothing.
- `npm run check:seo` reports 0 errors.
- Home shows 140 visible words or fewer at 390 and 1440 px.

### SEO-02: link Home straight to the service pages (High, ready)

**Problem.** Home is the strongest page, and it links to none of the individual service pages. Its five "What’s included" links
all go to `/pricing/`, which the header already links to.

**Change.** In `src/components/film/PriceList.astro`, send each price to the page that explains it:

| Price | Goes to |
| --- | --- |
| Website | `/services/web-design/` |
| Website and Booking | `/services/enquiry-follow-up/` |
| Google Listing Setup | `/services/local-visibility/` |
| Website Fix | `/services/website-redesign/` |
| Website Care | `/services/website-care/` |

This adds no visible words. It is in Patch A, with the matching test in `tests/e2e/film.spec.ts`.

**Done when** the built Home contains all five addresses, and each link opens its service page.

### SEO-03: send links to the guide that already ranks (Medium, ready)

**Problem.** The repository's Search Console notes put `/guides/missed-call-text-back-for-salons-and-cleaners/` at position 9.6
for "salon missed call text back" (9 to 29 November). It is the closest thing the site has to a page-one result for a service.
Only five pages link to it, and none of them is another guide.

**Change.** Add the guide to `related` in three guides. This is in Patch A:

- `how-much-does-a-website-cost-in-toronto.md`
- `how-to-get-more-google-reviews.md`
- `how-to-optimize-google-business-profile.md`

**Done when** each of the three shows it under "Read next". Leave the guide's own title and text alone. It was changed on
24 December and needs time to settle.

### SEO-04: fix one wrong label (Medium, ready)

**Problem.** The Scarborough page describes Samp Hair & Spa as "Hair salon and spa (client)". The case study says it is a design
preview and "not a paid engagement". A visitor who reads both will trust neither.

**Change.** In `src/content/work/samp-hair-spa.md`, set `industry` to `Hair salon and spa (design preview)`. This is in Patch A.

**Done when** no built page contains "Hair salon and spa (client)".

### SEO-11: update the repository's documents (Low, same pull request)

- `docs/seo/OFFSITE-CHECKLIST.md`: change the Area row in the details table to the new base. Off-site profiles are copied from
  this table, so an old value there spreads.
- `docs/seo/OFFSITE-COPY.md`: change "in Scarborough, Toronto" to the new base in the three texts that describe Mann (lines 11, 63 and 69).
- `docs/OWNER-INPUTS.md`: mark the Scarborough question as answered, with the date and Mann's answer.
- Add this report to `docs/` as the next numbered file and list it in `README.md`.

## 4. Tasks that wait for Mann

Every one of these has a slot in the code already. Until a real value arrives, nothing shows and nothing breaks.

### SEO-05: switch on the review link and profile links (High)

| Mann sends | Set it in | What appears |
| --- | --- | --- |
| Google review link (Business Profile → Ask for reviews) | `gbp.reviewUrl` in `src/data/site.ts` | "leave a Google review" on `/contact/` |
| Facebook Page address | the `facebook` entry of `social` in `src/data/site.ts` | A link on `/about/` and `/vision/`, and the business `sameAs` |
| How soon he replies, in his own words | `profile.contact.replyTime` in `src/data/site.ts` | That line on `/contact/` |
| Clutch, DesignRush, GoodFirms or Yelp profile addresses | `businessProfiles` in `src/data/site.ts` | The business `sameAs` |

Use the final `https://` address with no tracking parameters. Open each one in a browser before adding it. Show the review link to
everyone, with no reward and no "only if you were happy" wording, because Google bans both.

**Done when** each address appears in the built page, and the address in `sameAs` opens Mann's own profile.

### SEO-06: publish the first real reviews (High)

Add each review to `reviews` in `src/data/reviews.ts`: the exact words, the name as agreed, source, date, how and when they gave
permission, and optionally the business, area and project. The strip then appears on Home and the service, pricing, area and trade
pages.

- Do not add `Review` or `AggregateRating` markup. Google doesn't show stars for a business's reviews of itself.
- `docs/49-seo-audit-dec-24-2026.md` notes a stray space before each comma under a quote. Fix it when the first review goes in.
- Home is already at its word limit, so its strip will fail the 140-word test. Ask Mann whether to raise the limit for reviews.
  The recommendation is yes: a real review is worth more than any other words on the page.

### SEO-07: add the Gondola Hair Design case study (High)

This would be the site's first real client from Toronto. Krish Consultancy is a real client, but it is in Nairobi.

**Ask Mann for:** the owner's written permission, what was built, the start and launch dates, whether it is live and at what address,
what the salon had before, screenshots, and a quote if the owner offers one.

**Then:**

1. Add `src/content/work/gondola-hair-design.md`, using `krish-consultancy.md` as the pattern. Set
   `relationship: Client website` and `location: Scarborough, Toronto`. The Scarborough page lists it by itself once the location is set.
2. Add a `gondola` key to `scene` in `src/content.config.ts`, and to `captures` and `proofs` in `src/data/captures.ts`.
3. Add the same key to the `world` maps in `src/pages/work/[id].astro` and `src/components/IndustryPage.astro`. The salon world,
   `hair`, already exists.
4. Make it the example on the salon page: `caseStudy` and `caseIntro` in `src/data/industry-pages.ts`.
5. On Home and `/work/`, replace Samp with Gondola in `src/data/jobs.ts` rather than adding a fourth project. That puts a real client
   ahead of an unlaunched preview and keeps Home inside its word limit. Samp keeps its own page. The picture in that world shows
   the client's site, so it needs new captures: see `tools/film/stills.mjs` and `src/assets/film/sites`.
6. Update the tests that list the projects, the `/work/` description, `public/llms.txt` and the sharing image.

**Done when** every fact on the page can be traced to something Mann or the owner supplied, noted in the pull request.

### SEO-08: finish Samp Hair & Spa (Medium)

The case study publicly lists 31 low-contrast items and one invalid ARIA attribute as still open. Fix them in the Lovable project,
test again, launch on the salon's domain, then update `verification`, `limitations`, `websiteStatus` and `checked`. An accessibility
problem listed on a web designer's own site costs trust, so fix it rather than hide it.

### SEO-09: add real local proof to the North York page (Medium)

The page's only local example is Mann's own cleaning business, which has not opened. Once there is a real North York project, set
`localExample` for `north-york` in `src/data/areas.ts`, in Mann's words. The page and the Scarborough page share about a quarter of
their wording, mostly prices and service names, which is reasonable. More filler text would not help.

### SEO-10: publish the after-hours calls study (Medium)

`src/content/guides/how-scarborough-businesses-answer-after-hours.md` is a finished outline waiting for Mann's calls to 30 local
businesses. It is the best link opportunity on the site, because no competitor has the same data. When the totals arrive, write it
from those totals only, name no business, then set `draft: false` and `published`.

## 5. After each merge

### SEO-12: check the live site (High)

1. Run `npm run check:redirects`. It checks that www, http and addresses without a final slash each take one permanent hop.
2. Fetch the live Home and confirm the new title and the five service links.
3. Run Google's Rich Results Test on `/`, `/about/`, `/web-design-north-york/` and `/services/web-design/`. Expect no errors.
4. Run PageSpeed Insights on mobile for `/`, `/services/web-design/` and `/web-design-north-york/`. The recorded Home baseline is
   98 / 100 / 100 / 100. Google's service refused the check for this report because its daily quota was used up, so live speed
   is unconfirmed.
5. Give Mann the list of changed addresses to submit in Search Console.

### SEO-13: only one repository may deploy to the domain (High)

The audit read a second repository, `New-site`, whose settings also named mannpatel.me. It now asks for a login. If you have access,
open its `wrangler.jsonc`. If `routes` still lists mannpatel.me or www.mannpatel.me, tell Mann and remove those entries once he
agrees. A deploy from there could replace the live site.

### What to measure four weeks later

Search Console, last 28 days, compared with the last recorded figures (9 to 29 November 2026):

| Search | Page that should win | Position then |
| --- | --- | --- |
| web design scarborough | `/web-design-scarborough/` | 76 to 91 |
| web designer north york | `/web-design-north-york/` | 76 to 91 |
| salon missed call text back | the missed-call guide | 9.6 |
| website design toronto prices | `/pricing/` | 6.3 (page average) |
| chatgpt optimization toronto | `/services/ai-search-optimization/` | 41.5 |

How to act on the result (a judgement, not a Google rule):

- **Position 4 to 15:** improve that page first. It is close.
- **Position 16 to 50:** add proof and internal links to that page.
- **Beyond 50, or no impressions:** editing the page won't fix it. Reviews, client work and outside links will.
- **Not indexed:** inspect the address in Search Console and fix the reason it gives.

Google has announced a core update for January 2027, with no exact date. If positions jump on many pages at once, check the Search
Status Dashboard before changing anything.

### Do not do these

- No new city pages. Markham, Pickering, East York and Ajax stay drafts until each has a real local project.
- No bought links, paid or filtered reviews, or keywords in the Business Profile name.
- No batch of AI-written guides. One guide with real local facts beats ten general ones.
- No promise of a ranking anywhere in the copy.

## 6. How this was checked

**Before the changes.** The live Home, About, `robots.txt`, sitemap and `llms.txt` were read directly. All 30 sitemap pages were measured
on a production build of commit `9bb9581`. `npm run check:seo` gave 0 errors and 15 warnings (the decorative images).

**With both patches applied to a copy:**

| Check | Result |
| --- | --- |
| `npm run build:cloudflare` | Passed. Pre-launch check: 0 errors, 2 warnings (two Cloudflare secrets that a local build can't see) |
| `npm run check:seo` | 0 errors, the same 15 warnings |
| `npx astro check` | 0 errors, 0 warnings |
| `npm test` | 217 of 217 passed |
| Browser tests | 345 of 345 passed, using the installed Chrome instead of the pinned Chromium |
| "Based in Scarborough" or "web designer in Scarborough" in the built pages | 0 found |
| Home's visible words | 140 or fewer at 390 and 1440 px |
| Pages linking to North York | 37 (was 11) |
| Pages linking to Scarborough | 12 (was 37) |
| Pages linking to each of the three main services | 16 (was 15), now including Home |

The changes have not been committed, pushed or deployed. If Mann chooses Scarborough, Patch A was tested only together with Patch B, so run
the full suite again before merging.

**Not confirmed:** Google's own index count, live page speed, the settings and review count of the Google Business Profile, and what is
in `New-site`. The search positions come from notes in the repository, not from Search Console directly.

## 7. For Mann: what only you can do

In this order. The text to paste is in `docs/seo/OFFSITE-COPY.md`.

1. **Answer Decision 1**, then update the Google Business Profile to match on the day the change goes live.
2. **Copy your Google review link** and send it to every real client, with the same message for each and nothing offered in return.
3. **Ask Gondola Hair Design** for written permission, and collect the facts listed in SEO-07.
4. **Finish the Business Profile:** 10 or more real photos, five services with prices, the description, and one post a week.
5. **Open Search Console → Indexing → Pages** and note how many of the 30 pages are indexed, and why any are not.
6. **Create the directory profiles** with exactly the same name, phone and website on each.
7. **Make the 30 after-hours calls** for SEO-10.

## Sources

- [Google: SEO Starter Guide](https://developers.google.com/search/docs/fundamentals/seo-starter-guide) (no target word count)
- [Google: optimizing for generative AI features](https://developers.google.com/search/docs/fundamentals/ai-optimization-guide) (no ideal page length; `llms.txt` ignored)
- [Google: guidelines for representing your business](https://support.google.com/business/answer/3038177) (accurate address or service area; hide the address if customers don't visit)
- [Google: how local results are ranked](https://support.google.com/business/answer/7091) (relevance, distance and prominence)
- [Google: Maps review policy](https://support.google.com/contributionpolicy/answer/7400114) (no incentives, no filtering)
- [Google: Search Status Dashboard, January 2027 core update](https://status.search.google.com/incidents/fU879N8NogSGvAqh2dqp)
- In the repository: `docs/49-seo-audit-dec-24-2026.md`, `docs/OWNER-INPUTS.md`, `docs/seo/OFFSITE-CHECKLIST.md` (search positions, section 14)

## Appendix A: Patch A (SEO-02, SEO-03 and SEO-04, ready)

<!-- PATCH A START -->
```diff
diff --git a/src/components/film/PriceList.astro b/src/components/film/PriceList.astro
index e9cac0e..b13c746 100644
--- a/src/components/film/PriceList.astro
+++ b/src/components/film/PriceList.astro
@@ -20,3 +20,3 @@ const nameOf = (s: string) => s.replace(' + ', ' and ');
           {p.short}{' '}
-          <a class="link" href={`/pricing/#pkg-${p.id}`}>
+          <a class="link" href={p.id === 'website-fix' ? '/services/website-redesign/' : p.page}>
             What’s included<span class="visually-hidden"> in {p.name}</span>
diff --git a/src/content/guides/how-much-does-a-website-cost-in-toronto.md b/src/content/guides/how-much-does-a-website-cost-in-toronto.md
index e95d4e8..283badc 100644
--- a/src/content/guides/how-much-does-a-website-cost-in-toronto.md
+++ b/src/content/guides/how-much-does-a-website-cost-in-toronto.md
@@ -11,2 +11,3 @@ related:
   - website-redesign-cost-toronto
+  - missed-call-text-back-for-salons-and-cleaners
 ---
diff --git a/src/content/guides/how-to-get-more-google-reviews.md b/src/content/guides/how-to-get-more-google-reviews.md
index 16031dd..bbc0849 100644
--- a/src/content/guides/how-to-get-more-google-reviews.md
+++ b/src/content/guides/how-to-get-more-google-reviews.md
@@ -10,2 +10,3 @@ related:
   - why-isnt-my-business-on-google-maps
+  - missed-call-text-back-for-salons-and-cleaners
 ---
diff --git a/src/content/guides/how-to-optimize-google-business-profile.md b/src/content/guides/how-to-optimize-google-business-profile.md
index db6d5c2..47371bb 100644
--- a/src/content/guides/how-to-optimize-google-business-profile.md
+++ b/src/content/guides/how-to-optimize-google-business-profile.md
@@ -11,2 +11,3 @@ related:
   - why-isnt-my-business-on-google-maps
+  - missed-call-text-back-for-salons-and-cleaners
 ---
diff --git a/src/content/work/samp-hair-spa.md b/src/content/work/samp-hair-spa.md
index 5befeeb..d40e3e4 100644
--- a/src/content/work/samp-hair-spa.md
+++ b/src/content/work/samp-hair-spa.md
@@ -45,3 +45,3 @@ limitations:
 outcomes: None yet. The site hasn’t launched.
-industry: Hair salon and spa (client)
+industry: Hair salon and spa (design preview)
 location: Scarborough, Toronto
diff --git a/tests/e2e/film.spec.ts b/tests/e2e/film.spec.ts
index 551681e..a2535bc 100644
--- a/tests/e2e/film.spec.ts
+++ b/tests/e2e/film.spec.ts
@@ -142,3 +142,3 @@ test.describe('Film: Home’s words', () => {
       await expect(rows.nth(i).locator('p')).toBeVisible();
-      await expect(rows.nth(i).locator('a')).toHaveAttribute('href', /^\/pricing\/#pkg-/);
+      await expect(rows.nth(i).locator('a')).toHaveAttribute('href', ['/services/web-design/', '/services/enquiry-follow-up/', '/services/local-visibility/'][i]);
       await expect(page.locator('#list > details[open]')).toHaveCount(1);
@@ -146,4 +146,3 @@ test.describe('Film: Home’s words', () => {
     await rows.nth(1).locator('a').click();
-    await expect(page.locator('#pkg-website-enquiry')).toHaveAttribute('open', '');
-    await expect(page.locator('#pkg-website-enquiry > summary')).toBeInViewport();
+    await expect(page).toHaveURL(/\/services\/enquiry-follow-up\/$/);
   });
```
<!-- PATCH A END -->

## Appendix B: Patch B (SEO-01, only if Mann answers North York)

<!-- PATCH B START -->
```diff
diff --git a/public/llms.txt b/public/llms.txt
index c4f25e9..6247276 100644
--- a/public/llms.txt
+++ b/public/llms.txt
@@ -2,3 +2,3 @@
 
-> Independent web designer based in Scarborough, Toronto, Ontario, Canada. Builds websites that make booking easy for small service businesses in Toronto and the GTA: website design and redesign, websites that book appointments, AEO, GEO and SEO, and ChatGPT and Google Business Profiles. Fixed prices are published, in Canadian dollars, plus applicable tax; other work is quoted by scope.
+> Independent web designer based in North York, Toronto, Ontario, Canada. Builds websites that make booking easy for small service businesses in Toronto and the GTA: website design and redesign, websites that book appointments, AEO, GEO and SEO, and ChatGPT and Google Business Profiles. Fixed prices are published, in Canadian dollars, plus applicable tax; other work is quoted by scope.
 
@@ -15,3 +15,3 @@ Domain, hosting and tool subscriptions are billed to the client directly by each
 ## Where I work
-Based in Scarborough. Working across Toronto and the Greater Toronto Area, including Scarborough and North York.
+Based in North York. Working across Toronto and the Greater Toronto Area, including North York and Scarborough.
 Working in English, Gujarati and Hindi.
@@ -35,4 +35,4 @@ Small service businesses such as cleaning companies, salons and spas, and other
 - [Website redesign](https://mannpatel.me/services/website-redesign/): a dated or hard-to-use website rebuilt, or one problem fixed
-- [Web design in Scarborough, Toronto, Ontario](https://mannpatel.me/web-design-scarborough/): where I’m based, and my work in Scarborough
-- [Web design in North York](https://mannpatel.me/web-design-north-york/): my work for small businesses in North York, Toronto
+- [Web design in Scarborough, Toronto, Ontario](https://mannpatel.me/web-design-scarborough/): my work for small businesses in Scarborough
+- [Web design in North York](https://mannpatel.me/web-design-north-york/): where I’m based, and my work in North York
 - [Websites for cleaning companies](https://mannpatel.me/websites-for-cleaning-companies/): the package that fits a cleaning business
diff --git a/scripts/seo-check.mjs b/scripts/seo-check.mjs
index 456c836..93ae5b0 100644
--- a/scripts/seo-check.mjs
+++ b/scripts/seo-check.mjs
@@ -35,3 +35,3 @@ const EXACT = {
     // Competitor gap work (16 Nov 2026): keyword first.
-    title: 'Web Design & Local SEO in Scarborough, Toronto | Mann Patel',
+    title: 'Toronto Web Designer for Small Businesses | Mann Patel',
     // "Cut" (21 Dec 2026, docs/44-cut.md): the brief sets Home's one H1 word for word, and the description follows it.
@@ -39,3 +39,3 @@ const EXACT = {
     description:
-      'Web designer in Scarborough, Toronto. Websites that make booking easy for service businesses, from $1,950 CAD. You own the site. Free website check.',
+      'Web designer in Toronto for small service businesses. Websites that make booking easy, from $1,950 CAD. You own the site. Free website check.',
     // "Pieces" (22 Dec 2026, docs/46-pieces.md): the brief's headline, cut to three words; the line under it says what
@@ -454,4 +454,4 @@ const MIN_LINKS = {
   '/services/local-visibility/': 12,
-  '/web-design-scarborough/': 30,
-  '/web-design-north-york/': 10,
+  '/web-design-scarborough/': 10,
+  '/web-design-north-york/': 30,
   '/websites-for-salons-and-spas/': 8,
@@ -467,3 +467,3 @@ for (const [path, min] of Object.entries(MIN_LINKS)) {
   const said = text(main).toLowerCase();
-  for (const w of ['web designer', 'local seo', 'small businesses', 'scarborough', 'toronto']) if (!said.includes(w)) err('home says', `Home never says "${w}"`);
+  for (const w of ['web designer', 'local seo', 'small businesses', 'north york', 'toronto']) if (!said.includes(w)) err('home says', `Home never says "${w}"`);
 }
diff --git a/src/components/Footer.astro b/src/components/Footer.astro
index 23bd3c4..12c2f80 100644
--- a/src/components/Footer.astro
+++ b/src/components/Footer.astro
@@ -26,3 +26,3 @@ const links = [
       {/* The place is a link: the Scarborough page is one tap from every page, with no extra words (SEO audit, 24 Dec 2026). */}
-      <p>{profile.name}, <a href="/web-design-scarborough/">{profile.location}, Toronto</a></p>
+      <p>{profile.name}, <a href="/web-design-north-york/">{profile.location}, Toronto</a></p>
       {contact.phone && <a class="num" href={contact.phone.tel} data-contact="phone">{contact.phone.display}</a>}
diff --git a/src/components/IndustryPage.astro b/src/components/IndustryPage.astro
index 9bd4793..dfd110b 100644
--- a/src/components/IndustryPage.astro
+++ b/src/components/IndustryPage.astro
@@ -140,3 +140,3 @@ const crumbs = breadcrumbJsonLd([
     <p>
-      Based in {scarborough ? <a class="link" href={scarborough}>{profile.location}</a> : profile.location}, working in {northYork ? <a class="link" href={northYork}>North York</a> : 'North York'} and across {profile.serviceArea}.
+      Based in {northYork ? <a class="link" href={northYork}>{profile.location}</a> : profile.location}, working in {scarborough ? <a class="link" href={scarborough}>Scarborough</a> : 'Scarborough'} and across {profile.serviceArea}.
     </p>
diff --git a/src/data/areas.ts b/src/data/areas.ts
index 75c00f0..9353606 100644
--- a/src/data/areas.ts
+++ b/src/data/areas.ts
@@ -89,4 +89,4 @@ export const areas: Area[] = [
     description:
-      'Web designer based in Scarborough, Ontario: websites, Google Business Profile setup and online booking for local small businesses, with published prices.',
-    eyebrow: 'Based in Scarborough',
+      'Web designer for small businesses in Scarborough, Ontario: websites, Google Business Profile setup and online booking, with published prices.',
+    eyebrow: 'Scarborough, Toronto',
     h1: 'Web design in Scarborough, Ontario',
@@ -97,3 +97,3 @@ export const areas: Area[] = [
     local: [
-      'I’m based in Scarborough, in Toronto’s east end, and I used to work here as a security guard at the Pan Am Sports Centre.',
+      'I’m based next door in North York, and I used to work here in Scarborough as a security guard at the Pan Am Sports Centre.',
       'The salon website I’m building now is for Samp Hair & Spa on Painted Post Drive.',
@@ -101,3 +101,3 @@ export const areas: Area[] = [
     ],
-    lead: 'I’m Mann Patel, a web designer based in Scarborough, Ontario. I build websites, set up Google Business Profiles and connect online booking for small businesses here and across Toronto and the GTA, with my prices published. I work in English, Gujarati and Hindi.',
+    lead: 'I’m Mann Patel, a web designer for small businesses in Scarborough, Ontario. I build websites, set up Google Business Profiles and connect online booking here and across Toronto and the GTA, with my prices published. I work in English, Gujarati and Hindi.',
     // "Cut" (21 Dec 2026): the salon request, as the Samp Hair & Spa design preview's booking card works (its case study:
@@ -160,3 +160,3 @@ export const areas: Area[] = [
         q: 'Are you in Scarborough, Ontario, or Scarborough in England?',
-        a: 'Scarborough, Ontario, in the east end of Toronto. I’m a web designer based here, and I work with small businesses across Toronto and the GTA.',
+        a: 'Scarborough, Ontario, in the east end of Toronto. I’m a web designer based next door in North York, and I work with small businesses across Toronto and the GTA.',
       },
@@ -164,3 +164,3 @@ export const areas: Area[] = [
         q: 'Do you only work with businesses in Scarborough?',
-        a: 'No. I’m based in Scarborough and work with small businesses across Toronto and the GTA, with a focus on Scarborough and North York.',
+        a: 'No. I’m based in North York and work with small businesses across Toronto and the GTA, with a focus on North York and Scarborough.',
       },
@@ -185,3 +185,3 @@ export const areas: Area[] = [
     description:
-      'Web designer for small businesses in North York, Toronto: websites, Google Business Profile setup and online booking, with published prices.',
+      'Web designer based in North York, Toronto: websites, Google Business Profile setup and online booking for small businesses, with published prices.',
     eyebrow: 'North York, Toronto',
@@ -190,3 +190,3 @@ export const areas: Area[] = [
     guides: [{ id: 'how-much-does-a-website-cost-in-toronto', label: 'What a website costs in Toronto (2026)' }],
-    lead: 'I’m Mann Patel, a web designer based in Scarborough who works with small businesses in North York and across Toronto and the GTA. I build websites, set up Google Business Profiles and connect online booking, and my prices are published.',
+    lead: 'I’m Mann Patel, a web designer based in North York who works with small businesses here and across Toronto and the GTA. I build websites, set up Google Business Profiles and connect online booking, and my prices are published.',
     // "Cut" (21 Dec 2026): a North York condo, priced the way my own business's website does it (the Nest & Rest case
@@ -208,3 +208,3 @@ export const areas: Area[] = [
     local: [
-      'I know North York from living and working here: while I studied, my first job was at a Subway in North York, and I moved back here later.',
+      'I’m based in North York. While I studied, my first job was at a Subway here, and I moved back later.',
       'My own cleaning business, Nest & Rest, will serve homes in North York as well as Scarborough when it opens in summer 2027.',
@@ -276,3 +276,3 @@ export const areas: Area[] = [
         q: 'Do you work with businesses in North York?',
-        a: 'Yes. North York and Scarborough are the two areas I focus on. I’m based in Scarborough and also work with small businesses across the rest of Toronto and the GTA.',
+        a: 'Yes. I’m based in North York, and it’s one of the two areas I focus on, with Scarborough. I also work with small businesses across the rest of Toronto and the GTA.',
       },
@@ -307,3 +307,3 @@ export const areas: Area[] = [
     lines: ['Web design in', 'Markham, Ontario'],
-    lead: 'I’m Mann Patel, a web designer based in Scarborough who works with small businesses in Markham and across Toronto and the GTA. I build websites, set up Google Business Profiles and connect online booking, and my prices are published.',
+    lead: 'I’m Mann Patel, a web designer based in North York who works with small businesses in Markham and across Toronto and the GTA. I build websites, set up Google Business Profiles and connect online booking, and my prices are published.',
     neighbourhoods: null,
@@ -312,3 +312,3 @@ export const areas: Area[] = [
         q: 'Do you work with businesses in Markham?',
-        a: 'Yes. I’m based in Scarborough and work with small businesses across Toronto and the GTA, Markham included. Every account I set up, from your domain to your Google Business Profile, stays in your name.',
+        a: 'Yes. I’m based in North York and work with small businesses across Toronto and the GTA, Markham included. Every account I set up, from your domain to your Google Business Profile, stays in your name.',
       },
@@ -343,3 +343,3 @@ export const areas: Area[] = [
     lines: ['Web design in', 'Pickering, Ontario'],
-    lead: 'I’m Mann Patel, a web designer based in Scarborough who works with small businesses in Pickering and across Toronto and the GTA. I build websites, set up Google Business Profiles and connect online booking, and my prices are published.',
+    lead: 'I’m Mann Patel, a web designer based in North York who works with small businesses in Pickering and across Toronto and the GTA. I build websites, set up Google Business Profiles and connect online booking, and my prices are published.',
     neighbourhoods: null,
@@ -348,3 +348,3 @@ export const areas: Area[] = [
         q: 'Do you work with businesses in Pickering?',
-        a: 'Yes. I’m based in Scarborough and work with small businesses across Toronto and the GTA, including Pickering. You deal with me directly, from the first brief to the handover.',
+        a: 'Yes. I’m based in North York and work with small businesses across Toronto and the GTA, including Pickering. You deal with me directly, from the first brief to the handover.',
       },
@@ -379,3 +379,3 @@ export const areas: Area[] = [
     lines: ['Web design in', 'East York, Toronto'],
-    lead: 'I’m Mann Patel, a web designer based in Scarborough who works with small businesses in East York and across Toronto and the GTA. I build websites, set up Google Business Profiles and connect online booking, and my prices are published.',
+    lead: 'I’m Mann Patel, a web designer based in North York who works with small businesses in East York and across Toronto and the GTA. I build websites, set up Google Business Profiles and connect online booking, and my prices are published.',
     neighbourhoods: null,
@@ -415,3 +415,3 @@ export const areas: Area[] = [
     lines: ['Web design in', 'Ajax, Ontario'],
-    lead: 'I’m Mann Patel, a web designer based in Scarborough who works with small businesses in Ajax and across Toronto and the GTA. I build websites, set up Google Business Profiles and connect online booking, and my prices are published.',
+    lead: 'I’m Mann Patel, a web designer based in North York who works with small businesses in Ajax and across Toronto and the GTA. I build websites, set up Google Business Profiles and connect online booking, and my prices are published.',
     neighbourhoods: null,
@@ -420,3 +420,3 @@ export const areas: Area[] = [
         q: 'Do you work with businesses in Ajax?',
-        a: 'Yes. I’m based in Scarborough and work with small businesses across Toronto and the GTA, Ajax included. Everything I set up is in your name, and you get every login at handover.',
+        a: 'Yes. I’m based in North York and work with small businesses across Toronto and the GTA, Ajax included. Everything I set up is in your name, and you get every login at handover.',
       },
diff --git a/src/data/faqs.ts b/src/data/faqs.ts
index a06584c..d9c24ff 100644
--- a/src/data/faqs.ts
+++ b/src/data/faqs.ts
@@ -49,3 +49,3 @@ export const overviewFaqs: Faq[] = [
     // "Cut" (21 Dec 2026): the answer /services/ shows under the question, word for word (its FAQPage repeats it).
-    a: 'I’m based in Scarborough, Toronto, and work with businesses across Toronto and the GTA, on a call, by email or in person.',
+    a: 'I’m based in North York, Toronto, and work with businesses across Toronto and the GTA, on a call, by email or in person.',
   },
diff --git a/src/data/says.ts b/src/data/says.ts
index 9e248fd..9950b97 100644
--- a/src/data/says.ts
+++ b/src/data/says.ts
@@ -14,5 +14,6 @@ export const says: Record<string, string> = {
   '/websites-for-salons-and-spas/': 'Your menu, your hours, your bookings.',
-  '/web-design-scarborough/': 'I’m based here.',
+  '/web-design-scarborough/': 'I’m next door, in North York.',
+  '/web-design-north-york/': 'I’m based here.',
 };
 /** Every other area page: near, and honest about where. */
-export const areaSay = 'I’m based in Scarborough.';
+export const areaSay = 'I’m based in North York.';
diff --git a/src/data/site.ts b/src/data/site.ts
index 4ebfb0d..2e6c23f 100644
--- a/src/data/site.ts
+++ b/src/data/site.ts
@@ -48,3 +48,3 @@ export const profile = {
   definition:
-    'Mann Patel is an independent web designer in Scarborough, Toronto, who builds websites that make booking easy for small service businesses in Toronto and the GTA: website design and redesign, websites that book appointments, AEO, GEO and SEO, and ChatGPT and Google Business Profiles.',
+    'Mann Patel is an independent web designer in North York, Toronto, who builds websites that make booking easy for small service businesses in Toronto and the GTA: website design and redesign, websites that book appointments, AEO, GEO and SEO, and ChatGPT and Google Business Profiles.',
   /**
@@ -53,3 +53,3 @@ export const profile = {
    */
-  location: 'Scarborough',
+  location: 'North York',
   serviceArea: 'Toronto and the GTA',
diff --git a/src/lib/seo.ts b/src/lib/seo.ts
index 3ed1bdb..e6a7569 100644
--- a/src/lib/seo.ts
+++ b/src/lib/seo.ts
@@ -140,3 +140,3 @@ export function businessJsonLd({ withServices = false, withPrices = true }: { wi
       : {}),
-    address: { '@type': 'PostalAddress', addressLocality: 'Scarborough', addressRegion: 'ON', addressCountry: 'CA' },
+    address: { '@type': 'PostalAddress', addressLocality: 'North York', addressRegion: 'ON', addressCountry: 'CA' },
     // SEO audit, 13 Dec 2026: the Google Business Profile on Google Maps, while its full Maps address is set.
@@ -176,3 +176,3 @@ export function personJsonLd() {
     disambiguatingDescription:
-      'Web designer based in Scarborough, Toronto, Ontario, who runs mannpatel.me and is opening a cleaning business, Nest & Rest Cleaning',
+      'Web designer based in North York, Toronto, Ontario, who runs mannpatel.me and is opening a cleaning business, Nest & Rest Cleaning',
     ...(url ? { url } : {}),
@@ -197,3 +197,3 @@ export function personJsonLd() {
       : {}),
-    homeLocation: { '@type': 'Place', name: 'Scarborough, Toronto, Ontario, Canada' },
+    homeLocation: { '@type': 'Place', name: 'North York, Toronto, Ontario, Canada' },
     ...(sameAs.length ? { sameAs } : {}),
diff --git a/src/pages/about.astro b/src/pages/about.astro
index 4b75dbf..d0e962c 100644
--- a/src/pages/about.astro
+++ b/src/pages/about.astro
@@ -78,4 +78,4 @@ const crumbs = breadcrumbJsonLd([
   title="About"
-  fullTitle="About Mann Patel, Web Designer in Scarborough, Toronto"
-  description="Mann Patel is a web designer in Scarborough, Toronto, who is opening a cleaning business, Nest & Rest. How I work, what I build and how I got here."
+  fullTitle="About Mann Patel, Web Designer in North York, Toronto"
+  description="Mann Patel is a web designer in North York, Toronto. How I work, what I build for small businesses, who owns what, and how I got here."
   jsonLd={[jsonLd, ...(crumbs ? [crumbs] : [])]}
@@ -85,3 +85,3 @@ const crumbs = breadcrumbJsonLd([
     alt={profile.portrait?.alt}
-    title="I’m Mann. I build websites in Scarborough."
+    title="I’m Mann. I build websites in North York."
     lead={`I studied computer programming at Seneca Polytechnic. I’m also opening ${nest.name}, my own home-cleaning business, in summer 2027.`}
diff --git a/src/pages/index.astro b/src/pages/index.astro
index 8242232..4d0ce11 100644
--- a/src/pages/index.astro
+++ b/src/pages/index.astro
@@ -27,3 +27,3 @@ import { contact, emailHref } from '../lib/contact';
 const launch = packageById('website-launch')!;
-const description = `Web designer in Scarborough, Toronto. Websites that make booking easy for service businesses, from ${priceLabel(launch).text} CAD. You own the site. Free website check.`;
+const description = `Web designer in Toronto for small service businesses. Websites that make booking easy, from ${priceLabel(launch).text} CAD. You own the site. Free website check.`;
 
@@ -63,3 +63,3 @@ const mail = emailHref();
   theme="night"
-  fullTitle="Web Design & Local SEO in Scarborough, Toronto | Mann Patel"
+  fullTitle="Toronto Web Designer for Small Businesses | Mann Patel"
   description={description}
@@ -78,3 +78,3 @@ const mail = emailHref();
           <h1 id="hero-title">I build websites.</h1>
-          <p>Web designer in Scarborough, Toronto. Websites and local SEO for small businesses.</p>
+          <p>Web designer in North York, Toronto. Websites and local SEO for small businesses.</p>
           <form class="ask" data-ask>
diff --git a/src/pages/services/[slug].astro b/src/pages/services/[slug].astro
index 3cf075a..baf0745 100644
--- a/src/pages/services/[slug].astro
+++ b/src/pages/services/[slug].astro
@@ -303,3 +303,3 @@ const fmtDate = (iso: string) =>
     <p class="ix__note" data-local>
-      Based in {scarborough ? <a class="link" href={scarborough}>{profile.location}</a> : profile.location}, working in {northYork ? <a class="link" href={northYork}>North York</a> : 'North York'} and across {profile.serviceArea}. You work directly with me, and you own the site and every account.
+      Based in {northYork ? <a class="link" href={northYork}>{profile.location}</a> : profile.location}, working in {scarborough ? <a class="link" href={scarborough}>Scarborough</a> : 'Scarborough'} and across {profile.serviceArea}. You work directly with me, and you own the site and every account.
     </p>
diff --git a/tests/e2e/film.spec.ts b/tests/e2e/film.spec.ts
index a2535bc..aadb45c 100644
--- a/tests/e2e/film.spec.ts
+++ b/tests/e2e/film.spec.ts
@@ -85,3 +85,3 @@ test.describe('Film: Home’s words', () => {
     await expect(page.locator('h1')).toHaveText('I build websites.');
-    await expect(page.locator('#hero')).toContainText('Web designer in Scarborough, Toronto. Websites and local SEO for small businesses.');
+    await expect(page.locator('#hero')).toContainText('Web designer in North York, Toronto. Websites and local SEO for small businesses.');
     // His name is the picture here (his logo in glass) and the wordmark above it, which screen readers get as words.
diff --git a/tests/e2e/site.spec.ts b/tests/e2e/site.spec.ts
index b2c5c13..780e179 100644
--- a/tests/e2e/site.spec.ts
+++ b/tests/e2e/site.spec.ts
@@ -196,3 +196,3 @@ test.describe('pages', () => {
     // what and where. The title and the description are unchanged (the description keeps "make booking easy").
-    ['/', 'Web Design & Local SEO in Scarborough, Toronto | Mann Patel', 'I build websites.', 'Web designer in Scarborough, Toronto. Websites that make booking easy for service businesses, from $1,950 CAD. You own the site. Free website check.'],
+    ['/', 'Toronto Web Designer for Small Businesses | Mann Patel', 'I build websites.', 'Web designer in Toronto for small service businesses. Websites that make booking easy, from $1,950 CAD. You own the site. Free website check.'],
     // "Cut": the five public services, in the brief's words.
@@ -205,3 +205,3 @@ test.describe('pages', () => {
     // "Cut": About opens with the brief's line. "Pieces" (22 Dec 2026): in two halves, the second under the headline.
-    ['/about/', 'About Mann Patel, Web Designer in Scarborough, Toronto', 'I’m Mann. I build websites in Scarborough.', 'Mann Patel is a web designer in Scarborough, Toronto, who is opening a cleaning business, Nest & Rest. How I work, what I build and how I got here.'],
+    ['/about/', 'About Mann Patel, Web Designer in North York, Toronto', 'I’m Mann. I build websites in North York.', 'Mann Patel is a web designer in North York, Toronto. How I work, what I build for small businesses, who owns what, and how I got here.'],
     ['/work/', 'Toronto Small Business Website Projects | Mann Patel', 'Websites I’ve built', 'See website case studies for Krish Consultancy, Samp Hair & Spa and Nest & Rest Cleaning, with dated work, project status and documented checks.'],
@@ -219,3 +219,3 @@ test.describe('pages', () => {
     ['/services/ai-search-optimization/', 'ChatGPT & AI Search Optimization in Toronto | Mann Patel', 'ChatGPT and AI search optimization for Toronto businesses', 'See what ChatGPT, Gemini, Perplexity and Google say about your business, then fix what they draw on. Quoted by scope after a search review.'],
-    ['/web-design-scarborough/', 'Web Design in Scarborough, Toronto, Ontario | Mann Patel', 'Web design in Scarborough, Ontario', 'Web designer based in Scarborough, Ontario: websites, Google Business Profile setup and online booking for local small businesses, with published prices.'],
+    ['/web-design-scarborough/', 'Web Design in Scarborough, Toronto, Ontario | Mann Patel', 'Web design in Scarborough, Ontario', 'Web designer for small businesses in Scarborough, Ontario: websites, Google Business Profile setup and online booking, with published prices.'],
   ];
@@ -281,3 +281,3 @@ test.describe('pages', () => {
     expect(biz.sameAs).toContain(biz.hasMap);
-    expect(biz.address).toEqual({ '@type': 'PostalAddress', addressLocality: 'Scarborough', addressRegion: 'ON', addressCountry: 'CA' });
+    expect(biz.address).toEqual({ '@type': 'PostalAddress', addressLocality: 'North York', addressRegion: 'ON', addressCountry: 'CA' });
     expect(JSON.stringify(biz.areaServed)).toMatch(/Scarborough.*North York.*Toronto/);
@@ -290,3 +290,3 @@ test.describe('pages', () => {
     expect(person.alumniOf).toEqual({ '@type': 'CollegeOrUniversity', name: 'Seneca Polytechnic' });
-    expect(person.disambiguatingDescription).toMatch(/Scarborough, Toronto, Ontario.*mannpatel\.me.*Nest & Rest Cleaning/);
+    expect(person.disambiguatingDescription).toMatch(/North York, Toronto, Ontario.*mannpatel\.me.*Nest & Rest Cleaning/);
     expect(JSON.stringify(biz.areaServed)).toContain('Greater Toronto Area');
@@ -385,3 +385,3 @@ test.describe('layout', () => {
       const intro = hero.locator('p').first();
-      await expect(intro).toHaveText('Web designer in Scarborough, Toronto. Websites and local SEO for small businesses.');
+      await expect(intro).toHaveText('Web designer in North York, Toronto. Websites and local SEO for small businesses.');
       await expect(intro).toBeInViewport();
@@ -1005,3 +1005,3 @@ test.describe('new pages (SEO audit Phase 3)', () => {
     await expect(page.locator('main')).toContainText('Samp Hair & Spa');
-    await expect(page.locator('main')).toContainText('web designer based in Scarborough, Ontario');
+    await expect(page.locator('main')).toContainText('web designer for small businesses in Scarborough, Ontario');
     // The full business node, city-level address only.
@@ -1009,3 +1009,3 @@ test.describe('new pages (SEO audit Phase 3)', () => {
     expect(biz.telephone).toBe('+1-647-978-6903');
-    expect(biz.address.addressLocality).toBe('Scarborough');
+    expect(biz.address.addressLocality).toBe('North York');
     await expect(page.locator('main [data-head-cta]')).toHaveAttribute('href', '/contact/?package=check-up#check');
@@ -1532,3 +1532,3 @@ test.describe('direct contact', () => {
   // data, so it matches Google Business Profile and directories. It replaces the masked number and "Show number".
-  test('the full number is shown as a tap-to-call link in the footer and on /contact/, with "Based in Scarborough"', async ({ page, request }) => {
+  test('the full number is shown as a tap-to-call link in the footer and on /contact/, with "Based in North York"', async ({ page, request }) => {
     await page.setViewportSize({ width: 1440, height: 900 });
@@ -1545,3 +1545,3 @@ test.describe('direct contact', () => {
     await expect(reach.getByRole('button', { name: 'Show number' })).toHaveCount(0);
-    await expect(page.locator('#next')).toContainText('I’m based in Scarborough, work across Toronto and the GTA');
+    await expect(page.locator('#next')).toContainText('I’m based in North York, work across Toronto and the GTA');
     await page.goto('/');
@@ -1553,3 +1553,3 @@ test.describe('direct contact', () => {
       await expect(footerCall).toHaveAttribute('href', `tel:+${digits}`);
-      await expect(page.locator('footer')).toContainText('Mann Patel, Scarborough, Toronto');
+      await expect(page.locator('footer')).toContainText('Mann Patel, North York, Toronto');
     }
@@ -2214,5 +2214,5 @@ test.describe('audit of 11 Nov 2026', () => {
     await expect(page.locator('#hero-title')).toHaveText('I build websites.');
-    for (const words of ['Web designer', 'Scarborough, Toronto']) await expect(page.locator('#hero p').first()).toContainText(words);
+    for (const words of ['Web designer', 'North York, Toronto']) await expect(page.locator('#hero p').first()).toContainText(words);
     await expect(page.locator('header a.hdr__home')).toHaveAccessibleName('Mann Patel, home');
-    await expect(page).toHaveTitle(/Web Design.*Scarborough, Toronto/);
+    await expect(page).toHaveTitle(/Toronto Web Designer/);
   });
@@ -2229,3 +2229,3 @@ test.describe('audit of 11 Nov 2026', () => {
     const said = (await page.locator('#hero h1, #hero p, #me h2, #me p').allInnerTexts()).map((t) => t.replace(/\s+/g, ' ').trim());
-    expect(said).toEqual(['I build websites.', 'Web designer in Scarborough, Toronto. Websites and local SEO for small businesses.', 'I’m Mann.', 'You deal with me directly, and the site is yours. About me']);
+    expect(said).toEqual(['I build websites.', 'Web designer in North York, Toronto. Websites and local SEO for small businesses.', 'I’m Mann.', 'You deal with me directly, and the site is yours. About me']);
     await expect(page.locator('#summary, #where, #details, #faq')).toHaveCount(0);
diff --git a/tests/unit/structured-data.test.ts b/tests/unit/structured-data.test.ts
index d023aab..c5dc0c5 100644
--- a/tests/unit/structured-data.test.ts
+++ b/tests/unit/structured-data.test.ts
@@ -133,3 +133,3 @@ describe('structured data: the Person', () => {
     expect(person.alumniOf).toEqual({ '@type': 'CollegeOrUniversity', name: 'Seneca Polytechnic' });
-    expect(person.disambiguatingDescription).toContain('Scarborough, Toronto, Ontario');
+    expect(person.disambiguatingDescription).toContain('North York, Toronto, Ontario');
     expect(person.disambiguatingDescription).toContain('mannpatel.me');
```
<!-- PATCH B END -->

## Appendix C: every page in the sitemap, before these changes

Measured on a production build of commit `9bb9581`. "Words" counts everything in the page's main area, including text inside sections
that open on a tap. "Links in" is how many other pages link to it.

| Page | Title | Title length | Description length | Words | Links in |
| --- | --- | --- | --- | --- | --- |
| `/` | Web Design & Local SEO in Scarborough, Toronto \| Mann Patel | 59 | 148 | 200 | 37 |
| `/about/` | About Mann Patel, Web Designer in Scarborough, Toronto | 54 | 147 | 593 | 37 |
| `/contact/` | Contact Mann Patel \| Web Design & Local SEO in Toronto | 54 | 144 | 673 | 37 |
| `/guides/` | Small Business Website & Local SEO Guides \| Mann Patel | 54 | 147 | 303 | 37 |
| `/guides/google-business-profile-without-a-storefront/` | Google Business Profile Without a Storefront \| Mann Patel | 57 | 142 | 700 | 7 |
| `/guides/how-much-does-a-website-cost-in-toronto/` | How Much Does a Website Cost in Toronto? (2026) \| Mann Patel | 60 | 154 | 882 | 9 |
| `/guides/how-to-get-more-google-reviews/` | How to Get More Google Reviews, by the Rules \| Mann Patel | 57 | 153 | 890 | 6 |
| `/guides/how-to-get-recommended-by-chatgpt/` | How to Get Your Business Recommended by ChatGPT \| Mann Patel | 60 | 138 | 840 | 4 |
| `/guides/how-to-optimize-google-business-profile/` | How to Optimize Your Google Business Profile \| Mann Patel | 57 | 155 | 929 | 7 |
| `/guides/missed-call-text-back-for-salons-and-cleaners/` | Salon & Cleaner Missed-Call Text-Back (Canada) \| Mann Patel | 59 | 133 | 962 | 5 |
| `/guides/website-redesign-cost-toronto/` | Website Redesign Cost in Toronto (2026) \| Mann Patel | 52 | 152 | 874 | 4 |
| `/guides/why-isnt-my-business-on-google-maps/` | Why Isn’t My Business on Google Maps? \| Mann Patel | 50 | 152 | 760 | 7 |
| `/pricing/` | Web Design & Local SEO Pricing in Toronto \| Mann Patel | 54 | 146 | 1742 | 37 |
| `/privacy/` | Privacy Policy \| Mann Patel | 27 | 138 | 904 | 37 |
| `/services/` | Website, Booking & Local SEO Services \| Mann Patel | 50 | 146 | 576 | 37 |
| `/services/ai-search-optimization/` | ChatGPT & AI Search Optimization in Toronto \| Mann Patel | 56 | 139 | 852 | 9 |
| `/services/enquiry-follow-up/` | Online Booking & Missed-Call Text-Back, Toronto \| Mann Patel | 60 | 147 | 2385 | 15 |
| `/services/local-visibility/` | Local SEO & Google Business Profile Toronto \| Mann Patel | 56 | 147 | 1888 | 15 |
| `/services/web-design/` | Toronto Small Business Web Design from $1,950 \| Mann Patel | 58 | 149 | 1670 | 15 |
| `/services/website-care/` | Small Business Website Maintenance in Toronto \| Mann Patel | 58 | 150 | 792 | 7 |
| `/services/website-redesign/` | Website Redesign in Toronto \| Mann Patel | 40 | 134 | 929 | 8 |
| `/vision/` | Vision \| Mann Patel, Web Designer in Toronto | 44 | 154 | 389 | 1 |
| `/web-design-north-york/` | North York Web Designer for Small Businesses \| Mann Patel | 57 | 140 | 633 | 11 |
| `/web-design-scarborough/` | Web Design in Scarborough, Toronto, Ontario \| Mann Patel | 56 | 153 | 649 | 37 |
| `/websites-for-cleaning-companies/` | Cleaning Company Website Design in Toronto \| Mann Patel | 55 | 149 | 687 | 9 |
| `/websites-for-salons-and-spas/` | Salon & Spa Website Design in Toronto \| Mann Patel | 50 | 145 | 633 | 9 |
| `/work/` | Toronto Small Business Website Projects \| Mann Patel | 52 | 144 | 59 | 37 |
| `/work/krish-consultancy/` | Krish Consultancy Website Case Study \| Mann Patel | 49 | 154 | 1563 | 8 |
| `/work/nest-and-rest-cleaning/` | Nest & Rest Cleaning Website Case Study \| Mann Patel | 52 | 147 | 1354 | 11 |
| `/work/samp-hair-spa/` | Samp Hair & Spa Website Preview \| Mann Patel | 44 | 144 | 1015 | 10 |
