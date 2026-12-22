/**
 * Renders the still pictures of every camera stop from the live engine itself (src/street), so a still is always the
 * frame the 3D street would show. Used for the first paint, reduced motion, older devices and no JavaScript.
 *   node tools/street/stills.mjs [shot,shot…] [wide|tall|strip|crop]      needs Chromium (Playwright); a second a frame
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
const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'street-'));
fs.writeFileSync(
  path.join(tmp, 'b.ts'),
  `import { World } from '${root}src/street/world'; import { shots, between } from '${root}src/street/shots';
   const a = '/assets/';
   Object.assign(window, { shots, open: async (w, h, dpr) => { const c = document.querySelector('canvas'); const W = new World(c, { bin: a + 'street.bin', json: a + 'street.json', ground: a + 'ground.webp', krish: a + 'krish.webp', nest: a + 'nest.webp', samp: a + 'samp.webp', portrait: a + 'portrait.webp', neonFont: '/fonts/tilt-neon.sub.woff2' }, 3); await W.load(); W.grain = 0; W.resize(w, h, dpr); window.W = W; },
     shoot: (n, tall) => { const s = shots[n]; between(W.look, s, s, 0, tall); W.look.lease = n === 'morning' ? 0 : 1; W.look.neonOn = n === 'morning' ? 1 : 0; W.look.flip = n === 'morning' ? 1 : 0; W.look.thing = s.thing ?? -1; if (n === 'whole') W.look.mood = { ...W.look.mood, fogD: 0.0022 }; for (let i = 0; i < 6; i++) W.render(12 + i / 20, 0.5); } });`,
);
await esbuild.build({ entryPoints: [path.join(tmp, 'b.ts')], bundle: true, outfile: path.join(tmp, 'b.js'), format: 'iife', target: 'es2022' });
const types = { '.html': 'text/html', '.js': 'text/javascript', '.json': 'application/json', '.webp': 'image/webp', '.woff2': 'font/woff2' };
const server = http.createServer((q, r) => {
  const u = q.url.split('?')[0];
  if (u === '/') return r.writeHead(200, { 'content-type': 'text/html' }).end('<!doctype html><style>body{margin:0}canvas{display:block}</style><canvas></canvas><script src="b.js"></script>');
  const f = u.startsWith('/assets/') ? `${root}src/assets/street/${u.slice(8)}` : u.startsWith('/fonts/') ? `${root}public${u}` : path.join(tmp, path.basename(u));
  fs.readFile(f, (e, d) => (e ? r.writeHead(404).end() : r.writeHead(200, { 'content-type': types[path.extname(f)] ?? 'application/octet-stream' }).end(d)));
});
await new Promise((r) => server.listen(0, '127.0.0.1', r));
const only = process.argv[2]?.split(','), shape = process.argv[3];
const out = `${root}src/assets/street/stills`;
fs.mkdirSync(out, { recursive: true });
/** Final sizes, encoded here once and committed, so a site build has nothing to encode (Still.astro picks one). */
const sizes = { wide: [960, 1440, 1920], tall: [480, 736, 840], strip: [1280, 1920, 2560], crop: [560, 840] };
/** A phone's pictures come first on a slow connection, so they are packed tighter than the wide ones: about half the
 *  weight, and the same to the eye enlarged three times (compared side by side, 22 Dec 2026). Mann's face gets more. */
const pack = (n, kind) => (kind === 'tall' ? { quality: n === 'who' ? 50 : 40, effort: 6, chromaSubsampling: '4:2:0' } : { quality: 56, effort: 3 });
const encode = async (png, n, kind) => {
  for (const w of sizes[kind]) await sharp(png).resize({ width: w }).avif(pack(n, kind)).toFile(`${out}/${n}-${kind}-${w}.avif`);
  if (kind === 'wide' || kind === 'strip') await sharp(png).resize({ width: 1280 }).webp({ quality: 74 }).toFile(`${out}/${n}.webp`);
};
const jobs = [];
const all = only ?? [...fs.readFileSync(`${root}src/street/shots.ts`, 'utf8').matchAll(/^  (\w+): \{$|(thing\d): thing\(/gm)].map((m) => m[1] ?? m[2]).filter((n) => !['wide', 'tall'].includes(n));
const browser = await chromium.launch({ executablePath: fs.existsSync('/opt/pw-browsers/chromium') ? '/opt/pw-browsers/chromium' : undefined, args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
try {
  for (const [kind, w, h, dpr, tall] of [['wide', 1200, 750, 1.6, 0], ['tall', 420, 840, 2, 1], ['strip', 1280, 500, 2, 0], ['crop', 420, 460, 2, 1]]) {
    // "whole" is the footer's panorama and has its own shapes; every other shot has the two of a window
    const names = all.filter((n) => (n === 'whole') === (kind === 'strip' || kind === 'crop'));
    if (!names.length || (shape && shape !== kind)) continue;
    const page = await browser.newPage({ viewport: { width: w, height: h }, deviceScaleFactor: dpr });
    page.on('pageerror', (e) => console.error(e.message));
    await page.goto(`http://127.0.0.1:${server.address().port}/`);
    await page.evaluate(async ([w, h, d]) => { await window.open(w, h, d); const c = document.querySelector('canvas'); c.style.width = `${w}px`; c.style.height = `${h}px`; }, [w, h, dpr]);
    for (const n of names) {
      await page.evaluate(([n, t]) => window.shoot(n, t), [n, tall]);
      jobs.push(encode(await page.locator('canvas').screenshot(), n, kind));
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
