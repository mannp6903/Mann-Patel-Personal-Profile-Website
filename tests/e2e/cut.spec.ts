import { test, expect, type Page } from '@playwright/test';
import sharp from 'sharp';

// "Cut" (21 Dec 2026, docs/44-cut.md): the brief's own checks. Home answers who, what, why trust, what I've built and how
// to reach me in at most 95 visible words; the featured project is on the first screen; the Krish switch is a pair of
// toggle buttons with one short, reversible lime wipe; the five services carry one order and one set of names; more than
// one need travels from /start/ to the recap; nothing here is ever really sent (every POST is intercepted).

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

test.describe('Cut: Home', () => {
  test('one H1, in the brief’s words, with only “booking easy.” in the serif italic', async ({ page }) => {
    await page.goto('/');
    await expect(page.locator('h1')).toHaveCount(1);
    await expect(page.locator('h1')).toHaveText('I build websites that make booking easy.');
    const em = page.locator('h1 .em');
    await expect(em).toHaveText('booking easy.');
    expect(await em.evaluate((e) => getComputedStyle(e).fontStyle)).toBe('italic');
    // Nothing else on the page is set in the serif.
    const serif = await page.evaluate(() =>
      [...document.querySelectorAll('body *')]
        .filter((e) => e.closest('h1 .em') === null && /Newsreader/.test(getComputedStyle(e).fontFamily) && e.textContent?.trim())
        .map((e) => e.className || e.tagName),
    );
    expect(serif).toEqual([]);
    // The name appears once in the opening: the wordmark is the home link, and there is no header logo on Home.
    await expect(page.locator('[data-home-name]')).toHaveCount(1);
    await expect(page.locator('#hero')).not.toContainText('Mann Patel');
  });

  for (const [w, h] of [
    [390, 844],
    [1440, 900],
  ] as const)
    test(`at most 95 visible words at ${w} × ${h}`, async ({ page }) => {
      await page.setViewportSize({ width: w, height: h });
      await page.goto('/');
      const words = await visibleWords(page);
      expect(words.length, words.join(' ')).toBeLessThanOrEqual(95);
      // The five answers are all there: who, what, why trust, what I've built, how to reach me.
      for (const text of ['web designer', 'make booking easy', 'You own the site', 'Krish Consultancy', 'free website check'])
        await expect(page.locator('main')).toContainText(text);
    });

  test('390 × 844: the featured project’s title is on the first screen, and so is a way to get in touch', async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 844 });
    await page.goto('/');
    const title = await page.locator('#kx-title').boundingBox();
    expect(title).not.toBeNull();
    expect(title!.y + title!.height).toBeLessThanOrEqual(844);
    const cta = await page.locator('[data-hero-cta]').boundingBox();
    expect(cta!.y + cta!.height).toBeLessThanOrEqual(844);
  });

  test('1440 × 900: the first project (title and image) starts on the first screen', async ({ page }) => {
    await page.setViewportSize({ width: 1440, height: 900 });
    await page.goto('/');
    for (const sel of ['#kx-title', '[data-kx-frame]']) {
      const box = await page.locator(sel).boundingBox();
      expect(box!.y, sel).toBeLessThan(900);
    }
  });

  test('the five services, in the brief’s order, each with one destination', async ({ page }) => {
    await page.goto('/');
    await expect(page.locator('#what .sv__name')).toHaveText([
      'Website Design & Redesign',
      'Websites That Book Appointments',
      'AEO, GEO & SEO',
      'ChatGPT & Google Business Profiles',
      'AI Receptionist',
    ]);
    await expect(page.locator('#what .sv__a[data-service="ai-receptionist"]')).toContainText('Pilot');
  });
});

test.describe('Cut: the Krish switch', () => {
  test('a labelled pair of toggle buttons; the title is a separate link', async ({ page }) => {
    await page.goto('/');
    const views = page.locator('[data-kx-views]');
    await expect(views).toHaveAttribute('role', 'group');
    const site = page.getByRole('button', { name: 'Website', exact: true });
    const quote = page.getByRole('button', { name: 'Quote form', exact: true });
    await expect(site).toHaveAttribute('aria-pressed', 'true');
    await expect(quote).toHaveAttribute('aria-pressed', 'false');
    await expect(page.locator('#kx-title a')).toHaveAttribute('href', '/work/krish-consultancy/');
    // The no-JS stand-ins are gone once the buttons work.
    await expect(views.locator('[data-kx-static]').first()).toBeHidden();
    await quote.click();
    await expect(quote).toHaveAttribute('aria-pressed', 'true');
    await expect(site).toHaveAttribute('aria-pressed', 'false');
    await expect(page.locator('[data-kx-layer="quote"] img').first()).toBeVisible();
    await site.click();
    await expect(site).toHaveAttribute('aria-pressed', 'true');
  });

  test('the quote view fills its frame to the bottom edge, with no white strip', async ({ page }) => {
    // The capture's last rows are the white start of the next section on Krish's page; the frame must crop them out.
    for (const width of [640, 1024, 1440, 1920]) {
      await page.setViewportSize({ width, height: 900 });
      await page.goto('/');
      const frame = page.locator('[data-kx-frame]');
      await frame.evaluate((f) => f.scrollIntoView({ block: 'end' }));
      const quote = page.getByRole('button', { name: 'Quote form', exact: true });
      await quote.click();
      await expect(quote).toHaveAttribute('aria-pressed', 'true');
      await page.waitForFunction(() => {
        const img = document.querySelector<HTMLImageElement>('[data-kx-layer="quote"] .kx__shot img');
        return img?.complete && img.naturalWidth > 0;
      });
      await page.waitForTimeout(600);
      const { data, info } = await sharp(await frame.screenshot()).removeAlpha().raw().toBuffer({ resolveWithObject: true });
      // A row 4px up from the bottom edge (clear of the outline): Krish's night blue all the way across.
      const row = info.height - 5;
      let light = 0;
      for (let x = 4; x < info.width - 4; x++) {
        const i = (row * info.width + x) * info.channels;
        if (Math.min(data[i], data[i + 1], data[i + 2]) > 200) light++;
      }
      expect(light / info.width, `light pixels along the bottom of the quote view at ${width}px`).toBeLessThan(0.02);
    }
  });

  test('works from the keyboard (Enter and Space) and by touch', async ({ browser }) => {
    const context = await browser.newContext({ viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true });
    const page = await context.newPage();
    await page.goto('/');
    const quote = page.getByRole('button', { name: 'Quote form', exact: true });
    const site = page.getByRole('button', { name: 'Website', exact: true });
    await quote.tap();
    await expect(quote).toHaveAttribute('aria-pressed', 'true');
    await site.focus();
    await page.keyboard.press('Enter');
    await expect(site).toHaveAttribute('aria-pressed', 'true');
    await quote.focus();
    await page.keyboard.press('Space');
    await expect(quote).toHaveAttribute('aria-pressed', 'true');
    // Each control is a full tap target.
    for (const b of [site, quote]) expect((await b.boundingBox())!.height).toBeGreaterThanOrEqual(44);
    await context.close();
  });

  test('the wipe lasts 280–420ms each way, and crosses the media only', async ({ page }) => {
    await page.setViewportSize({ width: 1440, height: 900 });
    await page.goto('/');
    await page.locator('[data-kx-views]').hover();
    await page.waitForFunction(() => [...document.querySelectorAll('[data-kx-layer="quote"] img')].some((i) => (i as HTMLImageElement).complete && (i as HTMLImageElement).naturalWidth));
    for (const name of ['Quote form', 'Website']) {
      await page.evaluate(() => {
        const q = document.querySelector('[data-kx-layer="quote"]') as HTMLElement;
        const w = window as unknown as { __kx: number[] };
        w.__kx = [];
        new MutationObserver(() => w.__kx.push(performance.now())).observe(q, { attributes: true, attributeFilter: ['style'] });
      });
      await page.getByRole('button', { name, exact: true }).click();
      await page.waitForTimeout(800);
      const times = await page.evaluate(() => (window as unknown as { __kx: number[] }).__kx);
      expect(times.length, name).toBeGreaterThan(5);
      const span = times.at(-1)! - times[0];
      expect(span, name).toBeGreaterThanOrEqual(280 - 40);
      expect(span, name).toBeLessThanOrEqual(420 + 40);
    }
    // The lime edge lives inside the frame, which clips it.
    expect(await page.locator('[data-kx-frame]').evaluate((f) => getComputedStyle(f).overflow)).toBe('hidden');
    await expect(page.locator('[data-kx-frame] [data-kx-edge]')).toHaveCount(1);
  });

  test('the quote form’s images wait for intent: they ship inside a <template>', async ({ request }) => {
    const html = await (await request.get('/')).text();
    const layer = html.slice(html.indexOf('data-kx-layer="quote"'));
    expect(layer.indexOf('<template')).toBeGreaterThan(-1);
    expect(layer.indexOf('<template')).toBeLessThan(layer.indexOf('<img'));
  });

  test('reduced motion: the views swap at once', async ({ browser }) => {
    const context = await browser.newContext({ reducedMotion: 'reduce', viewport: { width: 1440, height: 900 } });
    const page = await context.newPage();
    await page.goto('/');
    await page.evaluate(() => {
      const q = document.querySelector('[data-kx-layer="quote"]') as HTMLElement;
      const w = window as unknown as { __kx: number };
      w.__kx = 0;
      new MutationObserver(() => w.__kx++).observe(q, { attributes: true, attributeFilter: ['style'] });
    });
    await page.getByRole('button', { name: 'Quote form', exact: true }).click();
    await expect(page.locator('[data-kx-layer="quote"] img').first()).toBeVisible();
    await page.waitForTimeout(500);
    expect(await page.evaluate(() => (window as unknown as { __kx: number }).__kx)).toBeLessThanOrEqual(2);
    await context.close();
  });

  test('without JavaScript: the landing page and a plain link, never a dead control', async ({ browser }) => {
    const context = await browser.newContext({ javaScriptEnabled: false });
    const page = await context.newPage();
    await page.goto('/');
    await expect(page.locator('[data-kx-btn]').first()).toBeHidden();
    await expect(page.locator('a[data-kx-static]')).toHaveAttribute('href', '/work/krish-consultancy/#quote');
    await expect(page.locator('[data-kx-layer="site"] img')).toBeVisible();
    await context.close();
  });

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
  test('the website and the booking website sit side by side wide, and stack on a phone', async ({ page }) => {
    await page.setViewportSize({ width: 1440, height: 900 });
    await page.goto('/pricing/');
    const a = (await page.locator('#pkg-website-launch').boundingBox())!;
    const b = (await page.locator('#pkg-website-enquiry').boundingBox())!;
    expect(Math.abs(a.y - b.y)).toBeLessThan(2);
    expect(b.x).toBeGreaterThan(a.x + a.width - 1);
    await page.setViewportSize({ width: 390, height: 844 });
    await page.reload();
    const c = (await page.locator('#pkg-website-launch').boundingBox())!;
    const d = (await page.locator('#pkg-website-enquiry').boundingBox())!;
    expect(d.y).toBeGreaterThan(c.y + c.height - 1);
  });
});
