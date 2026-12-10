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
MΛNN PΛTEL                      Work  Services  Prices  About   Contact
─────────────────────────────────────────────────────────────────────
(photo) Mann Patel
        Web designer in Scarborough, Toronto

Websites and Google listings
for small businesses in Toronto.

I build your website and set up your Google listing, so people
nearby find you, call you and book. Fixed prices, in writing.
[Get a free website check]  See prices

What do you do?     Websites          A clear site that ...
                    Google listings   Your business on Google ...
                    Booking, replies  Online booking and ...
What does it cost?  Website           ...                    $1,950
                    ...
Have you done       [img] Krish Consultancy   Travel and visa ...
this before?        ...
Who will I work     Me. ...                               (photo)
with?
How does it work?   1 Tell me what you need ...
How do we start?    Tell me what isn't working. [buttons] email, phone
                         M Λ N N   P Λ T E L
```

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
