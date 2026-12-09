// Cuts the stacked MΛNN / PΛTEL letters out of public/favicon.svg (the artwork of public/brand/mann-patel-logo.png,
// without its dark rounded tile) and saves two transparent PNGs of the same size:
//   logo/mann-patel-mark.png         every letter: the shape the liquid metal fills
//   logo/mann-patel-mark-accent.png  the two Λ's only (the favicon's lime path), grown by a few px: where the
//                                    exporter swaps in the lime metal, as the site's wordmark colours its Λ's
// Liquid metal reads the logo's shape from its alpha channel, so the tile has to go: left in, it would turn into one
// metal square. The letters are drawn black, which liquid.paper.design also accepts (it treats white as background).
// Run: npm run logo   (again whenever the favicon changes)
import { writeFile, readFile } from 'node:fs/promises';
import { launchChromium } from './lib/browser.mjs';

const WIDTH = 2400; // px; the shader samples it with mipmaps, so big is fine
const PAD = 0.08; // empty margin on every side, as a share of the letters' height
const ACCENT_GROW = 10; // px at WIDTH: the accent mask covers the Λ's antialiased edges with room to spare
const LIME = '#d4f84a'; // --signal in src/styles/tokens.css: the fill of the Λ path in the favicon

const favicon = await readFile(new URL('../../public/favicon.svg', import.meta.url), 'utf8');
const paths = [...favicon.matchAll(/<path\b([^>]*)>/g)].map(([, attrs]) => ({
  d: attrs.match(/\sd="([^"]+)"/)?.[1],
  accent: (attrs.match(/\sfill="([^"]+)"/)?.[1] ?? '').toLowerCase() === LIME,
}));
if (!paths.some((p) => p.d)) throw new Error('No <path d="…"> found in public/favicon.svg');
if (!paths.some((p) => p.accent)) throw new Error(`No path filled ${LIME} (the Λ's) in public/favicon.svg`);

const browser = await launchChromium();
const page = await browser.newPage();
await page.setContent('<!doctype html><body style="margin:0;background:transparent"></body>');
const box = await page.evaluate(
  ({ paths, WIDTH, PAD, ACCENT_GROW }) => {
    const ns = 'http://www.w3.org/2000/svg';
    const make = (id, pick, grow) => {
      const svg = document.createElementNS(ns, 'svg');
      svg.id = id;
      svg.setAttribute('viewBox', '0 0 512 512');
      for (const p of paths.filter(pick)) {
        const el = document.createElementNS(ns, 'path');
        el.setAttribute('d', p.d);
        el.setAttribute('fill', '#000');
        if (grow) {
          el.setAttribute('stroke', '#000');
          el.setAttribute('stroke-linejoin', 'round');
          el.dataset.grow = '';
        }
        svg.append(el);
      }
      document.body.append(svg);
      return svg;
    };
    const mark = make('mark', () => true, false);
    const accent = make('accent', (p) => p.accent, true);
    const b = mark.getBBox(); // the letters only: the tile was a <rect>, which we never copied
    const pad = b.height * PAD;
    const vb = { x: b.x - pad, y: b.y - pad, w: b.width + 2 * pad, h: b.height + 2 * pad };
    const height = Math.round((WIDTH * vb.h) / vb.w);
    for (const svg of [mark, accent]) {
      svg.setAttribute('viewBox', `${vb.x} ${vb.y} ${vb.w} ${vb.h}`);
      svg.setAttribute('width', String(WIDTH));
      svg.setAttribute('height', String(height));
      svg.style.display = 'block';
    }
    // stroke-width is in viewBox units: 2 × ACCENT_GROW px at WIDTH
    for (const el of accent.querySelectorAll('[data-grow]')) el.setAttribute('stroke-width', String((2 * ACCENT_GROW * vb.w) / WIDTH));
    return { width: WIDTH, height };
  },
  { paths, WIDTH, PAD, ACCENT_GROW },
);
await page.setViewportSize(box);
for (const [id, file] of [
  ['mark', 'mann-patel-mark.png'],
  ['accent', 'mann-patel-mark-accent.png'],
]) {
  await page.evaluate((id) => document.querySelectorAll('svg').forEach((s) => (s.style.display = s.id === id ? 'block' : 'none')), id);
  await writeFile(new URL(`./logo/${file}`, import.meta.url), await page.locator(`#${id}`).screenshot({ omitBackground: true }));
  console.log(`Saved logo/${file} (${box.width} × ${box.height}, transparent)`);
}
await browser.close();
