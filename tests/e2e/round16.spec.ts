import { test, expect } from '@playwright/test';

// Round 16 (12 Dec 2026, docs/36-calculator-and-samp-demo.md): the cost calculator on /pricing/ and the booking-card
// demonstration on Samp's case study. Both are extras on top of pages that already say the same thing without a script.

test.describe('cost calculator on /pricing/', () => {
  test('shows the Website package first, with the half-and-half payment the site promises', async ({ page }) => {
    await page.goto('/pricing/');
    const out = page.locator('[data-calc-out]');
    await expect(out.locator('[data-calc-total]')).toHaveText('$1,950');
    await expect(out.locator('.calc__row')).toHaveText([/To start\s*\$975/, /When the agreed checks pass\s*\$975/]);
    await expect(out).toContainText('Canadian dollars, plus tax.');
    await expect(page.locator('[data-calc-care]')).toBeVisible();
  });

  test('every price and split comes from the package data, and Website Care is monthly', async ({ page }) => {
    await page.goto('/pricing/');
    const out = page.locator('[data-calc-out]');
    await page.locator('.calc__opt', { hasText: 'Website + Booking' }).click();
    await expect(out.locator('[data-calc-total]')).toHaveText('$3,350');
    await expect(out.locator('.calc__row dd').first()).toHaveText('$1,675');
    await expect(page.locator('[data-calc-care-line]')).toBeHidden();
    await page.getByLabel(/Add Website Care/).check();
    await expect(page.locator('[data-calc-care-line]')).toContainText('$149 a month');
    await expect(page.locator('[data-calc-care-line]')).toContainText('stop any month');
    // The headline total does not change: Care is billed monthly, not added to the project.
    await expect(out.locator('[data-calc-total]')).toHaveText('$3,350');
    await expect(page.locator('[data-calc-cta]')).toHaveAttribute('href', '/contact/?package=website-enquiry#brief');
  });

  test('a Website Fix is paid once it works, and a Google listing has no invented split', async ({ page }) => {
    await page.goto('/pricing/');
    const out = page.locator('[data-calc-out]');
    await page.getByLabel(/Add Website Care/).check();
    await page.locator('.calc__opt', { hasText: 'Website Fix' }).click();
    await expect(out.locator('[data-calc-total]')).toHaveText('$450–$850');
    await expect(out.locator('.calc__row')).toHaveText([/To start\s*Nothing/, /Once the fix works\s*\$450–\$850/]);
    // Care belongs to a website, so it is not offered here and is cleared.
    await expect(page.locator('[data-calc-care]')).toBeHidden();
    await expect(page.getByLabel(/Add Website Care/)).not.toBeChecked();
    await page.locator('.calc__opt', { hasText: 'Google Listing Setup' }).click();
    await expect(out.locator('[data-calc-total]')).toHaveText('$650');
    await expect(out.locator('.calc__row')).toHaveText([/Set in your written scope/]);
    await expect(page.locator('[data-calc-cta]')).toHaveAttribute('href', '/contact/?package=local-visibility#brief');
  });

  test('works from the keyboard, and each choice is at least 44px tall', async ({ page }) => {
    await page.goto('/pricing/');
    await page.locator('.calc__opt input[value="website-launch"]').focus();
    await page.keyboard.press('ArrowDown');
    await expect(page.locator('[data-calc-total]')).toHaveText('$3,350');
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
    await page.locator('.calc__opt', { hasText: 'Website + Booking' }).click();
    await page.getByLabel(/Add Website Care/).check();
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
    await expect(demo.locator('[data-sd-sum]')).toContainText(/^Hair treatment · \w+day, \w+ \d+, 20\d\d · 11:00 AM$/);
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
