import { test, expect, type Page } from './open';

// "Cut" (21 Dec 2026, docs/44-cut.md): the brief's own checks that outlive its look: the five services carry one order
// and one set of names; more than one need travels from /start/ to the recap; nothing here is ever really sent (every
// POST is intercepted). "The street" (22 Dec 2026, docs/45-the-street.md) replaced its Home, so the checks of that Home
// (its H1, its word count, the Krish switch) are now pieces.spec.ts's, for the Home that is there ("Pieces", docs/46-pieces.md, replaced both).

/** Every POST to the enquiry endpoint answered here, so no test can send a real enquiry. */
async function interceptEnquiries(page: Page) {
  const posted: unknown[] = [];
  await page.route('**/api/enquiry/', (route) => {
    if (route.request().method() !== 'POST') return route.continue();
    posted.push(route.request().postDataJSON());
    return route.fulfill({ json: { ok: true, id: 'enq_20261221_deadbeef', acknowledgement: 'sent', fit: 'fit', next: '/start/fit/' } });
  });
  return posted;
}

test.describe('Cut: the Krish quote demo', () => {
  test('the case study’s quote demo is labelled, sends nothing, and resets', async ({ page }) => {
    const posted = await interceptEnquiries(page);
    const requests: string[] = [];
    page.on('request', (r) => r.method() !== 'GET' && requests.push(r.url()));
    await page.goto('/work/krish-consultancy/#quote');
    const demo = page.locator('#quote');
    await expect(demo).toContainText(/demo/i);
    await expect(demo).toContainText(/nothing is sent|sends nothing|not sent/i);
    const reset = demo.getByRole('button', { name: /reset|start again/i });
    await expect(reset).toHaveCount(1);
    expect(posted).toEqual([]);
    expect(requests).toEqual([]);
  });
});

test.describe('Cut: the offer and the brief', () => {
  test('/contact/ with a preselection keeps /contact/ as its canonical', async ({ page, request }) => {
    // The page is prerendered: a preselection is read in the browser, so the server sends the same document whatever
    // the query, and its canonical (written only when the build knows the site's address) can't carry the query.
    const plain = await (await request.get('/contact/')).text();
    for (const q of ['?service=ai-receptionist', '?package=website-enquiry&service=booking', '?service=area-search']) {
      expect(await (await request.get('/contact/' + q)).text(), q).toBe(plain);
      await page.goto('/contact/' + q + '#brief');
      const canonical = page.locator('link[rel=canonical]');
      if (await canonical.count()) expect(new URL((await canonical.getAttribute('href'))!).pathname).toBe('/contact/');
    }
  });

  test('every service row’s action preselects a real choice on the brief, old links included', async ({ page }) => {
    await interceptEnquiries(page);
    const cases: [string, string[]][] = [
      ['?package=website-launch#brief', ['area-website']],
      ['?package=website-enquiry&service=booking#brief', ['area-follow-up', 'booking']],
      ['?service=area-search#brief', ['area-search']],
      ['?package=local-visibility&service=business-profile#brief', ['area-found', 'business-profile']],
      ['?service=ai-receptionist#brief', ['ai-receptionist']],
      // A link from before "Cut".
      ['?package=launch#brief', ['area-follow-up']],
    ];
    for (const [q, want] of cases) {
      await page.goto('/contact/' + q);
      const checked = await page.locator('input[name="services"]:checked').evaluateAll((e) => e.map((x) => (x as HTMLInputElement).value));
      for (const id of want) expect(checked, q).toContain(id);
    }
  });

  test('the brief takes more than one need, or “Help me decide”', async ({ page }) => {
    await interceptEnquiries(page);
    await page.goto('/contact/#brief');
    await expect(page.locator('#brief')).toContainText('Choose as many as apply');
    // The needs are on step 2 of the form: checkboxes, so several can be chosen, with "Help me decide" among them.
    const needs = page.locator('#brief .areas input[name="services"]');
    expect(await needs.evaluateAll((els) => els.map((e) => (e as HTMLInputElement).type))).toEqual(Array(6).fill('checkbox'));
    await expect(needs.and(page.locator('[value="not-sure"]'))).toHaveCount(1);
    await expect(page.locator('#brief .areas label').filter({ has: page.locator('[value="not-sure"]') })).toContainText('Help me decide');
  });

  test('the AI Receptionist pilot: its own page in a preview build, and the row says it is a pilot', async ({ page }) => {
    // A release build (SITE_MODE=production) links the row to /contact/?service=ai-receptionist#brief instead; the
    // production SEO check (scripts/seo-check.mjs on that build) and src/data/offer.ts → offerHref cover that config.
    const res = await page.goto('/services/ai-receptionist/');
    expect(res!.status()).toBe(200);
    await expect(page.locator('h1')).toHaveCount(1);
    await expect(page.getByRole('link', { name: 'Discuss a pilot' }).first()).toHaveAttribute('href', /\/contact\/\?service=ai-receptionist#brief$/);
  });

  test('several needs travel from /start/ to the recap, with one estimate, and nothing is really sent', async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 844 });
    const posted = await interceptEnquiries(page);
    await page.goto('/start/');
    const pick = (t: string) => page.locator('label', { hasText: t }).first().click();
    await pick('Salon, spa or beauty');
    // Continue with nothing chosen asks for a choice.
    await page.getByRole('button', { name: 'Continue' }).click();
    await expect(page.locator('[data-error-for="need"]')).not.toBeEmpty();
    // "Help me decide" is exclusive.
    await pick('Website Design & Redesign');
    await pick('Help me decide');
    expect(await page.locator('input[name="need"]:checked').evaluateAll((e) => e.map((x) => (x as HTMLInputElement).value))).toEqual(['not-sure']);
    await pick('Websites That Book Appointments');
    await pick('AEO, GEO & SEO');
    await page.getByRole('button', { name: 'Continue' }).click();
    await pick('$2,500 – $5,000');
    await pick('As soon as possible');
    await pick('I do');
    await page.fill('#fit-name', 'Test Owner');
    await page.fill('#fit-email', 'owner@example.ca');
    await page.getByRole('button', { name: 'See my next step' }).click();
    await page.waitForURL('**/start/fit/');
    expect((posted[0] as { need: string[] }).need).toEqual(['booking', 'search']);
    const recap = page.locator('[data-needs-recap]');
    await expect(recap).toBeVisible();
    await expect(recap).toContainText('Websites That Book Appointments');
    await expect(recap).toContainText('$3,350 once, plus AEO, GEO & SEO, quoted by scope');
    expect(posted).toHaveLength(1);
  });
});

test.describe('Cut: pricing layout', () => {
  // "Sharp" (22 Dec 2026): five prices in one list, beside the price in bricks when there is room.
  test('the five prices are one list, beside the bricks wide and under them on a phone', async ({ page }) => {
    await page.setViewportSize({ width: 1440, height: 900 });
    await page.goto('/pricing/');
    const a = (await page.locator('.prices__spot').boundingBox())!;
    const b = (await page.locator('#list').boundingBox())!;
    expect(b.x).toBeGreaterThan(a.x + a.width - 1);
    await expect(page.locator('#pkg-care > summary')).toBeInViewport();
    await page.setViewportSize({ width: 390, height: 844 });
    await page.reload();
    const c = (await page.locator('#pkg-website-launch').boundingBox())!;
    const d = (await page.locator('#pkg-website-enquiry').boundingBox())!;
    expect(d.y).toBeGreaterThan(c.y + c.height - 1);
  });
});
