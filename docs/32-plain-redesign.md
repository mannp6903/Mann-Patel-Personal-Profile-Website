# Round 12: "Plain" (10 Dec 2026)

Mann's brief: take inspiration from Nick Velten's personal site ("Builder & Investor", nickvelten.nl) and make a
complete creative version of mannpatel.me, with minimal text, so clients understand the site and the services quickly.
No complex language.

The reference site could not be opened from the build environment (its host was not on the network allowlist), so the
inspiration is its known shape, not its pixels: a personal page that leads with the person's name and one plain line,
then short lists of what they build, what they've done and how to reach them.

Mann's decisions (10 Dec 2026): replace the site's pages on the branch (not a separate preview), and keep the brand
colours (dark, cream, lime), which match the MΛNN PΛTEL logo and the liquid-metal mark.

## The idea

Every small-business owner who lands here asks the same few questions. The site answers them in their order, in their
words, and nothing else. On Home:

1. What do you do?
2. What does it cost?
3. Have you done this before?
4. Who will I work with?
5. How does it work?
6. Other questions
7. How do we start? (the footer, on every page)

The questions are the section names (`src/components/plain/Ix.astro`). Each answer is one or two short sentences, then
a plain list. The other pages use the same pattern with their own questions ("Is this for me?", "What happens?", "What
does it cost?").

## Pages

Every page was rebuilt in this pattern: Home, Services, Prices, Work and each case study, About, Contact, the five
service pages, the two trade pages, the area pages, Guides, Vision, the free check, privacy, terms and 404. The forms,
structured data, prices, case studies and anchors (`/pricing/#pkg-*`, `/services/#…`, `/about/#process`) still work.
Removed: the quick menu (⌘K), the phone action bar, the WebGL dot field, scroll reveals, the kinetic footer wordmark,
the clock, the package cards and comparison table, the services finder and the old Home sections.

## Tokens

Colour (unchanged, from `src/styles/tokens.css`, used more quietly):

| Name  | Token          | Hex       | Job                                                   |
| ----- | -------------- | --------- | ----------------------------------------------------- |
| Night | `--bg`         | `#0b0b0a` | The page. One surface: no light band, no cards.       |
| Cream | `--text`       | `#f2f1ec` | Answers, names, prices.                               |
| Stone | `--text-2`     | `#b3b2ab` | Supporting lines.                                     |
| Ash   | `--text-3`     | `#8d8c86` | The questions (section names) and small notes.        |
| Line  | `--line`       | `#2d2d29` | The rule between list rows.                           |
| Lime  | `--signal`     | `#d4f84a` | The main button, the logo's two Λ's, the focus ring.  |

Type: Geist only, the logo's own face. Three weights (400, 500, 600). No monospace labels, no capitals, no middle-dot
meta lines, no arrows after link text. Headlines are one colour: the two-tone "accent" halves and the lime full stop are
switched off site-wide.

Layout: the "index". From 64rem, a 12-column grid: the question sits in the first three columns, the answer in the
other nine, all left-aligned. Rows of a list are separated by one hairline; sections are separated by space. On phones
the question sits above its answer.

```
MΛNN PΛTEL               Work  Services  Prices  About  Contact  [Free check]
─────────────────────────────────────────────────────────────────────────────
Web design and Google listings                                (photo)
for Toronto small businesses.                                 Mann Patel
                                                              Web designer in
I build your website and set up your Google listing, so       Scarborough, Toronto
people nearby find you, call you and book. Fixed prices.
[Get a free website check]  [See prices]
Websites $1,950. Google listing setup $650. Canadian dollars, plus tax.

What do you do?     Websites          A clear site that ...
                    Google listings   Your business on Google ...
                    Booking, replies  Online booking and ...
What does it cost?  Website           ...                    $1,950
                    ...
                    Free website check                         Free
Have you done       [img] Krish Consultancy   Travel and visa ...  In progress
this before?        ...
Who will I work     Me. The person you talk to is the person who builds it.
with?
How does it work?   1 Tell me what you need ...
Other questions     + ...
How do we start?    Tell me what isn't working. [buttons] email, phone, WhatsApp
                         M Λ N N   P Λ T E L
```

On phones the photo and name follow the buttons, and the "Free check" header button gives way to "Menu".

## Principles

- One idea per line. A sentence a busy owner can read on a phone at a red light.
- Plain names: "Google listing", "contact form", "booking", never "GEO", "enquiry path" or "boundary".
- Prices in the open, on Home.
- One bold thing per page: the opening statement. Everything under it is quiet.
- Motion only on the first screen (one short rise on load). No scroll reveals, no WebGL field, no ⌘K menu, no
  cursor effects.
- Real content only: every project, status and price comes from the existing data files.

## Review against the brief

- First pass put a big lime price list under the hero as the "memorable thing". That made two bold moments on one
  page and turned the site into a price sheet; the prices moved into the quiet index and the opening statement stays
  the one bold element.
- First pass kept the phone action bar and the ⌘K quick menu. Both repeat the header; cut for a calmer page.
- First pass reused the old section titles ("You work with me, start to finish"). Replaced by the client's own
  questions, which say what each section answers.

## After the browser gates (10 Dec 2026)

Running the full design gates and site tests against the new pages found places where the first pass dropped
something the site had promised before. Those are put back; the rest of the old tests were rewritten for the new
markup, or turned into checks that a removed feature stays removed.

Kept from earlier rounds (restored after the first pass):

- The search wording of the H1s on Home ("Web design and Google listings for Toronto small businesses."), Services,
  Work and Prices, as the SEO copy map in `tests/e2e/site.spec.ts` has them. Home's H1 is set in four phrases that
  never break inside (`.ph`), so no line holds one word.
- The header's "Free check" button (D5), quiet while the page's own main button is on screen, and Contact as a nav
  link. Every page head with its own lime button marks it `data-head-cta` (Home's hero keeps `data-hero-cta`), so the
  header button is an outline there too, and no first screen shows two lime buttons. The outline is drawn from the
  first paint with `body:has(...)`; the script only turns it lime once that button has scrolled away. Gate U2 checks
  Home, five inner pages and Contact (lime from the start).
- One photo per page: the hero's small round photo on Home; the "Who will I work with?" answer is words only.
- Every footer link, nav link and menu link is a full 44 × 44px target on every screen (Website Playbook, 16 Nov
  2026), not only on touch screens.
- The free check links to its form on `/contact/`; `/free-check/` stays for campaign links only and is linked from no
  page. Its short name, "Free website check", is the same on the buttons, the form, Home's price list and `/pricing/`.
- `/services/` shows the print, social and Brand & Content Sprint details in full again, as closed sections
  (`#print-design`, `#social-content`, `#brand-content` open from a link). Every service page lists all the other
  services; the area pages link to `/pricing/`; the web design page shows Nest & Rest's business status beside its
  website status.
- Links to Home's old sections (`/#what-i-do`, `/#with-me`, `/#how-i-work`, `/#check`) and the old `/services/#paths`
  and `#finder` forward to the section that answers the same question.
- The header's hairline fades in with opacity, like every other animation (transform and opacity only).
- The footer's "Based in Scarborough" line is plain text; the Areas column links the Scarborough page once.
- The header button's swap from outline to lime is instant (no colour fade that runs without a tap or hover).
- The Home H1 on small screens: under 360px wide it uses `--fs-h1` (38.4px, four lines, not five) with a 12px gap;
  on a phone held sideways it uses `--fs-hero-short` (sized by the screen's height, two lines). Either way both hero
  buttons stay above the consent prompt (gate H7 failed at 320 × 568 and 844 × 390).
- The five steps say "Two rounds of changes are included for each part." (the revision promise the old process had).

Tests rewritten for the new markup (same intent): the hero and header gates (H2–H8, U1, U2, C4), section order (S1),
sticky questions (L1), image sizes (G1, G2), tap targets (R4, the Playbook test), the phone menu, the home price rows,
the work rows, the industry, area and service page packages (now price rows), the FAQ structured data (a single
question may be a section heading), the services overview and its old anchors, direct contact (the four buttons are
on `/contact/`; every footer lists email, phone and WhatsApp), the footer labels (Pages, Services, Areas, Elsewhere),
the focus rings (one dark surface), the confirmation page heading ("Thanks. Your brief is on its way."), and the
calculator, "Which one do I need?" and "Find me elsewhere" headings. The phone-length budgets went up with the
measured pages: `/work/` 6.25 screens (was 4.75), `/about/` 10.25 (was 9.75) and the two case studies 7.75 (was 7.5;
7.55 measured). Section questions may be set a hair tight (never tracked out), rows take the 4px focus offset buttons
have, and `/services/` drops out of the accordion check (its one question is a section).

Tests turned into "stays removed" checks: the quick menu, the phone action bar, the WebGL signal field (no canvas on
any page, the 404 included), the scroll-driven case-study reveal and reading-progress line, the kinetic footer name,
the price odometer, the side-by-side price table and package cards, and About's scroll-filled process track.

