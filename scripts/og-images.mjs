// Per-page Open Graph images. Used by astro.config.mjs (`og-images`, after every build).
//
// Every built page whose og:image points at /og/p/… (BaseLayout's default, src/lib/og.ts) gets that image drawn here:
// 1200 × 630, in the page's own room, its title in the site's heavy type and what its bricks build under it ("Sharp",
// docs/47-sharp.md). A page without bricks is type on lime. Drawn with sharp (already installed with Astro) from the site's
// own files, so no browser, network or new dependency is needed, on Cloudflare's build machines too. JPEG, because some
// chat apps skip a preview picture over 300 KB.
import sharp from 'sharp';
import { readFile, readdir, writeFile, mkdir } from 'node:fs/promises';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { ogCardTitle, ogImagePath } from '../src/lib/og.ts';
import { fileName } from '../src/pieces/names.ts';

const ROOT = fileURLToPath(new URL('..', import.meta.url));
const W = 1200;
const H = 630;
const PAD = 64;
/** The three rooms, as in src/styles/tokens.css. */
const ROOMS = {
  ink: { bg: '#0b0b0a', text: '#f2f1ec', tone: 'ink' },
  lime: { bg: '#d4f84a', text: '#0b0b0a', tone: 'lime' },
  paper: { bg: '#f2f1ec', text: '#0b0b0a', tone: 'cream' },
};
const HEAD = join(ROOT, 'tools/fonts/anybody-heavy.ttf');
const TEXT = join(ROOT, 'tools/fonts/archivo-text.ttf');
const PIECES = join(ROOT, 'src/assets/pieces');
const PICTURES = ['krish', 'nest', 'samp'];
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

let sizes;
/** One card as a JPEG buffer. `scene`: what the page's first [data-spot] builds, or nothing; `room`: ink, lime or paper. */
export async function renderOgCard({ title, scene = '', room = 'lime' }) {
  const c = ROOMS[room] ?? ROOMS.lime;
  sizes ??= JSON.parse(await readFile(join(PIECES, 'stills.json'), 'utf8'));
  const pic = PICTURES.includes(scene), home = scene === 'name';
  const site = await text('mannpatel.me', { color: c.text, font: 'Archivo Medium 26', fontfile: TEXT, width: 400 });
  const width = W - PAD * 2, most = scene ? 200 : H - PAD * 3 - site.height;
  let t;
  for (const size of home ? [40] : SIZES) {
    t = await text(title, { color: c.text, font: `Anybody Ultra-Bold Semi-Expanded ${size}`, fontfile: HEAD, width, tight: -0.02 * size });
    if (t.height <= most && t.width <= width) break;
  }
  const layers = [{ input: t.input, left: PAD, top: home ? H - PAD - t.height : PAD }];
  if (!home || t.width < width - site.width - PAD) layers.push({ input: site.input, left: home ? W - PAD - site.width : PAD, top: H - PAD - site.height });
  // The room under the title, or on Home over it
  const top = home ? PAD : PAD + t.height + 40, box = home ? { x: PAD, w: width, h: H - PAD * 2 - t.height - 40 } : { x: PAD + 300, w: width - 300, h: H - top - PAD };
  if (pic) {
    // A project's own screen, running off the foot of the card
    const w = 760, h = H - top;
    layers.push({ input: await sharp(join(PIECES, `pics/${scene}-wide-1280.avif`)).resize(w).extract({ left: 0, top: 0, width: w, height: Math.min(h, Math.round((w * 893) / 1440)) }).png().toBuffer(), left: W - PAD - w, top });
  } else if (scene) {
    // The still's own proportions, and how much of the picture round it is only shadow (stills.json)
    const file = `${scene}-${c.tone}`, cut = sizes[file]?.wide;
    if (!cut) throw new Error(`no still for ${file}`);
    const w = Math.min(box.w, box.h * cut.r), h = w / cut.r;
    const input = await sharp(join(PIECES, `stills/${file}-wide-1200.avif`)).resize(Math.round((w * cut.w) / 100)).png().toBuffer({ resolveWithObject: true });
    const left = Math.round(box.x + (home ? (box.w - w) / 2 : box.w - w) + (w * cut.l) / 100), y = Math.round(top + (home ? (box.h - h) / 2 : box.h - h) + (h * cut.t) / 100);
    // What falls outside the card is cut off
    const x0 = Math.max(0, -left), y0 = Math.max(0, -y);
    layers.push({
      input: await sharp(input.data).extract({ left: x0, top: y0, width: Math.min(input.info.width - x0, W - left - x0), height: Math.min(input.info.height - y0, H - y - y0) }).toBuffer(),
      left: left + x0,
      top: y + y0,
    });
  }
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
    // What the page's bricks build first, and the room they stand in
    const spot = html.match(/<[a-z]+ [^>]*data-spot="([^"]+)"/);
    const room = spot && [...html.slice(0, spot.index).matchAll(/ class="([^"]*)"/g)].flatMap((m) => m[1].split(' ')).findLast((c) => c in ROOMS);
    // Home's own first words; every other page, its own part of its title
    const h1 = decode((html.match(/<h1[^>]*>([^<]+)<\/h1>/) || [])[1] ?? '');
    jobs.set(imagePath, { title: imagePath === ogImagePath('/') && h1 ? h1 : ogCardTitle(title), scene: spot ? fileName(decode(spot[1])) : '', room: room ?? 'lime' });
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

// `node scripts/og-images.mjs "A title" [scene] [ink|lime|paper] [out.jpg]`: draw one card to look at.
if (process.argv[1] && fileURLToPath(import.meta.url) === process.argv[1]) {
  const [title = 'How much does a website cost in Toronto?', scene = '', room = 'lime', out = 'og-sample.jpg'] = process.argv.slice(2);
  await writeFile(out, await renderOgCard({ title, scene, room }));
  console.log(`wrote ${out}`);
}
