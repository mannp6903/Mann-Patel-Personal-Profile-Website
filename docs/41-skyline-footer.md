# The Toronto skyline footer (15 Dec 2026)

Mann's request: "Use footer.design and all open source resource for creative footer for a website I want the Toronto
skyline on my website footer. Make sure you pick the best and creative style and effects form web. And make an
exceptional footer for my website mannpatel.me"

The footer keeps everything it had, in the same order. The Toronto skyline now stands over the MΛNN PΛTEL wordmark,
drawn as an architect's elevation of the city seen from the islands, with its reflection in the lake. One moment
plays the first time it comes into view: a signal leaves the CN Tower's beacon and inks the city in. On the night
pages its windows are lit, and they come on as the signal passes.

## What I looked at

- **footer.design** (the featured gallery and its categories: typographic, illustrative, animated, dark and so on).
  Three patterns fit the brief. TerraFirma puts a city skyline over a giant wordmark. Baseten, Lantern, Trove,
  Aperios and Vansita set a giant wordmark across the bottom, which this site already has. The Content Architecture
  dissolves the footer's top edge. Most skyline footers use a filled silhouette or a photo.
- **Effects in common use**: line art that draws itself in, water reflections cut into horizontal ripples, and radio
  or radar rings. The site's own vocabulary already has rings: the hero's "Tune in" radio, the status dot's ping and
  the "signal gap" in each Λ.

Nothing was copied. The drawing is original. It is made from data in `src/lib/skyline.ts` when the site builds, with
no image file, no traced photo, no third-party art and no new dependency. Canada's Copyright Act (s. 32.2) allows
depicting buildings.

## The design, and why

- **A hairline elevation, not a silhouette.** The site is a blueprint: graph paper, hairline frame edges and "+" marks.
  The city is drawn the same way:
  - 1px lines (`vector-effect: non-scaling-stroke`), so the lines stay hairlines at every size.
  - Four rows of depth, each filled with the page colour so it hides the row behind. From back to front: Midtown and
    Yorkville, the financial district, the waterfront towers, and the low buildings at the water's edge.
  - The lines run from 32% ink at the back to full ink at the front.
  - Floor lines and facets on a few towers.

  It works by day (ink on paper) and at night (cream on black, About and Vision) with no new colours.
- **Recognisable landmarks, placed freely.** West to east, the drawing has:
  - the Rogers Centre's dome and the CN Tower (553 m, with its pod, SkyPod and mast);
  - ICE and Harbour Plaza;
  - Royal Bank Plaza's facets and CIBC Square's sloped roofs;
  - the financial district: First Canadian Place's notched corners, Scotia Plaza's stepped crown, the St. Regis spire,
    Commerce Court, TD Centre and Bay Adelaide;
  - the L Tower's sweep and One Yonge's SkyTower, then condos stepping down toward the Distillery;
  - Aura and The One behind.

  Heights come from public figures. The spacing is a portrait of the skyline, not a map.
- **The city lines up with the name.** The CN Tower stands exactly over the Λ of MΛNN. The SkyTower at One Yonge, the
  country's tallest building, stands over the Λ of PΛTEL. Both are true at every width, because the drawing and the
  wordmark share the container's width. The unit test reads the wordmark to keep them aligned.
- **The only lime is the beacon, and it is the status dot.** It uses the same `.status__dot` as the "Currently taking
  new projects" line: lime while `availability.open`, the page's ink when it isn't. Lime keeps its one job, live
  status. The wave's ring uses `--lime-ink`, the lime meant for lines.
- **One moment, then still.** The first time 60% of the city is in view, `motion.ts` adds `.is-on`, and CSS plays:
  - the faint city (30% ink);
  - a circle clip that grows from the beacon over `--dur-5` × 2 (1.6 s) on `--ease-in-out`, so you see the wave
    leave the tower;
  - a 1.5px ring on the wave's edge;
  - the lake coming up after `--dur-4`;
  - four pings from the beacon (the status dot's own `ping`, 8.4 s).

  Then nothing moves. It uses transform and opacity only, like every animation on the site. It runs on the page's
  clock and ends; it does not move *with* the scroll, which round 12 "Plain" removed. With reduced motion, without
  JavaScript, or if the script fails (the head's failsafe removes `js-motion`), the city is drawn in full from the
  start and nothing moves.
- **Why not a stroke that draws itself in as you scroll?** It animates `stroke-dashoffset`, not transform or opacity
  (DESIGN.md → Motion), and it moves with the scroll. Both are against the site's rules.
- **Lit windows at night** (Mann's request, the same day). On the night pages, About and Vision, about 400 windows
  are lit in the night's cream, with no new colour. They are a scatter, not every window: a fifth of the towers stay
  dark, most have a few lights, a few are busy, and lit windows often run in twos and threes along a floor, as offices
  do. Each light is a 4 m square, two rows to each 16 m floor band, clear of the floor lines, the notches and the
  facets. Windows a nearer building would hide are left out. The CN Tower's pod, its restaurant, is lit all round.
  - They are part of the full-ink city only (the faint copy sets `--sky-lit: 0`), so they come on as the signal
    passes, and stay on. Nothing blinks.
  - A fixed random sequence, so every build lights the same windows.
  - Day pages ship none: the layout passes the page's theme to the footer, and only night draws them.
  - From 48em. On a phone a window would be half a pixel, so phones keep the outline, as they do the floors.
- **Phones** show the city alone, without floors, lit windows, the far row or the lake, so its outline stays clear at
  about a fifth of the desktop size. From 48em the lake holds the reflection: the city upside down, squashed to 40%, cut into
  ripples that fade with distance. The CN Tower's reflection runs furthest.

## Room for it on phones

Home was already at 8.977 of its 9 phone screens (`tests/e2e/site.spec.ts`), so the budgets stay as they were and the
skyline takes the room itself:

- The skyline rises into the links' bottom padding. Only the CN Tower's top reaches that high, and it stands clear of
  the columns: 20px on phones, the full `--section-tight` from 48em.
- The wordmark's own top padding was `--section-tight`. It is now `--s-2` on phones and `--s-5` from 48em.
- On phones the small print's top padding is `--s-3` (it was `--s-6`).

| At 390×844 (local Chromium) | Before | After |
| --- | --- | --- |
| Footer height | 1,429px (1,027 on /contact/) | 1,434px (1,032) |
| Home | 8.977 screens (budget 9) | 8.983 |
| /contact/ | 4.338 (budget 4.5) | 4.342 |
| /work/nest-and-rest-cleaning/ | 8.134 (budget 8.25) | 8.139 |
| Home's elements (gate P3, at most 950) | 528 | 556 |

Each page's HTML grows by about 13 KB, or 4 KB gzipped: the drawing is inline, so it takes the theme's colours. The
unit test keeps its path data under 12 KB. The night pages carry the lit windows as well: 8 paths, 5 KB, or 1.4 KB
gzipped (the unit test keeps their path data under 5 KB).

## Files

| File | What |
| --- | --- |
| `src/lib/skyline.ts` | The city as data (four rows of towers, the CN Tower's profile, the dome), turned into paths; the lake's ripples (a fixed random sequence, so every build draws the same ones); the lit windows (another fixed sequence); the Λ shares |
| `src/components/Skyline.astro` | The drawing: two `<use>` copies of the city (faint, and full ink clipped to the wave), the shoreline, the wave's ring, the beacon (the status dot) and the lake; the lit windows when `lit`; the moment's CSS |
| `src/components/Footer.astro` | The skyline between the links and the wordmark; the spacing above; `lit` at night (its new `theme` prop) |
| `src/layouts/BaseLayout.astro` | Passes the page's theme to the footer |
| `src/scripts/motion.ts` | `[data-sky]`: `.is-on` the first time 60% of it is in view (IntersectionObserver), only with `html.js-motion` |
| `tests/unit/skyline.test.ts` | The two Λ shares match the wordmark; the CN Tower is the tallest and its beacon is at its tip; the SkyTower is the tallest building and stands over the second Λ; every building is inside the drawing; the ripples' format and depth; the size budget; the lit windows: a few hundred, each on a building between its floor lines and under its roof, the pod lit, their own size budget |
| `tests/e2e/site.spec.ts` | "the footer skyline (15 Dec 2026)": on every footer, aria-hidden, the beacon within 2px of the first Λ at 390 and 1440, the lake from 48em only; the moment starts only when the city is in view, uses transform and opacity only, and ends by 8.5 s; with reduced motion and without JavaScript, the city is in full ink and nothing runs; lit windows on About and Vision from 48em, none on day pages, hidden on phones |
| `DESIGN.md` | Components → Footer, Motion (the moment), Effects layer, Imagery (the drawing) |

## Checks

- `npm run check`: 0 errors. The 8 hints are the existing ones: `dist-consent/` output and `nestLive` in
  `src/pages/index.astro`.
- `npm test`: 22 files, 202 tests passed (199 before the lit windows). That includes the design-token rules: no literal durations, lime only in its
  allowed files.
- The footer, motion, colour and budget gates in the browser: 32 passed. These cover:
  - M2/P4: nothing animating 15 s after load;
  - M5 and M6;
  - C1: one lime mark per screen on Home;
  - P3, all eleven phone-height budgets, and "every animation moves only transform or opacity" at 390 and 1440;
  - "removed in round 12: no scroll-driven effects and no lit-up footer name";
  - every footer test and the three new ones.
- The production build with `check:seo`: 0 errors, 1 warning. The warning is the existing one: /services/ has 995
  words. "footer labels" passes.
- `npm run build:cloudflare`: 34 pages built, pre-launch check 0 errors, 2 warnings. The warnings are the usual Worker
  secrets, `ENQUIRY_TO_EMAIL` and `FORM_TOKEN_SECRET`, which are set in Cloudflare and not in the build.
- The full e2e suite: 263 passed, none skipped or retried, in 11.3 minutes on one worker. With the lit windows (264
  tests): running when this was written; the result follows in the next commit.

## For Mann to decide

- **A bigger skyline on phones.** Today it is about 72px tall at 390px wide, the whole panorama. Showing only the CN
  Tower and the financial district at about 100px would need Home's phone budget raised from 9 to 9.25 screens. I
  haven't changed any budget.
