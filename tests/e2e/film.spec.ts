import { existsSync, readdirSync, readFileSync } from 'node:fs';
import sharp from 'sharp';
import places from '../../src/assets/film/build.json' with { type: 'json' };
import { test as base, expect, openFolds, type Page } from './open';
import type { Route } from '@playwright/test';

// "Film" (docs/48-film.md): Home, Work, the projects, the trades and About are worlds the page scrolls through; the other
// pages have a few letters or a price in 3D among their words. These check what must hold whatever the device can draw: the
// words, the links, the folds and the forms work as plain HTML beside still pictures; live 3D is an upgrade that has to
// load, draw, pause and get out of the way; and nothing typed is sent. (The bricks before it: git history, docs/46, 47.)

/** Software WebGL, so the live worlds can be drawn where there is no graphics card. The page still judges it too slow
 *  to use on its own, so every test that wants them live asks with ?film=live. */
const test = base.extend<object, object>({
  launchOptions: [
    async ({ launchOptions }, use) => use({ ...launchOptions, args: [...(launchOptions.args ?? []), '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] }),
    { scope: 'worker' },
  ],
});

const ROOMS = ['hero', 'work', 'nest', 'samp', 'prices', 'me'];
const WORLDS = ['build', 'sky', 'bubble', 'hair', 'prices', 'hi'];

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

async function live(page: Page, path = '/') {
  await page.goto(`${path}?film=live`);
  await page.waitForFunction(() => document.documentElement.classList.contains('film-live'), null, { timeout: 45_000 });
}
/** Puts a section's own stretch in the window: `at` 0 is its start, 1 its end. */
const goTo = (page: Page, sel: string, at = 0) =>
  page.locator(sel).evaluate((e, at) => {
    // A world's section reaches up behind the one before it: its own place starts under that (World.astro)
    const pad = -parseFloat(getComputedStyle(e).marginTop);
    scrollTo({ top: e.getBoundingClientRect().top + pad + scrollY + Math.max(0, (e as HTMLElement).offsetHeight - pad - innerHeight) * at, behavior: 'instant' });
  }, at);
/** How many different colours a picture holds (4 bits a channel, at 48 × 48). Read from a screenshot, because a canvas that
 *  has stopped drawing reads back empty. A blank or single-colour one gives 1. */
const colours = async (png: Buffer) => {
  const { data } = await sharp(png).resize(48, 48, { fit: 'fill' }).removeAlpha().raw().toBuffer({ resolveWithObject: true });
  const seen = new Set<number>();
  for (let i = 0; i < data.length; i += 3) seen.add(((data[i] >> 4) << 8) | ((data[i + 1] >> 4) << 4) | (data[i + 2] >> 4));
  return seen.size;
};
const still = (page: Page, sel: string) => page.locator(`${sel} .still img`).first();
/** The words of a world are up: only then can a visitor see its link, let alone click it. Without a graphics chip a scene can
 *  hold the page for seconds while it loads (GitHub's runners, 23 Dec 2026), so what follows a change gets SLOW, not 5 s. */
const SLOW = { timeout: 40_000 };
const wordsUp = async (page: Page, sel: string) => {
  await expect(page.locator(sel), sel).toHaveAttribute('data-said', '', SLOW);
  await expect.poll(() => page.locator(`${sel} [data-say]`).evaluate((e) => +getComputedStyle(e).opacity), { ...SLOW, message: sel }).toBe(1);
};

test.describe('Film: Home’s words', () => {
  test('one H1; the opening says who, what and where; every world has its own heading', async ({ page }) => {
    await page.goto('/');
    await expect(page.locator('h1')).toHaveCount(1);
    await expect(page.locator('h1')).toHaveText('I build websites.');
    await expect(page.locator('#hero')).toContainText('Web designer in North York, Toronto. Websites and local SEO for small businesses.');
    // His name is the wordmark above it, and nowhere else in the opening (Mann, 1 Jan 2027: the huge name had to go).
    await expect(page.locator('header').getByRole('link', { name: /Mann Patel/ })).toBeVisible();
    expect(await page.locator('main [data-world]').evaluateAll((els) => els.map((e) => e.id))).toEqual(ROOMS);
    for (const id of ROOMS.slice(1)) await expect(page.locator(`#${id} h2`), id).toHaveCount(1);
    expect(await page.locator('main [data-world]').evaluateAll((els) => els.map((e) => (e as HTMLElement).dataset.world))).toEqual(WORLDS);
  });

  for (const [w, h] of [
    [390, 844],
    [1440, 900],
  ] as const)
    // Mann, 22 Dec 2026: "too much of text", and again after the next version: "has too much text". The whole page.
    test(`few words: at most 140 on Home, header and footer included, at ${w} × ${h}`, async ({ page }) => {
      await page.setViewportSize({ width: w, height: h });
      await page.goto('/?film=still');
      const words = await visibleWords(page);
      expect(words.length, words.join(' ')).toBeLessThanOrEqual(140);
      for (const text of ['Web designer', 'Krish Consultancy', 'Prices', 'I’m Mann.', 'Get a free website check']) await expect(page.locator('main')).toContainText(text);
    });

  // (/work/ shows 33; the rest are the project names its links repeat for screen readers.)
  // Case studies have a demo to try, whose labels are part of using it. Pages that are meant to be read are not listed.
  test('few words: every other page shows at most 160 before anything is opened, and its opening at most 40', async ({ page }) => {
    test.setTimeout(120_000);
    const count = (t: string) => t.split(/\s+/).filter((x) => /[\p{L}\p{N}]/u.test(x)).length;
    for (const [path, max] of [
      ['/services/web-design/', 160], ['/services/website-redesign/', 160], ['/services/enquiry-follow-up/', 160], ['/services/local-visibility/', 160], ['/services/ai-search-optimization/', 160], ['/services/website-care/', 160],
      ['/services/', 125], ['/pricing/', 125], ['/work/', 55], ['/about/', 160], ['/vision/', 160], ['/contact/', 100], ['/guides/', 360], ['/websites-for-cleaning-companies/', 160], ['/websites-for-salons-and-spas/', 160], ['/web-design-scarborough/', 160],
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
      expect(await page.locator('main article.beside').evaluateAll((els) => els.map((e) => [e.querySelector('a')!.getAttribute('href'), e.querySelector('p')!.textContent!.trim()]))).toEqual([
        ['/work/krish-consultancy/', 'My client, a travel and visa firm. Live now.'],
        ['/work/nest-and-rest-cleaning/', 'My own business, home cleaning. Opens summer 2027.'],
        ['/work/samp-hair-spa/', 'A design preview for a Scarborough salon.'],
      ]);
    }
  });

  test('a price opens to one plain sentence and a way to its detail, one at a time', async ({ page }) => {
    await page.goto('/');
    const rows = page.locator('#list > details');
    await expect(rows).toHaveCount(5);
    // The first starts open: it is the price shown beside the list.
    await expect(rows.nth(0)).toHaveAttribute('open', '');
    for (const i of [2, 1]) {
      await rows.nth(i).locator('summary').click();
      await expect(rows.nth(i).locator('p')).toBeVisible();
      await expect(rows.nth(i).locator('a')).toHaveAttribute('href', ['/services/web-design/', '/services/enquiry-follow-up/', '/services/local-visibility/'][i]);
      await expect(page.locator('#list > details[open]')).toHaveCount(1);
    }
    await rows.nth(1).locator('a').click();
    await expect(page).toHaveURL(/\/services\/enquiry-follow-up\/$/);
  });

  for (const [w, h] of [
    [320, 568],
    [360, 640],
    [390, 664],
    [390, 844],
    [844, 390],
    [1440, 900],
  ] as const)
    test(`the website being built, Mann on it, the headline and the free check are on the first screen at ${w} × ${h}`, async ({ page }) => {
      await page.setViewportSize({ width: w, height: h });
      await page.goto('/');
      const bar = (await page.locator('[data-header]').boundingBox())!;
      for (const sel of ['#hero .hero__seat', '.hero__me img', 'h1', '[data-hero-cta]']) {
        const box = (await page.locator(sel).boundingBox())!;
        expect(box.y, sel).toBeGreaterThanOrEqual(bar.y + bar.height - 1);
        expect(box.y + box.height, sel).toBeLessThanOrEqual(h + 1);
      }
      // Mann is there, large enough to know again, and described in words
      const mann = page.locator('.hero__me img');
      await expect(mann).toHaveAttribute('alt', /Mann Patel/);
      expect(await mann.evaluate((i: HTMLImageElement) => i.decode().then(() => i.naturalWidth))).toBeGreaterThan(150);
      expect((await mann.boundingBox())!.height).toBeGreaterThan(h * 0.2);
    });
});

test.describe('Film: with still pictures', () => {
  test('a device without a graphics card gets the pictures, and never downloads the 3D engine', async ({ page }) => {
    const got: string[] = [];
    page.on('request', (r) => got.push(new URL(r.url()).pathname));
    await page.goto('/');
    await page.waitForLoadState('networkidle');
    await page.waitForTimeout(1200);
    expect(got.filter((u) => /\/_astro\/reel\.|\.(bin|glb)$/.test(u))).toEqual([]);
    await expect(page.locator('html')).not.toHaveClass(/film-live|can-play/);
    await expect(still(page, '#hero')).toBeVisible();
    await expect(page.locator('[data-film-button]')).toBeHidden();
  });

  // GitHub's Lighthouse run on 22 Dec 2026 put the main content at 1.8 to 2.2 s on a slow phone, over the 1.8 s budget:
  // later pictures were fetched alongside the opening.
  test('a phone fetches the opening’s pictures first and alone (on Home the website being built, and Mann on it); the 3D script comes after the page has loaded', async ({ browser }) => {
    const context = await browser.newContext({ viewport: { width: 412, height: 823 }, deviceScaleFactor: 1.75, isMobile: true, hasTouch: true });
    const page = await context.newPage();
    const opening = () => page.evaluate(() => {
      const done = performance.getEntriesByType('navigation')[0] as PerformanceNavigationTiming;
      return (performance.getEntriesByType('resource') as PerformanceResourceTiming[]).filter((e) => e.startTime < done.domContentLoadedEventEnd).map((e) => ({ url: new URL(e.name).pathname, bytes: e.encodedBodySize }));
    });
    for (const [path, picture] of [['/', [/^build-tall-\d+$/, /^mann$/]], ['/contact/', [/^hi-lime-tall-\d+$/]], ['/work/krish-consultancy/', [/^sky-tall-\d+$/]]] as const) {
      await page.goto(path);
      const first = await opening(), pictures = first.filter((e) => /\.(avif|webp|png|jpe?g)$/.test(e.url));
      expect(pictures.map((e) => e.url.replace(/^.*\/|\.[\w-]+\.avif$/g, '')).sort(), path).toEqual(picture.map((q) => expect.stringMatching(q)));
      for (const q of pictures) expect(q.bytes, q.url).toBeLessThan(40_000);
      expect(first.filter((e) => /\/(reel|film|box|play)\./.test(e.url)), path).toEqual([]);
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
    await expect(page.locator('main .still img')).toHaveCount(WORLDS.length - 1 + 5);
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

  // 23 Dec 2026: everyone sees the pictures first, and some computers nothing else. On ordinary laptops the logo's picture was
  // painted over "I build websites.", and on phones the projects' stood behind the buttons or lost their sides.
  test('no picture is ever over or behind the words, and none is cut off, whatever the window', async ({ page }) => {
    test.setTimeout(120_000);
    const said: string[] = [];
    for (const [width, height] of [[960, 540], [900, 500], [1024, 490], [1024, 768], [1280, 600], [1366, 650], [1440, 800], [1536, 730], [1920, 950], [2560, 1300], [344, 882], [360, 640], [390, 664], [412, 915], [768, 1024], [800, 820]]) {
      await page.setViewportSize({ width, height });
      await page.goto('/?film=still');
      said.push(...(await page.evaluate(([w, h]) => {
        const out: string[] = [], at = `${w}×${h}`, box = (e: Element | null) => e!.getBoundingClientRect();
        // The first screen: the website being built is beside the words, or above them on a tall window; all of it shows, in its
        // own shape and large (the logo that was here once had no size at all in a short window, 23 Dec 2026)
        const hero = document.querySelector('#hero')!, img = hero.querySelector<HTMLImageElement>('.still img')!, l = box(img), say = box(hero.querySelector('.hero__say')), head = box(document.querySelector('[data-header]')).bottom;
        if (l.height < h * 0.45) out.push(`${at}: the website being built is ${Math.round(l.height)} px high`);
        if (Math.abs(l.width / l.height - img.naturalWidth / img.naturalHeight) > 0.02) out.push(`${at}: its picture is not in its own shape`);
        if (l.top < head - 1 || l.bottom > h || l.left < 0 || l.right > w) out.push(`${at}: it is cut off (${[l.left, l.top, l.right, l.bottom].map(Math.round)})`);
        if (w > h ? say.right > l.left + 1 : say.top < l.bottom - 1) out.push(`${at}: it is over the words`);
        // Mann stands on it, all of him
        const me = box(hero.querySelector('.hero__me img'));
        if (me.left < l.left || me.right > l.right || me.top < l.top || me.bottom > l.bottom) out.push(`${at}: Mann is not on it`);
        for (const e of hero.querySelectorAll('h1, p, input, a, button')) if (box(e).height && box(e).bottom > h - 4) out.push(`${at}: “${e.textContent!.trim().slice(0, 30)}” ends at ${Math.round(box(e).bottom)}`);
        for (const id of ['work', 'nest', 'samp', 'me']) {
          const room = document.getElementById(id)!, pic = room.querySelector<HTMLElement>('.still')!, p = box(pic), say = room.querySelector('[data-say]')!, top = box(room.querySelector('[data-in]') ?? room).top;
          const words = Math.max(...[...say.querySelectorAll('h1, h2, p, a')].map((e) => box(e).bottom));
          if (w > h) {
            // Mann's hair is a fifth of the way down his picture: below the menu, not behind it
            const hair = p.top + p.height * 0.2 - top, bar = box(document.querySelector('[data-header]')).height;
            if (id === 'me' && hair < bar) out.push(`${at}: Mann’s hair is at ${Math.round(hair)}, the header ends at ${Math.round(bar)}`);
            continue;
          }
          // Where the subject stands in its picture (seat.json)
          const [sw, sh, sy] = ['--w', '--h', '--y'].map((v) => parseFloat(pic.style.getPropertyValue(v)));
          const a = p.top + p.height * (sy - sh / 2), z = p.top + p.height * (sy + sh / 2), left = p.left + p.width * (0.5 - sw / 2), right = left + p.width * sw;
          if (a < words - 1) out.push(`${at} #${id}: starts at ${Math.round(a - top)}, the words end at ${Math.round(words - top)}`);
          if (z - top > h + 1 || left < -1 || right > w + 1) out.push(`${at} #${id}: ${[left, right, z - top].map(Math.round)} is not all in the window`);
        }
        return out;
      }, [width, height])));
    }
    expect(said).toEqual([]);
  });

  test('a browser that can’t read AVIF gets a WebP of every picture', async ({ page }) => {
    await page.goto('/');
    const files = await page.locator('main .still').evaluateAll((els) =>
      els.flatMap((p) => [p.querySelector('img')!.src, ...[...p.querySelectorAll<HTMLSourceElement>('source[type="image/webp"]')].map((s) => new URL(s.srcset, location.href).href)]),
    );
    expect(files).toHaveLength((WORLDS.length - 1 + 5) * 2); // five prices
    for (const f of files) {
      expect(f).toMatch(/\.webp$/);
      const r = await page.request.get(f);
      expect(r.status(), f).toBe(200);
    }
  });

  test('the bar at the top and the browser’s own bar take the colours of the world under them', async ({ page }) => {
    await page.setViewportSize({ width: 1440, height: 900 });
    await page.goto('/?film=still');
    for (const [id, room, bar] of [['hero', 'ink', '#0b0b0a'], ['nest', 'paper', '#f2f1ec'], ['prices', 'paper', '#f2f1ec'], ['me', 'lime', '#d4f84a']] as const) {
      await page.locator(`#${id}`).evaluate((e) => scrollTo({ top: e.getBoundingClientRect().top - parseFloat(getComputedStyle(e).marginTop) + scrollY + 40, behavior: 'instant' }));
      await expect(page.locator('[data-header]'), id).toHaveClass(new RegExp(`\\b${room}\\b`));
      await expect(page.locator('meta[name="theme-color"]')).toHaveAttribute('content', new RegExp(bar, 'i'));
    }
  });
});

test.describe('Film: the visitor’s own name', () => {
  test('a typed name goes on the sign of the website being built, and is waiting in the free-check form; nothing is sent', async ({ page }) => {
    const sent: string[] = [];
    page.on('request', (r) => r.method() !== 'GET' && sent.push(r.url()));
    await page.goto('/?film=still');
    await expect(page.locator('[data-yours-flat]').first()).toBeAttached();
    await page.getByLabel('Your business name').fill('  Rosa’s   Bakery ');
    await expect(page.locator('#hero [data-yours-flat]')).toHaveText('ROSA’S BAKERY', { ignoreCase: true });
    await expect(page.locator('#hero [data-yours-flat]')).toBeVisible();
    await page.locator('[data-hero-cta]').click();
    await page.waitForURL(/\/contact\/\?package=check-up#check$/);
    // The name travels in this browser tab only, never in the address (which analytics and other sites can see).
    expect(page.url()).not.toMatch(/rosa/i);
    await expect(page.locator('#check input[name="business"]')).toHaveValue('Rosa’s Bakery');
    expect(sent).toEqual([]);
  });

  test('Enter in the field goes where the button goes; clearing it brings the sign in the picture back', async ({ page }) => {
    await page.goto('/?film=still');
    const field = page.getByLabel('Your business name');
    await expect(async () => {
      await field.fill('Rosa');
      await expect(page.locator('#hero [data-yours-flat]')).toHaveText('ROSA', { ignoreCase: true, timeout: 300 });
    }).toPass();
    await field.fill('');
    await expect(page.locator('#hero [data-yours-flat]')).toHaveText('');
    await expect(page.locator('#hero .sign')).toBeHidden();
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
    await page.goto('/?film=still', { waitUntil: 'commit' });
    await page.getByLabel('Your business name').fill('Rosa’s Bakery');
    await expect(page.locator('#hero [data-yours-flat]')).toHaveText('');
    release();
    await expect(page.locator('#hero [data-yours-flat]')).toHaveText('ROSA’S BAKERY', { ignoreCase: true });
  });

  // 23 Dec 2026: the name kept from earlier dropped into the field under the visitor's cursor, and what they typed went after it
  test('a name kept from earlier never lands in a field the visitor is already in', async ({ page }) => {
    await page.addInitScript(() => sessionStorage.setItem('film:name', 'WWWWWWWWWWWWWWWWWWWWWWWW'));
    let release = () => {};
    const held = new Promise<void>((r) => (release = r));
    await page.route(/\/_astro\/(film|Film)[\w.-]*\.js/, async (route) => {
      await held;
      await route.continue();
    });
    await page.goto('/?film=still', { waitUntil: 'commit' });
    const field = page.getByLabel('Your business name');
    await field.click();
    release();
    // The script has run once it has put the first price up
    await expect(page.locator('details[data-shape]').first()).toHaveClass(/is-up/);
    await page.keyboard.type('Rosa');
    await expect(field).toHaveValue('Rosa');
    await expect(page.locator('#hero [data-yours-flat]')).toHaveText('ROSA', { ignoreCase: true });
  });

  test('on the contact page the letters greet whoever is filling in the form', async ({ page }) => {
    await page.goto('/contact/?film=still');
    await expect(async () => {
      await page.locator('#f-name').fill('Sara Khan');
      await expect(page.locator('[data-asks="hello"] [data-yours-flat]')).toHaveText('HI SARA', { timeout: 300 });
    }).toPass();
  });

  test('a long name, an accent and an emoji are shown whole and never push the page sideways', async ({ page }) => {
    // 896 px is the narrowest window that has the field. At 1366×650 “Rosa’s Bakery” stood on four lines, broken inside its
    // words, over the headline and the field (23 Dec 2026)
    for (const [w, h] of [[896, 600], [1280, 600], [1366, 650], [1440, 900]]) {
      await page.setViewportSize({ width: w, height: h });
      await page.goto('/?film=still');
      for (const name of ['Rosa’s Bakery', 'Scarborough Home Cleaning', 'Café Zoë', 'Rosa 🌹', 'WWWWWWWWWWWWWWWWWWWWWWWW']) {
        await page.locator('[data-yours]').fill(name);
        const flat = page.locator('#hero [data-yours-flat]');
        await expect(flat).toHaveText(new RegExp(`^${name.slice(0, 24).trim().replace(/ /g, '\\s')}$`, 'i'));
        const over = await page.evaluate(() => {
          const e = document.querySelector('#hero [data-yours-flat]')!, r = document.createRange();
          r.selectNodeContents(e);
          const b = r.getBoundingClientRect();
          // On the sign, and clear of its edges
          const sign = document.querySelector('#hero .sign')!.getBoundingClientRect();
          return { down: b.bottom - sign.bottom, up: sign.top - b.top, left: sign.left - b.left, lines: new Set([...r.getClientRects()].map((q) => Math.round(q.top))).size - e.textContent!.split('\n').length, right: b.right - sign.right, page: document.documentElement.scrollWidth - innerWidth };
        });
        expect(over.lines, `${name} at ${w}: broken inside a word`).toBe(0);
        for (const side of [over.right, over.left, over.down, over.up]) expect(side, `${name} at ${w}: ${JSON.stringify(over)}`).toBeLessThanOrEqual(1);
        expect(over.page, `${name} at ${w}`).toBeLessThanOrEqual(0);
      }
    }
  });
});

test.describe('Film: live', () => {
  test('every world loads and is drawn as you reach it, and every word stays in the page', async ({ page }) => {
    test.setTimeout(120_000);
    const errors: string[] = [];
    page.on('pageerror', (e) => errors.push(e.message));
    await page.setViewportSize({ width: 640, height: 360 });
    await live(page);
    await expect(page.locator('.reel__canvas')).toHaveCount(1);
    await expect(page.locator('[data-reel-view]')).toHaveAttribute('aria-hidden', 'true');
    for (const id of ROOMS) {
      await goTo(page, `#${id}`);
      await expect(page.locator(`#${id}`), id).toHaveClass(/is-ready/, { timeout: 45_000 });
      await expect(page.locator(`#${id}`), id).toHaveAttribute('data-on', '', SLOW);
      // Its picture has stepped aside, so what is seen is drawn
      await expect(still(page, `#${id}`), id).toBeHidden();
      await expect.poll(async () => colours(await page.screenshot()), { timeout: 20_000, message: id }).toBeGreaterThan(id === 'prices' ? 14 : 24);
      await expect(page.locator(`#${id} :is(h1, h2)`).first(), id).toBeInViewport();
      await expect.poll(() => page.locator(`#${id} [data-say]`).evaluate((e) => +getComputedStyle(e).opacity), { ...SLOW, message: id }).toBe(1);
    }
    expect(errors).toEqual([]);
  });

  // 23 Dec 2026: they were hidden until the next frame was drawn, which on a slow device can take a second or more
  test('the opening’s words never leave the page when the 3D takes over from the picture', async ({ page }) => {
    await page.addInitScript(() => {
      new MutationObserver((_, o) => {
        if (!document.documentElement.classList.contains('film-live')) return;
        o.disconnect();
        const e = document.querySelector('[data-world]')!;
        (window as unknown as { there: boolean }).there = e.hasAttribute('data-said') || !e.classList.contains('is-ready');
      }).observe(document, { attributes: true, subtree: true, attributeFilter: ['class'] });
    });
    for (const path of ['/', '/about/']) {
      await page.goto(`${path}?film=live`);
      await expect(page.locator('html'), path).toHaveClass(/film-live/, { timeout: 30_000 });
      expect(await page.evaluate(() => (window as unknown as { there: boolean }).there), path).toBe(true);
    }
  });

  // 23 Dec 2026, from Mann: "it has a lots and lots of errors". The change from one world to the next followed the scroll, so
  // wherever a visitor stopped in between there was half a picture: blank cloud, words half faded, two things on top of
  // each other. The change is played to its end now, and every place to stop is one world with its words.
  test('wherever a visitor stops there is one finished world with all its words, never half of two', async ({ page }) => {
    test.setTimeout(150_000);
    await page.setViewportSize({ width: 640, height: 360 });
    await live(page);
    for (const id of ROOMS) await expect(page.locator(`#${id}`), id).toHaveClass(/is-ready/, { timeout: 60_000 });
    const end = await page.evaluate(() => { const e = document.querySelector<HTMLElement>('#me')!; return e.getBoundingClientRect().top - parseFloat(getComputedStyle(e).marginTop) + scrollY; });
    // A window is 360 px: these land at the start, in the middle and near the end of the worlds, in turn
    for (let y = 0, k = 0; y < end + 230; y += 230, k++) {
      const top = Math.min(y, end);
      await page.evaluate((top) => scrollTo({ top, behavior: 'instant' }), top);
      await expect
        .poll(() => page.evaluate(() => {
          const shown = [...document.querySelectorAll<HTMLElement>('[data-world]')].filter((e) => {
            const say = e.querySelector('[data-say]')!, b = say.getBoundingClientRect();
            return +getComputedStyle(say).opacity > 0 && b.bottom > 1 && b.top < innerHeight - 1;
          });
          return shown.map((e) => `${+getComputedStyle(e.querySelector('[data-say]')!).opacity === 1 ? 'all of' : 'part of'} #${e.id}${e.hasAttribute('data-on') ? '' : ', over another picture'}${e.querySelector('[data-in]')!.getBoundingClientRect().top > 8 ? ', not in their place' : ''}`);
        }), { timeout: 15_000, message: `stopped at ${top}` })
        .toEqual([expect.stringMatching(/^all of #\w+$/)]);
    }
  });

  test('tabbing to a link in another world brings that world to the front', async ({ page }) => {
    test.setTimeout(90_000);
    await page.setViewportSize({ width: 900, height: 560 });
    await live(page);
    await expect(page.locator('#samp')).toHaveClass(/is-ready/, { timeout: 60_000 });
    const link = page.locator('#samp').getByRole('link', { name: /See the project/ });
    await link.focus();
    await expect(page.locator('#samp')).toHaveAttribute('data-said', '', { timeout: 20_000 });
    await expect.poll(() => page.locator('#samp [data-say]').evaluate((e) => +getComputedStyle(e).opacity), SLOW).toBe(1);
    await expect(link).toBeInViewport({ ratio: 1 });
    await expect(link).toBeFocused();
  });

  // The same day: flicking past the 3D on About left the header without a ground, and the page's words ran through the menu.
  test('the header is see-through only over a world: never with words passing under it', async ({ page }) => {
    test.setTimeout(150_000);
    await page.setViewportSize({ width: 390, height: 664 });
    const ground = () => page.locator('[data-header]').evaluate((e) => getComputedStyle(e).backgroundColor);
    // A solid band above the still picture looked like a mistake (23 Dec 2026): the same over both
    for (const how of ['still', 'live']) {
      if (how === 'live') await live(page, '/about/');
      else await page.goto('/about/?film=still');
      await expect.poll(ground, how).toBe('rgba(0, 0, 0, 0)');
      // The first words are half under it, then the page's own
      if (how === 'still') {
        await page.locator('#top h1').evaluate((e) => scrollTo({ top: e.getBoundingClientRect().top - 20, behavior: 'instant' }));
        await expect.poll(ground).toBe('rgb(212, 248, 74)');
      }
      await page.evaluate(() => scrollTo({ top: 1400, behavior: 'instant' }));
      await expect.poll(ground, how).toBe('rgb(242, 241, 236)');
    }
    // And at the end of Home, where the last words scroll away
    await live(page);
    await expect(page.locator('#me')).toHaveClass(/is-ready/, { timeout: 60_000 });
    await page.evaluate(() => scrollTo({ top: document.documentElement.scrollHeight, behavior: 'instant' }));
    await wordsUp(page, '#me');
    await expect.poll(ground, SLOW).toBe('rgb(212, 248, 74)');
  });

  // The plane's wing, the hair dryer and the black letters HI slid up behind the menu, and made it unreadable (23 Dec 2026)
  // 23 Dec 2026 to 2 Jan 2027: on a wide window the bar's script stopped with an error in the first room of every page but
  // Home, so whoever scrolled down and came back up had the bar in the colour of a room further down.
  test('on every kind of page the bar takes the colour of the room under it, going down and coming back', async ({ page }) => {
    test.setTimeout(90_000);
    const errors: string[] = [];
    page.on('pageerror', (e) => errors.push(e.message));
    for (const [w, h] of [[1280, 640], [844, 390], [390, 844]]) {
      await page.setViewportSize({ width: w, height: h });
      for (const path of ['/pricing/', '/services/', '/work/', '/about/', '/contact/', '/free-check/', '/web-design-scarborough/', '/nothing-here/']) {
        await page.goto(path);
        await page.waitForTimeout(150);
        const wrong = await page.evaluate(async () => {
          const bar = document.querySelector<HTMLElement>('[data-header]')!, out: string[] = [], kind = (e: Element) => ['ink', 'lime', 'paper'].find((k) => e.classList.contains(k));
          const at = async (y: number, way: string) => {
            scrollTo({ top: y, behavior: 'instant' });
            await new Promise((r) => setTimeout(r, 60));
            const mid = bar.offsetHeight / 2, room = [...document.querySelectorAll('[data-room]')].filter((r) => { const b = (r.querySelector('[data-in]') ?? r).getBoundingClientRect(); return b.top <= mid && b.bottom > mid; }).at(-1);
            if (room && kind(room) && kind(bar) !== kind(room)) out.push(`${way} ${Math.round(scrollY)}: ${kind(bar)} over ${kind(room)}`);
          };
          const end = document.documentElement.scrollHeight - innerHeight, stops = Array.from({ length: 9 }, (_, i) => (end * i) / 8).concat(70, 140).sort((a, b) => a - b);
          for (const y of stops) await at(y, 'down');
          for (const y of stops.reverse()) await at(y, 'up');
          return out;
        });
        expect(wrong, `${path} at ${w} × ${h}`).toEqual([]);
      }
    }
    expect([...new Set(errors)]).toEqual([]);
  });

  test('on a wide window no picture slides up behind the menu', async ({ page }) => {
    test.setTimeout(90_000);
    const clear = () => page.locator('[data-header]').evaluate((e) => getComputedStyle(e).backgroundColor === 'rgba(0, 0, 0, 0)');
    const end = () => page.evaluate(() => scrollTo({ top: document.documentElement.scrollHeight, behavior: 'instant' }));
    await page.setViewportSize({ width: 1366, height: 712 });
    await page.goto('/?film=still');
    for (const id of ['work', 'nest', 'samp', 'me']) {
      await goTo(page, `#${id}`);
      await expect.poll(clear, `${id}, in its place`).toBe(true);
      await page.evaluate(() => scrollBy({ top: 60, behavior: 'instant' }));
      await expect.poll(clear, `${id}, on its way up`).toBe(false);
    }
    await end();
    await expect.poll(clear, 'the end of the page').toBe(false);
    // The letters start 24% of the way down Mann's picture (hi.ts): whole below the header there too, not cut off by it
    const [letters, bar] = await page.evaluate(() => [document.querySelector('#me .still')!.getBoundingClientRect(), document.querySelector('[data-header]')!.getBoundingClientRect()].map((r, i) => (i ? r.bottom : r.top + r.height * 0.24)));
    expect(letters).toBeGreaterThanOrEqual(bar);
    // The live one is in the same place at the end
    await page.setViewportSize({ width: 960, height: 540 });
    await live(page);
    await end();
    await expect.poll(clear, SLOW).toBe(false);
    await page.evaluate(() => scrollBy({ top: -60, behavior: 'instant' }));
    await page.waitForTimeout(300);
    expect(await clear()).toBe(false);
  });

  // 23 Dec 2026: at one flick a second the words were up for half of each second at most, between full screens of fog and hair
  test('one flick a second: every world is reached with its words up, and never long without any', async ({ page }) => {
    test.setTimeout(150_000);
    await page.setViewportSize({ width: 400, height: 260 });
    // A clock that moves a thirtieth of a second at a time, however long a frame takes to draw here
    await page.addInitScript(() => {
      let now = 1000, waiting: FrameRequestCallback[] = [];
      performance.now = () => now;
      window.requestAnimationFrame = (f) => waiting.push(f);
      const w = window as unknown as { tick: (ms: number) => void };
      w.tick = (ms) => {
        now += ms;
        const run = waiting;
        waiting = [];
        for (const f of run) f(now);
      };
      const id = setInterval(() => (document.documentElement?.classList.contains('film-live') ? clearInterval(id) : w.tick(16)), 16);
    });
    // (Playwright waits by the page's own frames unless told otherwise, and those are ours now)
    await page.goto('/?film=live');
    await page.waitForFunction(() => document.documentElement.classList.contains('film-live'), null, { timeout: 45_000, polling: 100 });
    await page.waitForFunction(() => { for (let i = 0; i < 8; i++) (window as unknown as { tick: (ms: number) => void }).tick(50); return document.querySelectorAll('.world.is-ready').length === 6; }, null, { timeout: 90_000, polling: 200 });
    const seen = await page.evaluate(async () => {
      const w = window as unknown as { tick: (ms: number) => void }, out: string[] = [], h = innerHeight, n = Math.ceil((document.documentElement.scrollHeight - h) / (0.7 * h)) + 1, flicks = Array.from({ length: n }, (_, i) => 0.4 + i);
      for (let f = 0; f < 30 * (n + 1); f++) {
        const s = f / 30, y = flicks.reduce((a, t) => a + (s <= t ? 0 : 0.7 * h * (1 - Math.exp(-(s - t) * 5.5))), 0);
        scrollTo({ top: y, behavior: 'instant' });
        dispatchEvent(new Event('scroll'));
        w.tick(1000 / 30);
        out.push(document.querySelector('[data-said]')?.id ?? '');
        if (!(f % 10)) await new Promise((r) => setTimeout(r));
      }
      return out;
    });
    const longest = Math.max(...seen.map((id) => id || '·').join(' ').split(/ ?\w+ ?/).map((q) => q.split('·').length - 1));
    expect([...new Set(seen.filter(Boolean))]).toEqual(ROOMS);
    expect(longest / 30, 'seconds without words').toBeLessThan(0.75);
    for (const id of ROOMS) expect(seen.filter((q) => q === id).length / 30, `#${id}`).toBeGreaterThan(0.45);
  });

  // 23 Dec 2026: on a tablet or a phone on its side, and in a squarer window, the longest words ran into what stands beside them
  test('beside the words, nothing they run into: headings, lines and buttons keep to their side at every shape of window', async ({ page }) => {
    test.setTimeout(90_000);
    // Where the subject begins, as a part of the window's width: from 8:5 on, a squarer window keeps that one's composition
    for (const [width, height, side] of [[700, 390, 0.475], [844, 390, 0.475], [960, 840, 0.44], [1024, 768, 0.44], [1100, 662, 0.48], [1180, 740, 0.48], [1360, 900, 0.48], [1366, 650, 0.48], [1440, 900, 0.48], [1920, 950, 0.48]]) {
      await page.setViewportSize({ width, height });
      for (const path of ['/', '/work/', '/work/krish-consultancy/', '/about/', '/websites-for-salons-and-spas/']) {
        await page.goto(`${path}?film=still`);
        const over = await page.locator('.world .beside').evaluateAll((els, limit) =>
          els.flatMap((b) => [...b.querySelectorAll('h1, h2, p, a')].filter((e) => {
            const r = document.createRange();
            r.selectNodeContents(e);
            return [...r.getClientRects()].some((q) => q.width > 1 && q.right > limit);
          }).map((e) => e.textContent!.trim().slice(0, 40))), width * side);
        expect(over, `${path} at ${width}×${height}`).toEqual([]);
      }
    }
  });

  test('a world that has not loaded yet shows its picture: never a hole', async ({ page }) => {
    test.setTimeout(90_000);
    // Everything of the soap bubble's is held back
    await page.route(/\/(house|nest|bubble)[\w.-]*\.(glb|webp|js)/, () => {});
    await page.setViewportSize({ width: 480, height: 300 });
    await live(page);
    await goTo(page, '#nest', 0.5);
    await page.waitForTimeout(1500);
    await expect(page.locator('#nest')).not.toHaveClass(/is-ready/);
    await expect(still(page, '#nest')).toBeVisible();
    await expect(page.locator('#nest h2')).toBeInViewport();
    expect(await colours(await page.screenshot())).toBeGreaterThan(24);
  });

  test('if the 3D stops part-way, the pictures come back and the page stays where it was', async ({ page }) => {
    test.setTimeout(120_000);
    await page.setViewportSize({ width: 480, height: 300 });
    await live(page);
    await goTo(page, '#prices');
    await page.emulateMedia({ reducedMotion: 'reduce' });
    await expect(page.locator('html')).not.toHaveClass(/film-live/, SLOW);
    await expect(page.locator('.reel__canvas')).toHaveCount(0);
    await expect(page.locator('#prices h2')).toBeInViewport();
    await expect(still(page, '#prices')).toBeVisible();
  });

  // 22 Dec 2026, Chrome 158: whatever stands in front of a transparent 3D canvas was cut out of it, upside down, so the
  // name had a rectangular bite in it. The canvas takes finished pictures instead (src/film/able.ts, `handed`).
  // 2 Jan 2027: a phone takes the graphics away from a page it has put aside. The frame after that asked for a picture that
  // was no longer there, and the page's script stopped with an error.
  test('when the phone takes the graphics away, the pictures come back without an error', async ({ page }) => {
    test.setTimeout(90_000);
    const errors: string[] = [];
    page.on('pageerror', (e) => errors.push(e.message));
    await page.addInitScript(() => {
      const get = OffscreenCanvas.prototype.getContext as (...a: unknown[]) => unknown;
      (OffscreenCanvas.prototype as { getContext: unknown }).getContext = function (...a: unknown[]) {
        const c = get.apply(this, a);
        if (a[0] === 'webgl2') (window as unknown as { gl: unknown }).gl = c;
        return c;
      };
    });
    await page.setViewportSize({ width: 300, height: 460 });
    await live(page);
    await page.evaluate(() => (window as unknown as { gl: WebGL2RenderingContext }).gl.getExtension('WEBGL_lose_context')!.loseContext());
    await expect(page.locator('html')).not.toHaveClass(/film-live/, SLOW);
    await expect(still(page, '#hero')).toBeVisible();
    expect(errors).toEqual([]);
  });

  test('nothing in front of the 3D cuts a hole in it', async ({ page }) => {
    test.setTimeout(120_000);
    await page.setViewportSize({ width: 700, height: 460 });
    await live(page);
    await page.waitForTimeout(1500);
    await page.getByRole('button', { name: 'Pause the animation' }).click();
    const top = { x: 0, y: 0, width: 700, height: 230 };
    // On a slow machine the last moving frame still arrives after the pause: compare only once two pictures are the same.
    let before = await page.screenshot({ clip: top });
    await expect
      .poll(async () => {
        const last = before;
        await page.waitForTimeout(400);
        before = await page.screenshot({ clip: top });
        return before.equals(last);
      }, { timeout: 30_000 })
      .toBe(true);
    // An opaque block at the bottom of the window, which the fault mirrored onto the name at the top.
    await page.evaluate(() => {
      const e = document.createElement('div');
      e.style.cssText = 'position:fixed;left:30%;width:30%;bottom:0;height:180px;z-index:50;background:var(--ink);clip-path:inset(179px 0 0 0)';
      document.body.append(e);
    });
    await page.waitForTimeout(400);
    const after = await page.screenshot({ clip: top });
    const [a, b] = await Promise.all([before, after].map((p) => sharp(p).removeAlpha().raw().toBuffer()));
    let changed = 0;
    for (let i = 0; i < a.length; i += 3) if (Math.abs(a[i] - b[i]) > 40) changed++;
    expect(changed / (a.length / 3)).toBeLessThan(0.002);
    expect(await page.locator('.reel__canvas').evaluate((c: HTMLCanvasElement) => !!c.getContext('bitmaprenderer'))).toBe(true);
  });

  test('the sign on the website being built takes the visitor’s name as it is typed', async ({ page }) => {
    test.setTimeout(60_000);
    await page.setViewportSize({ width: 900, height: 500 });
    await live(page);
    await page.waitForTimeout(1500);
    const seat = page.locator('#hero .hero__seat');
    const before = await seat.screenshot();
    await page.getByLabel('Your business name').fill('Rosa');
    await page.waitForTimeout(4000);
    const rosa = await seat.screenshot();
    expect(rosa.equals(before)).toBe(false);
    expect(await colours(rosa)).toBeGreaterThan(12);
    // The typed letters are 3D: the same name in plain type stays out of sight
    await expect(page.locator('#hero [data-yours-flat]')).toBeHidden();
  });

  // Tapped, the sign is changed at once: the crane takes it off the page and sets down the next. (Once the crane never moved.)
  test('the crane lifts the sign off the website and sets one down again', async ({ page }) => {
    test.setTimeout(120_000);
    await page.setViewportSize({ width: 900, height: 500 });
    await live(page);
    const box = (await page.locator('#hero .hero__seat').boundingBox())!, { sign } = places.wide;
    // The sign's left edge, beside its letters: lime with the sign on the page, the page's cream while it is away. Blue tells them apart.
    const edge = { x: Math.round(box.x + (sign.x - sign.w * 0.46) * box.width), y: Math.round(box.y + sign.y * box.height), width: 2, height: 2 };
    const blue = async () => (await sharp(await page.screenshot({ clip: edge })).removeAlpha().raw().toBuffer())[2];
    await expect.poll(blue, SLOW).toBeLessThan(150);
    await page.waitForTimeout(3000); // the sign in the still picture has come down
    await page.mouse.click(box.x + sign.x * box.width, box.y + sign.y * box.height);
    await expect.poll(blue, { ...SLOW, intervals: [150] }).toBeGreaterThan(190);
    await expect.poll(blue, SLOW).toBeLessThan(150);
  });

  // 2 Jan 2027, on Mann's phone: "it is not smooth, the speed is lagging". Three things made it so, and each has its check here
  // (the fourth, a slow phone taken for one that saves its battery, is in tests/unit/pace.test.ts).
  test.describe('the crane moves evenly', () => {
    /** A clock that only moves when it is told to, and a count of the pictures drawn and what each was made of. */
    const clock = async (page: Page) => {
      await page.setViewportSize({ width: 260, height: 400 });
      await page.addInitScript(() => {
        let now = 1000, waiting: FrameRequestCallback[] = [];
        performance.now = () => now;
        window.requestAnimationFrame = (f) => waiting.push(f);
        const w = window as unknown as { tick: (ms: number) => void; drawn: number; steps: number; triangles: number };
        w.drawn = w.steps = w.triangles = 0;
        w.tick = (ms) => {
          now += ms;
          const run = waiting;
          waiting = [];
          for (const f of run) f(now);
        };
        const onto = ImageBitmapRenderingContext.prototype, gl = WebGL2RenderingContext.prototype, put = onto.transferFromImageBitmap, a = gl.drawArrays, e = gl.drawElements;
        onto.transferFromImageBitmap = function (b) { w.drawn++; return put.call(this, b); };
        gl.drawArrays = function (m, f, n) { w.steps++; w.triangles += n / 3; return a.call(this, m, f, n); };
        gl.drawElements = function (m, n, t, o) { w.steps++; w.triangles += n / 3; return e.call(this, m, n, t, o); };
        const id = setInterval(() => (document.documentElement?.classList.contains('film-live') ? clearInterval(id) : w.tick(16)), 16);
      });
      await page.goto('/?film=live');
      await page.waitForFunction(() => document.documentElement.classList.contains('film-live'), null, { timeout: 45_000, polling: 100 });
    };
    type Told = { tick: (ms: number) => void; drawn: number; steps: number; triangles: number };
    /** Lets `seconds` go by, at sixty frames a second: for each frame, was a picture drawn? While nothing moves, only every
     *  second one is, so an unbroken run is the crane at work. */
    const pass = (page: Page, seconds: number) => page.evaluate(async (s) => {
      const w = window as unknown as Told, out: boolean[] = [];
      for (let f = 0; f < s * 60; f++) {
        const was = w.drawn;
        w.tick(1000 / 60);
        out.push(w.drawn > was);
        if (!(f % 5)) await new Promise((r) => setTimeout(r));
      }
      return out;
    }, seconds);
    const ready = (page: Page) => page.locator('.world.is-ready').count();

    test('however long somebody only watches it, every frame of its work is drawn', async ({ page }) => {
      test.setTimeout(150_000);
      await clock(page);
      await expect.poll(async () => (await pass(page, 0.2), ready(page)), { timeout: 90_000 }).toBe(6);
      await pass(page, 10);
      // One whole change of sign takes 7.2 s, and the crane is at work for more than half of it
      const runs = (await pass(page, 7.4)).map((d) => (d ? 'x' : ' ')).join('').split(' ').map((r) => r.length);
      expect(Math.max(...runs) / 60, 'seconds without a frame missing').toBeGreaterThan(2.4);
    });

    test('nothing heavy is prepared while it moves: the other worlds wait until the sign is down', async ({ page }) => {
      test.setTimeout(120_000);
      await clock(page);
      // The first sign lands 0.3 s in, and the page under it answers for about a second more
      await pass(page, 0.5);
      await page.waitForTimeout(2000);
      expect(await ready(page), 'worlds ready while the sign comes down').toBe(1);
      await expect.poll(async () => (await pass(page, 0.2), ready(page)), { timeout: 90_000 }).toBe(6);
    });

    // 2 Jan 2027, the same day: "now it just show your salon". The crane waited for all five other worlds, 15 s here
    test('the sign changes within eight seconds, however slowly the other worlds come', async ({ page }) => {
      test.setTimeout(120_000);
      // Everything after the opening never arrives
      let opened = false;
      await page.route(/\/_astro\/[^/]+\.(bin|webp|avif)/, (r) => (opened && r.request().resourceType() === 'fetch' ? undefined : r.continue()));
      await clock(page);
      opened = true;
      await pass(page, 1.8);
      const runs = (await pass(page, 7)).map((d) => (d ? 'x' : ' ')).join('').split(' ').map((r) => r.length);
      expect(Math.max(...runs) / 60, 'seconds the crane was at work').toBeGreaterThan(2);
    });

    test('on a slow phone it rests no longer than on a quick one', async ({ page }) => {
      test.setTimeout(120_000);
      await clock(page);
      // Ten pictures a second. (Its moves take longer there, so that it never jumps.) The crane at work takes some forty drawing
      // steps more than at rest, because the shadows are drawn again
      const found = await page.evaluate(async () => {
        const w = window as unknown as Told;
        let rest = Infinity;
        for (let t = 0.1; t < 20; t += 0.1) {
          const was = w.steps;
          w.tick(100);
          const steps = w.steps - was;
          if (steps > rest + 20) return t;
          if (steps) rest = Math.min(rest, steps);
          await new Promise((r) => setTimeout(r, 100));
        }
        return 99;
      });
      expect(found, 'seconds until the next sign').toBeLessThan(6);
    });

    test('nor while the next world comes to the front and its words come up, for whoever scrolls on early', async ({ page }) => {
      test.setTimeout(120_000);
      // The third world and the rest arrive just as the visitor scrolls to the second
      const held: Route[] = [];
      let free = false;
      await page.route(/\/_astro\/(house|dryer)[^/]*\.bin/, (r) => (free ? r.continue() : void held.push(r)));
      await clock(page);
      await expect.poll(async () => (await pass(page, 0.2), ready(page)), { timeout: 60_000 }).toBe(2);
      await goTo(page, '#work');
      await pass(page, 0.2);
      free = true;
      await Promise.all(held.map((r) => r.continue()));
      await page.waitForTimeout(3500);
      expect(await ready(page), 'worlds ready while the second comes to the front').toBe(2);
      await expect.poll(async () => (await pass(page, 0.2), ready(page)), { timeout: 60_000 }).toBe(6);
    });

    test('a phone is not given up on while the other worlds are still on their way, and that is work of its own', async ({ page }) => {
      test.setTimeout(150_000);
      const held: Route[] = [];
      await page.route(/\/_astro\/(plane|house|dryer)[^/]*\.bin/, (r) => void held.push(r));
      await clock(page);
      // Ten pictures a second for two minutes and a half: far too slow, if it stayed like that
      const live = await page.evaluate(async () => {
        for (let n = 0; n < 1500; n++) {
          (window as unknown as Told).tick(100);
          if (!(n % 5)) await new Promise((r) => setTimeout(r));
          if (!document.documentElement.classList.contains('film-live')) return n;
        }
        return 'live';
      });
      expect(live, 'still live, or the picture at which it was given up').toBe('live');
      expect(held.length).toBeGreaterThan(0);
    });

    test('a frame of it is light enough for a phone', async ({ page }) => {
      test.setTimeout(90_000);
      await clock(page);
      const cost = async (s: number) => {
        await page.evaluate(() => Object.assign(window, { drawn: 0, steps: 0, triangles: 0 }));
        await pass(page, s);
        return page.evaluate(() => { const w = window as unknown as Told; return [w.triangles / w.drawn, w.steps / w.drawn]; });
      };
      // While the sign comes down. (It was 156,000 triangles in 109 steps; the 3D name was 22,000 in 29.)
      const [triangles, steps] = await cost(0.25);
      expect(triangles, 'triangles').toBeLessThan(70_000);
      expect(steps, 'drawing steps').toBeLessThan(95);
    });
  });

  // Going live on 1 Jan 2027: the question's bar goes, the opening has more room, and Mann's photo grew into it while the 3D
  // behind it stayed as it was, so he stood in front of the beam until the window changed size.
  for (const [w, h, shape] of [[1100, 620, 'wide'], [390, 700, 'tall']] as const)
    test(`answering the question about counting visits leaves Mann and the 3D in step, ${w} × ${h}`, async ({ page }) => {
      test.setTimeout(120_000);
      await page.setViewportSize({ width: w, height: h });
      await page.goto('http://127.0.0.1:4323/?film=live');
      await expect(page.locator('html')).toHaveClass(/film-live/, SLOW);
      const seat = page.locator('#hero .hero__seat'), small = (await seat.boundingBox())!, { sign } = places[shape];
      await page.waitForTimeout(3000);
      await page.getByRole('button', { name: /^No/ }).click();
      await expect.poll(async () => (await seat.boundingBox())!.height, SLOW).toBeGreaterThan(small.height + 20);
      // The foot of the sign's left edge, where the page now has it: lime (far more green than blue) only if the 3D has moved there as well
      const lime = async () => {
        const b = (await seat.boundingBox())!, clip = { x: Math.round(b.x + (sign.x - sign.w * 0.46) * b.width), y: Math.round(b.y + (sign.y + sign.h * 0.42) * b.height), width: 2, height: 2 };
        const [, green, blue] = await sharp(await page.screenshot({ clip })).removeAlpha().raw().toBuffer();
        return green - blue;
      };
      await expect.poll(lime, SLOW).toBeGreaterThan(80);
    });

  // He is an ordinary picture on the page, in front of the 3D: when the scene leans towards the hand, he leans with it, and on
  // the plain page he stands exactly where the picture has room for him (src/film/build.ts, `stand`).
  test('Mann stands on the website being built, and moves as it does', async ({ page }) => {
    test.setTimeout(60_000);
    await page.setViewportSize({ width: 900, height: 500 });
    await live(page);
    const me = page.locator('.hero__me'), at = () => me.evaluate((e) => new DOMMatrix(getComputedStyle(e).transform)).then((m) => [m.a, m.b, m.c, m.d, m.e, m.f]);
    const rest = await at();
    for (const [i, v] of [1, 0, 0, 1, 0, 0].entries()) expect(Math.abs(rest[i] - v), `${rest}`).toBeLessThan(i < 4 ? 0.01 : 1.5);
    await page.mouse.move(890, 300);
    // He leans a little (a hundredth counts as much as a pixel); he does not slide off or change size
    await expect.poll(async () => (await at()).reduce((t, v, i) => t + Math.abs(v - [1, 0, 0, 1, 0, 0][i]) * (i < 4 ? 100 : 1), 0), SLOW).toBeGreaterThan(1);
    const leaned = await at();
    for (const [i, v] of [1, 0, 0, 1, 0, 0].entries()) expect(Math.abs(leaned[i] - v), `${leaned}`).toBeLessThan(i < 4 ? 0.1 : 20);
  });

  test('the pause button stops the drawing and starts it again (WCAG 2.2.2)', async ({ page }) => {
    test.setTimeout(100_000);
    await page.setViewportSize({ width: 600, height: 460 });
    await live(page);
    // One button that says what it does next: its name changes, so there is no pressed state to contradict it.
    const pause = page.getByRole('button', { name: 'Pause the animation' });
    const play = page.getByRole('button', { name: 'Play the animation' });
    await expect(pause).toHaveCount(1);
    await expect(pause).toBeVisible();
    await pause.focus();
    await page.keyboard.press('Enter');
    await expect(play).toBeFocused();
    // Without a graphics card a picture of the page can take ten seconds while the other worlds are prepared (GitHub, 2 Jan 2027)
    let a = await page.screenshot();
    await expect
      .poll(async () => {
        const last = a;
        await page.waitForTimeout(500);
        a = await page.screenshot();
        return a.equals(last);
      }, { timeout: 60_000 })
      .toBe(true);
    await play.click();
    await expect(pause).toBeVisible();
  });

  test('the links and the fields over the 3D still work, and Back returns to the same place', async ({ page }) => {
    test.setTimeout(120_000);
    await page.setViewportSize({ width: 700, height: 460 });
    await live(page);
    await goTo(page, '#nest');
    await expect(page.locator('#nest')).toHaveClass(/is-ready/, { timeout: 45_000 });
    await wordsUp(page, '#nest');
    await page.locator('#nest').getByRole('link', { name: /See the project/ }).click();
    await expect(page).toHaveURL(/\/work\/nest-and-rest-cleaning\//);
    await page.goBack();
    await expect(page.locator('#nest h2')).toBeInViewport();
    await expect.poll(() => page.locator('#nest [data-in]').evaluate((e) => Math.abs(e.getBoundingClientRect().top)), SLOW).toBeLessThan(8);
  });

  test('an inner page opens live on its own thing, with its own pause button', async ({ page }) => {
    test.setTimeout(90_000);
    await page.setViewportSize({ width: 700, height: 500 });
    for (const [path, sel] of [['/services/web-design/', '.ph__box'], ['/contact/', '.fr__box']]) {
      await live(page, path);
      await expect(page.locator(sel)).toHaveClass(/is-ready/);
      await expect(page.locator(`${sel} .box__p`).first()).toBeHidden();
      await expect.poll(async () => colours(await page.locator(sel).screenshot()), { timeout: 15_000, message: path }).toBeGreaterThan(12);
      await expect(page.getByRole('button', { name: 'Pause the animation' })).toBeVisible();
    }
  });
});

const innerWidthOf = (page: Page) => page.viewportSize()!.width;

test.describe('Film: every page opens on something', () => {
  for (const [path, thing] of [
    ['/work/', 'sky'], ['/work/krish-consultancy/', 'sky'], ['/work/nest-and-rest-cleaning/', 'bubble'], ['/work/samp-hair-spa/', 'hair'], ['/about/', 'hi'], ['/websites-for-cleaning-companies/', 'bubble'], ['/websites-for-salons-and-spas/', 'hair'],
    ['/services/', 'SITE'], ['/services/web-design/', '$1,950'], ['/services/local-visibility/', '$650'], ['/services/website-care/', '$149'], ['/pricing/', '$1,950'], ['/contact/', 'HI'],
    ['/web-design-scarborough/', 'SCARBOROUGH'], ['/free-check/', 'FREE'], ['/start/', 'FIT?'], ['/no-such-page/', '404'],
  ])
    test(`${path} opens on “${thing}”, with its H1 on the first screen`, async ({ page }) => {
      await page.goto(path);
      const first = page.locator('main :is([data-world], [data-box])').first();
      expect(await first.evaluate((e: HTMLElement) => e.dataset.world ?? e.dataset.say)).toBe(thing);
      // It is there, and the browser counts it as at least the width it is shown at (a srcset picture's own width is its `sizes`)
      const [own, shown] = await first.locator('picture img').first().evaluate((i: HTMLImageElement) => i.decode().then(() => [i.naturalWidth, i.getBoundingClientRect().width]));
      expect(own).toBeGreaterThan(200);
      expect(own).toBeGreaterThan(Math.min(shown, innerWidthOf(page)) * 0.95);
      await expect(page.locator('h1')).toBeInViewport({ ratio: 1 });
    });

  test('on a short laptop the whole left column shows: the words, the letters and what is under them', async ({ page }) => {
    await page.setViewportSize({ width: 1366, height: 650 });
    for (const [path, side] of [['/services/', '.sv__say'], ['/contact/', '.fr__say'], ['/start/', '.fr__say'], ['/free-check/', '.fr__say'], ['/pricing/', '.prices__box']]) {
      await page.goto(path);
      const low = await page.locator(side).evaluate((e) => Math.max(...[e, ...e.children].map((q) => q.getBoundingClientRect().bottom)));
      expect(low, path).toBeLessThanOrEqual(650);
    }
  });

  test('a price in 3D is always the price said in words beside it', async ({ page }) => {
    for (const path of ['/services/web-design/', '/services/local-visibility/', '/services/enquiry-follow-up/', '/services/website-care/']) {
      await page.goto(path);
      const big = (await page.locator('.ph__box').getAttribute('data-say'))!;
      await expect(page.locator('main .go-row [data-price]'), path).toContainText(big);
    }
    // On the price lists it follows the row you open.
    for (const path of ['/', '/pricing/']) {
      await page.goto(`${path}?film=still`);
      const rows = page.locator('#list > details'), n = await rows.count();
      for (const row of await rows.all()) await expect(row.locator('[data-price]').first(), path).toContainText((await row.getAttribute('data-shape'))!);
      const care = rows.nth(n - 1), shown = page.locator('main [data-still-for]:not([hidden])');
      await expect(shown).toHaveAttribute('data-still-for', '$1,950');
      await expect(async () => {
        await care.evaluate((d: HTMLDetailsElement) => (d.open = false));
        await care.locator('> summary').click();
        await expect(shown).toHaveAttribute('data-still-for', '$149', { timeout: 300 });
      }).toPass();
      await expect(shown).toHaveCount(1);
      await expect(shown.locator('img')).toBeVisible();
    }
  });

  test('on /pricing/ the 3D price stays in view beside a long list', async ({ page }) => {
    await page.setViewportSize({ width: 1440, height: 900 });
    await page.goto('/pricing/?film=still');
    await page.locator('#list .fine > summary').first().click();
    await page.locator('#list > details').nth(2).evaluate((e) => scrollTo({ top: e.getBoundingClientRect().top + scrollY - 200, behavior: 'instant' }));
    await expect(page.locator('.prices__box')).toBeInViewport({ ratio: 0.95 });
  });

  test('settling for the pictures never pulls back a scroll that has begun', async ({ page }) => {
    await page.setViewportSize({ width: 1440, height: 900 });
    await page.goto('/');
    // Scrolling when the page decides (it has no 3D here): a little way out of the opening, and on its way to the next section
    await page.evaluate(() => scrollTo({ top: 120, behavior: 'instant' }));
    await expect(page.locator('html')).not.toHaveClass(/film-on/);
    expect(await page.evaluate(() => scrollY)).toBe(120);
  });

  test('About describes Mann’s portrait in words; the other pictures are decoration', async ({ page }) => {
    await page.goto('/about/');
    await expect(page.locator('#top .still img')).toHaveAttribute('alt', /Mann Patel/);
    await page.goto('/');
    await expect(page.locator('#me .still img')).toHaveAttribute('alt', /Mann Patel/);
    for (const id of ROOMS.slice(0, -1)) await expect(page.locator(`#${id} .still`).first(), id).toHaveAttribute('aria-hidden', 'true');
    await page.goto('/pricing/');
    await expect(page.locator('[data-box] picture').first()).toHaveAttribute('aria-hidden', 'true');
  });
});

test.describe('Film: the folded answers', () => {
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

test('every picture a page asks for is there, and every price a row can show has one', () => {
  const walk = (dir: string): string[] => readdirSync(dir, { withFileTypes: true }).flatMap((e) => (e.isDirectory() ? walk(`${dir}/${e.name}`) : e.name.endsWith('.html') ? [`${dir}/${e.name}`] : []));
  const files = new Set<string>(), missing: string[] = [];
  let things = 0;
  for (const f of walk('dist/client')) {
    const html = readFileSync(f, 'utf8'), all = (re: RegExp) => [...html.matchAll(re)].map((m) => m[1]);
    things += all(/data-(?:world|box)="([^"]+)"/g).length;
    for (const m of html.matchAll(/\/_astro\/[\w.-]+\.(?:avif|webp)/g)) files.add(m[0]);
    const can = new Set(all(/data-still-for="([^"]+)"/g));
    for (const price of all(/data-shape="(\$[^"]+)"/g)) if (!can.has(price)) missing.push(`${f}: ${price}`);
  }
  for (const f of files) if (!existsSync(`dist/client${f}`)) missing.push(f);
  expect(things).toBeGreaterThan(25);
  expect(files.size).toBeGreaterThan(80);
  expect(missing).toEqual([]);
});
