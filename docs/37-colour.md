# Round 17 "Colour" (13 Dec 2026)

> **Superseded in part by round 19** (`docs/39-black-white-lime.md`): Mann asked for three colours only, black, white
> and lime. Sky, coral and lilac are gone; lime keeps the places it has here, and everything else is black and white.

Mann asked: "make my website live and colours". The site was already live (round 16 deployed to mannpatel.me on
12 Dec 2026, Cloudflare build at 18:17), but by day it read as cream and black, with lime only in the opening light and
the footer's Λ's. Asked which kind of colour he wanted, he chose **lime plus a few friendly colours**: lime stays the
brand's main colour, and sky blue, coral and lilac join it.

## The rule: colour is a code

A colour means something, so it is never only decoration:

| Tone | Means | Where |
| --- | --- | --- |
| Sky | Found: Google listings | The service, its price, AI search |
| Lime | Chosen: Websites (and the free check) | The service, its price, the redesign |
| Coral | Booked: Booking and replies | The service, its price |
| Lilac | Kept right: Website Fix, Website Care | The two services, their prices |

Lists with no service (the places on Home, the chapters of the story, the small details, the footer's columns and
profiles) take the four in turn: sky, lime, coral, lilac. The map is `src/data/tones.ts`.

Each tone has three parts (`src/styles/tokens.css`): a **fill** (a surface with ink on it, or light at night), an
**ink** (the tone as text, a line or an icon, dark enough to read on paper) and a **wash** (a soft face for a card or a
cell). Components set `.tone-*` and read `--tone`, `--tone-ink` and `--tone-wash`. Values and contrast are in
DESIGN.md → Colour → Round 17.

## What changed

- **Home**: the headline's "found, chosen and booked" are marked with a highlighter in sky, lime and coral, drawn once
  left to right as the page loads (with JavaScript and motion welcome; otherwise they are simply there). The three
  services sit on soft faces of their tones, with the icon on the tone itself and the price in a white tag in the tone's
  ink. Each place in "Where I work" has a pin in its tone and lights up in it when pointed at or focused. The "Your
  business could be next" card is lit by all four tones, one from each corner. Each "small detail" card is held by a
  strip of see-through tape in its tone.
- **Prices**: every package in "All prices" has a dot in its tone and its price in the tone's ink; each package section
  has a bar in its tone over its name, coloured dashes and its price highlighted. The cost calculator gives each option a
  dot in its tone, and the chosen option and the answer card take that tone (lime for Website, as before).
- **Services**: the three main sections take their tones the same way; "Also" rows have dots in the tone of the
  service they belong to.
- **Story** (night): the opening light is all four tones, lime at the centre; each chapter has a lit dot in its tone.
- **Every page's close**: the email box carries the four tones along its top edge; the profile icons sit on soft faces
  of the four tones and fill with them when pointed at; each footer column's heading has a dot in its tone.
- Unchanged: the logo, the main buttons (ink by day, cream at night), the lime opening light on Home, focus rings, the
  Samp booking demo, the case studies, routes, copy, forms and structured data.

## Checks

- New unit gate **C7** (`tests/unit/design-tokens.test.ts`): every tone has a fill, an ink and a wash in both lights,
  each `.tone-*` sets all three, and every pair a visitor reads passes 4.5:1 (ink on each fill, each day ink on paper
  and on its wash, text on each wash, each night ink on the page, the surface and its wash). It was shown to fail when
  the coral ink was made too light (2.8:1).
- G5's note now says that the brand lime (`--signal*`) keeps its old rule, and the tones are the new code.
- DESIGN.md lists the new tokens (gate C6).
- Forced colours: the highlighter becomes an underline and the dots become solid marks, so the code survives.
- The headline's marks are each word's own `::before`, drawn by scaling (transform only, as the motion gate requires)
  and finished by about 1.1 s (inside the hero's 1.7 s, gates H6 and M3). The headline test now expects the three word
  spans beside the face, each holding only its word.
- Results on 13 Dec 2026: unit tests 188 / 188 (C7 new), `astro check` 0 errors, the browser suite 256 / 256 (axe on
  every page at 375, 768 and 1440, forced colours, reduced motion, no JavaScript, the lime budget C1), and
  `npm run build:cloudflare` with its pre-launch check: 0 errors (the two warnings are `ENQUIRY_TO_EMAIL` and
  `FORM_TOKEN_SECRET`, which live in Cloudflare and a build cannot see).
- This machine's Chromium is older than the one the project's Playwright expects, so the suite ran through a
  temporary config that points Playwright at `/opt/pw-browsers/chromium`; the project's own config is unchanged.

## Going live and rollback

Mann asked for the site to be live with these colours. After the unit tests, the type check, the browser suite and the
Cloudflare build pass, this branch is pushed to the production branch (`ccr-96e3375f-xynmc5`) as a fast-forward, and
Cloudflare's Workers Builds deploys mannpatel.me.

**Rollback**: Cloudflare → *Workers & Pages* → `mann-patel-website` → *Deployments* → the previous version (round 16)
→ *Rollback* (instant). In git: revert the round 17 commit on the production branch and push.

## Found on the way (not changed)

- The link to the Krish Consultancy preview (`https://mannp6903.github.io/Krish-Consultancy/`, on
  `/work/krish-consultancy/`) answered 404 to the link check on 12 Dec 2026, so visitors who follow it see a "not
  found" page. Mann needs to republish that preview or say where it lives now.
  Update, 13 Dec 2026: it answers again (the link check passed it on 13 Dec), and round 18 recaptured the site
  (`docs/38-showcase-and-pricing.md`).
- The link check's other failure, laws-lois.justice.gc.ca, answers 403 to automated checkers only; the page itself works.
