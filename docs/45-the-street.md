# The street (22 Dec 2026)

> Replaced the same day by "Pieces" (docs/46-pieces.md). Mann: "this website has too much of text … make it crazy 3D animated
> with motion graphics and my website theme". Its code, art and Blender tools are in the history at 9060cb9.

Mann asked for a new site from scratch: animated, 3D, premium, "a unique experience for my clients". This is it, on the
same routes, forms, prices and search copy as before.

## The idea

One street in the snow, over one night. Scrolling Home walks you along it, from 11:58 PM to 8:59 AM. Every shop is a real
project; the lit studio is Mann's; the empty shop is yours, so you type your business name and it lights up in neon over the
door. The point it makes, without saying it: when the shops are shut, the website is the thing that is still open.

- **One scene.** Everything lives in the same place, seen from different spots. No page has its own separate effect. (Round 20
  scattered 3D over every section; this is the opposite.)
- **It is an ordinary page.** Nine sections with headings, sentences, links and one form. The street is drawn behind them.
  Scrolling is never taken over: the page moves as any page does, and the camera follows.
- **Every inner page has an address on it.** Services opens in the studio, Pricing at the price tags, Contact at the phone box,
  each case study at its shop, the 404 at the empty one. The footer is the whole street.

| Stop | What is there | Clock |
| --- | --- | --- |
| `#hero` | The studio's building and its roof sign | 11:58 PM |
| `#work` | Down the street | 12:11 AM |
| `#shop-krish`, `#shop-nest`, `#shop-samp` | The three projects, each said as it is: a client, Mann's own business, a design preview | 12:49 to 2:35 AM |
| `#what` | The studio, with the five services as five things on plinths | 3:48 AM |
| `#me` | Mann's portrait on the studio wall | 4:22 AM |
| `#yours` | The empty shop | 6:25 AM |
| `#morning` | Sunrise, and how to get in touch | 8:59 AM |

The clock is part of the story, not a claim about anything.

The row of windows beside the clock lights one by one. With a mouse or a keyboard each window is a link to its stop. On a touch
screen the row is one control (nine 44px targets don't fit across a phone): tap it, or drag along it to run the night forwards
and back; let go and it settles on the nearest stop.

## What a visitor gets, by device

1. **First, always:** the words, and a still picture of each stop (AVIF: under 40 KB each on a phone, 40 to 150 KB on a
   wide screen). Only the page's first one loads with the page; Home's other eight, its neon lettering and the script that
   starts the live street wait until the page has loaded, or for the first scroll (`.walk-on` in `index.astro`, `Place.astro`).
   That order is what keeps the main content under the 1.8 s budget on a slow phone (`lighthouserc.json`): with everything
   asked for at once, GitHub's run on the launch measured 1.8 to 2.2 s. Complete without JavaScript.
2. **Then, if the device suits it:** the live street, loaded after the page has finished, faded in over the same frame.
   About 2.2 MB, once, for the whole site; nothing is downloaded where it won't be used, the renderer's own code included.
3. **Stills for good** when: reduced motion is asked for, data saver or a slow connection is on, WebGL 2 is missing, the
   graphics are software-only, or the device reports under 3 GB of memory or under 4 cores.

`?street=live` and `?street=still` choose by hand, for testing.

While it runs it watches its own frame rate: it lowers the sharpness, then drops the reflections, and if a device still can't
keep up it goes back to the stills. It stops drawing when it is off screen, when the tab is hidden, and when paused. There is
a pause button on every page that has the live street (WCAG 2.2.2).

## How it is made

- `tools/street/` models the street in Blender (in Python) and bakes its light in nine groups (moon, street lamps, each shop,
  the sign, morning…), so the page can turn each light up and down without computing any of them. See its README.
- `src/street/world.ts` draws it: a small WebGL 2 renderer written for this, no 3D library. Baked light, wet-road
  reflections, snow, glow and a little depth of field.
- `src/street/look.ts` holds the moods of the night (light, sky, snow) and everything that can change from one frame to the next.
  It is all a page's script carries until the renderer is wanted.
- `src/street/shots.ts` is the one list of camera positions. The live camera, every page's opening and the still pictures
  all read it, so a still is exactly the frame the live street shows.
- `src/street/home.ts` maps the scroll to the walk; `head.ts` runs an inner page's opening; `stage.ts` decides live or
  still and keeps the pace.
- `src/components/street/Still.astro` and `Place.astro` put it on a page; `Whole.astro` is the panorama at the foot of every page
  and of the open menu.

### Changing something

- A camera angle: edit `shots.ts`, then `node tools/street/stills.mjs` to photograph the stills again.
- The street itself: `tools/street/` (its README has the commands), then the stills.
- A page's place: `src/street/places.ts`.

## Design

- **Type.** Tilt Warp for headings, because shop signs are painted; Geist for everything you read. Tilt Neon only for the
  visitor's own sign.
- **Colour.** Night navy and snow replace ink and warm paper on the pages. The logo is untouched: cream with lime Λs. Lime is
  still only the main action, focus and those Λs, never two lime buttons on one screen.
- **Motion.** The street is the one moving thing. Nothing else fades up, slides in or loops.

## Privacy

The name typed on the empty shop stays in the browser tab (`sessionStorage`). It is put into the enquiry form when the visitor
goes there, and is sent only if they send that form. It never goes in the address or to analytics.

## What went

- Home's Krish switch and its separate portrait (`KrishSwitch.astro`, `Portrait.astro`). The Krish case study keeps its working
  quote-form demo; the portrait is in the studio.
- Newsreader (one phrase in the old headline).

## Going back

The design before this one is commit `888cead` ("Cut", live since 22 Dec 2026).
