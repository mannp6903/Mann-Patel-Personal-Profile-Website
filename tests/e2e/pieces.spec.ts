import { readdirSync, readFileSync } from 'node:fs';
import sharp from 'sharp';
import { fileName } from '../../src/pieces/scenes';
import { test as base, expect, openFolds, type Page } from './open';

// "Pieces" (22 Dec 2026, docs/46-pieces.md; it replaced "The street", whose tests these were): every page is a film of
// small 3D bricks behind ordinary sections, and the long answers are folded. These check what must hold whatever the
// device can draw: the words, the links, the folds and the form work as plain HTML over still pictures; live 3D is an
// upgrade that has to load, draw, pause and get out of the way; and nothing typed is sent.

/** Software WebGL, so the live film can be drawn where there is no graphics card. The page still judges it too slow
 *  to use on its own, so every test that wants the live film asks for it with ?pieces=live. */
const test = base.extend<object, object>({
  launchOptions: [
    async ({ launchOptions }, use) => use({ ...launchOptions, args: [...(launchOptions.args ?? []), '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] }),
    { scope: 'worker' },
  ],
});

const SERVICES = ['Website Design & Redesign', 'Websites That Book Appointments', 'AEO, GEO & SEO', 'ChatGPT & Google Business Profiles', 'AI Receptionist'];
const SCENES = ['hero', 'designed', 'phones', 'booked', 'work', 'nest', 'samp', 'what', 'me', 'yours', 'talk'];

test.use({ folds: 'shut' });

/** Every word a visitor can see, as the brief counts them: visible text nodes, plus the wordmark (an SVG, two words). */
async function visibleWords(page: Page): Promise<string[]> {
  const words = await page.evaluate(() => {
    const out: string[] = [];
    const walker = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
    const hidden = (el: Element | null): boolean => {
      for (let e = el; e; e = e.parentElement) {
        if (['SCRIPT', 'STYLE', 'TEMPLATE', 'NOSCRIPT'].includes(e.tagName)) return true;
        const cs = getComputedStyle(e);
        if (cs.display === 'none' || cs.visibility === 'hidden') return true;
        const r = e.getBoundingClientRect();
        if (cs.position === 'absolute' && r.width <= 1 && r.height <= 1) return true;
        if (cs.clipPath === 'inset(50%)' || cs.clip === 'rect(0px, 0px, 0px, 0px)') return true;
      }
      return !(el as Element).checkVisibility({ checkOpacity: true, checkVisibilityCSS: true });
    };
    let n: Node | null;
    while ((n = walker.nextNode())) {
      if (!n.textContent?.trim() || hidden(n.parentElement)) continue;
      out.push(...n.textContent.split(/\s+/).filter((t) => /[\p{L}\p{N}]/u.test(t)));
    }
    return out;
  });
  // The skip link is visible only on focus; the wordmark is drawn, not typed.
  const skip = words.findIndex((w, i) => w === 'Skip' && words[i + 1] === 'to' && words[i + 2] === 'content');
  if (skip >= 0) words.splice(skip, 3);
  return [...words, 'Mann', 'Patel'];
}

/** Puts a scene's pinned part exactly on the screen. */
const goTo = (page: Page, id: string) =>
  page.evaluate((i) => {
    const e = document.getElementById(i)!;
    scrollTo({ top: e.offsetTop + (e.offsetHeight - innerHeight) / 2, behavior: 'instant' });
  }, id);
async function live(page: Page, path = '/') {
  await page.goto(`${path}?pieces=live`);
  await page.waitForFunction(() => document.documentElement.classList.contains('pieces-live'), null, { timeout: 30_000 });
}
/** How varied a canvas's pixels are: 0 is one flat colour (nothing drawn). */
/** How many different colours the picture on screen holds (4 bits a channel, at 48 × 48). Read from a screenshot, because a
 *  WebGL canvas that has stopped drawing reads back empty. A blank or single-colour canvas gives 1. */
const variety = async (page: Page) => {
  const { data } = await sharp(await page.locator('.film__canvas').screenshot()).resize(48, 48, { fit: 'fill' }).removeAlpha().raw().toBuffer({ resolveWithObject: true });
  const seen = new Set<number>();
  for (let i = 0; i < data.length; i += 3) seen.add(((data[i] >> 4) << 8) | ((data[i + 1] >> 4) << 4) | (data[i + 2] >> 4));
  return seen.size;
};

test.describe('Pieces: Home’s words', () => {
  test('one H1; the opening says who, what and where; every scene has its own heading', async ({ page }) => {
    await page.goto('/');
    await expect(page.locator('h1')).toHaveCount(1);
    await expect(page.locator('h1')).toHaveText('I build websites.');
    await expect(page.locator('#hero')).toContainText('Web designer in Scarborough, Toronto.');
    // His name is the picture here (the bricks spell it) and the wordmark above it, which screen readers get as words.
    await expect(page.locator('header').getByRole('link', { name: /Mann Patel/ })).toBeVisible();
    expect(await page.locator('.scene').evaluateAll((els) => els.map((e) => e.id))).toEqual(SCENES);
    for (const id of SCENES.slice(1)) await expect(page.locator(`#${id} h2`), id).toHaveCount(1);
  });

  for (const [w, h] of [
    [390, 844],
    [1440, 900],
  ] as const)
    // Mann, 22 Dec 2026: "too much of text". The brief's limit for a Home was 95 words; this one is eleven scenes, so the
    // whole page may hold 160 and no scene more than 25.
    test(`few words: at most 160 on Home and 25 in any scene, at ${w} × ${h}`, async ({ page }) => {
      await page.setViewportSize({ width: w, height: h });
      await page.goto('/?pieces=still');
      const words = await visibleWords(page);
      expect(words.length, words.join(' ')).toBeLessThanOrEqual(160);
      for (const id of SCENES) {
        const n = (await page.locator(`#${id} .scene__copy`).innerText()).split(/\s+/).filter((t) => /[\p{L}\p{N}]/u.test(t)).length;
        expect(n, id).toBeLessThanOrEqual(25);
      }
      for (const text of ['Web designer', 'Easy to book', 'You own the site', 'Krish Consultancy', 'Get a free website check']) await expect(page.locator('main')).toContainText(text);
    });

  // Forms are counted apart (their labels are what a visitor came for), and so are the pages that are meant to be read.
  test('few words: every other page shows at most 175 before anything is opened, and an opening at most 40', async ({ page }) => {
    test.setTimeout(120_000);
    for (const path of ['/services/', '/services/web-design/', '/services/website-redesign/', '/services/enquiry-follow-up/', '/services/local-visibility/', '/services/ai-search-optimization/', '/services/website-care/', '/pricing/', '/work/', '/work/krish-consultancy/', '/work/nest-and-rest-cleaning/', '/work/samp-hair-spa/', '/about/', '/vision/', '/guides/', '/websites-for-cleaning-companies/', '/websites-for-salons-and-spas/', '/web-design-scarborough/']) {
      await page.goto(path);
      const count = (t: string) => t.split(/\s+/).filter((x) => /[\p{L}\p{N}]/u.test(x)).length;
      expect(count(await page.locator('main').innerText()), path).toBeLessThanOrEqual(175);
      expect(count(await page.locator('.scene').first().innerText()), `${path} opening`).toBeLessThanOrEqual(40);
    }
  });

  test('the work is told as it is: a client, Mann’s own business, and a design preview', async ({ page }) => {
    await page.goto('/');
    await expect(page.locator('#work')).toContainText('My client');
    await expect(page.locator('#nest')).toContainText('My own business. Opens summer 2027.');
    await expect(page.locator('#samp')).toContainText('A design preview');
    for (const [id, href] of [['work', '/work/krish-consultancy/'], ['nest', '/work/nest-and-rest-cleaning/'], ['samp', '/work/samp-hair-spa/']])
      await expect(page.locator(`#${id} a`)).toHaveAttribute('href', href);
  });

  test('the five services, in one order, each with one destination', async ({ page }) => {
    await page.goto('/');
    expect(await page.locator('#what .things__a').evaluateAll((els) => els.map((e) => e.firstChild!.textContent!.trim()))).toEqual(SERVICES);
    await expect(page.locator('#what .things__a[data-service="ai-receptionist"]')).toContainText('Pilot');
    for (const a of await page.locator('#what .things__a').all()) expect(await a.getAttribute('href')).toMatch(/^\/(services|contact)\//);
  });

  for (const [w, h] of [
    [320, 568],
    [390, 844],
    [1440, 900],
  ] as const)
    test(`the headline and the free check are on the first screen at ${w} × ${h}`, async ({ page }) => {
      await page.setViewportSize({ width: w, height: h });
      await page.goto('/');
      for (const sel of ['h1', '[data-hero-cta]']) {
        const box = (await page.locator(sel).boundingBox())!;
        expect(box.y, sel).toBeGreaterThanOrEqual(0);
        expect(box.y + box.height, sel).toBeLessThanOrEqual(h);
      }
    });
});

test.describe('Pieces: with still pictures', () => {
  test('a device without a graphics card gets the pictures, and never downloads the 3D engine', async ({ page }) => {
    const got: string[] = [];
    page.on('request', (r) => got.push(new URL(r.url()).pathname));
    await page.goto('/');
    await page.waitForLoadState('networkidle');
    await page.waitForTimeout(1200);
    expect(got.filter((u) => /\/_astro\/world\.|\.bin$|\/(krish|nest|samp|face)-?(wide|tall)?\.[\w-]+\.webp$/.test(u))).toEqual([]);
    await expect(page.locator('html')).not.toHaveClass(/pieces-live/);
    await expect(page.locator('#hero .scene__still img')).toBeVisible();
    await expect(page.locator('[data-film-button]')).toBeHidden();
  });

  // GitHub's Lighthouse run on 22 Dec 2026 put the main content at 1.8 to 2.2 s on a slow phone, over the 1.8 s budget:
  // later pictures were fetched alongside the opening.
  test('a phone fetches the opening alone; the rest of the film follows once the page has loaded, or at the first scroll', async ({ browser }) => {
    const context = await browser.newContext({ viewport: { width: 412, height: 823 }, deviceScaleFactor: 1.75, isMobile: true, hasTouch: true });
    const page = await context.newPage();
    const seen: string[] = [];
    page.on('request', (r) => seen.push(new URL(r.url()).pathname));
    const opening = () => page.evaluate(() => {
      const done = performance.getEntriesByType('navigation')[0] as PerformanceNavigationTiming;
      return (performance.getEntriesByType('resource') as PerformanceResourceTiming[]).filter((e) => e.startTime < done.loadEventStart).map((e) => ({ url: new URL(e.name).pathname, bytes: e.encodedBodySize }));
    });
    await page.goto('/');
    const first = await opening(), pictures = first.filter((e) => /\.(avif|webp|png|jpe?g)$/.test(e.url));
    expect(pictures.map((e) => e.url.replace(/^.*\/|\.[\w-]+\.avif$/g, ''))).toEqual(['logo-tall-736']);
    expect(pictures[0].bytes).toBeLessThan(30_000);
    await expect.poll(() => seen.filter((u) => /\/site-tall/.test(u)).length).toBeGreaterThan(0);
    // An inner page's opening is the same: its picture and words first, what moves it afterwards.
    await page.goto('/contact/');
    const inner = (await opening()).map((e) => e.url);
    expect(inner.filter((u) => /-tall-/.test(u))).toHaveLength(1);
    expect(inner.filter((u) => /\/(film|world|stage)\./.test(u))).toEqual([]);
    await context.close();
  });

  test('landing part-way down Home shows that scene’s picture', async ({ page }) => {
    await page.goto('/#nest');
    const still = page.locator('#nest .scene__still img');
    await expect(still).toBeVisible();
    await expect.poll(() => still.evaluate((i: HTMLImageElement) => i.naturalWidth)).toBeGreaterThan(400);
  });

  test('without JavaScript: eleven pictures, all the words and links, and no form that does nothing', async ({ browser }) => {
    const context = await browser.newContext({ javaScriptEnabled: false, viewport: { width: 1440, height: 900 } });
    const page = await context.newPage();
    await page.goto('/');
    await expect(page.locator('.scene .scene__still img')).toHaveCount(SCENES.length);
    for (const id of SCENES) await expect(page.locator(`#${id} :is(h1, h2)`), id).toHaveCount(1);
    await expect(page.locator('[data-shape]').first()).toBeVisible();
    // A fold is plain HTML: it opens without a script too.
    await page.goto('/services/web-design/');
    await page.locator('details[data-fold] > summary').first().click();
    await expect(page.locator('details[data-fold]').first()).toHaveAttribute('open', '');
    await page.goto('/');
    await expect(page.locator('[data-yours]')).toBeHidden();
    await expect(page.locator('[data-hud]')).toBeHidden();
    await context.close();
  });

  test('reduced motion: pictures only, nothing pinned or moving, and the name sign still works', async ({ browser }) => {
    const context = await browser.newContext({ reducedMotion: 'reduce', viewport: { width: 1440, height: 900 } });
    const page = await context.newPage();
    await page.goto('/');
    await page.waitForTimeout(1500);
    await expect(page.locator('html')).not.toHaveClass(/pieces-live|js-motion/);
    await page.locator('#y-name').fill('Rosa’s Bakery');
    await expect(page.locator('[data-yours-sign]')).toHaveText('Rosa’s Bakery');
    await expect(page.locator('[data-yours-sign]')).toBeVisible();
    await context.close();
  });

  test('one more brick is laid at each scene, and each is a link to it', async ({ page }) => {
    await page.setViewportSize({ width: 1440, height: 900 });
    await page.goto('/?pieces=still');
    for (const [i, id] of SCENES.entries()) {
      await goTo(page, id);
      await expect(page.locator('.hud__b.is-laid'), id).toHaveCount(i + 1);
      await expect(page.locator('[data-brick][aria-current="step"]')).toHaveAttribute('href', `#${id}`);
    }
    await expect(page.getByRole('navigation', { name: 'On this page' }).getByRole('link', { name: 'Your name' })).toHaveAttribute('href', '#yours');
  });

  test('the header and the browser’s own bar take the colour of the scene behind them', async ({ page }) => {
    await page.setViewportSize({ width: 1440, height: 900 });
    await page.goto('/?pieces=still');
    for (const [id, room, bar] of [['hero', 'ink', '#0b0b0a'], ['designed', 'lime', '#d4f84a'], ['phones', 'paper', '#f2f1ec']] as const) {
      await goTo(page, id);
      await expect(page.locator('[data-header]'), id).toHaveClass(new RegExp(`\\b${room}\\b`));
      await expect(page.locator('meta[name="theme-color"]')).toHaveAttribute('content', bar);
    }
  });

  test('on a touch screen the bricks are one control: tap or drag along them, and it settles on a scene', async ({ browser }) => {
    const ctx = await browser.newContext({ viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true });
    const page = await ctx.newPage();
    await page.goto('/?pieces=still');
    const slider = page.getByRole('slider', { name: 'Move through the page' });
    await expect(slider).toBeVisible();
    await expect(page.locator('[data-brick][aria-current="step"]')).toHaveCount(1); // the film's script has started
    await expect(page.locator('[data-brick]').first()).toBeHidden();
    const row = (await page.locator('[data-bricks]').boundingBox())!;
    expect(row.height).toBeGreaterThanOrEqual(44);
    const x = (i: number) => row.x + (row.width / SCENES.length) * (i + 0.5);
    const y = row.y + row.height / 2;
    const at = (id: string) => expect.poll(() => page.evaluate((i) => Math.round(Math.abs(scrollY - (document.getElementById(i)!.getBoundingClientRect().top + scrollY))), id), { message: id }).toBeLessThanOrEqual(1);
    await page.touchscreen.tap(x(3), y);
    await at(SCENES[3]);
    await expect(slider).toHaveAttribute('aria-valuetext', 'Easy to book');
    const cdp = await ctx.newCDPSession(page);
    const touch = (type: 'touchStart' | 'touchMove' | 'touchEnd', px?: number) => cdp.send('Input.dispatchTouchEvent', { type, touchPoints: px === undefined ? [] : [{ x: px, y }] });
    await touch('touchStart', x(3));
    for (let k = 1; k <= 8; k++) await touch('touchMove', x(3) + ((x(7) - x(3)) * k) / 8 + 4);
    await touch('touchEnd');
    await at(SCENES[7]);
    await slider.focus();
    await page.keyboard.press('ArrowRight');
    await at(SCENES[8]);
    await expect(page.locator('.hud__b.is-laid')).toHaveCount(9);
    await ctx.close();
  });
});

test.describe('Pieces: the visitor’s own name', () => {
  test('a typed name goes on the sign and into the last scene, and is waiting in the free-check form; nothing is sent', async ({ page }) => {
    const sent: string[] = [];
    page.on('request', (r) => r.method() !== 'GET' && sent.push(r.url()));
    await page.goto('/?pieces=still');
    await page.getByLabel('Your business name').fill('  Rosa’s   Bakery ');
    await expect(page.locator('[data-yours-sign]')).toHaveText('Rosa’s Bakery');
    await expect(page.locator('#talk h2')).toHaveText('One message builds Rosa’s Bakery.');
    await page.getByRole('button', { name: 'Build it' }).click();
    await page.waitForURL(/\/contact\/\?package=check-up#check$/);
    // The name travels in this browser tab only, never in the address (which analytics and other sites can see).
    expect(page.url()).not.toMatch(/rosa/i);
    await expect(page.locator('#check input[name="business"], #check input[name="company"]').first()).toHaveValue('Rosa’s Bakery');
    expect(sent).toEqual([]);
  });

  test('a name typed before the film’s script arrives still goes on the sign', async ({ page }) => {
    let release = () => {};
    const held = new Promise<void>((r) => (release = r));
    await page.route(/\/_astro\/film\./, async (route) => {
      await held;
      await route.continue();
    });
    await page.goto('/?pieces=still');
    await page.getByLabel('Your business name').fill('Rosa’s Bakery');
    await expect(page.locator('[data-yours-sign]')).toHaveText('');
    release();
    await expect(page.locator('[data-yours-sign]')).toHaveText('Rosa’s Bakery');
  });

  test('an empty name asks for one instead of leaving the page; the colours work from the keyboard', async ({ page }) => {
    await page.goto('/?pieces=still');
    await expect(page.locator('[data-brick][aria-current="step"]')).toHaveCount(1); // the film's script has started
    await page.getByRole('button', { name: 'Build it' }).click();
    await expect(page.locator('#y-name')).toBeFocused();
    expect(new URL(page.url()).pathname).toBe('/');
    const first = page.locator('.pick input').first();
    await first.focus();
    await page.keyboard.press('ArrowRight');
    await expect(page.locator('.pick input').nth(1)).toBeChecked();
    for (const box of await page.locator('.pick').all()) expect((await box.boundingBox())!.height).toBeGreaterThanOrEqual(44);
  });
});

test.describe('Pieces: live', () => {
  test('it loads, draws, follows the scroll, and leaves every word in the page', async ({ page }) => {
    const errors: string[] = [];
    page.on('pageerror', (e) => errors.push(e.message));
    await page.setViewportSize({ width: 900, height: 600 });
    await live(page);
    await expect.poll(() => variety(page), { timeout: 15_000 }).toBeGreaterThan(40);
    await expect(page.locator('#hero .scene__still')).toBeHidden();
    await expect(page.locator('.film__canvas')).toHaveAttribute('aria-hidden', 'true');
    await goTo(page, 'talk');
    await page.waitForTimeout(2500);
    expect(await variety(page)).toBeGreaterThan(20);
    await expect(page.locator('#talk h2')).toBeInViewport();
    expect(errors).toEqual([]);
  });

  test('it keeps moving by itself from the first moment, before anyone scrolls', async ({ page }) => {
    // The browser's own first "it is on screen" can come too early to start the loop: here it never comes at all.
    await page.addInitScript(() => {
      window.IntersectionObserver = class { observe() {} unobserve() {} disconnect() {} takeRecords() { return []; } } as unknown as typeof IntersectionObserver;
      const w = window as unknown as { drawn: number }, draw = WebGL2RenderingContext.prototype.drawArraysInstanced, draw2 = WebGL2RenderingContext.prototype.drawElementsInstanced;
      w.drawn = 0;
      WebGL2RenderingContext.prototype.drawArraysInstanced = function (...a) { w.drawn++; return draw.apply(this, a); };
      WebGL2RenderingContext.prototype.drawElementsInstanced = function (...a) { w.drawn++; return draw2.apply(this, a); };
    });
    await page.setViewportSize({ width: 500, height: 400 });
    await live(page);
    const drawn = () => page.evaluate(() => (window as unknown as { drawn: number }).drawn);
    await page.waitForTimeout(1500);
    const first = await drawn();
    await expect.poll(drawn, { timeout: 15_000 }).toBeGreaterThan(first + 12);
  });

  test('the pieces fly from one scene to the next as the page scrolls, and stand still again when it stops', async ({ page }) => {
    await page.setViewportSize({ width: 900, height: 600 });
    await live(page);
    const shot = () => page.locator('.film__canvas').screenshot();
    await goTo(page, 'designed');
    await page.waitForTimeout(2500);
    await expect(page.locator('#designed h2')).toBeInViewport();
    const built = await variety(page);
    await page.evaluate(() => scrollBy({ top: innerHeight * 0.55, behavior: 'instant' }));
    await page.waitForTimeout(1500);
    const between = await shot();
    expect(built).toBeGreaterThan(20);
    // The words are out of the way while the pieces cross them.
    expect(await page.locator('#designed .scene__copy').evaluate((e) => Number(getComputedStyle(e).opacity))).toBeLessThan(0.05);
    await goTo(page, 'phones');
    await page.waitForTimeout(2500);
    expect((await shot()).equals(between)).toBe(false);
    expect(await page.locator('#phones .scene__copy').evaluate((e) => Number(getComputedStyle(e).opacity))).toBeGreaterThan(0.95);
  });

  test('the pause button stops the drawing and starts it again (WCAG 2.2.2)', async ({ page }) => {
    await page.setViewportSize({ width: 900, height: 700 });
    await live(page);
    // One button that says what it does next: its name changes, so there is no pressed state to contradict it.
    const pause = page.getByRole('button', { name: 'Pause the animation' });
    const play = page.getByRole('button', { name: 'Play the animation' });
    await expect(pause).toBeVisible();
    await pause.focus();
    await page.keyboard.press('Enter');
    await expect(play).toBeFocused();
    await page.waitForTimeout(400);
    const a = await page.locator('.film__canvas').screenshot();
    await page.waitForTimeout(500);
    expect((await page.locator('.film__canvas').screenshot()).equals(a)).toBe(true);
    await play.click();
    await expect(pause).toBeVisible();
  });

  test('an inner page opens live on its own scene, with its own pause button', async ({ page }) => {
    await page.setViewportSize({ width: 900, height: 700 });
    await live(page, '/services/web-design/');
    await expect(page.locator('.scene').first()).toHaveAttribute('data-scene', 'page');
    expect(await variety(page)).toBeGreaterThan(40);
    await expect(page.getByRole('button', { name: 'Pause the animation' })).toBeVisible();
  });
});

test.describe('Pieces: every page has a scene', () => {
  for (const [path, scene] of [
    ['/work/', 'work'], ['/work/krish-consultancy/', 'krish'], ['/work/nest-and-rest-cleaning/', 'nest'], ['/work/samp-hair-spa/', 'samp'],
    ['/services/', 'page'], ['/services/web-design/', 'page'], ['/services/local-visibility/', 'pin'], ['/pricing/', 'price'], ['/about/', 'face'], ['/contact/', 'chat'], ['/vision/', 'stairs'],
    ['/web-design-scarborough/', 'city'], ['/guides/', 'read'], ['/privacy/', 'lock'], ['/free-check/', 'search'], ['/start/', 'ask'], ['/no-such-page/', 'lost'],
  ])
    test(`${path} opens on “${scene}”, with its H1 readable over it`, async ({ page }) => {
      await page.goto(path);
      const first = page.locator('.scene').first();
      await expect(first).toHaveAttribute('data-scene', scene);
      const img = first.locator('.scene__still img');
      expect(await img.evaluate((i: HTMLImageElement) => i.decode().then(() => i.naturalWidth))).toBeGreaterThan(400);
      await expect(first.locator('h1')).toBeInViewport({ ratio: 1 });
    });

  test('the published prices are built in bricks, one scene each, and also said in words', async ({ page }) => {
    await page.goto('/pricing/');
    const scenes = page.locator('.scene[data-scene^="$"]');
    await expect(scenes).toHaveCount(5);
    for (const s of await scenes.all()) await expect(s).toContainText(/once|month|from|website|listing/i);
  });

  test('About describes Mann’s portrait in words; the other scenes are decoration', async ({ page }) => {
    await page.goto('/about/');
    await expect(page.locator('.scene').first().locator('img')).toHaveAttribute('alt', /Mann Patel/);
    await page.goto('/pricing/');
    await expect(page.locator('.scene').first().locator('.scene__still')).toHaveAttribute('aria-hidden', 'true');
  });
});

test.describe('Pieces: the folded answers', () => {
  test('every answer starts folded, opens from the keyboard, and its question is a full-size target', async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 844 });
    for (const path of ['/services/web-design/', '/pricing/', '/work/samp-hair-spa/', '/about/', '/web-design-scarborough/']) {
      await page.goto(path);
      const folds = page.locator('details[data-fold]');
      expect(await folds.count(), path).toBeGreaterThan(2);
      expect(await folds.evaluateAll((els) => els.filter((e) => (e as HTMLDetailsElement).open).length), path).toBe(0);
      for (const h of await folds.locator('summary').evaluateAll((els) => els.filter((e) => e.getClientRects().length).map((e) => e.getBoundingClientRect().height))) expect(h, path).toBeGreaterThanOrEqual(44);
      const q = folds.first().locator('summary').first();
      await q.focus();
      await page.keyboard.press('Enter');
      await expect(folds.first()).toHaveAttribute('open', '');
      await page.keyboard.press('Enter');
      await expect(folds.first()).not.toHaveAttribute('open', '');
    }
  });

  test('a link to something inside a fold opens it: from another page, and on the same one', async ({ page }) => {
    for (const [path, id] of [['/services/', 'faq'], ['/pricing/', 'all'], ['/work/', 'details'], ['/work/nest-and-rest-cleaning/', 'try'], ['/about/', 'process']] as const) {
      await page.goto(`${path}#${id}`);
      const el = page.locator(`#${id}`);
      expect(await el.evaluate((e) => (e.matches('details') ? (e as HTMLDetailsElement).open : !e.querySelector(':scope > details[data-fold]') || e.querySelector<HTMLDetailsElement>(':scope > details[data-fold]')!.open)), `${path}#${id}`).toBe(true);
      await expect.poll(() => el.evaluate((e) => Math.round(e.getBoundingClientRect().top)), { message: `${path}#${id}` }).toBeLessThan(200);
    }
    // On the same page: "How that works", under "You own everything."
    await page.goto('/about/');
    const target = page.locator('#handover .ix__a');
    await expect(target).toBeHidden();
    await page.locator('#yours a[href="#handover"]').click();
    await expect(target).toBeVisible();
  });

  test('nothing was thrown away: the answers are in the page for search engines, printers and Find in page', async ({ page }) => {
    await page.goto('/pricing/');
    const html = readFileSync('dist/client/pricing/index.html', 'utf8');
    for (const text of ['$975 at the start', 'Website care', 'in your name', 'What changes the price?']) expect(html.toLowerCase(), text).toContain(text.toLowerCase());
    await openFolds(page);
    expect(await page.locator('main').innerText().then((t) => t.split(/\s+/).length)).toBeGreaterThan(700);
  });
});

test('every scene a page asks for has its pictures', () => {
  const have = new Set(readdirSync('src/assets/pieces/stills').map((f) => f.replace(/(-(wide|tall)-\d+)?\.(avif|webp)$/, '')));
  const walk = (dir: string): string[] => readdirSync(dir, { withFileTypes: true }).flatMap((e) => (e.isDirectory() ? walk(`${dir}/${e.name}`) : e.name.endsWith('.html') ? [`${dir}/${e.name}`] : []));
  const asked = new Set(walk('dist/client').flatMap((f) => [...readFileSync(f, 'utf8').matchAll(/data-scene="([^"]+)"/g)].flatMap((m) => m[1].split(' '))));
  expect(asked.size).toBeGreaterThan(20);
  expect([...asked].filter((n) => !have.has(fileName(n)))).toEqual([]);
});
