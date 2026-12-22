// Per-page Open Graph images (Nov 2026 audit fixes). Used by astro.config.mjs (`og-images`, after every build).
//
// Every built page whose og:image points at /og/p/… (BaseLayout's default, src/lib/og.ts) gets that image drawn here:
// 1200 × 630, the page's own scene ("Pieces", docs/46-pieces.md: the still picture its opening shows, in the same room),
// its title beside it in Geist, the wordmark and the address. Home's scene is the name itself, so it fills the card.
// Drawn with sharp (already installed with Astro) from the site's own files, so no browser, network or new dependency is
// needed, on Cloudflare's build machines too. JPEG, because some chat apps skip a preview picture over 300 KB.
import sharp from 'sharp';
import { readFile, readdir, writeFile, mkdir } from 'node:fs/promises';
import { dirname, join, relative, sep } from 'node:path';
import { fileURLToPath } from 'node:url';
import { ogCardTitle, ogSection } from '../src/lib/og.ts';

const ROOT = fileURLToPath(new URL('..', import.meta.url));
const W = 1200;
const H = 630;
const PAD = 80;
/** The three rooms, as in src/styles/tokens.css. */
const ROOMS = {
  ink: { bg: '#0b0b0a', text: '#f2f1ec', muted: '#a6a59f', mark: '#d4f84a' },
  lime: { bg: '#d4f84a', text: '#0b0b0a', muted: '#0b0b0a', mark: '#0b0b0a' },
  paper: { bg: '#f2f1ec', text: '#0b0b0a', muted: '#4a4a46', mark: '#0b0b0a' },
};
const SANS = join(ROOT, 'public/fonts/geist-sans-wght.woff2');
const STILLS = join(ROOT, 'src/assets/pieces/stills');
const WORDMARK = join(ROOT, 'public/brand/mann-patel-wordmark-lime.svg');
/** Title sizes to try, largest first: the largest that fits wins. */
const SIZES = [72, 64, 58, 52, 46, 40];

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

/** Text as a transparent PNG, sized to its ink. `font` is a Pango description, e.g. "Geist Semi-Bold 72". */
async function text(markup, { font, fontfile, width }) {
  const { data, info } = await sharp({ text: { text: markup, font, fontfile, width, rgba: true, wrap: 'word', align: 'left' } })
    .png()
    .toBuffer({ resolveWithObject: true });
  return { input: data, width: info.width, height: info.height };
}

/** Tracking in Pango units (1/1024 pt; 1 pt = 1 px at the default 72 dpi). */
const tracking = (em, size) => Math.round(em * size * 1024);

let wordmark;
async function wordmarkPng(height, room) {
  wordmark ??= (await readFile(WORDMARK, 'utf8')).replace(/<title>.*?<\/title>/, '');
  const svg = wordmark.replace('fill="#fff"', `fill="${room.text}"`).replace(/#d4f84a/gi, room.mark);
  return sharp(Buffer.from(svg), { density: 144 }).resize({ height }).png().toBuffer({ resolveWithObject: true });
}

/** One card as a JPEG buffer. `scene`: the name of a still in src/assets/pieces/stills; `room`: ink, lime or paper. */
export async function renderOgCard({ title, section = '', scene = 'lost', room = 'ink' }) {
  const c = ROOMS[room] ?? ROOMS.ink;
  const whole = scene === 'logo';
  const width = whole ? W - PAD * 2 : 500;
  const most = whole ? 60 : 300;
  let t;
  for (const size of whole ? [44, 40, 36] : SIZES) {
    t = await text(`<span foreground="${c.text}" letter_spacing="${tracking(-0.035, size)}">${esc(title)}</span>`, {
      font: `Geist Semi-Bold ${size}`,
      fontfile: SANS,
      width,
    });
    if (t.height <= most && t.width <= width) break;
  }
  const small = (s) => text(`<span foreground="${c.muted}">${esc(s)}</span>`, { font: 'Geist Medium 24', fontfile: SANS, width });
  const site = await small('mannpatel.me');
  // No label when it would only repeat the title (e.g. "Pricing" over a pricing title that starts with it).
  const label = section && !title.toLowerCase().startsWith(section.toLowerCase()) ? await small(section) : null;
  // The still is 16:10, so 120 of its 750 px are cut: from the top and the bottom alike, or on Home mostly from the top.
  const picture = await sharp(join(STILLS, `${scene}-wide-1440.avif`)).resize(W).extract({ left: 0, top: whole ? 72 : 60, width: W, height: H }).toBuffer();
  // The room's own colour behind the words, as on the page.
  const shade = Buffer.from(
    `<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}"><defs>
      <linearGradient id="g" ${whole ? 'x1="0" y1="1" x2="0" y2="0"' : 'x1="0" y1="0" x2="1" y2="0"'}>
        <stop offset="0" stop-color="${c.bg}"/><stop offset="${whole ? 0.17 : 0.42}" stop-color="${c.bg}" stop-opacity="0.94"/><stop offset="${whole ? 0.27 : 0.6}" stop-color="${c.bg}" stop-opacity="0"/>
      </linearGradient></defs><rect width="100%" height="100%" fill="url(#g)"/></svg>`,
  );
  if (whole) {
    return sharp(picture)
      .composite([
        { input: shade, left: 0, top: 0 },
        { input: t.input, left: PAD, top: H - 56 - t.height },
        ...(t.width + site.width + PAD < width ? [{ input: site.input, left: W - PAD - site.width, top: H - 56 - Math.round((t.height + site.height) / 2) }] : []),
      ])
      .jpeg({ quality: 84, mozjpeg: true })
      .toBuffer();
  }
  const { data: wm } = await wordmarkPng(28, c);
  const siteTop = H - PAD - site.height;
  const titleTop = siteTop - 36 - t.height;
  return sharp(picture)
    .composite([
      { input: shade, left: 0, top: 0 },
      { input: wm, left: PAD, top: PAD },
      ...(label ? [{ input: label.input, left: PAD, top: titleTop - 24 - label.height }] : []),
      { input: t.input, left: PAD, top: titleTop },
      { input: site.input, left: PAD, top: siteTop },
    ])
    .jpeg({ quality: 84, mozjpeg: true })
    .toBuffer();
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
    const rel = relative(clientDir, file).split(sep).join('/');
    const pagePath = rel === 'index.html' ? '/' : rel.endsWith('/index.html') ? `/${rel.slice(0, -'index.html'.length)}` : `/${rel}`;
    // The page's first scene, and the room it stands in
    const opening = html.match(/<[a-z]+ [^>]*data-scene="([^" ]+)[^>]*>/);
    const room = (opening?.[0].match(/ class="([^"]*)"/)?.[1] ?? '').split(' ').find((c) => c in ROOMS);
    // A still's file name, as fileName() in src/pieces/scenes.ts makes it
    const scene = opening?.[1].replace(/^\$(\D*)/, 'price-');
    jobs.set(imagePath, { title: ogCardTitle(title), section: ogSection(pagePath), scene, room });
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

// `node scripts/og-images.mjs "A title" [Section] [scene] [ink|lime|paper] [out.jpg]`: draw one card to look at.
if (process.argv[1] && fileURLToPath(import.meta.url) === process.argv[1]) {
  const [title = 'How much does a website cost in Toronto?', section = 'Guide', scene = 'read', room = 'paper', out = 'og-sample.jpg'] = process.argv.slice(2);
  await writeFile(out, await renderOgCard({ title, section, scene, room }));
  console.log(`wrote ${out}`);
}
