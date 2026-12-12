# Round 15: "Day and night" (11 Dec 2026)

Mann's request: "build a complete copy for my personal website mannpatel.me", pointing at the portfolio of a web and
brand designer (a `share.google` short link to danielsun.space). Asked how far to go, he chose:

- **Rebuild the site in that style**: new Home, Work, About and Contact in the portfolio's format, with new words about
  Mann, on this branch. The current design is replaced here and kept in git.
- **Audience: Toronto small businesses.** His real projects (Nest & Rest Cleaning, Samp Hair & Spa, Krish Consultancy)
  stay, so every claim stays true. Only the format and the tone change.

**How the reference was studied.** This environment's network does not reach the reference site, and Mann declined
moving the session to an environment that does. He sent a 20-second screen recording of the site on his phone instead,
and this round follows that recording. Nothing was copied from the reference: no words, images, case studies,
illustrations or code. What was borrowed is layout: the page in a framed column on graph paper, a large serif opening
sentence with one pill button, work as image cards with tags, a grid of hairline cells, services with small icons, a
strip of tilted cards, a centred close with the email in a box, and a light/dark switch that is also the main nav.

Round 14 (`docs/34-live-redesign.md`) and earlier rounds still hold wherever this file is silent.

## 1. What was protected

- **The logo**: the wordmark's outlines and the brand SVG are unchanged. `Wordmark.astro` gains one option, `ink`, for
  the header (section 3).
- **The colours**: no new brand colour (Mann's rule: the site palette is `#0B0B0A`, cream `#F2F1EC` and lime on the two
  Λ's; ask before adding another). Day is the cream and ink already in the palette (the old paper band's values), with
  the existing darker accent `#637B05` wherever lime must read on paper. The in-progress mark is an open ring rather
  than a new amber.
- **Words that are Mann's**: his story chapters on About are verbatim. Every project fact comes from the case studies.
  Nothing promises a reply time (that is Mann's to write, `src/data/site.ts` → `replyTime`).
- **Routes, titles, canonicals, structured data, sitemap, forms and contact delivery** are unchanged. Home's old
  anchors forward to where their answer lives now (section 4).

## 2. The idea

The reference is a designer's portfolio: calm, typographic, work first. Mann's version keeps that calm and points it at
a small-business owner: who I am and who I help in one sentence, then the work, then the plain facts an owner checks
(where, what, how much), then how to start. One memorable thing per page, and everything else quiet.

**Two lights.** The work pages are day: warm paper with a faint graph grid, ink text, and lime only as light (the glow
behind an opening heading, a live dot, the footer wordmark's Λ's). Mann's own story is night: the dark palette the site
has always had. The header's switch says which you are on: "☀ Work" (Home) and "☾ Story" (About). The lit half slides
across between the two on browsers with cross-document view transitions.

**The blueprint frame.** Every page sits in one column with hairline edges the full height of the page. Bands inside it
are split by hairlines that meet the edges at a small "+", like a technical drawing. The frame replaces the container's
max width; `.container` inside it only pads.

## 3. Tokens (`src/styles/tokens.css`)

`:root[data-theme='day']` overrides the night tokens (DESIGN.md → Colour lists both values for every token). New in
this round, in both lights: `--lime`, `--cream`, `--signal-ink`, `--glow`, `--grid-paper`, `--frame-line`, `--card`,
`--card-line`, `--pill-*` (the main button: lime at night, ink by day, raised with `--pill-shadow`), `--chip-*` (the
work cards' tags), plus sizes `--frame-max`, `--frame-edge`, `--grid-size`, `--r-card` and `--r-card-in`.

Type: the display serif gained an italic. It sets section names ("How I got here"), the captions on the details strip
and the Story page's prints. Nothing else changed in the type scale. (Instrument Serif at first; Newsreader since the
video pass, section 7.)

`BaseLayout` takes `theme` (`'day'` by default); About and Vision pass `'night'`. The theme sets `data-theme` on
`<html>`, the `theme-color` and the `color-scheme`.

## 4. Pages

**Home** (`src/pages/index.astro`):

1. *Opening*: "Hi! I'm [photo] Mann Patel, a web designer helping Toronto's small businesses get found, chosen and
   booked." His face sits in the sentence like a word. One button, "Get a free website check" (with the drawn ▸ of the
   reference's pill), and one line on what the check is.
2. *Recent work*: the projects as cards (`src/components/work/WorkCards.astro`): the first screen of each site in a
   rounded frame, tags along its foot (the project's name in a light tag; what I built and the status in dark ones),
   and one line under it. An open, dashed card after them says the next one could be yours.
3. *Where I work*: the six area pages as a grid of hairline cells, Scarborough tagged "Based here".
4. *What I do*: Google listings, websites, booking and replies, each with a drawn icon, a serif name and its price. They
   come into focus as they scroll in (scroll-driven, JavaScript only, never with reduced motion).
5. *Small details* (`src/components/home/DetailStrip.astro`): seven crops from the real screens as tilted cards, each
   with the customer question it answers in an italic caption. A swipe rail on phones, a loose pinboard on wide
   screens. Each card links to its project.
6. Three common questions, as before (with the FAQPage data).

The close is the footer's (below), so every page ends the same way. Old anchors forward: `#who` and `#with-me` to
/about/, `#how` and `#how-i-work` to /about/#process, `#prices` to /pricing/, `#samp`, `#nest-and-rest` and `#krish` to
their case studies, plus round 12's service anchors as before.

**Work** (`/work/`): the same cards, with the problem each project solves, its status and result, and a link to the
case study. "By trade" stays.

**Story** (`/about/`, night): "Hi, I'm Mann. I build websites for small businesses in Toronto, and I'm opening one of my
own." comes into focus on load. Beside it, three prints stacked on a table (his portrait, Nest & Rest on a phone, Samp
Hair & Spa on a phone); a tap, or the round button, moves the top one to the back. Then "How I got here" (his story,
verbatim), "Where I stand" (the principles), and the rest of the page as before.

**Vision**: night. **Contact**: day, with "Currently taking new projects in Toronto and the GTA" under the heading; the
forms and the side cards are unchanged. **Case studies, services, prices, guides and area pages** take the day tokens
with no change to their markup; inner page headings get a smaller version of Home's glow.

**Header**: the wordmark (its Λ's in `--signal-ink`, so they read on paper), Services, Prices and Contact on wide
screens, the Work | Story switch, and the menu button. The old header button is gone: each page's own main button does
that job. **Footer**: the close (the availability line from `src/data/site.ts` → `availability` as its heading, with a
status dot, lime while open; the email in a box with a copy button; the free check, phone and WhatsApp; the profiles as
icons), then the link columns, the big wordmark and the small print. The close is left out on the contact pages, as
the round 12 opening was.

**Home's prices**: each core service's price sits under it in "What I do" ("Setup, $650", "From $1,950", "With a
website, $3,350"), with "Canadian dollars, plus tax." and a link to what each price includes; the hero gives the
starting price. The five-row price list lives on `/pricing/`. **Work cards**: the status tag reads "Live", "Live link
paused" (if the Nest & Rest address is switched off) or "In progress", and Home's work line drops "live" with it.

Removed (they served only the round 14 Home, and stay in git): `home/Cover.astro`, `home/Stage.astro`,
`proof/PhoneSpread.astro`, `proof/Spread.astro`, `proof/Message.astro`, `plain/WorkRows.astro` and `styles/live.css`.

## 5. Tests changed, and why

- `tests/unit/design-tokens.test.ts`: G3 allows `--pill-shadow` as a shadow token (the main pill's raised look, lime-lit
  at night and ink by day); `live.css` and `Stage.astro` leave the scanned and lime-allowed lists with the Home they
  served. Every other rule holds as written: font sizes are tokens, colours live in `tokens.css`, captures go through
  `MediaFrame.astro`, every hover has a keyboard twin, DESIGN.md lists every colour token.
- `tests/e2e/design-gates.spec.ts`, each with a "Round 15" note beside the change:
  - H2/H3, H4, H6, H7, H8: the hero is the H1 (with the face in it) and the button with its note; one button, no lime
    surface in the hero by day; the H1, button, starting price and face on the first screen from 375×812.
  - U1, U2: the header has no button (D5's rule now holds by construction) and its Work | Story switch marks the light
    you're on, with `aria-current` only on the page itself.
  - U4, S3: the main button is the theme's pill (`--pill-bg`): lime at night, ink by day. Checked by colour, as before.
  - S1: Home's order is hero, work, (reviews), where, what, details, questions. L1: only the questions' head is sticky.
  - M5: the photo that must show with reduced motion is the face in the H1.
- `tests/e2e/site.spec.ts`: the tests of the round 13–14 Home (the cover's sentence and price line, the stage and its
  three moments, the proof demo on Home, the price list, "Who will I work with?" and "How does it work?" on Home) now
  check the same promises on the new Home: the H1 says who, what and where; one portrait; every project and service is
  linked; the prices agree and say CAD plus tax; old links forward (`/#who` → `/about/`, `/#how` → `/about/#process`).
  The proof demo is tested on Samp's case study, where it lives. Phone budgets: Home 11 → 9 (7.94 measured), About
  10.25 → 10.5 (10.26), Contact 4.25 → 4.5 (4.34, the availability line).

## 6. For Mann

- **Look at both lights** on a phone and a laptop, and say if the day pages should stay day.
- **The availability line** (`src/data/site.ts` → `availability`): set `open: false` when you're booked up; the footer
  then says so.
- **Reply time**: still yours to write (`replyTime`); nothing on the site promises one.
- **The reference**: if you want closer or looser borrowing of its layout, say which parts.

## 7. The video pass (11 Dec 2026, the same day)

Mann sent a second screen recording of the reference on his phone and said "Look at the video". This pass brings the
look closer to the recording, frame by frame, while keeping his words, photos, projects, prices and brand. It overrides
sections 3 and 4 where they differ. Again nothing was copied: no words, images, illustrations, logos or code.

**Type.** The display serif is now Newsreader (OFL, Production Type), instanced with fontTools at its 16 pt optical
size: wider, calmer letters, closer to the recording's text serif than Instrument Serif's tall headline cut. Files:
`public/fonts/newsreader-latin-400-opsz16.woff2` and `…-italic-opsz16.woff2` (the sources), subset by
`scripts/subset-fonts.py` to `newsreader-400.sub.woff2` (13 KB, preloaded) and `newsreader-400-italic.sub.woff2`
(15 KB). A metric-matched Times fallback (`'Newsreader Fallback'` in `tokens.css`) keeps the swap from moving the page.
Instrument Serif's files are removed (they stay in git); `public/fonts/LICENSES.txt` lists Newsreader.

**Home** (`src/pages/index.astro`):

- *Opening*: the first screen is the light and the sentence. The lime light pours from the top edge (`--glow-core`, a
  new token, then `--glow`), and the headline with Mann's face and its one button sit at the foot of the screen, as in
  the recording. The button stands alone.
- *The sentence below it* (it peeks above the fold on a phone): "Websites start at $1,950. The website check is free: I
  look at your website and Google listing, then reply myself." The price stays on the first screen from 375×812.
- *Recent work*: the cards are bare, with the label only for screen readers; the one line under each card is gone on
  Home (the cards' tags say what each is) and stays on `/work/`. Phone cards are taller (7:8), as in the recording. The
  open card is a solid bezel with "Your business could be next." in grey serif and the free-check link.
- *Where I work*: the area names in a full-width sheet of hairline cells (two columns on phones, three from 48em), each
  with a pin; Scarborough says "Based here".
- *What I do*: the three services stacked on phones with large icon tiles; three columns with hairlines from 52em. The
  label is for screen readers. Each still has its sentence and its price.
- *Small details*: the heading is a statement, "Small details that help people book".

**Footer close**: left-aligned like the recording: the availability line as a quiet heading with its dot, the email in
its box, then the other ways to reach Mann. The profiles get a band of their own ("Find me elsewhere") as rounded
square buttons.

**Story** (`/about/`): the opening is the statement and one light button, at the foot of a first screen lit from the
top. The three prints moved to a band of their own after "How I got here". When the stack comes into view it deals
through once (each print flies off to the right and returns to the back, every 2.6 s) and then stops; a tap or the
round button moves on by one. Never with reduced motion, and nothing moves 15 s after load (gate M2).

**The night pill is cream** (`--pill-bg: var(--cream)` at night), as the recording's dark page has a light button. It
is one change in `tokens.css`: set `--pill-bg`, `--pill-fg`, `--pill-hover` and `--pill-shadow` back to their
`--signal` values to make it lime again. By day it stays ink.

**Short phones**: the wider serif runs the opening statements (Home and Story) to nine lines at 320 × 568, so below
48em they follow the screen's height (`--fs-h1-short`, 39px there; `--fs-h1` again from about 650px tall), and the
button stays on the first screen above the consent prompt (gates H4, H7).

**Header on phones**: at 360–390px the switch shows its icons only (☀ ☾), each half a full 44px square, with a
narrower gap before the Menu, so the wordmark keeps its clear space; at 320px the Menu takes the switch's place (both
lights are in the menu).

**No lone last words**: the wider serif wraps differently, so Home's headline keeps "and booked." together and a case
study's title keeps an ampersand with its neighbours ("Hair & Spa"), with no-break spaces (gates H8, R6). The opening
leaves 8rem of the next band in view (as Story does), so on a laptop the first work card starts by y = 1000 at
1440 × 900.

**Image sizes**: the page frame narrowed the columns, so the `sizes` of the case-study, proof, detail, logo and industry
images were measured again and corrected, and the work cards use widths of their own, so the browser cannot reuse a
larger file cached for another page (gate G1). Story's prints gain a 720px file, so a wide screen gets twice their
shown width (gate G2).

**Motion**: the blur entrances (`filter`) became `[data-reveal='soft']`, a fade with a small rise, since motion moves
only transform and opacity.

**Kept different from the recording, on purpose**: the wordmark and the menu button (Mann's brand); his face in the
headline; the published prices; the three common questions; the footer's link columns; lime instead of the
recording's yellow (Mann's palette rule); one round of the photo stack instead of an endless carousel; no copied
illustrations or client logos; the serif italic for captions instead of handwriting.

**Tests changed**, each with a "Round 15" note:

- `design-gates.spec.ts`: H4 finds the price in the sentence under the opening (`.intro__price`); M5/M7 checks the
  prices under each service in "What I do"; L3 skips a section heading that is for screen readers only (it is not
  drawn, so it has no edge).
- `site.spec.ts`: the copy map has Home's current H1; the hero test reads the free-check sentence and price from
  `.intro__say`; "What I do" and the quotable-Home test no longer expect a grey lead sentence per section (the areas
  sheet and each service's sentence are checked instead); the details heading is the statement; the phone header test
  checks the headline is the first words in the page and fully on screen, instead of its distance from the header;
  without JavaScript a phone shows the Work | Story switch and no Menu, and the footer reaches every page; the email
  is in `.ftr__mail`; the header's hairline is its own bottom edge, with a still "+" mark at each end; focus rings
  are ink by day and lime at night; the Story phone test checks the opening and the stack's new place.


## 8. Going live (12 Dec 2026)

Mann asked for round 15 to go live on 12 Dec 2026 ("Push and make it live").

- Checked before publishing: unit tests 187 / 187, the full browser suite 245 / 245 (twice: after the fixes for the
  wider serif, and again on the final build), and `npm run build:cloudflare` (pre-launch check: 0 errors; the two
  warnings are `ENQUIRY_TO_EMAIL` and `FORM_TOKEN_SECRET`, which live in Cloudflare and a build cannot see).
- The production branch (`ccr-96e3375f-xynmc5`) had not moved since round 14, so this branch was pushed to it as a
  fast-forward (28f9a3b → 22e6cfd). Cloudflare's Workers Builds built it with `npm run build:cloudflare` and deployed
  mannpatel.me (build `550c78ef`, version `d65056b7`).
- GitHub's automatic "pages build and deployment" run fails on this branch, as it did on round 14's commit. The site is
  not served from GitHub Pages; turning Pages off in the repository's settings would stop that run.
- **Rollback**: Cloudflare → *Workers & Pages* → `mann-patel-website` → *Deployments* → the previous version
  (round 14) → *Rollback* (instant). In git: `git revert 22e6cfd a09815b` on the production branch and push.
