# Round 13: "Proof" (10–11 Dec 2026)

Mann's brief ("Claude Code commission · mannpatel.me"): redesign the whole portfolio so that it shows the work, with
the confidence in type, personal presence and presentation of work of Daniel Sun's portfolio (danielsun.space), but
with its own composition, artwork and interactions. Two visitors have to be served at once: a designer who inspects
how the site is made, and a Scarborough salon owner with 30 seconds.

Branch: `claude/charming-knuth-1d6155` (round 12 is `87c247b`, so the whole round can be reverted to it). Nothing was
deployed: public deployment waits for Mann's instruction.

## 1. What was protected

- **The logo.** `public/brand/*` and the inline wordmark in `src/components/ui/Wordmark.astro` are untouched (no diff against round 12): the same SVG
  paths, letter spacing, the two lime Λ's and their colour assignments. No font is set in place of the logo anywhere.
  The comparison is in §9.
- **The colours.** The tokens are the round 12 values, unchanged: night `#0B0B0A` (`--bg`), cream `#F2F1EC`
  (`--text`), lime `#D4F84A` (`--signal`) and the muted `#74746C` (`--control`). `#74746C` on night is 4.18:1, enough
  for control edges and underlines (3:1) but not for small text (4.5:1), so small grey text keeps the lighter
  `--text-3` `#8D8C86` (5.84:1), as before. Cream on night is 17.4:1 and lime on night 16.3:1. Unit gate C2 still fails any hex outside `tokens.css`. Screenshots keep their
  own colours.
- **Everything search and the forms depend on**: routes, anchors, canonicals, `<title>`s, descriptions, structured
  data, the sitemap, robots, the consent banner, the legal pages and the enquiry endpoint contract (`/api/enquiry`).
  One wording change matters for search; it is in §6.
- **Mann's uncommitted work**: there was none when the round started (`git status` clean at `87c247b`).

## 2. The reference, studied

Studied at 1440 and 390 from stills and a computed-style probe (home, story, one case study), 10 Dec 2026. Daniel's
copy, illustrations, assets, source and signature compositions stay with him: none of them is in this repository,
and the reference screenshots were kept out of it.

| What Daniel's site does | What it makes possible | Mann's own move |
| --- | --- | --- |
| A first-person sentence as the H1, in a text serif (LT Superior Serif, 64px on 72, tracked −3px) over a plain sans (Inter Display, 16px) for everything else. | A person speaks before any work is shown; the serif reads as voice, the sans as information. | A two-line claim about the client's moment, not about Mann ("I design the moment / someone decides to book."), in Instrument Serif, a condensed display serif, at up to 101px; Geist (the logo's face) does the rest and every price stays in Geist's tabular figures. The sentence under it carries name, trade and place. |
| A drawn frame: hairline column rules with corner ticks bound the content, and sections butt against each other on those rules. | The page looks drafted and deliberate, which is what a designer visitor checks first. | No drawn grid. One fine lime line, the annotation from the customer's question down to the crop, starts on a column line that the footer's rule starts on too. One measured line instead of a frame. |
| Work as large framed device shots right after a one-line credential; each case study opens with "Long story short" and tag clouds of services and tools. | Proof arrives within one screen, and the case reads as a story. | The first screen holds a real crop of an interface at reading size (no device mock-up), and every case opens with three things: the customer's question, one magnified detail of the real screen, and the design choice in one sentence. Where a flow is the point, the page shows the flow itself: Samp's three booking steps, Krish's quote form as an inert demo. |

Motion that could only be judged from stills, so it was not copied or measured: whether the glow at the top of the
cover moves, the Works/Story switch's transition, and any hover or scroll movement on the work cards.

## 3. Baseline

- **Crawl**: every page in the round 12 build's sitemap and every internal link found on them, checked for status,
  title, canonical, H1 and links (`/no-such-page/` for the 404).
- **Flows exercised before changing anything**: the phone menu (open, Escape, focus return), `/contact/?package=check-up#check`,
  `/contact/#brief`, the free check with business name only and with website only, the error path and Back, the
  email-app fallback, the consent banner (port 4323 build).
- **Baselines captured**: Home, Work, Samp, Pricing and Contact at 1440 × 900 and 390 × 844, first screen and full
  page; the unit suite (177 passing) and the full browser suite on the round 12 build.

## 4. Art direction

### The cover (Home)

- Typographic: the two-line headline, the sentence with Mann's real photo (48px, 64px from 64em), the two actions and
  the prices in the open ("Prices · Websites $1,950 · Google listing setup $650 · CAD, plus tax"). The small wordmark
  is the header's, intact.
- **One genuine interface crop in the first viewport**: Samp Hair & Spa's mobile appointment control, captured on the
  preview on 10 Dec 2026, with the single lime annotation from the question "Can I book from my phone?". On a phone
  (< 48em) the crop is a band from edge to edge under the buttons.
- **Headline comparison, in the real layout** (1440 and 390): "I design the moment someone decides to book." against
  the shorter "I design the moment you get booked." Both render at the same height (203px at 1440, 81px at 390),
  because the first line, the same in both, sets the size. The shorter one leaves a ragged hole after its second line
  and moves the subject from the customer to the owner. Kept the brief's line.
- **Prototype sizes**: the hero, a case opener and the footer were prototyped at 390 and 1440 before the pages were
  built.

### The signature interaction (`src/components/proof/ProofFigure.astro`)

The crop of Samp's booking button has a "See the full screen" button. Pressed, the crop pulls back to the whole phone
screen with the crop's top-left corner held still (a small lime corner marks it), the annotation shortens into a tick
at the start of the caption, and the caption says what you are looking at. "Close up" returns to the detail. The two
buttons are a pair (`aria-pressed`), and the project link ("View the project") is a separate link that works with or
without the demo.

- Geometry: one image, scaled and translated with `transform` in container-query units inside a `clip-path` window, so
  the move is compositor-only and the layout never shifts (CLS 0).
- Timing: 520ms (`--dur-4`) for the pull-back, and the caption's tick draws in 320ms (`--dur-3`) once it lands;
  presses answer in 160ms (`--dur-1`).
- Below 64em the crop is a band that grows downward to the whole screen, and the two buttons sit above the question,
  as they do on wide screens, so the band grows away from them. (Found in the final pass, 11 Dec 2026: with the
  buttons under the band, "See the full screen" pushed "Close up" off a 390px screen.)
- Reduced motion: the states switch without movement. No JavaScript: the readable crop shows and the buttons are not
  offered.
- Tested by "the proof: …" in `tests/e2e/site.spec.ts` at 1440 and 390, on Home and the Samp case, with and without
  reduced motion: state, `aria-pressed`, caption, the held corner (from 64em), the buttons not moving, and the project
  link independent of the demo.
- Recordings: `docs/captures/r13/proof-interaction-1440.webm` and `-390.webm` (Playwright, Chromium, local
  production build).

### Rhythm

Home on desktop runs **close crop** (the cover) → **wide composition** (Nest & Rest's live screen with its price
magnified, `Spread.astro`) → **words** (Krish's quote pass and the WhatsApp message it writes, `Message.astro`) → the
**quiet text index** of all three projects. Round 12's plain answers follow (what I do, what it costs, who you work
with, how it works, three questions); the footer asks the last one.

## 5. Surfaces

- **Header**: the wordmark, Work, Services, Prices, About, Contact and the free-check button (outlined while the page's
  own main button is on screen). On phones: the wordmark, Prices and Menu; on the narrowest phones (under about 380px)
  Prices leaves the header to keep the wordmark's clear space, and is the first link of the cover's price line and of
  the menu. The menu sheet holds the six pages, the free check, email and phone; Escape closes it and focus
  returns to Menu; deep links into the sheet's pages work.
- **Case studies** (`src/pages/work/[id].astro`): each opens with the question, the detail and the design choice
  (`DetailFigure.astro`; Samp's opener is the interactive `ProofFigure`).
  - *Samp Hair & Spa*: "From the button to a request." shows the three real steps on a phone (pick a service; pick a
    day and time, closed days struck through; leave a name and contact details), and says plainly that the salon
    confirms by phone or email, so the site never claims a booking it can't guarantee. The preview disclosure
    ("Preview site, not launched yet") stays.
  - *Nest & Rest Cleaning*: the detail is the estimate's price and scope on the live site; the page says it is Mann's
    own business, and that the website is live while the business opens in summer 2027.
  - *Krish Consultancy*: the travel enquiry form as an inert demonstration (`QuoteDemo.astro`) with sample data
    (Return, Nairobi → London, 12 Feb 2027, one traveller, Economy). Submitting writes the exact message the real site
    would hand to WhatsApp (format checked against the real `wa.me` link) into the page. It never opens WhatsApp, sends
    nothing, stores nothing and holds no personal information.
- **Home and service pages** lead with a project; the Scarborough and North York pages are kept.
- **Pricing**: CAD, tax, scope and deposit; $1,950 and $650 come from one source (`src/data/packages.ts`) everywhere.
  On phones each amount sits beside its package name. Choosing a package sets the enquiry form's package
  (`/contact/?package=…`).
- **About, Vision and guides**: the real portrait, one verifiable own-business story (Nest & Rest, live at
  nestnrestcleaning.com), and long-form type for the guides.
- **Contact**: endpoint contract unchanged. Input is kept on errors and on Back; the free check accepts a business
  name alone or a website alone; the email-app fallback tells the visitor to send the email; success shows only after
  the server's acknowledgement (tested with fixtures).
- **Footer**: "Where do your customers get stuck?", the free check, email, phone and WhatsApp in plain sight, and a
  fine lime rule that starts on the cover annotation's column line.

## 6. Type, motion and search

- **Audition** (`Instrument Serif 400 + Geist` against `Archivo wdth 118 / 600 + Geist`, the full cover at 1440 and 390):
  Archivo's wide grotesque at 600 echoes the logo's geometric capitals and competes with them; it also needs much
  more width for the same line, so the headline has to drop a size to stay on two lines. Instrument Serif contrasts with the wordmark, sets
  the line in 8.6em and reads as a voice. Prices stay in Geist (tabular figures): the serif's numerals are lighter and
  less clear at small sizes.
- **Files**: self-hosted subset WOFF2 (`public/fonts/instrument-serif-400.sub.woff2`, 10 KB; Geist subsets 24 KB and
  15 KB), `font-display: swap`. Geist is preloaded; the serif is not, and its metric-matched fallback (Times at
  82.5%, measured with fontTools) keeps the headline's line breaks while it loads.
- **Motion**: presses 140–200ms, reveals 400–550ms (`--dur-1` 160ms, `--dur-4` 520ms; unit gate M1). Text is visible
  on the first paint. Reduced motion sets every duration to 0. No cursor replacement, scroll hijacking or preload
  gate (e2e "removed effects stay removed").
- **Search trade-off (for Mann to accept or reverse)**: the Home H1 was "Web design and Google listings for Toronto
  small businesses."; it is now the brief's headline. The `<title>` ("Web Design & Local SEO in Scarborough, Toronto"),
  the description, the structured data and the sentence right under the H1 ("…a web designer in Scarborough. I build
  websites and booking flows for Toronto businesses.") still carry the service and place. Google weighs the H1 less
  than the title, but it is a change from the SEO audit's rule, so the tests now hold the sentence to it instead.

## 7. Gates changed, and why

Every change is to a test's premise, not a loosening to get green:

| Gate | Change | Reason |
| --- | --- | --- |
| G3 (unit) | Type-only imports of `data/captures` are not "readers"; every `src/components/proof/*.astro` must use token colours only. | The cover receives its proof as a prop; the proof components are the only ones that draw captures. |
| G5 (unit) | ProofFigure, DetailFigure and Footer may use lime. | The brief's one fine annotation, and the footer rule aligned with it. |
| C1 | `.proof, .df, .ftr__rule` are exempt from "one lime mark per screen". | They are 1px hairlines; the free-check button is still the only lime surface on a screen (H2/H3 checks that). |
| G1/G2 | The shown width is the larger of layout and transformed width. | The proof image is scaled with `transform`. |
| H2/H3 | The cover holds the head, the sentence, the actions and the proof. | New structure. |
| H4 | From 375 × 812, at least 30% of the proof crop is on the first screen. | The brief's "one genuine interface crop in the first viewport", now enforced. |
| H6 | The LCP may also be the proof image. | It is the cover's priority image. |
| H8 | The H1 is two set lines, never a single word on a line. | New headline. |
| S1 | Home runs hero, two projects, the work index, then round 12's questions. | The brief: Home leads with a project. |
| S2 | The work index is left out of "no project linked from two sections". | The index lists every project by design (close → wide → index). |
| R5 | Content wholly clipped by an overflow box is not compared for overlap. | The folded part of a phone write-up was counted as overlapping the next section. |
| Phone budgets | Samp 7.75 → 9.5 screens, Nest & Rest 7.75 → 8.25. | The brief's case openers (+0.6) and Samp's booking path (+1.2). |
| New: the proof | "See the full screen" / "Close up" at 1440 and 390, Home and Samp, with and without reduced motion. | The signature interaction had no test; it caught the phone bug above. |
| Home copy tests | The H1, sentence, portrait size (48/64px), actions ("View the project") and footer actions follow the new cover. | New copy and structure; prices, hrefs and the free check's one name are still checked. |

## 8. Checks run

All on the final build of this branch, 11 Dec 2026.

**Preview it yourself**: `npm install`, `npm run build`, then `npm run preview` (the local Node server at
http://127.0.0.1:4321/, enquiries written to `.data/enquiries.jsonl` instead of sent). Nothing is deployed.

| Check | Result |
| --- | --- |
| Production build (`npm run build`) | Passes |
| Unit tests (`npm test`, vitest; tokens, contrast, type, motion, prices from one source) | 177 / 177 |
| Browser tests (`npx playwright test --trace off`; Chromium; the file-delivery, no-delivery and consent builds) | 245 / 245 |
| WCAG 2.2 A/AA (axe) | No violations on every page at 375, 768 and 1440; again with the phone menu, the consent prompt and a question open; and on each page's own test with motion on |
| Viewports | 320, 360, 375, 390, 414, 480, 600, 768, 900, 1024, 1280, 1440, 1680 and 1920 (no sideways scroll); 844 × 390 landscape (cover, headline ratio, consent prompt) |
| 200% zoom | 1280 × 900 at 200% (640 CSS px): nothing scrolls sideways, no two controls overlap |
| Keyboard | Skip link, focus order, visible focus, the menu (Escape closes it, focus returns to Menu), the proof buttons, the swipe rows |
| Touch | Every control outside running text is at least 44 × 44 px at 320, 390 and 768 with touch emulation |
| Reduced motion | No running animation; the proof switches without movement; hover and press change colour only |
| No JavaScript | Every page readable; the proof shows its readable crop without the buttons; phone buttons fall back to the contact page |
| Forced colours | Buttons keep an edge, focus rings show, chosen and current marks survive |
| Console errors | None on any page |
| CLS | Under 0.01 at every tested width (browser test); 0 in all nine Lighthouse runs |
| Contact flows | `/contact/?package=check-up#check` opens the free check; `/contact/#brief` the full brief; answers kept on Back and on errors; the check accepts a business name alone (recorded once) or a website alone (accepted with a fixture); the email-app fallback says the email app should open and nothing is sent until the visitor presses send there, and posts nothing; success only after the server's acknowledgement |

**Lighthouse 13.8.0**, mobile preset with simulated throttling, three cold runs per page (a fresh Chrome each run),
against the local production build:

| Page | LCP, three runs | Median LCP | CLS | Performance | Accessibility | Best practices | SEO |
| --- | --- | --- | --- | --- | --- | --- | --- |
| Home | 1888, 1879, 1882 ms | **1882 ms** | 0 | 99 | 100 | 100 | 66 |
| Samp Hair & Spa (heaviest project, 242 KB first load) | 1246, 1282, 1232 ms | **1246 ms** | 0 | 100 | 100 | 100 | 66 |
| Contact | 1297, 1288, 1238 ms | **1288 ms** | 0 | 100 | 100 | 100 | 63 |

The only SEO miss is "page is blocked from indexing": this build has `SITE_INDEXING=false` (from `.env.example`), so
every page says `noindex`. A production build with `SITE_INDEXING=true` and `PUBLIC_SITE_URL` set allows indexing. The LCP element is the proof image on Home, the design-choice sentence on Samp and the lead
paragraph on Contact.

**Before and after** (first screens, the live round 12 site on 10 Dec 2026 against this build):
`docs/captures/r13/{home,work,work_samp-hair-spa,pricing,contact}-{1440,390}-before-after.jpg`.

## 9. Brand comparison

The live site (mannpatel.me, round 12) and this build, captured at 2× pixel density at 1440 and 390:

- **Wordmark element**: the same box (1440: 171.14 × 16 px at 45.91, 26; 390: 149.75 × 14 px at 16.52, 27), the same
  viewBox (`86 0 7595 710`), the same paths, the same fills (`rgb(242, 241, 236)` letters, `rgb(212, 248, 74)` on the
  two Λ) on `rgb(11, 11, 10)`. `src/components/ui/Wordmark.astro` has no diff.
- **Logo pixels**: the wordmark crops from both sites differ in 0.00% of pixels, largest channel difference 0
  (`docs/captures/r13/brand-logo-pair-{1440,390}.png`).
- **Logo covered**: with the wordmark blacked out, the first screens differ in 19.3% of pixels at 1440 and 38.9% at
  390 (`docs/captures/r13/brand-covered-pair-{1440,390}.jpg`): the page changed, the logo did not.
- **Colour tokens**, read from the computed styles of both sites: `--bg #0b0b0a`, `--text #f2f1ec`,
  `--signal #d4f84a`, `--control #74746c`, `--text-2 #b3b2ab`, `--text-3 #8d8c86`. All the same.

## 10. Resources and licences

| Resource | Use | Licence |
| --- | --- | --- |
| Instrument Serif (Instrument, via @fontsource/instrument-serif 5.3.0) | Display type | SIL OFL 1.1, no Reserved Font Name (`public/fonts/LICENSES.txt`) |
| Geist, Geist Mono (Vercel, geist 1.9.2) | Text, UI, figures | SIL OFL 1.1 |
| Playwright | Browser tests, captures, recording | Apache-2.0 |
| axe-core (@axe-core/playwright) | Accessibility checks | MPL-2.0 |
| Lighthouse | Performance runs | Apache-2.0 |
| Screenshots of Samp Hair & Spa, Nest & Rest and Krish Consultancy | Proof crops | Mann's own work for his clients and his own business; Samp's preview photography is labelled stock on the site |

## 11. Not verified here

- Delivery of a real enquiry by email (the preview uses file delivery; the tests use fixtures).
- Google Analytics with a real measurement ID (tested with a stand-in ID on the consent build only).
- WhatsApp: `wa.me` is blocked from the build environment; the message format was read from the link the real form
  builds.
- The live Samp and Krish sites after their launches (captures are from 10 Dec 2026).
- Cloudflare: the production adapter builds, but nothing was deployed.

## 12. Emulated, not physical

Every viewport, touch, reduced-motion, zoom and forced-colours result here comes from Chromium (Playwright) with
emulation. No physical phone, tablet, Safari or Firefox was used. Mann should check the cover and the "See the full
screen" interaction on his own iPhone before launch.
