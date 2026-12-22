# Pieces (22 Dec 2026)

Mann, on "The street" (docs/45-the-street.md): "this website has too much of text like too much people really don't care.
Make it crazy 3D animated with motion graphics and my website theme." So: far fewer words, far more movement, and only the
brand's own three colours. Same routes, forms, prices, search titles and legal pages as before.

## The idea

A website is built out of small parts by one person. So this one is, in front of you: about 5,600 rounded bricks (3,840 on a
phone) in ink, cream and lime make a shape, burst, fly and build the next one as you scroll. His name, a website, a phone, a
full diary, the three real projects, the five services, his face, and then your own name.

| Home, in order | The bricks make | The words |
| --- | --- | --- |
| `#hero` | MΛNN PΛTEL, the Λs lime | I build websites. |
| `#designed` | A website, in blocks | Designed for you. |
| `#phones` | A phone | Made for phones. |
| `#booked` | A month, every day ticked | Easy to book. |
| `#work`, `#nest`, `#samp` | Each project's real screen, brick by brick | Its name, and what it is: a client, Mann's own business, a design preview |
| `#what` | A shape for each service, five in all | The five names |
| `#me` | Mann's own portrait | Hi, I'm Mann. |
| `#yours` | The name you type, in the colour you pick | Now your name. |
| `#talk` | A run of dominoes, one tap from falling | One message starts it. |

- **Three rooms.** Every scene stands in ink, cream or lime, and the page moves through all three. In the lime room the main
  action is ink. Nothing else is a ground, and no other colour is on the site outside the projects' own screens.
- **Words.** Home shows 152 words, counting the labels only a screen reader gets, where the street showed 227. The other
  pages went from between 690 and 2,690 words in view to between 40 and 170. Nothing that helps someone decide was thrown away: every section is now one short question, and its answer
  opens in place (`src/components/plain/Ix.astro`). The answers are plain `<details>`: they work without JavaScript, the
  browser's own find-in-page opens them, search engines read them, and a link to anything inside one opens it
  (`src/scripts/folds.ts`). Guides and the legal pages keep their full text, on cream, because reading is what they are for.
- **It is an ordinary page.** Headings, sentences, links and one form, in sections a screen tall. The film is drawn behind
  them. Scrolling is never taken over: where you are on the page is how far the bricks have flown.
- **Every page opens on its own scene** (`src/pieces/places.ts`): a price in bricks for Prices, a city for Scarborough, a
  padlock for Privacy, a 404 that has fallen over. The next page opens as a circle from the middle of the last one.

## Things to do on it

- Move a mouse or a thumb through the bricks and they part; click and a wave runs through them.
- Type a name on Home: it is built in bricks, the last line becomes "One message builds {name}.", and the free-check form has
  it waiting. It stays in the browser (session storage); nothing is sent until the visitor sends the form.
- The row of bricks at the edge is the page's map: one more is laid at each scene. With a mouse or a keyboard each is a link;
  on a touch screen the row is one control to tap or drag along.
- Point at one of the five services and the bricks go and make it.

## What a visitor gets, by device

1. **First, always:** the words, and a still picture of each scene, taken from the engine itself by
   `tools/pieces/stills.mjs` so it is the very frame the 3D would show. Only the page's first one loads with the page.
2. **Then, if the device suits it:** the live film, loaded after the page has finished and gone quiet. The whole engine is
   about 26 KB zipped, with no 3D library; every shape is made in the browser from a few lines of code. The projects' screens
   and the portrait add 120 to 220 KB, once, for the whole site.
3. **Stills for good** when: reduced motion is asked for, data saver or a slow connection is on, WebGL 2 is missing or drawn
   in software, or the device reports under 2 GB of memory. If the device could run it, there is a Play button.

`?pieces=live` and `?pieces=still` choose by hand, for testing.

While it runs it watches its own frame rate: sharpness goes first, then the floor's reflections, and a device that still can't
keep up goes back to the stills. It draws nothing when it is off screen, when the tab is hidden, or when paused; there is a
pause button wherever the film runs (WCAG 2.2.2).

## How it is made

- `src/pieces/shapes.ts` and `kit.ts` build each shape as a list of small boxes; `scenes.ts` says which shape, which room,
  where the camera stands on a wide and on a tall window, and what keeps moving.
- `world.ts` and `shaders.ts` draw them: one rounded box, drawn a few thousand times in one call; a lamp with soft shadows; a
  glossy floor; light that spills from the lime. The flight from one shape to the next is worked out on the graphics card.
- `stage.ts` decides live or still, keeps the frame rate up and pauses; `film.ts` ties the scenes to the page.
- `src/components/pieces/`: `Film`, `Scene`, `Opening`, `Still`, `Foot`.
- The engine holds its own copy of the brand's colours (WebGL can't read CSS); `tests/unit/pieces.test.ts` keeps them the same
  as `src/styles/tokens.css`.

After changing a shape, a camera or a colour, take its stills again: `node tools/pieces/stills.mjs 'scene scene' [wide|tall]`.
After a new capture of a project, `node tools/pieces/pics.mjs` first.

## When a link is shared

Every page's preview picture (WhatsApp, Instagram, LinkedIn) is its own scene with its title beside it; Home's is the name in
bricks. `scripts/og-images.mjs` draws them after each build from the stills, as JPEGs of 50 to 130 KB. The case studies keep the
cards made from their real screens (`npm run images`).

## Tests

`tests/e2e/pieces.spec.ts` checks the film (words per scene, one brick per scene, rooms, the name sign, folds, live and still).
`tests/e2e/open.ts` is the browser tests' own start: it opens every folded answer, so the older tests still read the whole
page; `test.use({ folds: 'shut' })` meets it as a visitor does.

What the tests can't show is how it feels on a real phone's graphics card: they draw it in software, a few frames a second.
