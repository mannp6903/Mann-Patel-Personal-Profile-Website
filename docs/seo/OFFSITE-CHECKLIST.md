# Off-site SEO checklist (only Mann can do these)

From the SEO audit of 14 Nov 2026 ([`audit-2026-11-14.md`](audit-2026-11-14.md)); plan: [`PLAN.md`](PLAN.md).
Search Console and Google Business Profile are **already set up**, so their items are checks, not setup steps.

Use the same details everywhere (name, phone and website must match character for character):

| | |
| --- | --- |
| Name | Mann Patel |
| Phone | +1-647-978-6903 (the site shows it as 647-978-6903; same number, same digits everywhere) |
| Website | https://mannpatel.me/ |
| Email | info@mannpatel.me |
| Area | Based in North York, Toronto, working across Toronto and the GTA (no street address anywhere) |
| Google Business Profile | https://maps.app.goo.gl/dYccTa9jQJczpeac6 |

## 1. Google Search Console (check: already verified)

- [ ] Open the `sc-domain:mannpatel.me` property and confirm it shows as verified.
- [ ] Sitemaps: confirm `https://mannpatel.me/sitemap.xml` (the one listed in robots.txt) is submitted and reads "Success", with 14 URLs discovered (16 once Phase 3 is deployed: the two industry pages; one more for the Scarborough page and two or more for the guides as each is published).
- [ ] URL Inspection → Request indexing for each of:
  - [ ] https://mannpatel.me/
  - [ ] https://mannpatel.me/services/web-design/
  - [ ] https://mannpatel.me/services/local-visibility/
  - [ ] https://mannpatel.me/services/enquiry-follow-up/
  - [ ] https://mannpatel.me/pricing/
  - [ ] https://mannpatel.me/about/
- [ ] Indexing → Pages: check how many pages are indexed and why any are not (indexation was the audit's only **Fail**). Note the date and count here: ______
- [ ] After each phase is deployed, request indexing again for the pages that changed (and the new pages in Phase 3: `/websites-for-cleaning-companies/`, `/websites-for-salons-and-spas/`, then `/web-design-scarborough/`, `/guides/` and each guide as they are published; Phase 4: `/services/website-care/` and `/services/ai-search-optimization/`).

## 2. Bing Webmaster Tools

- [ ] Sign in at bing.com/webmasters and choose **Import from Google Search Console** (one click; brings the site and sitemap).
- [ ] Confirm the sitemap is listed and the site is verified.

## 3. Google Business Profile (check: already live)

- [ ] Business type: **service-area business**, with the **home address hidden**.
- [ ] Primary category: **Website designer**.
- [ ] Service areas: **Scarborough**, **North York** and **Toronto**.
- [ ] Services listed with the published prices: Website Launch $1,950; Website + Enquiry System $3,350; Website Fix $450–$850; Local Visibility Setup $650; Website Care $149/month; Free website and Google check.
- [ ] Photos: your real photo and real screenshots of your work (no stock photos passed off as yours).
- [ ] Website link: https://mannpatel.me/ and phone +1-647-978-6903.
- [ ] Business description pairs your name with "Toronto web designer" (see section 7).
- [ ] The site already lists this profile in its structured data (`gbp` in `src/data/site.ts`). The Scarborough page (Phase 3) links to it. If you ever get a longer Google Maps link for the profile, you can replace the short link in `src/data/site.ts`.

## 4. "Website by Mann Patel" credit links

- [x] nestnrestcleaning.com: add a footer link "Website by Mann Patel" → https://mannpatel.me/ (that site's own repository). **14 Dec 2026:** built in [mannp6903/nestnrestcleaning#35](https://github.com/mannp6903/nestnrestcleaning/pull/35); merged and published 15 Dec 2026.
- [ ] Samp Hair & Spa: at launch, ask the owner for the same footer credit.

## 5. Directories (6–8, identical name, phone and URL)

- [ ] Bing Places for Business (can import from Google Business Profile)
- [ ] Apple Business Connect
- [ ] Yelp
- [ ] Clutch
- [ ] DesignRush
- [ ] GoodFirms
- [ ] Digital Main Street vendor list
- [ ] Keep a list of each listing's URL and login, and update them all if a detail ever changes.

## 6. Review routine (never buy, swap or incentivize reviews)

- [ ] Ask every client for a Google review at handover (send the review link from your Business Profile).
- [ ] Reply to every review, good or bad, within a few days.
- [ ] Add real reviews to the site's reviews data (`src/data/reviews.ts`, added in Phase 2) with the reviewer's permission. The reviews strip stays hidden until then. No review stars in structured data for your own business.
- [ ] Ask Samp Hair & Spa for a short written testimonial with permission to publish it, once the site launches.

## 7. Pair your name with "Toronto web designer" (the name is shared online)

- [ ] Google Business Profile description
- [ ] LinkedIn headline (for example "Mann Patel · Toronto web designer · websites and local SEO")
- [ ] Facebook Page name/intro. **Also send the Facebook Page URL** so it can go into the site's structured data (`src/data/site.ts` → `social`, facebook, marked `TODO(Mann)`).

## 8. Monthly AI answer check (30 minutes a month)

Ask each tool the same three questions in a fresh chat, and log whether you appear:

1. "web designer in Scarborough for a small business"
2. "how much does a website cost in Toronto"
3. "who can set up my Google Business Profile in Toronto"

| Date | Tool | Question | Appeared (Y/N) | Notes |
| --- | --- | --- | --- | --- |
| | ChatGPT | 1 | | |
| | ChatGPT | 2 | | |
| | ChatGPT | 3 | | |
| | Perplexity | 1 | | |
| | Perplexity | 2 | | |
| | Perplexity | 3 | | |
| | Gemini | 1 | | |
| | Gemini | 2 | | |
| | Gemini | 3 | | |

## 9. After each deploy

- [ ] PageSpeed Insights (mobile) on https://mannpatel.me/ and compare with the baseline **98 / 100 / 100 / 100** (performance, accessibility, best practices, SEO). Note anything lower.
- [ ] Rich Results Test on the home page and on every new page (it should find the ProfessionalService/local business, FAQ and breadcrumbs with no errors).
- [ ] Real-user speed data (Core Web Vitals) appears in Search Console once traffic grows; there is nothing to do until then.
- [ ] After a few weeks of Search Console data, replace the audit's estimated keyword table with real queries and positions (Performance → Queries), and note which pages they land on.

## 10. Later

- [ ] North York page: only once there is real proof there (a client or project in North York). Not before.

## 11. Closing the gap with hireadrian.com (added 16 Nov 2026)

From the competitor audit of 15–16 Nov 2026 ([`docs/26-competitor-gap-hireadrian.md`](../26-competitor-gap-hireadrian.md)).
The competitor has 127 Google reviews, about 159 pages in Google and a Domain Rating of 56; this site had 0, 10 and 0.
Most of that gap is closed off the site, by you.

- [ ] **(16 Nov 2026) Request indexing.** Search Console → URL Inspection → paste each address → Request indexing. Google's `site:` search showed the first three missing on 16 Nov 2026:
  - [ ] https://mannpatel.me/
  - [ ] https://mannpatel.me/pricing/
  - [ ] https://mannpatel.me/web-design-scarborough/
  - [ ] https://mannpatel.me/services/web-design/
  - [ ] https://mannpatel.me/services/local-visibility/
  - [ ] https://mannpatel.me/about/
  - [ ] After the next deploy, the new pages too: https://mannpatel.me/services/website-redesign/ and each new guide.
- [ ] **(16 Nov 2026) Ask 5 real clients for a Google review.** Send each the review link from your Business Profile
  (Business Profile → "Ask for reviews" or "Get more reviews" → copy the link). Ask everyone, not only happy customers,
  and offer nothing in return (Google doesn't allow either). Then send me the link so the footer can show "Clients:
  leave a Google review" (`gbp.reviewUrl` in `src/data/site.ts`).
- [ ] **(16 Nov 2026) Complete the Business Profile:**
  - [ ] Services, each with its published price (the list in section 3).
  - [ ] Service areas: Scarborough, North York and Toronto (add Markham, Pickering, East York or Ajax only if you serve them, and only once their pages are published).
  - [ ] 10 or more real photos: you, your workspace or laptop, and real screenshots of your work. No stock photos.
  - [ ] A post every week (Business Profile → Add update): a finished project, a tip from a guide, or a free-check offer.
- [ ] **(16 Nov 2026) Identical listings** (same name, phone and website as the table at the top of this file):
  - [ ] Bing Places for Business (can import from Google Business Profile)
  - [ ] Apple Business Connect
  - [ ] Yelp.ca
  - [ ] Clutch
  - [ ] DesignRush
  - [ ] A Facebook Page (then send me its URL: it goes into `src/data/site.ts` → `social`)
- [ ] **(16 Nov 2026) "Website by Mann Patel" credit links:**
  - [ ] nestnrestcleaning.com: a footer link to https://mannpatel.me/ (that site has its own repository).
  - [ ] Samp Hair & Spa: the same footer credit at launch, with the owner's agreement.
- [ ] **(16 Nov 2026) YouTube:** put https://mannpatel.me/ in the channel's About section and in every video
  description. Then send me the channel URL: it goes into `src/data/site.ts` (`youtubeUrl`) and appears on the site.
- [ ] **(16 Nov 2026) Earn the first 10 referring domains** (real links from real organisations, never bought):
  - [ ] Local business associations and BIAs (Business Improvement Areas) in Scarborough and nearby: member directories often link to members' websites.
  - [ ] A Seneca alumni showcase or alumni directory.
  - [ ] Guest posts on small-business blogs, written from your own experience (for example, what you learned setting up Nest & Rest's website and Business Profile).
  - [ ] The directories above (Clutch, DesignRush, Yelp.ca) also count once your profile links to the site.
  - Log each one here: date, site, the page that links to you. ______

## 12. From the SEO and AI search audit (added 2 Dec 2026)

From the audit of 1 Dec 2026 (Search Console, 9 to 29 Nov 2026: nearly all clicks were for "mann patel"); what changed
on the site: [`docs/32-seo-audit-dec-2026.md`](../32-seo-audit-dec-2026.md). Bing and the directories bring the
listings that AI answers and local search read; reviews are the biggest gap left.

- [ ] **(2 Dec 2026) Bing Webmaster Tools** (section 2, if not done yet):
  - [ ] Sign in at bing.com/webmasters and choose **Import from Google Search Console**.
  - [ ] Sitemaps: submit `https://mannpatel.me/sitemap.xml` if the import didn't bring it, and check it reads as
        processed. Note the date: ______
- [ ] **(2 Dec 2026) Directory profiles.** Copy the name, phone, website, email and area from the table at the top of
      this file, character for character, on each one. No street address anywhere: where a site insists on one, choose
      its service-area or "hide address" option, or skip that site and note why. A free profile is all this item asks
      for; decide on any paid upgrade separately. Where a site asks for languages: English, Gujarati and Hindi.
  - [ ] Clutch
  - [ ] DesignRush
  - [ ] Bark
  - [ ] BBB (Better Business Bureau)
  - [ ] TechBehemoths
  - [ ] Yelp (Yelp.ca)
  - [ ] For each one, log the profile URL and the date: ______ (and add it to the list in section 5).
- [ ] **(2 Dec 2026) Review routine, until the profile has 10 Google reviews** (the rules are in the site's own guide,
      `src/content/guides/how-to-get-more-google-reviews.md`):
  - [ ] Every finished project: send the review link from your Business Profile (**Ask for reviews**) the same day,
        to every client, not only the happy ones. Ask once, and follow up once at most.
  - [ ] Never offer anything in return, and never review yourself or ask family or friends who weren't clients.
  - [ ] Every week: reply to any new review, good or bad.
  - [ ] Once there is a first review, send me the review link: it turns on "Clients: leave a Google review" in the
        footer (`gbp.reviewUrl` in `src/data/site.ts`).
  - [ ] Keep count here: date, review number (1 to 10). Starting count: ______

| Date | Reviews on the profile |
| --- | --- |
| | |

## 13. From the SEO audit (added 14 Dec 2026)

From the audit of 13 Dec 2026 (81/100 on-site: technically strong; the gaps are trust signals and switches that wait
for Mann's inputs). What changed on the site: [`docs/40-seo-audit-dec-13-2026.md`](../40-seo-audit-dec-13-2026.md). What
each input turns on: [`docs/OWNER-INPUTS.md`](../OWNER-INPUTS.md), "From the SEO audit (13 Dec 2026)". Use the details in
the table at the top of this file, character for character, on every profile. No street address anywhere.

- [ ] **Google review link.** Business Profile → **Ask for reviews** → copy the link, and send it to me (`gbp.reviewUrl`).
      Link: ______ Date: ______
- [ ] **Reviews from clients**, once the link is set. Ask once, follow up once at most, offer nothing in return.
  - [ ] Samp Hair & Spa. Date asked: ______ Review posted: ______
  - [ ] Krish Consultancy. Date asked: ______ Review posted: ______
  - [ ] Gondola Hair Design. Date asked: ______ Review posted: ______
- [ ] **Bing Webmaster Tools → Import from Google Search Console.** Date: ______
- [ ] **Search Console → Indexing → Pages:** how many of the 30 sitemap URLs are indexed, and why any are not.
      Date: ______ Indexed: ______ of 30. Not indexed, and why: ______
- [x] ~~**Scarborough searches** (for the home page's title)~~ **Settled 26 Dec 2026:** you're based in North York, so
      Home's title is now "Toronto Web Designer for Small Businesses" and /web-design-scarborough/ has that search to itself.
- [ ] **Profiles** (send me each URL; the last four join the business structured data):
  - [ ] Bing Places for Business. URL: ______ Date: ______
  - [ ] Apple Business Connect. URL: ______ Date: ______
  - [ ] Yelp (yelp.ca). URL: ______ Date: ______
  - [ ] Clutch. URL: ______ Date: ______
  - [ ] DesignRush. URL: ______ Date: ______
  - [ ] GoodFirms. URL: ______ Date: ______
- [ ] **Facebook Page:** send the URL (`social` → facebook). URL: ______ Date: ______
- [ ] **Booking link** (Cal.com or a Google Calendar appointment page) for `bookingUrl`. URL: ______ Date: ______
- [ ] **Reply time**, in your own words, for `profile.contact.replyTime`: ______ Date: ______
- [ ] **AI training preference** for robots.txt: allow / disallow: ______ Date: ______
- [ ] **Business Profile, completed:**
  - [ ] Services with their published prices. Date: ______
  - [ ] 10 or more real photos. Date: ______ Count: ______
  - [ ] A post every week. First post: ______
- [ ] **Samp Hair & Spa:** launch it on its own domain, then ask for a footer credit and a written testimonial with
      permission to publish it. Domain: ______ Launch date: ______ Credit added: ______ Testimonial received: ______
- [ ] **Samp's Google Maps link** for its case study (`clientListingUrl`). URL: ______ Date: ______
- [ ] **Gondola Hair Design case study:** the owner's permission, what was built, the dates, the status and screenshots.
      Permission date: ______
- [ ] **North York:** a project or a real local detail for the North York page. Date: ______
- [ ] **The 30 after-hours calls** for the drafted study. Date finished: ______
- [ ] **Nest & Rest credit link** (section 4): merge
      [mannp6903/nestnrestcleaning#35](https://github.com/mannp6903/nestnrestcleaning/pull/35), then check the footer
      on nestnrestcleaning.com shows "Website by Mann Patel". **Merged 15 Dec 2026** and GitHub Pages published it;
      the live footer wasn't checked from the session that merged it. Date checked live: ______
- [ ] **Monthly AI answer check:** log each month in [`ai-answer-log.md`](ai-answer-log.md). First check: ______

## 14. From the SEO audit (added 24 Dec 2026)

From the audit of 24 Dec 2026: the site is technically strong, but its Google profile shows no reviews or photos and few
other sites link to it. What changed on the site: [`docs/49-seo-audit-dec-24-2026.md`](../49-seo-audit-dec-24-2026.md).
Every text to paste is in [`OFFSITE-COPY.md`](OFFSITE-COPY.md).

**This week**

- [ ] **Finish the Business Profile:**
  - [ ] 10 or more real photos: you, your desk, and screenshots of Krish Consultancy and Nest & Rest. Date: ______
  - [ ] Service areas: Scarborough, North York, Toronto. Date: ______
  - [ ] Five services, each with its price. Date: ______
  - [ ] The description. Date: ______
  - [ ] The hours are right: 9 AM to 11 PM, every day (the site now shows the same). Date: ______
  - [ ] The first of the four posts, then one a week. Date: ______
- [ ] **Send the review request to each real client**, with nothing offered in return. Krish Consultancy. Date: ______
      Any other real client: ______ Date: ______
- [ ] **Add the DMARC record** in Cloudflare ([`docs/email-dns.md`](../email-dns.md)). Date: ______
- [ ] **Request indexing** once this version is live. Search Console → URL Inspection → paste each address → Request
      indexing. Date: ______
  - [ ] https://mannpatel.me/
  - [ ] https://mannpatel.me/work/
  - [ ] https://mannpatel.me/guides/
  - [ ] https://mannpatel.me/web-design-scarborough/
  - [ ] https://mannpatel.me/web-design-north-york/
  - [ ] https://mannpatel.me/guides/missed-call-text-back-for-salons-and-cleaners/
  - [ ] https://mannpatel.me/services/local-visibility/
  - [ ] https://mannpatel.me/contact/
  - [ ] https://mannpatel.me/about/

**Weeks 2 and 3**

- [ ] **Free directory profiles**, with the same name, phone and website as the table at the top of this file:
  - [ ] Clutch. URL: ______ Date: ______
  - [ ] DesignRush. URL: ______ Date: ______
  - [ ] TechBehemoths. URL: ______ Date: ______
  - [ ] Bark. URL: ______ Date: ______
- [ ] **Bing Webmaster Tools → Import from Google Search Console.** Date: ______

**After four weeks**

- [ ] **Record the result** from Search Console, last 28 days. Date: ______
  - [ ] Pages indexed: ______ of 30
  - [ ] Clicks that aren't for your name: ______ (Performance → Query → "Queries not containing" → mann)
  - [ ] Positions:

| Search | Page that should win | Last known (9 to 29 Nov 2026) | Position now |
| --- | --- | --- | --- |
| web design scarborough | /web-design-scarborough/ | 76 to 91 (both area pages) | |
| web designer north york | /web-design-north-york/ | 76 to 91 (both area pages) | |
| salon missed call text back | /guides/missed-call-text-back-for-salons-and-cleaners/ | 9.6 | |
| website design toronto prices | /pricing/ | 6.3 (page average) | |
| chatgpt optimization toronto | /services/ai-search-optimization/ | 41.5 | |
| salon website design | /websites-for-salons-and-spas/ | not recorded | |
| google business profile setup cost | /services/local-visibility/ | not recorded | |

**The after-hours calls**

- [ ] Copy [`after-hours-call-log-template.csv`](after-hours-call-log-template.csv) to your own computer and fill in the
      copy there. **Keep the filled copy out of this repository: it is public.** Date finished: ______
