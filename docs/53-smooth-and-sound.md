# 53 · Smooth, and sound (2 Jan 2027)

Mann tried the new Home on a phone: "it is not smooth, the speed is lagging. And also go through my website for a deep
debugging. And if there are errors resolve it."

## Why it lagged

Each was measured before anything was changed, and each has a check that failed first.

| What | Measured | Now |
| --- | --- | --- |
| Nine seconds after the last touch, only every second picture was drawn. That was a rule for slow clouds; the crane is there to be watched. | 82 of 164 | Every one while the crane works. Half only while it stands still. |
| The five other worlds were prepared while the crane moved. Each stops the page for a moment. | 1.4 to 2.6 s each (processor slowed four times, no graphics card) | They wait until the sign is down, and the crane waits for them. They take about a fifth less work. |
| The scene was heavy for what it shows. | 156,000 triangles in 109 steps, redrawn with its shadows every time | 35,000 in about 50 at rest, without drawing the shadows again |
| A phone that only managed 30 pictures a second was taken for one that saves its battery, and left alone. | In the code | The screen is asked how fast it is before the 3D starts (`pace.ts`). A slow phone is helped within about two seconds. |

What was heavy and is gone: round corners with more facets than pixels, the far side of the sign, a page-high reflection of
which the floor shows a hand's breadth, and shadows of things that lie flat. The pictures before and after were compared at 14
moments: fewer than 2 pixels in 1,000 clearly differ, all on edges, so the still pictures were not taken again.

This machine has no graphics card, so what is counted here is work, not Mann's phone's own speed.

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
