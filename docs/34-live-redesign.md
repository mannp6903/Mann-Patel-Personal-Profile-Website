# Round 14: "Live" (11 Dec 2026)

Mann's request, with his portrait attached: "look at this my website looks boring for real make it live man. Use your
creativity and motion graphics also add this image in the home page." He also linked a reference, "Jake Sinclair -
Design Leader", as a `share.google` short link.

**The reference was not studied.** The short link redirects to `www.google.com`, which this build environment's network
does not allow, so the page never loaded. No host was guessed and nothing was borrowed from it. If Mann sends the
portfolio's own address, it can be compared against this round.

Round 13 ("Proof", `docs/33-proof-redesign.md`) still holds wherever this file is silent. This round changes Home only;
every other page is as round 13 left it.

## 1. What was protected

- **The logo**: `src/components/ui/Wordmark.astro` and the brand SVG have no diff.
- **The colours**: no new colour. Lime (`--signal`) gets two new jobs on Home (section 3); every other token is
  unchanged.
- **Routes, anchors, titles, canonicals, structured data, sitemap, robots, consent, legal pages and contact delivery**
  are unchanged. Home keeps every section id and adds one, `#samp`. `#hero` keeps its id, which the analytics read.
- **The free check** keeps its one name ("Get a free website check") and its link.

## 2. The idea

"Live" here means the page shows the work happening, and moves when the reader moves. Every motion has a job: it
shows a real moment from a project, or it follows the reader's scroll. Nothing is decoration for its own sake, and
nothing runs on its own.

**The stage** (`src/components/home/Stage.astro`) replaces the 48px face beside Mann's sentence. His own photo (the file
he sent, byte for byte, already in the repo at `src/assets/mann-patel-portrait.png`) is now the hero's centrepiece. Its
square edges fade into the page, and it stands in a soft light carried out from the photo's own green glow in the
site's lime. Around him are three real moments from his projects, each cut from the 10 Dec 2026 captures by
`scripts/make-moments.mjs`:

| Moment | Crop | Links to |
| --- | --- | --- |
| Krish Consultancy | "Get my fare on WhatsApp" | `#krish` |
| Nest & Rest Cleaning | the $116 first-visit price | `#nest-and-rest` |
| Samp Hair & Spa | "Book an appointment" | `#samp` |

A caption gives his town and his local time ("In Scarborough 9:47 PM"), filled by the existing clock script.
Without the script, it shows the town alone.

**On load** (one sequence, done by about 1.5 s, from the motion tokens):

1. The headline's words settle into place one after another. They move, but never fade, so the text is readable from
   the first frame.
2. The light comes up and Mann settles in.
3. The moments land, from the bottom one up.
4. Samp's booking button is pressed once, and a lime ring ripples from the tap.
5. The caption arrives.

Nothing repeats.

**As you scroll** (scroll-driven: it moves only while you scroll, and stops when you stop):

| Where | What moves |
| --- | --- |
| Cover | Mann lags behind the page. The moments drift up at three different speeds and turn slightly. The light fades and widens. |
| `#samp` (new) | Samp's phone rises into place and the annotation's leader line draws itself. The "See the full screen" interaction from round 13 is unchanged. |
| `#nest-and-rest` | The live screen tips up from lying flat, and the price detail lifts out of it. |
| `#krish` | The WhatsApp message writes itself line by line as you read down. |
| "What do you do?" | The three services sit on a path, found → chosen → booked, and a lime dot travels down it. |
| Question sections (from 64em) | A hairline draws beside each answer as it passes. |
| "Have you done this before?" (from 64em) | Pointing at or focusing a project row shows its capture beside the row, tipped in. |

## 3. Rules the motion keeps

- **Nothing loops.** WCAG 2.2.2 asks for a way to stop anything that moves on its own for over 5 s, so nothing does.
  The entrance is one-shot. Everything else is tied to the scroll position.
- **Compositor-only.** Only transform, opacity, translate, scale and rotate are animated. The Krish message is
  "written" by shrinking a cover, not by changing its text.
- **Three gates, all required**: the `js-motion` class (so no JavaScript means no motion),
  `prefers-reduced-motion: no-preference`, and, for the scroll effects, `@supports (animation-timeline: view())`.
  Browsers without scroll-driven animations show the finished, still page.
- **No cursor replacement, no scroll hijacking, no preload gate, no canvas, no new script.** The scroll effects are CSS
  (`src/styles/live.css`, loaded by Home only); the clock already existed.
- **Tokens only.** Every duration and delay comes from the motion tokens. The unit gates (M1, C2) now also read
  `live.css`.
- **Lime** gets two jobs, both on Home: the light behind the portrait, with the one tap ripple (`Stage.astro`), and the
  dot on the found → chosen → booked path (`live.css`). The light is a radial gradient, at most 24% strength. It is
  light, not a lime surface: the free-check button is still the only lime surface on any screen (gates H3 and S3).

## 4. Copy and order changes

- **The hero's second button**: "View the project" (Samp's case study) is now "See the work" (`/work/`). The stage
  shows three projects, so "the project" no longer pointed at anything on screen.
- **`#samp`** (`src/components/proof/PhoneSpread.astro`) asks the customer's question, "Can I book from my phone?". It
  gives the design choice in one sentence and links "How I built Samp Hair & Spa", the same way the Nest & Rest and
  Krish sections link their case studies.
- **"What do you do?"** lists the services in the order a customer meets them, so the path reads like the sentence
  above it ("get found, get chosen and get booked"): Google listings, Websites, then Booking and replies. The links and
  words are unchanged.

## 5. Layout

- **Wide screens (64em and up)**: the words in eight of twelve columns, the stage in the last four, both centred in the
  first screen. Eight columns, not seven, so that the headline, which is fitted to its column, stays at least 1.4
  times the size of every section title (gate H1).
- **Tablets and phones**: the stage opens the cover, above the headline. It gives way to the screen's height, so the
  headline, both buttons and the prices stay on the first screen (gate H4). Below about 15.5rem wide, it shows the
  portrait alone.
- **The shortest phones** (under 600px tall, such as 320 × 568): the stage follows the prices, so both buttons stay
  clear of the visit-counting prompt (gate H7).
- **A phone held sideways**: the words and the stage sit side by side.

**Nothing moves while the page arrives.** On a slow phone (4× slower processor, 1.6 Mbit/s, 150 ms latency) the first
version of this cover shifted by up to 0.32: the browser painted the words before the stage's markup had arrived, then
pushed them down. Three fixes, all on Home:

- On phones and tablets the stage's row is sized from the screen (`--stage` in `Cover.astro`), not from the stage, so
  the words are already where they end up before the photo has loaded.
- The headline's serif is preloaded (`BaseLayout.astro`), so it does not swap in and nudge the words.
- `<link rel="expect" href="#samp" blocking="render">`: the first paint waits until the whole cover has been read (a few
  KB). It points at the section after the cover because Chrome lets the page paint as soon as the target's start tag
  is read; pointing at `#hero` let it paint half a cover (0.017 shift at 1440). Browsers without it ignore it.

## 6. Gates changed, and why

Every change is to a test's premise, not a loosening to get green:

| Gate | Change | Reason |
| --- | --- | --- |
| H2/H3 | The cover holds the head, the sentence, the actions and the stage. The caption's live dot is not counted as a lime surface. | New structure. The dot is a status mark (G5), 8px, not a fill. |
| H4 | From 375 × 812, at least 30% of each moment, and of the portrait, is on the first screen. | The first screen's genuine crops are now the moments. |
| H6 | The LCP may be the stage's portrait. The entrance check counts clock-driven animations only, and now looks in `#hero` (it looked for a `.hero` class that no element has). | The portrait is the cover's priority image. Scroll-linked parallax is not an entrance. |
| H8 | The headline's lines are read once the entrance has finished. | The words settle in on load, so mid-flight they sit on different lines. |
| S1 | Home runs hero, `#samp`, Nest & Rest, Krish, the work index, then the questions. | Samp's crop moved out of the cover into its own section. |
| M5 | Under reduced motion, the stage's portrait is checked instead of the 48px face. | Same rule, new element. |
| G5 (unit) | `Stage.astro` and `live.css` may use lime. | Section 3. |
| M1, C2 (unit) | `live.css` is read by the token gates. | It holds Home's motion, so the same rules apply. |
| R3.1 | No lime surface, ring or border on the photo. The soft light behind it is allowed. | Mann asked for life. The light is a gradient, and his photo already has a green glow. One element (`.stage__glow`) to remove if he prefers. |
| R6.2 | The sentence stays plain. Around the photo there are only the three moments (links) and one caption, and no controls. | New stage. |
| Home copy tests | The portrait test, the hero's actions ("See the work"), the proof's section (`#samp`), the phone order (stage above the headline) and the no-JS test follow the new cover. | New structure; the hrefs, prices and the free check's one name are still checked. |
| Proof corner (site test) | The corner is read two frames after the scroll, not one. | On Home the phone rises with the scroll, and scroll-linked motion is drawn on the next frame. Nobody can press sooner. |
| Position budget | The work index at most 4,100px down on Home, from 3,200 (1440) and 3,400 (390). | `#samp` adds about one screen; measured 3,865 and 3,870. Home is still 10.97 screens at 390 × 844 (S4 allows 11). |

## 7. Checks run

All on the final build of this branch, 11 Dec 2026. See section 8 for what was emulated.

**Preview it yourself**: `npm install`, `npm run build`, then `npm run preview`. This runs the local Node server at
http://127.0.0.1:4321/. Enquiries are written to `.data/enquiries.jsonl` instead of sent. Nothing is deployed.

| Check | Result |
| --- | --- |
| Production build (`npm run build`) | Passes |
| Unit tests (`npm test`, vitest; tokens, contrast, type, motion, lime's allowed places, prices from one source) | 177 / 177 |
| Browser tests (`npx playwright test --trace off`; Chromium; the file-delivery, no-delivery and consent builds) | 245 / 245 (11.8 min) |
| WCAG 2.2 A/AA (axe) | No violations on every page at 375, 768 and 1440; again with the phone menu, the consent prompt and a question open; and on each page's own test with motion on |
| Viewports | 320, 360, 375, 390, 414, 480, 600, 768, 900, 1024, 1280, 1440, 1680 and 1920 (no sideways scroll; the stage's light is clipped at the page's edge); 844 × 390 landscape (words and stage side by side) |
| 200% zoom | 1280 × 900 at 200% (640 CSS px): nothing scrolls sideways, no two controls overlap |
| Keyboard | Skip link, focus order, visible focus, the stage's three moments (links to their sections), the menu, the proof buttons, the work rows (the capture preview also shows on focus) |
| Touch | Every control outside running text is at least 44 × 44 px at 320, 390 and 768 with touch emulation; the centre of the portrait is not a link |
| Reduced motion | No running animation: the words, portrait, moments and scroll effects are still (checked on `.cover__w`, `.stage__img`, `.stage__me`, `.moment__link`) |
| No JavaScript | Every page readable; the cover and stage are in their finished places; the proof shows its readable crop without the buttons |
| Forced colours | Buttons keep an edge, focus rings show, chosen and current marks survive |
| Console errors | None on any page (browser tests), and none in the 1440 and 390 captures |
| First paint on a slow phone | 0 layout shift in 18 runs (6 each at 412 × 915, 390 × 844 and 1440 × 900) with a 4× slower processor, 1.6 Mbit/s and 150 ms latency. Before the fixes in section 5: up to 0.32 on phones, 0.017 at 1440 |
| CLS (browser test and Lighthouse) | Under 0.01 at every tested width; 0 in all nine Lighthouse runs |

**Lighthouse 13.8.0**, mobile preset with simulated throttling, three cold runs per page (a fresh Chrome each run),
against the local production build:

| Page | LCP, three runs | Median LCP | CLS | Performance | Accessibility | Best practices | SEO |
| --- | --- | --- | --- | --- | --- | --- | --- |
| Home (274 KB first load) | 1505, 1504, 1504 ms | **1504 ms** | 0 | 100 | 100 | 100 | 66 |
| Samp Hair & Spa | 1227, 1289, 1242 ms | **1242 ms** | 0 | 100 | 100 | 100 | 66 |
| Contact | 1240, 1282, 1246 ms | **1246 ms** | 0 | 100 | 100 | 100 | 63 |

Home is faster than in round 13 (median 1882 ms, performance 99), although it now carries the portrait and three
moments: the portrait is the cover's one priority image, sized to its place (320 to 1080px wide), and the Samp crop
moved below the cover. The only SEO miss is "page is blocked from indexing": this build has `SITE_INDEXING=false`, so
every page says `noindex` (as in round 13).

**Captures** (`docs/captures/r14/`):

- `home-{1440,390}-before-after.jpg`: the first screen of the live site (round 12), round 13 and this build.
- `home-{1440,390}-scroll.jpg`: Samp, Nest & Rest, Krish and the services path, mid-scroll.
- `home-live-{1440,390}.webm`: the entrance, then a slow scroll through every live section (and, at 1440, the work
  previews on hover). About 30 seconds each.

## 8. Emulated, not physical

Every viewport, touch, reduced-motion and zoom result here comes from Chromium (Playwright) with emulation. No physical
phone, tablet, Safari or Firefox was used.

Scroll-driven animations need Chrome or Edge 115+ or Safari 26+. Elsewhere the page shows its finished, still state.
Mann should scroll Home on his own iPhone before launch: the stage, the Krish message and the path.

## 9. Not verified here

- The Jake Sinclair reference (section 1).
- Everything round 13 lists as not verified (`docs/33-proof-redesign.md` §11) still stands.

## 10. Going live (11 Dec 2026)

Mann asked for rounds 13 and 14 to go live on 11 Dec 2026 ("Push everything and make it live").

- The production branch (`ccr-96e3375f-xynmc5`) had moved on: the security audit fixes (PR #81: the enforced Content
  Security Policy, the enquiry API guards, safe JSON-LD, dependency updates) were merged into this branch first.
  One conflict, in `BaseLayout.astro`: both the escaped JSON-LD and Home's head slot were kept.
- Rerun on the merge: unit tests 187 / 187 (the audit added ten), the preview build, the full browser suite against
  the enforced policy (245 / 245), and `npm run build:cloudflare` (pre-launch check: 0 errors; the two warnings are the email
  secrets, which live in Cloudflare and a build cannot see).
- Published by pushing this branch to `ccr-96e3375f-xynmc5`. Cloudflare's Workers Builds builds it with
  `npm run build:cloudflare` and deploys mannpatel.me (`docs/05-launch-and-integrations.md` §4).
- **Rollback**: Cloudflare → *Workers & Pages* → `mann-patel-website` → *Deployments* → the previous version →
  *Rollback* (instant). In git: revert the merge on the production branch and push.
