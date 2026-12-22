# Liquid logo

The MΛNN PΛTEL mark as animated liquid metal, in the site's colours: chrome letters tinted with `--text` cream, lime
chrome Λ's, on `--bg`. It's built on Paper Shaders' `LiquidMetal`, the shader behind
[liquid.paper.design](https://liquid.paper.design). This folder holds a live tuning studio, an exporter that renders
seamless video loops, and the finished loops.

```sh
cd tools/liquid-logo
npm install          # one package: @paper-design/shaders
npm start            # the studio: http://127.0.0.1:5178
npm run export       # settings/site.json → exports/site/ (needs ffmpeg: brew install ffmpeg)
```

The exporter and `npm run logo` drive headless Chromium through the repo's own Playwright. If you've never run the
site's browser tests, run `npm ci` at the repo root and `npx playwright install chromium` once first.

## What's in `exports/site/`

| File | Use it for |
| --- | --- |
| `square-1080.mp4` | Instagram and LinkedIn feed posts, X, a profile video. 1080 × 1080, H.264, on `#0B0B0A` |
| `vertical-1080x1920.mp4` | Reels, Stories, TikTok, Shorts. Same loop, centred on a 9:16 canvas |
| `web.mp4` | The site: cropped to the logo, on `#0B0B0A` (the site's `--bg`), plays everywhere |
| `web.webm` | The site, or any background: transparent (VP9 with alpha) for Chrome, Edge and Firefox |
| `web-poster.jpg` | The first frame, for `poster=` and for reduced motion |
| `still-transparent.png` | The first frame, transparent: a still logo, a profile picture |
| `preview-sheet.png` | The loop at 0, ¼, ½ and ¾ (from `npm run export -- --sheet`) |

Every file is one loop: 6.67 s (speed 0.5, one stripe cycle). The last frame runs straight into the first, so it
repeats without a jump. For platforms that don't loop, `npm run export -- --repeat 3` makes the social videos three
loops (20 s) long.

## The look: `settings/site.json`

| Setting | Value | Why |
| --- | --- | --- |
| `colorBack` | `#0B0B0A` | `--bg` |
| `colorTint` | `#F2F1EC` | `--text`. The metal is tinted by colour burn, so cream keeps it chrome, a shade warmer than silver |
| `accentTint` | `#E4FF73` | `--signal-strong`, for the Λ's only (the brand's lime rule). Colour burn darkens a tint in the metal's shadow bands, so the brighter lime reads as `--signal` `#D4F84A` once it's metal |
| `repetition` | 3 | Three reflection bands across the mark. At 2 (Paper's default) whole letters go flat black or white |
| `shiftRed` / `shiftBlue` | 0.08 / 0.08 | Refraction (dispersion) kept low: just a thin rim on the edges. At Paper's 0.3 it throws rainbow fringes that fight the lime |
| `distortion` | 0.08 | How liquid the edges move (Paper's "Liquify") |
| `contour` | 0.65 | Above 0.5 the reflections bend round each letter's edge, so the letters keep their outline as the bands pass |
| `softness` | 0.1 | Crisp chrome bands |
| `angle` | 70 | Paper's default sweep direction |
| `speed` | 0.5 | Half Paper's speed: one slow sweep per 6.67 s loop. Calm enough for a hero |
| `scale` | 0.72 | The mark spans 72% of the square |
| `shadow` | cream, 12%, blur 3% | A faint glow, so the dark bands don't vanish into the black background. It's CSS `drop-shadow()` (sizes as shares of the canvas width) |
| `loopCycles` | 1 | Stripe cycles per loop. Loop length = loopCycles ÷ (0.3 × speed) seconds |

`settings/paper-default.json` is the stock liquid.paper.design look, for comparison.

## Tuning: the studio

`npm start` opens a live preview with every setting on a slider. It shows exactly what the exporter renders: the
same shader, the same two-tone Λ pass and the same glow.

- **Save a look**: *Download .json*, put it in `settings/`, then `npm run export -- --settings settings/<name>.json`.
  It renders to `exports/<name>/`.
- **Lift settings from liquid.paper.design**: paste a share link (its settings are in the address bar) into the box at
  the top. Its controls map onto LiquidMetal's like this:

  | liquid.paper.design | here | conversion |
  | --- | --- | --- |
  | Dispersion (`refraction`) | Dispersion R and B (`shiftRed`, `shiftBlue`) | × 20 |
  | Edge (`edge`) | Contour (`contour`) | about the same (its Edge also thins the letters; ours doesn't) |
  | Pattern Blur (`patternBlur`) | Softness (`softness`) | ÷ 0.05 |
  | Liquify (`liquid`) | Liquid (`distortion`) | same |
  | Speed (`speed`) | Speed (`speed`) | ÷ 0.3 |
  | Pattern Scale (`patternScale`) | Stripes (`repetition`) | same |
  | Background | Background (`colorBack`) | metal ≈ `#D3D3D3` |

  The hosted demo has no colour control: its metal is always silver. That's why tints happen here.
- **Another logo**: drop a transparent PNG or SVG on the preview. A two-tone accent needs a mask (see `make-logo.mjs`);
  without one the logo is a single tint.

## Quick looks and options

```sh
npm run export -- --sheet                    # contact sheet only, in seconds: exports/site/preview-sheet.png
npm run export -- --size 1600                # bigger master (web files get sharper; vertical stays 1080 × 1920)
npm run export -- --fps 60                   # smoother, twice the render time
npm run export -- --only web                 # just the site files (also: square, vertical)
npm run logo                                 # rebuild logo/*.png after public/favicon.svg changes
```

Rendering is WebGL in headless Chromium. On a machine without a GPU it falls back to software (SwiftShader), about
7 s a frame at 1080 with 2× supersampling. A Mac with a GPU should be much quicker.

## Putting it on the site

**Not on the site any more** ("Sharp", 22 Dec 2026). It was on About, through a component that is in the git history
(`git show 4be6c5b:src/components/LiquidLogo.astro`). That used
`public/brand/mann-patel-liquid-metal.mp4` (a copy of `exports/site/web.mp4`), a VP9 `.webm` made from that MP4 for
browsers without H.264, and `src/assets/mann-patel-liquid-metal.jpg` (a copy of `web-poster.jpg`) as the still. After a
new export, refresh all three:

```sh
cp exports/site/web.mp4 ../../public/brand/mann-patel-liquid-metal.mp4
cp exports/site/web-poster.jpg ../../src/assets/mann-patel-liquid-metal.jpg
ffmpeg -y -i exports/site/web.mp4 -c:v libvpx-vp9 -b:v 0 -crf 35 -row-mt 1 -pix_fmt yuv420p \
  -color_primaries bt709 -color_trc bt709 -colorspace bt709 -color_range tv -an ../../public/brand/mann-patel-liquid-metal.webm
```

The component shows the still first and only fetches the video for visitors with motion allowed, as it nears the
screen; it rests after three loops and has a pause button (DESIGN.md → Motion). For a new placement elsewhere, the
plain snippet below is the starting point.

The simplest way: `web.mp4` is rendered on the site's own `--bg`, so it sits on the page with no visible box. Copy the
files to `public/brand/liquid/`, then (the web files are 824 × 492, so 412 × 246 is sharp on retina screens):

```html
<video class="liquid-logo" muted loop playsinline preload="none" poster="/brand/liquid/web-poster.jpg"
       width="412" height="246" aria-label="Mann Patel">
  <source src="/brand/liquid/web.mp4" type="video/mp4" />
</video>
<script>
  // Plays only for visitors who haven't asked for reduced motion; everyone else (and no-JS) sees the poster.
  const v = document.querySelector('.liquid-logo');
  if (!matchMedia('(prefers-reduced-motion: reduce)').matches) { v.preload = 'auto'; v.play().catch(() => {}); }
</script>
```

Use `web.webm` instead when it has to float over something other than `--bg`. Safari's alpha-video support is patchy,
so keep `web.mp4` as Safari's source there.

**Live instead of video**: `<LiquidMetal>` from `@paper-design/shaders-react` takes these exact settings, and it's
sharp at any size and lighter than a video. The studio's *Copy React snippet* writes it out, two stacked layers for
the lime Λ's. The site is Astro without React, so the framework-free `ShaderMount` from `@paper-design/shaders` is the
lighter route; `lib/engine.js` shows how. Either way the visitor's browser does the WebGL work and the logo
preprocessing on every load. The video is the safer default.

## Running the original liquid-logo app instead

[paper-design/liquid-logo](https://github.com/paper-design/liquid-logo) is the Next.js app behind
liquid.paper.design. It runs locally, but it can't change the metal's colour or export video:

```sh
git clone https://github.com/paper-design/liquid-logo.git && cd liquid-logo
npm install && npm run dev        # http://localhost:3000
```

Click *Upload image* and choose `tools/liquid-logo/logo/mann-patel-mark.png`. It renders straight away. Expect an
"Error uploading image" toast: the app also tries to upload the logo to Paper's Vercel Blob store to make a share link,
and that needs their token. That upload is also why dropping a logo on the hosted liquid.paper.design makes a public
link to it.

The app is under PolyForm Shield 1.0.0 (fine for making your own logo). `@paper-design/shaders`, used here, is
Apache-2.0.

## How the loop works

Paper's shader moves its reflection stripes by `t`, which repeats every 1.0 of `t`, but slides its noise in a
straight line (`snoise(uv - t)`), which never repeats. So a plain screen recording can't loop cleanly.
`lib/looping-liquid-metal.js` patches that one line at run time to slide the noise round a circle at the same speed.
Everything then repeats after `loopCycles` stripe cycles. With `loopCycles: 0` it's Paper's shader unchanged. If a
future `@paper-design/shaders` changes that line, the patch stops with an error rather than rendering something else.

## Files

| Path | What it is |
| --- | --- |
| `logo/mann-patel-mark.png` | The stacked mark from `public/favicon.svg`, transparent, letters only (the shape) |
| `logo/mann-patel-mark-accent.png` | The two Λ's, slightly grown (where the lime metal goes) |
| `settings/*.json` | Looks. Same names as `<LiquidMetal>` props, plus `accentTint`, `shadow` and `loopCycles` |
| `index.html`, `studio.js` | The studio |
| `render.mjs`, `render.html` | The exporter and the page it drives |
| `lib/engine.js` | Mounts the shader the way `<LiquidMetal>` does; shared by both |
| `lib/looping-liquid-metal.js` | The loop patch |
| `make-logo.mjs`, `serve.mjs`, `lib/browser.mjs` | Logo cut-out, local server, headless browser |
