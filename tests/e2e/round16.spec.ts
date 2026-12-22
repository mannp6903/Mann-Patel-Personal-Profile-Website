import { test, expect, openFolds } from './open';

// Round 16 (12 Dec 2026, docs/36-calculator-and-samp-demo.md): the cost calculator on /pricing/ and the booking-card
// demonstration on Samp's case study. Both are extras on top of pages that already say the same thing without a script.

// "Cut" (21 Dec 2026, docs/44-cut.md): the calculator takes several services at once and adds them up with the shared
// rules in src/lib/estimate.ts (website + booking = the booking website, once; care monthly and separate; quoted work
// never free). Same intent as round 16: every number from the package data, keyboard and no-JS safe, nothing sent.
// "Cut" (21 Dec 2026): the price list above the calculator names the same services, so the options are found inside
// the calculator.
test.describe('cost calculator on /pricing/', () => {
  test('starts with the website, with the half-and-half payment the site promises', async ({ page }) => {
    await page.goto('/pricing/');
    const out = page.locator('[data-calc-out]');
    await expect(out.locator('[data-calc-total]')).toHaveText('$1,950 once');
    await expect(out.locator('.calc__row')).toHaveText([/To start\s*\$975/, /When the agreed checks pass\s*\$975/]);
    await expect(out).toContainText('Canadian dollars, plus tax.');
  });

  test('website + booking is $3,350 once; booking + care lists $149 a month separately', async ({ page }) => {
    await page.goto('/pricing/');
    const out = page.locator('[data-calc-out]');
    await page.locator('#calculator').getByLabel('Websites That Book Appointments').check();
    await expect(out.locator('[data-calc-total]')).toHaveText('$3,350 once');
    await expect(out.locator('.calc__line', { hasText: 'Website Design & Redesign' })).toContainText('Included in Websites That Book Appointments');
    await expect(out.locator('.calc__row dd').first()).toHaveText('$1,675');
    await page.locator('#calculator').getByLabel('Website Design & Redesign').uncheck();
    await page.locator('#calculator').getByLabel('Website Care').check();
    // The one-time figure does not change: Care is billed monthly, on its own line.
    await expect(out.locator('[data-calc-total]')).toHaveText('$3,350 once, and $149 a month for Website Care');
    await expect(out.locator('.calc__row', { hasText: 'Every month' })).toContainText('$149 a month');
    await expect(page.locator('[data-calc-cta]')).toHaveAttribute('href', '/contact/?package=website-enquiry&services=booking#brief');
  });

  test('quoted work is never free or $0, and qualifies the total; a fix is paid once it works', async ({ page }) => {
    await page.goto('/pricing/');
    const out = page.locator('[data-calc-out]');
    await page.locator('#calculator').getByLabel('Website Design & Redesign').uncheck();
    await page.locator('#calculator').getByLabel('AEO, GEO & SEO').check();
    await expect(out.locator('[data-calc-total]')).toHaveText('AEO, GEO & SEO: quoted by scope');
    await page.locator('#calculator').getByLabel('ChatGPT & Google Business Profiles').check();
    await expect(out.locator('[data-calc-total]')).toHaveText('$650 once, plus AEO, GEO & SEO, quoted by scope');
    expect(await out.innerText()).not.toMatch(/\$0\b|\bfree\b/i);
    await page.locator('#calculator').getByLabel('Website Fix').check();
    await expect(out.locator('[data-calc-total]')).toHaveText('$1,100–$1,500 once, plus AEO, GEO & SEO, quoted by scope');
    await expect(out.locator('.calc__row', { hasText: 'Once the fix works' })).toContainText('$450–$850');
    await expect(out.locator('.calc__row', { hasText: 'payment dates' })).toContainText('Set in your written scope');
  });

  test('works from the keyboard, and each choice is at least 44px tall', async ({ page }) => {
    await page.goto('/pricing/');
    // The section it is in opens over a moment, and focus() doesn't wait for that (seen on a slow machine).
    await expect(page.locator('.calc__opt input[value="booking"]')).toBeVisible();
    await page.locator('.calc__opt input[value="booking"]').focus();
    await page.keyboard.press('Space');
    await expect(page.locator('[data-calc-total]')).toHaveText('$3,350 once');
    for (const h of await page.locator('.calc__opt').evaluateAll((els) => els.map((e) => e.getBoundingClientRect().height)))
      expect(h).toBeGreaterThanOrEqual(44);
  });

  test('without JavaScript the calculator is not offered and the price list still says every price', async ({ browser }) => {
    const ctx = await browser.newContext({ javaScriptEnabled: false });
    const page = await ctx.newPage();
    await page.goto('/pricing/');
    await expect(page.locator('#calculator')).toBeHidden();
    await expect(page.locator('#list')).toContainText('$1,950');
    await ctx.close();
  });

  test('sends nothing: no request leaves the page when options change', async ({ page }) => {
    await page.goto('/pricing/');
    const posts: string[] = [];
    page.on('request', (r) => r.method() !== 'GET' && posts.push(r.url()));
    await page.locator('#calculator').getByLabel('Websites That Book Appointments').check();
    await page.locator('#calculator').getByLabel('Website Care').check();
    expect(posts).toEqual([]);
  });
});

test.describe('Samp booking-card demonstration', () => {
  test('asks for a service first, then walks the preview’s three steps and sends nothing', async ({ page }) => {
    await page.goto('/work/samp-hair-spa/');
    const posts: string[] = [];
    page.on('request', (r) => r.method() !== 'GET' && posts.push(r.url()));
    const demo = page.locator('#samp-demo');
    await expect(demo.locator('.sd__q:visible')).toHaveText('What would you like?');
    await expect(demo.locator('.sd__opt')).toHaveText([
      'Haircut & styling',
      'Hair colour & highlights',
      'Hair treatment',
      'Eyebrow threading',
      'Face threading',
    ]);
    // As in the preview: it asks for a service before moving on.
    await demo.locator('[data-sd-step="1"] [data-sd-next]').click();
    await expect(demo.locator('[data-sd-step="1"] [data-sd-ask]')).toBeVisible();
    await demo.locator('.sd__opt', { hasText: 'Hair treatment' }).click();
    await expect(demo.locator('[data-sd-step="1"] [data-sd-ask]')).toBeHidden();
    await demo.locator('[data-sd-step="1"] [data-sd-next]').click();
    // Step 2 needs a day and a time.
    await expect(demo.locator('.sd__q:visible')).toHaveText('When suits you?');
    await demo.locator('[data-sd-step="2"] [data-sd-next]').click();
    await expect(demo.locator('[data-sd-step="2"] [data-sd-ask]')).toBeVisible();
    await demo.locator('[data-sd-day]:not(.is-closed)').first().click();
    await demo.locator('.sd__time', { hasText: '11:00 AM' }).click();
    await demo.locator('[data-sd-step="2"] [data-sd-next]').click();
    // Step 3: the summary repeats the choice.
    await expect(demo.locator('.sd__q:visible')).toHaveText('A few details');
    await expect(demo.locator('[data-sd-sum]')).toContainText(/^Hair treatment, \w+day, \w+ \d+, 20\d\d, 11:00 AM$/);
    await demo.locator('[data-sd-step="3"] [data-sd-next]').click();
    await expect(demo.locator('.sd__q:visible')).toHaveText('That’s the request.');
    await expect(demo.locator('.sd__done')).toContainText('It is a request, not a booking');
    await expect(demo.locator('.sd__done')).toContainText('Here, nothing was sent.');
    expect(posts).toEqual([]);
    // Try it again starts over, with nothing kept.
    await demo.locator('[data-sd-again]').click();
    await expect(demo.locator('.sd__q:visible')).toHaveText('What would you like?');
    await expect(demo.locator('input[name="sd-service"]:checked')).toHaveCount(0);
  });

  test('Sundays are struck through and can’t be chosen; the days are Toronto’s', async ({ page }) => {
    await page.goto('/work/samp-hair-spa/');
    const demo = page.locator('#samp-demo');
    await demo.locator('.sd__opt').first().click();
    await demo.locator('[data-sd-step="1"] [data-sd-next]').click();
    const days = await demo.locator('[data-sd-day]').evaluateAll((els) =>
      els.map((e) => ({ dow: e.querySelector('.sd__dow')!.textContent, closed: e.classList.contains('is-closed'), disabled: e.querySelector('input')!.disabled })),
    );
    expect(days).toHaveLength(5);
    for (const d of days) {
      expect(d.closed).toBe(d.dow === 'Sun');
      expect(d.disabled).toBe(d.dow === 'Sun');
    }
  });

  test('works from the keyboard on a phone, and every choice is at least 44px tall', async ({ browser }) => {
    const ctx = await browser.newContext({ viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true });
    const page = await ctx.newPage();
    await page.goto('/work/samp-hair-spa/');
    await openFolds(page); // its own context, so the questions start shut
    const demo = page.locator('#samp-demo');
    await demo.scrollIntoViewIfNeeded();
    const tall = async (sel: string) => {
      for (const h of await demo.locator(sel).evaluateAll((els) => els.filter((e) => (e as HTMLElement).offsetParent).map((e) => e.getBoundingClientRect().height)))
        expect(h, sel).toBeGreaterThanOrEqual(44);
    };
    await tall('.sd__opt');
    await tall('[data-sd-step="1"] [data-sd-next]');
    await demo.locator('.sd__opt').first().click();
    await demo.locator('[data-sd-step="1"] [data-sd-next]').click();
    for (const sel of ['.sd__day:not(.is-closed)', '.sd__time', '[data-sd-step="2"] [data-sd-next]', '[data-sd-step="2"] [data-sd-back]']) await tall(sel);
    await ctx.close();
  });

  test('without JavaScript the demonstration is not offered and the real screens still show the path', async ({ browser }) => {
    const ctx = await browser.newContext({ javaScriptEnabled: false });
    const page = await ctx.newPage();
    await page.goto('/work/samp-hair-spa/');
    await expect(page.locator('#samp-demo')).toBeHidden();
    await expect(page.locator('.bp__step')).toHaveCount(3);
    await ctx.close();
  });

  test('only Samp’s case study has it', async ({ page }) => {
    for (const slug of ['nest-and-rest-cleaning', 'krish-consultancy']) {
      await page.goto(`/work/${slug}/`);
      await expect(page.locator('#samp-demo')).toHaveCount(0);
    }
  });
});
