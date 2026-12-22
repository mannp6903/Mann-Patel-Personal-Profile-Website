import { test as base, expect, type Page } from '@playwright/test';

// "The street" (22 Dec 2026, docs/45-the-street.md): Home is one night on a street, told in ordinary sections. These
// check what must hold whatever the device can draw: the words, the links and the form work as plain HTML over still
// pictures; live 3D is an upgrade that has to load, draw, pause and get out of the way; and nothing typed is sent.

/** Software WebGL, so the live street can be drawn where there is no graphics card. The page still judges it too slow
 *  to use on its own, so every test that wants the live street asks for it with ?street=live. */
const test = base.extend<object, object>({
  launchOptions: [
    async ({ launchOptions }, use) => use({ ...launchOptions, args: [...(launchOptions.args ?? []), '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] }),
    { scope: 'worker' },
  ],
});

const SERVICES = ['Website Design & Redesign', 'Websites That Book Appointments', 'AEO, GEO & SEO', 'ChatGPT & Google Business Profiles', 'AI Receptionist'];
const STOPS = ['hero', 'work', 'shop-krish', 'shop-nest', 'shop-samp', 'what', 'me', 'yours', 'morning'];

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

/** Puts a stop's pinned part exactly on the screen. */
const goTo = (page: Page, id: string) =>
  page.evaluate((i) => {
    const e = document.getElementById(i)!;
    scrollTo({ top: e.offsetTop + (e.offsetHeight - innerHeight) / 2, behavior: 'instant' });
  }, id);
async function live(page: Page, path = '/') {
  await page.goto(`${path}?street=live`);
  await page.waitForFunction(() => document.documentElement.classList.contains('street-live'), null, { timeout: 30_000 });
}
/** How varied a canvas's pixels are: 0 is one flat colour (nothing drawn). */
const variety = (page: Page) =>
  page.locator('.street__canvas').evaluate((c) => {
    const s = document.createElement('canvas');
    s.width = s.height = 48;
    const x = s.getContext('2d')!;
    return new Promise<number>((done) =>
      requestAnimationFrame(() => {
        x.drawImage(c as HTMLCanvasElement, 0, 0, 48, 48);
        const d = x.getImageData(0, 0, 48, 48).data, seen = new Set<number>();
        for (let i = 0; i < d.length; i += 4) seen.add(((d[i] >> 4) << 8) | ((d[i + 1] >> 4) << 4) | (d[i + 2] >> 4));
        done(seen.size);
      }),
    );
  });

test.describe('The street: Home’s words', () => {
  test('one H1; the opening says who, what and where; every stop has its own heading', async ({ page }) => {
    await page.goto('/');
    await expect(page.locator('h1')).toHaveCount(1);
    await expect(page.locator('h1')).toHaveText('Your shop closes. Your website doesn’t.');
    await expect(page.locator('#hero')).toContainText('I’m Mann Patel, a web designer in Scarborough, Toronto. I build websites that make booking easy');
    await expect(page.locator('[data-home-name]')).toHaveCount(1);
    expect(await page.locator('[data-stop]').evaluateAll((els) => els.map((e) => e.id))).toEqual(STOPS);
    for (const id of STOPS.slice(1)) await expect(page.locator(`#${id} h2`), id).toHaveCount(1);
  });

  for (const [w, h] of [
    [390, 844],
    [1440, 900],
  ] as const)
    // The brief's limit was 95 for the last Home, whose projects were pictures with one line. This one walks past nine
    // stops with a sentence for each shop, so the whole page may hold 200; no single stop holds more than 40.
    test(`few words: at most 200 on the page and 40 at any stop, at ${w} × ${h}`, async ({ page }) => {
      await page.setViewportSize({ width: w, height: h });
      await page.goto('/?street=still');
      const words = await visibleWords(page);
      expect(words.length, words.join(' ')).toBeLessThanOrEqual(200);
      for (const id of STOPS) {
        const n = (await page.locator(`#${id} .shop__copy`).innerText()).split(/\s+/).filter((t) => /[\p{L}\p{N}]/u.test(t)).length;
        expect(n, id).toBeLessThanOrEqual(40);
      }
      for (const text of ['web designer', 'make booking easy', 'You own the site', 'Krish Consultancy', 'free website check'])
        await expect(page.locator('main')).toContainText(text);
    });

  test('the work is told as it is: a client, his own business, and a design preview', async ({ page }) => {
    await page.goto('/');
    await expect(page.locator('#shop-krish')).toContainText('My client');
    await expect(page.locator('#shop-nest')).toContainText('My own cleaning business, opening summer 2027');
    await expect(page.locator('#shop-samp')).toContainText('A design preview');
    for (const [id, href] of [['shop-krish', '/work/krish-consultancy/'], ['shop-nest', '/work/nest-and-rest-cleaning/'], ['shop-samp', '/work/samp-hair-spa/']])
      await expect(page.locator(`#${id} a`)).toHaveAttribute('href', href);
  });

  test('the five services, in one order, each with one destination', async ({ page }) => {
    await page.goto('/');
    await expect(page.locator('#what .things__name')).toHaveText(SERVICES);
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

test.describe('The street: with still pictures', () => {
  test('a device without a graphics card gets the pictures, and never downloads the 3D street', async ({ page }) => {
    const got: string[] = [];
    page.on('request', (r) => got.push(new URL(r.url()).pathname));
    await page.goto('/');
    await page.waitForLoadState('networkidle');
    await page.waitForTimeout(1200);
    expect(got.filter((u) => /street\.\w*\.?(bin|json)$|\.bin$/.test(u))).toEqual([]);
    await expect(page.locator('html')).not.toHaveClass(/street-live/);
    await expect(page.locator('#hero .shop__still img')).toBeVisible();
    await expect(page.locator('[data-street-pause]')).toBeHidden();
  });

  // GitHub's Lighthouse run on the launch (22 Dec 2026) put the main content at 1.8 to 2.2 s on a slow phone, over the 1.8 s
  // budget: three of Home's later pictures and the neon lettering were fetched alongside the opening.
  test('a phone fetches the opening alone; the rest of the walk follows once the page has loaded, or at the first scroll', async ({ browser }) => {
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
    expect(pictures.map((e) => e.url.replace(/^.*\/|\.[\w-]+\.avif$/g, ''))).toEqual(['hero-tall-736']);
    expect(pictures[0].bytes).toBeLessThan(30_000);
    expect(first.filter((e) => /tilt-neon/.test(e.url))).toEqual([]);
    await expect.poll(() => seen.filter((u) => /tilt-neon|\/down-tall/.test(u)).length).toBe(2);
    // An inner page's opening is the same: its picture and words first, what moves it afterwards.
    await page.goto('/contact/');
    const inner = (await opening()).map((e) => e.url);
    expect(inner.filter((u) => /-tall-/.test(u))).toHaveLength(1);
    expect(inner.filter((u) => /\/(head|shots|world)\./.test(u))).toEqual([]);
    await context.close();
  });

  test('landing part-way down Home shows that stop’s picture', async ({ page }) => {
    await page.goto('/#shop-nest');
    const still = page.locator('#shop-nest .shop__still img');
    await expect(still).toBeVisible();
    await expect.poll(() => still.evaluate((i: HTMLImageElement) => i.naturalWidth)).toBeGreaterThan(400);
  });

  test('without JavaScript: nine pictures, all the words and links, and no form that does nothing', async ({ browser }) => {
    const context = await browser.newContext({ javaScriptEnabled: false, viewport: { width: 1440, height: 900 } });
    const page = await context.newPage();
    await page.goto('/');
    await expect(page.locator('[data-stop] .shop__still img')).toHaveCount(9);
    for (const id of STOPS) await expect(page.locator(`#${id} .sign`).first(), id).toBeVisible();
    await expect(page.locator('[data-yours]')).toBeHidden();
    await expect(page.locator('[data-hud]')).toBeHidden();
    await context.close();
  });

  test('reduced motion: pictures only, nothing pinned or moving, and the name sign still works', async ({ browser }) => {
    const context = await browser.newContext({ reducedMotion: 'reduce', viewport: { width: 1440, height: 900 } });
    const page = await context.newPage();
    await page.goto('/');
    await page.waitForTimeout(1500);
    await expect(page.locator('html')).not.toHaveClass(/street-live|js-motion/);
    await page.locator('#y-name').fill('Rosa’s Bakery');
    await expect(page.locator('[data-yours-sign]')).toHaveText('Rosa’s Bakery');
    await expect(page.locator('[data-yours-sign]')).toBeVisible();
    await context.close();
  });

  test('the clock runs from 11:58 PM to 8:59 AM, one more window lit at each stop', async ({ page }) => {
    await page.setViewportSize({ width: 1440, height: 900 });
    await page.goto('/?street=still');
    const clock = page.locator('[data-night-clock]');
    await expect(clock).toHaveText('11:58 PM');
    for (const [i, id] of STOPS.entries()) {
      await goTo(page, id);
      await expect(page.locator('.hud__w.is-lit'), id).toHaveCount(i + 1);
      await expect(page.locator('[data-window][aria-current="step"]')).toHaveAttribute('href', `#${id}`);
    }
    await expect(clock).toHaveText('8:59 AM');
    // Each window is also a link to its stop, with a name for a screen reader.
    await expect(page.getByRole('navigation', { name: 'Along the street' }).getByRole('link', { name: 'The empty shop' })).toHaveAttribute('href', '#yours');
  });

  test('on a touch screen the windows are one control: tap or drag along them, and it settles on a stop', async ({ browser }) => {
    const ctx = await browser.newContext({ viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true });
    const page = await ctx.newPage();
    await page.goto('/?street=still');
    const slider = page.getByRole('slider', { name: 'Walk along the street' });
    await expect(slider).toBeVisible();
    await expect(page.locator('[data-window][aria-current="step"]')).toHaveCount(1); // the walk's script has started
    await expect(page.locator('[data-window]').first()).toBeHidden();
    const row = (await page.locator('[data-walk]').boundingBox())!;
    expect(row.height).toBeGreaterThanOrEqual(44);
    const x = (i: number) => row.x + (row.width / STOPS.length) * (i + 0.5);
    const y = row.y + row.height / 2;
    const at = (id: string) => expect.poll(() => page.evaluate((i) => Math.round(Math.abs(scrollY - document.getElementById(i)!.offsetTop)), id), { message: id }).toBeLessThanOrEqual(1);
    await page.touchscreen.tap(x(3), y);
    await at(STOPS[3]);
    await expect(slider).toHaveAttribute('aria-valuetext', 'Nest & Rest Cleaning');
    const cdp = await ctx.newCDPSession(page);
    const touch = (type: 'touchStart' | 'touchMove' | 'touchEnd', px?: number) => cdp.send('Input.dispatchTouchEvent', { type, touchPoints: px === undefined ? [] : [{ x: px, y }] });
    await touch('touchStart', x(3));
    for (let k = 1; k <= 8; k++) await touch('touchMove', x(3) + ((x(7) - x(3)) * k) / 8 + 4);
    await touch('touchEnd');
    await at(STOPS[7]);
    await slider.focus();
    await page.keyboard.press('ArrowRight');
    await at(STOPS[8]);
    await expect(page.locator('.hud__w.is-lit')).toHaveCount(STOPS.length);
    await ctx.close();
  });
});

test.describe('The street: the empty shop', () => {
  test('a typed name goes on the sign and into the morning, and is waiting in the free-check form; nothing is sent', async ({ page }) => {
    const sent: string[] = [];
    page.on('request', (r) => r.method() !== 'GET' && sent.push(r.url()));
    await page.goto('/?street=still');
    await page.getByLabel('Your business name').fill('  Rosa’s   Bakery ');
    await expect(page.locator('[data-yours-sign]')).toHaveText('Rosa’s Bakery');
    await expect(page.locator('#morning h2')).toContainText('Good morning, Rosa’s Bakery.');
    await page.getByRole('button', { name: 'Open it for real' }).click();
    await page.waitForURL(/\/contact\/\?package=check-up#check$/);
    // The name travels in this browser tab only, never in the address (which analytics and other sites can see).
    expect(page.url()).not.toMatch(/rosa/i);
    await expect(page.locator('#check input[name="business"], #check input[name="company"]').first()).toHaveValue('Rosa’s Bakery');
    expect(sent).toEqual([]);
  });

  test('a name typed before the walk’s script arrives still goes on the sign', async ({ page }) => {
    let release = () => {};
    const held = new Promise<void>((r) => (release = r));
    await page.route(/\/_astro\/home\./, async (route) => {
      await held;
      await route.continue();
    });
    await page.goto('/?street=still');
    await page.getByLabel('Your business name').fill('Rosa’s Bakery');
    await expect(page.locator('[data-yours-sign]')).toHaveText('Your name here');
    release();
    await expect(page.locator('[data-yours-sign]')).toHaveText('Rosa’s Bakery');
  });

  test('an empty name asks for one instead of leaving the page; the sign colours work from the keyboard', async ({ page }) => {
    await page.goto('/?street=still');
    await expect(page.locator('[data-window][aria-current="step"]')).toHaveCount(1); // the walk's script has started
    await page.getByRole('button', { name: 'Open it for real' }).click();
    await expect(page.locator('#y-name')).toBeFocused();
    expect(new URL(page.url()).pathname).toBe('/');
    const first = page.locator('.neon input').first();
    await first.focus();
    await page.keyboard.press('ArrowRight');
    await expect(page.locator('.neon input').nth(1)).toBeChecked();
    for (const box of await page.locator('.neon').all()) expect((await box.boundingBox())!.height).toBeGreaterThanOrEqual(44);
  });
});

test.describe('The street: live', () => {
  test('it loads, draws, follows the scroll, and leaves every word in the page', async ({ page }) => {
    const errors: string[] = [];
    page.on('pageerror', (e) => errors.push(e.message));
    await page.setViewportSize({ width: 900, height: 600 });
    await live(page);
    expect(await variety(page)).toBeGreaterThan(40);
    await expect(page.locator('#hero .shop__still')).toBeHidden();
    await expect(page.locator('.street__canvas')).toHaveAttribute('aria-hidden', 'true');
    await goTo(page, 'morning');
    await page.waitForTimeout(2500);
    expect(await variety(page)).toBeGreaterThan(20);
    await expect(page.locator('#morning h2')).toBeInViewport();
    expect(errors).toEqual([]);
  });

  test('the shade behind the words fades where it stands; none scrolls with them and drags a hard edge over the street', async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 844 });
    await live(page, '/');
    // Morning is the last stop, and its snow rises from the foot of the screen, so it has no edge to show.
    const own = await page.evaluate(() =>
      [...document.querySelectorAll('[data-stop]:not(#morning) .shop__pin')].map((e) => getComputedStyle(e, '::before').content).filter((c) => c !== 'none'),
    );
    expect(own).toEqual([]);
    for (const id of STOPS.filter((s) => s !== 'morning')) {
      await goTo(page, id);
      const shade = await page.evaluate(() =>
        [...document.querySelectorAll('[data-shade]')].map((e) => getComputedStyle(e)).filter((c) => Number(c.opacity) > 0.95 && c.position === 'fixed' && c.backgroundImage !== 'none').length,
      );
      expect(shade, id).toBe(1);
    }
  });

  test('the pause button stops the drawing and starts it again (WCAG 2.2.2)', async ({ page }) => {
    await page.setViewportSize({ width: 900, height: 700 });
    await live(page);
    const pause = page.getByRole('button', { name: 'Pause the animation' });
    await expect(pause).toBeVisible();
    await pause.focus();
    await page.keyboard.press('Enter');
    await expect(pause).toHaveAttribute('aria-pressed', 'true');
    await page.waitForTimeout(400);
    const a = await page.locator('.street__canvas').screenshot();
    await page.waitForTimeout(500);
    expect((await page.locator('.street__canvas').screenshot()).equals(a)).toBe(true);
    await pause.click();
    await expect(pause).toHaveAttribute('aria-pressed', 'false');
  });

  test('an inner page opens live on its own place, with its own pause button', async ({ page }) => {
    await page.setViewportSize({ width: 900, height: 700 });
    await live(page, '/services/web-design/');
    await expect(page.locator('[data-place]')).toHaveAttribute('data-place', 'thing0');
    expect(await variety(page)).toBeGreaterThan(40);
    await expect(page.getByRole('button', { name: 'Pause the animation' })).toBeVisible();
  });
});

test.describe('The street: every page has a place on it', () => {
  for (const [path, shot] of [
    ['/work/', 'work'], ['/work/krish-consultancy/', 'krish'], ['/work/nest-and-rest-cleaning/', 'nest'], ['/work/samp-hair-spa/', 'samp'],
    ['/services/', 'studio'], ['/services/web-design/', 'thing0'], ['/pricing/', 'prices'], ['/about/', 'who'], ['/contact/', 'phone'], ['/vision/', 'roof'], ['/web-design-scarborough/', 'street'],
  ])
    test(`${path} opens on “${shot}”, with its H1 readable over it`, async ({ page }) => {
      await page.goto(path);
      const place = page.locator('[data-place]');
      await expect(place).toHaveCount(1);
      await expect(place).toHaveAttribute('data-place', shot);
      const img = place.locator('img');
      expect(await img.evaluate((i: HTMLImageElement) => i.decode().then(() => i.naturalWidth))).toBeGreaterThan(400);
      await expect(page.locator('h1')).toBeInViewport();
    });

  test('About describes Mann’s portrait in words; the other scenes are decoration', async ({ page }) => {
    await page.goto('/about/');
    await expect(page.locator('[data-place] img')).toHaveAttribute('alt', /Mann Patel/);
    await page.goto('/pricing/');
    await expect(page.locator('[data-place]')).toHaveAttribute('aria-hidden', 'true');
  });
});
