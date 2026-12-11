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

Type: Instrument Serif now has its italic (`public/fonts/instrument-serif-400-italic.sub.woff2`, subset by
`scripts/subset-fonts.py`, OFL; `public/fonts/LICENSES.txt`). It sets section names ("Recent work", "How I got here"),
the captions on the details strip and the Story page's prints. Nothing else changed in the type scale.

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
