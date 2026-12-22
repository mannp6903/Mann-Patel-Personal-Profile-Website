/**
 * Takes the still picture of every scene from the live engine itself (src/pieces), so a still is always the frame the 3D
 * would show. Used for the first paint, reduced motion, older devices and no JavaScript.
 *   node tools/pieces/stills.mjs ['scene scene …'] [wide|tall|strip|crop]      needs Chromium (Playwright); a second a frame
 */
import http from 'node:http';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { createRequire } from 'node:module';
import { chromium } from 'playwright';
import sharp from 'sharp';

const root = fileURLToPath(new URL('../../', import.meta.url));
const esbuild = createRequire(createRequire(root + 'x.js').resolve('vite'))('esbuild');
const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'pieces-'));
fs.writeFileSync(
  path.join(tmp, 'b.ts'),
  `import { World } from '${root}src/pieces/world'; import { scenes, stillAt, fileName } from '${root}src/pieces/scenes'; import { packages, priceLabel } from '${root}src/data/packages';
   const a = '/pics/', set = (k) => ['krish', 'nest', 'samp'].map((n) => a + n + '-' + k + '.webp');
   const prices = packages.filter((p) => p.price.amount !== null).map((p) => '$' + p.price.amount.toLocaleString('en-CA'));
   Object.assign(window, { names: [...Object.keys(scenes), ...new Set(prices)].map((n) => [n, fileName(n)]),
     open: async (w, h, dpr, tall) => { await document.fonts.load('800 40px Geist'); const W = new World(document.querySelector('canvas'), { wide: set('wide'), tall: set('tall'), face: a + 'face.webp' }, 3, !!tall); await W.ready(); await W.pictures(); W.grain = 0; W.look.tall = tall; W.resize(w, h, dpr); window.W = W; },
     shoot: (n) => { const L = W.look; L.a = L.b = n; L.t = 0; L.at = [0.5, 0.5]; W.render(stillAt(n)); } });`,
);
await esbuild.build({ entryPoints: [path.join(tmp, 'b.ts')], bundle: true, outfile: path.join(tmp, 'b.js'), format: 'iife', target: 'es2022' });
const server = http.createServer((q, r) => {
  const u = q.url.split('?')[0];
  if (u === '/') return r.writeHead(200, { 'content-type': 'text/html' }).end("<!doctype html><style>@font-face{font-family:Geist;font-weight:100 900;src:url(/font)}body{margin:0;background:#000}canvas{display:block}</style><canvas></canvas><script src='b.js'></script>");
  const f = u.startsWith('/pics/') ? `${root}src/assets/pieces${u}` : u === '/font' ? `${root}public/fonts/geist-sans-wght.sub.woff2` : path.join(tmp, path.basename(u));
  fs.readFile(f, (e, d) => (e ? r.writeHead(404).end() : r.writeHead(200).end(d)));
});
await new Promise((r) => server.listen(0, '127.0.0.1', r));
const only = process.argv[2]?.split(' '), shape = process.argv[3];
const out = `${root}src/assets/pieces/stills`;
fs.mkdirSync(out, { recursive: true });
/** Final sizes, encoded here once and committed, so a site build has nothing to encode (Still.astro picks one). */
const sizes = { wide: [960, 1440, 1920], tall: [480, 736, 840], strip: [1280, 1920, 2560], crop: [560, 840] };
/** A phone's pictures come first on a slow connection, so they are packed tighter than the wide ones. Mann's face gets
 *  more. The flat rooms want 4:4:4, or lime bleeds round the black bricks. */
const pack = (n, kind) => ({ quality: (kind === 'tall' ? 42 : 52) + (n === 'face' ? 10 : 0), effort: 4, chromaSubsampling: kind === 'tall' ? '4:2:0' : '4:4:4' });
const encode = async (png, n, kind) => {
  for (const w of sizes[kind]) await sharp(png).resize({ width: w }).avif(pack(n, kind)).toFile(`${out}/${n}-${kind}-${w}.avif`);
  if (kind === 'wide' || kind === 'strip') await sharp(png).resize({ width: 1280 }).webp({ quality: 76 }).toFile(`${out}/${n}.webp`);
};
const jobs = [];
const browser = await chromium.launch({ executablePath: fs.existsSync('/opt/pw-browsers/chromium') ? '/opt/pw-browsers/chromium' : undefined, args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
try {
  for (const [kind, w, h, dpr, tall] of [['wide', 1200, 750, 1.6, 0], ['tall', 420, 840, 2, 1], ['strip', 1280, 400, 2, 0], ['crop', 420, 400, 2, 1]]) {
    if (shape && shape !== kind) continue;
    const page = await browser.newPage({ viewport: { width: w, height: h }, deviceScaleFactor: dpr });
    page.on('pageerror', (e) => console.error(e.message));
    page.on('console', (m) => m.type() === 'warning' && !/GPU stall/.test(m.text()) && console.warn(m.text()));
    await page.goto(`http://127.0.0.1:${server.address().port}/`);
    // The foot of the page has its own two shapes; every other scene has the two of a window
    const names = (await page.evaluate(() => window.names)).filter(([n]) => (!only || only.includes(n)) && (n === 'foot') === (kind === 'strip' || kind === 'crop'));
    if (names.length) await page.evaluate(async ([w, h, d, t]) => { await window.open(w, h, d, t); const c = document.querySelector('canvas'); c.style.width = `${w}px`; c.style.height = `${h}px`; }, [w, h, dpr, tall]);
    for (const [n, f] of names) {
      const data = await page.evaluate((n) => (window.shoot(n), document.querySelector('canvas').toDataURL('image/png')), n);
      jobs.push(encode(Buffer.from(data.split(',')[1], 'base64'), f, kind));
    }
    await page.close();
  }
} finally {
  await Promise.all(jobs);
  await browser.close();
  server.close();
  fs.rmSync(tmp, { recursive: true, force: true });
}
console.log(fs.readdirSync(out).length, 'stills in', path.relative(root, out));
