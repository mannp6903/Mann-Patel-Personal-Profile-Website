import { readdirSync, readFileSync } from 'node:fs';
import sharp from 'sharp';
import { fileName, isPicture } from '../../src/pieces/scenes';
import { test as base, expect, openFolds, type Page } from './open';

// The bricks ("Pieces", docs/46-pieces.md; "Sharp", docs/47-sharp.md). Every page is ordinary sections with a few boxes the
// bricks build something in: the name, a project, a price, Mann. These check what must hold whatever the device can draw:
// the words, the links, the folds and the forms work as plain HTML beside still pictures; live 3D is an upgrade that has to
// load, draw, pause and get out of the way; and nothing typed is sent.

/** Software WebGL, so the live bricks can be drawn where there is no graphics card. The page still judges it too slow
 *  to use on its own, so every test that wants the live bricks asks for them with ?pieces=live. */
const test = base.extend<object, object>({
  launchOptions: [
    async ({ launchOptions }, use) => use({ ...launchOptions, args: [...(launchOptions.args ?? []), '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] }),
    { scope: 'worker' },
  ],
});

const ROOMS = ['hero', 'work', 'prices', 'me'];
const SPOTS = ['name', 'krish', 'nest', 'samp', '$1,950', 'face'];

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
        if (cs.clipPath === 'inset(50%)') return true;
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

/** Puts something in the middle of the screen. */
const goTo = (page: Page, sel: string) => page.locator(sel).evaluate((e) => e.scrollIntoView({ block: 'center', behavior: 'instant' }));
async function live(page: Page, path = '/') {
  await page.goto(`${path}?pieces=live`);
  await page.waitForFunction(() => document.documentElement.classList.contains('pieces-live'), null, { timeout: 30_000 });
}
/** How many different colours a picture holds (4 bits a channel, at 48 × 48). Read from a screenshot, because a canvas that
 *  has stopped drawing reads back empty. A blank or single-colour one gives 1. */
const colours = async (png: Buffer) => {
  const { data } = await sharp(png).resize(48, 48, { fit: 'fill' }).removeAlpha().raw().toBuffer({ resolveWithObject: true });
  const seen = new Set<number>();
  for (let i = 0; i < data.length; i += 3) seen.add(((data[i] >> 4) << 8) | ((data[i + 1] >> 4) << 4) | (data[i + 2] >> 4));
  return seen.size;
};
const variety = async (page: Page, sel = '#hero .spot') => colours(await page.locator(sel).screenshot());
const still = (page: Page, sel: string) => page.locator(`${sel} .spot__p img`);

test.describe('Bricks: Home’s words', () => {
  test('one H1; the opening says who, what and where; every room has its own heading', async ({ page }) => {
    await page.goto('/');
    await expect(page.locator('h1')).toHaveCount(1);
    await expect(page.locator('h1')).toHaveText('I build websites.');
    await expect(page.locator('#hero')).toContainText('Web designer in Scarborough, Toronto.');
    // His name is the picture here (the bricks spell it) and the wordmark above it, which screen readers get as words.
    await expect(page.locator('header').getByRole('link', { name: /Mann Patel/ })).toBeVisible();
    expect(await page.locator('main [data-room]').evaluateAll((els) => els.map((e) => e.id))).toEqual(ROOMS);
    for (const id of ROOMS.slice(1)) await expect(page.locator(`#${id} h2`), id).toHaveCount(1);
    expect(await page.locator('main [data-spot]').evaluateAll((els) => els.map((e) => (e as HTMLElement).dataset.spot))).toEqual(SPOTS);
  });

  for (const [w, h] of [
    [390, 844],
    [1440, 900],
  ] as const)
    // Mann, 22 Dec 2026: "too much of text", and again after the next version: "has too much text". The whole page.
    test(`few words: at most 120 on Home, header and footer included, at ${w} × ${h}`, async ({ page }) => {
      await page.setViewportSize({ width: w, height: h });
      await page.goto('/?pieces=still');
      const words = await visibleWords(page);
      expect(words.length, words.join(' ')).toBeLessThanOrEqual(120);
      for (const text of ['Web designer', 'Krish Consultancy', 'Prices', 'Hi, I’m Mann.', 'Get a free website check']) await expect(page.locator('main')).toContainText(text);
    });

  // Case studies have a demo to try, whose labels are part of using it. Pages that are meant to be read are not listed.
  test('few words: every other page shows at most 160 before anything is opened, and its opening at most 40', async ({ page }) => {
    test.setTimeout(120_000);
    const count = (t: string) => t.split(/\s+/).filter((x) => /[\p{L}\p{N}]/u.test(x)).length;
    for (const [path, max] of [
      ['/services/web-design/', 160], ['/services/website-redesign/', 160], ['/services/enquiry-follow-up/', 160], ['/services/local-visibility/', 160], ['/services/ai-search-optimization/', 160], ['/services/website-care/', 160],
      ['/services/', 125], ['/pricing/', 125], ['/work/', 40], ['/about/', 160], ['/vision/', 160], ['/contact/', 100], ['/guides/', 160], ['/websites-for-cleaning-companies/', 160], ['/websites-for-salons-and-spas/', 160], ['/web-design-scarborough/', 160],
      ['/work/krish-consultancy/', 235], ['/work/nest-and-rest-cleaning/', 185], ['/work/samp-hair-spa/', 185],
    ] as const) {
      await page.goto(path);
      expect(count(await page.locator('main').innerText()), path).toBeLessThanOrEqual(max);
      if (!['/services/', '/pricing/', '/contact/'].includes(path)) expect(count(await page.locator('main [data-room]').first().innerText()), `${path} opening`).toBeLessThanOrEqual(40);
    }
  });

  test('the work is told as it is: a client, Mann’s own business, and a design preview', async ({ page }) => {
    for (const path of ['/', '/work/']) {
      await page.goto(path);
      expect(await page.locator('.job').evaluateAll((els) => els.map((e) => [e.querySelector('a')!.getAttribute('href'), e.querySelector('p')!.textContent!.trim()]))).toEqual([
        ['/work/krish-consultancy/', 'My client. Live now.'],
        ['/work/nest-and-rest-cleaning/', 'My own business. Opens summer 2027.'],
        ['/work/samp-hair-spa/', 'A design preview.'],
      ]);
    }
  });

  test('a price opens to one plain sentence and a way to its detail, one at a time', async ({ page }) => {
    await page.goto('/');
    const rows = page.locator('#list > details');
    await expect(rows).toHaveCount(5);
    // The first starts open: it is the price the bricks are showing.
    await expect(rows.nth(0)).toHaveAttribute('open', '');
    for (const i of [2, 1]) {
      await rows.nth(i).locator('summary').click();
      await expect(rows.nth(i).locator('p')).toBeVisible();
      await expect(rows.nth(i).locator('a')).toHaveAttribute('href', /^\/pricing\/#pkg-/);
      await expect(page.locator('#list > details[open]')).toHaveCount(1);
    }
    await rows.nth(1).locator('a').click();
    await expect(page.locator('#pkg-website-enquiry')).toHaveAttribute('open', '');
    await expect(page.locator('#pkg-website-enquiry > summary')).toBeInViewport();
  });

  for (const [w, h] of [
    [320, 568],
    [360, 640],
    [390, 664],
    [390, 844],
    [844, 390],
    [1440, 900],
  ] as const)
    test(`the name, the headline and the free check are on the first screen at ${w} × ${h}`, async ({ page }) => {
      await page.setViewportSize({ width: w, height: h });
      await page.goto('/');
      for (const sel of ['#hero .spot__p img', 'h1', '[data-hero-cta]']) {
        const box = (await page.locator(sel).boundingBox())!;
        // (A brick picture has a little room round it for its shadow, which may pass under the header.)
        expect(box.y, sel).toBeGreaterThanOrEqual(sel.includes('spot') ? -30 : 0);
        expect(box.y + box.height, sel).toBeLessThanOrEqual(h);
      }
    });
});

test.describe('Bricks: with still pictures', () => {
  test('a device without a graphics card gets the pictures, and never downloads the 3D engine', async ({ page }) => {
    const got: string[] = [];
    page.on('request', (r) => got.push(new URL(r.url()).pathname));
    await page.goto('/');
    await page.waitForLoadState('networkidle');
    await page.waitForTimeout(1200);
    expect(got.filter((u) => /\/_astro\/world\.|\.bin$/.test(u))).toEqual([]);
    await expect(page.locator('html')).not.toHaveClass(/pieces-live|can-play/);
    await expect(still(page, '#hero')).toBeVisible();
    await expect(page.locator('[data-film-button]')).toBeHidden();
  });

  // GitHub's Lighthouse run on 22 Dec 2026 put the main content at 1.8 to 2.2 s on a slow phone, over the 1.8 s budget:
  // later pictures were fetched alongside the opening.
  test('a phone fetches the opening’s picture first and alone; the bricks’ script comes after the page has loaded', async ({ browser }) => {
    const context = await browser.newContext({ viewport: { width: 412, height: 823 }, deviceScaleFactor: 1.75, isMobile: true, hasTouch: true });
    const page = await context.newPage();
    const opening = () => page.evaluate(() => {
      const done = performance.getEntriesByType('navigation')[0] as PerformanceNavigationTiming;
      return (performance.getEntriesByType('resource') as PerformanceResourceTiming[]).filter((e) => e.startTime < done.domContentLoadedEventEnd).map((e) => ({ url: new URL(e.name).pathname, bytes: e.encodedBodySize }));
    });
    for (const [path, picture] of [['/', 'name-lime-tall-840'], ['/contact/', 'hi-lime-tall-480']]) {
      await page.goto(path);
      const first = await opening(), pictures = first.filter((e) => /\.(avif|webp|png|jpe?g)$/.test(e.url));
      expect(pictures.map((e) => e.url.replace(/^.*\/|\.[\w-]+\.avif$/g, '')), path).toEqual([picture]);
      expect(pictures[0].bytes, path).toBeLessThan(40_000);
      expect(first.filter((e) => /\/(world|stage)\./.test(e.url)), path).toEqual([]);
    }
    await context.close();
  });

  test('landing part-way down Home shows that project’s picture', async ({ page }) => {
    await page.goto('/#nest');
    await expect(still(page, '#nest')).toBeVisible();
    await expect.poll(() => still(page, '#nest').evaluate((i: HTMLImageElement) => i.naturalWidth)).toBeGreaterThan(400);
  });

  test('without JavaScript: every picture, all the words and links, and no field that does nothing', async ({ browser }) => {
    const context = await browser.newContext({ javaScriptEnabled: false, viewport: { width: 1440, height: 900 } });
    const page = await context.newPage();
    await page.goto('/');
    await expect(page.locator('main .spot__p img')).toHaveCount(SPOTS.length);
    await expect(page.locator('[data-yours]')).toBeHidden();
    await expect(page.locator('[data-film-button]')).toBeHidden();
    await expect(page.locator('[data-hero-cta]')).toBeVisible();
    // A price and a fold are plain HTML: they open without a script too.
    await page.locator('#list summary').nth(1).click();
    await expect(page.locator('#list details').nth(1).locator('p')).toBeVisible();
    await page.goto('/services/web-design/');
    await page.locator('details[data-fold] > summary').first().click();
    await expect(page.locator('details[data-fold]').first()).toHaveAttribute('open', '');
    await context.close();
  });

  test('a browser that can’t read AVIF gets a WebP of every picture', async ({ page }) => {
    await page.goto('/');
    const files = await page.locator('main .spot__p').evaluateAll((els) =>
      els.flatMap((p) => [p.querySelector('img')!.src, ...[...p.querySelectorAll<HTMLSourceElement>('source[type="image/webp"]')].map((s) => new URL(s.srcset, location.href).href)]),
    );
    expect(files).toHaveLength(SPOTS.length * 2);
    for (const f of files) {
      expect(f).toMatch(/\.webp$/);
      const r = await page.request.get(f);
      expect(r.status(), f).toBe(200);
    }
  });

  test('the bar at the top and the browser’s own bar take the colour of the room under them', async ({ page }) => {
    await page.setViewportSize({ width: 1440, height: 900 });
    await page.goto('/?pieces=still');
    for (const [id, room, bar] of [['hero', 'lime', '#d4f84a'], ['work', 'ink', '#0b0b0a'], ['prices', 'paper', '#f2f1ec'], ['me', 'lime', '#d4f84a']] as const) {
      await page.locator(`#${id}`).evaluate((e) => scrollTo({ top: e.getBoundingClientRect().top + scrollY + 40, behavior: 'instant' }));
      await expect(page.locator('[data-header]'), id).toHaveClass(new RegExp(`\\b${room}\\b`));
      await expect(page.locator('meta[name="theme-color"]')).toHaveAttribute('content', new RegExp(bar, 'i'));
    }
  });
});

test.describe('Bricks: the visitor’s own name', () => {
  test('a typed name takes the place of Mann’s, and is waiting in the free-check form; nothing is sent', async ({ page }) => {
    const sent: string[] = [];
    page.on('request', (r) => r.method() !== 'GET' && sent.push(r.url()));
    await page.goto('/?pieces=still');
    await expect(page.locator('[data-yours-flat]').first()).toBeAttached();
    await page.getByLabel('Your business name').fill('  Rosa’s   Bakery ');
    await expect(page.locator('#hero [data-yours-flat]')).toHaveText('ROSA’S BAKERY');
    await expect(page.locator('#hero [data-yours-flat]')).toBeVisible();
    await page.locator('[data-hero-cta]').click();
    await page.waitForURL(/\/contact\/\?package=check-up#check$/);
    // The name travels in this browser tab only, never in the address (which analytics and other sites can see).
    expect(page.url()).not.toMatch(/rosa/i);
    await expect(page.locator('#check input[name="business"]')).toHaveValue('Rosa’s Bakery');
    expect(sent).toEqual([]);
  });

  test('Enter in the field goes where the button goes; clearing it brings Mann’s name back', async ({ page }) => {
    await page.goto('/?pieces=still');
    const field = page.getByLabel('Your business name');
    await expect(async () => {
      await field.fill('Rosa');
      await expect(page.locator('#hero [data-yours-flat]')).toHaveText('ROSA', { timeout: 300 });
    }).toPass();
    await field.fill('');
    await expect(page.locator('#hero [data-yours-flat]')).toHaveText('');
    await expect(still(page, '#hero')).toBeVisible();
    await field.fill('Rosa');
    await field.press('Enter');
    await page.waitForURL(/\/contact\/\?package=check-up#check$/);
  });

  test('a name typed before the script arrives still counts', async ({ page }) => {
    let release = () => {};
    const held = new Promise<void>((r) => (release = r));
    await page.route(/\/_astro\/(film|Film)[\w.-]*\.js/, async (route) => {
      await held;
      await route.continue();
    });
    await page.goto('/?pieces=still', { waitUntil: 'commit' });
    await page.getByLabel('Your business name').fill('Rosa’s Bakery');
    await expect(page.locator('#hero [data-yours-flat]')).toHaveText('');
    release();
    await expect(page.locator('#hero [data-yours-flat]')).toHaveText('ROSA’S BAKERY');
  });

  test('on the contact page the bricks greet whoever is filling in the form', async ({ page }) => {
    await page.goto('/contact/?pieces=still');
    await expect(async () => {
      await page.locator('#f-name').fill('Sara Khan');
      await expect(page.locator('[data-asks="hello"] [data-yours-flat]')).toHaveText('HI SARA', { timeout: 300 });
    }).toPass();
  });

  test('a long name, an accent and an emoji are shown whole and never push the page sideways', async ({ page }) => {
    for (const [w, h] of [[320, 568], [1440, 900]]) {
      await page.setViewportSize({ width: w, height: h });
      await page.goto('/?pieces=still');
      for (const name of ['Scarborough Home Cleaning', 'Café Zoë', 'Rosa 🌹', 'WWWWWWWWWWWWWWWWWWWWWWWW']) {
        await page.locator('[data-yours]').fill(name);
        const flat = page.locator('#hero [data-yours-flat]');
        await expect(flat).toHaveText(new RegExp(`^${name.slice(0, 24).trim().toUpperCase()}$`));
        const over = await page.evaluate(() => {
          const e = document.querySelector('#hero [data-yours-flat]')!, r = document.createRange();
          r.selectNodeContents(e);
          return { right: r.getBoundingClientRect().right - innerWidth, page: document.documentElement.scrollWidth - innerWidth };
        });
        expect(over.right, `${name} at ${w}`).toBeLessThanOrEqual(0);
        expect(over.page, `${name} at ${w}`).toBeLessThanOrEqual(0);
      }
    }
  });
});

test.describe('Bricks: live', () => {
  test('they load, build each thing as you reach it, and leave every word in the page', async ({ page }) => {
    test.setTimeout(90_000);
    const errors: string[] = [];
    page.on('pageerror', (e) => errors.push(e.message));
    await page.setViewportSize({ width: 900, height: 600 });
    await live(page);
    await expect.poll(() => variety(page), { timeout: 15_000 }).toBeGreaterThan(12);
    await expect(still(page, '#hero')).toBeHidden();
    await expect(page.locator('.film__canvas')).toHaveAttribute('aria-hidden', 'true');
    // A project’s bricks land and become its picture, which then stays.
    await goTo(page, '#nest .spot');
    await expect(page.locator('#nest .spot')).toHaveClass(/is-built/, { timeout: 30_000 });
    expect(await variety(page, '#nest .spot')).toBeGreaterThan(40);
    await goTo(page, '#me .spot');
    await expect.poll(() => variety(page, '#me .spot'), { timeout: 30_000 }).toBeGreaterThan(40);
    await expect(page.locator('#nest .spot')).toHaveClass(/is-built/);
    await expect(page.locator('#me h2')).toBeInViewport();
    expect(errors).toEqual([]);
  });

  // 22 Dec 2026: scrolled past quickly, the bricks never got to a project, and its picture was hidden for them: a hole.
  test('a project scrolled past at speed is not left empty', async ({ page }) => {
    test.setTimeout(90_000);
    await page.setViewportSize({ width: 900, height: 600 });
    await live(page);
    await goTo(page, '#prices h2');
    await expect(page.locator('.job .spot.is-built')).toHaveCount(3, { timeout: 30_000 });
    await goTo(page, '#nest .spot');
    await page.waitForTimeout(600);
    expect(await variety(page, '#nest .spot')).toBeGreaterThan(40);
  });

  // 22 Dec 2026, Chrome 158: whatever stands in front of a transparent 3D canvas was cut out of it, upside down, so the
  // name had a rectangular bite in it and the last 72px of the page’s bricks were missing. The canvas takes finished
  // pictures instead (src/pieces/stage.ts). The room is one colour, so a hole shows as a straight run of it through letters.
  test('nothing in front of the bricks cuts a hole in them', async ({ page }) => {
    test.setTimeout(120_000);
    await page.setViewportSize({ width: 1000, height: 700 });
    await live(page);
    await page.waitForTimeout(1500);
    await page.getByRole('button', { name: 'Pause the animation' }).click();
    const spot = page.locator('#hero .spot');
    // On a slow machine the last moving frame still arrives after the pause: compare only once two pictures are the same.
    let before = await spot.screenshot();
    await expect
      .poll(async () => {
        const last = before;
        await page.waitForTimeout(400);
        before = await spot.screenshot();
        return before.equals(last);
      }, { timeout: 20_000 })
      .toBe(true);
    // An opaque block at the bottom of the window (over plain lime), which the fault mirrored onto the name at the top.
    await page.evaluate(() => {
      const e = document.createElement('div');
      e.style.cssText = 'position:fixed;left:30%;width:30%;bottom:0;height:260px;z-index:50;background:var(--ink);clip-path:inset(259px 0 0 0)';
      document.body.append(e);
    });
    await page.waitForTimeout(400);
    const after = await spot.screenshot();
    const [a, b] = await Promise.all([before, after].map((p) => sharp(p).removeAlpha().raw().toBuffer()));
    let changed = 0;
    for (let i = 0; i < a.length; i += 3) if (Math.abs(a[i] - b[i]) > 40) changed++;
    expect(changed / (a.length / 3)).toBeLessThan(0.002);
    expect(await page.locator('.film__canvas').evaluate((c: HTMLCanvasElement) => !!c.getContext('bitmaprenderer'))).toBe(true);
  });

  test('they rebuild into the visitor’s name as it is typed', async ({ page }) => {
    test.setTimeout(60_000);
    await page.setViewportSize({ width: 900, height: 600 });
    await live(page);
    await page.waitForTimeout(1500);
    const mann = await page.locator('#hero .spot').screenshot();
    await page.getByLabel('Your business name').fill('Rosa');
    await expect(still(page, '#hero')).toBeHidden();
    await page.waitForTimeout(4000);
    const rosa = await page.locator('#hero .spot').screenshot();
    expect(rosa.equals(mann)).toBe(false);
    expect(await colours(rosa)).toBeGreaterThan(12);
  });

  test('the pause button stops the drawing and starts it again (WCAG 2.2.2)', async ({ page }) => {
    await page.setViewportSize({ width: 900, height: 700 });
    await live(page);
    // One button that says what it does next: its name changes, so there is no pressed state to contradict it.
    const pause = page.getByRole('button', { name: 'Pause the animation' });
    const play = page.getByRole('button', { name: 'Play the animation' });
    await expect(pause).toHaveCount(1);
    await expect(pause).toBeVisible();
    await pause.focus();
    await page.keyboard.press('Enter');
    await expect(play).toBeFocused();
    await page.waitForTimeout(400);
    const a = await page.locator('#hero .spot').screenshot();
    await page.waitForTimeout(500);
    expect((await page.locator('#hero .spot').screenshot()).equals(a)).toBe(true);
    await play.click();
    await expect(pause).toBeVisible();
  });

  test('the bricks take no taps: what is under them still works', async ({ page }) => {
    await page.setViewportSize({ width: 900, height: 600 });
    await live(page);
    await goTo(page, '#nest .spot');
    const box = (await page.locator('#nest .spot').boundingBox())!;
    await page.mouse.click(box.x + box.width / 2, box.y + box.height / 2);
    await expect(page).toHaveURL(/\/work\/nest-and-rest-cleaning\//);
    // And Back returns to the same place, with its picture there.
    await page.goBack();
    await expect(page.locator('#nest .spot')).toBeInViewport();
  });

  test('an inner page opens live on its own bricks, with its own pause button', async ({ page }) => {
    await page.setViewportSize({ width: 900, height: 700 });
    await live(page, '/services/web-design/');
    await expect.poll(() => variety(page, '.ph__spot'), { timeout: 15_000 }).toBeGreaterThan(12);
    await expect(page.getByRole('button', { name: 'Pause the animation' })).toBeVisible();
  });
});

test.describe('Bricks: every page opens on something', () => {
  for (const [path, spot] of [
    ['/work/', 'krish'], ['/work/krish-consultancy/', 'krish'], ['/work/nest-and-rest-cleaning/', 'nest'], ['/work/samp-hair-spa/', 'samp'],
    ['/services/', 'SITE'], ['/services/web-design/', '$1,950'], ['/services/local-visibility/', '$650'], ['/services/website-care/', '$149'], ['/pricing/', '$1,950'], ['/about/', 'face'], ['/contact/', 'HI'],
    ['/web-design-scarborough/', 'SCARBOROUGH'], ['/free-check/', 'FREE'], ['/start/', 'FIT?'], ['/no-such-page/', '404'],
  ])
    test(`${path} opens on “${spot}”, with its H1 on the first screen`, async ({ page }) => {
      await page.goto(path);
      const first = page.locator('main [data-spot]').first();
      await expect(first).toHaveAttribute('data-spot', spot);
      expect(await first.locator('.spot__p img').evaluate((i: HTMLImageElement) => i.decode().then(() => i.naturalWidth))).toBeGreaterThan(400);
      await expect(page.locator('h1')).toBeInViewport({ ratio: 1 });
    });

  test('a price in bricks is always the price said in words beside it', async ({ page }) => {
    for (const path of ['/services/web-design/', '/services/local-visibility/', '/services/enquiry-follow-up/', '/services/website-care/']) {
      await page.goto(path);
      const brick = (await page.locator('.ph__spot').getAttribute('data-spot'))!;
      await expect(page.locator('main .go-row [data-price]'), path).toContainText(brick);
    }
    // On the price lists the bricks follow the row you open.
    for (const path of ['/', '/pricing/']) {
      await page.goto(`${path}?pieces=still`);
      for (const row of await page.locator('#list > details').all()) {
        const shape = (await row.getAttribute('data-shape'))!;
        await expect(row.locator('[data-price]').first(), path).toContainText(shape);
      }
      const care = page.locator('#list > details').last();
      await expect(async () => {
        await care.evaluate((d: HTMLDetailsElement) => (d.open = false));
        await care.locator('> summary').click();
        await expect(page.locator('.prices__spot [data-yours-flat]')).toHaveText('$149', { timeout: 300 });
      }).toPass();
    }
  });

  test('About describes Mann’s portrait in words; the other pictures are decoration', async ({ page }) => {
    await page.goto('/about/');
    await expect(page.locator('.ph__spot img')).toHaveAttribute('alt', /Mann Patel/);
    await page.goto('/pricing/');
    await expect(page.locator('.prices__spot .spot__p')).toHaveAttribute('aria-hidden', 'true');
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
    for (const [path, id] of [['/services/', 'faq'], ['/pricing/', 'fit'], ['/pricing/', 'pkg-care'], ['/services/web-design/', 'repair'], ['/services/local-visibility/', 'review-management'], ['/work/nest-and-rest-cleaning/', 'tested'], ['/about/', 'process']] as const) {
      await page.goto(`${path}#${id}`);
      const el = page.locator(`#${id}`);
      expect(
        await el.evaluate((e) => {
          const own = e.matches('details') ? (e as HTMLDetailsElement) : e.querySelector<HTMLDetailsElement>(':scope > details[data-fold]');
          for (let d = own ?? e.closest('details'); d; d = d.parentElement?.closest('details') ?? null) if (!d.open) return false;
          return e.checkVisibility();
        }),
        `${path}#${id}`,
      ).toBe(true);
      // At the top of the window, or as near as the end of the page allows.
      await expect.poll(() => el.evaluate((e) => Math.round(e.getBoundingClientRect().top) < 200 || scrollY + innerHeight >= document.documentElement.scrollHeight - 2), { message: `${path}#${id}` }).toBe(true);
      await expect(el).toBeInViewport();
    }
    // On the same page: "Everything in the $1,950" goes to another; "Website fix" from Services lands on the repair.
    await page.goto('/services/');
    await page.getByRole('link', { name: /^Website fix/ }).click();
    await expect(page.locator('#repair')).toBeInViewport();
  });

  test('nothing was thrown away: the answers are in the page for search engines, printers and Find in page', async ({ page }) => {
    await page.goto('/pricing/');
    const html = readFileSync('dist/client/pricing/index.html', 'utf8');
    for (const text of ['Two payments of $975', 'Website care', 'in your name', 'Paid to other companies']) expect(html.toLowerCase(), text).toContain(text.toLowerCase());
    await openFolds(page);
    await page.locator('#list details').evaluateAll((els) => els.forEach((d) => ((d as HTMLDetailsElement).removeAttribute('name'), ((d as HTMLDetailsElement).open = true))));
    // The rows slide open, so ask until they are
    await expect.poll(() => page.locator('main').innerText().then((t) => t.split(/\s+/).length)).toBeGreaterThan(600);
  });
});

test('everything a page asks the bricks for has its pictures', () => {
  const have = new Set(['stills', 'pics'].flatMap((d) => readdirSync(`src/assets/pieces/${d}`)).map((f) => f.replace(/(-(wide|tall)(-\d+)?)?\.(avif|webp)$/, '')));
  const walk = (dir: string): string[] => readdirSync(dir, { withFileTypes: true }).flatMap((e) => (e.isDirectory() ? walk(`${dir}/${e.name}`) : e.name.endsWith('.html') ? [`${dir}/${e.name}`] : []));
  const asked = new Set(walk('dist/client').flatMap((f) => [...readFileSync(f, 'utf8').matchAll(/data-spot="([^"]+)"/g)].map((m) => m[1])));
  expect(asked.size).toBeGreaterThan(15);
  const missing = [...asked].filter((n) => (isPicture(n) ? !have.has(n) : !['ink', 'lime', 'cream'].some((t) => have.has(`${fileName(n)}-${t}`))));
  expect(missing).toEqual([]);
});
