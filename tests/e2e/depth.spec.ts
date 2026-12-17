// Round 20 "Depth" (docs/41-depth.md): the 3D layer arrives after the page, only when motion is welcome, and never
// stands in for the page's own content.
import { expect, test, type Page } from '@playwright/test';

const booted = (page: Page) => page.evaluate(() => document.documentElement.dataset.depth ?? null);

test.describe('round 20 "Depth": the opening', () => {
  test('on a laptop, the chrome Λ’s are drawn once the pointer moves, as decoration', async ({ page }) => {
    await page.setViewportSize({ width: 1440, height: 900 });
    await page.goto('/');
    await page.mouse.move(700, 400);
    await page.mouse.move(900, 300, { steps: 4 });
    const canvas = page.locator('.hero [data-depth="lambda"] canvas');
    await expect(canvas).toHaveCount(1, { timeout: 8000 });
    await expect(canvas).toHaveAttribute('aria-hidden', 'true');
    await expect(page.locator('.hero__depth')).toHaveAttribute('aria-hidden', 'true');
    expect(await booted(page)).toBe('full');
    // The headline is still the page's text, word for word.
    const said = await page.locator('#hero-title').evaluate((h) => (h.textContent ?? '').replace(/\s+/g, ' ').trim());
    expect(said).toBe('Hi! I’m Mann Patel, a web designer helping Toronto’s small businesses get found, chosen and booked.');
  });

  test('on a laptop, it also starts on its own once the page has been quiet for a few seconds', async ({ page }) => {
    await page.setViewportSize({ width: 1440, height: 900 });
    await page.goto('/');
    expect(await booted(page)).toBeNull();
    await expect(page.locator('.hero canvas')).toHaveCount(1, { timeout: 9000 });
  });

  test('on a phone nothing of it is fetched or drawn until the visitor touches or scrolls', async ({ browser }) => {
    const ctx = await browser.newContext({ viewport: { width: 375, height: 812 }, hasTouch: true, isMobile: true });
    const page = await ctx.newPage();
    const scripts: string[] = [];
    page.on('request', (r) => r.resourceType() === 'script' && scripts.push(new URL(r.url()).pathname));
    await page.goto('/');
    await page.waitForTimeout(4500);
    expect(await booted(page)).toBeNull();
    await expect(page.locator('canvas')).toHaveCount(0);
    const before = scripts.length;
    await page.touchscreen.tap(200, 760);
    await page.mouse.wheel(0, 10);
    await expect(page.locator('.hero canvas')).toHaveCount(1, { timeout: 8000 });
    expect(await booted(page)).toBe('lite');
    expect(scripts.length).toBeGreaterThan(before);
    await ctx.close();
  });

  test('with reduced motion there is no 3D layer at all', async ({ browser }) => {
    const ctx = await browser.newContext({ viewport: { width: 1440, height: 900 }, reducedMotion: 'reduce' });
    const page = await ctx.newPage();
    await page.goto('/');
    await page.mouse.move(700, 400);
    await page.mouse.wheel(0, 300);
    await page.waitForTimeout(4500);
    expect(await booted(page)).toBeNull();
    await expect(page.locator('canvas')).toHaveCount(0);
    await ctx.close();
  });
});

test.describe('round 20 "Depth": the map of where I work', () => {
  const toMap = async (page: Page) => {
    await page.mouse.move(700, 400);
    await expect.poll(() => booted(page), { timeout: 8000 }).toBe('full');
    await page.locator('#where').scrollIntoViewIfNeeded();
    await page.mouse.wheel(0, 200);
  };

  test('on a laptop, a pin rises for each place on the page, and each name opens that place’s page', async ({ page }) => {
    await page.setViewportSize({ width: 1440, height: 900 });
    await page.goto('/');
    await toMap(page);
    const map = page.locator('.where__map');
    await expect(map).toHaveAttribute('aria-hidden', 'true');
    await expect(map.locator('canvas')).toHaveCount(1, { timeout: 8000 });
    const cells = await page.locator('#where .areas__cell').evaluateAll((as) => as.map((a) => (a as HTMLAnchorElement).pathname));
    const labels = map.locator('.map-label');
    await expect(labels).toHaveCount(cells.length);
    const hrefs = await labels.evaluateAll((as) => as.map((a) => (a as HTMLAnchorElement).pathname));
    expect(hrefs).toEqual(cells);
    // The names are out of the Tab order: the cells below are the keyboard's links.
    for (const t of await labels.evaluateAll((as) => as.map((a) => a.getAttribute('tabindex')))) expect(t).toBe('-1');
    const first = labels.first();
    await expect(first).toBeVisible({ timeout: 4000 });
    await expect.poll(() => first.evaluate((e) => getComputedStyle(e).opacity), { timeout: 4000 }).toBe('1');
    await first.click();
    await expect(page).toHaveURL(new RegExp(`${cells[0]}$`));
  });

  test('the map keeps its room only where it can be drawn, and none of it with reduced motion', async ({ browser }) => {
    const ctx = await browser.newContext({ viewport: { width: 1440, height: 900 }, reducedMotion: 'reduce' });
    const page = await ctx.newPage();
    await page.goto('/');
    await expect(page.locator('.where__map')).toBeHidden();
    await ctx.close();
  });
});

test.describe('round 20 "Depth": the projects on a laptop and a phone', () => {
  const toWork = async (page: Page) => {
    await page.mouse.move(700, 400);
    await expect.poll(() => booted(page), { timeout: 8000 }).toBe('full');
    await page.locator('.wc').nth(1).scrollIntoViewIfNeeded();
    await expect(page.locator('.wc__depth[data-depth-on]')).toHaveCount(await page.locator('.wc__depth').count(), { timeout: 10000 });
  };

  test('a drag spins them and stays on the page; a click opens the case study', async ({ page }) => {
    await page.setViewportSize({ width: 1440, height: 900 });
    await page.goto('/');
    await toWork(page);
    const card = page.locator('.wc').nth(1);
    const href = await card.locator('.wc__link').evaluate((a) => (a as HTMLAnchorElement).pathname);
    // The pictures under the scene are still the page's, with their descriptions, for screen readers.
    for (const alt of await card.locator('.wc__stage img').evaluateAll((is) => is.map((i) => i.getAttribute('alt'))))
      expect(alt).toBeTruthy();
    await page.waitForTimeout(1200);
    const box = (await card.locator('.wc__stage').boundingBox())!;
    const cx = box.x + box.width / 2;
    const cy = box.y + box.height / 2;
    await page.mouse.move(cx, cy);
    await page.mouse.down();
    await page.mouse.move(cx + 180, cy, { steps: 8 });
    await page.mouse.up();
    await page.waitForTimeout(1500);
    expect(new URL(page.url()).pathname).toBe('/');
    await page.mouse.click(cx, cy);
    await expect(page).toHaveURL(new RegExp(`${href}$`), { timeout: 5000 });
    // Back on Home, each project still has one scene (none frozen mid-flight or drawn twice).
    await page.goBack();
    await expect(page).toHaveURL(/\/$/);
    await page.mouse.move(600, 400);
    await expect.poll(() => booted(page), { timeout: 8000 }).toBe('full');
    await page.locator('.wc').nth(1).scrollIntoViewIfNeeded();
    const slots = page.locator('.wc__depth');
    await expect(page.locator('.wc__depth[data-depth-on]')).toHaveCount(await slots.count(), { timeout: 10000 });
    for (const n of await slots.evaluateAll((ss) => ss.map((s) => s.querySelectorAll('canvas').length))) expect(n).toBe(1);
  });

  test('the project’s name, from the keyboard, still opens its case study', async ({ page }) => {
    await page.setViewportSize({ width: 1440, height: 900 });
    await page.goto('/');
    await toWork(page);
    const link = page.locator('.wc').first().locator('.wc__link');
    const href = await link.evaluate((a) => (a as HTMLAnchorElement).pathname);
    await link.focus();
    await page.keyboard.press('Enter');
    await expect(page).toHaveURL(new RegExp(`${href}$`), { timeout: 5000 });
  });
});

test.describe('round 20 "Depth": the booking moment', () => {
  test('on a laptop, the request is confirmed as it comes into view, and the prices count up to their own text', async ({ page }) => {
    await page.setViewportSize({ width: 1440, height: 900 });
    await page.goto('/');
    const prices = await page.locator('#what [data-price]').allTextContents();
    await page.mouse.move(700, 400);
    await expect.poll(() => booted(page), { timeout: 8000 }).toBe('full');
    const card = page.locator('.bk');
    await expect(card).toHaveAttribute('role', 'img');
    await expect(card).toHaveAttribute('aria-label', /booking request/i);
    // Scroll down to it the way a visitor does: it waits as a new request, then is confirmed.
    let sawNew = false;
    for (let i = 0; i < 120; i++) {
      const top = await card.evaluate((e) => e.getBoundingClientRect().top / innerHeight);
      if ((await page.locator('.bk__state').textContent()) === 'New') sawNew = true;
      if (top < 0.6) break;
      await page.mouse.wheel(0, 120);
      await page.waitForTimeout(50);
    }
    expect(sawNew).toBe(true);
    await expect(page.locator('.bk__state')).toHaveText('Confirmed', { timeout: 5000 });
    await expect(page.locator('[data-time]')).toHaveText('Sat · 10:30 am');
    await expect(page.locator('.count-ghost')).toHaveCount(0, { timeout: 5000 });
    expect(await page.locator('#what [data-price]').allTextContents()).toEqual(prices);
  });

  test('with reduced motion it is the finished moment from the start', async ({ browser }) => {
    const ctx = await browser.newContext({ viewport: { width: 1440, height: 900 }, reducedMotion: 'reduce' });
    const page = await ctx.newPage();
    await page.goto('/');
    await page.locator('.bk').scrollIntoViewIfNeeded();
    await page.waitForTimeout(500);
    await expect(page.locator('.bk__state')).toHaveText('Confirmed');
    await expect(page.locator('[data-time]')).toHaveText('Sat · 10:30 am');
    await expect(page.locator('.bk__label')).toBeHidden();
    await ctx.close();
  });
});
