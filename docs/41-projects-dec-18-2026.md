# Projects brought up to date (18 Dec 2026)

Mann asked: "Update the nest and rest cleaning on my website, and make sure to have the latest version of
krishconsultancy". This follows the rollback of round 20 "Depth" (the site is the 13 Dec version, commit 65d9bdf, plus
this change). Nothing about the site's own design changed; only what it shows of the two projects.

## Nest & Rest Cleaning: the 3D home page

Since 16 Dec 2026 nestnrestcleaning.com's home page is an animated 3D house (plain WebGL2): it is cleaned room by room
as you scroll, grows into the home you pick to show a price, and goes to sleep at night beside a waitlist. The season
follows the date in Toronto, so it is winter. The case study still described the 10 Dec photo hero with the price box on
the first screen.

Captured on the live site on 18 Dec 2026 (Chromium drawing 3D in software, so the frames are stills):

- `live-2026-12-18-desktop.png` (2880×1800, the first screen): the gallery's main picture, the project card and the
  sharing card.
- `live-2026-12-18-mobile.png` (720×1600, 360 px wide): the gallery's phone, the showcase phone and About's print.
- `live-2026-12-18-price.png` (2880×1800, the price chapter): the proof's screen; `detail-2026-12-18-price.png` is its
  magnified detail.
- Gallery details, halved to 1440×900: the price builder, the kitchen chapter, the Airbnb clock and the night waitlist.
- Strip crops: `detail-2026-12-18-owner.png` ("Done by Mann, the owner. From $145.") and
  `detail-2026-12-18-checklist.png` (the kitchen checklist).
- The 10 Dec photo hero (`live-2026-12-10-desktop.png`) is now the "earlier version". The Nov and Oct captures, their
  details and the unused "moment" crops were removed.

Words changed to match: the proof sentence (the price is one tap from the first screen, not on it), the summary,
highlights, tags, decisions (a sixth: "One day, told by a house"), the cleaning-industry page's two price lines, the
About print's alt text, Vision (a December line) and llms.txt.

Checked on the live site on 18 Dec 2026, and written into the case study:

- Price builder: $116 first visit then $145; one more bedroom, $140 then $175; minus buttons disabled at 1; no contact
  fields.
- Waitlist pressed empty: three plain messages, nothing sent (every POST was blocked during the check as well).
- Postal check on the Scarborough area page: M1B and M2N accepted, L4C declined with a waitlist offer.
- Booking page: "Not taking bookings yet", no form.
- WebGL off: the still picture stands in. Reduced motion: two screenshots 2 s apart are identical.
- No sideways scrolling at 360, 390, 768 and 1440; axe (WCAG 2.2 A/AA) 0 violations at 390 and 1440, with the still
  picture in place of the canvas.

## Krish Consultancy: launched

Krish Consultancy went live on 17 Dec 2026 at krishconsultancy.org (the github.io preview now answers 301 to it). Since
the 13 Dec captures the site gained the client's slogan "Your Dreams Are Cleared For Takeoff" as its headline, a
redrawn footer, a phone hero whose two buttons stay on one row, a final full check, and on 18 Dec a security pass
(`ab7edde`).

- Captured on the live site on 18 Dec 2026 with reduced motion, the same seven frames as before (desktop, phone, the
  Canada, quote, OCI and night UK pages, the 2× quote pass). They match a local build of `ab7edde` pixel for pixel.
- `status: launched`, the "Visit Krish Consultancy" link, `siteLive: true` with the new address in `src/data/site.ts`,
  and new wording throughout (summary, role, highlights with the slogan, limits, outcomes, next step, Status).
- Checks on the live site: no sideways scrolling at 360, 390, 768 and 1440; 22 call and WhatsApp links, one number;
  reduced motion stops everything on Home, Canada and OCI; axe 0 violations at 390 and 1440. On a build of `ab7edde`:
  29 pages, 1,812 internal links and assets, 0 broken; its security check, 108 inline scripts matched, 0 problems.
- Still open on the client's own checklist (18 Dec): his approval of the FAQ, privacy and terms wording; that stays in
  the limits.
- The quote demo's message still matches the live form word for word; it was not changed.

## Krish Consultancy: the afternoon change (18 Dec 2026)

Mann asked again: "Update the krishconsultancy.org on my website". After the morning captures, krishconsultancy.org
changed its hero at 13:49 UTC: the Emirates A380 photograph became a plain white A380 with no airline's livery (the
site's own alt text: "An Airbus A380 double-decker airliner climbing above the clouds"), and on phones the hero is
shorter, with the clouds right under the buttons.

- All seven frames were taken again the same way and compared with the morning's. Only the home page had changed:
  `live-2026-12-18-desktop.png` and `live-2026-12-18-mobile.png` were replaced. The 2x quote pass is identical pixel
  for pixel, and the Canada, OCI and night UK frames differ by under 1%, spread evenly (resizing only).
- Words changed to match: the desktop and phone alt text and the desktop caption (`src/data/captures.ts`), and in the
  case study the highlight, the brand paragraph, the photographs limitation and Status. Nothing calls the new plane a
  photograph: the live site doesn't say what it is.
- `public/og/work-krish-consultancy.jpg` was made again from the new desktop frame.
- Re-checked on the live home page after the change: no sideways scrolling at 360, 390, 768 and 1440; 22 call and
  WhatsApp links, one number; axe (WCAG 2.2 A/AA) 0 violations at 390 and 1440; with reduced motion two screenshots
  2 s apart are identical.

## Also

- `public/og/work-krish-consultancy.jpg` and `work-nest-and-rest-cleaning.jpg` were made again
  (`scripts/make-project-cards.mjs`, run with Chromium at `/opt/pw-browsers/chromium`).
- `scripts/crop-details.mjs` cuts the new details; `scripts/make-moments.mjs` keeps only Samp's moment, the one in use.
- The session's network allowlist gained `krishconsultancy.org` (approved by Mann on 18 Dec) to check the live site.
- Tests: the Krish card now says "Live", so the phone-order test expects that (Samp stays "In progress"). The Nest &
  Rest case study had grown to 8.54 phone screens against its 8.25 cap; the text was trimmed (one highlight, the
  waitlist row merged into the "Opening soon" row, shorter captions and a shorter price detail), and the cap was kept.
  `ProjectMedia` now offers a width past 1440 (up to 2260) when a desktop capture is wider, so the 2880-wide 3D
  capture reaches 2× its shown width (design gate G2).

## Going live and rollback

Not live until Mann says yes. Then this branch is pushed to `ccr-96e3375f-xynmc5` and Cloudflare Workers Builds deploys
it. Rollback: Cloudflare → Workers & Pages → `mann-patel-website` → Deployments → the previous version → Rollback, or
revert this commit on the production branch.
