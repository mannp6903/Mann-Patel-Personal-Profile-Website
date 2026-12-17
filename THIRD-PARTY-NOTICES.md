# Third-party notices

What this website uses that was made by others, and on what terms. Checked 8 November 2026; versions updated 6 December 2026.

## Shipped to visitors

| What | Version / source | Licence | Notes |
| --- | --- | --- | --- |
| Astro (framework) and its runtime | `astro` 7.4.14 | MIT | Builds the pages; a small amount of its runtime runs on the server endpoint |
| `@astrojs/cloudflare` | 14.4.10 | MIT | Production adapter (Cloudflare Workers) |
| `@astrojs/node` | 11.1.15 | MIT | Local preview and tests only |
| `@astrojs/sitemap` | 3.7.7 | MIT | Generates the sitemap |
| Geist (variable) | `geist` npm package 1.9.2 (font version 1.900), cut by `scripts/subset-fonts.py` | SIL OFL 1.1 | A Modified Version (subset). Notice and licence: `public/fonts/LICENSES.txt` |
| Geist Mono | Fontsource latin subset, cut further | SIL OFL 1.1 | `public/fonts/LICENSES.txt` |
| three.js (3D scenes, round 20) | `three` 0.187.0 | MIT | Bundled; fetched only when a 3D scene is near the window |
| GSAP with ScrollTrigger, Draggable, InertiaPlugin, CustomEase, DrawSVGPlugin, MorphSVGPlugin, ScrambleTextPlugin (motion, round 20) | `gsap` 3.15.1 | GSAP Standard "No Charge" licence (free for commercial use, plugins included, since 2025, after Webflow bought GSAP) | Bundled; fetched with the 3D scenes. Licence: https://gsap.com/standard-license |
| Lenis (smooth wheel scrolling, round 20) | `lenis` 1.3.31 | MIT | Bundled; laptops with a mouse only. Its CSS rules are copied into `src/styles/global.css` |
| Geist (outlines in the MΛNN PΛTEL wordmark and monogram: `public/brand/`, `src/components/ui/Wordmark.astro`, `public/favicon.svg`) | Vercel, vercel/geist-font | SIL OFL 1.1 | `public/fonts/LICENSES.txt` |

Everything else on the site (layouts, components, styles, the signal-line portrait, the WebGL dot
field, the forms and their scripts, and the round 20 3D scenes built with the libraries above) is original code in this
repository.

## Not used

No UI component or animation library code was copied into the site. The options reviewed in the
8 November 2026 audit were **not** used: shadcn/ui, Radix Primitives, Motion, Motion-Primitives,
Magic UI, AstroWind, Brittany Chiang’s v4, Nim and React Bits (MIT plus Commons Clause, excluded by
default). Animmaster Lib is a paid library and was not used. Round 20 (17 Dec 2026) did not use Spline, Rive or
Lottie: each plays files made in its own editor; Three.js builds the scenes in code instead. Reference websites (emilkowal.ski,
rauno.me, brittanychiang.com and the Awwwards examples in `DESIGN.md`) were studied for structure
and principles only; none of their code, text or assets were copied.

## Used only to build and test (not shipped)

Playwright and `@axe-core/playwright` (Apache-2.0 and MPL-2.0), Vitest (MIT), TypeScript (Apache-2.0),
`@astrojs/check` (MIT), Wrangler (MIT OR Apache-2.0), Lighthouse (Apache-2.0, installed on demand),
sharp (Apache-2.0), fontTools (MIT, Python, for `scripts/subset-fonts.py`).
Paper Shaders (`@paper-design/shaders` 0.0.84, Apache-2.0, "Powered by Paper Shaders: https://shaders.paper.design") in
`tools/liquid-logo/`, the liquid-metal logo studio and exporter; its LiquidMetal fragment shader is patched at run
time so a clip can loop (`tools/liquid-logo/lib/looping-liquid-metal.js`). Only the rendered videos and images would
ever reach the site, not its code.

## Content

The portrait is Mann Patel’s own photo. Project captures are screenshots of nestnrestcleaning.com
(Mann’s own business) and of the Samp Hair & Spa preview (shown with the salon’s permission; its
stock photography is labelled “Illustrative photography” on that site).
