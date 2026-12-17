# Round 20 "Depth": the site in 3D (17 Dec 2026)

Mann asked (17 Dec 2026): "Make it 3d website. Use each and every tools and open source resource listed in webflow. I
want to give the best ever experience to my clients. It should be exceptionally unique and creativity at its peak."
He chose option A, "the site made deep": the same pages, words, prices, routes and search wording, with 3D scenes and
motion built into them. Design: [`docs/superpowers/specs/2026-12-17-3d-site-design.md`](superpowers/specs/2026-12-17-3d-site-design.md);
plan: [`docs/superpowers/plans/2026-12-17-3d-site.md`](superpowers/plans/2026-12-17-3d-site.md).

## What a visitor sees

Home tells "found, chosen, booked" as you scroll, and every page gains the last three items.

| Where | What happens | File |
| --- | --- | --- |
| Home, the opening | The headline's words drop into place in 3D (CSS, so the text is there from the first frame). Behind them the two Λ's of the wordmark float in liquid lime chrome: they rise in once, turn towards the pointer on a spring, ripple while they move and drift away as the opening scrolls off. On a laptop the words lift a little as the pointer passes. | `src/scripts/depth/lambda.ts`, `src/pages/index.astro` |
| Home, "Where I work" (found) | A 3D model of Toronto, made like an architect's model in the page's own paper and ink (white by day, graphite at night): the lake a step below the land, the shore drawn in ink, low blocks rising towards downtown. Each area served is a lime pin, the only lime, that rises when the map comes into view, with its name as a small tag. The camera glides round as the page scrolls; pointing lifts a pin, clicking opens the area's page. | `src/scripts/depth/map.ts`, `src/data/map.ts` |
| Home and `/work/`, the projects (chosen) | Each project is a 3D laptop and phone showing its real screens (the cards' own pictures, so nothing more is downloaded). The laptop opens as it comes into view; dragging spins the pair like a turntable and they settle back; a click or tap flies into the laptop's screen and opens the case study. A drag never opens it. | `src/scripts/depth/devices.ts`, `src/components/WorkCards.astro` |
| Home, "Booking and replies" (booked) | A booking request on a phone folds out, its time settles out of a scramble, Confirm is pressed (the pill becomes a circle), the tick draws itself and the request says Confirmed. The prices in "What I do" count up to themselves as they come into view. | `src/scripts/depth/booked.ts`, `src/components/home/BookedCard.astro` |
| Every page, the footer | MΛNN PΛTEL in 3D, cut from the wordmark's own outlines and laid exactly over the flat one. The letters stand up one by one when the footer comes into view; on a laptop the letters near the pointer turn towards it. The Λ's are the opening's lime chrome. | `src/scripts/depth/logo.ts`, `src/components/Footer.astro` |
| Every page, scrolling | On a laptop with a mouse, the wheel glides the page (Lenis) instead of jumping. Touch, the keyboard, the scrollbar and phones keep the browser's own scrolling. | `src/scripts/depth/smooth.ts` |
| Every page, between pages | The new page is uncovered by a rising Λ edge (a peak in the middle, falling to both sides) while the old page steps back. | `src/styles/global.css` (`vt-in`, `vt-out`) |

Colours stay black, white and lime (round 19): the scenes are lit with matcaps made from the page's own tokens
(`src/scripts/depth/tokens.ts`), and lime is only on the Λ's and the map's pins.

## Who gets what (the gate)

`src/scripts/depth/gate.ts` decides once per page, and is the only part in the first load (with the scene list in
`index.ts`):

- **off**: reduced motion, Save-Data, or no WebGL 2. The page is the still page it always was; nothing more is fetched.
- **full**: a mouse, a window at least 1024 px wide, and a machine that isn't small (4 GB and 4 cores or more, where the
  browser says). Sharper drawing (up to 2× pixels), pointer effects and smooth scrolling.
- **lite**: everything else (phones, tablets, small machines): the same scenes at a lower resolution, moved by the
  scroll and by touch, without smooth scrolling.

The layer starts on the visitor's first sign of intent (moving the pointer, the wheel, a touch, a key, a scroll), or on a
laptop after 3.5 s of quiet at an idle moment. Each scene, Three.js and GSAP are separate files, fetched only when a
scene's slot comes within a screen of the window.

## How it is built

- **Three.js** (0.187) draws every scene. Chrome is a matcap (no lights, no environment maps), with a liquid ripple
  added to the Λ's in the shader. A scene draws a frame only when something changes and rests when nothing moves (gate
  M2): there is no animation loop on a clock.
- **GSAP** (3.15, all plugins free since Webflow bought it): ScrollTrigger (scenes in step with the scroll), Draggable
  and InertiaPlugin (the devices' spin), CustomEase (the site's motion curves), DrawSVGPlugin (the tick), MorphSVGPlugin
  (the Confirm pill into a circle), ScrambleTextPlugin (the time). Durations come from the site's tokens, read in
  seconds or milliseconds (`sec()` in `tokens.ts`: the built CSS writes `800ms` as `.8s`).
- **Lenis** (1.3) for smooth wheel scrolling. It moves the real scroll position, so sticky parts, anchors and the
  browser's own scroll-driven animations keep working; ScrollSmoother would have moved the page in a transformed copy
  and broken them.
- **CSS view transitions** for the change of page, as before; only the keyframes changed. The durations are still the
  page-transition tokens (gate M4), and the transition is still off with reduced motion.
- Each scene's slot is an empty element marked `aria-hidden`, over or beside the HTML that already says everything
  (links, prices, names). If a scene fails, its slot is emptied and marked `data-depth-failed`, and the page is as it
  was.

Not used, and why: **Spline**, **Rive** and **Lottie** play files made in their own editors, which can't be opened
from this session; Three.js builds the same kind of scene in code. GSAP's **SplitText**, **Flip** and **Observer** were
not needed: the headline's words are split in the HTML (so the text is painted at once), and nothing here re-lays out
or needs a gesture observer beyond Draggable.

## Weight

Nothing of the 3D layer is in a page's first load except the gate and the scene list. Fetched later, when needed
(sizes compressed with gzip, 17 Dec 2026):

| File | Size | When |
| --- | --- | --- |
| Three.js and the shared kit | 151 KB | the first scene near the window |
| GSAP, ScrollTrigger, Draggable, InertiaPlugin, CustomEase | 65 KB | the same |
| The booking moment (with DrawSVG, MorphSVG, ScrambleText) | 12 KB | its section near the window |
| Lenis | 6 KB | full mode only |
| Each scene (opening, map, devices, footer) | 1.5 to 4 KB | its section near the window |

## Tests

- `tests/e2e/depth.spec.ts` (13 tests): the opening on a laptop, by itself after a quiet spell, on a phone only after a
  touch or scroll, and not at all with reduced motion; the map's pins and their links, and its room only where it can
  be drawn; the devices' drag (stays on the page), click and keyboard (open the case study) and back navigation; the
  booking moment and the prices counting up to their own text, and the finished state with reduced motion; the footer
  name over the flat one on two pages, and the flat one back for print; the wheel gliding on a laptop and not on a
  phone; the Λ wipe's keyframes.
- Unit tests: the gate's choices (`depth-gate`), the wordmark outlines (`depth-glyphs`), the map's coordinates (`map`)
  and the token durations (`depth-tokens`).
- Every design gate's check is unchanged, and all 54 pass, including P2 (a phone's first load), M2 (nothing on a clock),
  M4 (transition durations), M5 and M6 (no hidden content, reduced motion) and M7 (no long script frames in the first
  3 s).
- Tests changed, where the brief changed the page:
  - **H7** (the consent prompt never covers the hero button) loads Home 40 times at ten sizes. It takes 41 s with the 3D
    layer's files blocked (as before this round), close to Playwright's 45 s limit, and 44 s with them, as the first
    wheel on a laptop starts the layer (in a test browser drawing without a graphics card). It is marked slow (more time); its check is the same.
  - **Home's phone length** (`site.spec.ts`, "stays under N phone screens"): 9.52 screens at 390 × 844, with the map's
    room (323 px, only where WebGL can draw it) and the booking request (about 125 px). The cap goes from 9 to 10.
  - **"The hero labels are plain text"**: each headline word is now its own plain span so it can drop into place; the
    test checks that the highlighted words sit inside theirs and that nothing else does (no copies, no decoding layers).
- Results on 17 Dec 2026: unit tests 201 / 201, `astro check` 0 errors and 0 warnings, the full browser suite 270 / 273
  with the three tests above passing once updated (rerun on their own).

One of the site's motion rules bends here, on purpose. "Transform and opacity only" holds for the page's own elements;
the 3D scenes draw on canvases, the booking tick and button change their SVG paths (DrawSVG, MorphSVG), and the Λ wipe
animates a clip path on the new page's snapshot (one picture, so it costs little).

## Going live and rollback

This round is on the branch `claude/sleepy-gates-47ka2p`. It goes live only when Mann says so: the branch is then pushed
to the production branch (`ccr-96e3375f-xynmc5`) as a fast-forward and Cloudflare's Workers Builds deploys
mannpatel.me.

**Rollback**: Cloudflare → *Workers & Pages* → `mann-patel-website` → *Deployments* → the previous version →
*Rollback*. In git: revert the round 20 commits on the production branch and push. To turn the 3D layer off without a
revert, remove two lines from `src/layouts/BaseLayout.astro`: `import '../scripts/depth';` and the one in the first
script that adds the `js-depth` class (it makes room for the map). Every page is then the still page it was.
