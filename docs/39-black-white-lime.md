# Round 19 "Black, white and lime" (13 Dec 2026)

After rounds 17 ("Colour") and 18 ("Showcase and prices") went live, Mann asked: "Just use 3 colours black white and
lime". Round 17 had added sky, coral and lilac beside lime as a code for the services. This round takes those three out
everywhere and keeps the site to the brand's own colours:

- **Black**: the page's ink (`#181a13` by day, the page itself at night).
- **White**: the cream paper (`#f2f1ec`) and the white cards. The cream is the brand's white since the black-and-white
  logo update (`docs/19-brand-black-and-white.md`).
- **Lime**: `#d4f84a` as a fill, and `#526505` where lime must read as text or a line on paper.

Greys between black and white (lines, the soft grey faces) are shades of the two.

Red stays only for a form field that needs fixing (`--error`): it appears when something has gone wrong, says so in
words too, and is the convention visitors expect.

## The rule

Lime keeps every place it had in round 17. Everything that was sky, coral or lilac is now **mono**: black on white by
day, white on black at night.

| Where | Before (round 17/18) | Now |
| --- | --- | --- |
| Home headline "found, chosen and booked" | sky, lime and coral highlighters | "chosen" lime highlighter; "found" and "booked" underlined in black |
| Home "What I do" | Google listings sky, Websites lime, Booking coral | Websites lime; the other two on a light grey face with a black icon tile |
| Home "Where I work" pins | the four in turn | lime once in every four, black otherwise |
| Home "Small details" tape | the four in turn | lime once in every four, clear grey otherwise |
| Work scenes (Home, `/work/`) | Krish coral, Samp lilac, Nest & Rest sky | Krish and Nest & Rest lime, Samp black (each disc the opposite of the site's own screens); the number pills black |
| "Your business could be next" | four tones, one per corner | lime in one corner, grey in the other |
| `/pricing/` cards | Website and free check lime, the rest sky, coral or lilac | Website and free check lime, the rest black strip on white |
| `/services/`, price rows, calculator | the service's tone | the same rule: Websites and the free check lime, the rest black |
| Story (night) | lime light with sky, coral and lilac around it | lime light with a soft white light around it; chapter dots white, every fourth lime |
| Footer | the four along the email box's top edge; columns and profiles in turn | a black edge with lime in its second quarter; lime once in every four |
| "In progress" and "waiting" marks, notices | amber (`--warn`) | the page's ink on a grey face; lime still means live |
| Link-preview cards (`public/og/work-*.jpg`) | an amber dot for "in progress" | a hollow grey ring (lime stays for live) |

## How it is built

- `src/styles/tokens.css`: `--sky`, `--coral`, `--lilac` and their `-ink` and `-wash` tokens are gone, with
  `.tone-sky`, `.tone-coral` and `.tone-lilac`. `.tone-mono` joins `.tone-lime`. Each tone now sets five parts:
  `--tone` (the fill), `--tone-on` (text on the fill: ink on lime, the page colour on mono), `--tone-ink`, `--tone-wash`
  and `--tone-mark` (a highlighter: lime, or a light grey under mono so text stays readable). New tokens:
  `--mono-wash` and `--mono-mark`.
- `src/data/tones.ts`: `Tone` is `'lime' | 'mono'`. `packageTone` keeps Websites and the free check lime;
  `toneCycle` is mono, lime, mono, mono (lime where round 17 had it); `projectTone` alternates lime, mono, lime.
- Components read `--tone-on` where text or an icon sits on the fill (Home's service icons, the footer's profile icons
  when pointed at), and `--tone-mark` for highlighters (the price on `/services/`, the details' tape). The work cards'
  number pills are always black, so Home keeps one solid lime mark a screen (gate C1).

## Checks

- Gate **C7** now checks the two tones: each sets all five parts, the old colours are gone, and every pair a visitor
  reads passes 4.5:1 (ink on lime 16.2:1; the page colour on mono 15.5:1 by day; text on the grey face 13.9:1 and on the grey
  highlighter about 10.7:1 by day).
- **C6**: DESIGN.md's colour table lists the new tokens and says which were removed.
- The headline test expects `hl tone-mono`, `hl tone-lime`, `hl tone-mono`.
- Results on 13 Dec 2026: unit tests 188 / 188, `astro check` 0 errors, the full browser suite 256 / 256 (axe at
  375, 768 and 1440, the lime budget C1, forced colours, reduced motion, no JavaScript), and `npm run build:cloudflare`
  with its pre-launch check: 0 errors (the two warnings are `ENQUIRY_TO_EMAIL` and `FORM_TOKEN_SECRET`, which live in
  Cloudflare).

## Going live and rollback

After the checks pass, this branch is pushed to the production branch (`ccr-96e3375f-xynmc5`) as a fast-forward and
Cloudflare's Workers Builds deploys mannpatel.me.

**Rollback**: Cloudflare → *Workers & Pages* → `mann-patel-website` → *Deployments* → the previous version (round 18)
→ *Rollback*. In git: revert the round 19 commit on the production branch and push.
