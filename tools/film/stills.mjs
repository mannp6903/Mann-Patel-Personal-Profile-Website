/**
 * Takes the still picture of every world from the live engine itself (src/film), so a still is always what the 3D shows.
 * They are the first paint, and the whole picture for reduced motion, older devices and no JavaScript.
 *   node tools/film/stills.mjs [name sky …]      needs Chromium (Playwright's, or CHROMIUM=path); a few seconds each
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
const { shots } = JSON.parse(fs.readFileSync(`${root}tools/film/stills.json`, 'utf8'));
const only = process.argv.slice(2), out = `${root}src/assets/film/stills`;
const esbuild = createRequire(createRequire(root + 'x.js').resolve('vite'))('esbuild');
const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'film-'));
fs.mkdirSync(out, { recursive: true });
fs.writeFileSync(path.join(tmp, 'b.ts'), `
  import { Reel } from '${root}src/film/reel';
  (window as any).shoot = async (q: any, w: number, h: number) => {
    const c = document.createElement('canvas'); document.body.replaceChildren(c);
    const R = new Reel(c, [q.world], 3, null); R.resize(w, h, 1);
    const seat = q.seat ?? null, price = R.world('prices'); if (price && q.price) price.first = { text: q.price, sub: q.sub ?? '' };
    if (q.plain) R.world('name')!.plain();
    await R.load(0, seat);
    for (let i = 0; i < 40; i++) { R.worlds[0].update({ p: q.p ?? 0, come: 1, go: 0, t: (q.t ?? 9) - (40 - i) / 30, dt: 1 / 30, x: 0, y: 0, on: 0, w, h, dpr: 1, tall: w <= h, seat }); }
    R.draw({ i: 0, p: q.p ?? 0, s: 0, t: q.t ?? 9, dt: 1 / 60, x: 0, y: 0, on: 0, seats: [seat] });
    return c.toDataURL('image/png');
  };`);
await esbuild.build({
  entryPoints: [path.join(tmp, 'b.ts')], bundle: true, outdir: tmp, format: 'esm', target: 'es2022', logLevel: 'error', alias: { three: `${root}node_modules/three` },
  loader: { '.bin': 'file', '.webp': 'file' }, plugins: [{ name: 'url', setup: (b) => b.onResolve({ filter: /\?url$/ }, (a) => ({ path: path.resolve(a.resolveDir, a.path.slice(0, -4)) })) }],
});
const server = http.createServer((q, r) => {
  if (q.url === '/') return r.writeHead(200, { 'content-type': 'text/html' }).end("<!doctype html><body><script type='module' src='/b.js'></script>");
  fs.readFile(path.join(tmp, path.basename(q.url)), (e, d) => (e ? r.writeHead(404).end() : r.writeHead(200, { 'content-type': q.url.endsWith('.js') ? 'text/javascript' : 'application/octet-stream' }).end(d)));
});
await new Promise((r) => server.listen(0, '127.0.0.1', r));
const b = await chromium.launch({ executablePath: process.env.CHROMIUM || undefined, args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
const widths = { wide: [960, 1600, 2400], tall: [480, 900] }, plain = { wide: 1600, tall: 900 };
const todo = shots.filter((q) => !only.length || only.includes(q.world) || only.includes(q.file)).flatMap((q) => ['wide', 'tall'].map((k) => [q, k]));
let bytes = 0;
const one = async () => {
  for (let next = todo.shift(); next; next = todo.shift()) {
    const [q, k] = next, f = q.file ?? q.world, p = await b.newPage();
    p.on('pageerror', (e) => console.log(f, k, e.message));
    await p.goto(`http://127.0.0.1:${server.address().port}/`);
    await p.waitForFunction('window.shoot');
    const [w, h] = q.plain ? [2400, 1500] : k === 'wide' ? [2400, 1350] : [900, 1700];
    let png = Buffer.from((await p.evaluate(([q, w, h]) => window.shoot(q, w, h), [{ ...q, ...q[k] }, w, h])).split(',')[1], 'base64');
    await p.close();
    // The name alone, cut close: it stands in a box of its own
    if (q.plain) png = await sharp(png).trim({ background: '#0b0b0a', threshold: 6 }).png().toBuffer();
    const at = (s) => sharp(png).resize({ width: s, withoutEnlargement: false });
    const files = [...widths[k].map((s) => at(s).avif({ quality: k === 'tall' ? 46 : 50, effort: 5 }).toFile(`${out}/${f}-${k}-${s}.avif`)), at(plain[k]).webp({ quality: 74 }).toFile(`${out}/${f}-${k}.webp`)];
    const sizes = (await Promise.all(files)).map((i) => i.size);
    bytes += sizes.reduce((a, c) => a + c);
    console.log(f, k, sizes.map((n) => `${Math.round(n / 1024)} KB`).join(' '));
  }
};
await Promise.all([one(), one(), one()]);
await b.close();
server.close();
fs.rmSync(tmp, { recursive: true });
console.log(`${Math.round(bytes / 1024)} KB in all`);
