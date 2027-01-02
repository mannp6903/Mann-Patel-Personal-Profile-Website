# 51 · Full SEO audit (1 January 2027)

Audited: https://mannpatel.me, live, at commit `eb1c517`. Report only: nothing on the site was changed.

Evidence labels: **measured** (I ran it), **tool estimate** (another company's number), **judgement** (my opinion).

## 1. The answer

**The website is in very good shape. What is missing is outside the website.**

All 30 pages load, can be indexed, and pass the speed, accessibility and structured data checks. Nearly nothing is left to fix in the
code. But in 24 customer-style searches without Mann's name, the site did not appear once. Directories and older agencies did. (The
search tool is not Google and is not based in Toronto, so this is a warning sign and not a ranking.)

The three things that matter most:

1. **Real Google reviews.** The site shows none, and the last recorded count on the profile was 0.
2. **Being in the directories that already win these searches.**
3. **What people see when they look up Mann by name.** Three of four name searches returned this public GitHub
   repository. None returned the website (I had filtered it out of one).

**This week:** send the review request in section 6 to the one outside client whose site is live, Krish Consultancy.

## 2. Scorecard

| Area | Result | Strongest evidence |
| --- | --- | --- |
| 0 Baseline | Good | Production build complete, 222 of 222 unit tests, site check 0 errors, 38 built pages with 0 HTML errors |
| 1 Crawling and indexing | Good | 30 of 30 pages: status 200, correct canonical, indexable. 875 internal links, 0 broken. No orphans, at most 2 clicks deep |
| 2 Speed and mobile | Good in lab tests | Main content shows in 1.0 to 1.3 s (limit 2.5 s). No layout movement. On Home, the main button shows without scrolling on a phone and a laptop. Real-visitor speed: **Not checked** |
| 3 Pages and content | Good, with small gaps | Every title, description and main heading is present, and no title or description repeats. Two guides still say 2026 |
| 4 Structured data | Good | Every block parses, and every FAQ answer, headline and breadcrumb matches its page |
| 5 Searches and competitors | **Problem** | 0 appearances in 24 searches |
| 6 Local search | Needs work | Name, phone, hours and North York agree across the site. No reviews shown. Business Profile: **Not checked** |
| 7 AI search | Needs work | All ten crawler names I tried get the full page. One AI search summary was unsure whether Mann is in Scarborough or North York |
| 8 Links from other sites | Needs work | Domain Rating 7, against 26 to 74 for four of the five competitors |
| 9 Accessibility and safety | Good | 36 pages scanned, 0 violations found, no insecure files, strong security headers |

## 3. Findings, most valuable first

| ID | Page | What is wrong | Evidence | Why it matters | Fix | Impact | Effort | Who | When |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| A-01 | Business Profile, whole site | No customer reviews. *Still open from SEO-05 and SEO-06* | Measured: `src/data/reviews.ts` is empty, `reviewUrl` is not set, no review on any page. Recorded on 16 Nov: 0 reviews, against 127 for one competitor | Google says the number and score of reviews count in local results, and owners compare them | Ask every real client, then publish with permission | High | Small | Mann, then Claude | Now |
| A-02 | Other sites | Mann was not found in the directories that win these searches. *Still open from SEO-05* | Measured: a directory was in the first three results for 10 of 17 "hire someone" searches. None of the 24 searches showed Mann | Customers meet the directory before any designer | Three profiles first, in the order in section 6 | Medium | Medium | Mann | Now |
| A-03 | GitHub | The public repository shows up for Mann's name | Measured: 3 of 4 name searches returned the repository or its pull requests, such as "SEO audit fixes (20 Dec 2026): which Mann Patel…". None returned the website, though one search had it filtered out. **Not confirmed in Google** | Most recorded clicks come from name searches. A customer may read internal notes, and older ones say Scarborough | Make the repository private, or tidy what shows | Medium (High if Google shows it too) | Small | Mann decides | Needs input |
| A-04 | `/guides/how-much-does-a-website-cost-in-toronto/` | It gives only Mann's own prices | Measured: no Toronto price range on the page. The pages that came up give one, such as $3,000 to $7,500 for one to five pages | The searcher wants the going rate. Mann's $1,950 also looks better beside it | Add one short, sourced comparison | Medium | Small | Claude | After 24 Jan |
| A-05 | Both cost guides, both area pages | They say 2026 | Measured: 2 titles, 2 main headings, 2 link labels | Out of date from today. Google says its January update also looks at freshness | Take the year out of headings. Put 2027 in the title only once the prices are reviewed | Medium | Small | Claude | After 24 Jan |
| A-06 | `/contact/`, also `/free-check/` and `/start/` | The page source says "This form can't send to my inbox directly yet" | Measured: the text is in the HTML. It is hidden from visitors, and the live form reports it is connected. My own page reader picked it up as normal text. `src/components/ContactForm.astro:56`, `CheckForm.astro:22`, `FitCheck.astro:46` | AI tools and simple crawlers read the source, so one could repeat that the form is broken | Move the message into a `<template>`, as the form's other messages already are | Low | Small | Claude | Now |
| A-07 | `/web-design-north-york/` | It does not say Mann speaks Gujarati and Hindi | Measured: only `/contact/` and the Scarborough page say so. One search for such a designer in Toronto found nobody who lists Gujarati | It may be a real difference for some owners. Demand is unknown | Add the Scarborough page's sentence | Low | Small | Claude | After 24 Jan |
| A-08 | `/guides/how-to-get-recommended-by-chatgpt/` | Few links lead to it | Measured: 3 pages link to it, other guides have 4 to 8 | Links help people and Google find it | Add it to "Read next" on two guides | Low | Small | Claude | After 24 Jan |
| A-09 | `docs/seo/ai-answer-log.md`, `docs/OWNER-INPUTS.md` | Two notes are out of date. The monthly AI question is only about Scarborough, with no answers logged. The other file still calls a disconnected form "the main blocker" | Measured: both files, and the live form's own status reply (connected) | The base is now North York, and old notes lead to wrong work | Use the six questions in section 6, and close the form item after Mann's test | Low | Small | Claude, then Mann | Now |
| A-10 | GitHub | Two old pull requests, #62 and #83, hold outdated SEO and Home changes | Measured: both conflict with the current site | Merging one by mistake could undo newer work | Close both | Low | Small | Claude, with a yes | Needs input |

**Done on the working branch the same day (1 Jan 2027), not live until Mann says so:** A-06, and the writing half of A-09 (Mann's
test enquiry is still to do). See [`52-the-site-being-built.md`](52-the-site-being-built.md).

**Done on a pull request on 2 January 2027, live only once Mann says so (he asked for the GEO work now):** A-04 (both prices
opened and confirmed on 2 January: Shift8 Web $3,000 to $7,500 for one to five pages; Adrian Martinez $3,000 for five pages,
with copywriting and a year of hosting), A-05 (the year taken out of the titles and links; `updated` moved only on the cost
guide, which really changed), A-07 and A-08 (the ChatGPT guide added to "Read next" on the Maps and reviews guides).

**Still open from document 50, not new:** Gondola case study (SEO-07), Samp launch (SEO-08), a North York project (SEO-09), the
after-hours calls study (SEO-10) and merging the `New-site` fix (SEO-13, current state not checked).

**Looked at, no action needed**

- **FAQ markup.** Google stopped showing FAQ results on 7 May 2026. The markup does no harm. Leave it.
- **Cloudflare's bot check.** It is why Lighthouse gives 77 for "best practices" (96 without it). It adds about 0.07 s of work in the lab and does not slow the main content. The protection is worth more.
- **Four guides not updated since mid-November.** I checked three of the Google rules they quote (opening dates, local ranking, and reviews counting in it) and they still hold. Do not change the dates just to look fresh. Google advises against it.
- **A high-severity warning in `ws`.** It is in the build tools and I found no trace of it in the built site. Take the fix when Cloudflare's packages include it.
- **`/vision/`** has one page linking to it. It is not a page that needs to win searches.

## 4. How to fix each High and Medium finding

**A-01, reviews.** When Mann sends the review link, set it in `src/data/site.ts`, line 139:

- Before: `reviewUrl: null as string | null,`
- After: `reviewUrl: '<the link from Google>' as string | null,`

Each real review then goes into `reviews` in `src/data/reviews.ts` (line 38) with exact words, name, date and permission. No star markup:
Google does not show stars for a business's reviews of itself. Test: the link and the review appear in the built page, and
`npm test` passes. Undo: set it back to `null`, or remove the entry.

**A-02, directories.** No code until a profile exists. Then add its address to `businessProfiles` in `src/data/site.ts`. Test: the address
appears in the business `sameAs` and opens Mann's own profile. Undo: remove the line.

**A-03, the repository.** First search `Mann Patel web designer Toronto` in a private window on google.ca. Then choose:

- **Option 1, private (recommended).** GitHub → repository → Settings → General → Danger Zone → Change visibility. Before doing it, know that automated tests stop being unlimited. December used roughly 1,850 minutes (my estimate from 100 of 175 runs). GitHub's pages disagree on the free allowance: one says 2,000 minutes a month, another $12 of use. Branch protection may also need a paid plan. Afterwards, check that the next change still deploys.
- **Option 2, stay public but tidy.** Claude adds a description ("Website of Mann Patel, web designer in North York, Toronto"), adds the website link (both are empty today) and gives pull requests #93 and #96 neutral titles.

Test: repeat the name searches after four weeks. Undo: both options can be reversed. Making it private does not remove copies
that others already have.

**A-04, the cost guide.** In `src/content/guides/how-much-does-a-website-cost-in-toronto.md`, add this before line 27 (`## What $1,950 covers`):

```md
## What other Toronto designers publish

My price for up to five pages is $1,950. For comparison, Shift8 Web, a Toronto agency, puts a one-to-five-page site at $3,000 to $7,500 in its [2026 pricing guide](https://shift8web.ca/pricing-web-design-in-toronto-2026-guide-for-business-owners/). Adrian Martinez, also in Toronto, lists a site of up to five pages at $3,000 on a [pricing page](https://hireadrian.com/pricing/). I checked both on [date]. Packages differ, so compare what each one includes.
```

I saw these prices in search results and could not open the two pages. **Open both and confirm the numbers before publishing.** Mann can
also choose to leave the names out. Test: `npm run check:seo`, and the link check in CI. Undo: revert the commit.

**A-05, the year.** Do this together with A-04, so the guide really has changed.

| File and line | Before | After |
| --- | --- | --- |
| `how-much-does-a-website-cost-in-toronto.md`, 2 | `title: How much does a website cost in Toronto in 2026?` | `title: How much does a website cost in Toronto?` |
| same, 3 | `seoTitle: How Much Does a Website Cost in Toronto? (2026)` | `seoTitle: How Much Does a Website Cost in Toronto? (2027)` |
| `website-redesign-cost-toronto.md`, 2 | `title: How much does a website redesign cost in Toronto in 2026?` | `title: How much does a website redesign cost in Toronto?` |
| same, 3 | `seoTitle: Website Redesign Cost in Toronto (2026)` | `seoTitle: Website Redesign Cost in Toronto (2027)` |
| `src/data/areas.ts`, 95 and 191 | `What a website costs in Toronto (2026)` | `What a website costs in Toronto` |

Set `updated:` to the day the prices were really reviewed. Test, written first and failing today: no guide heading or area link contains a
year, and a year in `seoTitle` matches the year in `updated`. Undo: revert the commit.

## 5. Plan

| By | Mann | Claude, after a yes |
| --- | --- | --- |
| **31 January** | Review request to Krish. Google check for A-03. Business Profile matches North York. First directory profile. Two Search Console exports after 24 January | A-06, A-09 and A-10 now. A-04, A-05, A-07 and A-08 from 24 January |
| **2 March** | Two more directories. Ask each finished client for a review. Gondola's permission. Samp launch | Publish reviews, the Gondola page and the Samp update as the facts arrive |
| **1 April** | The 30 after-hours calls. Repeat the AI questions | Publish the calls study. Compare the numbers in section 7 |

Google has announced a core update for January 2027 and had not released it by 31 December. Expect movement, and do not react to one bad week.

## 6. Only Mann can do these

**1. Ask for the review.** Google Business Profile → Ask for reviews → copy the link. Offer nothing in return.

> Hi [name], thank you for trusting me with the Krish Consultancy website. When you have two minutes, would you leave an honest Google review about working with me? It helps other small businesses decide. Here is the link: [your review link]

A few days later, as a separate question:

> Hi [name], would you be comfortable with a small "Website by Mann Patel" link at the bottom of your site? It's completely up to you.

**2. Send Claude** the review link, and say yes or no to showing reviews on Home above the 140-word limit.

**3. Create three profiles,** with the same name, phone and website on each. The text is in `docs/seo/OFFSITE-COPY.md`.

1. **Digital Main Street** vendor directory. It serves Ontario main-street businesses, Mann's exact customers, and one Scarborough competitor is there. Its rules ask for a registered business, premises in Ontario and a professional website. That page is about seven years old, so check whether a home-based business qualifies.
2. **DesignRush.** It came up in 7 of the 24 searches.
3. **Bark.** It came first for North York and Scarborough. Check what it charges before answering any lead.

Leave **Clutch** for later. Its free profile has no website link from its directory pages, and it looks for verifiable full-time employees.

**4. Check the Business Profile:** North York, address hidden, category "Website designer", phone +1-647-978-6903, 9 AM to 11 PM every day.

**5. Export from Search Console** and send to Claude in chat (never into this repository): Performance for the last 3 months, and Indexing → Pages.

**6. Ask the six AI questions** once a month, in a fresh private chat, three times each in ChatGPT and Gemini. That makes 36 answers. Log who was named.

1. Who builds websites for small businesses in North York, Toronto?
2. I run a nail salon near Yonge and Sheppard. Who can build me a website with online booking?
3. Who is a web designer in Scarborough, Toronto with published prices?
4. I'm starting a cleaning company in Scarborough. Who can make my website and set up my Google listing, and what does it cost?
5. Who builds five-page small business websites in Toronto for a fixed price?
6. Which web designers in Toronto speak Gujarati or Hindi?

**7. Send yourself one test enquiry** from `/contact/` and check that it arrives. The form says it is connected, but I was not allowed to submit it.

**8. Open these in a browser,** because this session could not: `http://mannpatel.me/` and `http://www.mannpatel.me/about`. Both should end on
`https://mannpatel.me`.

**Honest places to ask for a link** (judgement)

| Source | Why it might say yes |
| --- | --- |
| Krish Consultancy | Mann built the site |
| Gondola Hair Design | A client, if the owner agrees in writing |
| Samp Hair & Spa | Once the site launches with the owner's approval |
| Digital Main Street | It exists to list vendors for Ontario small businesses |
| DesignRush, Bark | They list designers by city |
| Bing Places, Apple Business Connect | They list any real local business |
| A Gujarati community newspaper or directory | Its readers include owners who prefer their own language |
| A North York business association | Lists its members. Only if joining is useful anyway |
| Seneca Polytechnic alumni or entrepreneurship team | Former students starting a business can make a good story |
| Local news or a salon trade site | The after-hours calls study would be new local data |

## 7. What to measure

| What | Today | Source | Check again |
| --- | --- | --- | --- |
| Customer-style searches showing the site | 0 of 24 | Web search tool, not Google | 1 April |
| Google reviews | 0 on 16 Nov. Today: Not checked | `docs/seo/OFFSITE-CHECKLIST.md` | 31 January |
| Domain Rating | 7 (0 on 16 Nov) | Ahrefs, tool estimate | 1 April |
| "web designer north york" and "web design scarborough" in Google | 76 to 91 in November. Today: Not checked | Earlier notes from Search Console | 25 January |
| Pages in Google's index | Not checked (30 in the sitemap) | Search Console | 25 January |
| AI answers naming Mann | None logged | `docs/seo/ai-answer-log.md` | Monthly |
| Real enquiries each month | Not known | Mann's own log | Monthly. This is the number that counts |

## 8. Tools, and what was not checked

**Used:** the repository's own checks, Playwright, axe, Lighthouse 13.9.0, html-validate 11.29.0, web search, and the free Ahrefs Domain Rating. The
two added tools had no known vulnerabilities and were kept outside the repository. Skills: Semrush (technical audit, internal links, schema,
keywords, results pages, competitor gap, backlinks), site audit, web performance, SEO audit, AI visibility (two), accessibility, site
hardening and verification.

**Skipped:** Semrush reports (no units left), paid Ahrefs reports (free plan), Supermetrics (nothing connected), linkinator (known flaws) and a
structured-data validator that needed a third-party add-on.

**Not checked**

- Rankings, clicks and index counts: no Search Console data.
- The Google Business Profile, its reviews and the directories themselves: this session could not open them. Google's rules and competitors' pages were read through search results only.
- Real-visitor speed and INP (response to taps): Google's speed service had no quota left, and lab tests cannot measure INP.
- `http://` redirects: this session allows only `https://`. The `workers.dev` address is switched off in `wrangler.jsonc`, but I did not test it live.
- The full browser test suite: passed in CI on this commit, not rerun here.
- 85 pieces of text that axe could not judge for contrast because of what is behind them. No full manual accessibility audit was done.
- Delivery of the enquiry form: it reports that it is connected, but I did not send anything.
- Search volumes and a list of linking sites: no tool returned them.

**For Google's [Rich Results Test](https://search.google.com/test/rich-results),** paste one of each type: `https://mannpatel.me/`,
`https://mannpatel.me/services/web-design/`, `https://mannpatel.me/web-design-north-york/`,
`https://mannpatel.me/guides/how-much-does-a-website-cost-in-toronto/`, `https://mannpatel.me/work/krish-consultancy/`.

## 9. Sources

- [Google: core update notice, January 2027](https://status.search.google.com/incidents/fU879N8NogSGvAqh2dqp)
- [Google: how local results are ranked](https://support.google.com/business/answer/7091)
- [Google: creating helpful content](https://developers.google.com/search/docs/fundamentals/creating-helpful-content) (on changing dates)
- [Google: search documentation updates](https://developers.google.com/search/updates) (end of FAQ results)
- [Google: local business structured data](https://developers.google.com/search/docs/appearance/structured-data/local-business)
- [Google: add an opening date](https://support.google.com/business/answer/9174409)
- [Digital Main Street: vendor rules](https://digitalmainstreet.ca/vendorfaq/) · [Clutch: free features](https://help.clutch.co/en/knowledge/free-features-clutch-offers)
- [GitHub: Actions billing](https://docs.github.com/en/billing/concepts/product-billing/github-actions)
- [Shift8: 2026 price guide](https://shift8web.ca/pricing-web-design-in-toronto-2026-guide-for-business-owners/) · [Adrian Martinez: pricing](https://hireadrian.com/pricing/)
- [Ahrefs: Domain Rating licence](http://ahrefs.com/legal/domain-rating-license)
- In this repository: documents 49 and 50, `OWNER-INPUTS.md`, `seo/OFFSITE-CHECKLIST.md`, `seo/OFFSITE-COPY.md`

## Appendix A: every page

All 30 pages answered 200 at their own address, with a correct canonical, no `noindex`, and the same title, description, headings and links
before and after scripts ran. All matched the code in this repository, except the analytics paragraph on `/privacy/`, which
needs a live setting my copy did not have. None had an accessibility violation. "Links in" counts pages that link to it from their main content.

| Page | Search it should win (judgement) | Words in the page | Links in | Structured data | Result |
| --- | --- | --- | --- | --- | --- |
| `/` | web designer for small business Toronto | 201 | 1 | WebSite, ProfessionalService, Person | Good |
| `/about/` | Mann Patel web designer | 594 | 10 | ProfilePage, BreadcrumbList | Good |
| `/contact/` | contact Mann Patel | 674 | 23 | ProfessionalService, BreadcrumbList | A-06 |
| `/guides/` | none: a list of guides | 303 | 9 | BreadcrumbList | Good |
| `/guides/google-business-profile-without-a-storefront/` | Google Business Profile, home-based business | 700 | 6 | BlogPosting, BreadcrumbList | Good. Opening-date rule still correct |
| `/guides/how-much-does-a-website-cost-in-toronto/` | how much does a website cost in Toronto | 889 | 8 | BlogPosting, BreadcrumbList | A-04, A-05 |
| `/guides/how-to-get-more-google-reviews/` | how to get more Google reviews | 897 | 5 | BlogPosting, BreadcrumbList | Good |
| `/guides/how-to-get-recommended-by-chatgpt/` | how to show up in ChatGPT | 840 | 3 | BlogPosting, BreadcrumbList | A-08 |
| `/guides/how-to-optimize-google-business-profile/` | optimize Google Business Profile | 936 | 6 | BlogPosting, BreadcrumbList | Good |
| `/guides/missed-call-text-back-for-salons-and-cleaners/` | missed call text back salon | 962 | 8 | BlogPosting, BreadcrumbList | Good. Strongest recorded position (9.6 in November) |
| `/guides/website-redesign-cost-toronto/` | website redesign cost Toronto | 874 | 4 | BlogPosting, BreadcrumbList | A-05 |
| `/guides/why-isnt-my-business-on-google-maps/` | why is my business not on Google Maps | 760 | 6 | BlogPosting, BreadcrumbList | Good |
| `/pricing/` | website design Toronto prices | 1,742 | 18 | FAQPage, BreadcrumbList | Good |
| `/privacy/` | none | 935 | 1 | None needed | Good |
| `/services/` | none: an overview | 577 | 9 | FAQPage, OfferCatalog, BreadcrumbList | Good |
| `/services/ai-search-optimization/` | ChatGPT optimization Toronto | 852 | 9 | Service, FAQPage, BreadcrumbList | Good |
| `/services/enquiry-follow-up/` | website with online booking Toronto | 2,385 | 16 | Service, FAQPage, BreadcrumbList | Good |
| `/services/local-visibility/` | Google Business Profile setup Toronto | 1,888 | 16 | Service, FAQPage, BreadcrumbList | Good |
| `/services/web-design/` | small business web design Toronto | 1,670 | 16 | Service, FAQPage, BreadcrumbList | Good |
| `/services/website-care/` | website maintenance Toronto | 792 | 8 | Service, FAQPage, BreadcrumbList | Good |
| `/services/website-redesign/` | website redesign Toronto | 929 | 9 | Service, FAQPage, BreadcrumbList | Good. No clash: its guide answers the cost question |
| `/vision/` | none | 389 | 1 | ProfilePage, BreadcrumbList | Good |
| `/web-design-north-york/` | web design North York | 626 | 11 | ProfessionalService, FAQPage, BreadcrumbList | A-05, A-07. Needs a local project (SEO-09) |
| `/web-design-scarborough/` | web design Scarborough | 658 | 12 | ProfessionalService, FAQPage, BreadcrumbList | A-05. Needs a launched local project (SEO-08) |
| `/websites-for-cleaning-companies/` | cleaning company website design Toronto | 687 | 9 | Service, FAQPage, BreadcrumbList | Good |
| `/websites-for-salons-and-spas/` | salon website design Toronto | 633 | 9 | Service, FAQPage, BreadcrumbList | Good. Needs a launched salon (SEO-07, 08) |
| `/work/` | none: a list of projects | 59 | 4 | BreadcrumbList | Good |
| `/work/krish-consultancy/` | none: proof | 1,563 | 6 | CreativeWork, BreadcrumbList | Good. Needs the client's own words (A-01) |
| `/work/nest-and-rest-cleaning/` | none: proof | 1,354 | 9 | CreativeWork, BreadcrumbList | Good |
| `/work/samp-hair-spa/` | none: proof | 1,015 | 8 | CreativeWork, BreadcrumbList | Honest: says it is not launched |

### Page details

"Answers early" means the first lines answer the search or say what the page is for (judgement). Images are counted as described / decorative (empty alt text, which is correct for decoration). Every description has 133 to 155 characters.

| Page | Title | Main heading | Answers early | Proof on the page | Closest page | Links out | Images |
| --- | --- | --- | --- | --- | --- | --- | --- |
| `/` | Toronto Web Designer for Small Businesses \| Mann Patel | I build websites. | Yes | Krish, Nest & Rest, Samp, prices | `/services/web-design/`: Home is for "web designer", that page for the service | 10 | 2 / 9 |
| `/about/` | About Mann Patel, Web Designer in North York, Toronto | I’m Mann. I build websites in North York. | Yes | Nest & Rest | None | 4 | 3 / 0 |
| `/contact/` | Contact Mann Patel \| Web Design & Local SEO in Toronto | Tell me about your business | Yes | None | None | 2 | 0 / 1 |
| `/guides/` | Small Business Website & Local SEO Guides \| Mann Patel | Guides for small business owners | Yes | prices | None | 8 | 0 / 0 |
| `/guides/google-business-profile-without-a-storefront/` | Google Business Profile Without a Storefront \| Mann Patel | Google Business Profile without a storefront address | Yes | official sources, prices | Google Maps guide: setting up, not fixing | 9 | 0 / 0 |
| `/guides/how-much-does-a-website-cost-in-toronto/` | How Much Does a Website Cost in Toronto? (2026) \| Mann Patel | How much does a website cost in Toronto in 2026? | Yes | prices | `/pricing/`: explains, while pricing sells | 10 | 0 / 0 |
| `/guides/how-to-get-more-google-reviews/` | How to Get More Google Reviews, by the Rules \| Mann Patel | How to get more Google reviews (within Google's rules) | Yes | official sources, prices | None | 8 | 0 / 0 |
| `/guides/how-to-get-recommended-by-chatgpt/` | How to Get Your Business Recommended by ChatGPT \| Mann Patel | How local businesses show up in ChatGPT and Google AI Overviews | Yes: nobody can promise it, then what to fix | official sources, prices | AI search service: explains, while the service sells | 7 | 0 / 0 |
| `/guides/how-to-optimize-google-business-profile/` | How to Optimize Your Google Business Profile \| Mann Patel | How to optimize your Google Business Profile in Toronto | Yes | official sources, prices | Google profile service: do it yourself, or hire | 9 | 0 / 0 |
| `/guides/missed-call-text-back-for-salons-and-cleaners/` | Salon & Cleaner Missed-Call Text-Back (Canada) \| Mann Patel | Missed-call text-back for salons and cleaning companies | Yes | official sources | Booking service: explains, while the service sells | 8 | 0 / 0 |
| `/guides/website-redesign-cost-toronto/` | Website Redesign Cost in Toronto (2026) \| Mann Patel | How much does a website redesign cost in Toronto in 2026? | Yes | official sources, prices | Redesign service: cost question only | 7 | 0 / 0 |
| `/guides/why-isnt-my-business-on-google-maps/` | Why Isn’t My Business on Google Maps? \| Mann Patel | Why isn’t my business on Google Maps? A checklist | Yes | official sources, prices | No-storefront guide | 8 | 0 / 0 |
| `/pricing/` | Web Design & Local SEO Pricing in Toronto \| Mann Patel | Toronto website prices | Yes | prices | Cost guide | 8 | 0 / 5 |
| `/privacy/` | Privacy Policy \| Mann Patel | Privacy Policy | Not a search page | Nest & Rest | None | 1 | 0 / 0 |
| `/services/` | Website, Booking & Local SEO Services \| Mann Patel | Websites, booking and Google search | Yes | prices | `/pricing/`: both list prices, different detail | 12 | 0 / 1 |
| `/services/ai-search-optimization/` | ChatGPT & AI Search Optimization in Toronto \| Mann Patel | ChatGPT and AI search optimization for Toronto businesses | Yes, but no price: "Quoted by scope" | official sources, prices | ChatGPT guide | 11 | 0 / 1 |
| `/services/enquiry-follow-up/` | Online Booking & Missed-Call Text-Back, Toronto \| Mann Patel | Enquiry follow-up and online booking for Toronto businesses | Yes | Krish, Samp, official sources | Missed-call guide | 14 | 0 / 1 |
| `/services/local-visibility/` | Local SEO & Google Business Profile Toronto \| Mann Patel | Local SEO and Google Business Profile setup in Toronto | Yes | official sources, prices | Optimize guide | 16 | 0 / 1 |
| `/services/web-design/` | Toronto Small Business Web Design from $1,950 \| Mann Patel | Web design for Toronto small businesses | Yes | Krish, Nest & Rest, Samp, prices | Redesign service: partly shared, both cover rebuilds | 17 | 0 / 1 |
| `/services/website-care/` | Small Business Website Maintenance in Toronto \| Mann Patel | Website maintenance for Toronto small businesses | Yes | prices | None | 10 | 0 / 1 |
| `/services/website-redesign/` | Website Redesign in Toronto \| Mann Patel | Website redesign for Toronto small businesses | Yes | official sources, prices | Web design service: partly shared | 11 | 0 / 1 |
| `/vision/` | Vision \| Mann Patel, Web Designer in Toronto | Local businesses do the work. Software should run the rest. | Not a search page | Krish, Nest & Rest, Samp, prices | `/about/`: story, not services | 7 | 0 / 0 |
| `/web-design-north-york/` | North York Web Designer for Small Businesses \| Mann Patel | A web designer for North York small businesses | Yes | Nest & Rest, prices | Scarborough page: different local facts and examples | 10 | 0 / 1 |
| `/web-design-scarborough/` | Web Design in Scarborough, Toronto, Ontario \| Mann Patel | Web design in Scarborough, Ontario | Yes | Nest & Rest, Samp, prices | North York page | 11 | 0 / 1 |
| `/websites-for-cleaning-companies/` | Cleaning Company Website Design in Toronto \| Mann Patel | Cleaning company website design in Toronto | Yes | Nest & Rest, prices | None | 11 | 0 / 1 |
| `/websites-for-salons-and-spas/` | Salon & Spa Website Design in Toronto \| Mann Patel | Salon and spa website design in Toronto | Yes | Samp, prices | None | 11 | 0 / 1 |
| `/work/` | Toronto Small Business Website Projects \| Mann Patel | Websites I’ve built | Yes | Krish, Nest & Rest, Samp | None | 3 | 0 / 3 |
| `/work/krish-consultancy/` | Krish Consultancy Website Case Study \| Mann Patel | Krish Consultancy | Yes | Krish, Nest & Rest | None | 4 | 6 / 1 |
| `/work/nest-and-rest-cleaning/` | Nest & Rest Cleaning Website Case Study \| Mann Patel | Nest & Rest Cleaning | Yes | Nest & Rest, Samp | None | 8 | 7 / 1 |
| `/work/samp-hair-spa/` | Samp Hair & Spa Website Preview \| Mann Patel | Samp Hair & Spa | Yes | Krish, Samp | None | 7 | 7 / 1 |

## Appendix B: the 24 searches

Run on 1 January 2027 with a web search tool that is not Google. `mannpatel.me` was in none of them. No search volumes, because no tool returned any.

| Search | Best page for it | Who came up |
| --- | --- | --- |
| web designer for small business Toronto | `/` | Semrush agency list, Websites.ca, DesignRush, Clutch |
| web design North York small business | `/web-design-north-york/` | Bark, BBB, Websites.ca |
| affordable web designer North York near me | `/web-design-north-york/` | Bark, Websites.ca, Shift8 |
| web design Scarborough Ontario small business | `/web-design-scarborough/` | Bark, Design Toronto Web, Websites.ca, The Ant Firm on DesignRush |
| barber or nail salon website designer Scarborough | `/web-design-scarborough/` | Bark, Dribbble |
| freelance web designer Toronto fixed price | `/pricing/` | Shift8, Websites.ca, DesignRush, Clutch |
| fix my small business website Toronto | `/services/web-design/` | Websites.ca, maintenance agencies |
| website with online booking Toronto developer | `/services/enquiry-follow-up/` | Square, Fiverr, Clutch |
| salon website design Toronto online booking | `/websites-for-salons-and-spas/` | Webflow, Square, Zenoti, Webalfa |
| spa website designer Toronto price | `/websites-for-salons-and-spas/` | Fiverr, Webalfa, Shift8 |
| cleaning company website design Toronto | `/websites-for-cleaning-companies/` | Behance, Websites.ca, HubSpot, Jobber |
| house cleaning website booking Scarborough | `/websites-for-cleaning-companies/` | Fiverr |
| Google Business Profile setup Toronto price | `/services/local-visibility/` | Kolonell, Digital Main Street, Whitespark |
| website maintenance plan Toronto price | `/services/website-care/` | Kolonell, BSS Commerce, Semrush agency list |
| ChatGPT SEO agency Toronto small business | `/services/ai-search-optimization/` | DesignRush, GoodFirms, Semrush agency list |
| free website audit Toronto small business | `/contact/` | WebScore360, Digital Main Street, BDC |
| Gujarati or Hindi speaking web designer Toronto | `/contact/` | Clutch, GoodFirms. No Toronto designer lists Gujarati |
| how much does a small business website cost in Toronto | the cost guide | Shift8, New Design Group, TRT Tech |
| website redesign cost Toronto | the redesign guide | Shift8, Kolonell, New Design Group |
| missed call text back salons Canada CASL | the missed-call guide | Government of Canada, CRTC, software sellers |
| why is my business not on Google Maps | the Google Maps guide | Google, Vendasta, WebFX |
| home-based business, hide address on Google | the no-storefront guide | Google, Sterling Sky, Whitespark |
| how to get my business to show up in ChatGPT | the ChatGPT guide | Birdeye, Semrush, BrightLocal |
| AI receptionist for salon Toronto | `/services/enquiry-follow-up/` | Zenoti, Booksy, software sellers |

## Appendix C: competitors

Domain Rating is an Ahrefs estimate from 0 to 100. The rest comes from search results about their own pages, which I could not open.

| Competitor | Rating | What it has that this site lacks | Worth copying? |
| --- | --- | --- | --- |
| Websites.ca | 74 | In business since 1999, and came up in 9 of the 24 searches | No. Time and scale cannot be copied |
| Shift8 Web | 57 | Price guides with Toronto ranges. Came up in 8 of the 24 | Yes, in one paragraph (A-04) |
| Adrian Martinez | 56 | Its site claims 110 to 120+ reviews. Not seen in the 24 searches, but the main competitor in earlier audits | Yes, real reviews (A-01). Not its many area pages |
| The Ant Firm | 26 | Based in Scarborough, with DesignRush and Digital Main Street profiles | Yes, the profiles (A-02) |
| SpaceVibes | 0.6 | A North York page. Came up in a name search | No. Mann's page already has prices, which that page does not |

**Mann's advantages:** published fixed prices, a lower price for up to five pages than the two competitors whose price for that size I found, and work in three languages.
