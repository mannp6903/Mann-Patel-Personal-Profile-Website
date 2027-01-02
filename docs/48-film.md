# 48 · "Film" (23 Dec 2026)

**Why.** Mann, 23 Dec 2026, about another portfolio whose pages fly through 3D worlds: "he is crazy, I want you to build me
something like this … go beyond your potential". And, while it was being built: "Remember my actual logo". What was taken
from that site is the feeling only (you scroll, and travel). Nothing of its wording, layout, code or artwork is here.

**What it is.** Home is six worlds, one after another. Each has its own sky, one thing to look at and a few words.

**Second round, the same day.** Mann: "it has lots and lots of errors, even for homepage I want my profile picture there to
build trust". Two things came of it:

- **Mann opens Home.** The first screen is Mann's own photo (cut out, otherwise as it was taken) beside the 3D logo, the
  headline and the button, at every size. It stands on cream, so the button is still the only lime surface there. On a phone
  the business-name field gives its room to the photo.
- **No half-finished screens.** Before, the scroll position drove the camera, so whoever stopped between two worlds was left
  with half of each, and often no words at all. Now scrolling only chooses the world, and the change is played to its end in
  about a second. Wherever you stop there is one finished picture, with all its words in their place.

**1 Jan 2027.** Mann: "I do not want that huge name of mine in the center, remove that and build something unique". The logo in
3D went; the opening is the headline, built: see [`52-the-site-being-built.md`](52-the-site-being-built.md). The photo stays, on
the website's own cream instead of a block beside it.

| World | What you see | How it hands over to the next |
| --- | --- | --- |
| The website being built (`src/film/build.ts`) | A crane sets a shop sign into a website, lifts it off, turns it and sets down the next. Mann's photo stands on the page. Type a business name and it is on the sign | The camera flies into the page, which has become the sky |
| Krish (`sky.ts`) | An airliner over the clouds pulls the client's website in as a banner | The camera dives into the clouds |
| Nest & Rest (`bubble.ts`, `suds.ts`) | A house inside a soap bubble; the bubble bursts and the website is there | Seen from inside, the bubble's skin tears open on the next world |
| Samp (`hair.ts`) | A river of hair, a hair dryer, the website blown in like silk | A curtain of hair is blown across |
| Prices (`prices.ts`) | The price of the row you point at, in black letters on a lime disc | The lime floods the window |
| Mann (`hi.ts`) | HI, and Mann in front of it. The photograph is his own, cut out and otherwise unaltered | — |

`/work/`, the three case studies, the two trade pages and About open in one of the same worlds (`Opening.astro`). Every other
page keeps its room (ink, cream, lime) and carries one thing in 3D in an ordinary box (`Box.astro`): a few letters
(`sign.ts`) or its own price. On the contact page the letters say HI and then the name being typed.

**The rule underneath.** The page is ordinary HTML: headings, words, links and forms in order, native scrolling, and a still
picture in every world. The 3D is drawn on one canvas behind the same words. If it can't or shouldn't run, nothing is missing.

## How it runs

- Every world has the same place on the page with and without the 3D, so nothing moves when it starts or stops. Live, a world
  is held in the window until the next one takes over, half a window before that one's own place (`World.astro`: each section
  reaches half a window up behind the one before, so its words can already stand where they belong).
- Beside the words, a scene never takes more of a squarer window's width than of an 8:5 one (`wide()` and `open()` in `kit.ts`),
  and headings step down on tablets and phones on their side, so words never run into what stands beside them.
- **On a tall window the subject stands in the room under the words**, whatever their length: as wide as the words, or as tall
  as the room, whichever is less (`beneath()` in `kit.ts`). The still pictures do the same sum in CSS: a tall one is drawn with
  some to spare on every side, `src/assets/film/seat.json` says where in it the subject is, and `Seat.astro` / `Still.astro`
  put that in the room and fade the edges. So nothing is behind a button, nothing is cut off, and nothing jumps when the 3D
  takes over. HI does it on a wide window too: Mann keeps his size to the window's height, and his hair clear of the menu.
- **Look at the still version first.** Everyone sees it before the 3D, and a computer without graphics acceleration sees
  nothing else (23 Dec 2026: at 1440×800 the logo's picture covered the headline, and no test had looked).
- The header has no ground of its own over a world, live or still, until words go under it, or on a wide window the picture
  itself: the plane's wing and the letters HI made the menu unreadable there (`Header.astro`).
- A typed name without the live letters is set in type by `flat.ts`: broken only between words, as large as the room allows.
- The opening's room is a size container (`Site.astro`), so it is measured from the grid's row, never from a `min-height` of its
  own: that way a short window once measured it from nothing, and there was none.
- `begin.ts` loads the script after the page has loaded, or at the first scroll or tap.
- `play.ts` is the player: may this device (`able.ts`: reduced motion, data saver, 2G/3G, under 2 GB, software renderer → still
  pictures), start and stop, the clock (none when out of sight), and the play and pause button.
- `pace.ts` says how often to draw, and when to draw less sharply (`docs/53-smooth-and-sound.md`): about sixty evenly spaced
  pictures a second whatever the screen can show, and half of that only while nothing in front moves (`World.quiet`). Two slow
  seconds lower the sharpness a step, and far too slow at the lowest step gives the page back its pictures.
- `film.ts` plays a page of worlds: `goal()` is the world scrolled to, `shown` runs after it at that change's own pace
  (`TURN`), in real seconds, so a slow device drops frames instead of being late. While paused it cuts. The changes take about a second, the next
  words come up a little before each ends, and the client's website is on its way in by then, so someone who scrolls a screen a
  second still sees both. `box.ts` plays one thing among the words. `reel.ts` draws: the world you are in, and while you
  leave it the next one behind the hand-over. Worlds load one at a time, the one you are in first. The
  others are prepared only while nothing in front is at work (`World.moving`, `turn.ts`) or once the visitor scrolls: each stops
  the page for a moment.
- `?film=live` insists (also on a software renderer), `?film=still` refuses. The tests use both.
- A name typed on Home stays in this browser tab (`sessionStorage`, `film:name`) and fills the contact form. It is never put
  in an address and never sent.

## Pictures and models

| What | Made by | Run |
| --- | --- | --- |
| Letters, airliner, house, dryer | `tools/film/*.py` (Blender) | in a Blender Python environment; output in `src/assets/film` |
| Stills of the worlds and of every sign and price | `tools/film/stills.json`, `stills.mjs` | with the site running: `CHROMIUM=… node tools/film/stills.mjs [names]` |
| Sharing cards | `scripts/og-images.mjs`, from the same stills | part of the build |

**A new sign or price** (say, a price changes in `packages.ts`): add it to `tools/film/stills.json` and run `stills.mjs` with
its name. The build stops with the name of the missing picture until that is done, so a page can never show an old price in 3D.

The website pictures on the banners are captures of the three real sites (`src/assets/film/sites`).

## What went

The brick engine of "Pieces" and "Sharp" (`src/pieces`, its components, pictures and tools). It is in git history at 233762e.
What stayed from "Sharp": the words, the menu, the footer, the folds, the forms, the prices, the type and the three rooms.

## Checked by

`tests/e2e/film.spec.ts` (words, still pictures and that none covers a word or is cut off at 16 windows, live worlds, one finished world with its words
wherever you stop, one flick a second, the pause button, the typed name, prices in 3D equal to prices
in words, every picture present), `tests/unit/film.test.ts` (colours and picture names), and the design gates, which count what
a phone downloads.

**Not something a test here can check:** how it feels on a real phone's graphics chip. This machine has none, so the live
worlds were checked on a software renderer, frame by frame.
