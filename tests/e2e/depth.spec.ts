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
