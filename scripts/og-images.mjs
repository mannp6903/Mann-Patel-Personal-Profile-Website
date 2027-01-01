// Per-page Open Graph images. Used by astro.config.mjs (`og-images`, after every build).
//
// Every built page whose og:image points at /og/p/… (BaseLayout's default, src/lib/og.ts) gets that image drawn here:
// 1200 × 630, its title in the site's heavy type over the picture of the page's own world, or beside the 3D letters or price
// that stand on it (docs/48-film.md). A page with neither is type on lime. Drawn with sharp (already installed with Astro)
// from the site's own files, so no browser, network or new dependency is needed, on Cloudflare's build machines too. JPEG,
// because some chat apps skip a preview picture over 300 KB.
import sharp from 'sharp';
import { readFile, readdir, writeFile, mkdir } from 'node:fs/promises';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { ogCardTitle, ogImagePath } from '../src/lib/og.ts';
import { boxFile } from '../src/film/files.ts';

const ROOT = fileURLToPath(new URL('..', import.meta.url));
const W = 1200;
const H = 630;
const PAD = 64;
/** The three rooms, as in src/styles/tokens.css. */
const ROOMS = {
  ink: { bg: '#0b0b0a', text: '#f2f1ec' },
  lime: { bg: '#d4f84a', text: '#0b0b0a' },
  paper: { bg: '#f2f1ec', text: '#0b0b0a' },
};
const HEAD = join(ROOT, 'tools/fonts/anybody-heavy.ttf');
const TEXT = join(ROOT, 'tools/fonts/archivo-text.ttf');
const FILM = join(ROOT, 'src/assets/film');
/** Room round a 3D thing in its picture, as in src/components/film/Box.astro. */
const BX = 0.14, BY = 0.18;
/** Title sizes to try, largest first: the largest that fits wins. */
const SIZES = [92, 80, 72, 64, 56, 48, 42];

const esc = (s) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
const decode = (s) =>
  s
    .replace(/&#x([0-9a-f]+);/gi, (_, h) => String.fromCodePoint(parseInt(h, 16)))
    .replace(/&#(\d+);/g, (_, d) => String.fromCodePoint(Number(d)))
    .replace(/&quot;/g, '"')
    .replace(/&#39;|&apos;/g, "'")
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&amp;/g, '&');

/** Text as a transparent PNG, sized to its ink. */
async function text(words, { color, font, fontfile, width, tight = 0 }) {
  const markup = `<span foreground="${color}" letter_spacing="${Math.round(tight * 1024)}">${esc(words)}</span>`;
  const { data, info } = await sharp({ text: { text: markup, font, fontfile, width, rgba: true, wrap: 'word', align: 'left' } })
    .png()
    .toBuffer({ resolveWithObject: true });
  return { input: data, width: info.width, height: info.height };
}

/** One card as a JPEG buffer. `world`: the picture behind the whole card; `box`: the letters or price on it; `room`: ink, lime
 *  or paper. */
export async function renderOgCard({ title, world = '', box = '', room = 'lime' }) {
  const c = ROOMS[room] ?? ROOMS.lime, home = world === 'build';
  // (The clouds at the foot of the sky are light: ink there.)
  const site = await text('mannpatel.me', { color: world === 'sky' ? ROOMS.paper.text : c.text, font: 'Archivo Medium 26', fontfile: TEXT, width: 400 });
  // Over a world the words keep to the left, where every world leaves room for them
  const width = home ? 450 : world ? 520 : W - PAD * 2, most = box ? 200 : H - PAD * 3 - site.height;
  let t;
  for (const size of SIZES) {
    t = await text(title, { color: c.text, font: `Anybody Ultra-Bold Semi-Expanded ${size}`, fontfile: HEAD, width, tight: -0.02 * size });
    if (t.height <= most && t.width <= width) break;
  }
  const layers = [];
  if (home) {
    // The website being built, and Mann on it: put together as the page does (components/film/Site.astro)
    const h = H - PAD, { r, me } = JSON.parse(await readFile(join(FILM, 'build.json'), 'utf8')).wide, w = Math.round(h * r), left = W - PAD / 2 - w, top = PAD / 2;
    const mw = Math.round(me.w * w), { data, info } = await sharp(join(FILM, 'mann.webp')).resize({ width: mw }).png().toBuffer({ resolveWithObject: true }), cut = Math.round(me.cut * info.height);
    const foot = Buffer.from(`<svg width="${mw}" height="${info.height}"><polygon points="0,0 ${mw},0 ${mw},${info.height - cut} 0,${info.height}"/></svg>`);
    layers.push({ input: await sharp(join(FILM, 'stills/build-wide-1600.avif')).resize(w, h).png().toBuffer(), left, top });
    layers.push({ input: await sharp(data).composite([{ input: foot, blend: 'dest-in' }]).png().toBuffer(), left: left + Math.round(me.x * w - mw / 2), top: top + Math.round(me.y * h + cut / 2) - info.height });
  } else if (world) {
    layers.push({ input: await sharp(join(FILM, `stills/${world}-wide-1600.avif`)).resize(W, H, { fit: 'cover' }).png().toBuffer(), left: 0, top: 0 });
  } else if (box) {
    const { width: w0, height: h0 } = await sharp(join(FILM, `box/${box}-wide-1500.avif`)).metadata();
    // As large as fits under the title, against the right-hand edge; its own margin may run off the card
    const top = PAD + t.height + 40, k = Math.min((W - PAD * 2 - 260) / (w0 / (1 + 2 * BX)), (H - PAD - top) / (h0 / (1 + 2 * BY)));
    const w = Math.round(w0 * k), h = Math.round(h0 * k), left = Math.round(W - PAD - w + w * (BX / (1 + 2 * BX))), y = Math.round(H - PAD - h + h * (BY / (1 + 2 * BY)));
    const x0 = Math.max(0, -left), y0 = Math.max(0, -y);
    const input = await sharp(join(FILM, `box/${box}-wide-1500.avif`)).resize(w, h).extract({ left: x0, top: y0, width: Math.min(w - x0, W - left - x0), height: Math.min(h - y0, H - y - y0) }).png().toBuffer();
    layers.push({ input, left: left + x0, top: y + y0 });
  }
  layers.push({ input: t.input, left: PAD, top: PAD }, { input: site.input, left: PAD, top: H - PAD - site.height });
  return sharp({ create: { width: W, height: H, channels: 3, background: c.bg } }).composite(layers).jpeg({ quality: 88, mozjpeg: true }).toBuffer();
}

function walk(dir) {
  return readdir(dir, { withFileTypes: true }).then((entries) =>
    Promise.all(
      entries.map((e) =>
        e.isDirectory() ? (e.name === '_astro' ? [] : walk(join(dir, e.name))) : e.name.endsWith('.html') ? [join(dir, e.name)] : [],
      ),
    ).then((x) => x.flat()),
  );
}

/** After a build: draw every /og/p/ image the built pages ask for. Returns the number written. */
export async function writeOgImages(clientDir) {
  const files = await walk(clientDir);
  const jobs = new Map();
  for (const file of files) {
    const html = await readFile(file, 'utf8');
    const image = (html.match(/<meta property="og:image" content="([^"]+)"/) || [])[1];
    if (!image) continue;
    const imagePath = new URL(decode(image), 'https://x.invalid').pathname;
    if (!imagePath.startsWith('/og/p/')) continue;
    const title = decode((html.match(/<meta property="og:title" content="([^"]*)"/) || [])[1] ?? '');
    // The first world on the page, or the letters or price that stand on it
    const world = html.match(/<section [^>]*data-world="([^"]+)"[^>]*>/), tag = html.match(/<div [^>]*data-box="[^"]+"[^>]*>/)?.[0];
    const is = (name) => decode((tag?.match(new RegExp(` data-${name}="([^"]*)"`)) || [])[1] ?? '');
    const room = world ? (world[0].match(/ class="([^"]*)"/)?.[1].split(' ') ?? []).find((c) => c in ROOMS) : tag ? is('tone') : 'lime';
    // Home's own first words; every other page, its own part of its title
    const h1 = decode((html.match(/<h1[^>]*>([^<]+)<\/h1>/) || [])[1] ?? '');
    jobs.set(imagePath, { title: imagePath === ogImagePath('/') && h1 ? h1 : ogCardTitle(title), world: world?.[1] ?? '', box: !world && tag ? boxFile(is('say'), is('tone')) : '', room: room ?? 'lime' });
  }
  let fallback = null;
  await Promise.all(
    [...jobs].map(async ([imagePath, card]) => {
      const out = join(clientDir, imagePath);
      await mkdir(dirname(out), { recursive: true });
      let jpg;
      try {
        jpg = await renderOgCard(card);
      } catch (e) {
        // Never fail a deploy over a sharing image: use the shared card and say so in the build log.
        fallback ??= e;
        jpg = await sharp(join(ROOT, 'public/og/default.png')).jpeg({ quality: 84 }).toBuffer();
      }
      await writeFile(out, jpg);
    }),
  );
  if (fallback) console.warn(`[og-images] WARNING: could not draw the cards (${fallback.message}); used public/og/default.png instead.`);
  return jobs.size;
}

// `node scripts/og-images.mjs "A title" [world=sky | box=404-ink] [ink|lime|paper] [out.jpg]`: draw one card to look at.
if (process.argv[1] && fileURLToPath(import.meta.url) === process.argv[1]) {
  const [title = 'How much does a website cost in Toronto?', on = '', room = 'lime', out = 'og-sample.jpg'] = process.argv.slice(2);
  const [kind, name] = on.split('=');
  await writeFile(out, await renderOgCard({ title, [kind || 'world']: name ?? '', room }));
  console.log(`wrote ${out}`);
}
