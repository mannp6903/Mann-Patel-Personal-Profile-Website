// Renders a settings file as one seamless loop of liquid metal and encodes it for the site and for socials.
//
//   npm run export                                         settings/site.json → exports/site/
//   npm run export -- --settings settings/my-look.json     another look (save one from the studio)
//   npm run export -- --sheet                              just a 2 × 2 contact sheet of the loop, in seconds
//
// Options: --settings <file>  --logo <png/svg>  --name <folder>  --size <px, square, default 1080>  --fps <30>
//          --supersample <2>  --repeat <n loops per social video, default 1>  --only square,vertical,web  --keep-frames
//          --accent-mask <png> (default: the logo's name + -accent.png; used when the settings have an accentTint)
//          --workers <n> (browsers rendering in parallel; default: CPU cores − 1, at most 4)
//
// How: headless Chromium draws each frame with the looping LiquidMetal shader (lib/looping-liquid-metal.js), on a
// transparent background, at size × supersample, scaled down for clean edges. ffmpeg then puts the frames on the
// settings' colorBack (MP4) or keeps them transparent (WebM). Frame n is the first frame again, so players loop
// without a jump. Needs ffmpeg on PATH (macOS: brew install ffmpeg), or FFMPEG_PATH.
import { spawn } from 'node:child_process';
import { availableParallelism } from 'node:os';
import { access, mkdir, readFile, rm, writeFile } from 'node:fs/promises';
import { basename, dirname, extname, join, relative, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { parseArgs } from 'node:util';
import { launchChromium } from './lib/browser.mjs';
import { withDefaults } from './lib/defaults.js';
import { loopSeconds, loopShaderSeconds } from './lib/looping-liquid-metal.js';
import { startServer } from './serve.mjs';

const here = dirname(fileURLToPath(import.meta.url));
const { values: args } = parseArgs({
  options: {
    settings: { type: 'string', default: 'settings/site.json' },
    logo: { type: 'string', default: 'logo/mann-patel-mark.png' },
    'accent-mask': { type: 'string' },
    name: { type: 'string' },
    size: { type: 'string', default: '1080' },
    fps: { type: 'string', default: '30' },
    supersample: { type: 'string', default: '2' },
    repeat: { type: 'string', default: '1' },
    only: { type: 'string', default: 'square,vertical,web' },
    sheet: { type: 'boolean', default: false },
    'keep-frames': { type: 'boolean', default: false },
    workers: { type: 'string' },
  },
});

const settingsPath = resolve(here, args.settings);
const settings = withDefaults(JSON.parse(await readFile(settingsPath, 'utf8')));
const name = args.name ?? basename(settingsPath, '.json');
const size = Number(args.size);
const fps = Number(args.fps);
const supersample = Number(args.supersample);
const repeat = Math.max(1, Math.round(Number(args.repeat)));
const only = new Set(args.only.split(',').map((s) => s.trim()));
const ffmpeg = process.env.FFMPEG_PATH || 'ffmpeg';
// Each browser renders WebGL on one core when there's no GPU (SwiftShader), so several browsers in parallel help.
const workers = Math.max(1, Math.round(Number(args.workers ?? Math.min(4, availableParallelism() - 1))));

if (!/^#[0-9a-f]{6}$/i.test(settings.colorBack)) {
  throw new Error(`colorBack must be a #rrggbb colour for the MP4 background (got ${settings.colorBack})`);
}
if (!(size >= 64 && size % 2 === 0)) throw new Error('--size must be an even number of pixels, 64 or more');
if (!(settings.loopCycles >= 1 && Number.isInteger(settings.loopCycles))) {
  throw new Error('loopCycles must be a whole number, 1 or more: a loop has to end on a whole stripe cycle');
}

// Two-tone logos: with an accentTint, the metal inside the accent mask (by default <logo>-accent.png, the Λ's) takes
// that tint instead of colorTint. make-logo.mjs writes the mask next to the logo.
const logoPath = resolve(here, args.logo);
let accentMaskPath = null;
if (settings.accentTint) {
  accentMaskPath = resolve(here, args['accent-mask'] ?? logoPath.slice(0, -extname(logoPath).length) + '-accent.png');
  await access(accentMaskPath).catch(() => {
    throw new Error(`accentTint is set, but there is no accent mask at ${relative(here, accentMaskPath)} (npm run logo makes it)`);
  });
}

const outDir = join(here, 'exports', name);
const framesDir = join(outDir, '.frames');
const loopShader = loopShaderSeconds(settings.loopCycles);
const frameCount = Math.round(loopSeconds(settings.loopCycles, settings.speed) * fps);
const bg = `0x${settings.colorBack.slice(1)}`;
const rel = (p) => relative(here, p);

await mkdir(outDir, { recursive: true });
const { server, url } = await startServer(0);
const browsers = [];
try {
  const served = (p) => `${url}${relative(here, p).split('\\').join('/')}`;
  /** A browser with render.html set up for these settings. */
  async function openRenderer() {
    const browser = await launchChromium();
    browsers.push(browser);
    const page = await browser.newPage({ viewport: { width: size, height: size }, deviceScaleFactor: 1 });
    page.on('pageerror', (e) => console.error('page error:', e.message));
    await page.goto(`${url}render.html`);
    await page.waitForFunction(() => window.liquidRenderReady === true);
    const info = await page.evaluate((o) => window.liquidRender.setup(o), {
      settings,
      logo: served(logoPath),
      accentMask: accentMaskPath && served(accentMaskPath),
      size,
      supersample,
    });
    return { page, info };
  }
  const save = (file, dataUrl) => writeFile(file, Buffer.from(dataUrl.split(',')[1], 'base64'));
  const first = await openRenderer();
  const { info } = first;
  console.log(`WebGL: ${info.renderer}; drawing at ${info.canvas.join(' × ')}, saving ${size} × ${size}${info.accent ? ', two-tone' : ''}`);

  if (args.sheet) {
    const times = [0, 0.25, 0.5, 0.75].map((f) => f * loopShader);
    const file = join(outDir, 'preview-sheet.png');
    await save(file, await first.page.evaluate((a) => window.liquidRender.sheet(...a), [times, settings.colorBack]));
    console.log(`Saved ${rel(file)} (the loop at 0, ¼, ½ and ¾)`);
  } else {
    const seconds = frameCount / fps;
    const count = Math.min(workers, frameCount);
    console.log(
      `${name}: ${frameCount} frames, ${seconds.toFixed(2)} s per loop at ${fps} fps (speed ${settings.speed}, ` +
        `${settings.loopCycles} cycle${settings.loopCycles > 1 ? 's' : ''}), ${count} browser${count > 1 ? 's' : ''}`,
    );
    await rm(framesDir, { recursive: true, force: true });
    await mkdir(framesDir, { recursive: true });
    const renderers = [first, ...(await Promise.all(Array.from({ length: count - 1 }, openRenderer)))];
    const started = Date.now();
    let done = 0;
    let next = 0;
    await Promise.all(
      renderers.map(async ({ page }) => {
        for (let i = next++; i < frameCount; i = next++) {
          const png = await page.evaluate((t) => window.liquidRender.frame(t), (i / frameCount) * loopShader);
          await save(join(framesDir, `${String(i).padStart(4, '0')}.png`), png);
          done++;
          process.stdout.write(`\r  ${done}/${frameCount} frames (${((Date.now() - started) / 1000).toFixed(0)} s)`);
        }
      }),
    );
    process.stdout.write('\n');
    // Frame 0 again, for the crop box (the visible shape never moves), and the frame one loop later, which should
    // match it: proof the loop closes.
    await first.page.evaluate(() => window.liquidRender.frame(0));
    const box = await first.page.evaluate(() => window.liquidRender.alphaBox());
    await save(join(framesDir, 'closing.png'), await first.page.evaluate((t) => window.liquidRender.frame(t), loopShader));
    await encodeAll(box);
  }
} finally {
  await Promise.all(browsers.map((b) => b.close()));
  server.close();
}

async function encodeAll(box) {
  const frames = ['-framerate', String(fps), ...(repeat > 1 ? ['-stream_loop', String(repeat - 1)] : []), '-i', join(framesDir, '%04d.png')];
  const h264 = (crf) => [
    '-c:v', 'libx264', '-preset', 'slow', '-crf', String(crf), '-pix_fmt', 'yuv420p',
    '-colorspace', 'bt709', '-color_primaries', 'bt709', '-color_trc', 'bt709', '-movflags', '+faststart', '-an',
  ];
  const toYuv = 'scale=out_color_matrix=bt709:out_range=tv,format=yuv420p';
  const written = [];

  if (only.has('square')) {
    const file = join(outDir, `square-${size}.mp4`);
    await run([
      '-f', 'lavfi', '-i', `color=c=${bg}:s=${size}x${size}:r=${fps}`, ...frames,
      '-filter_complex', `[0:v][1:v]overlay=format=rgb:shortest=1,${toYuv}`, ...h264(16), file,
    ]);
    written.push(file);
  }
  if (only.has('vertical')) {
    const [w, h] = [1080, 1920];
    const file = join(outDir, `vertical-${w}x${h}.mp4`);
    await run([
      '-f', 'lavfi', '-i', `color=c=${bg}:s=${w}x${h}:r=${fps}`, ...frames,
      '-filter_complex', `[1:v]scale=${w}:-2:flags=lanczos[fg];[0:v][fg]overlay=x=(W-w)/2:y=(H-h)/2:format=rgb:shortest=1,${toYuv}`,
      ...h264(16), file,
    ]);
    written.push(file);
  }
  if (only.has('web') && box) {
    // Cropped to the logo plus a small margin: what to put on a page.
    const m = Math.round(size * 0.03);
    const even = (n) => n + (n % 2);
    const x = Math.max(0, box.x - m), y = Math.max(0, box.y - m);
    const w = Math.min(size - x, even(box.w + 2 * m)), h = Math.min(size - y, even(box.h + 2 * m));
    const crop = `crop=${w - (w % 2)}:${h - (h % 2)}:${x}:${y}`;
    const webMp4 = join(outDir, 'web.mp4');
    const webWebm = join(outDir, 'web.webm');
    const poster = join(outDir, 'web-poster.jpg');
    const still = join(outDir, 'still-transparent.png');
    const loopOnce = ['-framerate', String(fps), '-i', join(framesDir, '%04d.png')];
    await run([
      '-f', 'lavfi', '-i', `color=c=${bg}:s=${size}x${size}:r=${fps}`, ...loopOnce,
      '-filter_complex', `[0:v][1:v]overlay=format=rgb:shortest=1,${crop},${toYuv}`, ...h264(20), webMp4,
    ]);
    await run([
      ...loopOnce, '-vf', crop, '-c:v', 'libvpx-vp9', '-pix_fmt', 'yuva420p', '-crf', '30', '-b:v', '0',
      '-row-mt', '1', '-auto-alt-ref', '0', '-an', webWebm,
    ]);
    await run([
      '-f', 'lavfi', '-i', `color=c=${bg}:s=${size}x${size}`, '-i', join(framesDir, '0000.png'),
      '-filter_complex', `[0:v][1:v]overlay=format=rgb,${crop}`, '-frames:v', '1', '-q:v', '2', poster,
    ]);
    await run(['-i', join(framesDir, '0000.png'), '-vf', crop, '-frames:v', '1', still]);
    written.push(webMp4, webWebm, poster, still);
  }
  if (!args['keep-frames']) await rm(framesDir, { recursive: true, force: true });
  console.log(`Saved:\n${written.map((f) => `  ${rel(f)}`).join('\n')}`);
}

function run(argv) {
  return new Promise((resolvePromise, reject) => {
    const child = spawn(ffmpeg, ['-y', '-hide_banner', '-loglevel', 'error', ...argv], { stdio: ['ignore', 'inherit', 'inherit'] });
    child.on('error', (e) =>
      reject(e.code === 'ENOENT' ? new Error('ffmpeg not found: install it (macOS: brew install ffmpeg) or set FFMPEG_PATH') : e),
    );
    child.on('exit', (code) => (code === 0 ? resolvePromise() : reject(new Error(`ffmpeg exited with ${code}`))));
  });
}
