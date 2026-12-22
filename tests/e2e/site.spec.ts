import { test, expect, openFolds, type Page } from './open';
import AxeBuilder from '@axe-core/playwright';
import { readFile } from 'node:fs/promises';
import { readFileSync } from 'node:fs';
import sharp from 'sharp';

// The Nest & Rest address is switched off in src/data/site.ts while it can't be reached
// (`siteLive`, growth audit of 10 Nov 2026). These tests follow the switch either way.
const NEST_URL = 'https://nestnrestcleaning.com/';
const NEST_LIVE = /siteLive: true/.test(readFileSync('src/data/site.ts', 'utf8'));
const NEST_STATUS = NEST_LIVE ? 'Website live' : 'Launched Oct 2026 · live link paused';
/** Has Mann added his booking link (src/data/site.ts → bookingUrl)? The hero's second action depends on it. */
const BOOKING_SET = !/export const bookingUrl: string \| null = null;/.test(readFileSync('src/data/site.ts', 'utf8'));

// Drafts follow their switches in the source, so publishing (Mann's job) never turns these tests red:
// a guide is a draft while its front matter says `draft: true`; the Scarborough page while `neighbourhoods: null`.
const guideIsDraft = (slug: string) => /^draft:\s*true\s*$/m.test(readFileSync(`src/content/guides/${slug}.md`, 'utf8'));
const guideIsOutline = (slug: string) => /^outline:\s*true\s*$/m.test(readFileSync(`src/content/guides/${slug}.md`, 'utf8'));
// Read from the Scarborough entry itself, as scripts/seo-check.mjs does (the file's comments mention the switch too).
const SCARBOROUGH_DRAFT = (readFileSync('src/data/areas.ts', 'utf8').match(/\bslug:\s*'scarborough'[\s\S]*?\bneighbourhoods:\s*(null|\[\s*\]|\[)/) || [])[1] !== '[';

/** The guides (src/content/guides/): the first two published 14 Nov 2026; three outlines, still drafts. */
const GUIDES = [
  'how-much-does-a-website-cost-in-toronto',
  'google-business-profile-without-a-storefront',
  'how-to-get-recommended-by-chatgpt',
  'missed-call-text-back-for-salons-and-cleaners',
  'why-isnt-my-business-on-google-maps',
  // Competitor gap work (16 Nov 2026).
  'how-to-get-more-google-reviews',
  'how-to-optimize-google-business-profile',
  'website-redesign-cost-toronto',
  // SEO report follow-up (19 Nov 2026): the after-hours study, an outline and a draft (previews only).
  'how-scarborough-businesses-answer-after-hours',
];

const PAGES = [
  '/',
  '/services/',
  '/work/',
  '/work/nest-and-rest-cleaning/',
  '/work/krish-consultancy/',
  '/work/samp-hair-spa/',
  '/about/',
  '/contact/',
  '/privacy/',
  '/terms/',
  '/contact/received/',
  '/services/web-design/',
  '/services/local-visibility/',
  '/services/enquiry-follow-up/',
  '/pricing/',
  '/vision/',
  // SEO audit Phase 3 (14 Nov 2026). The Scarborough page and the outline guides are drafts: built in previews
  // like this one, never in production (scripts/seo-check.mjs checks the production build).
  '/websites-for-cleaning-companies/',
  '/websites-for-salons-and-spas/',
  '/web-design-scarborough/',
  // Nov 2026 audit fixes: a draft until Mann lists its neighbourhoods and a local example (previews only).
  '/web-design-north-york/',
  '/guides/',
  ...GUIDES.map((g) => `/guides/${g}/`),
  // SEO audit Phase 4 (14 Nov 2026).
  '/services/website-care/',
  '/services/ai-search-optimization/',
  // Campaign landing page for the launch posts (noindex, unlinked).
  '/free-check/',
  // The inbound system (19 Dec 2026, docs/42-inbound-system.md): noindex, for traffic Mann sends himself.
  '/start/',
  '/start/fit/',
  '/start/resources/',
  '/start/booked/',
];

async function noHorizontalOverflow(page: Page) {
  const { scrollW, clientW } = await page.evaluate(() => ({
    scrollW: document.documentElement.scrollWidth,
    clientW: document.documentElement.clientWidth,
  }));
  expect(scrollW, 'page should not scroll sideways').toBeLessThanOrEqual(clientW);
}

/** Show everything that reveals on scroll, so checks see the final state. */
const revealAll = (page: Page) =>
  page.evaluate(() => document.querySelectorAll('[data-reveal], [data-split]').forEach((el) => el.classList.add('is-in')));

test.describe('pages', () => {
  for (const path of PAGES) {
    test(`${path} renders one h1, has no console errors and passes axe (WCAG 2.2 A/AA rules)`, async ({ page }) => {
      const errors: string[] = [];
      page.on('pageerror', (e) => errors.push(e.message));
      page.on('console', (m) => m.type() === 'error' && errors.push(m.text()));
      const res = await page.goto(path);
      expect(res?.status()).toBe(200);
      await expect(page.locator('h1')).toHaveCount(1);
      await expect(page.locator('meta[name="robots"]')).toHaveAttribute('content', 'noindex, nofollow');
      // Every id is unique (a duplicate silently breaks labels and aria-describedby).
      const dupIds = await page.$$eval('[id]', (els) => {
        const ids = els.map((e) => e.id);
        return [...new Set(ids.filter((id, i) => ids.indexOf(id) !== i))];
      });
      expect(dupIds, `duplicate ids on ${path}`).toEqual([]);
      await revealAll(page);
      await page.waitForTimeout(1300);
      // Cast: @axe-core/playwright 4.14 types target a newer Playwright than the 1.63 pinned to the preinstalled browsers.
      const axe = await new AxeBuilder({ page } as unknown as ConstructorParameters<typeof AxeBuilder>[0])
        .withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa'])
        .analyze();
      const summary = axe.violations.map((v) => `${v.id} (${v.impact}): ${v.nodes.length} × ${v.nodes[0]?.target.join(' ')}`);
      expect(summary, summary.join('\n')).toEqual([]);
      expect(errors).toEqual([]);
    });
  }

  test('404 page returns a real 404 status and offers a way back', async ({ page }) => {
    const res = await page.goto('/this-does-not-exist/');
    expect(res?.status()).toBe(404);
    // Round 12 "Plain" (10 Dec 2026): a plain sentence, then the pages that do exist.
    // "Pieces" (22 Dec 2026, docs/46-pieces.md): 404 falls down in bricks beside it.
    await expect(page.locator('h1')).toHaveText('This page doesn’t exist.');
    await expect(page.getByRole('link', { name: 'Go to the home page' })).toHaveAttribute('href', '/');
  });

  test('every internal link resolves', async ({ page, request }) => {
    const seen = new Set<string>();
    for (const path of PAGES) {
      await page.goto(path);
      const hrefs = await page.$$eval('a[href]', (as) => as.map((a) => (a as HTMLAnchorElement).getAttribute('href')!));
      for (const h of hrefs) if (h.startsWith('/')) seen.add(h.split('#')[0]);
    }
    for (const href of seen) {
      const r = await request.get(href);
      expect(r.status(), href).toBe(200);
    }
    expect(seen.size).toBeGreaterThan(10);
  });

  test('campaign landing page: noindex, unlinked, one form, and every button lands on it', async ({ page }) => {
    await page.goto('/free-check/');
    await expect(page.locator('meta[name="robots"]')).toHaveAttribute('content', /noindex/);
    await expect(page.locator('form[data-check-form]')).toHaveCount(1);
    const missing = await page.$$eval('a[href^="#"]', (as) =>
      as.map((a) => a.getAttribute('href')!.slice(1)).filter((id) => id && !document.getElementById(id)),
    );
    expect(missing).toEqual([]);
    for (const cta of await page.getByRole('link', { name: 'Get my free check' }).all()) await expect(cta).toHaveAttribute('href', '#check');
    // Reached from campaign links only: no page on the site links to it.
    for (const path of PAGES.filter((p) => p !== '/free-check/')) {
      await page.goto(path);
      await expect(page.locator('a[href^="/free-check"]'), path).toHaveCount(0);
    }
  });

  test('every in-page anchor on the home page has a target', async ({ page }) => {
    await page.goto('/');
    const missing = await page.$$eval('a[href^="#"]', (as) =>
      as.map((a) => a.getAttribute('href')!.slice(1)).filter((id) => id && !document.getElementById(id)),
    );
    expect(missing).toEqual([]);
  });

  test('Nest & Rest: links out only while its address loads; otherwise every mention goes to the case study', async ({ page }) => {
    for (const path of ['/', '/about/', '/contact/', '/work/', '/work/nest-and-rest-cleaning/', '/services/web-design/', '/this-page-does-not-exist/']) {
      await page.goto(path);
      const out = page.locator(`a[href="${NEST_URL}"]`);
      // "Cut": Home is the brief's short copy, which names Nest & Rest and links to its case study only.
      if (NEST_LIVE && ['/about/', '/contact/'].includes(path)) await expect(out.first()).toBeAttached();
      if (!NEST_LIVE) {
        await expect(out).toHaveCount(0);
        if (path !== '/this-page-does-not-exist/') await expect(page.locator('a[href="/work/nest-and-rest-cleaning/"]').first()).toBeAttached();
      }
    }
    if (!NEST_LIVE) {
      // The case study says why, keeps its dated evidence, and structured data drops the address.
      await page.goto('/work/nest-and-rest-cleaning/');
      await expect(page.locator('.cs-paused')).toContainText('link to it is paused');
      await expect(page.locator('.cs-head')).not.toContainText('Visit Nest & Rest');
      await page.goto('/');
      const ld = (await page.$$eval('script[type="application/ld+json"]', (s) => s.map((x) => x.textContent || ''))).join(' ');
      expect(ld).not.toContain('nestnrestcleaning.com');
      // 14 Nov 2026 (SEO audit): never worksFor Nest & Rest. SEO audit, 20 Dec 2026: the Person works for his own
      // business (#business) only, so this changed from "no worksFor at all".
      expect(ld).not.toMatch(/"worksFor":\{[^}]*Nest/);
    }
  });

  // The copy map from the growth report (10 Nov 2026), updated by the SEO audit (14 Nov 2026,
  // docs/seo/PLAN.md): each page names its service and the place.
  const COPY: [string, string, string, string][] = [
    // Round 13 "Proof" (10 Dec 2026): the Home H1 is the headline Mann asked for; the title, the description and the
    // sentence under the H1 carry the service and the place (docs/33-proof-redesign.md, "Search").
    // Round 15 "Day and night" (11 Dec 2026, docs/35-day-and-night.md): the H1 says who, what and where again.
    // "Cut" (21 Dec 2026): the brief's Home headline; the title and description keep the service and the place.
    // "Pieces" (22 Dec 2026, docs/46-pieces.md): the brief's headline, cut to its first three words; the line under it says
    // what and where. The title and the description are unchanged (the description keeps "make booking easy").
    ['/', 'Web Design & Local SEO in Scarborough, Toronto | Mann Patel', 'I build websites.', 'Web designer in Scarborough, Toronto. Websites that make booking easy for service businesses, from $1,950 CAD. You own the site. Free website check.'],
    // "Cut": the five public services, in the brief's words.
    ['/services/', 'Website, Booking & Local SEO Services | Mann Patel', 'Website, booking and search services', 'Web design, websites that book appointments, AEO, GEO & SEO, Google Business Profiles and an AI receptionist pilot for Toronto service businesses.'],
    // SEO audit, 20 Dec 2026: the price in the web design title, and answer-first descriptions with prices from the
    // price data on all three (the copy changed on purpose; the H1s are unchanged).
    ['/services/web-design/', 'Toronto Small Business Web Design from $1,950 | Mann Patel', 'Web design for Toronto small businesses', 'Small business websites in Toronto from $1,950 CAD: up to five pages, built for phones, tested before launch, in your name. Get a free website check.'],
    ['/services/local-visibility/', 'Local SEO & Google Business Profile Toronto | Mann Patel', 'Local SEO and Google Business Profile setup in Toronto', 'Google Business Profile setup and local SEO in Toronto for $650 CAD: categories, service area, listings and a simple way to ask for honest reviews.'],
    ['/services/enquiry-follow-up/', 'Online Booking & Missed-Call Text-Back, Toronto | Mann Patel', 'Enquiry follow-up and online booking for Toronto businesses', 'Online booking, missed-call text-back and quick replies for Toronto small businesses. $3,350 CAD with a new website, or added to the site you have.'],
    // "Cut": About opens with the brief's line. "Pieces" (22 Dec 2026): in two halves, the second under the headline.
    ['/about/', 'About Mann Patel, Web Designer in Scarborough, Toronto', 'I’m Mann. I build websites in Scarborough.', 'Mann Patel is a web designer in Scarborough, Toronto, who is opening a cleaning business, Nest & Rest. How I work, what I build and how I got here.'],
    ['/work/', 'Toronto Small Business Website Projects | Mann Patel', 'Website projects for Toronto service businesses', 'See website case studies for Krish Consultancy, Samp Hair & Spa and Nest & Rest Cleaning, with dated work, project status and documented checks.'],
    ['/pricing/', 'Web Design & Local SEO Pricing in Toronto | Mann Patel', 'Toronto website prices', 'Published prices in CAD: 5-page website $1,950, website + booking $3,350, fixes $450–$850, local SEO setup $650, care $149/month. Toronto and GTA.'],
    ['/vision/', 'Vision | Mann Patel, Web Designer in Toronto', 'Local businesses do the work. Software should run the rest.', 'What Mann Patel is building: local businesses that do the work while software and AI handle the rest. His ventures, what has shipped, and what comes next.'],
    // 15 Dec 2026: the description fits 155 characters (it was 158).
    ['/privacy/', 'Privacy Policy | Mann Patel', 'Privacy Policy', 'Privacy Policy for mannpatel.me: what the project brief form collects, why, where it goes, how long it is kept, cookies, and your choices.'],
    // SEO audit Phase 3 (14 Nov 2026): one page per search we can win (plan C1, C3, C4).
    ['/websites-for-cleaning-companies/', 'Cleaning Company Website Design in Toronto | Mann Patel', 'Cleaning company website design in Toronto', 'Websites for Toronto cleaning companies: prices up front, the areas you serve and a booking request. See the Nest & Rest case study. From $1,950 CAD.'],
    ['/websites-for-salons-and-spas/', 'Salon & Spa Website Design in Toronto | Mann Patel', 'Salon and spa website design in Toronto', 'Salon and spa websites in Toronto: a menu clients can scan, your real hours and online booking. See the Samp Hair & Spa preview. From $1,950 CAD.'],
    // SEO audit Phase 4 (14 Nov 2026): plan C15, C16.
    ['/services/website-care/', 'Small Business Website Maintenance in Toronto | Mann Patel', 'Website maintenance for Toronto small businesses', 'Website Care, $149 a month: a monthly test enquiry through your form, your booking link checked, up to 30 minutes of edits and a note. Stop any month.'],
    // SEO audit, 1 Dec 2026: "ChatGPT" in the title and the H1; "Toronto" in the Scarborough title.
    // "Cut": AEO, GEO & SEO is quoted by scope after a search review (src/data/offer.ts).
    ['/services/ai-search-optimization/', 'ChatGPT & AI Search Optimization in Toronto | Mann Patel', 'ChatGPT and AI search optimization for Toronto businesses', 'See what ChatGPT, Gemini, Perplexity and Google say about your business, then fix what they draw on. Quoted by scope after a search review.'],
    ['/web-design-scarborough/', 'Web Design in Scarborough, Toronto, Ontario | Mann Patel', 'Web design in Scarborough, Ontario', 'Web designer based in Scarborough, Ontario: websites, Google Business Profile setup and online booking for local small businesses, with published prices.'],
  ];
  test('search copy: titles, H1s and descriptions name the service and the place', async ({ page }) => {
    for (const [path, title, h1, description] of COPY) {
      await page.goto(path);
      expect(await page.title(), path).toBe(title);
      expect((await page.locator('h1').innerText()).replace(/\s+/g, ' ').trim(), path).toBe(h1);
      await expect(page.locator('meta[name="description"]')).toHaveAttribute('content', description);
      await expect(page.locator('meta[property="og:title"]')).toHaveAttribute('content', title);
    }
    // Case-study titles describe the work; the H1 stays the project's name.
    await page.goto('/work/nest-and-rest-cleaning/');
    expect(await page.title()).toBe('Nest & Rest Cleaning Website Case Study | Mann Patel');
    await expect(page.locator('h1')).toHaveText('Nest & Rest Cleaning');
    await page.goto('/work/samp-hair-spa/');
    expect(await page.title()).toBe('Samp Hair & Spa Website Preview | Mann Patel');
    // SEO audit, 13 Dec 2026: the ChatGPT guide's title uses the words people search; its H1 is unchanged.
    await page.goto('/guides/how-to-get-recommended-by-chatgpt/');
    expect(await page.title()).toBe('How to Get Your Business Recommended by ChatGPT | Mann Patel');
    await expect(page.locator('h1')).toHaveText('How local businesses show up in ChatGPT and Google AI Overviews');
    // Every page has its own title and description.
    const titles = new Set<string>();
    const descriptions = new Set<string>();
    for (const path of PAGES) {
      await page.goto(path);
      titles.add(await page.title());
      descriptions.add((await page.locator('meta[name="description"]').getAttribute('content'))!);
    }
    expect(titles.size).toBe(PAGES.length);
    expect(descriptions.size).toBe(PAGES.length);
  });

  test('structured data: one Person with a stable id, a WebSite on the home page, services that point to him', async ({ page }) => {
    const graph = async (path: string) => {
      await page.goto(path);
      const blocks = await page.$$eval('script[type="application/ld+json"]', (s) => s.map((x) => JSON.parse(x.textContent || '{}')));
      return { blocks, text: JSON.stringify(blocks) };
    };
    const home = await graph('/');
    const person = home.blocks.find((b) => b['@type'] === 'Person');
    const site = home.blocks.find((b) => b['@type'] === 'WebSite');
    expect(person['@id']).toMatch(/\/#person$/);
    expect(person.name).toBe('Mann Patel');
    // SEO audit, 13 Dec 2026: Mann's own page is /about/, and every reference to him gives the same url. A preview build
    // has no site address, so no url at all (the unit tests and scripts/seo-check.mjs check the production value).
    if (person.url !== undefined) expect(person.url).toMatch(/\/about\/$/);
    expect(site['@id']).toMatch(/\/#website$/);
    expect(site.name).toBe('Mann Patel');
    expect(site.publisher['@id']).toBe(person['@id']);
    // 14 Nov 2026 (SEO audit): one business entity (ProfessionalService "Mann Patel") with the phone,
    // a city-level address only, the areas served and the Google Business Profile; Mann is its founder.
    const biz = home.blocks.find((b) => b['@type'] === 'ProfessionalService');
    expect(biz['@id']).toMatch(/\/#business$/);
    expect(biz.name).toBe('Mann Patel');
    expect(biz.telephone).toBe('+1-647-978-6903');
    expect(biz.email).toBe('info@mannpatel.me');
    expect(biz.founder['@id']).toBe(person['@id']);
    expect(biz.founder.url).toBe(person.url);
    expect(site.publisher.url).toBe(person.url);
    // The Business Profile on Google Maps (the full Maps address, also in sameAs).
    expect(biz.hasMap).toMatch(/^https:\/\/www\.google\.com\/maps\?cid=\d+$/);
    expect(biz.sameAs).toContain(biz.hasMap);
    expect(biz.address).toEqual({ '@type': 'PostalAddress', addressLocality: 'Scarborough', addressRegion: 'ON', addressCountry: 'CA' });
    expect(JSON.stringify(biz.areaServed)).toMatch(/Scarborough.*North York.*Toronto/);
    expect(biz.priceRange).toBe('$149–$3,350 CAD');
    // The Google Business Profile: the full Maps URL once Mann adds it to src/data/site.ts (gbp.mapsUrl), else the share link.
    expect(biz.sameAs.some((u: string) => /^https:\/\/(maps\.app\.goo\.gl|www\.google\.com\/maps)/.test(u))).toBe(true);
    // SEO audit, 20 Dec 2026: the Person works for this business (it was "no worksFor"; never Nest & Rest), studied at
    // Seneca College (as /about/ words it) and is told apart from other Mann Patels by place and businesses.
    expect(person.worksFor['@id']).toBe(biz['@id']);
    expect(person.alumniOf).toEqual({ '@type': 'CollegeOrUniversity', name: 'Seneca College' });
    expect(person.disambiguatingDescription).toMatch(/Scarborough, Toronto, Ontario.*mannpatel\.me.*Nest & Rest Cleaning/);
    expect(JSON.stringify(biz.areaServed)).toContain('Greater Toronto Area');
    expect(home.text).not.toMatch(/streetAddress|postalCode|AggregateRating|"Review"/);
    const contactBiz = (await graph('/contact/')).blocks.find((b) => b['@type'] === 'ProfessionalService');
    expect(contactBiz.telephone).toBe('+1-647-978-6903');
    expect(home.text).not.toContain('ProfilePage');
    const about = await graph('/about/');
    const profilePage = about.blocks.find((b) => b['@type'] === 'ProfilePage');
    expect(profilePage.mainEntity['@id']).toBe(person['@id']);
    for (const slug of ['web-design', 'local-visibility', 'enquiry-follow-up']) {
      const svc = (await graph(`/services/${slug}/`)).blocks.find((b) => b['@type'] === 'Service');
      expect(svc.provider['@id']).toBe(biz['@id']);
      expect(JSON.stringify(svc.areaServed)).toContain('Toronto');
    }
  });

  test('analytics stays off until a measurement ID is set: no banner and no requests to Google', async ({ page }) => {
    const google: string[] = [];
    page.on('request', (r) => /google-analytics|googletagmanager/.test(r.url()) && google.push(r.url()));
    for (const path of ['/', '/contact/?package=check-up#check']) {
      await page.goto(path);
      await page.waitForTimeout(400);
      await expect(page.locator('[data-consent]')).toHaveCount(0);
    }
    expect(google).toEqual([]);
    // The hero is a named place, so a click on its free-check button can be told apart from the footer's.
    await page.goto('/');
    await expect(page.locator('section#hero a[href="/contact/?package=check-up#check"]')).toHaveCount(1);
  });

  test('robots.txt blocks indexing on previews', async ({ request }) => {
    const body = await (await request.get('/robots.txt')).text();
    expect(body).toContain('Disallow: /');
  });

  test('structured data is valid JSON and makes no rating or address claims', async ({ page }) => {
    for (const path of ['/', '/services/', '/about/', '/services/web-design/', '/services/local-visibility/', '/services/enquiry-follow-up/', '/pricing/', '/websites-for-cleaning-companies/', '/websites-for-salons-and-spas/', '/web-design-scarborough/', `/guides/${GUIDES[0]}/`]) {
      await page.goto(path);
      const blocks = await page.$$eval('script[type="application/ld+json"]', (s) => s.map((x) => x.textContent || ''));
      expect(blocks.length).toBeGreaterThan(0);
      // No rating, review, street address, postal code or award properties (the words may appear in answers,
      // e.g. "home address hidden"). Since 14 Nov 2026 the business has a city-level address only (Mann's decision).
      for (const b of blocks) {
        const json = JSON.stringify(JSON.parse(b));
        expect(json).not.toMatch(/"(aggregateRating|review|streetAddress|postalCode|award)":/i);
        for (const m of json.matchAll(/"address":(\{[^}]*\})/g))
          expect(Object.keys(JSON.parse(m[1])).sort()).toEqual(['@type', 'addressCountry', 'addressLocality', 'addressRegion']);
      }
      if (path === '/' || path === '/services/') expect(blocks.join(' ')).toContain('"OfferCatalog"');
      if (path.startsWith('/services/') && path !== '/services/') expect(blocks.join(' ')).toContain('"Service"');
      // No price in structured data unless the page shows one.
      const shown = await page.locator('[data-price]').allInnerTexts();
      if (shown.every((t) => !/\$\s?\d/.test(t))) expect(blocks.join(' ')).not.toMatch(/"price"/);
    }
  });
});

test.describe('layout', () => {
  for (const width of [320, 360, 390, 768, 1024, 1440]) {
    test(`no sideways scrolling at ${width}px`, async ({ page }) => {
      await page.setViewportSize({ width, height: 900 });
      for (const path of [...PAGES, '/this-does-not-exist/']) {
        await page.goto(path);
        await noHorizontalOverflow(page);
      }
    });
  }

  test('text enlarged to 200% still reflows without sideways scrolling', async ({ page }) => {
    await page.setViewportSize({ width: 1280, height: 900 });
    for (const path of ['/', '/services/', '/contact/']) {
      await page.goto(path);
      await page.addStyleTag({ content: 'html{font-size:200% !important}' });
      await noHorizontalOverflow(page);
    }
  });

  for (const [w, h] of [
    [390, 844],
    [768, 1024],
    [1440, 900],
  ]) {
    test(`the headline names Mann, the service and the place, and the free-check button is visible without scrolling at ${w}px`, async ({ page }) => {
      await page.setViewportSize({ width: w, height: h });
      await page.goto('/');
      // Round 13 "Proof" (10 Dec 2026) moved the service and place words from the H1 to the sentence under it.
      // "Pieces" (22 Dec 2026): the headline is the brief's H1 again, cut to three words. The service and the place are the
      // line under it, and Mann's name is the picture (the bricks spell it) and the header's wordmark.
      const h1 = page.locator('h1');
      expect((await h1.innerText()).replace(/\s+/g, ' ').trim()).toBe('I build websites.');
      await expect(h1).toBeInViewport();
      const hero = page.locator('#hero');
      const intro = hero.locator('p').first();
      await expect(intro).toHaveText('Web designer in Scarborough, Toronto.');
      await expect(intro).toBeInViewport();
      await expect(page.locator('[data-header]').getByRole('link', { name: 'Mann Patel, home' })).toHaveAttribute('href', '/');
      const cta = hero.getByRole('link', { name: 'Get a free website check' });
      await expect(cta).toBeInViewport();
      await expect(cta).toHaveAttribute('href', '/contact/?package=check-up#check');
      // D1 and D2 (17 Nov 2026) stay: no service chips or recent-work cards in the hero, and one main action, with the
      // phone number beside it (SEO audit, 20 Dec 2026; "Cut": the number on its own, as the brief writes it).
      await expect(hero.locator('.hero__services, .hero__recent')).toHaveCount(0);
      expect(await hero.locator('a').evaluateAll((els) => els.map((e) => e.textContent!.replace(/\s+/g, ' ').trim()))).toEqual([
        'Get a free website check',
        '647-978-6903',
      ]);
      const call = hero.locator('[data-hero-call]');
      await expect(call).toHaveAttribute('href', /^tel:\+16479786903$/);
      await expect(call).toHaveAttribute('data-contact', 'phone');
      await expect(call).toBeInViewport();
      const box = (await call.boundingBox())!;
      expect(box.height, 'call link tap height').toBeGreaterThanOrEqual(43.5);
      expect(box.width, 'call link tap width').toBeGreaterThanOrEqual(43.5);
      // "Cut": the five services follow the work, each linked to its own page.
      await expect(page.locator('#what a[href^="/services/"]')).toHaveCount(5);
      for (const slug of ['krish-consultancy', 'samp-hair-spa', 'nest-and-rest-cleaning'])
        await expect(page.locator(`main a[href="/work/${slug}/"]`)).toHaveCount(1);
    });
  }

  // Acceptance targets from the 8 Nov 2026 audit: real work comes soon after a compact hero. Rounds 13 and 14 led with a
  // proof crop and a project section before the work index.
  // Round 15 "Day and night" (11 Dec 2026, docs/35-day-and-night.md): the work cards follow the hero
  // directly, and all three projects come before "What I do".
  for (const [w, h, maxScreens] of [
    // "Pieces": three four-word scenes (a site, a phone, a full diary) say what the work is before the projects show it.
    [1440, 900, 5],
    [390, 844, 5],
  ]) {
    test(`the work starts within ${maxScreens} screens at ${w}x${h}`, async ({ page }) => {
      await page.setViewportSize({ width: w, height: h });
      await page.goto('/');
      // The projects in the brief's order: Krish (#work), then Nest & Rest and Samp, all before the services.
      const pos = await page.evaluate(() => {
        const top = (id: string) => document.getElementById(id)!.getBoundingClientRect().top + scrollY;
        return { work: top('work'), nest: top('nest'), last: top('samp'), what: top('what') };
      });
      expect(pos.work / h, 'screens before the work').toBeLessThanOrEqual(maxScreens);
      expect(pos.nest).toBeGreaterThan(pos.work);
      expect(pos.last).toBeGreaterThan(pos.nest);
      expect(pos.last).toBeLessThan(pos.what);
    });
  }
});

test.describe('navigation', () => {
  // "Cut" (21 Dec 2026, docs/44-cut.md): the menu is a <details> disclosure, so it opens without JavaScript; with
  // JavaScript it closes on Escape (focus back on its button), on a link, or on the space around the index.
  test('phone menu opens, closes with Escape and returns focus', async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 844 });
    await page.goto('/');
    const menu = page.locator('[data-header] [data-menu]');
    const btn = menu.locator('summary');
    await expect(btn).toHaveAccessibleName('Menu');
    await expect(menu).not.toHaveAttribute('open');
    // Contact stays in the bar on phones (the brief); the other places are in the menu.
    await expect(page.locator('[data-header] nav[aria-label="Main"]').getByRole('link', { name: 'Contact', exact: true })).toBeVisible();
    await btn.click();
    await expect(menu).toHaveAttribute('open', '');
    const panel = menu.locator('[data-menu-panel]');
    await expect(panel).toBeVisible();
    const index = panel.getByRole('navigation', { name: 'Site index' });
    for (const [name, href] of [
      ['Home', '/'],
      ['Work', '/work/'],
      ['Services', '/services/'],
      ['Pricing', '/pricing/'],
      ['About', '/about/'],
      ['Contact', '/contact/'],
    ])
      await expect(index.getByRole('link', { name, exact: true }).first()).toHaveAttribute('href', href);
    await expect(panel.locator('.menu__reach .btn')).toHaveAttribute('href', '/contact/?package=check-up#check');
    await expect(panel.locator('a[data-contact="email"]')).toHaveAttribute('href', /^mailto:info@mannpatel\.me/);
    await expect(page.locator('main')).toHaveJSProperty('inert', true);
    await page.keyboard.press('Escape');
    await expect(menu).not.toHaveAttribute('open');
    await expect(panel).toBeHidden();
    await expect(btn).toBeFocused();
    await expect(page.locator('main')).toHaveJSProperty('inert', false);
  });

  test('phone menu dismisses from the space around it and marks the current page', async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 844 });
    await page.goto('/services/');
    const menu = page.locator('[data-header] [data-menu]');
    await menu.locator('summary').click();
    const panel = menu.locator('[data-menu-panel]');
    await expect(panel.getByRole('navigation', { name: 'Site index' }).getByRole('link', { name: 'Services', exact: true })).toHaveAttribute('aria-current', 'page');
    // The panel's own margin, outside the index and the contact links.
    const box = (await panel.boundingBox())!;
    await page.mouse.click(box.x + 2, Math.min(box.y + box.height, 844) - 10);
    await expect(menu).not.toHaveAttribute('open');
    // A link closes it too.
    await menu.locator('summary').click();
    await panel.getByRole('link', { name: 'Work', exact: true }).click();
    await expect(page).toHaveURL(/\/work\/$/);
  });

  test('menu without JavaScript: the disclosure still opens and every link is there', async ({ browser }) => {
    const ctx = await browser.newContext({ javaScriptEnabled: false, viewport: { width: 390, height: 844 } });
    const page = await ctx.newPage();
    await page.goto('/');
    const menu = page.locator('[data-header] [data-menu]');
    await menu.locator('summary').click();
    await expect(menu.getByRole('navigation', { name: 'Site index' }).getByRole('link', { name: 'Contact', exact: true })).toBeVisible();
    await ctx.close();
  });

  // Mann, 18 Nov 2026: the header kept the whole MANN PATEL wordmark at every scroll position. "Cut" (the brief, 21 Dec
  // 2026): "If using the oversized wordmark as the home link, omit a competing header logo there. On internal pages use
  // the compact wordmark." So Home's bar has no logo (the opening's name is the home link), and every other page's bar
  // has the compact wordmark, whole and at full opacity, on a solid bar.
  test('the header: the compact wordmark on every page, whole, and always the way home', async ({ page }) => {
    for (const viewport of [
      { width: 390, height: 844 },
      { width: 1440, height: 900 },
    ]) {
      await page.setViewportSize(viewport);
      // "Pieces" (22 Dec 2026): the name in bricks is a picture, so Home has the header's wordmark like every other page.
      for (const path of ['/', '/services/', '/about/', '/work/krish-consultancy/']) {
        await page.goto(path);
        const shown = await page.evaluate(() => {
          const link = document.querySelector('[data-header] .hdr__home')!;
          const svg = link.querySelector('svg')!;
          const bar = document.querySelector('[data-header]')!.getBoundingClientRect();
          const r = svg.getBoundingClientRect();
          let opacity = 1;
          for (let e: Element | null = svg; e; e = e.parentElement) opacity *= Number(getComputedStyle(e).opacity);
          return opacity === 1 && r.width > 50 && r.top >= bar.top && r.bottom <= bar.bottom ? 'whole' : `opacity ${opacity}, ${r.top}–${r.bottom} in ${bar.top}–${bar.bottom}`;
        });
        expect(shown, `${path} at ${viewport.width}px`).toBe('whole');
        await expect(page.locator('[data-header] .hdr__home')).toHaveAttribute('href', '/');
        await expect(page.locator('[data-header] .hdr__home')).toHaveAccessibleName('Mann Patel, home');
        // The header lies over the page's scene, in that room's own colours, so its words must stand off what is behind
        // them. Read from the picture itself, against the colour the links are set in.
        await page.waitForTimeout(150);
        const strip = await page.screenshot({ clip: { x: 0, y: 0, width: viewport.width, height: 64 } });
        const { data, info } = await sharp(strip).greyscale().raw().toBuffer({ resolveWithObject: true });
        const behind = [...data].sort((a, b) => a - b)[Math.floor(data.length / 2)];
        const ink = await page.locator('[data-header] .hdr__home').evaluate((e) => getComputedStyle(e.closest('[data-header]')!).color.match(/\d+/g)!.slice(0, 3).map(Number));
        const words = 0.2126 * ink[0] + 0.7152 * ink[1] + 0.0722 * ink[2];
        expect(Math.abs(words - behind), `${path}: header words ${Math.round(words)} on ${behind} at ${info.width}px`).toBeGreaterThan(120);
      }
    }
  });

  // "Cut": the bar is not sticky, so nothing floats over the work (the brief: no floating strips covering the work). Index
  // questions may still stay beside their answers (sticky inside their own section, gate L1).
  // This replaces "the header stays on screen while scrolling" (docs/44-cut.md lists it for Mann to confirm).
  // "Pieces": the 3D view is fixed too, but behind the page (it takes no clicks), never over it. On Home the header stays,
  // with no ground of its own, because the whole page is one film; every other page's scrolls away.
  test('the header scrolls away with the page; nothing is fixed over the work', async ({ page }) => {
    await page.goto('/services/');
    await page.mouse.wheel(0, 3000);
    await page.waitForTimeout(400);
    const box = (await page.locator('[data-header]').boundingBox())!;
    expect(box.y + box.height).toBeLessThanOrEqual(0);
    const fixed = await page.evaluate(() =>
      [...document.querySelectorAll('body *')]
        // checkVisibility(): the closed menu's panel is fixed too, but not shown.
        .filter((e) => getComputedStyle(e).position === 'fixed' && e.checkVisibility() && !e.closest('[data-consent], .skip-link, [data-film-view]'))
        .map((e) => e.className || e.tagName),
    );
    expect(fixed).toEqual([]);
  });

  test('skip link moves focus to main content', async ({ page }) => {
    await page.goto('/');
    await page.keyboard.press('Tab');
    const skip = page.getByRole('link', { name: 'Skip to content' });
    await expect(skip).toBeFocused();
    await page.keyboard.press('Enter');
    await expect(page.locator('#main')).toBeFocused();
  });

  test('stand-alone links that wrap are underlined under each line, never through the text (18 Nov 2026)', async ({ page }) => {
    await page.setViewportSize({ width: 375, height: 812 });
    await page.goto('/work/nest-and-rest-cleaning/');
    const links = page.locator('a.link.link--tap');
    expect(await links.count()).toBeGreaterThan(0);
    for (const link of await links.all()) {
      const style = await link.evaluate((a) => {
        const cs = getComputedStyle(a);
        return { line: cs.textDecorationLine, image: cs.backgroundImage };
      });
      // The underline follows the text (a text decoration), not a background drawn once across the 44px box.
      expect(style.line).toBe('underline');
      expect(style.image).toBe('none');
    }
  });

});

test.describe('home interactions', () => {
  // Round 12 "Plain" (10 Dec 2026): Mann's photo signs the hero. Round 14 "Live" (Mann: "add this image in the home
  // page"): the photo was the hero's stage, large, with three moments from the work around it.
  // Round 15 "Day and night" (11 Dec 2026, docs/35-day-and-night.md): a round photo inside the headline,
  // beside his name (decoration: the headline says the name), and the work follows as cards. The halftone print, the
  // agent graph and the old framed portrait stay gone.
  // Dec 2026 (Mann: remove the round photo from the headline; show a profile photo like the story's, to earn trust):
  // the headline is text only, and a framed print of Mann follows the opening with a line saying who does the work.
  // "Cut" (21 Dec 2026): the brief's opening sets the portrait beside the name (a cut edge on its frame), so the
  // photo moved from the framed print after the opening into it. The headline itself is still text only.
  test('Home: the headline is words only; Mann’s portrait is built in bricks at the scene about him', async ({ page }) => {
    // "Pieces" (22 Dec 2026): the photograph is the picture of that scene (and the live bricks take their colours from it).
    for (const [w, h] of [[390, 844], [1440, 900]]) {
      await page.setViewportSize({ width: w, height: h });
      await page.goto('/?pieces=still');
      await expect(page.locator('#hero-title img')).toHaveCount(0);
      await expect(page.locator('#hero-title :is(a, button)')).toHaveCount(0);
      await expect(page.locator('#me h2')).toHaveText('Hi, I’m Mann.');
      const wall = page.locator('#me .scene__still img');
      await wall.scrollIntoViewIfNeeded();
      await expect.poll(() => wall.evaluate((i: HTMLImageElement) => i.naturalWidth)).toBeGreaterThan(400);
      await expect(page.locator('#me a[href="/about/"]')).toBeVisible();
      expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth), `${w}px sideways scroll`).toBe(true);
    }
    await expect(page.locator('[data-agent-graph], [data-ag-toggle], [data-tune], [data-signal-sculpture], [data-hero-portrait], .hp__print, .meet__print, .stage, .moment')).toHaveCount(0);
  });

  // Round 13 "Proof" (docs/33-proof-redesign.md §4): the signature interaction. "See the full screen" pulls the crop of
  // Samp's booking button back to the whole phone screen with its corner held still (from 64em); the caption says what
  // shows; "Close up" returns and stays where it was pressed (on phones the band grows away from it). The project link
  // is separate from the demo.
  test('the proof: "See the full screen" and "Close up" switch the crop, hold the corner and stay under the pointer', async ({ browser }) => {
    // Round 15 "Day and night" (11 Dec 2026, docs/35-day-and-night.md): the demo is on Samp's case study only.
    for (const [width, height, path] of [[1440, 900, '/work/samp-hair-spa/'], [390, 844, '/work/samp-hair-spa/']] as const) {
      for (const reducedMotion of ['no-preference', 'reduce'] as const) {
        const ctx = await browser.newContext({ viewport: { width, height }, reducedMotion });
        const page = await ctx.newPage();
        await page.goto(path);
        await openFolds(page);
        const fig = page.locator('.proof').first();
        const full = fig.getByRole('button', { name: 'See the full screen' });
        const close = fig.getByRole('button', { name: 'Close up' });
        await full.scrollIntoViewIfNeeded();
        // Round 14 "Live": on Home the phone rises with the scroll (src/styles/live.css), and scroll-linked motion is
        // drawn on the next frame, so the corner is read once two frames have passed (no one can press sooner).
        await page.evaluate(() => new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r))));
        const at = async () =>
          fig.evaluate((f) => {
            const c = f.querySelector('.proof__corner')!.getBoundingClientRect();
            const b = f.querySelector('.proof__ctrl')!.getBoundingClientRect();
            return { corner: [Math.round(c.left), Math.round(c.top + scrollY)], ctrl: [Math.round(b.top), Math.round(b.bottom)], url: location.pathname };
          });
        const before = await at();
        await expect(close).toHaveAttribute('aria-pressed', 'true');
        const said = await fig.locator('[data-said]').innerText();
        await full.click();
        await expect(fig).toHaveAttribute('data-state', 'full');
        await expect(full).toHaveAttribute('aria-pressed', 'true');
        await expect(fig.locator('[data-said]')).not.toHaveText(said);
        await page.waitForTimeout(800);
        const after = await at();
        const tag = `${path} at ${width}px, ${reducedMotion}`;
        expect(after.url, tag).toBe(path);
        if (width >= 1024) expect(after.corner, `${tag}: the held corner`).toEqual(before.corner);
        expect(after.ctrl, `${tag}: the buttons did not move`).toEqual(before.ctrl);
        expect(after.ctrl[1], `${tag}: "Close up" on screen`).toBeLessThanOrEqual(height);
        if (reducedMotion === 'reduce') expect(await page.evaluate(() => document.getAnimations().filter((a) => a.playState === 'running').length), tag).toBe(0);
        await close.click();
        await expect(fig).toHaveAttribute('data-state', 'detail');
        await expect(fig.locator('[data-said]')).toHaveText(said);
        await ctx.close();
      }
    }
    // The project link does not depend on the demo. Round 15: Home's card for Samp links the case study, and Home has no
    // demo of its own.
    const page = await browser.newPage();
    await page.goto('/');
    await expect(page.locator('#samp h2')).toHaveText('Samp Hair & Spa');
    await expect(page.locator('#samp a[href="/work/samp-hair-spa/"]')).toHaveCount(1);
    await expect(page.locator('main .proof')).toHaveCount(0);
    await page.close();
  });

  test('reduced motion and no JavaScript: the opening and the projects show, still', async ({ browser }) => {
    for (const opts of [{ reducedMotion: 'reduce' as const }, { javaScriptEnabled: false }]) {
      const ctx = await browser.newContext({ ...opts, viewport: { width: 390, height: 844 } });
      const page = await ctx.newPage();
      await page.goto('/');
      // "Pieces" (22 Dec 2026): every scene has its own still picture, the first one with the page.
      await expect(page.locator('#hero .scene__still img')).toBeVisible();
      await expect(page.locator('main .scene__still img')).toHaveCount(11);
      for (const sel of ['#hero-title', '#hero .scene__still', '#work .scene__copy'])
        expect(await page.locator(sel).first().evaluate((e) => getComputedStyle(e).animationName), `${sel} ${JSON.stringify(opts)}`).toBe('none');
      await ctx.close();
    }
  });

  // Round 12 "Plain": "What do you do?" names the three core services in plain words, each linking to its page. Round
  // 14 "Live": in the order a customer meets them (get found, get chosen, get booked).
  // Round 15 "Day and night" (11 Dec 2026, docs/35-day-and-night.md): "What I do", three columns with an
  // icon each, and each service's price under it (the price list left Home for /pricing/).
  // "Cut" (21 Dec 2026): the brief's Home lists the five services by name only, under "Services", each linking to its
  // page, with "Pricing" beside the heading. "Move … prices … to appropriate linked pages": the prices are on
  // /pricing/ and /services/, and Home's structured data carries no offers (scripts/seo-check.mjs).
  test('Home names the five services, links each to its page, and leaves the prices to /pricing/', async ({ page }) => {
    await page.goto('/');
    const what = page.locator('#what');
    // "Pieces" (22 Dec 2026): five names, and the bricks build a shape for each.
    await expect(what.getByRole('heading', { level: 2 })).toHaveText('Services');
    const links = what.locator('.things__a');
    expect(await links.evaluateAll((els) => els.map((e) => [e.getAttribute('href'), (e.firstChild?.textContent ?? '').trim()]))).toEqual([
      ['/services/web-design/', 'Website Design & Redesign'],
      ['/services/enquiry-follow-up/', 'Websites That Book Appointments'],
      ['/services/ai-search-optimization/', 'AEO, GEO & SEO'],
      ['/services/local-visibility/', 'ChatGPT & Google Business Profiles'],
      ['/services/ai-receptionist/', 'AI Receptionist'],
    ]);
    await expect(what.getByRole('link', { name: 'Prices', exact: true })).toHaveAttribute('href', '/pricing/');
    // Case studies link to the service they are evidence for.
    await page.goto('/work/nest-and-rest-cleaning/');
    await expect(page.locator('main a[href="/services/web-design/"]').first()).toBeAttached();
  });

  // Round 15: each core service's price was said once on Home, in "What I do".
  // "Cut" (21 Dec 2026): none on Home now (the brief moves prices off it); /pricing/ and /services/ give each one, in
  // Canadian dollars plus tax.
  test('prices: none on Home; /pricing/ and /services/ give each one in Canadian dollars plus tax', async ({ page }) => {
    await page.goto('/');
    expect(((await page.locator('main').textContent()) ?? '').match(/\$\d/g)).toBeNull();
    await expect(page.locator('#prices, #summary')).toHaveCount(0);
    for (const path of ['/pricing/', '/services/']) {
      await page.goto(path);
      const text = (await page.locator('main').textContent()) ?? '';
      for (const price of ['$1,950', '$3,350', '$650', '$149']) expect(text, `${path} ${price}`).toContain(price);
      expect(text, path).toMatch(/Canadian dollars, plus tax|plus tax/);
    }
  });

  test('reduced motion: headings and reveals are visible immediately and the hero does not animate', async ({ browser }) => {
    const ctx = await browser.newContext({ reducedMotion: 'reduce' });
    const page = await ctx.newPage();
    await page.goto('/');
    expect(await page.locator('#hero-title').evaluate((e) => getComputedStyle(e).animationName)).toBe('none');
    expect(await page.evaluate(() => document.documentElement.classList.contains('js-motion'))).toBe(false);
    const hidden = await page.evaluate(() =>
      [...document.querySelectorAll('[data-reveal], main h2')]
        .filter((e) => getComputedStyle(e).opacity !== '1' || !/none|matrix\(1, 0, 0, 1, 0, 0\)/.test(getComputedStyle(e).transform))
        .map((e) => e.className),
    );
    expect(hidden).toEqual([]);
    await ctx.close();
  });

  // "Cut" (21 Dec 2026): + a landscape phone (the first column takes two of three there).
  for (const [w, h] of [[320, 568], [375, 667], [390, 844], [844, 390]]) {
    test(`phones: the menu fits on one ${w}x${h} screen, down to the email address`, async ({ page }) => {
      await page.setViewportSize({ width: w, height: h });
      await page.goto('/');
      await page.locator('[data-header] [data-menu] summary').click();
      const sheet = page.locator('[data-header] [data-menu-panel]');
      await expect(sheet).toBeVisible();
      await page.waitForTimeout(700);
      // "Cut" (21 Dec 2026): the panel scrolls on to the projects and services, but the main pages, the free check, the
      // email address and the phone number are all on its first screen.
      for (const name of ['Home', 'Work', 'Services', 'Pricing', 'About', 'Contact'])
        await expect(sheet.locator('.menu__big').getByRole('link', { name, exact: true })).toBeInViewport({ ratio: 1 });
      await expect(sheet.locator('.menu__reach .btn')).toBeInViewport({ ratio: 1 });
      await expect(sheet.locator('a[data-contact="email"]')).toBeInViewport({ ratio: 1 });
      await expect(sheet.locator('a[data-contact="phone"]')).toBeInViewport({ ratio: 1 });
    });
  }

  // Round 13 "Proof" and round 14 "Live" opened the phone page with the stage and the proof crop.
  // Round 15 "Day and night" (11 Dec 2026, docs/35-day-and-night.md): the headline (with Mann's face in it)
  // opens the page under the header; the header has no button at all (gate U2).
  // "Cut" (21 Dec 2026): the brief asks to "keep Contact visible on mobile", so Contact is a plain text link in the bar
  // (still no filled button there), beside the Menu; this reverses the 14 Nov 2026 choice (docs/44-cut.md).
  test('phones: the header keeps Contact as a link (no free-check button), and the opening comes first', async ({ page }) => {
    for (const [w, h] of [[360, 800], [390, 844]]) {
      await page.setViewportSize({ width: w, height: h });
      await page.goto('/');
      const contact = page.locator('[data-header]').getByRole('link', { name: 'Contact', exact: true });
      await expect(contact).toBeVisible();
      await expect(contact).toHaveAttribute('href', '/contact/');
      await expect(page.locator('[data-header] .hdr__bar .btn:visible')).toHaveCount(0);
      await expect(page.locator('[data-header] [data-menu] summary')).toBeVisible();
      await expect(page.locator('[data-header]').getByRole('link', { name: 'Work', exact: true })).toBeHidden();
      // Round 15 video pass (11 Dec 2026): the opening fills the first screen, with the headline and its button at its
      // foot under the light, so the headline is no longer right under the header. It is still the first thing in the
      // page, and all of it is on the first screen.
      await expect(page.locator('h1'), `${w}px`).toBeInViewport({ ratio: 1 });
      const first = await page.evaluate(() => {
        const h1 = document.getElementById('hero-title')!;
        const before = [...document.querySelectorAll('main *')].filter(
          (e) => e.compareDocumentPosition(h1) & Node.DOCUMENT_POSITION_FOLLOWING && !e.contains(h1) && (e as HTMLElement).innerText?.trim(),
        );
        return before.map((e) => e.className);
      });
      // "Pieces" (22 Dec 2026): the headline is the first thing said; the role line follows it.
      expect(first, `${w}px: nothing comes before the headline`).toEqual([]);
    }
  });

  test('small phones: the headline and the button fit on the first screen', async ({ page }) => {
    // 14 Nov 2026: Mann saw the first screen cut off on his phone; the service list now follows the buttons on phones.
    // Round 15 "Day and night": the hero has one button.
    for (const [w, h] of [[320, 568], [360, 640], [375, 667], [390, 844]]) {
      await page.setViewportSize({ width: w, height: h });
      await page.goto('/');
      await expect(page.locator('h1')).toBeInViewport({ ratio: 1 });
      await expect(page.locator('#hero').getByRole('link', { name: 'Get a free website check' })).toBeInViewport({ ratio: 1 });
      await noHorizontalOverflow(page);
    }
  });

  test('Home shows Mann once, in bricks; "Who will I work with?" is answered on Story', async ({ page }) => {
    // 22 Nov 2026 (Mann: the same photo showed twice on Home): one portrait per page.
    // "Pieces" (22 Dec 2026): it is the picture at #me, so there is no second, separate photo on Home. Who you work
    // with, and how, stay on Story (About), and the old links forward there.
    for (const [w, h] of [[390, 844], [820, 1180], [1440, 900]]) {
      await page.setViewportSize({ width: w, height: h });
      await page.goto('/');
      expect(await page.locator('main img[src*="mann-patel-"], main source[srcset*="mann-patel-"]').count(), `${w}px`).toBe(0);
      await expect(page.locator('#me .scene__still img')).toHaveCount(1);
      await expect(page.locator('#who, #how')).toHaveCount(0);
    }
    for (const [from, to] of [['who', '/about/'], ['how', '/about/#process']]) {
      await page.goto(`/#${from}`);
      await page.waitForURL((u) => u.pathname + u.hash === to);
    }
  });

  test('without JavaScript, the header links show and content is visible', async ({ browser }) => {
    const ctx = await browser.newContext({ javaScriptEnabled: false, viewport: { width: 390, height: 844 } });
    const page = await ctx.newPage();
    await page.goto('/');
    // "Cut" (21 Dec 2026): Contact stays in the bar, and the menu is a <details> disclosure, so it still opens without a
    // script, with the site index (Home's footer is the brief's short close).
    await expect(page.locator('[data-header]').getByRole('link', { name: 'Contact', exact: true })).toBeVisible();
    await expect(page.locator('[data-header] [data-menu] summary')).toBeVisible();
    await page.locator('[data-header] [data-menu] summary').click();
    await expect(page.locator('[data-menu-panel] a[href="/services/"]').first()).toBeVisible();
    await page.locator('[data-header] [data-menu] summary').click();
    // "Pieces" (22 Dec 2026): every scene's picture and words show without a script; the name form, which needs one,
    // is not offered.
    await expect(page.locator('#hero .scene__still img')).toBeVisible();
    await page.locator('#work').scrollIntoViewIfNeeded();
    await expect(page.locator('#work .scene__still img')).toBeVisible();
    await expect(page.locator('#work a')).toBeVisible();
    await expect(page.locator('[data-yours]')).toBeHidden();
    // Without JavaScript the proof on Samp's case study shows its readable crop, and its two buttons (which need a
    // script) are not offered.
    await page.goto('/work/samp-hair-spa/');
    await page.locator('#choice summary').click();
    await page.locator('.proof').first().scrollIntoViewIfNeeded();
    await expect(page.locator('.proof__window').first()).toBeVisible();
    await expect(page.locator('.proof__ctrl').first()).toBeHidden();
    await ctx.close();
  });
});

test.describe('phones: short pages', () => {
  // Screens of 390 × 844. Budgets keep the phone layout from growing back into a long scroll.
  // Case studies: 7 since round 7 added the at-a-glance summary and the tested-behaviour evidence.
  // Round 10 (competitor audit, which judges sections by usefulness rather than length) added the
  // labelled walkthrough to Home, package boundaries to Services and the professional intro to About.
  const BUDGET: Record<string, number> = {
    // 10 Nov 2026 (growth report): the explained process strip on Home, the three named services
    // at the top of Services, the repair option, the AI search check, the scoped follow-up options
    // with a sample test log, and "Offered as" links on case studies each add part of a screen.
    // 14 Nov 2026: Home swaps the walkthrough for the price list; Pricing gains a fifth offer
    // (Website Fix) and a worked salon example.
    // D9 (design upgrade, 17 Nov 2026; applied in Phase 3 with gate S4, Mann's choice): 11 screens, was 13.5. The slimmer
    // hero (Phase 2) and the service and promise bentos as swipe rails on phones (Phase 3) make the room.
    // 19 Nov 2026 (answer extractability): + the "at a glance" summary and self-contained section intros (11.67). Was 11.
    // 22 Nov 2026 (upgrade report R1.1): the summary is gone and Home shows three questions (10.8 measured): 11 again.
    // Round 15 "Day and night" (11 Dec 2026): the portfolio Home (hero, work cards, areas, three services, details,
    // three questions) measures 7.94: 9, so it can't grow back.
    // 19 Dec 2026 (inbound system, bookingUrl set): "Book a 15-minute call" joins the footer's close, one button row
    // (8.98 before, 9.04 after). Was 9.
    // SEO audit, 20 Dec 2026: + the line under the H1, the line on who you'd work with, one dated fact under each project,
    // the links to the pages for a trade, and those two pages in the footer (9.61 measured; the call link beside the
    // free check sits inside the hero's first-screen height and adds nothing). Was 9.25.
    // "Pieces" (22 Dec 2026): Home is eleven scenes of a few words, a screen each. (On the other pages the answers are
    // folded, so their limits below follow them down.)
    '/': 14.5,
    // 14 Nov 2026 (SEO audit Phase 2): /services/ is a short overview now; each service's details moved
    // to its service page as closed "Service by service" accordions (plus the redesign section on web design).
    // "Pieces": each of the five services is a scene of its own; 91 words on the page. 9.44 measured. Was 9.
    '/services/': 9.6,
    // plus industry, location and result under each project (SEO audit Phase 2).
    // Round 12 "Plain" (10 Dec 2026): each project shows its screens, the problem in one line and four plain facts, and
    // every footer starts with "How do we start?" (5.98 measured). Was 4.75.
    // "Pieces": each project is a scene of its own. 6.82 measured. Was 6.25.
    '/work/': 7,
    // + "For your trade: Websites for cleaning companies / salons and spas" under "Offered as" (SEO audit Phase 3).
    // Round 12 "Plain" (10 Dec 2026): + "How do we start?" at the top of every footer (7.55 measured). Was 7.5.
    // Round 13 "Proof" (10 Dec 2026, the brief's case openers): every case opens with the customer's question, a
    // magnified detail and the design-choice sentence (about 0.6 screens at 390). Samp adds the three-step path to a
    // booking request (a swipe row, about 1.2 screens). Measured 8.07 and 9.32. Were 7.75.
    // 19 Dec 2026 (inbound system, bookingUrl set): + "Book a 15-minute call" in the footer's close (8.24 before, 8.31
    // after). Was 8.25.
    // "Cut" (21 Dec 2026, docs/44-cut.md): + the hands-on price builder the brief asks for (#try, about 1.3 screens at
    // 390), while the footer is about 340px shorter (1195 against 1537). 9.30 measured. Was 8.5.
    // "Pieces": the answers are folded. 3.80 measured. Was 10.5.
    '/work/nest-and-rest-cleaning/': 4,
    // Round 16 (12 Dec 2026, docs/36-calculator-and-samp-demo.md): + the hands-on booking card, one phone-sized panel
    // (about a screen; 10.31 measured). Was 9.5. /pricing/ gains the calculator and measures 15.25, inside its 16.
    // "Pieces": the answers are folded. 3.80 measured. Was 11.5.
    '/work/samp-hair-spa/': 4,
    // 14 Nov 2026 (SEO audit): "Based in Scarborough…" stays visible in the phone footer (+1 line on every page).
    // + the five-step process with your part and mine, moved from the old /services/ (SEO audit Phase 2).
    // 16 Nov 2026 (competitor gap work): + "Find me elsewhere", the profiles that are set.
    // 9 Dec 2026 (Mann's request): + the liquid-metal mark under "Where I’m going" (about 0.3 screens at 390; 9.61).
    // Round 12 "Plain" (10 Dec 2026): the same content as questions and answers, plus "How do we start?" in the
    // footer (9.88 measured). Was 9.75.
    // Round 15 "Day and night": the photo stack beside the introduction and the footer's close (availability, the email
    // in a box, the ways to start) measure 10.26. Was 10.25.
    // "Pieces": the answers are folded. 4.67 measured. Was 10.5.
    '/about/': 4.9,
    // 2 Dec 2026 (SEO audit, Mann's call): 3.98 screens before this round (already over 3.75 in CI), 4.00 with the
    // "I work in English, Gujarati and Hindi." line in the "Prefer to talk?" card. Was 3.75.
    // Round 15 "Day and night": + "Currently taking new projects in Toronto and the GTA" under the heading (4.34
    // measured). Was 4.25.
    // "Cut" (21 Dec 2026): the page itself is the same height (2615 against 2626); the footer's index now appears here as
    // on every page (+62px). 4.53 measured. Was 4.5.
    '/contact/': 5.4,
    // "Pieces": the answers are folded. 4.91 measured. Was 15.
    '/services/web-design/': 5.1, // plus the Website Fix package, the redesign section and its services
    // 16 Nov 2026 (Website Playbook): footer links at least 44 × 44px make the phone footer about 70px taller.
    // SEO audit, 20 Dec 2026: + "Review management", its own section with an anchor the other pages link to (about 0.7
    // screens), and the two pages for a trade in every footer (0.07). 12.80 measured. Was 12.5.
    // "Pieces": the answers are folded. 4.88 measured. Was 13.
    '/services/local-visibility/': 5.1,
    // 19 Nov 2026 (SEO report follow-up): + the missed-call calculator (about 1.35 screens at 390), the line on what
    // the extra over the Website package buys, and in previews the draft after-hours study's guide link. Was 14.
    // "Pieces": the answers are folded. 5.08 measured. Was 16.2.
    '/services/enquiry-follow-up/': 5.3,
    // 14 Nov 2026 (SEO audit): the intro names Toronto and the GTA, one more line on a phone.
    // 16 Nov 2026 (competitor gap work): + "Which package fits?" (previews also list the draft area pages in the footer).
    // "Pieces": the answers are folded. 9.77 measured. Was 16.
    '/pricing/': 10,
  };
  // The questions as a visitor finds them: shut (tests/e2e/open.ts opens them for every other test).
  test.describe('page length', () => {
    test.use({ folds: 'shut' });
    for (const [path, max] of Object.entries(BUDGET)) {
      test(`${path} stays under ${max} phone screens`, async ({ page }) => {
        await page.setViewportSize({ width: 390, height: 844 });
        await page.goto(path);
        await revealAll(page);
        const screens = await page.evaluate(() => document.documentElement.scrollHeight / innerHeight);
        expect(screens).toBeLessThanOrEqual(max);
      });
    }
  });

  for (const path of ['/', '/services/', '/about/', '/work/nest-and-rest-cleaning/']) {
    test(`${path} passes axe at phone width, and swipe rows can be reached by keyboard`, async ({ page }) => {
      await page.setViewportSize({ width: 390, height: 844 });
      await page.goto(path);
      await revealAll(page);
      await page.waitForTimeout(1300);
      const axe = await new AxeBuilder({ page } as unknown as ConstructorParameters<typeof AxeBuilder>[0])
        .withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa'])
        .analyze();
      const summary = axe.violations.map((v) => `${v.id} (${v.impact}): ${v.nodes.length} × ${v.nodes[0]?.target.join(' ')}`);
      expect(summary, summary.join('\n')).toEqual([]);
      const unreachable = await page.evaluate(() =>
        [...document.querySelectorAll<HTMLElement>('[data-rail]')]
          .filter((r) => r.scrollWidth > r.clientWidth + 1)
          .filter((r) => r.tabIndex < 0 && !r.querySelector('a, button, input, select, textarea, summary'))
          .map((r) => r.className),
      );
      expect(unreachable).toEqual([]);
    });
  }

  test('all three projects are in the normal reading order on phones (no sideways swipe), with honest labels', async ({ page }) => {
    for (const width of [360, 390]) {
      await page.setViewportSize({ width, height: 844 });
      await page.goto('/');
      // Round 12 "Plain" (10 Dec 2026): the projects are rows, one under the other, each linking to its case study.
      // "Pieces" (22 Dec 2026): three scenes, one after the other, in the brief's order and in plain words: Krish (a
      // client), Nest & Rest (Mann's own business) and Samp (a design preview, so never shown as a live client site).
      const scenes = page.locator('main .project');
      await expect(scenes).toHaveCount(3);
      const boxes = await scenes.evaluateAll((els) => els.map((e) => e.getBoundingClientRect()).map((r) => ({ left: r.left, right: r.right, top: r.top })));
      for (const b of boxes) {
        expect(b.left).toBeGreaterThanOrEqual(0);
        expect(b.right).toBeLessThanOrEqual(width);
      }
      expect(boxes[1].top).toBeGreaterThan(boxes[0].top);
      expect(boxes[2].top).toBeGreaterThan(boxes[1].top);
      await expect(page.locator('main [data-rail]')).toHaveCount(0);
      for (const [i, name, label, href] of [
        [0, 'Krish Consultancy', 'My client', '/work/krish-consultancy/'],
        [1, 'Nest & Rest Cleaning', 'My own business', '/work/nest-and-rest-cleaning/'],
        [2, 'Samp Hair & Spa', 'A design preview', '/work/samp-hair-spa/'],
      ] as const) {
        await expect(scenes.nth(i).getByRole('heading', { level: 2 })).toHaveText(name);
        await expect(scenes.nth(i)).toContainText(label);
        await expect(scenes.nth(i).locator(`a[href="${href}"]`)).toHaveCount(1);
      }
      // No project on Home claims more than it is: Samp is not called live or a client launch.
      await expect(scenes.nth(2)).not.toContainText(/\blive\b|launched/i);
      await noHorizontalOverflow(page);
    }
  });

  test('card rows elsewhere still swipe sideways with dots, without the page scrolling sideways', async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 844 });
    // Round 12 "Plain" (10 Dec 2026): About reads top to bottom now; the case studies keep their swipe rows.
    await page.goto('/work/nest-and-rest-cleaning/');
    const rail = page.locator('[data-rail]').first();
    const { scrollW, clientW, display } = await rail.evaluate((el) => ({
      scrollW: el.scrollWidth,
      clientW: el.clientWidth,
      display: getComputedStyle(el).display,
    }));
    expect(display).toBe('flex');
    expect(scrollW).toBeGreaterThan(clientW);
    const dots = page.locator('.rail-dots').first().locator('i');
    await rail.evaluate((el) => el.scrollTo({ left: el.scrollWidth, behavior: 'instant' }));
    await expect(dots.last()).toHaveClass(/is-on/);
    await noHorizontalOverflow(page);
  });

  // SEO audit Phase 2 (14 Nov 2026): the long question list on /services/ was split up, each question in one
  // place. Every FAQPage in structured data lists exactly the questions the page shows.
  test('FAQ structured data matches the questions each page shows', async ({ page }) => {
    // "Cut" (21 Dec 2026): Home has no questions now, so it has no FAQPage either (checked below).
    for (const path of ['/services/', '/pricing/', '/services/web-design/', '/services/local-visibility/', '/services/enquiry-follow-up/', '/websites-for-cleaning-companies/', '/websites-for-salons-and-spas/', '/web-design-scarborough/', '/services/website-care/', '/services/ai-search-optimization/']) {
      await page.goto(path);
      const blocks = await page.$$eval('script[type="application/ld+json"]', (s) => s.map((x) => JSON.parse(x.textContent || '{}')));
      const faq = blocks.find((b) => b['@type'] === 'FAQPage');
      expect(faq, path).toBeTruthy();
      const inSchema = faq.mainEntity.map((q: { name: string }) => q.name).sort();
      // Round 12 "Plain" (10 Dec 2026): a page with one such question asks it as a section heading ("Where do you work?"
      // on /services/); the package details on /pricing/ are accordions too, but not questions.
      // Polled: a fold is still opening for a moment after the page loads, and what is inside has no text until it moves.
      const shown = async () => {
        const asked = (await page.locator('main details.acc:not(.svc):not(.pkg__more) > summary > .acc__q').allInnerTexts()).map((t) => t.trim());
        const headings = (await page.locator('main .ix__q').allInnerTexts()).map((t) => t.trim()).filter((t) => inSchema.includes(t));
        return [...asked, ...headings].sort();
      };
      await expect.poll(shown, { message: path }).toEqual(inSchema);
    }
    await page.goto('/');
    const home = await page.$$eval('script[type="application/ld+json"]', (s) => s.map((x) => JSON.parse(x.textContent || '{}')['@type']));
    expect(home).not.toContain('FAQPage');
    await expect(page.locator('main details.acc')).toHaveCount(0);
  });

  // "Pieces" (22 Dec 2026): the page is the project's screen and its name; the whole story, the decisions and the checks
  // are each folded under a question, on every screen size (they used to be cut short on phones only).
  test('a case study shows the work first; the story, the checks and their limits are one tap away', async ({ browser }) => {
    for (const width of [390, 1440]) {
      const page = await browser.newPage({ viewport: { width, height: 844 } });
      await page.goto('/work/nest-and-rest-cleaning/');
      const prose = page.locator('#cs-story'), tests = page.locator('#cs-tests');
      await expect(prose).toBeHidden();
      await page.locator('#story > summary, #story > details > summary').first().click();
      await expect(prose.getByRole('heading', { name: 'Results' })).toBeVisible();
      await expect(tests).toBeHidden();
      await page.locator('#tested > summary, #tested > details > summary').first().click();
      await expect(tests.getByRole('heading', { name: 'Limitations' })).toBeVisible();
      await page.close();
    }
  });
});

// SEO audit Phase 3 (14 Nov 2026, docs/seo/PLAN.md): industry pages, the Scarborough page and the guides.
// Previews build the drafts (Scarborough, guides) so they can be reviewed; production leaves them out, which
// scripts/seo-check.mjs checks on the production build.
test.describe('new pages (SEO audit Phase 3)', () => {
  const ld = (page: Page) =>
    page.$$eval('script[type="application/ld+json"]', (s) => s.map((x) => JSON.parse(x.textContent || '{}')));
  /** True if `a` comes before `b` in the page. */
  const before = (page: Page, a: string, b: string) =>
    page.evaluate(([a, b]) => Boolean(document.querySelector(a)!.compareDocumentPosition(document.querySelector(b)!) & Node.DOCUMENT_POSITION_FOLLOWING), [a, b]);
  const lastSectionId = (page: Page) => page.evaluate(() => document.querySelector('main')?.lastElementChild?.id);

  const INDUSTRY: [string, string, string[], [string, string][]][] = [
    ['/websites-for-cleaning-companies/', 'nest-and-rest-cleaning', ['My own business', NEST_STATUS, 'Business opens summer 2027'], [['Website', '$1,950'], ['Google Listing Setup', '$650']]],
    // "Cut" (21 Dec 2026): Samp is labelled a design preview, online for review and not launched (the brief).
    ['/websites-for-salons-and-spas/', 'samp-hair-spa', ['Design preview', 'not launched'], [['Website + Booking', '$3,350'], ['Website', '$1,950']]],
  ];
  for (const [path, study, labels, pkgs] of INDUSTRY) {
    test(`${path} leads with its case study, honestly labelled, then the package that fits`, async ({ page }) => {
      await page.goto(path);
      // The case study is the first section after "Is this for me?", with its honest labels and a link to it.
      expect(await page.evaluate(() => Boolean(document.querySelector('main #fit + section')?.querySelector('[data-case-study]')))).toBe(true);
      const caseStudy = page.locator('[data-case-study]');
      await expect(caseStudy.locator(`a[href="/work/${study}/"]`).first()).toBeAttached();
      for (const label of labels) await expect(caseStudy).toContainText(label);
      // Then the packages, the one that fits first, with the published prices (round 12: as price rows).
      expect(await before(page, '[data-case-study]', '[data-packages]')).toBe(true);
      const cards = page.locator('#packages .row');
      await expect(cards).toHaveCount(pkgs.length);
      for (const [i, [name, price]] of pkgs.entries()) {
        await expect(cards.nth(i).locator('.row__name')).toHaveText(name);
        await expect(cards.nth(i).locator('[data-price]')).toHaveText(price);
      }
      // Every new page ends with the free check.
      expect(await lastSectionId(page)).toBe('check');
      // A Service sold by the business, priced as the page shows it.
      const svc = (await ld(page)).find((b) => b['@type'] === 'Service');
      expect(svc.provider['@id']).toMatch(/#business$/);
      expect(svc.offers.map((o: { name: string }) => o.name)).toEqual(pkgs.map(([name]) => name));
      await noHorizontalOverflow(page);
    });
  }

  test('the new pages are linked in and out', async ({ page }) => {
    const LINKS: [string, string[]][] = [
      ['/services/web-design/', ['/websites-for-cleaning-companies/', '/websites-for-salons-and-spas/']],
      ['/services/enquiry-follow-up/', ['/websites-for-salons-and-spas/']],
      // SEO audit, 13 Dec 2026: /services/ also leads to the guides ("Also" list).
      ['/services/', ['/websites-for-cleaning-companies/', '/websites-for-salons-and-spas/', '/guides/']],
      ['/work/', ['/websites-for-cleaning-companies/', '/websites-for-salons-and-spas/']],
      ['/work/nest-and-rest-cleaning/', ['/websites-for-cleaning-companies/']],
      ['/work/samp-hair-spa/', ['/websites-for-salons-and-spas/']],
      ['/websites-for-cleaning-companies/', ['/work/nest-and-rest-cleaning/', '/services/web-design/', '/services/local-visibility/', '/pricing/', '/websites-for-salons-and-spas/']],
      ['/websites-for-salons-and-spas/', ['/work/samp-hair-spa/', '/services/web-design/', '/services/enquiry-follow-up/', '/pricing/', '/websites-for-cleaning-companies/']],
      ['/web-design-scarborough/', ['/work/samp-hair-spa/', '/work/nest-and-rest-cleaning/', '/services/web-design/', '/services/local-visibility/', '/services/enquiry-follow-up/', '/pricing/']],
    ];
    for (const [from, targets] of LINKS) {
      await page.goto(from);
      for (const to of targets) await expect(page.locator(`main a[href="${to}"]`).first(), `${from} → ${to}`).toBeAttached();
    }
  });

  test('Scarborough: real local proof and the Google Business Profile; a marked draft until the neighbourhoods are supplied', async ({ page }) => {
    await page.goto('/web-design-scarborough/');
    if (SCARBOROUGH_DRAFT) {
      await expect(page.locator('[data-draft]')).toBeVisible();
      await expect(page.locator('[data-neighbourhoods] [data-confirm]')).toContainText('neighbourhoods');
    } else {
      await expect(page.locator('[data-draft]')).toHaveCount(0);
      await expect(page.locator('[data-neighbourhoods] [data-confirm]')).toHaveCount(0);
      // SEO audit, 20 Dec 2026: a few plain sentences on where in Scarborough replace the list of 34 names (it read as
      // keyword stuffing), so this checks the sentences, not list items (changed on purpose).
      await expect(page.locator('#ar-areas h2')).toHaveText('Where in Scarborough?');
      await expect(page.locator('[data-neighbourhoods] li')).toHaveCount(0);
      const lines = await page.locator('[data-local] p').allInnerTexts();
      expect(lines.length).toBeGreaterThanOrEqual(2);
      expect(lines.length).toBeLessThanOrEqual(3);
      await expect(page.locator('[data-local]')).toContainText('Painted Post Drive');
    }
    await expect(page.locator('main a[href="https://maps.app.goo.gl/dYccTa9jQJczpeac6"]').first()).toBeAttached();
    await expect(page.locator('main')).toContainText('Samp Hair & Spa');
    await expect(page.locator('main')).toContainText('web designer based in Scarborough, Ontario');
    // The full business node, city-level address only.
    const biz = (await ld(page)).find((b) => b['@type'] === 'ProfessionalService');
    expect(biz.telephone).toBe('+1-647-978-6903');
    expect(biz.address.addressLocality).toBe('Scarborough');
    expect(await lastSectionId(page)).toBe('check');
    // While the page is visible, the "Based in Scarborough" lines on service pages point to it, and the footer lists it
    // once, under Areas (round 12: the footer's "Based in" line is plain text, so the link is not repeated).
    await page.goto('/services/web-design/');
    await expect(page.locator('[data-local] a[href="/web-design-scarborough/"]')).toBeAttached();
    await expect(page.locator('footer a[href="/web-design-scarborough/"]')).toBeAttached();
  });

  // SEO audit, 13 Dec 2026: under the prices, what the website price covers (the Website package's price and boundary
  // from src/data/packages.ts), and the cost guide, on both published area pages.
  test('area pages say what the website price covers and link the cost guide', async ({ page }) => {
    for (const path of ['/web-design-scarborough/', '/web-design-north-york/']) {
      await page.goto(path);
      const prices = page.locator('#ar-prices');
      await expect(prices.locator('[data-site-covers]'), path).toHaveText(
        'What the $1,950 Website covers: up to five pages, one enquiry path, your own text and photos, two rounds of revisions.',
      );
      await expect(prices.locator('a[href="/guides/how-much-does-a-website-cost-in-toronto/"]'), path).toHaveText(
        'What a website costs in Toronto, and why',
      );
      // The sentence sits under the price rows, in the same block.
      expect(await prices.locator('.rows + [data-site-covers]').count(), path).toBe(1);
    }
  });

  test('guides: an index, BlogPosting data by Mann, the cost and Business Profile cluster, outlines marked', async ({ page }) => {
    await page.goto('/guides/');
    for (const g of GUIDES) await expect(page.locator(`main a[href="/guides/${g}/"]`).first()).toBeAttached();
    expect(await lastSectionId(page)).toBe('check');

    // Every guide: a draft note while it's a draft ("Outline" for outlines); once published, a date instead.
    for (const g of GUIDES) {
      await page.goto(`/guides/${g}/`);
      const article = (await ld(page)).find((b) => b['@type'] === 'BlogPosting');
      expect(article.author['@id'], g).toMatch(/#person$/);
      // SEO audit, 13 Dec 2026: the author reference says where to read about Mann (/about/), once the build has a site
      // address (previews have none).
      if (article.author.url !== undefined) expect(article.author.url, g).toMatch(/\/about\/$/);
      if (guideIsDraft(g)) {
        await expect(page.locator('[data-draft]'), g).toContainText(guideIsOutline(g) ? 'Outline' : 'Draft');
        expect(article.datePublished, g).toBeUndefined();
      } else {
        await expect(page.locator('[data-draft]'), g).toHaveCount(0);
        expect(article.datePublished, g).toMatch(/^\d{4}-\d{2}-\d{2}$/);
        await expect(page.locator(`main time[datetime="${article.datePublished}"]`), g).toBeAttached();
      }
    }

    await page.goto(`/guides/${GUIDES[0]}/`);
    const article = (await ld(page)).find((b) => b['@type'] === 'BlogPosting');
    expect(article.headline).toBe((await page.locator('h1').innerText()).replace(/\s+/g, ' ').trim());
    for (const to of ['/pricing/', '/services/web-design/', `/guides/${GUIDES[1]}/`, '/contact/?package=check-up#check'])
      await expect(page.locator(`main a[href="${to}"]`).first(), to).toBeAttached();
    expect(await lastSectionId(page)).toBe('check');

    await page.goto(`/guides/${GUIDES[1]}/`);
    for (const to of ['/pricing/', '/services/local-visibility/', `/guides/${GUIDES[0]}/`])
      await expect(page.locator(`main a[href="${to}"]`).first(), to).toBeAttached();

    // Service pages and /pricing/ point to their guides, and the footer to the index, while any are visible.
    await page.goto('/services/web-design/');
    await expect(page.locator(`main a[href="/guides/${GUIDES[0]}/"]`)).toBeAttached();
    await expect(page.locator('footer a[href="/guides/"]')).toBeAttached();
    await page.goto('/pricing/');
    await expect(page.locator(`main a[href="/guides/${GUIDES[0]}/"]`)).toBeAttached();
  });
});

// SEO audit Phase 4 (14 Nov 2026, Mann chose these two): Website Care and AI search optimization, each on a page
// of its own, built by the service page template. They sell existing packages only.
test.describe('more service pages (SEO audit Phase 4)', () => {
  const PAGES4: [string, string, string][] = [
    ['/services/website-care/', 'Website Care', '$149 a month'],
    ['/services/ai-search-optimization/', 'Google Listing Setup', '$650'],
  ];
  for (const [path, pkg, price] of PAGES4) {
    test(`${path}: its package and published price, no copy of another page's details, ends with the free check`, async ({ page }) => {
      await page.goto(path);
      // Round 12 "Plain" (10 Dec 2026): the package is a price row under "What does it cost?".
      const cards = page.locator('#offer .row');
      await expect(cards).toHaveCount(1);
      await expect(cards.first().locator('.row__name')).toHaveText(pkg);
      await expect(cards.first().locator('[data-price]')).toHaveText(price);
      // The "Service by service" details belong to the three main service pages only.
      await expect(page.locator('#details')).toHaveCount(0);
      expect(await page.evaluate(() => document.querySelector('main')?.lastElementChild?.id)).toBe('check');
      // Every sample is labelled as fictional.
      const badges = await page.locator('.sp__badge').allInnerTexts();
      expect(badges.length).toBeGreaterThan(0);
      for (const badge of badges) expect(badge).toMatch(/Sample, fictional/);
      const svc = (await page.$$eval('script[type="application/ld+json"]', (s) => s.map((x) => JSON.parse(x.textContent || '{}')))).find(
        (b) => b['@type'] === 'Service',
      );
      expect(svc.provider['@id']).toMatch(/#business$/);
      expect(svc.offers.map((o: { name: string }) => o.name)).toEqual([pkg]);
      // A monthly price says it is monthly.
      if (price.includes('a month')) expect(svc.offers[0].priceSpecification).toMatchObject({ '@type': 'UnitPriceSpecification', unitCode: 'MON' });
    });
  }

  test('the AI search page says what it is part of and promises nothing', async ({ page }) => {
    await page.goto('/services/ai-search-optimization/');
    await expect(page.locator('main')).toContainText('part of Google Listing Setup');
    // Website fixes are quoted separately, never part of the $650.
    await expect(page.locator('.scene').first()).not.toContainText('your website');
    await expect(page.locator('main')).toContainText('No one can promise what an AI assistant says');
  });

  test('both pages are linked in', async ({ page }) => {
    const LINKS: [string, string][] = [
      ['/services/local-visibility/', '/services/ai-search-optimization/'],
      ['/services/web-design/', '/services/website-care/'],
      ['/pricing/', '/services/website-care/'],
      ['/services/', '/services/website-care/'],
      ['/services/', '/services/ai-search-optimization/'],
      ['/services/website-care/', '/services/web-design/'],
      ['/services/ai-search-optimization/', '/services/local-visibility/'],
    ];
    for (const [from, to] of LINKS) {
      await page.goto(from);
      await expect(page.locator(`main a[href="${to}"]`).first(), `${from} → ${to}`).toBeAttached();
    }
  });
});

// Security headers (SEO audit Phase 4, 14 Nov 2026). The CSP is enforced (report-only until 6 Dec 2026); this applies
// the exact policy the build wrote to dist/client/_headers on every page and expects no violations.
test.describe('content security policy', () => {
  test('the built CSP, enforced, blocks nothing on any page', async ({ page }) => {
    const headers = readFileSync('dist/client/_headers', 'utf8');
    const csp = (headers.match(/^\s+Content-Security-Policy:\s*(.+)$/m) || [])[1];
    expect(csp, 'dist/client/_headers has no Content-Security-Policy line').toBeTruthy();
    await page.route('**/*', async (route) => {
      if (route.request().resourceType() !== 'document') return route.continue();
      const res = await route.fetch();
      await route.fulfill({ response: res, headers: { ...res.headers(), 'content-security-policy': csp! } });
    });
    await page.addInitScript(() => {
      (window as unknown as { __csp: string[] }).__csp = [];
      document.addEventListener('securitypolicyviolation', (e) =>
        (window as unknown as { __csp: string[] }).__csp.push(`${e.violatedDirective} ${e.blockedURI} ${e.sourceFile}:${e.lineNumber}`),
      );
    });
    const problems: string[] = [];
    page.on('console', (m) => /Content Security Policy/i.test(m.text()) && problems.push(m.text()));
    for (const path of PAGES) {
      await page.goto(path);
      await revealAll(page);
      await page.waitForTimeout(300);
      const violations = await page.evaluate(() => (window as unknown as { __csp: string[] }).__csp);
      expect(violations, path).toEqual([]);
    }
    expect(problems).toEqual([]);
  });
});

// SEO audit Phase 4, speed (14 Nov 2026): Lighthouse found 63 non-composited animations on the home page (the agent
// graph drew and lit its lines with stroke-dashoffset, stroke, fill and filter) and two width transitions on the case
// studies. Every animation and transition now moves only transform or opacity, which browsers can run cheaply. This
// lists every one on every page, at phone and laptop widths, while the page loads and as it is scrolled through.
test.describe('motion: transform and opacity only', () => {
  const ALLOWED = new Set(['transform', 'opacity', 'translate', 'scale', 'rotate']);
  const animated = (page: Page) =>
    page.evaluate(() =>
      document.getAnimations().flatMap((a) => {
        const effect = a.effect as KeyframeEffect | null;
        // Page-to-page transitions run only on navigation (never during a load) and keep their design.
        if (!effect || effect.pseudoElement?.startsWith('::view-transition')) return [];
        const el = effect.target as Element | null;
        const where = `${el?.tagName.toLowerCase()}${el && typeof el.className === 'string' && el.className ? '.' + el.className.split(' ')[0] : ''}`;
        if ('transitionProperty' in a) return [`${(a as CSSTransition).transitionProperty} (transition on ${where})`];
        const props = [...new Set(effect.getKeyframes().flatMap((k) => Object.keys(k)))].filter((p) => !['offset', 'computedOffset', 'easing', 'composite'].includes(p));
        const name = (a as CSSAnimation).animationName || 'script';
        return props.map((p) => `${p} (${name} on ${where})`);
      }),
    );
  for (const [w, h] of [
    [390, 844],
    [1440, 900],
  ]) {
    test(`every animation on every page moves only transform or opacity at ${w}px`, async ({ page }) => {
      test.setTimeout(180_000);
      await page.setViewportSize({ width: w, height: h });
      const bad = new Set<string>();
      const check = async (path: string) => {
        for (const p of await animated(page)) if (!ALLOWED.has(p.split(' ')[0])) bad.add(`${path}: ${p}`);
      };
      for (const path of PAGES) {
        await page.goto(path);
        await page.waitForTimeout(250);
        await check(path);
        await page.evaluate(async () => {
          for (let y = 0; y < document.documentElement.scrollHeight; y += innerHeight * 0.6) {
            scrollTo(0, y);
            await new Promise((r) => setTimeout(r, 40));
          }
        });
        await check(path);
      }
      expect([...bad]).toEqual([]);
    });
  }

  // Two scroll-driven effects (the case-study screens opening as they scrolled in, the header's reading-progress line)
  // and the footer name lighting up near the pointer were removed in round 12 "Plain" (10 Dec 2026): nothing on the
  // site moves with the scroll or the pointer now.
  test('removed in round 12: no scroll-driven effects and no lit-up footer name', async ({ page }) => {
    await page.setViewportSize({ width: 1440, height: 900 });
    await page.goto('/work/nest-and-rest-cleaning/');
    await expect(page.locator('.reveal-clip, [data-kinetic], [data-progress]')).toHaveCount(0);
    await page.evaluate(() => scrollTo(0, (document.documentElement.scrollHeight - innerHeight) / 2));
    await page.waitForTimeout(300);
    const onScroll = await page.evaluate(() => document.getAnimations().filter((a) => a.timeline && !(a.timeline instanceof DocumentTimeline)).length);
    expect(onScroll).toBe(0);
    // "Cut" (21 Dec 2026): the footer's oversized name is gone (the close is "Let's talk." and the two ways to reach
    // Mann), so there is no name to light up; any wordmark left in the footer stays still under the pointer.
    // "Pieces" (22 Dec 2026): the name closes the page again, as one still picture of the bricks: no paths to light up.
    await expect(page.locator('footer .ftr__name')).toHaveCount(1);
    await expect(page.locator('footer .ftr__name path, footer .ftr__name [data-reveal]')).toHaveCount(0);
    const close = page.locator('footer .ftr__close');
    await close.scrollIntoViewIfNeeded();
    const box = (await close.boundingBox())!;
    await page.mouse.move(box.x + box.width * 0.3, box.y + box.height / 2);
    await page.mouse.move(box.x + box.width * 0.35, box.y + box.height / 2, { steps: 5 });
    await page.waitForTimeout(100);
    expect((await animated(page)).filter((p) => /on (path|g)/.test(p))).toEqual([]);
  });
});

test.describe('services', () => {
  test('a link to a service opens it', async ({ page }) => {
    await page.goto('/services/#booking');
    await expect(page.locator('details#booking')).toHaveAttribute('open', '');
    await expect(page.locator('#booking').getByRole('link', { name: 'Ask about this' })).toHaveAttribute('href', '/contact/?service=booking#brief');
  });

  test('packages each ask for a quote with the package pre-selected', async ({ page }) => {
    // Package detail lives on /pricing/ only (SEO audit Phase 2, 14 Nov 2026).
    // "Cut" (21 Dec 2026): one section per package, the website first; each action is the service's own ("Plan my
    // website", "Plan my booking flow", "Check my eligibility", "Ask about a fix", "Add Website Care").
    await page.goto('/pricing/');
    const pkgs = page.locator('section.pkg');
    await expect(pkgs).toHaveCount(5);
    const hrefs = await pkgs.evaluateAll((els) => els.map((e) => e.querySelector<HTMLAnchorElement>('a[href^="/contact/"]')?.getAttribute('href')));
    expect(hrefs).toEqual([
      '/contact/?package=website-launch#brief',
      '/contact/?package=website-enquiry&service=booking#brief',
      '/contact/?package=local-visibility&service=business-profile#brief',
      '/contact/?package=website-fix#brief',
      '/contact/?package=care#brief',
    ]);
    await pkgs.first().getByRole('link', { name: 'Plan my website' }).click();
    await expect(page.locator('#f-package')).toHaveValue('website-launch');
  });

  test('old package links from before round 10 still pre-select the closest package', async ({ page }) => {
    for (const [old, now] of [['launch', 'website-enquiry'], ['found', 'local-visibility'], ['answered', 'website-enquiry'], ['website', 'website-launch']]) {
      await page.goto(`/contact/?package=${old}#brief`);
      await expect(page.locator('#f-package')).toHaveValue(now);
    }
  });

  // Round 12 "Plain" (10 Dec 2026): the side-by-side table and the package cards were removed. Each package is one
  // section on /pricing/, listed first as price rows; every place that names a price must agree.
  // Round 18 (13 Dec 2026): the packages are cards again (section.pkg inside #list), so the list and the sections are
  // the same five prices, still in this order.
  test('every price line agrees: the price list, each package section and the services overview', async ({ page }) => {
    // "Cut" (21 Dec 2026): the public order, the two websites first.
    const PRICES = ['$1,950', '$3,350', '$650', '$450–$850', '$149 a month'];
    await page.goto('/pricing/');
    expect(await page.locator('#list [data-price]').allInnerTexts()).toEqual(PRICES);
    expect(await page.locator('section.pkg [data-price]').allInnerTexts()).toEqual(PRICES);
    await expect(page.locator('main table')).toHaveCount(0);
    await page.goto('/services/');
    const main = page.locator('main');
    for (const price of PRICES) await expect(main).toContainText(price);
    // "Cut" (21 Dec 2026): the link beside the free check goes to the prices; the tax line follows the five. "Pieces"
    // (22 Dec 2026): every price says CAD where it stands, and the tax line is in the first answer.
    await expect(main.locator('header').getByRole('link', { name: 'Prices', exact: true })).toHaveAttribute('href', '/pricing/');
    await expect(main.locator('#five')).toContainText('Prices are in Canadian dollars, plus tax.');
    await expect(main.locator('table, .pkg')).toHaveCount(0);
    // No popularity badges, discounts or scarcity.
    expect(await main.innerText()).not.toMatch(/most popular|best value|% off|limited time|only \d+ (spots|places)/i);
  });

  test('focused service pages: a distinct answer, honest evidence and a route to enquire', async ({ page }) => {
    const titles = new Set<string>();
    // "Cut" (21 Dec 2026): each page's action is named for what it starts (the brief's "Plan my website" and so on).
    for (const [slug, action, href] of [
      ['web-design', 'Plan my website', '/contact/?package=website-launch#brief'],
      ['local-visibility', 'Check my eligibility', '/contact/?package=local-visibility&service=business-profile#brief'],
      ['enquiry-follow-up', 'Plan my booking flow', '/contact/?package=website-enquiry&service=booking#brief'],
    ]) {
      await page.goto(`/services/${slug}/`);
      titles.add(await page.title());
      await expect(page.getByRole('navigation', { name: 'Breadcrumb' }).getByRole('link', { name: 'Services' })).toHaveAttribute('href', '/services/');
      await expect(page.locator('main').getByRole('link', { name: action }).first()).toHaveAttribute('href', href);
      await expect(page.locator('main')).toContainText('Not a fit:');
      await expect(page.locator('main')).toContainText('Paid to other providers');
      expect(await page.locator('main').innerText()).not.toMatch(/guaranteed? (rankings|results|leads)|#1 on google/i);
    }
    expect(titles.size).toBe(3);
    // Web design links only to real work, with its honest status.
    await page.goto('/services/web-design/');
    await expect(page.locator('main')).toContainText('Business opens summer 2027');
    await expect(page.locator('main')).toContainText('Design preview online, not launched');
    // Local visibility shows a sample, labelled as one, and cites Google's own guidance.
    await page.goto('/services/local-visibility/');
    await expect(page.locator('main')).toContainText('Sample, fictional business');
    await expect(page.locator('a[href="https://support.google.com/business/answer/7091?hl=en"]')).toBeVisible();
    // Enquiry follow-up demonstrates the workflow with fictional data.
    await page.goto('/services/enquiry-follow-up/');
    await expect(page.locator('#demo-walkthrough')).toContainText('Demonstration, fictional data');
    // The overview keeps its anchors and links to each page.
    await page.goto('/services/');
    for (const slug of ['web-design', 'local-visibility', 'enquiry-follow-up'])
      await expect(page.locator(`main a[href="/services/${slug}/"]`).first()).toBeVisible();
  });

  test('services overview: the three services come first, each with its package; every old anchor still works', async ({ page }) => {
    await page.setViewportSize({ width: 1440, height: 900 });
    await page.goto('/services/');
    // Round 12 "Plain" (10 Dec 2026): the three paths were the first three sections, in the customer's order.
    // "Cut" (21 Dec 2026): the brief's five services are the first section, in its order, each row keeping an old anchor
    // (#web, #replies, #google) or a new one, and each linking to its own page.
    // "Pieces" (22 Dec 2026): each is a scene of its own, straight after the opening, in the same order.
    expect(await page.locator('main .opening ~ .scene').evaluateAll((els) => els.map((e) => e.id))).toEqual(['web', 'replies', 'search', 'google', 'ai-receptionist']);
    for (const [id, slug, name] of [
      ['web', 'web-design', 'Website Design & Redesign'],
      ['replies', 'enquiry-follow-up', 'Websites That Book Appointments'],
      ['search', 'ai-search-optimization', 'AEO, GEO & SEO'],
      ['google', 'local-visibility', 'ChatGPT & Google Business Profiles'],
      ['ai-receptionist', 'ai-receptionist', 'AI Receptionist'],
    ]) {
      const row = page.locator(`#${id}`);
      await expect(row.locator(`a[href="/services/${slug}/"]`).first()).toBeAttached();
      await expect(row).toContainText(name);
    }
    // SEO audit Phase 2 (14 Nov 2026): a short overview; the package detail is on /pricing/ only.
    await expect(page.locator('main table')).toHaveCount(0);
    // Links shared before today keep landing somewhere: these sections are still here…
    for (const id of ['extras', 'print-design', 'social-content', 'brand-content', 'check', 'faq'])
      await expect(page.locator(`#${id}`), id).toHaveCount(1);
    // …and the rest forward to the place that now holds them.
    const forwards: [string, string][] = [
      ['paths', '/services/#google'],
      ['packages', '/pricing/'],
      ['finder', '/pricing/#fit'],
      ['booking', '/services/enquiry-follow-up/#booking'],
      ['missed-calls', '/services/enquiry-follow-up/#missed-calls'],
      ['enquiry-workflows', '/services/enquiry-follow-up/#enquiry-workflows'],
      ['business-profile', '/services/local-visibility/#business-profile'],
      ['listings', '/services/local-visibility/#listings'],
      ['local-plan', '/services/local-visibility/#local-plan'],
      ['websites', '/services/web-design/#websites'],
      ['seo', '/services/web-design/#seo'],
      ['maintenance', '/services/web-design/#maintenance'],
      ['found', '/services/local-visibility/#details'],
      ['answered', '/services/enquiry-follow-up/#details'],
      ['booked', '/services/web-design/#details'],
      ['process', '/about/#process'],
      ['reviews', '/services/local-visibility/#reviews'],
      ['integrations', '/services/enquiry-follow-up/#integrations'],
    ];
    for (const [from, to] of forwards) {
      await page.goto(`/services/#${from}`);
      await page.waitForURL((u) => u.pathname + u.hash === to);
      if (to.includes('#')) await expect(page.locator(`#${to.split('#')[1]}`), from).toHaveCount(1);
    }
    await page.goto('/services/web-design/#seo');
    await expect(page.locator('details#seo')).toHaveAttribute('open', '');
    // Built-in object names and malformed addresses are ignored (no redirect, no error).
    const errors: string[] = [];
    page.on('pageerror', (e) => errors.push(e.message));
    for (const hash of ['constructor', '__proto__', 'toString', '%E0%A4%A']) {
      await page.goto(`/services/#${hash}`);
      await page.waitForTimeout(150);
      expect(new URL(page.url()).pathname, hash).toBe('/services/');
    }
    expect(errors).toEqual([]);
    // The add-ons state what they don't include, and the full project process (with your part) is on About.
    await page.goto('/services/');
    await expect(page.locator('#print-design')).toContainText('Printing costs, which are paid to the printer');
    await expect(page.locator('#social-content')).toContainText('Posting on your behalf and replying to comments');
    await page.goto('/about/');
    // Round 12 "Plain": the same promise in the five steps, in plainer words.
    await expect(page.locator('#process')).toContainText('Two rounds of changes are included for each part.');
  });

  test('Brand & Content Sprint: a bounded add-on on the overview, with what is quoted separately', async ({ page }) => {
    // One of the add-ons, shown in full on the short overview (SEO audit Phase 2, 14 Nov 2026).
    await page.goto('/services/#brand-content');
    const sprint = page.locator('#brand-content');
    await expect(sprint).toBeVisible();
    await expect(sprint).toContainText('Brand & Content Sprint');
    await expect(sprint).toContainText('Three captioned post designs');
    await expect(sprint).toContainText('Two Reel hooks');
    await expect(sprint).toContainText('Quoted separately');
    await expect(sprint).toContainText('Filming and editing');
    await expect(sprint.getByRole('link', { name: 'Ask about the sprint' })).toHaveAttribute('href', '/contact/?service=social-content#brief');
    // Not a page of its own until there is owner-approved sample work to show.
    expect((await page.request.get('/services/brand-content/')).status()).toBe(404);
  });

  test('service pages name what is sold: a repair option, the AI search check, and scoped follow-up options', async ({ page }) => {
    await page.goto('/services/web-design/');
    const repair = page.locator('#repair');
    await expect(repair).toContainText('repair');
    await expect(repair).toContainText('one agreed page or one enquiry path');
    await expect(repair.getByRole('link', { name: /free check/i })).toHaveAttribute('href', '/contact/?package=check-up#check');
    await expect(page.locator('main')).toContainText('website redesign');
    await expect(page.locator('main')).toContainText('Website Care');
    await expect(page.locator('main')).toContainText('30 minutes');

    await page.goto('/services/local-visibility/');
    const ai = page.locator('#ai-search');
    await expect(ai).toContainText('AI search visibility');
    await expect(ai).toContainText('generative engine optimization');
    await expect(ai).toContainText('answer engine optimization');
    await expect(ai).toContainText('No one can guarantee');
    await expect(page.locator('a[href="https://developers.google.com/search/docs/appearance/ai-features"]')).toBeVisible();
    for (const term of ['Google Business Profile', 'Google Maps', 'genuine review', 'local SEO']) await expect(page.locator('main')).toContainText(term);

    await page.goto('/services/enquiry-follow-up/');
    for (const term of ['Missed-call text-back', 'Form follow-up', 'alert', 'Online booking set-up']) await expect(page.locator('main')).toContainText(term);
    const log = page.locator('#test-log');
    await expect(log).toContainText('Sample, fictional test log');
    await expect(log).toContainText('handed to the owner');
    await expect(log).toContainText('Request');
    await expect(log).toContainText('only after the booking tool confirms');
    // No chatbot is sold until there is a tested pilot to stand behind.
    await expect(page.locator('main')).not.toContainText(/chatbot (pilot|set-?up) available/i);
  });

  test('pricing: built for review, but not linked while no price is approved', async ({ page }) => {
    await page.goto('/pricing/');
    const prices = await page.locator('.pkg [data-price]').allInnerTexts();
    const unpriced = prices.every((t) => t === 'Written quote after a short brief');
    for (const path of ['/', '/services/']) {
      await page.goto(path);
      const linked = await page.locator('a[href="/pricing/"]').count();
      if (unpriced) expect(linked, `${path} should not link to an empty pricing page`).toBe(0);
      else expect(linked).toBeGreaterThan(0);
    }
  });
});

test.describe('legal pages', () => {
  test('Privacy Policy and Terms of Use are linked from the footer, the menu and the form', async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 844 });
    await page.goto('/contact/');
    const footer = page.locator('footer');
    await expect(footer.getByRole('link', { name: 'Privacy', exact: true })).toHaveAttribute('href', '/privacy/');
    await expect(footer.getByRole('link', { name: 'Terms', exact: true })).toHaveAttribute('href', '/terms/');
    await expect(page.locator('form .privacy a[href="/privacy/"]')).toHaveText('Privacy Policy');
    await expect(page.locator('form .privacy a[href="/terms/"]')).toHaveText('Terms of Use');
    await footer.getByRole('link', { name: 'Terms', exact: true }).click();
    await expect(page.locator('h1')).toHaveText('Terms of Use');
    await footer.getByRole('link', { name: 'Privacy', exact: true }).click();
    await expect(page.locator('h1')).toHaveText('Privacy Policy');
  });

  test('legal pages list their sections on desktop', async ({ page }) => {
    await page.setViewportSize({ width: 1440, height: 900 });
    await page.goto('/privacy/');
    const toc = page.getByRole('navigation', { name: 'On this page' });
    await expect(toc).toBeVisible();
    await toc.getByRole('link', { name: 'Who is responsible' }).click();
    await expect(page).toHaveURL(/#who-is-responsible$/);
  });
});

test.describe('direct contact', () => {
  test('email, call, WhatsApp and text buttons work', async ({ page }) => {
    // Round 12 "Plain" (10 Dec 2026): the four buttons are on /contact/ ("Prefer to talk?"); every footer lists email,
    // the number and WhatsApp as plain links.
    // Round 15 video pass (11 Dec 2026): the footer's close sets the email address on its own line (".ftr__mail"), with a
    // copy button, above the other ways to reach Mann.
    // "Cut" (21 Dec 2026): the close is "Let’s talk." with the email and the number, large (.ftr__reach).
    // "Pieces" (22 Dec 2026): on Home the last scene, #talk, is that close; the footer keeps it everywhere else.
    await page.goto('/');
    await expect(page.locator('#talk a[data-contact="email"]')).toHaveAttribute('href', /^mailto:info@mannpatel\.me\?subject=/);
    await page.goto('/services/');
    await expect(page.locator('footer .ftr__reach a[data-contact="email"]')).toHaveAttribute('href', /^mailto:info@mannpatel\.me\?subject=/);
    await page.goto('/contact/');
    const hero = page.locator('#reach');
    await expect(hero.getByRole('link', { name: /Email Mann/ })).toHaveAttribute('href', /^mailto:info@mannpatel\.me\?subject=/);
    const call = hero.getByRole('link', { name: 'Call Mann' });
    test.skip((await call.count()) === 0, 'Build with PUBLIC_CONTACT_PHONE (e.g. +16475550142) to test the phone buttons.');
    const digits = (await call.getAttribute('href'))!.replace(/\D/g, '');
    expect(digits).toMatch(/^1\d{10}$/);
    await expect(call).toHaveAttribute('href', `tel:+${digits}`);
    await expect(hero.getByRole('link', { name: /WhatsApp/ })).toHaveAttribute('href', new RegExp(`^https://wa\\.me/${digits}\\?text=`));
    await expect(hero.getByRole('link', { name: /text message/ })).toHaveAttribute('href', new RegExp(`^sms:\\+${digits}`));
    await expect(page.locator('#reach .ca__number')).toContainText(/\d{3}-\d{3}-\d{4}/);
  });

  // "Cut" (21 Dec 2026): every footer has the email and the number; inner pages add LinkedIn and the other profiles.
  // WhatsApp is on /contact/ with the other ways to reach Mann (the brief's footer has no WhatsApp line).
  test('call closes every page, LinkedIn in the inner pages’ footer, WhatsApp on /contact/; LinkedIn is also on About', async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 844 });
    // "Pieces" (22 Dec 2026): Home closes on its last scene; its footer is the small print.
    await page.goto('/');
    await expect(page.locator('#talk a[data-contact="phone"]')).toHaveAttribute('href', /^tel:\+1\d{10}$/);
    await page.goto('/services/');
    const footer = page.locator('footer');
    await expect(footer.locator('a[data-contact="phone"]').first()).toHaveAttribute('href', /^tel:\+1\d{10}$/);
    await expect(footer.getByRole('link', { name: 'Mann Patel on LinkedIn' })).toHaveAttribute('href', 'https://www.linkedin.com/in/mannp6903/');
    await page.goto('/contact/');
    await expect(page.locator('#reach a[data-contact="whatsapp"]')).toHaveAccessibleName('Message Mann on WhatsApp');
    await page.goto('/about/');
    // Round 12 "Plain" (10 Dec 2026): once, in the "Find me elsewhere" list (the button by the intro went with the old
    // About header).
    const linkedIn = page.locator('main a[data-contact="linkedin"]');
    await expect(linkedIn).toHaveCount(1);
    await expect(linkedIn).toHaveAttribute('href', 'https://www.linkedin.com/in/mannp6903/');
    await expect(linkedIn).toBeVisible();
    // Only confirmed profiles: Instagram since 22 Nov 2026 (mannpatel.frames, confirmed by Mann); no Facebook button until
    // a link is set.
    await expect(page.locator('main a[data-contact="instagram"]').first()).toHaveAttribute('href', 'https://www.instagram.com/mannpatel.frames/');
    await expect(page.locator('a[data-contact="facebook"]')).toHaveCount(0);
    // Structured data lists the confirmed profiles.
    const ld = (await page.$$eval('script[type="application/ld+json"]', (s) => s.map((x) => x.textContent || ''))).join(' ');
    expect(ld).toContain('https://www.linkedin.com/in/mannp6903/');
    expect(ld).toContain('https://www.instagram.com/mannpatel.frames/');
  });

  // 14 Nov 2026 (SEO audit, Mann's decision): the full number is shown and listed in the business structured
  // data, so it matches Google Business Profile and directories. It replaces the masked number and "Show number".
  test('the full number is shown as a tap-to-call link in the footer and on /contact/, with "Based in Scarborough"', async ({ page, request }) => {
    await page.setViewportSize({ width: 1440, height: 900 });
    await page.goto('/contact/');
    const reach = page.locator('#reach');
    const number = reach.locator('[data-phone-text]');
    test.skip((await number.count()) === 0, 'No phone number configured.');
    // Whatever number the build has (src/data/site.ts, or PUBLIC_CONTACT_PHONE), shown in full: 647-978-6903.
    const digits = (await number.getAttribute('href'))!.replace(/\D/g, '');
    expect(digits).toMatch(/^1\d{10}$/);
    const shown = `${digits.slice(1, 4)}-${digits.slice(4, 7)}-${digits.slice(7)}`;
    await expect(number).toHaveText(`Call ${shown}`);
    await expect(number).toHaveAttribute('href', `tel:+${digits}`);
    await expect(reach.getByRole('button', { name: 'Show number' })).toHaveCount(0);
    await expect(reach).toContainText('Based in Scarborough, working across Toronto and the GTA.');
    await page.goto('/');
    await expect(page.locator('#talk a[data-contact="phone"]')).toHaveText(shown);
    await expect(page.locator('#talk a[data-contact="phone"]')).toHaveAttribute('href', `tel:+${digits}`);
    // "Pieces" (22 Dec 2026): Home closes on its last scene; the footer keeps the number on every other page.
    await page.goto('/services/');
    const footerCall = page.locator('footer .ftr__reach a[data-contact="phone"]');
    await expect(footerCall).toContainText(shown);
    await expect(footerCall).toHaveAttribute('href', `tel:+${digits}`);
    // "Cut" (21 Dec 2026): the footer's small print says where, in the brief's words.
    await expect(page.locator('footer .ftr__base')).toContainText('Scarborough, Toronto');
    expect(await (await request.get('/')).text()).not.toContain('X-XXXX');
  });

  test('footer column labels are styled text, not headings', async ({ page }) => {
    // "Cut" (21 Dec 2026): Home's footer is the brief's short close, with no columns.
    await page.goto('/');
    await expect(page.locator('footer .ftr__h, footer nav')).toHaveCount(0);
    await page.goto('/services/');
    const labels = page.locator('footer .ftr__h');
    // Round 12 "Plain" (10 Dec 2026): the ways to reach Mann sit under "How do we start?"; the area pages have a column.
    // "Cut" (21 Dec 2026, docs/44-cut.md): the footer's index has four columns, services first. Its one heading is the
    // quiet close above them ("Let’s talk.", .ftr__q), which is a heading on purpose.
    await expect(labels).toHaveText(['Services', 'Work', 'Areas and trades', 'More']);
    expect(await labels.evaluateAll((els) => els.map((e) => e.tagName))).toEqual(['P', 'P', 'P', 'P']);
    await expect(page.locator('footer').getByRole('heading', { name: /^(Services|Work|Areas and trades|More)$/ })).toHaveCount(0);
  });

  test('copy buttons copy the email address and confirm it', async ({ browser }) => {
    const ctx = await browser.newContext({ permissions: ['clipboard-read', 'clipboard-write'] });
    const page = await ctx.newPage();
    await page.goto('/contact/');
    await page.locator('#reach').getByRole('button', { name: 'Copy' }).click();
    await expect(page.locator('.toast')).toHaveText('Copied info@mannpatel.me');
    expect(await page.evaluate(() => navigator.clipboard.readText())).toBe('info@mannpatel.me');
    await ctx.close();
  });

  test('without JavaScript, the phone buttons fall back to the contact page', async ({ browser }) => {
    const ctx = await browser.newContext({ javaScriptEnabled: false });
    const page = await ctx.newPage();
    await page.goto('/');
    // D4: the footer carries the direct-contact buttons (they left the hero).
    const call = page.locator('.ftr__reach a[data-reach="call"]');
    if ((await call.count()) > 0) await expect(call).toHaveAttribute('href', '/contact/#reach');
    await ctx.close();
  });
});

test.describe('enquiry form', () => {
  const send = (page: Page) => page.getByRole('button', { name: 'Send my brief' });
  const next = (page: Page) => page.getByRole('button', { name: 'Continue' });
  const fill = async (page: Page, msg = 'I run a two-chair salon in Scarborough and need a site that takes booking requests.') => {
    await page.locator('#f-name').fill('Test Owner');
    await page.locator('#f-email').fill('owner@example.ca');
    await page.locator('#f-business').fill('Example Salon');
    await page.locator('#f-website').fill('examplesalon.ca');
    await next(page).click();
    await page.locator('label.area', { hasText: 'ChatGPT & Google Business Profiles' }).click();
    await next(page).click();
    await page.locator('#f-message').fill(msg);
  };

  test('steps: progress, Back and Continue, and the plain-language areas come first', async ({ page }) => {
    await page.goto('/contact/');
    await expect(page.locator('[data-step-count]')).toHaveText('Step 1 of 3');
    await expect(send(page)).toBeHidden();
    await page.locator('#f-name').fill('Test Owner');
    await page.locator('#f-email').fill('owner@example.ca');
    await next(page).click();
    await expect(page.locator('[data-step-count]')).toHaveText('Step 2 of 3');
    // "Cut" (21 Dec 2026): the five public services, in order, then "Help me decide".
    for (const v of ['Website Design & Redesign', 'Websites That Book Appointments', 'AEO, GEO & SEO', 'ChatGPT & Google Business Profiles', 'AI Receptionist Pilot', 'Help me decide']) {
      await expect(page.locator('label.area', { hasText: v })).toBeVisible();
    }
    await expect(page.locator('[data-svc-detail]')).not.toHaveAttribute('open', '');
    await page.getByRole('button', { name: 'Back' }).click();
    await expect(page.locator('#f-name')).toHaveValue('Test Owner');
    await expect(page.locator('[data-alt-email]')).toBeVisible();
  });

  test('links that pre-select services tick them and their areas', async ({ page }) => {
    await page.goto('/contact/?services=reviews,missed-calls');
    await expect(page.locator('[data-svc-detail]')).toHaveAttribute('open', '');
    await expect(page.locator('input[name="services"][value="reviews"]')).toBeChecked();
    await expect(page.locator('input[name="services"][value="area-found"]')).toBeChecked();
    await expect(page.locator('input[name="services"][value="area-follow-up"]')).toBeChecked();
    await expect(page.locator('input[name="services"][value="area-website"]')).not.toBeChecked();
  });

  test('a failed status check does not claim the form is disconnected', async ({ page }) => {
    await page.route('**/api/enquiry/', (route) =>
      route.request().method() === 'GET' ? route.fulfill({ status: 403, body: 'Forbidden' }) : route.continue(),
    );
    await page.goto('/contact/');
    await page.waitForTimeout(500);
    await expect(page.locator('[data-brief] [data-not-connected]')).toBeHidden();
    await expect(next(page)).toBeEnabled();
  });

  test('shows accessible errors for missing or wrong fields, step by step', async ({ page }) => {
    await page.goto('/contact/');
    // Form states are not headings and are not in the page before submit (SEO audit, 14 Nov 2026).
    await expect(page.getByText('Please check these fields')).toHaveCount(0);
    await expect(page.getByText(/is on its way/)).toHaveCount(0);
    await next(page).click();
    const summary = page.locator('[data-error-summary]');
    await expect(summary).toBeVisible();
    await expect(summary).toBeFocused();
    await expect(summary).toContainText('Please check these fields');
    await expect(summary.getByRole('heading')).toHaveCount(0);
    await expect(summary.locator('li')).toHaveCount(2);
    await expect(page.locator('#f-name')).toHaveAttribute('aria-invalid', 'true');
    await expect(page.locator('#f-email')).toHaveAttribute('aria-invalid', 'true');
    // Step 3: an empty message alone moves focus to the field.
    await page.locator('#f-name').fill('Test Owner');
    await page.locator('#f-email').fill('owner@example.ca');
    await next(page).click();
    await next(page).click();
    await send(page).click();
    await expect(page.locator('#f-message')).toBeFocused();
    await expect(page.locator('#e-message')).toContainText('tell me a little');
    // A bad email found at the end takes you back to step 1, focused on the field.
    await page.locator('#f-message').fill('I run a two-chair salon in Scarborough and need a booking site.');
    await page.getByRole('button', { name: 'Back' }).click();
    await page.getByRole('button', { name: 'Back' }).click();
    await page.locator('#f-email').fill('owner@');
    await page.locator('#f-email').blur();
    await next(page).click();
    await expect(page.locator('#f-email')).toBeFocused();
    await expect(page.locator('#e-email')).toContainText('doesn’t look complete');
  });

  test('success is shown only after the server accepts; the lead is recorded; resubmits are de-duplicated', async ({ page, request }) => {
    await page.goto('/contact/');
    await fill(page, `E2E success test ${Date.now()}: I run a two-chair salon and need help with enquiries.`);
    await page.waitForTimeout(3200); // the time check rejects submissions under 3 s
    let sawSending = false;
    page.on('request', (r) => {
      if (r.method() === 'POST' && r.url().includes('/api/enquiry/')) sawSending = true;
    });
    await send(page).click();
    const success = page.locator('[data-brief] [data-success]');
    await expect(success).toBeVisible();
    await expect(success).toBeFocused();
    // Honest wording: accepted and passed on for delivery, not "arrived in the inbox".
    await expect(success).toContainText('Your brief is on its way');
    await expect(success.getByRole('heading')).toHaveCount(0);
    await expect(page.locator('[data-brief] [data-success-live]')).toHaveAttribute('aria-live', 'polite');
    await expect(success).toContainText('the email service took it for delivery');
    await expect(success).toContainText('took it for delivery');
    expect(sawSending).toBe(true);
    const id = (await page.locator('[data-brief] [data-success-id]').textContent())!.trim();
    expect(id).toMatch(/^enq_\d{8}_[0-9a-f]{8}$/);
    const store = await readFile('.data/enquiries.jsonl', 'utf8');
    expect(store).toContain(id);
    expect(store).toContain('area-found');

    // API-level duplicate protection
    const tokenRes = await (await request.get('/api/enquiry/')).json();
    await new Promise((r) => setTimeout(r, 3200));
    const payload = {
      name: 'Dup Test',
      email: 'dup@example.ca',
      message: `Duplicate protection check ${Date.now()} for the e2e suite.`,
      submissionId: `dup-${Date.now()}`,
      formToken: tokenRes.token,
    };
    const a = await (await request.post('/api/enquiry/', { data: payload })).json();
    const b = await (await request.post('/api/enquiry/', { data: payload })).json();
    expect(a.ok).toBe(true);
    expect(b).toMatchObject({ ok: true, id: a.id, duplicate: true });
  });

  test('a network failure keeps the answers and explains what to do', async ({ page }) => {
    await page.goto('/contact/');
    await fill(page);
    await page.route('**/api/enquiry/', (route) => (route.request().method() === 'POST' ? route.abort() : route.continue()));
    await send(page).click();
    const err = page.locator('[data-brief] [data-form-error]');
    await expect(err).toBeVisible();
    await expect(err).toContainText('wasn’t sent');
    await expect(err).toContainText('email me at');
    await expect(page.locator('#f-name')).toHaveValue('Test Owner');
    await expect(send(page)).toBeEnabled();
    await expect(page.locator('[data-brief] [data-success]')).toBeHidden();
  });

  test('when no delivery is configured, the form says so and offers to email the brief instead', async ({ page }) => {
    await page.goto('http://127.0.0.1:4322/contact/');
    await expect(page.locator('[data-brief] [data-not-connected]')).toBeVisible();
    await expect(page.locator('[data-brief] [data-not-connected]')).toContainText('Email this brief');
    await fill(page);
    const mailBtn = page.getByRole('button', { name: 'Email this brief' });
    await expect(mailBtn).toBeVisible();
    let posted = false;
    page.on('request', (r) => {
      if (r.method() === 'POST' && r.url().includes('/api/enquiry/')) posted = true;
    });
    await mailBtn.click();
    const href = await page.locator('[data-brief-form]').getAttribute('data-mailto');
    expect(href).toMatch(/^mailto:info@mannpatel\.me\?subject=Project%20brief%20from%20Test%20Owner%20\(Example%20Salon\)&body=/);
    // "Cut" (21 Dec 2026): the needs are the five public services (the form's fill() picks the Google one).
    expect(decodeURIComponent(href!)).toContain('Help with: ChatGPT & Google Business Profiles');
    expect(decodeURIComponent(href!)).toContain('two-chair salon');
    await expect(page.locator('[data-brief] [data-mail-note]')).toContainText('email app should open');
    expect(posted).toBe(false);
    await expect(page.locator('[data-brief] [data-success]')).toBeHidden();
    await expect(page.locator('#f-message')).not.toHaveValue('');
    // A way out that needs no email app: copy the brief.
    await expect(page.locator('[data-brief]').getByRole('button', { name: 'Copy my brief' })).toBeVisible();
  });

  test('if the server says it is not connected, the form switches to the email fallback', async ({ page }) => {
    await page.route('**/api/enquiry/', (route) =>
      route.request().method() === 'GET'
        ? route.fulfill({ status: 403, body: 'Forbidden' })
        : route.fulfill({ status: 503, contentType: 'application/json', body: JSON.stringify({ ok: false, code: 'not_connected', message: 'The form isn’t connected yet.' }) }),
    );
    await page.goto('/contact/');
    await fill(page);
    await send(page).click();
    await expect(page.locator('[data-brief] [data-form-error]')).toContainText('Email this brief');
    await expect(page.getByRole('button', { name: 'Email this brief' })).toBeVisible();
  });

  test('works without JavaScript: one form, posts, and lands on the confirmation page', async ({ browser }) => {
    const ctx = await browser.newContext({ javaScriptEnabled: false, baseURL: 'http://127.0.0.1:4321' });
    const page = await ctx.newPage();
    await page.goto('/contact/');
    await expect(page.locator('[data-steps-nav]')).toBeHidden();
    await expect(page.locator('#f-message')).toBeVisible();
    await page.locator('#f-name').fill('No JS Owner');
    await page.locator('#f-email').fill('nojs@example.ca');
    await page.locator('#f-message').fill(`No-JavaScript path ${Date.now()}: please contact me about a landing page.`);
    await send(page).click();
    await expect(page).toHaveURL(/\/contact\/received\/$/);
    // Round 12: the same two sentences as the form's own confirmation ("Thanks, Name. Your brief is on its way.").
    await expect(page.locator('h1')).toHaveText('Thanks. Your brief is on its way.');
    const store = await readFile('.data/enquiries.jsonl', 'utf8');
    expect(store).toContain('nojs@example.ca');
    await ctx.close();
  });

  test('server rejects the honeypot and a too-fast submission', async ({ request }) => {
    const tok = (await (await request.get('/api/enquiry/')).json()).token;
    const base = { name: 'Bot', email: 'bot@example.ca', message: 'Buy cheap things now, best prices guaranteed!!' };
    const hp = await request.post('/api/enquiry/', { data: { ...base, office_fax: 'x' } });
    expect(hp.status()).toBe(400);
    const fast = await request.post('/api/enquiry/', { data: { ...base, formToken: tok } });
    expect(fast.status()).toBe(400);
    expect((await fast.json()).code).toBe('too_fast');
  });
});

test.describe('fit check (inbound system, docs/42-inbound-system.md)', () => {
  // The POST is answered here, not by the server: its limit of 5 sends in 10 minutes is already reached by the rest
  // of the suite (see "lead events" below). The server's scoring and redirect are covered by tests/unit/fit.test.ts.
  // "Cut" (21 Dec 2026): the needs are the five services plus "Help me decide", and more than one may be ticked, so
  // that step goes on with its Continue button; the other steps still move on once an answer is chosen.
  const answer = async (page: Page, labels: string[]) => {
    for (const label of labels) {
      const chip = page.locator('[data-fit] label.chip', { hasText: label }).filter({ visible: true });
      await chip.click();
      const next = page.locator('[data-fit] fieldset:has(input[type="checkbox"]:checked) [data-next]').filter({ visible: true });
      if (await next.count()) await next.click();
    }
  };
  const contact = async (page: Page) => {
    await page.locator('#fit-name').fill('Fit Owner');
    await page.locator('#fit-email').fill('fit-owner@example.ca');
  };

  test('one question at a time; the answers are sent and a fit goes on to /start/fit/', async ({ page }) => {
    const sent: Record<string, unknown>[] = [];
    await page.route('**/api/enquiry/', (r) => {
      if (r.request().method() !== 'POST') return r.continue();
      sent.push(r.request().postDataJSON());
      return r.fulfill({ status: 200, json: { ok: true, id: 'enq_20261219_0000f001', acknowledgement: 'not-configured', fit: 'fit', next: '/start/fit/' } });
    });
    await page.goto('/start/');
    await expect(page.locator('[data-fit] [data-count]')).toHaveText('Question 1 of 5');
    await expect(page.locator('[data-fit] [data-step]:visible')).toHaveCount(1);
    await answer(page, ['Salon, spa or beauty', 'Websites That Book Appointments', '$2,500 – $5,000', 'As soon as possible', 'I do']);
    await expect(page.locator('[data-fit] [data-count]')).toHaveText('Last step');
    await contact(page);
    await page.getByRole('button', { name: 'See my next step' }).click();
    await expect(page).toHaveURL(/\/start\/fit\/$/);
    await expect(page.locator('h1')).toHaveText('Good news: it sounds like a fit.');
    expect(sent).toHaveLength(1);
    expect(sent[0]).toMatchObject({ form: 'fit', businessType: 'beauty', need: ['booking'], budget: '2500-5000', timeframe: 'asap', decision: 'me' });
  });

  test('the opening date is asked only before opening; a small budget goes to the smaller options', async ({ page }) => {
    // An answer without `next` (an older server): the page works the next step out from the same rules.
    await page.route('**/api/enquiry/', (r) =>
      r.request().method() === 'POST' ? r.fulfill({ status: 200, json: { ok: true, id: 'enq_20261219_0000f002', acknowledgement: 'not-configured' } }) : r.continue(),
    );
    await page.goto('/start/');
    await answer(page, ['I haven’t opened yet']);
    await expect(page.locator('[data-fit] legend:visible')).toHaveText('When do you plan to open?');
    await expect(page.locator('[data-fit] [data-count]')).toHaveText('Question 2 of 6');
    await page.locator('[data-fit] [data-back]:visible').click();
    await answer(page, ['Trades or contractor', 'Website Design & Redesign', 'Under $1,000', 'In the next 1–3 months', 'Someone else']);
    await contact(page);
    await page.getByRole('button', { name: 'See my next step' }).click();
    await expect(page).toHaveURL(/\/start\/resources\/\?why=budget$/);
    await expect(page.locator('#smaller')).toContainText('Website Fix');
  });

  test('without JavaScript: every question shows and the form posts every answer', async ({ browser }) => {
    const ctx = await browser.newContext({ javaScriptEnabled: false, baseURL: 'http://127.0.0.1:4321' });
    const page = await ctx.newPage();
    let body = '';
    await page.route('**/api/enquiry/', (r) => {
      if (r.request().method() !== 'POST') return r.continue();
      body = r.request().postData() ?? '';
      return r.fulfill({ status: 303, headers: { Location: '/start/resources/?why=later' } });
    });
    await page.goto('/start/');
    await expect(page.locator('[data-fit] [data-step]')).toHaveCount(7);
    for (const label of ['Clinic, health or wellness', 'ChatGPT & Google Business Profiles', '$1,000 – $2,500', 'Later than 3 months', 'Me and a partner'])
      await page.locator('label.chip', { hasText: label }).click();
    await page.locator('#fit-name').fill('No JS Fit');
    await page.locator('#fit-email').fill('nojs-fit@example.ca');
    await page.getByRole('button', { name: 'See my next step' }).click();
    await expect(page).toHaveURL(/\/start\/resources\/\?why=later$/);
    const sent = new URLSearchParams(body);
    expect(Object.fromEntries(['form', 'businessType', 'need', 'budget', 'timeframe', 'decision'].map((k) => [k, sent.get(k)]))).toEqual({
      form: 'fit', businessType: 'health', need: 'profiles', budget: '1000-2500', timeframe: 'later', decision: 'shared',
    });
    await ctx.close();
  });

  test('the thank-you page greets the booker with their time in Toronto', async ({ page }) => {
    await page.goto('/start/booked/?attendeeName=Priya%20Shah&startTime=2026-12-22T15:30:00.000Z&uid=e2e');
    await expect(page.locator('h1')).toHaveText('You’re booked, Priya. Talk soon.');
    await expect(page.locator('[data-when-line]')).toContainText('Tuesday, December 22 at 10:30');
  });
});

test.describe('motion (restrained in round 7)', () => {
  // Round 12 "Plain" (10 Dec 2026): the 404 page's signal field went too, so no page draws on a canvas.
  test('no canvas anywhere: the signal field is gone, the 404 page included', async ({ page }) => {
    await page.setViewportSize({ width: 1440, height: 900 });
    for (const path of ['/no-such-page/', '/', '/services/', '/work/', '/about/', '/contact/']) {
      await page.goto(path);
      await expect(page.locator('.fx-field, canvas')).toHaveCount(0);
    }
  });

  test('reduced motion: no canvas and no decoding', async ({ browser }) => {
    const ctx = await browser.newContext({ reducedMotion: 'reduce', viewport: { width: 1440, height: 900 } });
    const page = await ctx.newPage();
    await page.goto('/?fx=gl');
    await page.mouse.move(400, 400);
    await page.waitForTimeout(1200);
    await expect(page.locator('canvas')).toHaveCount(0);
    // "Pieces" (22 Dec 2026): the still picture stands in for the live bricks.
    await expect(page.locator('#hero .scene__still img')).toBeVisible();
    await expect(page.locator('[data-scramble] [aria-hidden="true"]')).toHaveCount(0);
    await ctx.close();
  });


  // 22 Nov 2026 (upgrade report R8.1): + the magnetic pull, the cursor spotlight, the price odometer and the rotating
  // "FREE CHECK" ring.
  test('removed effects stay removed: no marquee, cursor follower, tilt, scroll-lit text, magnetic pull, spotlight, odometer or ring', async ({ page }) => {
    await page.setViewportSize({ width: 1440, height: 900 });
    for (const path of ['/', '/work/', '/about/', '/pricing/', '/contact/']) {
      await page.goto(path);
      await page.mouse.move(300, 300);
      await page.mouse.move(320, 320);
      await expect(page.locator('[data-marquee], .cursor, .cursor-tag, [data-tilt], [data-scrub], [data-magnetic], [data-spotlight], [data-odometer], .fc__badge')).toHaveCount(0);
    }
    // The hero button stays where you aim at it.
    await page.goto('/');
    const btn = page.locator('#hero').getByRole('link', { name: 'Get a free website check' });
    const box = (await btn.boundingBox())!;
    await page.mouse.move(box.x + box.width * 0.9, box.y + box.height * 0.8, { steps: 4 });
    await page.waitForTimeout(300);
    expect(await btn.evaluate((e) => (e as HTMLElement).style.translate)).toBe('');
    // The prices are plain text the whole way into view. "Cut" (21 Dec 2026): they left Home, so on /pricing/.
    await page.goto('/pricing/');
    await page.locator('#list [data-price]').last().scrollIntoViewIfNeeded();
    await page.waitForTimeout(500);
    expect(await page.locator('#list [data-price]').allInnerTexts()).toEqual(['$1,950', '$3,350', '$650', '$450–$850', '$149 a month']);
    await expect(page.locator('.pt-odo, .is-rolling')).toHaveCount(0);
  });

  test('the hero labels are plain text, with no decoding effect (round 10: fewer elements around the portrait)', async ({ page }) => {
    await page.setViewportSize({ width: 1440, height: 900 });
    await page.goto('/');
    await expect(page.locator('#hero [data-scramble]')).toHaveCount(0);
    // "Pieces" (22 Dec 2026): three words in one face and one colour. The live page may wrap each word to raise it into
    // place, never hiding it and never repeating it.
    const faces = await page.locator('#hero-title').evaluate((e) => [e, ...e.querySelectorAll('*')].map((n) => [getComputedStyle(n).fontFamily, getComputedStyle(n).color].join()));
    expect(new Set(faces).size).toBe(1);
    expect(faces[0]).toMatch(/^"?Geist/);
    expect((await page.locator('#hero-title').innerText()).replace(/\s+/g, ' ').trim()).toBe('I build websites.');
    await expect(page.locator('#hero-title .visually-hidden, #hero-title .hl')).toHaveCount(0);
  });

  // Round 12 "Plain" (10 Dec 2026): the reading line went; round 15 drew the header's bottom edge as a page frame with
  // a "+" mark at its end, and named the header for page transitions.
  // "Cut" (21 Dec 2026): the Λ cut is the only motif, so the frame's "+" mark went too; the header scrolls away with
  // the page and the site opts into no page transitions, so it carries no transition name.
  test('page changes: no reading line, no page-frame mark; the Λ cut is the only motif', async ({ page }) => {
    await page.setViewportSize({ width: 1440, height: 900 });
    await page.goto('/services/');
    await page.mouse.wheel(0, 2500);
    await page.waitForTimeout(600);
    const mark = await page.locator('[data-header]').evaluate((e) => getComputedStyle(e, '::after').content);
    expect(['none', 'normal']).toContain(mark);
    expect(await page.locator('[data-header]').evaluate((e) => getComputedStyle(e).viewTransitionName)).toBe('none');
    expect(await page.evaluate(() => document.getAnimations().filter((a) => (a as CSSAnimation).animationName === 'read-progress').length)).toBe(0);
  });

  test('first-screen content does not wait for scripts (fast LCP)', async ({ browser }) => {
    const ctx = await browser.newContext({ javaScriptEnabled: true });
    const page = await ctx.newPage();
    await page.route(/\/_astro\/.*\.js$/, (r) => r.abort());
    await page.goto('/work/nest-and-rest-cleaning/');
    await page.waitForTimeout(1600);
    // Round 12 "Plain": the title is plain text (no line masks).
    const title = page.locator('h1');
    expect(await title.evaluate((e) => getComputedStyle(e).transform)).toMatch(/none|matrix\(1, 0, 0, 1, 0, 0\)/);
    expect(await title.evaluate((e) => getComputedStyle(e).opacity)).toBe('1');
    expect(await page.locator('.cs-head .scene__still').evaluate((e) => getComputedStyle(e).opacity)).toBe('1');
    await page.goto('/services/');
    await page.waitForTimeout(1600);
    expect(await page.locator('main h1').evaluate((e) => getComputedStyle(e).opacity)).toBe('1');
    await ctx.close();
  });

  test('fonts: the subset files load', async ({ page }) => {
    await page.goto('/');
    await page.evaluate(() => document.fonts.ready);
    const loaded = await page.evaluate(() => [...document.fonts].filter((f) => f.status === 'loaded').map((f) => f.family.replace(/"/g, '')));
    // Round 12 "Plain": Geist only on Home. Geist Mono stays for the few figures that use it (the calculator's units).
    expect(loaded).toEqual(expect.arrayContaining(['Geist']));
    expect(loaded).not.toContain('Signal Sans');
    await page.goto('/services/enquiry-follow-up/');
    await page.evaluate(() => document.fonts.ready);
    expect(await page.evaluate(() => [...document.fonts].filter((f) => f.status === 'loaded').map((f) => f.family.replace(/"/g, '')))).toContain('Geist Mono');
  });
});

test.describe('case studies (round 7)', () => {
  for (const [path, website, extra] of [
    ['/work/nest-and-rest-cleaning/', NEST_STATUS, 'Business opens summer 2027'],
    // "Cut" (21 Dec 2026): Samp is a design preview (the brief), never shown as a paid engagement or a launch.
    ['/work/samp-hair-spa/', 'Design preview online, not launched', 'Design preview'],
  ] as const) {
    test(`${path} leads with a summary and shows dated, real test evidence`, async ({ page, request }) => {
      await page.setViewportSize({ width: 1440, height: 900 });
      await page.goto(path);
      const glance = page.locator('#glance');
      await expect(glance).toContainText(website);
      if (extra) await expect(glance).toContainText(extra);
      await expect(glance).toContainText('My role');
      await expect(glance).toContainText('The problem');
      const table = page.getByRole('table', { name: /Tested on/ });
      expect(await table.getByRole('row').count()).toBeGreaterThan(3);
      for (const h of ['Limitations', 'Outcomes', 'Next step']) await expect(page.getByRole('heading', { name: h })).toBeVisible();
      // A project-specific sharing card that really exists.
      const og = await page.locator('meta[property="og:image"]').getAttribute('content');
      // A JPEG since 22 Nov 2026 (upgrade report R2.4: about a third of the PNG's weight, for quick link previews).
      expect(og).toMatch(/\/og\/work-[a-z-]+\.jpg$/);
      expect((await request.get(new URL(og!, page.url()).pathname)).status()).toBe(200);
    });
  }

  // SEO audit, 13 Dec 2026: Krish Consultancy sells travel, visa and OCI services, so its case study says near the top
  // that Mann built the website only. The other case studies set no scope note.
  test('Krish Consultancy says Mann built the website only; Samp says it is a preview; Nest & Rest has no scope note', async ({ page }) => {
    await page.goto('/work/krish-consultancy/');
    // "Pieces" (22 Dec 2026): the opening is the project's screen, its name and its status; the note is in the first
    // question under it ("What is it?"), before any other part of the story.
    const note = page.locator('#glance .cs-scope');
    await expect(note).toHaveCount(1);
    // "Cut" (21 Dec 2026): + the custom scope, and what a quote request is (the brief: say what the example shows, and
    // that nothing is booked or paid on the website).
    await expect(note).toHaveText(
      "I designed and built this website to a custom scope. I'm not part of Krish Consultancy and don't provide, arrange or vouch for its travel, visa or OCI services. A quote request isn't a booked trip: the form writes a WhatsApp message, the owner replies with a price, and nothing is booked or paid on the website.",
    );
    // Near the top: the first question after the opening.
    await expect(page.locator('article .ix').first()).toHaveAttribute('id', 'glance');
    await expect(page.locator('meta[name="description"]')).toHaveAttribute(
      'content',
      // 18 Dec 2026: the site launched on 17 Dec, so the description says so.
      'How I built the website for Krish Consultancy, a Nairobi travel and visa firm, with every enquiry sent as a WhatsApp message. Live since 17 December 2026.',
    );
    // "Cut" (22 Dec 2026): Samp now has a note too, because the brief says its case study must not imply a paid
    // engagement and must tell a request from a confirmed appointment. Nest & Rest, Mann's own business, still has none.
    await page.goto('/work/samp-hair-spa/');
    await expect(page.locator('#glance .cs-scope')).toHaveText(
      'A preview I’m building, not a paid engagement or an endorsement. Its appointment form asks for a request; a request isn’t an appointment until the salon confirms it.',
    );
    await page.goto('/work/nest-and-rest-cleaning/');
    await expect(page.locator('.cs-scope')).toHaveCount(0);
  });
});

test.describe('free check (short path)', () => {
  const panel = (page: Page) => page.locator('[data-check]');

  test('?package=check-up opens the short free-check form, and the full brief is one tap away', async ({ page }) => {
    await page.goto('/contact/?package=check-up#check');
    await expect(panel(page)).toBeVisible();
    await expect(page.locator('[data-brief]')).toBeHidden();
    // (In main: the header's button is "Free check" too since 22 Nov 2026.)
    await expect(page.locator('main').getByRole('link', { name: /Free check/ })).toHaveAttribute('aria-current', 'true');
    // Only what the check needs: no services, budget or timeframe, and the note is optional.
    await expect(panel(page).locator('input[name="services"], [name="budget"], [name="timeframe"]')).toHaveCount(0);
    await expect(panel(page).locator('#c-message')).not.toHaveAttribute('required', '');
    await page.getByRole('link', { name: /Project brief/ }).click();
    await expect(page.locator('[data-brief]')).toBeVisible();
    await expect(panel(page)).toBeHidden();
  });

  test('asks for a website or a business name, and explains the either-or', async ({ page }) => {
    await page.goto('/contact/?package=check-up');
    await panel(page).getByRole('button', { name: 'Request the free check' }).click();
    await expect(page.locator('#c-name')).toHaveAttribute('aria-invalid', 'true');
    await expect(page.locator('#ce-website')).toContainText('or your business name');
    await expect(page.locator('#c-name')).toBeFocused();
  });

  test('an owner with no website can request the check with a business name, and it is recorded once', async ({ page }) => {
    await page.goto('/contact/?package=check-up');
    const stamp = Date.now();
    await page.locator('#c-name').fill('No Site Owner');
    await page.locator('#c-email').fill(`nosite-${stamp}@example.ca`);
    await page.locator('#c-business').fill(`Corner Bakery ${stamp}`);
    await page.waitForTimeout(3200); // the time check rejects submissions under 3 s
    const submit = panel(page).getByRole('button', { name: 'Request the free check' });
    await submit.dblclick();
    const done = panel(page).locator('[data-success]');
    await expect(done).toBeVisible();
    await expect(done).toContainText('Your check request is on its way');
    const id = (await done.locator('[data-success-id]').textContent())!.trim();
    const store = await readFile('.data/enquiries.jsonl', 'utf8');
    const lines = store.split('\n').filter((l) => l.includes(`Corner Bakery ${stamp}`));
    expect(lines).toHaveLength(1);
    expect(lines[0]).toContain('"packageId":"check-up"');
    expect(lines[0]).toContain(id);
  });

  test('when direct sending is off, the check offers the email app or copying, and sends nothing', async ({ page }) => {
    await page.goto('http://127.0.0.1:4322/contact/?package=check-up');
    await expect(panel(page).locator('[data-not-connected]')).toBeVisible();
    await page.locator('#c-name').fill('Test Owner');
    await page.locator('#c-email').fill('owner@example.ca');
    await page.locator('#c-website').fill('examplesalon.ca');
    let posted = false;
    page.on('request', (r) => {
      if (r.method() === 'POST' && r.url().includes('/api/enquiry/')) posted = true;
    });
    await panel(page).getByRole('button', { name: 'Email this request' }).click();
    const href = await page.locator('[data-check-form]').getAttribute('data-mailto');
    expect(decodeURIComponent(href!)).toContain('Free check request from Test Owner');
    expect(decodeURIComponent(href!)).toContain('Website: examplesalon.ca');
    await expect(panel(page).getByRole('button', { name: 'Copy my request' })).toBeVisible();
    expect(posted).toBe(false);
  });

  test('a network failure keeps the answers and offers to copy them', async ({ page }) => {
    await page.goto('/contact/?package=check-up');
    await page.locator('#c-name').fill('Test Owner');
    await page.locator('#c-email').fill('owner@example.ca');
    await page.locator('#c-website').fill('examplesalon.ca');
    await page.route('**/api/enquiry/', (route) => (route.request().method() === 'POST' ? route.abort() : route.continue()));
    await panel(page).getByRole('button', { name: 'Request the free check' }).click();
    await expect(panel(page).locator('[data-form-error]')).toContainText('wasn’t sent');
    await expect(panel(page).getByRole('button', { name: 'Copy my request' })).toBeVisible();
    await expect(page.locator('#c-website')).toHaveValue('examplesalon.ca');
  });

  test('the privacy page describes both the direct and the email-app path', async ({ page }) => {
    await page.goto('/privacy/');
    const main = page.locator('main');
    await expect(main).toContainText('When the form can send directly');
    await expect(main).toContainText('opens your own email app');
    await expect(main).toContainText('Free check');
  });
});

// 11 Nov 2026 audit (docs/23-website-audit/): the wording matches what the packages deliver, the
// free check has one name, and phones reach useful content sooner.
test.describe('audit of 11 Nov 2026', () => {
  test('no page promises more than a package delivers, or gates a quote behind the free check', async ({ page }) => {
    const banned = [
      'Quoted after your free check',
      'Never miss an enquiry',
      'none are missed',
      'each one gets a reply',
      'answers every enquiry',
      'Found & Answered',
      'five to seven pages',
    ];
    for (const path of PAGES) {
      await page.goto(path);
      // Every answer and every package detail, open or not.
      const text = await page.evaluate(() => document.body.textContent ?? '');
      for (const phrase of banned) expect(text, `${path} should not say “${phrase}”`).not.toContain(phrase);
    }
  });

  test('the free check has one name from the hero button to the form', async ({ page }) => {
    await page.goto('/');
    await page.locator('#hero').getByRole('link', { name: 'Get a free website check' }).click();
    await expect(page).toHaveURL(/\/contact\/\?package=check-up#check$/);
    // Round 12 "Plain" (10 Dec 2026): the button's short name everywhere: the form, Home's price list and /pricing/.
    await expect(page.locator('#check-title')).toHaveText('Free website check');
    // Round 15: Home's price list is gone. "Cut" (21 Dec 2026): the menu's button uses the same name.
    await page.goto('/');
    await page.locator('[data-header] [data-menu] summary').click();
    await expect(page.locator('[data-menu-panel] .menu__reach .btn')).toHaveText('Get a free website check');
    await page.goto('/pricing/');
    await expect(page.locator('#pkg-check-up-q')).toHaveText('Free website check');
    await page.goto('/services/');
    await expect(page.locator('#check').getByRole('link')).toHaveText('Get a free website check');
  });

  test('published prices agree everywhere, and the check stays optional', async ({ page }) => {
    // Round 15: the hero's starting price and "What I do" said them on Home.
    // "Cut" (21 Dec 2026): Home has none (its description still names the starting price); /services/ gives each
    // service's price beside it, the same as /pricing/.
    await page.goto('/');
    await expect(page.locator('meta[name="description"]')).toHaveAttribute('content', /from \$1,950 CAD/);
    await page.goto('/services/');
    expect(await page.locator('.opening ~ .scene [data-price]').allInnerTexts()).toEqual(['$1,950 CAD', '$3,350 CAD', 'Quoted by scope', '$650 CAD', 'Pilot, quoted by scope']);
    await expect(page.locator('#check')).toContainText('Free, with no obligation.');
    await page.goto('/pricing/');
    await expect(page.locator('main')).toContainText('$975 at the start and $975 when those checks pass');
  });

  test('presenter mode: ?present=1 enlarges the type, stays on across pages, and arrow keys move section by section', async ({ page }) => {
    await page.setViewportSize({ width: 1440, height: 900 });
    await page.goto('/?present=1');
    await expect(page.locator('html')).toHaveAttribute('data-present', '');
    expect(await page.evaluate(() => getComputedStyle(document.documentElement).fontSize)).toBe('18px');
    await page.keyboard.press('ArrowRight');
    await expect.poll(() => page.evaluate(() => scrollY)).toBeGreaterThan(200);
    await page.goto('/vision/');
    await expect(page.locator('html')).toHaveAttribute('data-present', '');
    await page.goto('/?present=0');
    await expect(page.locator('html')).not.toHaveAttribute('data-present', '');
  });

  test('the vision page: founder story for partners, linked from the footer, with real shipped work', async ({ page }) => {
    // D3 (design upgrade, 17 Nov 2026): linked from the footer's Pages column (was the menu and the hero).
    // "Cut" (21 Dec 2026): from every footer but Home's (the brief's short close), and from the menu on every page.
    await page.goto('/about/');
    await expect(page.locator('footer nav[aria-label="Footer"] a[href="/vision/"]')).toHaveText('Vision');
    await page.goto('/');
    await expect(page.locator('[data-menu-panel] a[href="/vision/"]').first()).toBeAttached();
    await page.goto('/vision/');
    await expect(page.locator('h1')).toContainText('Local businesses do the work.');
    for (const href of ['/work/nest-and-rest-cleaning/', '/work/samp-hair-spa/', '/services/']) await expect(page.locator(`main a[href="${href}"]`).first()).toBeVisible();
    await expect(page.locator('main')).not.toContainText('CHECKMATE');
    // 15 Dec 2026: the breadcrumb it shows is in its structured data too (Home → Vision). A preview build has no site
    // address, so there the list is left out; scripts/seo-check.mjs checks it on the production build.
    await expect(page.locator('nav[aria-label="Breadcrumb"]')).toContainText('Vision');
    const ld = await page.$$eval('script[type="application/ld+json"]', (s) => s.map((x) => JSON.parse(x.textContent || '{}')));
    const crumbs = ld.find((b) => b['@type'] === 'BreadcrumbList');
    if (crumbs) expect(crumbs.itemListElement.map((i: { name: string }) => i.name)).toEqual(['Home', 'Vision']);
  });

  // Round 13 "Proof" (10 Dec 2026): the headline was Mann's line in two set lines, with the service and place words in
  // the sentence under it. Round 15 "Day and night" (11 Dec 2026, docs/35-day-and-night.md): one sentence
  // with the face inside it, and the service and place words back in the H1.
  // "Cut" (21 Dec 2026): the brief's opening. The H1 is its one sentence; the name (the home link) and the line above
  // the H1 carry the service and place words, and the title still names the service and the place.
  test('the headline is one sentence; the opening around it keeps the service and place words', async ({ page }) => {
    await page.goto('/');
    // "Pieces" (22 Dec 2026): three words, with the service and the place in the line under them. His name is the header's
    // home link, and the bricks spell it.
    await expect(page.locator('#hero-title')).toHaveText('I build websites.');
    for (const words of ['Web designer', 'Scarborough, Toronto']) await expect(page.locator('#hero p').first()).toContainText(words);
    await expect(page.locator('header a.hdr__home')).toHaveAccessibleName('Mann Patel, home');
    await expect(page).toHaveTitle(/Web Design.*Scarborough, Toronto/);
    await expect(page.locator('#hero .cover__say, #hero-title .cover__line')).toHaveCount(0);
  });

  // Round 12 "Plain" (10 Dec 2026): Home is the owner's questions, each answered in its first line, so any answer can be
  // quoted with its question. The "at a glance" summary stays gone (upgrade report R1.1); the definition opens llms.txt.
  // Round 15 "Day and night" (11 Dec 2026, docs/35-day-and-night.md): each section is labelled by its
  // subject ("Recent work", "What I do"), and its first line is still a sentence that answers it.
  // "Cut" (21 Dec 2026): who, what and where come first, in two short sentences either side of the H1, then the
  // work by name, then the five services by name (Home's longer answers moved to the pages that hold them).
  test('Home is easy to quote: who and what first, then the work and the services by name', async ({ page }) => {
    await page.goto('/');
    // "Pieces" (22 Dec 2026): the same facts in a tenth of the words.
    const said = (await page.locator('#hero h1, #hero p, #me h2, #me p').allInnerTexts()).map((t) => t.replace(/\s+/g, ' ').trim());
    expect(said).toEqual(['I build websites.', 'Web designer in Scarborough, Toronto.', 'Hi, I’m Mann.', 'You work with me. You own the site.']);
    await expect(page.locator('#summary, #where, #details, #faq')).toHaveCount(0);
    await expect(page.locator('#what h2')).toHaveText('Services');
    // Each project's scene is named after its business.
    for (const name of ['Krish Consultancy', 'Samp Hair & Spa', 'Nest & Rest Cleaning']) await expect(page.locator('main').getByRole('heading', { level: 2, name, exact: true })).toHaveCount(1);
  });

  test('phones: the opening picture is sharp enough, small enough, and takes no taps', async ({ browser }) => {
    const context = await browser.newContext({ viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true, deviceScaleFactor: 3 });
    const page = await context.newPage();
    await page.goto('/');
    // "Pieces" (22 Dec 2026): the opening is a render of the bricks, in a portrait cut 840px wide at most. At 3x that is
    // about two thirds of the screen's own pixels, and under 150 KB. It must be the portrait cut, never the wide one.
    const photo = page.locator('#hero .scene__still img');
    await expect(photo).toBeVisible();
    await page.waitForFunction(() => (document.querySelector('#hero .scene__still img') as HTMLImageElement).complete);
    const got = await photo.evaluate(async (img: HTMLImageElement) => {
      const file = await createImageBitmap(await (await fetch(img.currentSrc)).blob());
      return { url: img.currentSrc, w: file.width, h: file.height, drawn: img.getBoundingClientRect().width * devicePixelRatio, bytes: performance.getEntriesByName(img.currentSrc).map((e) => (e as PerformanceResourceTiming).encodedBodySize)[0] };
    });
    expect(got.h, got.url).toBeGreaterThan(got.w);
    expect(got.w, got.url).toBeGreaterThanOrEqual(Math.min(got.drawn, 840) - 1);
    expect(got.bytes, got.url).toBeLessThan(150_000);
    // It is a background: a tap in the middle of the bricks reaches nothing.
    expect(await page.evaluate(() => document.elementFromPoint(195, 260)?.closest('a, button') ?? null)).toBeNull();
    await context.close();
  });

  test('about on a phone: the headline and its button open the page, and the photos follow the story', async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 844 });
    await page.goto('/about/');
    // 23 Nov 2026: About uses the same square portrait as the hero. Round 15 put it in a stack of three prints.
    // "Pieces" (22 Dec 2026): the page opens on his portrait built in bricks (and says so in its text); the two project
    // details still follow the story, as the proof for it.
    await expect(page.locator('main header.opening .scene__still img')).toHaveAttribute('alt', /^Mann Patel /);
    await expect(page.locator('h1')).toBeInViewport({ ratio: 1 });
    await expect(page.locator('main header.opening [data-head-cta]')).toBeInViewport({ ratio: 1 });
    const pos = await page.evaluate(() => {
      const top = (sel: string) => document.querySelector(sel)!.getBoundingClientRect().top + scrollY;
      return { story: top('#story'), proof: top('.ab__proof'), handover: top('#handover') };
    });
    expect(pos.proof).toBeGreaterThan(pos.story);
    expect(pos.proof).toBeLessThan(pos.handover);
    await expect(page.locator('.ab__proof img')).toHaveCount(2);
    await noHorizontalOverflow(page);
    // Desktop: the picture fills the opening, with the words in one column of it.
    await page.setViewportSize({ width: 1440, height: 900 });
    const side = await page.evaluate(() => {
      const view = document.querySelector('main header.opening .scene__pin')!.getBoundingClientRect();
      const words = document.querySelector('main header.opening h1')!.getBoundingClientRect();
      return { full: view.width >= innerWidth, column: words.width <= innerWidth * 0.55 };
    });
    expect(side).toEqual({ full: true, column: true });
  });
});

test.describe('desktop layout (14 Nov 2026)', () => {
  // Round 12 "Plain" (10 Dec 2026): one surface, with no section in a band of its own colour.
  // "Cut" (21 Dec 2026): the brief's three surfaces: an ink opening, warm paper for the work, a quiet ink close. So
  // each page opens on ink, its sections are paper (or the page's own paper), and the footer is ink; nothing else.
  // "Pieces" (22 Dec 2026): the brand's three colours are the rooms: ink, cream and lime. Every scene, every section and
  // the footer stand in one of them, and nothing else is a ground. The questions and the close are on ink; guides are on
  // cream, because they are for reading.
  test('three rooms: every scene is ink, cream or lime; the questions and the close are on ink, a guide on cream', async ({ page }) => {
    const INK = 'rgb(11, 11, 10)', CREAM = 'rgb(242, 241, 236)', LIME = 'rgb(212, 248, 74)', NONE = 'rgba(0, 0, 0, 0)';
    await page.setViewportSize({ width: 1440, height: 900 });
    for (const path of ['/', '/services/', '/pricing/', '/work/', '/about/', '/contact/']) {
      await page.goto(`${path}?pieces=still`);
      const rooms = await page.$$eval('.scene', (els) => els.map((e) => getComputedStyle(e).backgroundColor));
      expect(rooms.length, path).toBeGreaterThan(0);
      for (const bg of rooms) expect([INK, CREAM, LIME], `${path} scene`).toContain(bg);
      if (path === '/') expect(new Set(rooms).size, 'Home moves through all three').toBe(3);
      const answers = await page.$$eval('main [data-fold]', (els) =>
        els.map((e) => {
          let n: Element | null = e;
          while (n && getComputedStyle(n).backgroundColor === 'rgba(0, 0, 0, 0)') n = n.parentElement;
          return n ? getComputedStyle(n).backgroundColor : 'none';
        }),
      );
      for (const bg of answers) expect(bg, `${path} answers`).toBe(INK);
      expect([INK, NONE], `${path} close`).toContain(await page.locator('footer').evaluate((e) => getComputedStyle(e).backgroundColor));
    }
    await page.goto('/guides/how-to-get-more-google-reviews/');
    expect(await page.locator('main .paper').first().evaluate((e) => getComputedStyle(e).backgroundColor)).toBe(CREAM);
  });

  // Round 15 "Day and night": "What I do" set three services side by side, with icons, names and prices.
  // "Cut" (21 Dec 2026): Home names the five services as one list of full-width rows, each a link at least 44px tall.
  // "Pieces" (22 Dec 2026): five names on one left edge, over their shapes; each link is as wide as its name.
  test('the home services are one list of five rows, aligned and easy to tap', async ({ page }) => {
    await page.setViewportSize({ width: 1440, height: 900 });
    await page.goto('/?pieces=still');
    const rows = await page.$$eval('#what .things__a', (els) =>
      els.map((e) => {
        const r = e.getBoundingClientRect();
        return { left: Math.round(r.left), tall: r.height >= 43.5 };
      }),
    );
    expect(rows).toHaveLength(5);
    expect(new Set(rows.map((r) => r.left)).size).toBe(1);
    expect(rows.every((r) => r.tall)).toBe(true);
    await expect(page.locator('#what .svc__icon, #what .svc__price')).toHaveCount(0);
  });

  // Round 12 "Plain" (10 Dec 2026): the tiles and the side-by-side table were removed; each offer was a section of the
  // same index grid, its name in the question column.
  // Round 18 (13 Dec 2026, docs/38-showcase-and-pricing.md): Mann asked for a proper arrangement of the prices, so the
  // offers are cards side by side again, three to a row: the three core packages, then the fix, care and the free check.
  // Still no table, and no badge says which one is popular.
  // "Cut" (21 Dec 2026): the brief's buying decision. A website and a booking website side by side on desktop (stacked
  // on phones); then the Google setup, the fix, care and the free check as rows under them.
  test('pricing: the website and the booking website side by side, the rest in rows, and the free check links to its form', async ({ page }) => {
    await page.setViewportSize({ width: 1440, height: 900 });
    await page.goto('/pricing/');
    const cards = await page.$$eval('section.pkg, #pkg-check-up', (els) =>
      els.map((e) => {
        const r = e.getBoundingClientRect();
        return { id: e.id, top: Math.round(r.top + scrollY), left: Math.round(r.left), w: Math.round(r.width), h: Math.round(r.height) };
      }),
    );
    expect(cards.map((c) => c.id)).toEqual(['pkg-website-launch', 'pkg-website-enquiry', 'pkg-local-visibility', 'pkg-website-fix', 'pkg-care', 'pkg-check-up']);
    const [site, booking, ...rows] = cards;
    expect(site.top).toBe(booking.top);
    expect(site.h).toBe(booking.h);
    expect(booking.left).toBeGreaterThanOrEqual(site.left + site.w);
    for (const [i, row] of rows.entries()) {
      expect(row.top, row.id).toBeGreaterThanOrEqual(i ? rows[i - 1].top + rows[i - 1].h - 1 : site.top + site.h);
      expect(row.left, row.id).toBe(site.left);
    }
    await expect(page.locator('#pkg-check-up').getByRole('link', { name: 'Get a free website check' })).toHaveAttribute('href', '/contact/?package=check-up#check');
    await expect(page.locator('main table')).toHaveCount(0);
    expect(await page.locator('main').innerText()).not.toMatch(/most popular|best value|% off|limited time/i);
    // On a phone the cards are one under the other, with nothing off the side.
    await page.setViewportSize({ width: 390, height: 844 });
    const lefts = await page.$$eval('section.pkg, #pkg-check-up', (els) => els.map((e) => Math.round(e.getBoundingClientRect().left)));
    expect(new Set(lefts).size).toBe(1);
    await noHorizontalOverflow(page);
  });
});

test.describe('sharing images (Nov 2026 audit fixes)', () => {
  /** Width and height from a PNG's IHDR or a JPEG's start-of-frame marker. */
  const imageSize = (b: Buffer): [number, number] => {
    if (b[0] === 0x89 && b[1] === 0x50) return [b.readUInt32BE(16), b.readUInt32BE(20)];
    let i = 2;
    while (i < b.length) {
      if (b[i] !== 0xff) return [0, 0];
      const marker = b[i + 1];
      // SOF0 to SOF15, except DHT (C4), JPG (C8) and DAC (CC): height then width.
      if (marker >= 0xc0 && marker <= 0xcf && ![0xc4, 0xc8, 0xcc].includes(marker)) return [b.readUInt16BE(i + 7), b.readUInt16BE(i + 5)];
      i += 2 + b.readUInt16BE(i + 2);
    }
    return [0, 0];
  };
  test('every page has its own 1200 × 630 card, drawn at build time (case studies keep theirs)', async ({ page, request }) => {
    const seen = new Map<string, string>();
    for (const path of PAGES) {
      await page.goto(path);
      const og = await page.locator('meta[property="og:image"]').getAttribute('content');
      const image = new URL(og!, page.url()).pathname;
      // Case-study cards are JPEG since 22 Nov 2026 (upgrade report R2.4); every other card is drawn at build time, also as a
      // JPEG since it shows the page's own scene (Pieces, 22 Dec 2026).
      if (path.startsWith('/work/') && path !== '/work/') expect(image, path).toMatch(/^\/og\/work-[a-z-]+\.jpg$/);
      else expect(image, path).toMatch(/^\/og\/p\/[a-z0-9-]+\.jpg$/);
      expect(seen.get(image), `${path} shares ${image} with ${seen.get(image)}`).toBeUndefined();
      seen.set(image, path);
      const res = await request.get(image);
      expect(res.status(), image).toBe(200);
      expect(imageSize(await res.body()), image).toEqual([1200, 630]);
      expect(await page.locator('meta[property="og:image:alt"]').getAttribute('content'), path).toBeTruthy();
    }
  });
});

test.describe('North York page (Nov 2026 audit fixes)', () => {
  const src = readFileSync('src/data/areas.ts', 'utf8');
  const entry = src.split(/(?=\bslug:\s*')/).find((e) => e.startsWith("slug: 'north-york'")) ?? '';
  // A draft while the neighbourhoods are missing or the local example is null (areaIsDraft in src/data/areas.ts).
  const NORTH_YORK_DRAFT = (entry.match(/\bneighbourhoods:\s*(null|\[\s*\]|\[)/) || [])[1] !== '[' || /\blocalExample:\s*null\b/.test(entry);

  test('the Scarborough page’s structure with its own copy; a marked draft until the neighbourhoods and an example are in', async ({ page }) => {
    await page.goto('/web-design-north-york/');
    await expect(page.locator('h1')).toHaveText(/A web designer for\s+North York small businesses/);
    await expect(page.locator('nav[aria-label="Breadcrumb"]')).toContainText('Web design in North York');
    // Real local work only: Nest & Rest Cleaning serves North York (its case study says so).
    await expect(page.locator('main a[href="/work/nest-and-rest-cleaning/"]').first()).toBeAttached();
    await expect(page.locator('main a[href="/work/samp-hair-spa/"]')).toHaveCount(0);
    const blocks = await page.locator('script[type="application/ld+json"]').allTextContents();
    const types = blocks.map((b) => JSON.parse(b)['@type']);
    expect(types).toEqual(expect.arrayContaining(['ProfessionalService', 'FAQPage', ...(types.includes('BreadcrumbList') ? ['BreadcrumbList'] : [])]));
    expect(await page.locator('main section').last().getAttribute('id')).toBe('check');
    if (NORTH_YORK_DRAFT) await expect(page.locator('[data-draft]')).toContainText('Draft, not published');
    // Mann serves every neighbourhood (15 Nov 2026), or a "To confirm" note while the list is missing. SEO audit, 20 Dec
    // 2026: the page says where in North York in two plain sentences instead of listing 53 names (changed on purpose).
    if (/\bneighbourhoods:\s*\[\s*'/.test(entry)) {
      await expect(page.locator('#ar-areas h2')).toHaveText('Where in North York?');
      await expect(page.locator('[data-neighbourhoods] li')).toHaveCount(0);
      await expect(page.locator('[data-local]')).toContainText('Nest & Rest');
      // Each area page says something of its own.
      const ny = await page.locator('[data-local]').innerText();
      await page.goto('/web-design-scarborough/');
      expect(await page.locator('[data-local]').innerText()).not.toBe(ny);
      await page.goto('/web-design-north-york/');
    } else await expect(page.locator('[data-neighbourhoods] [data-confirm]')).toBeVisible();
    if (/\blocalExample:\s*null\b/.test(entry)) await expect(page.locator('main [data-confirm]').first()).toBeVisible();
    // Footer link (previews show drafts; production links it only once it is published).
    await expect(page.locator('footer a[href="/web-design-north-york/"]')).toHaveText('Web design in North York');
  });
});

test.describe('competitor gap work (16 Nov 2026)', () => {
  const site = readFileSync('src/data/site.ts', 'utf8');
  // The owner inputs are null until Mann sends them; these tests follow the source either way (BOOKING_SET: top of file).
  const REVIEW_LINK_SET = !/\breviewUrl: null\b/.test(site);
  const YOUTUBE_SET = !/const youtubeUrl: string \| null = null;/.test(site);
  const FACEBOOK_SET = !/\{ id: 'facebook', label: 'Facebook', url: null \}/.test(site);

  // 22 Nov 2026 (upgrade report R4.2): the numbered eyebrows ("01 / Work in the wild" and so on) are gone; the heading
  // names each section. The questions keep a plain, sentence-case label.
  test('home: each section heading says what it is about, with no numbered eyebrow, and the anchors stay', async ({ page }) => {
    await page.goto('/');
    // Round 12 "Plain" (10 Dec 2026): each heading is the owner's own question, in the order they would ask it.
    // Round 15 "Day and night": a short label per section, in the portfolio's order; the questions keep their section.
    // "Cut" (21 Dec 2026): two sections after the opening, each with a short label (the brief's words).
    // "Pieces" (22 Dec 2026): one short heading to a scene, and the old anchors still land on the same subjects.
    const sections: [string, string][] = [
      ['#designed', 'Designed for you.'],
      ['#phones', 'Made for phones.'],
      ['#booked', 'Easy to book.'],
      ['#work', 'Krish Consultancy'],
      ['#what', 'Services'],
      ['#me', 'Hi, I’m Mann.'],
      ['#yours', 'Now your name.'],
      ['#talk', 'One message starts it.'],
    ];
    for (const [id, h2] of sections) {
      const section = page.locator(id);
      await expect(section.getByRole('heading', { level: 2 }).first()).toHaveText(h2);
      await expect(section.locator('.eyebrow:not(.eyebrow--plain)')).toHaveCount(0);
    }
    // The questions are the body face, sentence case and never tracked out (no mono capitals). Large type may be set a
    // hair tighter (round 12: -0.01em at heading sizes), never wider. Home asks none now; /services/ asks "Where do you
    // work?" as a section heading.
    await page.goto('/services/');
    const style = await page.locator('#faq .ix__q').evaluate((e) => {
      const cs = getComputedStyle(e);
      return { transform: cs.textTransform, spacing: cs.letterSpacing, family: cs.fontFamily };
    });
    expect(style.transform).toBe('none');
    expect(style.spacing === 'normal' ? 0 : parseFloat(style.spacing)).toBeLessThanOrEqual(0);
    expect(style.family).not.toMatch(/mono/i);
    await page.goto('/');
    expect(await page.locator('main').innerText()).not.toMatch(/\b0\d \/ /);
    // Links to the old section names still land on the section that answers the same question.
    // Round 15: who and how moved to Story (About).
    // "Cut" (21 Dec 2026): + the sections that left Home (where, details, prices).
    for (const [from, to] of [['what-i-do', '/#what'], ['with-me', '/about/'], ['how-i-work', '/about/#process'], ['check', '/contact/?package=check-up#check'], ['where', '/services/#faq'], ['details', '/work/#details'], ['prices', '/pricing/']]) {
      await page.goto(`/#${from}`);
      await page.waitForURL((u) => u.pathname + u.search + u.hash === to);
    }
  });

  test('every FAQ question is an h3 inside its summary, set exactly like the summary', async ({ page }) => {
    // Round 12 "Plain": /services/ has one question ("Where do you work?"), answered as its own section (an h2), so it has
    // no accordion; the FAQ schema test checks that its question is shown.
    // "Cut" (21 Dec 2026): not Home, which has no questions now (the FAQ data test checks that).
    for (const path of ['/pricing/', '/services/web-design/', '/web-design-scarborough/', '/websites-for-cleaning-companies/']) {
      await page.goto(path);
      const faqs = page.locator('details.acc:has(.acc__q)');
      expect(await faqs.count(), path).toBeGreaterThan(0);
      for (const d of await faqs.all()) await expect(d.locator(':scope > summary > h3.acc__q')).toHaveCount(1);
      const same = await page.locator('details.acc summary:has(.acc__q)').first().evaluate((s) => {
        const a = getComputedStyle(s);
        const b = getComputedStyle(s.querySelector('.acc__q')!);
        return ['fontSize', 'fontWeight', 'letterSpacing', 'lineHeight', 'color', 'marginTop', 'marginBottom'].every(
          (k) => (k.startsWith('margin') ? b[k as 'marginTop'] === '0px' : a[k as 'fontSize'] === b[k as 'fontSize']),
        );
      });
      expect(same, path).toBe(true);
    }
  });

  test('booking, review link, YouTube and Facebook appear only once Mann adds their links', async ({ page }) => {
    for (const path of ['/contact/', '/pricing/', '/web-design-scarborough/']) {
      await page.goto(path);
      const booking = page.locator('main a[data-booking]');
      if (BOOKING_SET) {
        await expect(booking).toHaveCount(1);
        await expect(booking).toHaveAttribute('target', '_blank');
        await expect(booking).toHaveAttribute('rel', /noopener/);
        await expect(booking).toHaveAccessibleName('Book a 15-minute call (opens in a new tab)');
      } else await expect(booking).toHaveCount(0);
    }
    await page.goto('/about/');
    await expect(page.locator('footer a[data-review-link]')).toHaveCount(REVIEW_LINK_SET ? 1 : 0);
    const elsewhere = page.locator('#elsewhere');
    // Round 12 "Plain": the heading is a plain label (no full stop), and each row's name is its link text.
    await expect(elsewhere.getByRole('heading', { level: 2 })).toHaveText('Find me elsewhere');
    for (const name of ['Google Maps', 'LinkedIn', 'GitHub']) await expect(elsewhere.getByRole('link', { name: new RegExp(`^${name} `) })).toHaveCount(1);
    await expect(elsewhere.getByRole('link', { name: /^YouTube / })).toHaveCount(YOUTUBE_SET ? 1 : 0);
    await expect(elsewhere.getByRole('link', { name: /^Facebook / })).toHaveCount(FACEBOOK_SET ? 1 : 0);
  });
});

test.describe('competitor gap work, new pages (16 Nov 2026)', () => {
  test('website redesign page: its own search, both packages, linked from /services/, /pricing/ and web design, ends with the free check', async ({ page }) => {
    await page.goto('/services/website-redesign/');
    await expect(page).toHaveTitle('Website Redesign in Toronto | Mann Patel');
    await expect(page.locator('h1')).toHaveText(/Website redesign\s+for Toronto small businesses/);
    await expect(page.locator('main')).toContainText('$1,950');
    await expect(page.locator('main')).toContainText('$450–$850');
    // No case-study cards: both projects are new builds (the shared "Based in Scarborough" line still names them).
    await expect(page.locator('main .sp__work')).toHaveCount(0);
    expect(await page.locator('main section').last().getAttribute('id')).toBe('check');
    for (const from of ['/services/', '/pricing/', '/services/web-design/']) {
      await page.goto(from);
      await expect(page.locator('main a[href="/services/website-redesign/"]').first(), from).toBeAttached();
    }
  });

  test('pricing: "Which package fits?" maps requests to existing packages, and the FAQ heading is a question', async ({ page }) => {
    await page.goto('/pricing/');
    const fit = page.locator('#fit');
    // Round 12 "Plain": asked the way an owner would.
    await expect(fit.getByRole('heading', { level: 2 })).toHaveText('Which one do I need?');
    // "Cut" (21 Dec 2026): the answers use the five public service names.
    await expect(fit).toContainText('Website Design & Redesign, $1,950');
    await expect(fit).toContainText('Website Fix, $450–$850');
    // Every price question is asked as a question, under a plain heading.
    await expect(page.locator('#pr-faq-q')).toHaveText('Questions about prices');
    for (const q of await page.locator('#pr-faq .acc__q').allInnerTexts()) expect(q.trim()).toMatch(/\?$/);
  });

  test('the pages for a trade are linked from Home and from every footer', async ({ page }) => {
    // SEO audit, 20 Dec 2026: before this they were reached only from Services, the case studies and the guides.
    // "Cut" (21 Dec 2026): Home's footer is the brief's short close, so on Home they are in the menu's site index (in
    // the page's HTML, open or closed); every other page keeps them in the footer too.
    await page.goto('/');
    for (const slug of ['websites-for-cleaning-companies', 'websites-for-salons-and-spas'])
      await expect(page.locator(`[data-header] [data-menu-panel] a[href="/${slug}/"]`), `/ menu → ${slug}`).toHaveCount(1);
    for (const path of ['/contact/', '/about/']) {
      await page.goto(path);
      for (const slug of ['websites-for-cleaning-companies', 'websites-for-salons-and-spas'])
        await expect(page.locator(`footer .ftr__col a[href="/${slug}/"]`), `${path} footer → ${slug}`).toHaveCount(1);
    }
  });

  test('the footer links the Google Business Profile by its share link, as every visible Maps link does', async ({ page }) => {
    // SEO audit, 20 Dec 2026: the full cid address is for structured data only; Google answers CI's link checker on it
    // with 403, so a visible link to it fails the build.
    await page.goto('/about/');
    const pin = page.locator('footer a[data-contact="gbp"]');
    await expect(pin).toHaveCount(1);
    await expect(pin).toHaveAttribute('href', 'https://maps.app.goo.gl/dYccTa9jQJczpeac6');
    await expect(page.locator('footer a[href^="https://www.google.com/maps"]')).toHaveCount(0);
  });

  test('review management and online booking have their own sections, linked from the pages that mention them', async ({ page }) => {
    // SEO audit, 20 Dec 2026: a heading and an anchor each, so the pages that mention them can link straight there.
    await page.goto('/services/local-visibility/');
    // Not #reviews: that is the Reviews entry in the page's service list, where /services/#reviews forwards.
    await expect(page.locator('#review-management')).toHaveCount(1);
    await expect(page.locator('#review-management').getByRole('heading', { level: 2 })).toHaveText('Review management');
    await expect(page.locator('#review-management')).toContainText('No one can promise how many reviews');
    await page.goto('/services/enquiry-follow-up/');
    await expect(page.locator('#online-booking')).toHaveCount(1);
    await expect(page.locator('#online-booking').getByRole('heading', { level: 2 })).toHaveText('Online booking');
    await expect(page.locator('#online-booking')).toContainText('A booking request is not a booking');
    const linksTo = {
      '/services/local-visibility/#review-management': ['/services/', '/pricing/', '/guides/how-to-get-more-google-reviews/', '/websites-for-cleaning-companies/', '/websites-for-salons-and-spas/'],
      '/services/enquiry-follow-up/#online-booking': ['/services/', '/pricing/', '/websites-for-cleaning-companies/', '/websites-for-salons-and-spas/'],
    };
    for (const [target, from] of Object.entries(linksTo)) {
      for (const path of from) {
        await page.goto(path);
        await expect(page.locator(`main a[href="${target}"]`).first(), `${path} → ${target}`).toBeAttached();
      }
    }
  });

  test('Markham, Pickering, East York and Ajax: drafts with a note until Mann lists the neighbourhoods', async ({ page }) => {
    const src = readFileSync('src/data/areas.ts', 'utf8');
    for (const [slug, name] of [['markham', 'Markham'], ['pickering', 'Pickering'], ['east-york', 'East York'], ['ajax', 'Ajax']]) {
      const entry = src.split(/(?=\bslug:\s*')/).find((e) => e.startsWith(`slug: '${slug}'`)) ?? '';
      const draft = (entry.match(/\bneighbourhoods:\s*(null|\[\s*\]|\[)/) || [])[1] !== '[';
      await page.goto(`/web-design-${slug}/`);
      await expect(page.locator('h1'), slug).toContainText(name);
      expect(await page.locator('main section').last().getAttribute('id')).toBe('check');
      if (draft) {
        await expect(page.locator('[data-draft]')).toContainText('Draft, not published');
        await expect(page.locator('[data-neighbourhoods] [data-confirm]')).toBeVisible();
      }
      // Never an empty "Local work" list: no project here yet, so no section.
      await expect(page.locator('#ar-work-title')).toHaveCount(0);
    }
  });
});

test.describe('Website Playbook, SEO foundations (16 Nov 2026)', () => {
  test('AI search and Website care are linked from /services/ and from the footer of every page', async ({ page }) => {
    // "Cut" (21 Dec 2026): on Home, from the menu's site index (Home's footer is the brief's short close).
    await page.goto('/');
    for (const href of ['/services/ai-search-optimization/', '/services/website-care/'])
      await expect(page.locator(`[data-header] [data-menu-panel] a[href="${href}"]`), `/ menu → ${href}`).toHaveCount(1);
    for (const path of ['/services/', '/about/', '/guides/how-much-does-a-website-cost-in-toronto/']) {
      await page.goto(path);
      for (const href of ['/services/ai-search-optimization/', '/services/website-care/'])
        await expect(page.locator(`footer a[href="${href}"]`), `${path} footer → ${href}`).toHaveCount(1);
    }
    await page.goto('/services/');
    for (const href of ['/services/ai-search-optimization/', '/services/website-care/'])
      await expect(page.locator(`main a[href="${href}"]`).first(), href).toBeAttached();
  });

  test('the business serves only published areas, plus Toronto (drafts stay out of the structured data)', async ({ page }) => {
    await page.goto('/');
    const blocks = await page.$$eval('script[type="application/ld+json"]', (s) => s.map((x) => JSON.parse(x.textContent || '{}')));
    const biz = blocks.find((b) => b['@type'] === 'ProfessionalService');
    const served = JSON.stringify(biz.areaServed);
    expect(served).toMatch(/Scarborough.*North York.*Toronto/);
    // Read each area's switch from its entry, as the area-page tests do, so publishing one never turns this red.
    const src = readFileSync('src/data/areas.ts', 'utf8');
    for (const [slug, name] of [['markham', 'Markham'], ['pickering', 'Pickering'], ['east-york', 'East York'], ['ajax', 'Ajax']]) {
      const entry = src.split(/(?=\bslug:\s*')/).find((e) => e.startsWith(`slug: '${slug}'`)) ?? '';
      const draft = (entry.match(/\bneighbourhoods:\s*(null|\[\s*\]|\[)/) || [])[1] !== '[' || /\blocalExample:\s*null\b/.test(entry);
      if (draft) expect(served, name).not.toContain(name);
    }
  });
});

test.describe('Website Playbook, conversion tracking (16 Nov 2026)', () => {
  // Every generate_lead also fires a DOM event, `mp:lead` (src/scripts/analytics.ts), so the lead count can be read
  // here without GA4.
  test.beforeEach(async ({ page }) => {
    await page.addInitScript(() => {
      const w = window as unknown as { __leads: unknown[] };
      w.__leads = [];
      document.addEventListener('mp:lead', (e) => w.__leads.push((e as CustomEvent).detail));
    });
  });
  const leads = (page: Page) => page.evaluate(() => (window as unknown as { __leads: Record<string, unknown>[] }).__leads);
  /** Answer the POST to /api/enquiry/ with this response instead of the server (the token GET still goes through). */
  const answerPost = (page: Page, answer: (r: import('@playwright/test').Route) => Promise<void>) =>
    page.route('**/api/enquiry/', (r) => (r.request().method() === 'POST' ? answer(r) : r.continue()));
  // The endpoint's accepted answer (src/lib/enquiry/handler.ts). Answered here rather than by the server, whose limit
  // of 5 sends in 10 minutes the rest of the suite already reaches; the real path is covered by the enquiry form tests.
  const accepted = (id: string) => ({ status: 200, json: { ok: true, id, acknowledgement: 'not-configured' } });

  test('generate_lead fires only once /api/enquiry accepts the brief: never on the click, an error or a failure', async ({ page }) => {
    await page.goto('/contact/');
    const send = page.getByRole('button', { name: 'Send my brief' });
    const next = page.getByRole('button', { name: 'Continue' });
    await page.locator('#f-name').fill('Lead Test');
    await page.locator('#f-email').fill('lead-test@example.ca');
    await next.click();
    await page.locator('label.area', { hasText: 'ChatGPT & Google Business Profiles' }).click();
    await next.click();
    // Too short: the browser's own check stops it, nothing is sent.
    await page.locator('#f-message').fill('Short');
    await send.click();
    await expect(page.locator('#e-message')).not.toBeEmpty();
    expect(await leads(page)).toEqual([]);

    await page.locator('#f-message').fill(`Lead tracking test ${Date.now()}: a salon that needs booking requests.`);
    // The server refuses it, fails, or can't be reached: still no lead.
    await answerPost(page, (r) => r.fulfill({ status: 422, json: { ok: false, code: 'validation', message: 'Please check the form.' } }));
    await send.click();
    await expect(page.locator('[data-brief] [data-success]')).toHaveCount(0);
    await answerPost(page, (r) => r.fulfill({ status: 500, json: { ok: false } }));
    await send.click();
    await expect(page.locator('[data-brief] [data-copy-brief]')).toBeVisible();
    await answerPost(page, (r) => r.abort());
    await send.click();
    await expect(page.locator('[data-brief] [data-copy-brief]')).toBeVisible();
    expect(await leads(page)).toEqual([]);

    // Accepted: exactly one lead.
    await page.unrouteAll({ behavior: 'wait' });
    await answerPost(page, (r) => r.fulfill(accepted('enq_20261116_0000a001')));
    await send.click();
    await expect(page.locator('[data-brief] [data-success]')).toBeVisible();
    expect(await leads(page)).toEqual([expect.objectContaining({ form_id: 'project_brief', lead_source: 'website' })]);
    // The success state offers the booking link only once Mann adds it (src/data/site.ts → bookingUrl).
    const bookingSet = !/export const bookingUrl: string \| null = null;/.test(readFileSync('src/data/site.ts', 'utf8'));
    await expect(page.locator('[data-brief] [data-success] a[data-booking]')).toHaveCount(bookingSet ? 1 : 0);
  });

  test('the free check counts a lead only when the server accepts it', async ({ page }) => {
    await page.goto('/contact/?package=check-up');
    const check = page.locator('[data-check]');
    const stamp = Date.now();
    await page.locator('#c-name').fill('Check Lead Test');
    await page.locator('#c-email').fill(`check-lead-${stamp}@example.ca`);
    await page.locator('#c-website').fill(`check-lead-${stamp}.example.ca`);
    await answerPost(page, (r) => r.fulfill({ status: 500, json: { ok: false } }));
    await check.getByRole('button', { name: 'Request the free check' }).click();
    await expect(check.locator('[data-copy-brief]')).toBeVisible();
    expect(await leads(page)).toEqual([]);

    await page.unrouteAll({ behavior: 'wait' });
    await answerPost(page, (r) => r.fulfill(accepted('enq_20261116_0000a002')));
    await check.getByRole('button', { name: 'Request the free check' }).click();
    await expect(check.locator('[data-success]')).toBeVisible();
    expect(await leads(page)).toEqual([expect.objectContaining({ form_id: 'free_check' })]);
  });

  test('phone, WhatsApp and email clicks are named and placed (?ga_debug=1 logs each event)', async ({ page }) => {
    // In the order they were logged: [name, params].
    const logged: Promise<[string, Record<string, unknown>]>[] = [];
    page.on('console', (msg) => {
      if (!msg.text().startsWith('[analytics]')) return;
      logged.push(Promise.all(msg.args().map((a) => a.jsonValue())).then(([, name, params]) => [name, params]));
    });
    const clickWithoutLeaving = async (selector: string) => {
      // Keep the page: tel:, mailto: and WhatsApp links would otherwise leave it.
      await page.evaluate(() => window.addEventListener('click', (e) => e.preventDefault(), { capture: true }));
      await page.locator(selector).first().click();
    };

    await page.goto('/?ga_debug=1');
    // "Pieces" (22 Dec 2026): Home's email and phone are in its last scene.
    await clickWithoutLeaving('#talk a[data-contact="email"]');
    // D4 (design upgrade, 17 Nov 2026): the contact icons left the hero, and the hero's free-check button carries the
    // "hero" placement. "Cut" (21 Dec 2026): Home's footer is the brief's short close (email and phone), so WhatsApp is
    // clicked where it is offered, on /contact/.
    await clickWithoutLeaving('#hero [data-hero-cta]');
    await page.goto('/contact/?ga_debug=1');
    await clickWithoutLeaving('main a[data-contact="whatsapp"]');
    await clickWithoutLeaving('main a[data-contact="phone"]');
    await expect.poll(() => logged.length).toBeGreaterThanOrEqual(7);
    const events = await Promise.all(logged);

    const named = events.filter(([n]) => n.endsWith('_click') && n !== 'contact_click' && n !== 'cta_click');
    expect(named).toEqual([
      ['email_click', { location: 'talk' }],
      ['whatsapp_click', { location: 'contact' }],
      ['phone_click', { location: 'contact' }],
    ]);
    expect(events.find(([n]) => n === 'cta_click')?.[1]).toMatchObject({ cta: 'free_check', location: 'hero' });
    // The older contact_click still goes out alongside.
    expect(events.filter(([n]) => n === 'contact_click').map(([, p]) => p.method)).toEqual(['email', 'whatsapp', 'phone']);
  });
});

test.describe('Website Playbook, accessibility and brand (16 Nov 2026)', () => {
  /**
   * Visible targets under `selector` smaller than 44 × 44px (half a pixel of rounding allowed). Layout size
   * (offsetWidth/Height), not the box on screen: entrance animations scale elements while they run.
   */
  const tooSmall = (page: Page, selector: string) =>
    page.$$eval(selector, (els) =>
      (els as HTMLElement[])
        // checkVisibility(): "Cut" (21 Dec 2026), the closed menu's links are laid out but not shown (a closed <details>).
        .filter((e) => e.offsetWidth > 0 && e.offsetHeight > 0 && getComputedStyle(e).visibility !== 'hidden' && e.checkVisibility())
        .map((e) => ({ name: (e.textContent || e.getAttribute('aria-label') || '').trim().replace(/\s+/g, ' ').slice(0, 30), w: e.offsetWidth, h: e.offsetHeight }))
        .filter((t) => t.w < 43.5 || t.h < 43.5),
    );
  // Round 12 "Plain" (10 Dec 2026): the footer's links by their places (a link inside a sentence is exempt, as in WCAG).
  // "Cut" (21 Dec 2026): + the menu's summary (it is the Menu button now) and the footer's base row (.ftr__base).
  const TARGETS =
    'header a, header button, header summary, footer .ftr__col li a, footer .ftr__reach a, footer .ftr__base a, footer button, .sl__btn, .ca__btn, a.btn, button.btn';

  for (const viewport of [{ width: 390, height: 844 }, { width: 1440, height: 900 }]) {
    test(`nav links, buttons and social icons are at least 44 × 44px (${viewport.width}px)`, async ({ page }) => {
      await page.setViewportSize(viewport);
      for (const path of ['/', '/contact/', '/about/']) {
        await page.goto(path);
        expect(await tooSmall(page, TARGETS), path).toEqual([]);
      }
      await page.goto('/guides/how-much-does-a-website-cost-in-toronto/');
      expect(await tooSmall(page, '.crumbs a'), 'guide breadcrumb').toEqual([]);
      await page.goto('/services/web-design/');
      expect(await tooSmall(page, '.crumbs a'), 'service breadcrumb').toEqual([]);
      if (viewport.width < 600) {
        await page.locator('[data-header] [data-menu] summary').click();
        expect(await tooSmall(page, '[data-menu-panel] a, [data-menu-panel] button'), 'phone menu').toEqual([]);
      } else {
        await page.goto('/privacy/');
        await expect(page.locator('[data-toc] a').first()).toBeVisible();
        expect(await tooSmall(page, '[data-toc] a'), 'privacy contents').toEqual([]);
      }
    });
  }

  test('social links are named "Mann Patel on …"', async ({ page }) => {
    await page.goto('/about/');
    const labels = await page.locator('.sl__btn').evaluateAll((els) => els.map((e) => e.getAttribute('aria-label')));
    expect(labels.length).toBeGreaterThan(0);
    for (const l of labels) expect(l).toMatch(/^Mann Patel on \S/);
  });

  test('the wordmark is an image named "Mann Patel"; names, titles and H1s use Latin letters; lang is en-CA', async ({ page }) => {
    // "Pieces" (22 Dec 2026): the header's, on every page.
    for (const [path, sel] of [['/', 'header a[data-home-name]'], ['/about/', 'header a.hdr__home']]) {
      await page.goto(path);
      const home = page.locator(sel);
      await expect(home, path).toHaveAccessibleName('Mann Patel, home');
      await expect(home.locator('svg'), path).toHaveAttribute('role', 'img');
      await expect(home.locator('svg'), path).toHaveAccessibleName('Mann Patel');
    }
    for (const path of ['/', '/about/', '/contact/', '/services/web-design/', '/guides/', '/work/nest-and-rest-cleaning/', '/no-such-page/']) {
      await page.goto(path);
      await expect(page.locator('html'), path).toHaveAttribute('lang', 'en-CA');
      await expect(page.locator('meta[property="og:site_name"]'), path).toHaveAttribute('content', 'Mann Patel');
      expect(await page.title(), path).not.toContain('Λ');
      expect(await page.locator('h1').first().innerText(), path).not.toContain('Λ');
    }
  });

  // Round 12 "Plain" (10 Dec 2026): one dark surface (the light "Selected work" band is gone), so one ring everywhere. The
  // light-surface tokens stay for any light panel that sets --focus to them.
  // Round 15 "Day and night" (11 Dec 2026, docs/35-day-and-night.md): the work pages are day, so their ring is ink; Story
  // and Vision are night, and keep the lime ring. Same width and offsets on both.
  test('focus rings: 2px, 2px off (4px for buttons), ink by day and lime at night', async ({ page }) => {
    const ring = async (selector: string) => {
      const el = page.locator(selector).first();
      await el.focus();
      return el.evaluate((e) => {
        const s = getComputedStyle(e);
        return [s.outlineStyle, s.outlineWidth, s.outlineColor, s.outlineOffset];
      });
    };
    // "Cut" (21 Dec 2026): ink opening and close (lime ring), warm paper for the work (ink ring), on every page.
    const LIME = 'rgb(212, 248, 74)';
    // "Pieces" (22 Dec 2026): the ring follows the room: lime on ink, ink on cream and on lime.
    const INK = 'rgb(11, 11, 10)';
    // Buttons sit their ring 4px off; text links 2px.
    for (const [path, sel, colour, offset] of [
      ['/', '#hero a.btn', LIME, '4px'],
      ['/', '#phones ~ .scene.ink a.lk', LIME, '2px'],
      ['/', '.scene.lime a.btn, .scene.paper a.btn', INK, '4px'],
      ['/services/', 'footer nav[aria-label="Footer"] a', LIME, '2px'],
      ['/services/', '#faq summary', LIME, '2px'],
      ['/guides/how-to-get-more-google-reviews/', 'main .paper a:not(.btn)', INK, '2px'],
      ['/about/', 'main header.opening.ink a.btn', LIME, '4px'],
    ] as const) {
      await page.goto(path);
      await page.keyboard.press('Tab'); // keyboard mode, so focus() below shows :focus-visible
      expect(await ring(sel), `${path} ${sel}`).toEqual(['solid', '2px', colour, offset]);
    }
    // The light-surface tokens: the ink and the darker lime that reads on cream (5.8:1).
    const tokens = await page.evaluate(() => {
      const s = getComputedStyle(document.documentElement);
      return [s.getPropertyValue('--accent-on-light').trim(), s.getPropertyValue('--focus-on-light').trim()];
    });
    expect(tokens).toEqual(['#526505', '#0b0b0a']);
  });

  // Round 12 "Plain" (10 Dec 2026): links carry no arrows and About's process track no longer fills with the scroll, so
  // under reduced motion a hover changes colour only, and nothing is tied to the scroll.
  test('reduced motion: hover and press give colour feedback only, and nothing moves with the scroll', async ({ page }) => {
    await page.emulateMedia({ reducedMotion: 'reduce' });
    await page.goto('/services/');
    for (const sel of ['main a.btn', 'main a.row', 'main a.link']) {
      const el = page.locator(sel).first();
      await el.scrollIntoViewIfNeeded();
      await el.hover();
      await page.waitForTimeout(250);
      const moved = await el.evaluate((e) => [e, ...e.querySelectorAll('*')].map((x) => getComputedStyle(x).transform).filter((t) => t !== 'none'));
      expect(moved, sel).toEqual([]);
    }
    await page.goto('/about/');
    await expect(page.locator('[data-progress]')).toHaveCount(0);
    await page.mouse.wheel(0, 2000);
    await page.waitForTimeout(200);
    expect(await page.evaluate(() => document.getAnimations().filter((a) => a.timeline && !(a.timeline instanceof DocumentTimeline)).length)).toBe(0);
  });

  test('images: one priority image per page at most, the LCP image never lazy, every <img> sized', async ({ page }) => {
    for (const path of ['/', '/about/', '/work/', '/work/nest-and-rest-cleaning/', '/work/samp-hair-spa/', '/services/web-design/', '/websites-for-cleaning-companies/', '/free-check/']) {
      await page.goto(path);
      const imgs = await page.$$eval('img', (els) => els.map((i) => ({ src: i.getAttribute('src'), w: i.getAttribute('width'), h: i.getAttribute('height'), loading: i.getAttribute('loading'), fp: i.getAttribute('fetchpriority') })));
      expect(imgs.filter((i) => !i.w || !i.h), `${path}: <img> without width and height`).toEqual([]);
      expect(imgs.filter((i) => i.fp === 'high').length, `${path}: priority images`).toBeLessThanOrEqual(1);
      expect(await page.locator('iframe:not([width][height]), video:not([width][height])').count(), path).toBe(0);
      const lcp = await page.evaluate(
        () =>
          new Promise<{ tag: string; loading: string | null; fp: string | null } | null>((resolve) => {
            let last: (PerformanceEntry & { element?: Element }) | null = null;
            new PerformanceObserver((l) => l.getEntries().forEach((e) => (last = e))).observe({ type: 'largest-contentful-paint', buffered: true });
            setTimeout(() => {
              const el = last?.element;
              resolve(el ? { tag: el.tagName, loading: el.getAttribute('loading'), fp: el.getAttribute('fetchpriority') } : null);
            }, 800);
          }),
      );
      if (lcp?.tag === 'IMG') {
        expect(lcp.loading, `${path}: LCP image`).not.toBe('lazy');
        expect(lcp.fp, `${path}: LCP image`).toBe('high');
      }
    }
  });
});

// SEO report follow-up (19 Nov 2026): proof that the automation works, on /services/enquiry-follow-up/. The
// calculator always shows; the demo line and the videos only once Mann supplies them (nothing renders until then).
test.describe('enquiry page: calculator, demo line and videos (19 Nov 2026)', () => {
  const PATH = '/services/enquiry-follow-up/';
  const box = (page: Page, label: RegExp) => page.locator('#calculator').getByLabel(label);
  const fill = async (page: Page, values: [RegExp, string][]) => {
    for (const [label, value] of values) await box(page, label).fill(value);
  };

  test('the calculator works from the visitor’s own numbers and shows its formula', async ({ page }) => {
    await page.goto(PATH);
    const section = page.locator('#calculator');
    // Round 12 "Plain": asked as the owner's question.
    await expect(section.getByRole('heading', { level: 2 })).toHaveText('What are missed calls worth?');
    // With JavaScript: the boxes replace the hand-worked explanation, and every box starts empty.
    await expect(section.locator('[data-calc-nojs]')).toBeHidden();
    await expect(section.getByRole('form', { name: 'Missed-call calculator' })).toBeVisible();
    for (const input of await section.locator('input').all()) await expect(input).toHaveValue('');
    const value = section.locator('[data-calc-value]');
    await expect(value).toHaveText('Fill in all four numbers');

    await fill(page, [
      [/Calls to your business/, '12'],
      [/Share of those calls you miss/, '30'],
      [/average job/, '$180'],
      [/would have booked/, '25%'],
    ]);
    await expect(value).toHaveText('$702 a month');
    await expect(section.locator('[data-calc-detail]')).toHaveText('About 15.6 missed calls a month, and 3.9 of those callers would have booked.');
    await expect(section.locator('[data-calc-formula]')).toHaveText(
      '12 calls a week × 30% missed × 52 weeks ÷ 12 months × 25% would have booked × $180 a job = $702 a month',
    );
    // The result is announced politely; the formula isn't read out at every change.
    await expect(section.locator('[aria-live="polite"]')).toContainText('$702 a month');
    await expect(section.locator('[aria-live="polite"] [data-calc-formula]')).toHaveCount(0);
  });

  test('the calculator says what to fix, from the keyboard, and clears it once fixed', async ({ page }) => {
    await page.goto(PATH);
    const section = page.locator('#calculator');
    // Every box is reached with Tab, in order, and has a hint tied to it.
    await box(page, /Calls to your business/).focus();
    for (const label of [/Share of those calls you miss/, /average job/, /would have booked/]) {
      await page.keyboard.press('Tab');
      await expect(box(page, label)).toBeFocused();
    }
    for (const input of await section.locator('input').all()) {
      const ids = ((await input.getAttribute('aria-describedby')) ?? '').split(' ');
      expect(ids.length).toBe(2);
      for (const id of ids) await expect(page.locator(`#${id}`)).toBeAttached();
    }

    await fill(page, [
      [/Calls to your business/, '12'],
      [/Share of those calls you miss/, '150'],
      [/average job/, 'lots'],
      [/would have booked/, '25'],
    ]);
    await page.keyboard.press('Tab');
    await expect(box(page, /Share of those calls you miss/)).toHaveAttribute('aria-invalid', 'true');
    await expect(section.locator('[data-error-for="missed"]')).toHaveText('Enter a number from 0 to 100.');
    await expect(section.locator('[data-error-for="job"]')).toHaveText('Enter a number, for example 12.');
    await expect(section.locator('[data-calc-value]')).toHaveText('Check the numbers above');
    await expect(section.locator('[data-calc-formula]')).toBeHidden();

    await fill(page, [
      [/Share of those calls you miss/, '30'],
      [/average job/, '180'],
    ]);
    await expect(section.locator('[data-calc-value]')).toHaveText('$702 a month');
    await expect(box(page, /Share of those calls you miss/)).toHaveAttribute('aria-invalid', 'false');
    await expect(section.locator('[data-error-for="missed"]')).toHaveText('');
  });

  test('the calculator fits a 320px screen and passes axe', async ({ page }) => {
    await page.setViewportSize({ width: 320, height: 640 });
    await page.goto(PATH);
    await revealAll(page);
    await fill(page, [
      [/Calls to your business/, '1000'],
      [/Share of those calls you miss/, '100'],
      [/average job/, '100000'],
      [/would have booked/, '100'],
    ]);
    await expect(page.locator('#calculator [data-calc-value]')).toHaveText('$433,333,333 a month');
    await noHorizontalOverflow(page);
    const overflowing = await page.locator('#calculator').evaluate((s) =>
      [...s.querySelectorAll<HTMLElement>('input, p, label')].filter((e) => e.getBoundingClientRect().right > innerWidth + 0.5).map((e) => e.outerHTML.slice(0, 60)),
    );
    expect(overflowing).toEqual([]);
    const axe = await new AxeBuilder({ page } as unknown as ConstructorParameters<typeof AxeBuilder>[0])
      .include('#calculator')
      .withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa'])
      .analyze();
    const summary = axe.violations.map((v) => `${v.id} (${v.impact}): ${v.nodes.length} × ${v.nodes[0]?.target.join(' ')}`);
    expect(summary, summary.join('\n')).toEqual([]);
  });

  test('without JavaScript, the calculator is a short explanation of the same sum', async ({ browser }) => {
    const ctx = await browser.newContext({ javaScriptEnabled: false });
    const page = await ctx.newPage();
    await page.goto(PATH);
    const section = page.locator('#calculator');
    // "Pieces" (22 Dec 2026): the question opens without JavaScript too; it is a plain <details>.
    await section.locator('summary').first().click();
    await expect(section.locator('[data-calc-nojs]')).toBeVisible();
    await expect(section.locator('[data-calc-nojs]')).toContainText('52 weeks ÷ 12 months');
    await expect(section.locator('form')).toBeHidden();
    await ctx.close();
  });

  test('the demo line and the videos show nothing until Mann supplies them', async ({ page }) => {
    await page.goto(PATH);
    // PUBLIC_DEMO_PHONE is not set in the test build; the videos list is empty in src/data/videos.ts.
    const noVideos = /export const videos: Video\[\] = \[\];/.test(readFileSync('src/data/videos.ts', 'utf8'));
    if (!process.env.PUBLIC_DEMO_PHONE) await expect(page.locator('[data-demo-line]')).toHaveCount(0);
    if (noVideos) {
      await expect(page.locator('#videos')).toHaveCount(0);
      const blocks = await page.$$eval('script[type="application/ld+json"]', (s) => s.map((x) => x.textContent || ''));
      expect(blocks.join(' ')).not.toContain('"VideoObject"');
    }
    // Only this page carries them.
    for (const other of ['/services/web-design/', '/services/local-visibility/']) {
      await page.goto(other);
      await expect(page.locator('#calculator, [data-demo-line], #videos')).toHaveCount(0);
    }
  });
});

// ── Upgrade report, Phase 1 (22 Nov 2026, for the 25 Nov launch) ─────────────────────────────────────────────────
test.describe('upgrade report Phase 1 (22 Nov 2026)', () => {
  // Round 12 "Plain" (10 Dec 2026): everything in the hero's text column starts on the H1's left edge. Round 13 "Proof":
  // the sentence opens with Mann's photo, so its row (photo and sentence) starts there.
  // Round 15 "Day and night" (11 Dec 2026, docs/35-day-and-night.md): the hero is the H1 and, under
  // it, the button with its note; both start on the H1's left edge.
  // "Pieces" (22 Dec 2026): the line still starts there; the button and the number stand across from it, on the
  // container's right edge and on the line's own level, so his name in bricks has the whole middle.
  test('R6.1: at desktop the hero’s line starts on the H1’s left edge, and the actions stand under it or on the container’s right edge', async ({ page }) => {
    for (const width of [1024, 1440, 1920]) {
      await page.setViewportSize({ width, height: 900 });
      await page.goto('/');
      const h1 = (await page.locator('#hero-title').boundingBox())!;
      const line = (await page.locator('#hero .hero__say p').boundingBox())!;
      const go = (await page.locator('#hero .go-row').boundingBox())!;
      const box = (await page.locator('#hero .hero').boundingBox())!;
      expect(Math.abs(line.x - h1.x), `line at ${width}px`).toBeLessThanOrEqual(1);
      // Where they don't fit side by side, the actions stand under the line, on the same left edge.
      if (go.y >= line.y + line.height) expect(Math.abs(go.x - h1.x), `actions under the line at ${width}px`).toBeLessThanOrEqual(1);
      else expect(Math.abs(go.x + go.width - (box.x + box.width)), `actions at ${width}px`).toBeLessThanOrEqual(1);
    }
  });

  // Round 12: the portrait is a small photo beside his name (the 420px framed portrait of R3.1 is gone with the frame);
  // still one per page, and still no lime behind it. Round 14 "Live" made it large, in a soft lime light (.stage__glow).
  // Round 15 "Day and night" (11 Dec 2026, docs/35-day-and-night.md): the small round face in the
  // headline again; the hero's soft light (.hero__glow) sits behind the whole hero, not the photo. Still one per page;
  // the photo itself has no lime surface, ring or border.
  test('R3.1: one portrait on Home, built in bricks, with no lime surface or ring around it', async ({ page }) => {
    // "Pieces" (22 Dec 2026): the portrait is the bricks at #me, so there is no separate photo to frame, ring or repeat.
    await page.setViewportSize({ width: 1440, height: 900 });
    await page.goto('/?pieces=still');
    await expect(page.locator('main img[src*="mann-patel-"], main img[srcset*="mann-patel-"]')).toHaveCount(0);
    await expect(page.locator('#me .scene__still img')).toHaveCount(1);
    const around = await page.locator('#me').evaluate((e) => {
      const out: string[] = [];
      for (const el of [e, ...e.querySelectorAll('*')]) {
        const cs = getComputedStyle(el);
        out.push(`${cs.backgroundImage} ${cs.backgroundColor} ${cs.borderTopColor} ${cs.boxShadow}`);
      }
      return out.join(' ');
    });
    expect(around).not.toMatch(/212, 248, 74|228, 255, 115/);
  });

  // Round 13 "Proof": the photo opens the sentence that names him; nothing else sits around it. Round 14 "Live": three
  // moments and one caption sat around the stage.
  // Round 15 "Day and night": the headline is the sentence that names him; the face in it is a picture only, and the
  // hero holds nothing else but the button and its note.
  test('R6.2: the sentence that names him is plain; the opening holds nothing else but the headline and the actions', async ({ page }) => {
    await page.setViewportSize({ width: 1440, height: 900 });
    await page.goto('/');
    // "Pieces" (22 Dec 2026): his name is the picture (in bricks). Under it: the headline, one line, the free check and the
    // number. The scene about him names him in words.
    expect(await page.locator('#hero .hero > *').evaluateAll((els) => els.map((e) => e.className.split(' ')[0]))).toEqual(['hero__say', 'go-row']);
    await expect(page.locator('#hero .hero__say > *')).toHaveCount(2);
    await expect(page.locator('#hero .hero__say p > *')).toHaveCount(0);
    await expect(page.locator('#me h2')).toHaveText('Hi, I’m Mann.');
    await expect(page.locator('#hero-title img')).toHaveCount(0);
    await expect(page.locator('#hero .stage, #hero .moment, #hero figcaption')).toHaveCount(0);
  });

  test('R7.2: one wording for the actions: "Get a free website check" and, once set, "Book a 15-minute call"', async ({ page }) => {
    for (const path of ['/', '/services/', '/pricing/', '/about/', '/work/']) {
      await page.goto(path);
      const labels = (await page.locator('main a.btn, footer a.btn, header a.btn').allInnerTexts()).map((t) => t.replace(/\s+/g, ' ').trim());
      for (const retired of ['Start a project', 'Request the free check', 'Get a free website and Google check', 'Full pricing and what’s included'])
        expect(labels, `${path}: ${retired}`).not.toContain(retired);
    }
    // "Cut" (21 Dec 2026): a quiet close: "Let's talk." and the two direct ways to reach him. The 15-minute call is on
    // /contact/, /pricing/ and the area pages. "Pieces" (22 Dec 2026): every page but Home keeps that footer; Home closes
    // on its last scene, with the free check and the same two ways.
    for (const [path, sel, title, all] of [
      ['/services/', 'footer .ftr__close', 'Let’s talk.', ['email', 'phone']],
      ['/', '#talk', 'One message starts it.', ['phone', 'email']],
    ] as const) {
      await page.goto(path);
      const close = page.locator(sel);
      await expect(close.getByRole('heading', { level: 2 })).toHaveText(title);
      expect(await close.locator('a[data-contact]').evaluateAll((els) => els.map((e) => e.getAttribute('data-contact')))).toEqual(all);
      await expect(close.locator('a[data-contact="email"]')).toHaveAttribute('href', /^mailto:info@mannpatel\.me/);
      await expect(close.locator('a[data-contact="phone"]')).toHaveAttribute('href', 'tel:+16479786903');
    }
    await expect(page.locator('#talk a.btn')).toHaveText('Get a free website check');
    await expect(page.locator('#hero a.btn')).toHaveText('Get a free website check');
  });

  // R7.3's phone action bar was removed in round 12 "Plain" (10 Dec 2026): on phones the free check is the hero's first
  // button, the menu's button and the footer's first button, so nothing needs to float over the page.
  test('R7.3 (removed): no action bar on phones; the free check is in the hero, the menu and the footer', async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 844 });
    await page.goto('/');
    await page.evaluate(() => scrollTo({ top: document.getElementById('what')!.offsetTop, behavior: 'instant' }));
    await page.waitForTimeout(400);
    await expect(page.locator('[data-abar], .abar')).toHaveCount(0);
    const href = '/contact/?package=check-up#check';
    await expect(page.locator('#hero [data-hero-cta]')).toHaveAttribute('href', href);
    // "Cut" (21 Dec 2026): the menu's button, and on the other pages the footer's "More" list.
    await page.evaluate(() => scrollTo({ top: 0, behavior: 'instant' }));
    await page.locator('[data-header] [data-menu] summary').click();
    await expect(page.locator('[data-menu-panel] .menu__reach .btn')).toHaveAttribute('href', href);
    await page.goto('/services/');
    await expect(page.locator(`footer a[href="${href}"]`)).toHaveCount(1);
  });

  test('R12.3: the client projects lead the work, on Home and on /work/', async ({ page }) => {
    // 6 Dec 2026: Krish Consultancy, the newest client project, comes first. "Cut" (22 Dec 2026): after it, the order the
    // brief gives Home (02 Nest & Rest, 03 Samp), so a project has the same number on Home and on /work/.
    await page.goto('/');
    expect(await page.locator('main .project h2').allInnerTexts()).toEqual(['Krish Consultancy', 'Nest & Rest Cleaning', 'Samp Hair & Spa']);
    await page.goto('/work/');
    await expect(page.locator('main a[href="/work/krish-consultancy/"]').first()).toBeVisible();
    const order = await page.locator('main a[href^="/work/"][href$="/"]').evaluateAll((els) => [...new Set(els.map((e) => e.getAttribute('href')))]);
    expect(order.indexOf('/work/krish-consultancy/')).toBeLessThan(order.indexOf('/work/samp-hair-spa/'));
    expect(order.indexOf('/work/nest-and-rest-cleaning/')).toBeLessThan(order.indexOf('/work/samp-hair-spa/'));
  });
});

// 15 Dec 2026: /services/ back under the 1,000 words scripts/seo-check.mjs allows, by writing nothing twice.
test.describe('the services overview says each thing once (15 Dec 2026)', () => {
  test('each service sentence is written once: under its name on desktop, shown on phones once opened', async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 844 });
    await page.goto('/services/');
    for (const id of ['print-design', 'social-content', 'brand-content']) {
      const d = page.locator(`#${id}`);
      const line = d.locator('.svc__one');
      await expect(line, id).toHaveCount(1);
      const sentence = ((await line.textContent()) ?? '').trim();
      expect(sentence.length, id).toBeGreaterThan(20);
      expect(((await page.locator('main').textContent()) ?? '').split(sentence).length - 1, `${id} written once`).toBe(1);
      await expect(line, `${id} closed on a phone`).toBeHidden();
      await d.locator('summary').click();
      await expect(line, `${id} open on a phone`).toBeVisible();
    }
    await page.setViewportSize({ width: 1280, height: 900 });
    await page.goto('/services/');
    for (const id of ['print-design', 'social-content', 'brand-content']) await expect(page.locator(`#${id} .svc__one`), `${id} on desktop`).toBeVisible();
  });

  // "Cut" (21 Dec 2026): the overview has no price rows now (the five services come first); Website care is one row
  // under "Also", with its price and one sentence, and nowhere else on the page.
  test('Website care is listed once on the services overview, with its price', async ({ page }) => {
    await page.goto('/services/');
    const care = page.locator('main a[href="/services/website-care/"]');
    await expect(care).toHaveCount(1);
    await expect(care).toContainText('$149 a month');
    expect((await page.locator('main').innerText()).match(/monthly test of your enquiry form/g)).toHaveLength(1);
  });
});
