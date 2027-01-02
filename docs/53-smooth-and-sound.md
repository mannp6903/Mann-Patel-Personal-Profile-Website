# 53 · Smooth, and sound (2 Jan 2027)

Mann tried the new Home on a phone: "it is not smooth, the speed is lagging. And also go through my website for a deep
debugging. And if there are errors resolve it."

## Why it lagged

Each was measured before anything was changed, and each has a check that failed first.

| What | Measured | Now |
| --- | --- | --- |
| Nine seconds after the last touch, only every second picture was drawn. That was a rule for slow clouds; the crane is there to be watched. | 82 of 164 | Every one while the crane works. Half only while it stands still. |
| The five other worlds were prepared while the crane moved. Each stops the page for a moment. | 1.4 to 2.6 s each (processor slowed four times, no graphics card) | They are prepared in the pauses between two signs. They take about a fifth less work. |
| The scene was heavy for what it shows. | 156,000 triangles in 109 steps, redrawn with its shadows every time | 33,000 in about 55 at rest, without drawing the shadows again |
| A phone that only managed 30 pictures a second was taken for one that saves its battery, and left alone. | In the code | The screen is asked how fast it is before the 3D starts (`pace.ts`). A slow phone is helped within about two seconds. |

What was heavy and is gone: round corners with more facets than pixels, the far side of the sign, the backs of its letters, a page-high reflection of
which the floor shows a hand's breadth, and shadows of things that lie flat. The pictures before and after were compared at 14
moments: fewer than 2 pixels in 1,000 clearly differ, all on edges, so the still pictures were not taken again.

This machine has no graphics card, so what is counted here is work, not Mann's phone's own speed.

## The same day: "now it just show your salon"

The first answer to the second row above was that the crane waited until all five worlds were ready. On this machine the next
sign then came after 15 seconds, and whoever scrolled on before that had seen only one. Two causes, both gone (`play.ts`):

- The crane was held for all five in a row. Now each world is fetched at any time but prepared in a pause, and the crane gets a
  picture of its own before the next one is, so a change of sign that is due comes first (`turn.ts`).
- The film's clock counts a slow picture as 60 ms at most, so that nothing jumps. So the clock stood still while the page was
  held up, and the pause grew by as much. While nothing moves nothing can jump, and a pause now lasts as long as it says.

The next sign now comes after 6 seconds here, on a quick connection and on one where the worlds take 8 seconds each.

GitHub's own check of this morning's version failed twice on the same subject. Its machine has no graphics card and is about half
as fast as this one: while the other worlds were prepared, a picture of the page took up to ten seconds, and two checks gave up
after five and after twenty. The site was right (after a press on pause no picture differs from the one before), so those two have
more time now. Looking into it showed two things that were not:

- Whoever scrolled on early got the work of three more worlds just as the next words came up. They wait for that too now
  (`turning()` in `film.ts`), unless the world scrolled to is not ready itself.
- A phone could be given up on, and get the still pictures, while the other worlds were still coming. Now only after that.

All 79 checks of the 3D were run once more with the processor slowed to GitHub's speed.

## What the walk through the site found

All 44 pages at six sizes (320 to 1920 px wide): script errors, missing files, sideways scrolling, cut-off text, covered
buttons, dead links, broken pictures. Then the forms with wrong answers, quick double taps, a lost connection and a broken
server; the menu; storage refused; letters at twice their size; a phone turned round, paused and put aside.

- **The menu bar's script stopped with an error on 22 of the 44 pages, on any window wider than tall, since 23 Dec 2026**
  (`Header.astro`). Whoever scrolled down a town's page and came back up had a cream bar over the lime room.
- **With large letters on a phone, words were cut off at the edge of the screen** in 47 places, among them the end of the email
  address on Home. One rule in `global.css`, which only applies where letters are that large.
- **When a phone takes the graphics away from a page it has put aside**, one more picture was asked for and the script stopped
  with an error. The still pictures did come back.
- Nothing else. The forms were sent to a stand-in, never to the live site.
