# Sharp (22 Dec 2026)

Mann, on "Pieces" (docs/46-pieces.md): "I love the website but it looks like AI Slop and has too much text, side menu is very
very long and useless … Lots of bugs and errors. Redesign sharp."

So the part he loves stays (his name in 3D bricks, black, cream and lime) and most of the rest goes. Same addresses, forms,
prices, search titles and legal text.

## What made it look generated, and what replaced it

| Before | Now |
| --- | --- |
| Home was 14 screens, each a big slogan over a floating icon | Four rooms, 5 screens on a phone: his name, the work, the prices, Mann |
| Bricks made a phone, a calendar, a magnifier, dominoes | Bricks make words that say something: MANN PATEL, your own name, $1,950, HI, FIX, 404 |
| Lime glow, shiny floor, loose bricks in the air | Flat colour, one lamp, one shadow |
| A menu with every page in it, and a footer that repeated it | Work, Prices, About, Contact. The footer is one line |
| The same closing pitch on every page | One button per page, near the top |
| Geist | Anybody for headings (the bricks are cut from the same letters), Archivo for reading |

## Home

| Room | What is there |
| --- | --- |
| `#hero`, lime | The name in bricks. "I build websites." A field for your business name, which the bricks spell as you type, and the free check |
| `#work`, ink | Three real projects, each its real screen and its name |
| `#prices`, cream | Five rows. Open one and the bricks lay its price |
| `#me`, lime | Mann's face, phone and email |

## The rest

- An inner page is an opening, one short answer and a few questions that open in place (`src/components/plain/Ix.astro`).
- Pages that left the menu are still there and at most three taps from Home. `tests/e2e/site.spec.ts` walks the links to prove
  it. `/free-check/` and `/start/` are linked from nowhere on purpose: they are for printed codes and Instagram.
- The prices are one list (`src/components/plain/Prices.astro`), used on Home and on `/pricing/`, so they can't disagree.
- The typed name stays in the browser (session storage) and fills the free-check form. Nothing is sent until the form is.

## How the bricks work now

- `src/components/pieces/Spot.astro` is a box with a picture of its word in bricks. That picture is all a visitor needs.
- After the page has loaded, `src/pieces/film.ts` draws the same bricks live over the same place, on devices that can. There is
  one canvas for the page; it draws only the spots on screen, and stops when nothing moves.
- `?pieces=live` and `?pieces=still` choose by hand. Reduced motion, saved data and slow devices keep the pictures and get a
  play button.
- The canvas begins under the header, so a letter that turns near the top isn't cut off along its edge. At the very top of a page
  the header lets go of its own colour while the bricks are live; as soon as you scroll it has it back.
- **The visit-counting bar** never covers the Home button: until the question has an answer, `html.asking` (set before the first
  paint, BaseLayout) keeps room for the bar under the first screen, so nothing moves when it appears.
- **Chrome fault worked around:** a see-through WebGL canvas under solid sections was cut in the wrong places, upside down.
  In Chromium browsers the bricks are drawn off screen and handed over as a bitmap (`gl.ts`). `pieces.spec.ts` checks for the
  holes.
- After changing a word, a camera or a colour, take the pictures again: `node tools/pieces/stills.mjs`.

## Bugs fixed on the way

- Bricks with pieces cut out of them while scrolling (Chrome).
- A link to a price or a folded answer could stop in the wrong place on a phone.
- The pause button covered the main button on some phones.
- The visit-counting question covered the free-check button on the smallest phones.
- Headlines too wide at 320px; pictures larger than the screen needed; links too small to tap.
- "Website fix" and "booking" links that landed on the wrong part of a page.
- An email link that carried its subject twice.

## Going back

"Pieces" is commit `4be6c5b`; "The street" is `719a05e`.
