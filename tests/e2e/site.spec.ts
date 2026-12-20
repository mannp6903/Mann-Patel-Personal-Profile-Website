import { test, expect, type Page } from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';
import { readFile } from 'node:fs/promises';
import { readFileSync } from 'node:fs';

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
      if (NEST_LIVE && ['/', '/about/', '/contact/'].includes(path)) await expect(out.first()).toBeAttached();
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
    ['/', 'Web Design & Local SEO in Scarborough, Toronto | Mann Patel', 'Hi! I’m Mann Patel, a web designer helping Toronto’s small businesses get found, chosen and booked.', 'Websites, local SEO and Google Business Profile setup for Toronto small businesses. Published prices: websites from $1,950 CAD. Free website check.'],
    ['/services/', 'Website, Local SEO & Booking Services | Mann Patel', 'Website, local SEO and enquiry services', 'Compare web design, local SEO, Google Business Profile setup and enquiry automation for Toronto service businesses. See packages and request a quote.'],
    // SEO audit, 20 Dec 2026: the price in the web design title, and answer-first descriptions with prices from the
    // price data on all three (the copy changed on purpose; the H1s are unchanged).
    ['/services/web-design/', 'Toronto Small Business Web Design from $1,950 | Mann Patel', 'Web design for Toronto small businesses', 'Small business websites in Toronto from $1,950 CAD: up to five pages, built for phones, tested before launch, in your name. Get a free website check.'],
    ['/services/local-visibility/', 'Local SEO & Google Business Profile Toronto | Mann Patel', 'Local SEO and Google Business Profile setup in Toronto', 'Google Business Profile setup and local SEO in Toronto for $650 CAD: categories, service area, listings and a simple way to ask for honest reviews.'],
    ['/services/enquiry-follow-up/', 'Online Booking & Missed-Call Text-Back, Toronto | Mann Patel', 'Enquiry follow-up and online booking for Toronto businesses', 'Online booking, missed-call text-back and quick replies for Toronto small businesses. $3,350 CAD with a new website, or added to the site you have.'],
    ['/about/', 'About Mann Patel, Web Designer in Scarborough, Toronto', 'Hi, I’m Mann. I build websites for small businesses in Toronto, and I’m opening one of my own.', 'Mann Patel is a web designer in Scarborough, Toronto, who is opening a cleaning business, Nest & Rest. How I work, what I build and how I got here.'],
    ['/work/', 'Toronto Small Business Website Projects | Mann Patel', 'Website projects for Toronto service businesses', 'See website case studies for Krish Consultancy, Samp Hair & Spa and Nest & Rest Cleaning, with dated work, project status and documented checks.'],
    ['/pricing/', 'Web Design & Local SEO Pricing in Toronto | Mann Patel', 'Toronto website prices, and what they cover.', 'Published prices in CAD: 5-page website $1,950, website + booking $3,350, fixes $450–$850, local SEO setup $650, care $149/month. Toronto and GTA.'],
    ['/vision/', 'Vision | Mann Patel, Web Designer in Toronto', 'Local businesses do the work. Software should run the rest.', 'What Mann Patel is building: local businesses that do the work while software and AI handle the rest. His ventures, what has shipped, and what comes next.'],
    // 15 Dec 2026: the description fits 155 characters (it was 158).
    ['/privacy/', 'Privacy Policy | Mann Patel', 'Privacy Policy', 'Privacy Policy for mannpatel.me: what the project brief form collects, why, where it goes, how long it is kept, cookies, and your choices.'],
    // SEO audit Phase 3 (14 Nov 2026): one page per search we can win (plan C1, C3, C4).
    ['/websites-for-cleaning-companies/', 'Cleaning Company Website Design in Toronto | Mann Patel', 'Cleaning company website design in Toronto', 'Websites for Toronto cleaning companies: prices up front, the areas you serve and a booking request. See the Nest & Rest case study. From $1,950 CAD.'],
    ['/websites-for-salons-and-spas/', 'Salon & Spa Website Design in Toronto | Mann Patel', 'Salon and spa website design in Toronto', 'Salon and spa websites in Toronto: a menu clients can scan, your real hours and online booking. See the Samp Hair & Spa preview. From $1,950 CAD.'],
    // SEO audit Phase 4 (14 Nov 2026): plan C15, C16.
    ['/services/website-care/', 'Small Business Website Maintenance in Toronto | Mann Patel', 'Website maintenance for Toronto small businesses', 'Website Care, $149 a month: a monthly test enquiry through your form, your booking link checked, up to 30 minutes of edits and a note. Stop any month.'],
    // SEO audit, 1 Dec 2026: "ChatGPT" in the title and the H1; "Toronto" in the Scarborough title.
    ['/services/ai-search-optimization/', 'ChatGPT & AI Search Optimization in Toronto | Mann Patel', 'ChatGPT and AI search optimization for Toronto businesses', 'See what ChatGPT, Gemini and Perplexity say about your business, then fix the public facts they draw on. Part of Google Listing Setup, $650 CAD.'],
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
      // Round 15 "Day and night" (11 Dec 2026, docs/35-day-and-night.md): the H1 is one sentence that says who, what and where
      // again (the growth report's service-and-place rule, 10 Nov 2026), with Mann's face in it.
      const h1 = page.locator('h1');
      expect((await h1.innerText()).replace(/\s+/g, ' ').trim()).toBe(
        'Hi! I’m Mann Patel, a web designer helping Toronto’s small businesses get found, chosen and booked.',
      );
      await expect(h1).toBeInViewport();
      const hero = page.locator('#hero');
      const cta = hero.getByRole('link', { name: 'Get a free website check' });
      await expect(cta).toBeInViewport();
      await expect(cta).toHaveAttribute('href', '/contact/?package=check-up#check');
      // What the free check is, and the starting price, stay in the open. Round 15 video pass (11 Dec 2026): they are the
      // sentence that peeks below the opening, not a note under the button.
      await expect(page.locator('.intro__say')).toContainText('The website check is free: I look at your website and Google listing, then reply myself.');
      await expect(page.locator('.intro__price')).toHaveText('$1,950');
      await expect(page.locator('.intro__price')).toBeInViewport();
      // D1 and D2 (17 Nov 2026) stay: no service chips or recent-work cards in the hero, and one main action. "What I do"
      // links all three core services, and the work cards name every project.
      // SEO audit, 20 Dec 2026: + a quieter "Call 647-978-6903" beside the free check (changed on purpose).
      await expect(hero.locator('.hero__services, .hero__recent')).toHaveCount(0);
      expect(await hero.locator('a').evaluateAll((els) => els.map((e) => e.textContent!.replace(/\s+/g, ' ').trim()))).toEqual([
        'Get a free website check',
        'Call 647-978-6903',
      ]);
      const call = hero.locator('[data-hero-call]');
      await expect(call).toHaveAttribute('href', /^tel:\+16479786903$/);
      await expect(call).toHaveAttribute('data-contact', 'phone');
      await expect(call).toBeInViewport();
      const box = (await call.boundingBox())!;
      expect(box.height, 'call link tap height').toBeGreaterThanOrEqual(43.5);
      expect(box.width, 'call link tap width').toBeGreaterThanOrEqual(43.5);
      for (const href of ['/services/local-visibility/', '/services/enquiry-follow-up/', '/services/web-design/'])
        await expect(page.locator(`#what a[href="${href}"]`)).toHaveCount(1);
      for (const slug of ['krish-consultancy', 'samp-hair-spa', 'nest-and-rest-cleaning'])
        await expect(page.locator(`#work a[href="/work/${slug}/"]`)).toHaveCount(1);
    });
  }

  // Acceptance targets from the 8 Nov 2026 audit: real work comes soon after a compact hero. Rounds 13 and 14 led with a
  // proof crop and a project section before the work index.
  // Round 15 "Day and night" (11 Dec 2026, docs/35-day-and-night.md): the work cards follow the hero
  // directly, and all three projects come before "What I do".
  for (const [w, h, maxProject] of [
    [1440, 900, 1000],
    [390, 844, 1200],
  ]) {
    test(`selected work starts by y=${maxProject} at ${w}x${h}`, async ({ page }) => {
      await page.setViewportSize({ width: w, height: h });
      await page.goto('/');
      const pos = await page.evaluate(() => ({
        next: document.querySelector('main > section[id]:not(#hero)')!.id,
        first: document.querySelector('#work .wc')!.getBoundingClientRect().top + scrollY,
        last: [...document.querySelectorAll('#work .wc:not(.wc--next)')].pop()!.getBoundingClientRect().top + scrollY,
        what: document.getElementById('what')!.getBoundingClientRect().top + scrollY,
      }));
      expect(pos.next).toBe('work');
      expect(pos.first).toBeLessThanOrEqual(maxProject);
      expect(pos.last).toBeLessThan(pos.what);
    });
  }
});

test.describe('navigation', () => {
  test('phone menu opens as a dialog, closes with Escape and returns focus', async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 844 });
    await page.goto('/');
    const btn = page.locator('[data-menu-open]');
    await expect(btn).toHaveAttribute('aria-expanded', 'false');
    await btn.click();
    const sheet = page.locator('#site-menu');
    await expect(sheet).toBeVisible();
    await expect(btn).toHaveAttribute('aria-expanded', 'true');
    // Round 12 "Plain" (10 Dec 2026): Home, Work, Services, Prices, About and Contact, then the free-check button and the
    // direct ways to reach Mann. Guides and Vision are in the footer (D3, 17 Nov 2026; Guides since round 12).
    // Round 15 "Day and night": the same six places, named Work, Projects, Services, Prices, Story and Contact.
    await expect(sheet.getByRole('navigation', { name: 'Menu' }).getByRole('link')).toHaveCount(6);
    await expect(sheet.getByRole('link', { name: 'Contact', exact: true })).toHaveAttribute('href', '/contact/');
    await expect(sheet.locator('.sheet__cta')).toHaveAttribute('href', '/contact/?package=check-up#check');
    await expect(sheet.getByRole('link', { name: 'Prices', exact: true })).toHaveAttribute('href', '/pricing/');
    await expect(sheet.getByRole('link', { name: 'Vision', exact: true })).toHaveCount(0);
    await expect(page.locator('footer nav[aria-label="Footer"] a[href="/vision/"]')).toHaveText('Vision');
    await expect(sheet.locator('a[href="/contact/"]')).toHaveCount(1);
    await expect(sheet.locator('a[data-contact="email"]')).toHaveAttribute('href', /^mailto:info@mannpatel\.me\?/);
    await expect(sheet.getByRole('link', { name: 'Services' })).toBeVisible();
    await page.keyboard.press('Escape');
    await expect(sheet).toBeHidden();
    await expect(btn).toHaveAttribute('aria-expanded', 'false');
    await expect(btn).toBeFocused();
  });

  test('phone menu dismisses from the backdrop and marks the current page', async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 844 });
    await page.goto('/services/');
    const btn = page.locator('[data-menu-open]');
    await btn.click();
    const sheet = page.locator('#site-menu');
    await expect(sheet.getByRole('link', { name: 'Services', exact: true })).toHaveAttribute('aria-current', 'page');
    await page.waitForTimeout(400);
    await page.mouse.click(2, 400);
    await expect(sheet).toBeHidden();
    await expect(btn).toBeFocused();
  });

  test('the header keeps the whole MANN PATEL wordmark at every scroll position (18 Nov 2026, Mann)', async ({ page }) => {
    for (const viewport of [
      { width: 390, height: 844 },
      { width: 1440, height: 900 },
    ]) {
      await page.setViewportSize(viewport);
      await page.goto('/');
      // Round 12 "Plain" (10 Dec 2026): no lock-on any more. The whole wordmark is shown, inside the bar, at full opacity:
      // on load, scrolled well past the hero, and back at the top.
      const shown = () =>
        page.evaluate(() => {
          const svg = document.querySelector('[data-header] .wordmark__logo')!;
          const bar = document.querySelector('[data-header]')!.getBoundingClientRect();
          const r = svg.getBoundingClientRect();
          let opacity = 1;
          for (let e: Element | null = svg; e; e = e.parentElement) opacity *= Number(getComputedStyle(e).opacity);
          return opacity === 1 && r.width > 50 && r.top >= bar.top && r.bottom <= bar.bottom ? 'whole' : `opacity ${opacity}, ${r.top}–${r.bottom} in ${bar.top}–${bar.bottom}`;
        });
      expect(await shown(), `${viewport.width}px on load`).toBe('whole');
      await page.mouse.wheel(0, 2500);
      await page.waitForTimeout(800);
      expect(await shown(), `${viewport.width}px scrolled`).toBe('whole');
      // The bar behind it is solid, so text scrolling underneath never shows through the logo.
      const bar = await page.evaluate(() => {
        const cs = getComputedStyle(document.querySelector('[data-header]')!);
        return { background: cs.backgroundColor, opacity: cs.opacity };
      });
      expect(bar.background, `${viewport.width}px header background`).toMatch(/^rgb\(/);
      expect(bar.opacity).toBe('1');
      await page.mouse.wheel(0, -5000);
      await page.waitForTimeout(800);
      expect(await shown(), `${viewport.width}px back at the top`).toBe('whole');
    }
  });

  test('the header stays on screen while scrolling', async ({ page }) => {
    await page.goto('/services/');
    await page.mouse.wheel(0, 3000);
    await page.waitForTimeout(400);
    const box = await page.locator('[data-header]').boundingBox();
    expect(box?.y).toBe(0);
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
  test('Home: no round photo in the headline; a framed profile photo with his name follows', async ({ page }) => {
    for (const [w, h] of [[390, 844], [1440, 900]]) {
      await page.setViewportSize({ width: w, height: h });
      await page.goto('/');
      await expect(page.locator('#hero-title img, #hero-title .hero__face')).toHaveCount(0);
      await expect(page.locator('#hero-title :is(a, button)')).toHaveCount(0);
      const photo = page.locator('.meet__print img');
      await expect(photo).toHaveCount(1);
      await photo.scrollIntoViewIfNeeded();
      await page.waitForFunction(() => (document.querySelector('.meet__print img') as HTMLImageElement).naturalWidth > 0);
      await expect(photo).toBeVisible();
      await expect(photo).not.toHaveAttribute('alt', '');
      await expect(page.locator('.meet__cap')).toHaveText('Me, Mann Patel');
      expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth), `${w}px sideways scroll`).toBe(true);
    }
    await expect(page.locator('[data-agent-graph], [data-ag-toggle], [data-tune], [data-signal-sculpture], [data-hero-portrait], .hp__print, .stage, .moment')).toHaveCount(0);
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
    await expect(page.locator('#work a[href="/work/samp-hair-spa/"]')).toContainText('Samp Hair & Spa');
    await expect(page.locator('main .proof')).toHaveCount(0);
    await page.close();
  });

  test('reduced motion and no JavaScript: the profile photo shows, still', async ({ browser }) => {
    for (const opts of [{ reducedMotion: 'reduce' as const }, { javaScriptEnabled: false }]) {
      const ctx = await browser.newContext({ ...opts, viewport: { width: 390, height: 844 } });
      const page = await ctx.newPage();
      await page.goto('/');
      await expect(page.locator('.meet__print img')).toHaveCount(1);
      for (const sel of ['#hero-title', '.wc__link'])
        expect(await page.locator(sel).first().evaluate((e) => getComputedStyle(e).animationName), `${sel} ${JSON.stringify(opts)}`).toBe('none');
      await ctx.close();
    }
  });

  // Round 12 "Plain": "What do you do?" names the three core services in plain words, each linking to its page. Round
  // 14 "Live": in the order a customer meets them (get found, get chosen, get booked).
  // Round 15 "Day and night" (11 Dec 2026, docs/35-day-and-night.md): "What I do", three columns with an
  // icon each, and each service's price under it (the price list left Home for /pricing/).
  test('"What I do" names the three core services, links to each focused page and gives each its price', async ({ page }) => {
    await page.goto('/');
    const what = page.locator('#what');
    // Round 15 video pass (11 Dec 2026): the heading is for screen readers and the outline; the three services say it.
    // SEO audit, 20 Dec 2026: renamed on purpose (it was "What I do").
    await expect(what.getByRole('heading', { level: 2 })).toHaveText('Websites, Google listings and booking');
    const items = what.locator('.svc__item');
    await expect(items).toHaveCount(3);
    for (const [i, [slug, name, price]] of [
      ['local-visibility', 'Google listings', '$650 one-time setup'],
      ['web-design', 'Websites', '$1,950 for up to five pages'],
      ['enquiry-follow-up', 'Booking and replies', '$3,350 with a new website'],
    ].entries()) {
      const link = items.nth(i).getByRole('heading', { level: 3 }).getByRole('link');
      await expect(link).toHaveText(name);
      await expect(link).toHaveAttribute('href', `/services/${slug}/`);
      await expect(items.nth(i).locator('.svc__text')).not.toBeEmpty();
      await expect(items.nth(i).locator('.svc__price')).toHaveText(price);
    }
    await expect(what.getByRole('link', { name: 'All services' })).toHaveAttribute('href', '/services/');
    // Case studies link to the service they are evidence for.
    await page.goto('/work/nest-and-rest-cleaning/');
    await expect(page.locator('main a[href="/services/web-design/"]').first()).toBeAttached();
  });

  // Round 15: the five-row price list left Home; each core service's price is said once, in "What I do", in Canadian
  // dollars plus tax, with a link to what each price includes.
  test('the home page gives each core service’s price, in Canadian dollars plus tax, and links to the full pricing page', async ({ page }) => {
    await page.goto('/');
    const what = page.locator('#what');
    expect(await what.locator('.svc__price').allInnerTexts()).toEqual(['$650 one-time setup', '$1,950 for up to five pages', '$3,350 with a new website']);
    await expect(what.locator('.svc__tax')).toHaveText('Canadian dollars, plus tax.');
    await expect(what.getByRole('link', { name: 'What each price includes' })).toHaveAttribute('href', '/pricing/');
    // No price list or summary repeating them.
    await expect(page.locator('#prices, #summary')).toHaveCount(0);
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

  for (const [w, h] of [[320, 568], [375, 667], [390, 844]]) {
    test(`phones: the menu fits on one ${w}x${h} screen, down to the email address`, async ({ page }) => {
      await page.setViewportSize({ width: w, height: h });
      await page.goto('/');
      await page.locator('[data-menu-open]').click();
      const sheet = page.locator('[data-menu]');
      await expect(sheet).toBeVisible();
      await page.waitForTimeout(700);
      const fit = await sheet.evaluate((d) => d.scrollHeight - d.clientHeight);
      expect(fit).toBeLessThanOrEqual(1);
      // D3 (design upgrade, 17 Nov 2026): Vision is in the footer, not the menu (and Guides, since round 12).
      // Round 15: Work (Home) and Projects (/work/), and About is Story.
      for (const name of ['Home', 'Work', 'Services', 'Prices', 'Story', 'Contact'])
        await expect(sheet.getByRole('link', { name, exact: true }).first()).toBeInViewport();
      await expect(sheet.locator('.sheet__cta')).toBeInViewport();
      await expect(sheet.locator('a[data-contact="email"]')).toBeInViewport();
    });
  }

  // Round 13 "Proof" and round 14 "Live" opened the phone page with the stage and the proof crop.
  // Round 15 "Day and night" (11 Dec 2026, docs/35-day-and-night.md): the headline (with Mann's face in it)
  // opens the page under the header; the header has no button at all (gate U2) and keeps the Work | Story switch and
  // Menu.
  test('phones: the header has no Contact or free-check button, and the headline opens the page', async ({ page }) => {
    for (const [w, h] of [[360, 800], [390, 844]]) {
      await page.setViewportSize({ width: w, height: h });
      await page.goto('/');
      // 14 Nov 2026 (round 2): Mann asked to remove the top Contact button on phones; Contact stays in the menu.
      await expect(page.locator('[data-header]').getByRole('link', { name: 'Contact', exact: true })).toBeHidden();
      await expect(page.locator('[data-header] .hdr__bar .btn')).toHaveCount(0);
      await expect(page.locator('[data-menu-open]')).toBeVisible();
      await expect(page.locator('[data-header] .dn')).toBeVisible();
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
      expect(first, `${w}px: nothing with words comes before the headline`).toEqual([]);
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

  test('Home shows Mann’s photo once, in the headline; "Who will I work with?" is answered on Story', async ({ page }) => {
    // 22 Nov 2026 (Mann: the same photo showed twice on Home): one portrait per page.
    // Round 15 "Day and night" (11 Dec 2026, docs/35-day-and-night.md): it is the face in the headline;
    // who you work with, and how, moved to Story (About) with the larger photos, and the old links forward there.
    for (const [w, h] of [[390, 844], [820, 1180], [1440, 900]]) {
      await page.setViewportSize({ width: w, height: h });
      await page.goto('/');
      const portraits = await page.evaluate(
        () => [...document.querySelectorAll<HTMLImageElement>('main img')].filter((i) => /mann-patel-(avatar|portrait)/.test(i.currentSrc || i.src)).length,
      );
      expect(portraits, `${w}px`).toBe(1);
      await expect(page.locator('.meet__print img')).toHaveAttribute('src', /mann-patel-portrait/);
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
    // Round 15 video pass (11 Dec 2026): on a phone the header is the wordmark and the Work | Story switch; the menu
    // needs a script, so without one it is not offered, and the footer's links reach every page.
    await expect(page.locator('[data-header] .dn').getByRole('link', { name: 'Story' })).toBeVisible();
    await expect(page.locator('[data-menu-open]')).toBeHidden();
    await expect(page.locator('footer a[href="/services/"]').first()).toBeAttached();
    await page.locator('.meet__print img').scrollIntoViewIfNeeded();
    await expect(page.locator('.meet__print img')).toBeVisible();
    // Round 15: the work cards' screens and the small details show without a script.
    await page.locator('#work .wc').first().scrollIntoViewIfNeeded();
    await expect(page.locator('#work .wc__media img').first()).toBeVisible();
    await page.locator('#details').scrollIntoViewIfNeeded();
    await expect(page.locator('#details .ds__card').first()).toBeVisible();
    // Without JavaScript the proof on Samp's case study shows its readable crop, and its two buttons (which need a
    // script) are not offered.
    await page.goto('/work/samp-hair-spa/');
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
    '/': 9.75,
    // 14 Nov 2026 (SEO audit Phase 2): /services/ is a short overview now; each service's details moved
    // to its service page as closed "Service by service" accordions (plus the redesign section on web design).
    '/services/': 9,
    // plus industry, location and result under each project (SEO audit Phase 2).
    // Round 12 "Plain" (10 Dec 2026): each project shows its screens, the problem in one line and four plain facts, and
    // every footer starts with "How do we start?" (5.98 measured). Was 4.75.
    '/work/': 6.25,
    // + "For your trade: Websites for cleaning companies / salons and spas" under "Offered as" (SEO audit Phase 3).
    // Round 12 "Plain" (10 Dec 2026): + "How do we start?" at the top of every footer (7.55 measured). Was 7.5.
    // Round 13 "Proof" (10 Dec 2026, the brief's case openers): every case opens with the customer's question, a
    // magnified detail and the design-choice sentence (about 0.6 screens at 390). Samp adds the three-step path to a
    // booking request (a swipe row, about 1.2 screens). Measured 8.07 and 9.32. Were 7.75.
    // 19 Dec 2026 (inbound system, bookingUrl set): + "Book a 15-minute call" in the footer's close (8.24 before, 8.31
    // after). Was 8.25.
    '/work/nest-and-rest-cleaning/': 8.5,
    // Round 16 (12 Dec 2026, docs/36-calculator-and-samp-demo.md): + the hands-on booking card, one phone-sized panel
    // (about a screen; 10.31 measured). Was 9.5. /pricing/ gains the calculator and measures 15.25, inside its 16.
    '/work/samp-hair-spa/': 10.5,
    // 14 Nov 2026 (SEO audit): "Based in Scarborough…" stays visible in the phone footer (+1 line on every page).
    // + the five-step process with your part and mine, moved from the old /services/ (SEO audit Phase 2).
    // 16 Nov 2026 (competitor gap work): + "Find me elsewhere", the profiles that are set.
    // 9 Dec 2026 (Mann's request): + the liquid-metal mark under "Where I’m going" (about 0.3 screens at 390; 9.61).
    // Round 12 "Plain" (10 Dec 2026): the same content as questions and answers, plus "How do we start?" in the
    // footer (9.88 measured). Was 9.75.
    // Round 15 "Day and night": the photo stack beside the introduction and the footer's close (availability, the email
    // in a box, the ways to start) measure 10.26. Was 10.25.
    '/about/': 10.5,
    // 2 Dec 2026 (SEO audit, Mann's call): 3.98 screens before this round (already over 3.75 in CI), 4.00 with the
    // "I work in English, Gujarati and Hindi." line in the "Prefer to talk?" card. Was 3.75.
    // Round 15 "Day and night": + "Currently taking new projects in Toronto and the GTA" under the heading (4.34
    // measured). Was 4.25.
    '/contact/': 4.5,
    '/services/web-design/': 15, // plus the Website Fix package, the redesign section and its services
    // 16 Nov 2026 (Website Playbook): footer links at least 44 × 44px make the phone footer about 70px taller.
    // SEO audit, 20 Dec 2026: + "Review management", its own section with an anchor the other pages link to (about 0.7
    // screens), and the two pages for a trade in every footer (0.07). 12.80 measured. Was 12.5.
    '/services/local-visibility/': 13,
    // 19 Nov 2026 (SEO report follow-up): + the missed-call calculator (about 1.35 screens at 390), the line on what
    // the extra over the Website package buys, and in previews the draft after-hours study's guide link. Was 14.
    '/services/enquiry-follow-up/': 15.5,
    // 14 Nov 2026 (SEO audit): the intro names Toronto and the GTA, one more line on a phone.
    // 16 Nov 2026 (competitor gap work): + "Which package fits?" (previews also list the draft area pages in the footer).
    '/pricing/': 16,
  };
  for (const [path, max] of Object.entries(BUDGET)) {
    test(`${path} stays under ${max} phone screens`, async ({ page }) => {
      await page.setViewportSize({ width: 390, height: 844 });
      await page.goto(path);
      await revealAll(page);
      const screens = await page.evaluate(() => document.documentElement.scrollHeight / innerHeight);
      expect(screens).toBeLessThanOrEqual(max);
    });
  }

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
      // Round 15 "Day and night": cards, still one under the other on phones; the open card for the next project follows.
      const cards = page.locator('#work .wc:not(.wc--next)');
      // 6 Dec 2026: Krish Consultancy, a second client website, joins the work.
      await expect(cards).toHaveCount(3);
      const boxes = await cards.evaluateAll((els) => els.map((e) => e.getBoundingClientRect()).map((r) => ({ left: r.left, right: r.right, top: r.top })));
      for (const b of boxes) {
        expect(b.left).toBeGreaterThanOrEqual(0);
        expect(b.right).toBeLessThanOrEqual(width);
      }
      expect(boxes[1].top).toBeGreaterThan(boxes[0].top);
      expect(boxes[2].top).toBeGreaterThan(boxes[1].top);
      await expect(page.locator('#work [data-rail]')).toHaveCount(0);
      // 22 Nov 2026 (upgrade report R12.3): the client projects lead; Mann's own business follows, labelled as his.
      // 18 Dec 2026: Krish Consultancy launched at krishconsultancy.org (17 Dec), so its card says "Live"; Samp is still in progress.
      for (const [i, name, label] of [[0, 'Krish Consultancy', 'Live'], [1, 'Samp Hair & Spa', 'In progress']] as const) {
        await expect(cards.nth(i)).toContainText(name);
        await expect(cards.nth(i)).toContainText('Client website');
        await expect(cards.nth(i).locator('.wc__tags')).toContainText(label);
      }
      await expect(cards.nth(2)).toContainText('My own business');
      // The card's status tags are short: "Website live" (or "Live link paused"), and since 13 Dec 2026 when the business
      // opens, so a live site never reads as an open business (the case study keeps the full status line).
      await expect(cards.nth(2).locator('.wc__tags')).toContainText(NEST_LIVE ? 'Website live' : 'Live link paused');
      await expect(cards.nth(2).locator('.wc__tags')).toContainText('Opens summer 2027');
      await expect(cards.nth(2)).toContainText('opening summer 2027');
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
    for (const path of ['/', '/services/', '/pricing/', '/services/web-design/', '/services/local-visibility/', '/services/enquiry-follow-up/', '/websites-for-cleaning-companies/', '/websites-for-salons-and-spas/', '/web-design-scarborough/', '/services/website-care/', '/services/ai-search-optimization/']) {
      await page.goto(path);
      const blocks = await page.$$eval('script[type="application/ld+json"]', (s) => s.map((x) => JSON.parse(x.textContent || '{}')));
      const faq = blocks.find((b) => b['@type'] === 'FAQPage');
      expect(faq, path).toBeTruthy();
      const inSchema = faq.mainEntity.map((q: { name: string }) => q.name).sort();
      // Round 12 "Plain" (10 Dec 2026): a page with one such question asks it as a section heading ("Where do you work?"
      // on /services/); the package details on /pricing/ are accordions too, but not questions.
      const asked = (await page.locator('main details.acc:not(.svc):not(.pkg__more) > summary > .acc__q').allInnerTexts()).map((t) => t.trim());
      const headings = (await page.locator('main .ix__q').allInnerTexts()).map((t) => t.trim()).filter((t) => inSchema.includes(t));
      const shown = [...asked, ...headings].sort();
      expect(shown, path).toEqual(inSchema);
    }
  });

  test('a case study opens with its start, and "Read the full case study" shows the rest', async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 844 });
    await page.goto('/work/nest-and-rest-cleaning/');
    const prose = page.locator('#cs-story');
    await expect(prose).toHaveClass(/is-folded/);
    const btn = page.getByRole('button', { name: 'Read the full case study' });
    await btn.click();
    await expect(prose).not.toHaveClass(/is-folded/);
    await expect(btn).toBeHidden();
    await expect(prose.getByRole('heading', { name: 'Results' })).toBeVisible();
    // Laptops never fold the text.
    // The evidence previews its first check, and opens in one tap.
    const tests = page.locator('#cs-tests');
    await expect(tests).toHaveClass(/is-folded/);
    await page.getByRole('button', { name: 'Show all checks and limitations' }).click();
    await expect(tests).not.toHaveClass(/is-folded/);
    await expect(tests.getByRole('heading', { name: 'Limitations' })).toBeVisible();
    await page.setViewportSize({ width: 1440, height: 900 });
    await page.reload();
    await expect(page.locator('#cs-story')).not.toHaveClass(/is-folded/);
    await expect(page.locator('#cs-tests')).not.toHaveClass(/is-folded/);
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
    ['/websites-for-salons-and-spas/', 'samp-hair-spa', ['Client website', 'In progress'], [['Website + Booking', '$3,350'], ['Website', '$1,950']]],
  ];
  for (const [path, study, labels, pkgs] of INDUSTRY) {
    test(`${path} leads with its case study, honestly labelled, then the package that fits`, async ({ page }) => {
      await page.goto(path);
      // The case study is the first section after the page head, with its honest labels and a link to it.
      expect(await page.evaluate(() => Boolean(document.querySelector('main > header + section')?.querySelector('[data-case-study]')))).toBe(true);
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
    await expect(page.locator('.ph__lead')).not.toContainText('your website');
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
    const name = page.locator('.ftr__name');
    await name.scrollIntoViewIfNeeded();
    const box = (await name.boundingBox())!;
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
    // Round 12 "Plain" (10 Dec 2026): one section per package, Website first, each with "Ask for a quote".
    await page.goto('/pricing/');
    const links = page.locator('section.pkg').getByRole('link', { name: /Ask for a quote for/ });
    await expect(links).toHaveCount(5);
    await links.first().click();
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
    const PRICES = ['$1,950', '$650', '$3,350', '$450–$850', '$149 a month'];
    await page.goto('/pricing/');
    expect(await page.locator('#list [data-price]').allInnerTexts()).toEqual(PRICES);
    expect(await page.locator('section.pkg [data-price]').allInnerTexts()).toEqual(PRICES);
    await expect(page.locator('main table')).toHaveCount(0);
    await page.goto('/services/');
    const main = page.locator('main');
    for (const price of PRICES) await expect(main).toContainText(price);
    await expect(main.getByRole('link', { name: 'See prices' })).toHaveAttribute('href', '/pricing/');
    await expect(main.locator('table, .pkg')).toHaveCount(0);
    // No popularity badges, discounts or scarcity.
    expect(await main.innerText()).not.toMatch(/most popular|best value|% off|limited time|only \d+ (spots|places)/i);
  });

  test('focused service pages: a distinct answer, honest evidence and a route to enquire', async ({ page }) => {
    const titles = new Set<string>();
    for (const [slug, pkg] of [['web-design', 'website-launch'], ['local-visibility', 'local-visibility'], ['enquiry-follow-up', 'website-enquiry']]) {
      await page.goto(`/services/${slug}/`);
      titles.add(await page.title());
      await expect(page.getByRole('navigation', { name: 'Breadcrumb' }).getByRole('link', { name: 'Services' })).toHaveAttribute('href', '/services/');
      await expect(page.locator('main').getByRole('link', { name: 'Ask for a quote' }).first()).toHaveAttribute('href', `/contact/?package=${pkg}#brief`);
      await expect(page.locator('main')).toContainText('Not a fit:');
      await expect(page.locator('main')).toContainText('Paid to other providers');
      expect(await page.locator('main').innerText()).not.toMatch(/guaranteed? (rankings|results|leads)|#1 on google/i);
    }
    expect(titles.size).toBe(3);
    // Web design links only to real work, with its honest status.
    await page.goto('/services/web-design/');
    await expect(page.locator('main')).toContainText('Business opens summer 2027');
    await expect(page.locator('main')).toContainText('In progress, preview online');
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
    // Round 12 "Plain" (10 Dec 2026): the three paths are the first three sections, in the customer's order.
    const ids = await page.evaluate(() => [...document.querySelectorAll('main > section')].slice(0, 3).map((e) => e.id));
    expect(ids).toEqual(['google', 'web', 'replies']);
    for (const [id, slug, name, pkg] of [
      ['google', 'local-visibility', 'Local SEO and Google Business Profile', 'Google Listing Setup'],
      ['web', 'web-design', 'Web design and redesign', 'Website'],
      ['replies', 'enquiry-follow-up', 'Enquiry follow-up and online booking', 'Website + Booking'],
    ]) {
      const section = page.locator(`#${id}`);
      await expect(section.locator(`a[href="/services/${slug}/"]`).last()).toContainText(name);
      await expect(section.locator('.row__name').first()).toHaveText(pkg);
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
    await page.goto('/');
    const footer = page.locator('.ftr__mail');
    await expect(footer.locator('a[data-contact="email"]')).toHaveAttribute('href', /^mailto:info@mannpatel\.me\?subject=/);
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

  test('call, WhatsApp and LinkedIn stay available in the footer; LinkedIn is also on About', async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 844 });
    await page.goto('/');
    const footer = page.locator('footer');
    await expect(footer.locator('a[data-contact="phone"]').first()).toHaveAttribute('href', /^tel:\+1\d{10}$/);
    await expect(footer.getByRole('link', { name: 'WhatsApp', exact: true })).toHaveAttribute('href', /^https:\/\/wa\.me\/1\d{10}\?text=/);
    await expect(footer.getByRole('link', { name: 'Mann Patel on LinkedIn' })).toHaveAttribute('href', 'https://www.linkedin.com/in/mannp6903/');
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
    const footerCall = page.locator('footer .ftr__reach a[data-contact="phone"]');
    await expect(footerCall).toContainText(shown);
    await expect(footerCall).toHaveAttribute('href', `tel:+${digits}`);
    await expect(page.locator('footer')).toContainText('Based in Scarborough, working across Toronto and the GTA.');
    expect(await (await request.get('/')).text()).not.toContain('X-XXXX');
  });

  test('footer column labels are styled text, not headings', async ({ page }) => {
    await page.goto('/');
    const labels = page.locator('footer .ftr__h');
    // Round 12 "Plain" (10 Dec 2026): the ways to reach Mann sit under "How do we start?"; the area pages have a column.
    await expect(labels).toHaveText(['Pages', 'Services', 'Areas', 'Elsewhere']);
    expect(await labels.evaluateAll((els) => els.map((e) => e.tagName))).toEqual(['P', 'P', 'P', 'P']);
    await expect(page.locator('footer').getByRole('heading', { name: /^(Pages|Services|Areas|Elsewhere)$/ })).toHaveCount(0);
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
    await page.locator('label.area', { hasText: 'Get found and chosen' }).click();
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
    for (const v of ['Get found and chosen', 'Enquiry follow-up and booking', 'A website that books work', 'Print and social content', 'Not sure yet']) {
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
    expect(decodeURIComponent(href!)).toContain('Help with: Get found and chosen: Google, Maps and reviews');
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
  const answer = async (page: Page, labels: string[]) => {
    for (const label of labels) {
      await page.locator('[data-fit] label.chip', { hasText: label }).filter({ visible: true }).click();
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
    await answer(page, ['Salon, spa or beauty', 'Online booking and follow-up', '$2,500 – $5,000', 'As soon as possible', 'I do']);
    await expect(page.locator('[data-fit] [data-count]')).toHaveText('Last step');
    await contact(page);
    await page.getByRole('button', { name: 'See my next step' }).click();
    await expect(page).toHaveURL(/\/start\/fit\/$/);
    await expect(page.locator('h1')).toHaveText('Good news: it sounds like a fit.');
    expect(sent).toHaveLength(1);
    expect(sent[0]).toMatchObject({ form: 'fit', businessType: 'beauty', need: 'booking', budget: '2500-5000', timeframe: 'asap', decision: 'me' });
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
    await answer(page, ['Trades or contractor', 'A new website', 'Under $1,000', 'In the next 1–3 months', 'Someone else']);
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
    for (const label of ['Clinic, health or wellness', 'Show up on Google and Maps', '$1,000 – $2,500', 'Later than 3 months', 'Me and a partner'])
      await page.locator('label.chip', { hasText: label }).click();
    await page.locator('#fit-name').fill('No JS Fit');
    await page.locator('#fit-email').fill('nojs-fit@example.ca');
    await page.getByRole('button', { name: 'See my next step' }).click();
    await expect(page).toHaveURL(/\/start\/resources\/\?why=later$/);
    const sent = new URLSearchParams(body);
    expect(Object.fromEntries(['form', 'businessType', 'need', 'budget', 'timeframe', 'decision'].map((k) => [k, sent.get(k)]))).toEqual({
      form: 'fit', businessType: 'health', need: 'google', budget: '1000-2500', timeframe: 'later', decision: 'shared',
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
    await expect(page.locator('.meet__print img')).toHaveCount(1);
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
    // The prices are plain text the whole way into view (round 12: the "What does it cost?" rows; round 15: under each
    // service in "What I do", which comes into focus as it scrolls in).
    await page.locator('#what .svc__price').last().scrollIntoViewIfNeeded();
    await page.waitForTimeout(500);
    expect(await page.locator('#what .svc__price').allInnerTexts()).toEqual(['$650 one-time setup', '$1,950 for up to five pages', '$3,350 with a new website']);
    await expect(page.locator('.pt-odo, .is-rolling')).toHaveCount(0);
  });

  test('the hero labels are plain text, with no decoding effect (round 10: fewer elements around the portrait)', async ({ page }) => {
    await page.setViewportSize({ width: 1440, height: 900 });
    await page.goto('/');
    await expect(page.locator('#hero [data-scramble]')).toHaveCount(0);
    // Round 13 "Proof": the sentence beside the photo is plain text, and the headline's two lines are plain spans.
    // Round 14 "Live": each word is its own plain span (for the entrance), with no hidden copies of the text.
    // Round 15 "Day and night": the headline is plain text around one hidden element, the face (a picture, no text).
    // Round 17 "Colour" (docs/37-colour.md): "found", "chosen" and "booked" are each a plain span with a highlighter in
    // its tone; each holds its own word and nothing else. Round 19 (docs/39-black-white-lime.md): three colours only, so
    // "chosen" keeps its lime highlighter and "found" and "booked" are underlined in black.
    expect(await page.locator('#hero-title').evaluate((e) => [...e.children].map((c) => c.className))).toEqual([
      'hl tone-mono',
      'hl tone-lime',
      'hl tone-mono',
    ]);
    expect(await page.locator('#hero-title .hl').allInnerTexts()).toEqual(['found', 'chosen', 'booked']);
    await expect(page.locator('#hero-title .visually-hidden')).toHaveCount(0);
  });

  // Round 12 "Plain" (10 Dec 2026): the reading line is gone; once the page scrolls, a still hairline fades in under the
  // bar.
  test('page changes: the header holds still, and a hairline (not a reading line) shows once the page scrolls', async ({ page }) => {
    await page.setViewportSize({ width: 1440, height: 900 });
    await page.goto('/services/');
    expect(await page.locator('[data-header]').evaluate((e) => getComputedStyle(e).viewTransitionName)).toBe('site-header');
    await page.mouse.wheel(0, 2500);
    await page.waitForTimeout(600);
    // Round 15 "Day and night" (11 Dec 2026, docs/35-day-and-night.md): the hairline is the header's own bottom edge, part
    // of the page frame, so it is there before and after scrolling; ::after is the frame's still "+" mark at its end.
    const line = await page.locator('[data-header]').evaluate((e) => {
      const cs = getComputedStyle(e);
      const mark = getComputedStyle(e, '::after');
      return { edge: cs.borderBottomWidth, style: cs.borderBottomStyle, transform: mark.transform, opacity: mark.opacity, mark: mark.height };
    });
    expect(line).toEqual({ edge: '1px', style: 'solid', transform: 'none', opacity: '1', mark: '9px' });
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
    expect(await page.locator('.cs-hero').evaluate((e) => getComputedStyle(e).opacity)).toBe('1');
    await page.goto('/services/');
    await page.waitForTimeout(1600);
    expect(await page.locator('.ph__lead').evaluate((e) => getComputedStyle(e).opacity)).toBe('1');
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
    ['/work/samp-hair-spa/', 'In progress, preview online', null],
  ] as const) {
    test(`${path} leads with a summary and shows dated, real test evidence`, async ({ page, request }) => {
      await page.setViewportSize({ width: 1440, height: 900 });
      await page.goto(path);
      const glance = page.locator('.glance');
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
  test('Krish Consultancy says Mann built the website only; no other case study has a scope note', async ({ page }) => {
    await page.goto('/work/krish-consultancy/');
    const note = page.locator('.cs-head .cs-scope');
    await expect(note).toHaveCount(1);
    await expect(note).toHaveText(
      "I designed and built this website. I'm not part of Krish Consultancy and don't provide, arrange or vouch for its travel, visa or OCI services.",
    );
    // Near the top: straight after the summary, before the first screen of the work.
    expect(await page.locator('.cs-head .lead + .cs-scope').count()).toBe(1);
    await expect(page.locator('meta[name="description"]')).toHaveAttribute(
      'content',
      // 18 Dec 2026: the site launched on 17 Dec, so the description says so.
      'How I built the website for Krish Consultancy, a Nairobi travel and visa firm, with every enquiry sent as a WhatsApp message. Live since 17 December 2026.',
    );
    for (const slug of ['samp-hair-spa', 'nest-and-rest-cleaning']) {
      await page.goto(`/work/${slug}/`);
      await expect(page.locator('.cs-scope')).toHaveCount(0);
    }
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
    // Round 15: Home's price list is gone; the open card after the projects uses the button's name.
    await page.goto('/');
    await expect(page.locator('#work .wc__open-go')).toHaveText('Get a free website check');
    await page.goto('/pricing/');
    await expect(page.locator('#pkg-check-up-q')).toHaveText('Free website check');
    await page.goto('/services/');
    await expect(page.locator('#check')).toContainText('Get a free website check. I’ll tell you what to fix first.');
  });

  test('published prices agree everywhere, and the check stays optional', async ({ page }) => {
    // Round 15: the hero's starting price and "What I do".
    await page.goto('/');
    await expect(page.locator('.intro__price')).toHaveText('$1,950');
    await expect(page.locator('#what .svc__price')).toHaveText(['$650 one-time setup', '$1,950 for up to five pages', '$3,350 with a new website']);
    await page.goto('/services/');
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
    await page.goto('/');
    // D3 (design upgrade, 17 Nov 2026): linked from the footer's Pages column (was the menu and the hero).
    await expect(page.locator('footer nav[aria-label="Footer"] a[href="/vision/"]')).toHaveText('Vision');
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
  test('the headline is one sentence that keeps the service and place words', async ({ page }) => {
    await page.goto('/');
    const h1 = page.locator('#hero-title');
    for (const words of ['Mann Patel', 'web designer', 'Toronto', 'small businesses', 'booked']) await expect(h1).toContainText(words);
    await expect(page.locator('#hero .cover__say, #hero-title .cover__line')).toHaveCount(0);
  });

  // Round 12 "Plain" (10 Dec 2026): Home is the owner's questions, each answered in its first line, so any answer can be
  // quoted with its question. The "at a glance" summary stays gone (upgrade report R1.1); the definition opens llms.txt.
  // Round 15 "Day and night" (11 Dec 2026, docs/35-day-and-night.md): each section is labelled by its
  // subject ("Recent work", "What I do"), and its first line is still a sentence that answers it.
  test('Home is easy to quote: an answer-first opening, and each section’s first line answers it', async ({ page }) => {
    await page.goto('/');
    expect((await page.locator('#hero-title').innerText()).replace(/\s+/g, ' ')).toMatch(/^Hi! I’m Mann Patel, a web designer/);
    await expect(page.locator('#summary')).toHaveCount(0);
    // Round 15 video pass (11 Dec 2026): the sections lost their grey lead sentence (the video has none); the content
    // itself is the answer. The opening sentence under the headline says what the free check is, the area sheet says
    // where Mann is based, and each service is one plain sentence.
    await expect(page.locator('.intro__say')).toContainText('The website check is free: I look at your website and Google listing, then reply myself.');
    // SEO audit, 20 Dec 2026: the headings name the service and the place (renamed on purpose).
    for (const [id, label] of [
      ['work', 'Recent websites'],
      ['where', 'Web design in Scarborough and North York'],
      ['what', 'Websites, Google listings and booking'],
    ] as const)
      await expect(page.locator(`#${id} h2`)).toHaveText(label);
    const home = page.locator('#where .areas__cell').filter({ hasText: 'Based here' });
    await expect(home).toHaveCount(1);
    await expect(home).toContainText('Web design in Scarborough');
    for (const text of await page.locator('#what .svc__text').allInnerTexts()) expect(text).toMatch(/^[A-Z].+\.$/);
    // The work answer names the clients on its cards.
    for (const name of ['Krish Consultancy', 'Samp Hair & Spa', 'Nest & Rest Cleaning']) await expect(page.locator('#work')).toContainText(name);
  });

  test('phones: the hero photo loads a file big enough for the screen, and nothing over it takes a tap', async ({ browser }) => {
    const context = await browser.newContext({ viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true, deviceScaleFactor: 3 });
    const page = await context.newPage();
    await page.goto('/');
    // Round 12 "Plain" (10 Dec 2026): a small round photo beside Mann's name. Round 14 "Live": the stage's portrait.
    // Round 15 "Day and night": the face in the headline.
    const photo = page.locator('.meet__print img');
    await photo.scrollIntoViewIfNeeded();
    await page.waitForFunction(() => (document.querySelector('.meet__print img') as HTMLImageElement).complete);
    // The width of the file the browser chose, from the srcset entry it loaded, against the drawn width.
    const [chosen, drawn] = await photo.evaluate((img: HTMLImageElement) => {
      const pic = img.closest('picture')!;
      const sets = [...pic.querySelectorAll('source'), img].map((e) => e.getAttribute('srcset') ?? '').join(',');
      const entry = sets
        .split(',')
        .map((c) => c.trim().split(/\s+/))
        .find(([url]) => url && new URL(url, location.href).href === img.currentSrc);
      return [entry ? parseInt(entry[1], 10) : 0, img.getBoundingClientRect().width * devicePixelRatio];
    });
    expect(chosen).toBeGreaterThanOrEqual(drawn);
    // Nothing on the portrait takes a tap: its middle is the photo itself, not a link.
    await expect(page.locator('#hero-title :is(button, a)')).toHaveCount(0);
    expect(
      await photo.evaluate((img) => {
        const r = img.getBoundingClientRect();
        return document.elementFromPoint(r.left + r.width / 2, r.top + r.height / 2)?.closest('a, button') ?? null;
      }),
    ).toBeNull();
    await context.close();
  });

  test('about on a phone: the headline and its button open the page, and the photos follow the story', async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 844 });
    await page.goto('/about/');
    // 23 Nov 2026: About uses the same square portrait as the hero. Round 12: it follows the introduction.
    // Round 15 "Day and night" (11 Dec 2026, docs/35-day-and-night.md): the portrait is the top print of a small stack of
    // three (Mann, then Nest & Rest and Samp). Round 15 video pass: the opening is the statement and one button, as in
    // the video, and the stack has a band of its own after "How I got here".
    await expect(page.locator('.pol__card').first().locator('img')).toHaveAttribute('src', /mann-patel-portrait/);
    await expect(page.locator('.pol__card')).toHaveCount(3);
    await expect(page.locator('h1')).toBeInViewport({ ratio: 1 });
    await expect(page.locator('.ab [data-head-cta]')).toBeInViewport({ ratio: 1 });
    const pos = await page.evaluate(() => {
      const top = (sel: string) => document.querySelector(sel)!.getBoundingClientRect().top + scrollY;
      return { story: top('#story'), photo: top('.pol'), rules: top('#rules') };
    });
    expect(pos.photo).toBeGreaterThan(pos.story);
    expect(pos.photo).toBeLessThan(pos.rules);
    await noHorizontalOverflow(page);
    // Desktop keeps the stack in its own band, centred in the frame.
    await page.setViewportSize({ width: 1440, height: 900 });
    const centred = await page.evaluate(() => {
      const p = document.querySelector('.pol')!.getBoundingClientRect();
      return Math.abs(p.left + p.width / 2 - document.documentElement.clientWidth / 2) < 2;
    });
    expect(centred).toBe(true);
  });
});

test.describe('desktop layout (14 Nov 2026)', () => {
  // Round 12 "Plain" (10 Dec 2026): one surface. The hero is as tall as its content, and no section has a band of its own
  // colour, so no strip of another section can show below it.
  test('one surface: no section on the main pages has a background band of its own', async ({ page }) => {
    await page.setViewportSize({ width: 1440, height: 900 });
    for (const path of ['/', '/services/', '/pricing/', '/work/', '/about/', '/contact/']) {
      await page.goto(path);
      const bands = await page.$$eval('main > section, main > header, footer > section', (els) =>
        els.filter((e) => getComputedStyle(e).backgroundColor !== 'rgba(0, 0, 0, 0)').map((e) => e.id || e.className),
      );
      expect(bands, path).toEqual([]);
    }
  });

  // Round 15 "Day and night": the price rows left Home. "What I do" sets the three services side by side from 48em, and
  // their icons, names and prices each share a line.
  test('the home services line up: icons, names and prices on the same lines across the three columns', async ({ page }) => {
    await page.setViewportSize({ width: 1440, height: 900 });
    await page.goto('/');
    const rows = await page.$$eval('#what .svc__item', (items) =>
      items.map((it) => ({
        icon: Math.round(it.querySelector('.svc__icon')!.getBoundingClientRect().top),
        name: Math.round(it.querySelector('.svc__name')!.getBoundingClientRect().top),
        price: Math.round(it.querySelector('.svc__price')!.getBoundingClientRect().top),
      })),
    );
    expect(rows).toHaveLength(3);
    for (const key of ['icon', 'name', 'price'] as const) expect(new Set(rows.map((r) => r[key])).size, key).toBe(1);
  });

  // Round 12 "Plain" (10 Dec 2026): the tiles and the side-by-side table were removed; each offer was a section of the
  // same index grid, its name in the question column.
  // Round 18 (13 Dec 2026, docs/38-showcase-and-pricing.md): Mann asked for a proper arrangement of the prices, so the
  // offers are cards side by side again, three to a row: the three core packages, then the fix, care and the free check.
  // Still no table, and no badge says which one is popular.
  test('pricing: the offers stand side by side, three to a row, and the free check links to its form', async ({ page }) => {
    await page.setViewportSize({ width: 1440, height: 900 });
    await page.goto('/pricing/');
    const cards = await page.$$eval('section.pkg, #pkg-check-up', (els) =>
      els.map((e) => ({ id: e.id, top: Math.round(e.getBoundingClientRect().top + scrollY), h: Math.round(e.getBoundingClientRect().height) })),
    );
    expect(cards.map((c) => c.id)).toEqual(['pkg-website-launch', 'pkg-local-visibility', 'pkg-website-enquiry', 'pkg-website-fix', 'pkg-care', 'pkg-check-up']);
    // Each row shares its top and its height, so the prices and the buttons line up across it.
    for (const row of [cards.slice(0, 3), cards.slice(3)]) {
      expect(new Set(row.map((c) => c.top)).size).toBe(1);
      expect(new Set(row.map((c) => c.h)).size).toBe(1);
    }
    expect(cards[3].top).toBeGreaterThan(cards[0].top + cards[0].h);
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
      // Case-study cards are JPEG since 22 Nov 2026 (upgrade report R2.4); every other card is a PNG drawn at build time.
      if (path.startsWith('/work/') && path !== '/work/') expect(image, path).toMatch(/^\/og\/work-[a-z-]+\.jpg$/);
      else expect(image, path).toMatch(/^\/og\/p\/[a-z0-9-]+\.png$/);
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
    const sections: [string, string][] = [
      // SEO audit, 20 Dec 2026: renamed on purpose, so each heading names the service, the place or the questions.
      ['#work', 'Recent websites'],
      ['#where', 'Web design in Scarborough and North York'],
      ['#what', 'Websites, Google listings and booking'],
      // Round 15 video pass (11 Dec 2026): the details heading is a statement, as in the video.
      ['#details', 'Small details that help people book'],
      ['#faq', 'Questions about cost and ownership'],
    ];
    for (const [id, h2] of sections) {
      const section = page.locator(id);
      await expect(section.getByRole('heading', { level: 2 }).first()).toHaveText(h2);
      await expect(section.locator('.eyebrow:not(.eyebrow--plain)')).toHaveCount(0);
    }
    // The questions are the body face, sentence case and never tracked out (no mono capitals). Large type may be set a
    // hair tighter (round 12: -0.01em at heading sizes), never wider.
    const style = await page.locator('#faq .ix__q').evaluate((e) => {
      const cs = getComputedStyle(e);
      return { transform: cs.textTransform, spacing: cs.letterSpacing, family: cs.fontFamily };
    });
    expect(style.transform).toBe('none');
    expect(style.spacing === 'normal' ? 0 : parseFloat(style.spacing)).toBeLessThanOrEqual(0);
    expect(style.family).not.toMatch(/mono/i);
    expect(await page.locator('main').innerText()).not.toMatch(/\b0\d \/ /);
    // Links to the old section names still land on the section that answers the same question.
    // Round 15: who and how moved to Story (About).
    for (const [from, to] of [['what-i-do', '/#what'], ['with-me', '/about/'], ['how-i-work', '/about/#process'], ['check', '/contact/?package=check-up#check']]) {
      await page.goto(`/#${from}`);
      await page.waitForURL((u) => u.pathname + u.search + u.hash === to);
    }
  });

  test('every FAQ question is an h3 inside its summary, set exactly like the summary', async ({ page }) => {
    // Round 12 "Plain": /services/ has one question ("Where do you work?"), answered as its own section (an h2), so it has
    // no accordion; the FAQ schema test checks that its question is shown.
    for (const path of ['/', '/pricing/', '/services/web-design/', '/web-design-scarborough/', '/websites-for-cleaning-companies/']) {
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
    await expect(fit).toContainText('The Website package, $1,950');
    await expect(fit).toContainText('Website Fix, $450–$850');
    // Every price question is asked as a question, under a plain heading.
    await expect(page.locator('#pr-faq-q')).toHaveText('Questions about prices');
    for (const q of await page.locator('#pr-faq .acc__q').allInnerTexts()) expect(q.trim()).toMatch(/\?$/);
  });

  test('the pages for a trade are linked from Home and from every footer', async ({ page }) => {
    // SEO audit, 20 Dec 2026: before this they were reached only from Services, the case studies and the guides.
    for (const path of ['/', '/contact/', '/about/']) {
      await page.goto(path);
      for (const slug of ['websites-for-cleaning-companies', 'websites-for-salons-and-spas']) {
        await expect(page.locator(`footer .ftr__col a[href="/${slug}/"]`), `${path} footer → ${slug}`).toHaveCount(1);
        if (path === '/') await expect(page.locator(`main .work__trade a[href="/${slug}/"]`)).toHaveCount(1);
      }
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
    for (const path of ['/', '/services/', '/about/', '/guides/how-much-does-a-website-cost-in-toronto/']) {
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
    await page.locator('label.area', { hasText: 'Get found and chosen' }).click();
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
    await clickWithoutLeaving('footer a[data-contact="email"]');
    // D4 (design upgrade, 17 Nov 2026): the contact icons left the hero, so WhatsApp is clicked in the footer, and the
    // hero's free-check button now carries the "hero" placement (was the hero's WhatsApp icon).
    await clickWithoutLeaving('footer a[data-contact="whatsapp"]');
    await clickWithoutLeaving('#hero [data-hero-cta]');
    await page.goto('/contact/');
    await clickWithoutLeaving('main a[data-contact="phone"]');
    await expect.poll(() => logged.length).toBeGreaterThanOrEqual(7);
    const events = await Promise.all(logged);

    const named = events.filter(([n]) => n.endsWith('_click') && n !== 'contact_click' && n !== 'cta_click');
    expect(named).toEqual([
      ['email_click', { location: 'footer' }],
      ['whatsapp_click', { location: 'footer' }],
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
        .filter((e) => e.offsetWidth > 0 && e.offsetHeight > 0 && getComputedStyle(e).visibility !== 'hidden')
        .map((e) => ({ name: (e.textContent || e.getAttribute('aria-label') || '').trim().replace(/\s+/g, ' ').slice(0, 30), w: e.offsetWidth, h: e.offsetHeight }))
        .filter((t) => t.w < 43.5 || t.h < 43.5),
    );
  // Round 12 "Plain" (10 Dec 2026): the footer's links by their places (a link inside a sentence is exempt, as in WCAG).
  const TARGETS =
    'header a, header button, footer .ftr__col li a, footer .ftr__reach a, footer .ftr__legal a, footer button, .sl__btn, .ca__btn, a.btn, button.btn';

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
        await page.getByRole('button', { name: 'Menu' }).click();
        expect(await tooSmall(page, '#site-menu a, #site-menu button'), 'phone menu').toEqual([]);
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
    await page.goto('/');
    const home = page.locator('header a.wordmark');
    await expect(home).toHaveAccessibleName('Mann Patel, home');
    await expect(home.locator('svg')).toHaveAttribute('role', 'img');
    await expect(home.locator('svg')).toHaveAccessibleName('Mann Patel');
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
    for (const [path, colour] of [
      ['/', 'rgb(11, 11, 12)'],
      ['/about/', 'rgb(212, 248, 74)'],
    ] as const) {
      await page.goto(path);
      await page.keyboard.press('Tab'); // keyboard mode, so focus() below shows :focus-visible
      // Buttons sit their ring 4px off, clear of the pill.
      for (const sel of ['footer nav[aria-label="Footer"] a', 'main a.btn'])
        expect(await ring(sel), `${path} ${sel}`).toEqual(['solid', '2px', colour, /btn/.test(sel) ? '4px' : '2px']);
    }
    const tokens = await page.evaluate(() => {
      const s = getComputedStyle(document.documentElement);
      return [s.getPropertyValue('--accent-on-light').trim(), s.getPropertyValue('--focus-on-light').trim()];
    });
    expect(tokens).toEqual(['#637b05', '#0b0b0c']);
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
  test('R6.1: at desktop the hero’s button and note start on the H1’s left edge', async ({ page }) => {
    for (const width of [1024, 1440, 1920]) {
      await page.setViewportSize({ width, height: 900 });
      await page.goto('/');
      const h1 = (await page.locator('#hero-title').boundingBox())!;
      for (const sel of ['#hero .hero__go', '#hero [data-hero-cta]']) {
        const box = (await page.locator(sel).boundingBox())!;
        expect(Math.abs(box.x - h1.x), `${sel} at ${width}px`).toBeLessThanOrEqual(1);
      }
    }
  });

  // Round 12: the portrait is a small photo beside his name (the 420px framed portrait of R3.1 is gone with the frame);
  // still one per page, and still no lime behind it. Round 14 "Live" made it large, in a soft lime light (.stage__glow).
  // Round 15 "Day and night" (11 Dec 2026, docs/35-day-and-night.md): the small round face in the
  // headline again; the hero's soft light (.hero__glow) sits behind the whole hero, not the photo. Still one per page;
  // the photo itself has no lime surface, ring or border.
  test('R3.1: one portrait on Home, in the hero, with no lime surface or ring on the photo', async ({ page }) => {
    await page.setViewportSize({ width: 1440, height: 900 });
    await page.goto('/');
    await page.locator('.meet__print').scrollIntoViewIfNeeded();
    await expect(page.locator('.meet__print img')).toBeVisible();
    const around = await page.locator('.meet__print .meet__img').evaluate((e) => {
      const out: string[] = [];
      for (const el of [e, ...e.querySelectorAll('*')]) {
        const cs = getComputedStyle(el);
        out.push(`${cs.backgroundImage} ${cs.backgroundColor} ${cs.borderTopColor} ${cs.boxShadow} ${cs.outlineColor}`);
      }
      return out.join(' ');
    });
    expect(around).not.toMatch(/212, 248, 74|228, 255, 115/);
  });

  // Round 13 "Proof": the photo opens the sentence that names him; nothing else sits around it. Round 14 "Live": three
  // moments and one caption sat around the stage.
  // Round 15 "Day and night": the headline is the sentence that names him; the face in it is a picture only, and the
  // hero holds nothing else but the button and its note.
  test('R6.2: the sentence that names him is plain; the face in it is a picture only', async ({ page }) => {
    await page.setViewportSize({ width: 1440, height: 900 });
    await page.goto('/');
    // SEO audit, 20 Dec 2026: + the line under the H1 ("Web design and local SEO for Toronto small businesses").
    expect(await page.locator('#hero .hero__in > *').evaluateAll((els) => els.map((e) => e.className))).toEqual(['hero__h', 'hero__sub', 'hero__go']);
    await expect(page.locator('#hero .hero__sub')).toHaveText('Web design and local SEO for Toronto small businesses');
    await expect(page.locator('#hero-title .hero__face :is(figcaption, button, svg, a)')).toHaveCount(0);
    await expect(page.locator('#hero .stage, #hero .moment, #hero figcaption')).toHaveCount(0);
  });

  test('R7.2: one wording for the actions: "Get a free website check" and, once set, "Book a 15-minute call"', async ({ page }) => {
    for (const path of ['/', '/services/', '/pricing/', '/about/', '/work/']) {
      await page.goto(path);
      const labels = (await page.locator('main a.btn, footer a.btn, header a.btn').allInnerTexts()).map((t) => t.replace(/\s+/g, ' ').trim());
      for (const retired of ['Start a project', 'Request the free check', 'Get a free website and Google check', 'Full pricing and what’s included'])
        expect(labels, `${path}: ${retired}`).not.toContain(retired);
    }
    await page.goto('/');
    // Round 12: the footer's opening holds the closing actions. Round 13 "Proof": it asks "Where do your customers get
    // stuck?", with the free check as its button and the short brief (or, once set, the call) as a quiet link under it.
    // Round 15 "Day and night": the close says whether Mann is taking projects, then the email with a copy button, then
    // the free check and the direct ways to reach him as links, and, once set, the call.
    const close = page.locator('footer .ftr__close');
    await expect(close.locator('.mail__addr')).toHaveAttribute('href', /^mailto:info@mannpatel\.me/);
    const check = close.locator('.ftr__reach a').first();
    await expect(check).toHaveText('Get a free website check');
    await expect(check).toHaveAttribute('href', '/contact/?package=check-up#check');
    if (BOOKING_SET) await expect(close.getByRole('link', { name: 'Book a 15-minute call' })).toHaveCount(1);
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
    // Round 15: the footer's close offers it as its first link.
    await expect(page.locator('footer .ftr__close .ftr__reach a').first()).toHaveAttribute('href', href);
    await page.evaluate(() => scrollTo({ top: 0, behavior: 'instant' }));
    await page.locator('[data-menu-open]').click();
    await expect(page.locator('#site-menu .sheet__cta')).toHaveAttribute('href', href);
  });

  test('R12.3: the client projects lead the work, on Home and on /work/', async ({ page }) => {
    // 6 Dec 2026: Krish Consultancy, the newest client project, comes first; Mann's own business stays last.
    await page.goto('/');
    await expect(page.locator('#work .wc__name').first()).toHaveText('Krish Consultancy');
    await expect(page.locator('#work .sw__index')).toHaveCount(0);
    await page.goto('/work/');
    await expect(page.locator('main a[href="/work/krish-consultancy/"]').first()).toBeVisible();
    const order = await page.locator('main a[href^="/work/"][href$="/"]').evaluateAll((els) => [...new Set(els.map((e) => e.getAttribute('href')))]);
    expect(order.indexOf('/work/krish-consultancy/')).toBeLessThan(order.indexOf('/work/samp-hair-spa/'));
    expect(order.indexOf('/work/samp-hair-spa/')).toBeLessThan(order.indexOf('/work/nest-and-rest-cleaning/'));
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

  test('Website care is listed once, as its price row (it was also an "Also" row with the same sentence)', async ({ page }) => {
    await page.goto('/services/');
    await expect(page.locator('#more a[href="/services/website-care/"]')).toHaveCount(0);
    await expect(page.locator('main a[data-package="care"][href="/services/website-care/"]')).toHaveCount(1);
    await expect(page.locator('main')).toContainText('I keep your website working and make small changes each month.');
  });
});
