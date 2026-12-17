# Round 20 "Depth": the site in 3D (design, 17 Dec 2026)

## Intent

Mann asked (17 Dec 2026): "Make it 3d website. Use each and every tools and open source resource listed in webflow. I
want to give the best ever experience to my clients. It should be exceptionally unique and creativity at its peak."
The why, as read and not corrected: the site itself is the proof. A business owner who meets a site this unusual
believes Mann can make theirs stand out.

Mann chose option A (17 Dec 2026, "Go ahead"): the site he has, made deep. Same pages, words, prices, routes and search
wording, with 3D scenes and motion built into them. Option B (one 3D world, words rewritten around it) was declined.

## Goals

- Home tells "found, chosen, booked" in 3D as you scroll:
  1. **Opening**: the headline's words drop into place; behind them the two lime Λ's of the logo float as liquid
     chrome and turn to follow the pointer.
  2. **Found** ("Where I work"): the camera glides over a black 3D map of Toronto; each area served rises as a lime
     pin, each a link to its page.
  3. **Chosen** (the work): Samp, Nest & Rest and Krish as 3D phones and laptops showing their real screens; drag to
     spin one; tap it and it flies open into its case study.
  4. **Booked**: a booking card folds out, its tick draws itself and the price counts up.
- Every page: smooth scrolling, the Λ changing shape as you move between pages, the liquid-metal logo in 3D in the
  footer.
- Phones get a lighter version of each scene.

## Non-goals

- No change to words, prices, routes, anchors, titles, structured data, forms or the colours (black, white and lime,
  round 19). No new brand colours (memory note: logo visuals use the site's own palette).
- Spline, Rive and Lottie are not used: each plays only files made in its own editor, which cannot be opened from this
  session. Three.js builds the same kind of scene in code.

## Anti-goals (a failure even if it works)

- A slower site: Home keeps its gates (Lighthouse 0.97, LCP 1.8 s, P2 300 KB and 60 KB script on a phone's first load,
  M7 no long script frames in the first 3 s).
- Content that depends on the 3D: every word, link and price is still in the HTML; with reduced motion or no
  JavaScript the page is today's still page (gates M5, M6), and screen readers meet no canvas noise.
- Motion that runs by itself forever (gate M2, WCAG 2.2.2): scenes render on demand and rest when nothing moves.

## Constraints found

- Astro 7, vanilla TypeScript islands, CSS inlined, strict CSP (`script-src 'self'` plus hashes): all libraries are
  bundled, nothing from a CDN.
- GSAP core alone is about 70 KB decoded and Three.js about 600 KB: neither may be in the first load. They load after
  the page has painted (desktop: when the browser is idle after load; phones and touch: on the first scroll or touch,
  or when a scene is near).
- 264 browser tests and 188 unit tests guard the design; gates change only where the brief changes them, and the doc
  for this round says which and why.

## Approaches (decided)

- **A. The site made deep** (chosen): 3D and motion layered onto the existing pages, loaded after paint.
- **B. One 3D world**: declined; slower on phones, harder to rank, replaces 19 rounds of work.
- Within A, for the 3D engine: Three.js (chosen; code-only, small with tree-shaking, full control of the palette)
  over Spline/Rive (need their editors) and CSS-only 3D (too flat for chrome and the map).
- For motion: GSAP with its plugins (free since Webflow's purchase): ScrollTrigger, SplitText, Flip, Draggable,
  InertiaPlugin, DrawSVGPlugin, MorphSVGPlugin, ScrambleTextPlugin, Observer, CustomEase. Smooth scrolling: Lenis
  (keeps native scroll, so sticky elements and CSS scroll timelines keep working; ScrollSmoother would move the page in
  a transformed wrapper and break both).

## Left to the builder

Scene detail (materials, light, camera paths), exact timings within the motion tokens, the phone budget per scene, and
which gates need their wording updated; each recorded in the round's doc (`docs/41-depth.md`).
