# 44 · "Cut": the rebuild of 21–22 December 2026

A local rebuild of every public template, from Mann's brief of 21 December 2026. Nothing here has been committed,
pushed or deployed. This file records the decisions so the next person can follow them.

## The one idea

The cut in the Λ of the wordmark (17.354°) is the only motif. It appears as the lime diagonal on the portrait, the
Krish switch and the section edges. It is never used as decoration anywhere else. The pages are built from three
surfaces:

- **Ink opening.** The name at full width, the portrait and the offer.
- **Warm paper.** The work and the answers.
- **Quiet ink close.** "Let's talk." and the footer.

## Type, grid, colour

- **Type.** Geist throughout. Newsreader italic is used only for "booking easy.". Geist Mono is used for indices.
- **Display size.** `--fs-display` runs from 42px on phones to 77px at 1440 and 95px at 1920. The H1 always breaks as
  "I build websites / that make / booking easy.", because `.hero__keep` and `.em` don't wrap.
- **Grid.** 12 columns from 64em (7 for the message, 5 for the portrait) and 4 on phones.
- **Breadcrumbs.** The trail sits inside `.container`, so it starts on the same edge as the H1.
- **Colour.** Every hex value lives in `src/styles/tokens.css` and is listed in DESIGN.md → Colour (unit test C6).
  - Lime is used only for the Λs, the main action and the cut. Its budget is checked by design gate C1.
  - Project tones (22 Dec):
    - `--tone-krish`, `--tone-nest` and `--tone-samp` come from each project's own screenshot, lightened to paper.
    - On these tones, ink measures at least 15:1 and `--text-3` at least 5.46:1.
    - `--krish-night` sits behind the Krish capture while it loads.

## Home (src/pages/index.astro)

- **Copy.** Exactly the brief's §05 copy, at most 95 visible words (checked by seo-check EXACT for `/`).
- **Opening (Study A).** The name sits above an asymmetric hero. From 40em the portrait fills columns 6 or 8 to the
  end and stands on the edge between ink and paper. Study B was rejected and is not in the build.
- **Selected work.** The page takes the colour of the work:
  - Each project has a tone layer in `.tones`. The item crossing the middle of the screen, or the one under the pointer
    or keyboard focus, fades its tone in. Only opacity changes, which keeps within the motion gate.
  - Krish is shown in `KrishSwitch` (Website ↔ Quote form; `aria-pressed`; a lime diagonal of 280–420ms). The capture
    takes 8 columns from 64em, with the caption at the foot of the text column.
  - Nest & Rest (02) and Samp (03) are large 16:10 first screens, side by side from 40em, each with a numbered title
    that links to the case study.
- **Services.** Five rows, each with its action. Then the close.

## About (src/pages/about.astro), reworked 22 Dec after "I don't like this redesign"

The page now runs in this order:

1. **Opening.** The brief's line, "I'm Mann. I build websites in Scarborough, and I'm building a service business of my
   own.", beside the real portrait. `PageHead` has a new `media` slot for the portrait.
2. **What my own business taught me.** One decision, shown with the live Nest & Rest screens: let people check the
   price, or reach the owner, without hunting for it. The longer biography (Mann's confirmed words) is in a closed
   `<details>`.
3. **Handover and ownership.** A two-column table of who owns each account, and what happens at launch and if you stop.
4. **The rest.** How a project works (`#process`), Where I'm going (labelled as a plan) and Find me elsewhere.

"At a glance" and "Where I stand" repeated the same points and were removed. Their old anchors (`#glance`, `#rules`,
`#businesses`) now forward to the section that answers the same question.

## Work

- **Order.** Projects appear in the same order and with the same numbers on Home, /work/ and in the footer: 01 Krish,
  02 Nest & Rest, 03 Samp. The content `order` fields changed to match, and test R12.3 was updated with the reason.
- **Small details.** Each crop sits whole in the same 4:3 box, so the rows line up.

## Second pass, 22 Dec (after "Go through the request of mine again")

The brief was read again line by line, and these places were brought into line with it:

- **Header and menu.**
  - Home has no header logo: the full-width name in the opening is the home link, as the brief asks.
  - Every other page shows the small cut of the wordmark: 15px tall on phones and 16px from 1024 (gate C4).
  - The header is not sticky. It scrolls away, so nothing floats over the work. This changes the 18 Nov decision.
  - Contact stays visible on phones as a plain link, which reverses the 14 Nov removal.
  - Everything else is in a `<details>` menu that works without JavaScript. Escape closes it and returns focus. A
    click in the space around it also closes it.
  - The menu holds the main pages, every service, the work, the areas and trades, Privacy and Terms. It also has
    "Privacy choices", but only when GA4 is set.
  - The free check, email and phone sit under the main pages, so they are on the first screen at 320 × 568,
    375 × 667, 390 × 844 and 844 × 390. On landscape phones the first column takes two of the three.
- **Footer.**
  - Home's footer is exactly the brief's text: "Let's talk.", the email and the number, then "Scarborough, Toronto",
    Privacy and Terms.
  - Inner pages add a compact index and the profiles.
  - The live Nest & Rest site is labelled by its address, so it isn't confused with the case study of the same name.
- **Page heads with a portrait** (`PageHead` `media`).
  - The words take 5 of 8 columns at 40em and 7 of 12 at 64em. The portrait takes the rest.
  - On phones the portrait sits above the words, two columns wide. Before this, it was 67px wide at 768.
- **/work/.** The small details are a swipe row on phones, with the site's dots. A phone screen went from 7.6 to 5.3
  screens tall.
- **/services/.**
  - All five prices are on the page, with "Canadian dollars, plus tax." under the five services.
  - The Website fix and Website care rows carry their prices.
  - "Online booking" and "Review management" link straight to their sections, as the SEO audit set up.
  - "Where do you work?" is back on `#faq`, with its FAQPage, and the old `#where` link from Home goes there.
  - The page stays under seo-check's 1,000-word limit (about 980 in the production build). To get there:
    - the Details links name their service in `aria-label`;
    - the add-ons' "Open one to see…" line is off on this page (`ServiceDetails` `note={false}`);
    - the "Also" rows are one short line each. The Guides row stays, as the SEO audit's link into the guides.
- **/pricing/.**
  - The website and the booking website stand side by side from 64em, with the other three as rows under them.
  - The 15-minute call link is back beside the free check, once `bookingUrl` is set (it had gone with the old cards).
- **Home's opening on a landscape phone.** The portrait runs into a flexible last row, so the free check sits above
  the consent bar at 844 × 390 (gate H7).
- **Smaller fixes.**
  - Tap targets of at least 44px for footer, breadcrumb and "more" links.
  - `data-src-w` and `sizes` that match the drawn size for the Krish switch, the portraits and the About details.
  - Forced-colours borders for the Krish switch.
  - The Krish images load on intent (pointer, focus or touch), not on idle.

- **Fixes found in the last QA pass.**
  - The header wordmark's size rules hadn't reached the svg, because Astro scopes a component's classes. They now use
    `:global()`. The mark is 15px on phones, 13px on 320px phones so it isn't squeezed, and 16px from 1024.
  - On the menu's first column, the free-check button had lost its lime fill (`.menu__col a:not(.btn)`).
  - The Krish quote capture ended in a white strip: its last 122 of 1,800 rows are the start of the next section on
    Krish's page. From 40em it is drawn 7.5% taller than the frame, so they fall outside. (Fixed after the first live
    push of 22 December; an earlier CSS change had not removed it.)
  - Two 320px fixes that CI found on the live commit (888cead): its browser sets text a little wider than the one used
    here. Home's opening is a step smaller up to 360px (the H1 is 40px at 320, `--fs-display-narrow`), so the phone
    number clears the visit-counting prompt (it had overlapped by 5px, and one more line hid it). About's title keeps "of my own." together, so "own." is
    never left alone.
  - Buttons put their focus ring 4px off again.
  - /pricing/ names the free check "Free website check", as the form, the footer and the button do.

## Route checklist (production build)

Every route of the starting inventory is accounted for. The production sitemap has the same 30 URLs as the production
build of the starting commit.

| Route | Status |
| --- | --- |
| `/` | Rebuilt: the brief's copy, at most 95 words, with the Krish switch |
| `/work/`, `/work/krish-consultancy/`, `/work/nest-and-rest-cleaning/`, `/work/samp-hair-spa/` | Rebuilt in the order 01 Krish, 02 Nest & Rest, 03 Samp. Each has its demo: the quote draft, the price builder, the request card |
| `/services/` and its 6 service pages | Rebuilt around the five rows and their actions. `/services/website-redesign/` and `/services/website-care/` are kept |
| `/services/ai-receptionist/` | Pilot detail page in the preview build only. It is left out of the production build, the sitemap and the offer markup. The fifth row links to `/contact/?service=ai-receptionist#brief` |
| `/pricing/` | Rebuilt: the two websites side by side from 64em, then the rest. The price tools are kept |
| `/contact/`, `/contact/received/`, `/start/`, `/start/fit/`, `/start/resources/`, `/start/booked/` | Restyled. The forms, multi-select needs and preselected URLs are kept. The start flow and the success pages are noindex |
| `/about/`, `/vision/` | Rebuilt (About), restyled (Vision) |
| `/guides/` and 8 published guides | Restyled. The draft guide stays out of production, as before |
| `/web-design-scarborough/`, `/web-design-north-york/`, the 2 industry pages | Restyled. The 4 draft area pages stay out of production, as before |
| `/privacy/`, `/terms/`, `/free-check/` (noindex), `404` | Restyled |

## What changed in the tests, and why

- **Footer column labels** are now `<p class="ftr__h">`, not headings (seo-check "footer labels"). site.spec now expects
  `P` elements with those names.
- **R12.3** now expects Nest & Rest before Samp on /work/ (see Work).
- **Second pass, 22 Dec.** About 60 expectations were updated to match the brief's Home, header, menu and footer. Each
  one has a "Cut" comment.
  - Old classes such as `.meet__print`, `.svc__price`, `.wc__*`, `#site-menu` and `header a.wordmark` gave way to the
    new markup.
  - Home: no prices, no FAQ, and a two-line footer.
  - Fit-check need labels are now the five service names plus "Help me decide", with a Continue button, because more
    than one need can be chosen.
  - "One surface" became "three surfaces" (ink, paper, ink).
  - The pricing layout test now checks the brief's side-by-side pair.
- **Page budgets.** Two budgets went up, with the measured reasons in the test:
  - the Nest & Rest case study to 9.5 screens, because the #try price builder adds about 1.3;
  - /contact/ to 4.6, because the footer index adds 62px.
- **Hidden elements.** The tap-size and fixed-element checks now skip elements that aren't shown (`checkVisibility()`).
  The closed menu's links are laid out but hidden.
- No meaningful test was deleted. Where a test pinned the old design (old Home strings, the services phone, rolling
  prices), its expectation was changed to the new design, with a "Cut" comment that says why.

## Not verified here

- The reference sites could not be opened: the network blocked them.
- Cal.com: `bookingUrl` is `https://cal.com/mannpate.me/intro-call`. It reads like a typo, but it is the Cal.com username:
  on 22 Dec 2026 it opened the 15-minute Intro Call, and the `mannpatel` spellings were 404s. No booking was made.
- Samp Hair & Spa: the case study says "shown with permission". Mann confirmed the permission on 22 Dec 2026.
- Lighthouse and visual checks ran on the local Node build only, not on Cloudflare.
- These were not run, because they reach live endpoints or need secrets:
  - `npm run build:cloudflare`, which calls `indexnow.mjs snapshot`. A Cloudflare-target build was made by hand
    instead, and the prelaunch check passed on it.
  - `check:redirects`, which tests the live domain's redirects.
  - `check:enquiry`.

## Components no longer used by a page

Faq, LiquidLogo, WorkCards, DetailStrip, Testimonial and PriceCards are still in `src/components/`, but no page uses
them now. They are kept for the owner to decide whether to delete them.

## Rollback

Every change is uncommitted in the working tree. To undo it, discard the working-tree changes (and remove the
untracked files listed by `git status`), or keep the files you want. The production rollback point recorded before
this work (04bd65f/65d9bdf) is unchanged.
