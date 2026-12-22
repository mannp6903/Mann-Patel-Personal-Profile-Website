/**
 * Takes the still picture of every shape from the live engine itself (src/pieces), on a clear ground, so a still is always
 * what the 3D would show. They are the first paint, and the whole picture for reduced motion, older devices and no
 * JavaScript. src/assets/pieces/stills.json says how each is cut, so Spot.astro can put it exactly where the bricks land.
 *   node tools/pieces/stills.mjs ['name@lime' '$1,950@cream' …]      needs Chromium (Playwright); a second a picture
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
/** Every spot on the site that isn't a project's screen (Spot.astro says so if one is missing). */
const list = JSON.parse(fs.readFileSync(`${root}tools/pieces/stills.list.json`, 'utf8'));
const only = process.argv.slice(2), ids = only.length ? only : list;
const esbuild = createRequire(createRequire(root + 'x.js').resolve('vite'))('esbuild');
const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'pieces-'));
fs.writeFileSync(
  path.join(tmp, 'b.ts'),
  `import { World } from '${root}src/pieces/world'; import { fileName } from '${root}src/pieces/scenes'; import { LETTERS } from '${root}src/pieces/shapes';
   const a = '/pics/', set = (k) => ['krish', 'nest', 'samp'].map((n) => a + n + '-' + k + '.webp');
   Object.assign(window, {
     file: (id) => { const i = id.lastIndexOf('@'); return fileName(id.slice(0, i)) + '-' + id.slice(i + 1); },
     open: async (tall) => { await document.fonts.load(LETTERS); const W = new World(document.querySelector('canvas'), { wide: set('wide'), tall: set('tall'), face: a + 'face.webp' }, 3, tall); await W.ready(); await W.pictures(); window.W = W; },
     /* The shape tight in a box w wide, with room round it for its shadow. */
     shoot: (id, w, air) => { const r = window.W.ratio(id), h = w / r, W = Math.round(w + air * 2), H = Math.round(h + air * 2); window.W.resize(W, H, 1); window.W.still(id, { x: air, y: air, w, h }); return { r, h, png: document.querySelector('canvas').toDataURL('image/png') }; } });`,
);
await esbuild.build({ entryPoints: [path.join(tmp, 'b.ts')], bundle: true, outfile: path.join(tmp, 'b.js'), format: 'iife', target: 'es2022' });
const server = http.createServer((q, r) => {
  const u = q.url.split('?')[0];
  if (u === '/') return r.writeHead(200, { 'content-type': 'text/html' }).end("<!doctype html><style>@font-face{font-family:Anybody;font-weight:600;src:url(/font)}body{margin:0}canvas{display:block}</style><canvas></canvas><script src='b.js'></script>");
  const f = u.startsWith('/pics/') ? `${root}src/assets/pieces${u}` : u === '/font' ? `${root}public/fonts/anybody-heavy.woff2` : path.join(tmp, path.basename(u));
  fs.readFile(f, (e, d) => (e ? r.writeHead(404).end() : r.writeHead(200).end(d)));
});
await new Promise((r) => server.listen(0, '127.0.0.1', r));
const out = `${root}src/assets/pieces/stills`, json = `${root}src/assets/pieces/stills.json`;
fs.mkdirSync(out, { recursive: true });
const cuts = fs.existsSync(json) ? JSON.parse(fs.readFileSync(json, 'utf8')) : {};
const sizes = { wide: [720, 1200, 1800], tall: [480, 840] };
const plain = { wide: 1200, tall: 480 };
const round = (n) => Math.round(n * 1000) / 1000;
const encode = async (png, f, kind, w, h, air, r) => {
  // Cut to what is there: the shape and its shadow
  const { data, info } = await sharp(png).ensureAlpha().raw().toBuffer({ resolveWithObject: true });
  // A very large one is drawn smaller than asked (World.resize)
  const k = info.width / Math.round(w + air * 2);
  (w *= k), (h *= k), (air *= k);
  let x0 = info.width, y0 = info.height, x1 = 0, y1 = 0;
  for (let y = 0; y < info.height; y++) for (let x = 0; x < info.width; x++) if (data[(y * info.width + x) * 4 + 3] > 3) (x0 = Math.min(x0, x)), (x1 = Math.max(x1, x)), (y0 = Math.min(y0, y)), (y1 = Math.max(y1, y));
  if (x0 < 2 || y0 < 2 || x1 > info.width - 3 || y1 > info.height - 3) console.warn(`${f}-${kind}: the shadow runs off the picture; give it more air`);
  const cut = { left: x0, top: y0, width: x1 - x0 + 1, height: y1 - y0 + 1 };
  (cuts[f] ??= {})[kind] = { r: round(r), l: round(((x0 - air) / w) * 100), t: round(((y0 - air) / h) * 100), w: round((cut.width / w) * 100) };
  const at = (s) => sharp(png).extract(cut).resize({ width: s });
  // And one WebP each, for browsers that can't read AVIF (Safari 15, Edge before 2024)
  await Promise.all([
    ...sizes[kind].map((s) => at(s).avif({ quality: kind === 'tall' ? 46 : 54, effort: 4 }).toFile(`${out}/${f}-${kind}-${s}.avif`)),
    at(plain[kind]).webp({ quality: 72, effort: 4 }).toFile(`${out}/${f}-${kind}.webp`),
  ]);
};
const browser = await chromium.launch({ executablePath: fs.existsSync('/opt/pw-browsers/chromium') ? '/opt/pw-browsers/chromium' : undefined, args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
const jobs = [];
try {
  for (const kind of ['wide', 'tall']) {
    const page = await browser.newPage(), w = kind === 'wide' ? 1500 : 760;
    page.on('pageerror', (e) => console.error(e.message));
    page.on('console', (m) => m.type() === 'warning' && !/GPU stall/.test(m.text()) && console.warn(m.text()));
    await page.goto(`http://127.0.0.1:${server.address().port}/`);
    await page.evaluate((t) => window.open(t), kind === 'tall');
    for (const id of ids) {
      // Mann's wall is tall, and so is its shadow
      const air = Math.round(w * (id.startsWith('face') ? 1.1 : 0.3));
      const [f, { r, h, png }] = await page.evaluate(([id, w, air]) => [window.file(id), window.shoot(id, w, air)], [id, w, air]);
      jobs.push(encode(Buffer.from(png.split(',')[1], 'base64'), f, kind, w, h, air, r));
    }
    await page.close();
  }
} finally {
  await Promise.all(jobs);
  await browser.close();
  server.close();
  fs.rmSync(tmp, { recursive: true, force: true });
}
fs.writeFileSync(json, `${JSON.stringify(Object.fromEntries(Object.entries(cuts).sort()), null, 1)}\n`);
console.log(`${jobs.length} stills in ${path.relative(root, out)}`);
