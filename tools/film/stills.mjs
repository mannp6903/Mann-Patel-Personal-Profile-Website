/**
 * Takes the still picture of every world from the live engine itself (src/film), so a still is always what the 3D shows.
 * They are the first paint, and the whole picture for reduced motion, older devices and no JavaScript.
 * `shots` are whole worlds (World.astro); `boxes` are the letters and prices that stand among the words (Box.astro).
 * A tall one has some to spare on every side of the window (`part`), and src/assets/film/seat.json says where in it the
 * subject stands: Still.astro puts it in the room under the words by that, exactly as the live world does (kit.ts, `beneath`).
 * The website being built fills a box of its own shape (Site.astro), and src/assets/film/build.json says where in it Mann's
 * photo and the sign are.
 *   node tools/film/stills.mjs [build sky 404 …]      needs Chromium (Playwright's, or CHROMIUM=path); a few seconds each
 */
import http from 'node:http';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { createRequire } from 'node:module';
import { chromium } from 'playwright';
import sharp from 'sharp';
import { boxFile } from '../../src/film/files.ts';

const root = fileURLToPath(new URL('../../', import.meta.url));
const { shots, boxes } = JSON.parse(fs.readFileSync(`${root}tools/film/stills.json`, 'utf8'));
const only = process.argv.slice(2), out = `${root}src/assets/film/stills`, boxed = `${root}src/assets/film/box`, cuts = `${root}src/assets/film/box.json`, seats = `${root}src/assets/film/seat.json`, site = `${root}src/assets/film/build.json`;
const esbuild = createRequire(createRequire(root + 'x.js').resolve('vite'))('esbuild');
const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'film-'));
fs.mkdirSync(out, { recursive: true });
fs.mkdirSync(boxed, { recursive: true });
fs.writeFileSync(path.join(tmp, 'b.ts'), `
  import { Reel } from '${root}src/film/reel';
  import { part } from '${root}src/film/kit';
  import { SHAPES } from '${root}src/film/build';
  (window as any).shapes = SHAPES;
  // \`q.part\`: how much of the window, and more, is drawn. Gives the picture, and where the subject stands in it
  (window as any).shoot = async (q: any, w: number, h: number) => {
    const g = q.part ?? [0, 0, 1, 1]; part.fromArray(g);
    const c = document.createElement('canvas'); document.body.replaceChildren(c);
    const R = new Reel(c, [q.world], 3, null); R.resize(Math.round(w * g[2]), Math.round(h * g[3]), 1);
    const seat = q.seat ?? null, price = R.world('prices'); if (price && q.price) price.first = { text: q.price, sub: q.sub ?? '' };
    if (q.plain) R.world('build')!.plain();
    await R.load(0, seat);
    for (let i = 0; i < 40; i++) { R.worlds[0].update({ p: q.p ?? 0, come: 1, go: 0, t: (q.t ?? 9) - (40 - i) / 30, dt: 1 / 30, x: 0, y: 0, on: 0, w, h, dpr: 1, tall: w <= h, seat }); }
    R.r.render(R.worlds[0].scene, R.worlds[0].cam);
    const s = R.worlds[0].held, r = (v: number) => Math.round(v * 1e4) / 1e4;
    return [c.toDataURL('image/png'), s && { r: r((w * g[2]) / (h * g[3])), w: r(s.w / g[2]), h: r(s.h / g[3]), y: r((s.y - (1 - g[1] - g[3])) / g[3]) }, R.world('build')?.places()];
  };
  // A box: \`by\` is the room it is given (wide to tall), \`BX\` and \`BY\` what Box.astro adds on each side for shadows and turning
  (window as any).box = async (q: any, by: number, BX: number, BY: number) => {
    const c = document.createElement('canvas'); document.body.replaceChildren(c);
    const R = new Reel(c, [q.price ? 'prices' : 'sign'], 3, null), s = R.world('sign'), p = R.world('prices');
    if (s) (s.tone = q.tone), s.say(q.say, by);
    if (p) p.plain(), p.show(q.price, q.sub);
    R.resize(64, 64, 1);
    await R.load(0, null);
    const fit = (s ?? p)!.fit, W = 1500, w = Math.round(W * (1 + 2 * BX)), h = Math.round((W / fit) * (1 + 2 * BY)), seat = { x: 0.5, y: 0.5, w: 1 / (1 + 2 * BX), h: 1 / (1 + 2 * BY) };
    R.resize(w, h, 1);
    for (let i = 0; i < 90; i++) R.worlds[0].update({ p: 0, come: 1, go: 0, t: 9 - (90 - i) / 30, dt: 1 / 30, x: 0, y: 0, on: 0, w, h, dpr: 1, tall: w <= h, seat });
    R.draw({ i: 0, p: 0, q: 0, s: 0, t: 9, dt: 1 / 60, x: 0, y: 0, on: 0, seats: [seat], lift: 0, next: 0, drift: 0 });
    return [c.toDataURL('image/png'), fit];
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
const widths = { wide: [960, 1600, 2400], tall: [600, 1200] }, plain = { wide: 1600, tall: 1000 };
const WHOLE = await (async () => {
  const p = await b.newPage();
  await p.goto(`http://127.0.0.1:${server.address().port}/`);
  await p.waitForFunction('window.shapes');
  const q = await p.evaluate('window.shapes');
  await p.close();
  return q;
})();
const stands = {}, built = {};
const todo = shots.filter((q) => !only.length || only.includes(q.world) || only.includes(q.file)).flatMap((q) => ['wide', 'tall'].map((k) => [q, k]));
let bytes = 0;
const one = async () => {
  for (let next = todo.shift(); next; next = todo.shift()) {
    const [q, k] = next, f = q.file ?? q.world, p = await b.newPage();
    p.on('pageerror', (e) => console.log(f, k, e.message));
    await p.goto(`http://127.0.0.1:${server.address().port}/`);
    await p.waitForFunction('window.shoot');
    const [w, h] = q.plain ? (k === 'wide' ? [2400, Math.round(2400 / WHOLE.wide)] : [1200, Math.round(1200 / WHOLE.tall)]) : k === 'wide' ? [2400, 1350] : [1000, 2164], [url, at0, at1] = await p.evaluate(([q, w, h]) => window.shoot(q, w, h), [{ ...q, ...q[k] }, w, h]);
    const png = Buffer.from(url.split(',')[1], 'base64');
    if (k === 'tall' && at0) stands[f] = at0;
    if (at1) built[k] = at1;
    await p.close();
    const at = (s) => sharp(png).resize({ width: s, withoutEnlargement: false });
    const files = [...[...(q.plain && k === 'tall' ? [480, 900] : widths[k]), ...(k === 'tall' ? { hi: [1600], bubble: [900] }[f] ?? [] : [])].map((s) => at(s).avif({ quality: k === 'tall' ? 46 : 50, effort: 5 }).toFile(`${out}/${f}-${k}-${s}.avif`)), at(plain[k]).webp({ quality: 74 }).toFile(`${out}/${f}-${k}.webp`)];
    const sizes = (await Promise.all(files)).map((i) => i.size);
    if (sizes.at(-1) < 6000) throw new Error(`${f} ${k} came out empty (${sizes.at(-1)} bytes)`);
    bytes += sizes.reduce((a, c) => a + c);
    console.log(f, k, sizes.map((n) => `${Math.round(n / 1024)} KB`).join(' '));
  }
};
const file = (q) => boxFile(q.say ?? q.price, q.tone);
const sizes = {};
const more = boxes.filter((q) => !only.length || only.includes(q.say) || only.includes(q.price)).flatMap((q) => ['wide', 'tall'].map((k) => [q, k]));
const two = async () => {
  for (let next = more.shift(); next; next = more.shift()) {
    const [q, k] = next, f = file(q), p = await b.newPage();
    p.on('pageerror', (e) => console.log(f, k, e.message));
    await p.goto(`http://127.0.0.1:${server.address().port}/`);
    await p.waitForFunction('window.box');
    // On a phone a long name breaks into lines
    const [url, fit] = await p.evaluate(([q, r, x, y]) => window.box(q, r, x, y), [q, q.price ? 5 / 3 : k === 'wide' ? 6 : 1.7, 0.14, 0.18]), png = Buffer.from(url.split(',')[1], 'base64');
    await p.close();
    (sizes[f] ??= {})[k] = Math.round(fit * 1000) / 1000;
    const files = await Promise.all([...[480, 900, 1500].map((s) => sharp(png).resize({ width: s }).avif({ quality: 52, effort: 5 }).toFile(`${boxed}/${f}-${k}-${s}.avif`)), sharp(png).resize({ width: 900 }).webp({ quality: 76 }).toFile(`${boxed}/${f}-${k}.webp`)]);
    bytes += files.reduce((a, c) => a + c.size, 0);
    console.log(f, k, files.map((n) => `${Math.round(n.size / 1024)} KB`).join(' '));
  }
};
await Promise.all([one().then(two), one().then(two), one().then(two)]);
// Read again just before writing: another run may have added its own
for (const [to, now] of [[cuts, sizes], [seats, stands], [site, built]]) {
  const all = { ...(fs.existsSync(to) ? JSON.parse(fs.readFileSync(to, 'utf8')) : {}), ...now };
  fs.writeFileSync(to, `${JSON.stringify(Object.fromEntries(Object.keys(all).sort().map((k) => [k, all[k]])), null, 2)}\n`);
}
await b.close();
server.close();
fs.rmSync(tmp, { recursive: true });
console.log(`${Math.round(bytes / 1024)} KB in all`);
