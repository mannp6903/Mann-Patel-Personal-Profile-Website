# Round 18 "Showcase and prices" (13 Dec 2026)

> **Colours changed in round 19** (`docs/39-black-white-lime.md`): the scenes' discs are now lime (Krish, Nest & Rest)
> and black (Samp), and the price cards lime (Website, the free check) or black (the rest).

Mann asked, the same day round 17 went live: "Make sure you make a proper arrangement of pricing and also I didn't like
the websites showcase in that box structure can you please make it creative and make my work show in a good way. And
grab the current version of krish consultancy and change it in the showcase".

Three changes, all on the day (cream paper) pages. Round 17's colour code is kept and used more: each project takes a
tone, and each price card takes its service's tone.

## 1. The work, shown as scenes instead of boxes

Before: Home's `#work` and `/work/` showed the projects as a 2×2 grid of boxed cards (a screenshot on top, tags laid
over it, the name below).

Now (`src/components/work/WorkCards.astro`): each project is an open scene with no box around it.

- **The picture**: a desktop screen of the real site, and a phone screen of it standing in front at a slight tilt,
  both in front of a large disc of the project's tone with a thin orbit ring behind. The tones are Krish Consultancy
  coral, Samp Hair & Spa lilac, Nest & Rest Cleaning sky (`projectTone` in `src/data/tones.ts`). The phone shows Samp's
  booking card (its proof shot), Nest & Rest's phone home page and Krish's phone home page.
- **The words**, beside the picture: the number in a tone pill and the year, the name large in the display serif, what
  it is, the tags on soft faces of the tone, the live state, and "See the project →".
- **Layout**: from 64em the picture takes 7 parts and the words 5, and the sides alternate project by project. On
  phones the picture comes first, then the words.
- **Moving**: pointing at or focusing a project lifts the desktop a little and the phone more, and turns the phone
  straight; the arrow moves along. Only when motion is welcome; with reduced motion nothing moves.
- **One link**: the whole scene goes to the case study (the name's link covers it), so there is one tab stop per
  project. The pictures are decoration (`aria-hidden`, empty alt): the name and the words say what each project is.
- `/work/` keeps its longer version: the problem, the status and result, and "Read the case study" sit under the tags.
- The closing "Your business could be next." is an open card with a dashed edge and the four tones in its corners.

## 2. Prices, side by side

Before: `/pricing/` listed "All prices" as rows, then gave each package its own full-width question-and-answer section
one after the other, then the free check at the end.

Now (`src/components/plain/PriceCards.astro`): all six offers are cards, three to a row on wide screens, in two rows
with a label each.

1. **New website or Google listing**: Website (Get chosen), Google Listing Setup (Get found), Website + Booking (Get
   booked).
2. **Fixes, monthly care and the free check**: Website Fix (Fix one thing), Website Care (Keep it working), and the
   Free website check ("Not sure? Start here", with a dashed edge, its button and the booking link).

Each card: a strip and a soft wash of its service's tone, the step it helps with, the name, the price large in the
display serif with its unit (such as "a month") smaller beside it, when it is paid ("$X at the start, $X when the agreed
checks pass", "Paid monthly. Stop any month.", "Paid once the fix works."), the short description, the upgrade note,
what's included as ticks, "Full list and fine print" folded away (everything included, not included, what you provide,
what's paid to other companies, timing) and an "Ask for a quote" button with "How it works". The buttons line up at
the bottom of each row. On phones the cards stack in the same order.

Unchanged: every price, every word of the packages (from `src/data/packages.ts`), the anchors `#pkg-*` that the service
and industry pages link to, the cost calculator, "Which one do I need?", the worked example, what changes the price,
what you pay others, reviews and the questions. The page is 9.4 screens tall at 1440 and 12.9 at 390 (its limit is 16).

## 3. Krish Consultancy, as it is now

The showcase showed Krish Consultancy as captured on 6 Dec 2026. The site has changed since: Kenya replaced the UAE
among the six visa countries, the opening is a photograph of an Emirates A380 over moving clouds, and each section has
its own sky (visas teal, OCI saffron, flights azure).

How it was captured: the latest code (`mannp6903/Krish-Consultancy`, main at 6efa860, 12 Dec 2026, the commit that
publishes it to GitHub Pages) was built locally exactly as Pages builds it and photographed on 13 Dec 2026 with motion
reduced so nothing was caught mid-move. This machine's network cannot reach github.io, so the build stood in for the
live page; the case study says "captured 13 Dec 2026".

- New in `src/assets/work/krish-consultancy/`: `preview-2026-12-13-desktop.png` (1440×900), `preview-2026-12-13-mobile.png`
  (720×1560), and four details: the Canada visa page, the quote form, the OCI banner and the UK visa page at night.
- Removed: the 6 Dec previews and the four old details.
- Kept: the 10 Dec WhatsApp quote proof shot and its crops; that part of the site has not changed.
- The link-preview card `public/og/work-krish-consultancy.jpg` was made again from the new desktop capture
  (`scripts/make-project-cards.mjs`); the other two cards came out unchanged.
- `src/data/captures.ts`: new pictures, alt text and captions. `src/content/work/krish-consultancy.md`: the highlight,
  the countries (Canada, the USA, the UK, Australia, India and Kenya), the brand notes, the checks and the dates.
- **Checked on the 13 Dec build**: 29 pages, 1,809 internal links and assets, none broken; no sideways scrolling at
  360, 390, 768 and 1440; all 20 call and WhatsApp links go to the one number; with reduced motion nothing animates on
  Home, the Canada page or the OCI page.
- **A limit, now in the case study**: the plane is a free-licence photograph of an Emirates A380 in the airline's own
  colours. The site doesn't claim any link to Emirates.
- The preview link (`https://mannp6903.github.io/Krish-Consultancy/`) answers again: round 17's link check on 13 Dec
  passed it (it failed on 12 Dec).

## Checks

- Unit tests 188 / 188; `astro check` 0 errors.
- The pricing test now checks the new arrangement: at 1440 the six cards are in order, each row's cards share a top and
  a height, the second row sits under the first, the free check links to its form (`/contact/?package=check-up#check`),
  and there is no table and no "most popular", "best value", "% off" or "limited time"; at 390 the cards stack on one
  edge with no sideways scrolling.
- The full browser suite found three things, all fixed and checked again on a fresh build:
  - **T3**: the year beside each project number was mono at 400; mono is always 500.
  - **R6**: at 1920 wide, "Samp Hair & Spa" wrapped on `/work/` and left "Spa" alone. The names now keep "&" with the
    words beside it (no-break spaces), as the case study's title already did.
  - **FAQ headings**: the price cards' "Full list and fine print" used the FAQ question class (`.acc__q`), and every
    FAQ question must be an h3. It is a label, not a question, so it is now plain summary text (`.pc__more-q`).
- Results on 13 Dec 2026: the browser suite 253 / 256 on the first run (the three above); after the fixes, those three
  and every pricing, work, FAQ, image (G1, G2), sideways-scroll (R1) and touch-target (R4) test (27), and every
  accessibility test (53: axe at 375, 768 and 1440, focus rings, forced colours) pass. `npm run build:cloudflare` with
  its pre-launch check: 0 errors (the two warnings are `ENQUIRY_TO_EMAIL` and `FORM_TOKEN_SECRET`, which live in
  Cloudflare). As in round 17, the suite ran through a temporary config pointing Playwright at
  `/opt/pw-browsers/chromium`.

## Going live and rollback

After the checks pass, this branch is pushed to the production branch (`ccr-96e3375f-xynmc5`) as a fast-forward, and
Cloudflare's Workers Builds deploys mannpatel.me.

**Rollback**: Cloudflare → *Workers & Pages* → `mann-patel-website` → *Deployments* → the previous version (round 17)
→ *Rollback* (instant). In git: revert the round 18 commit on the production branch and push.
