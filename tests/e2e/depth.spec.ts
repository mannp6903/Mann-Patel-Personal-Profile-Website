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
