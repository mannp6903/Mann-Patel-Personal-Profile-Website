# Round 16: the cost calculator and the Samp booking-card demonstration (12 Dec 2026)

Mann sent a single-file redesign prototype (dark emerald and gold, a Three.js particle field, a tilting hero card, a
marquee, project demos and a price calculator) and asked what to do with it. The recommendation, which he accepted, was
to keep the live site (round 15) and take only the two parts that help a visitor decide, rebuilt in the site's own
colours, fonts and security rules, on a preview branch. Nothing from the prototype's code, palette or copy was reused:
its photos, its "Nano Banana 3" lines, its particle field, tilt and marquee are not on the site.

## What was added

**Cost calculator** (`src/components/plain/PriceCalculator.astro`, on `/pricing/` after "All prices"):

- Pick Website, Website + Booking, Google Listing Setup or Website Fix; optionally add Website Care.
- Every number comes from `src/data/packages.ts` (`priceLabel`), so it can't disagree with the price list. The half-and-half
  split is the site's own rule (FAQ "How do payments work?"): a website is half at the start and half when the agreed checks
  pass. A Website Fix shows "Nothing" to start and its range "once the fix works". The Google Listing Setup has no stated
  split, so the estimate says its dates are set in the written scope (nothing is invented).
- Website Care is monthly: it is shown as a line ("$149 a month … stop any month"), never added to the project total, and is
  offered only with the two website packages.
- Canadian dollars, plus tax, with no tax calculated. "It's an estimate: the written scope is the price." The button asks for
  a quote for the chosen package (`/contact/?package=…#brief`).
- Differences from the prototype, on purpose: its Website Fix counted $650 (a midpoint the site never publishes); it offered
  Website Care with a Google listing; it called the half a "deposit" (the site says "to start").
- Needs JavaScript: without it the section is hidden and the price list above says the same numbers. No request leaves the page.

**Samp booking-card demonstration** (`src/components/proof/SampDemo.astro`, on `/work/samp-hair-spa/` after "From the button
to a request"):

- Three steps in the preview's own words, as captured on 10 Dec 2026: pick a service (the salon's five), pick a day and time
  (Sundays struck through as closed and not selectable; asks for a service before moving on), a few details with a summary.
- It is labelled "Demonstration with sample times". The days are the next five in Toronto time; the times are a short sample
  list, not the salon's hours. The last screen says what the real card does: it prepares an email, it is a request and not a
  booking, the salon confirms by phone or email. Nothing is sent or saved; the form asks visitors not to type real details.
- Needs JavaScript; without it the real captured screens above show the same path.

## The third colour (12 Dec 2026)

Mann asked that the site's third colour, the lime, appear in these two pieces, so they do not read as only white and
black. It is the existing lime, no new colour, and it follows the day/night rule: `--signal` as a fill (lit, with ink on
top), `--signal-ink` (the darker lime on paper) for lines and text.

- Calculator: the chosen package has a lime edge and a faint lime face; the total is lime; the answer card has a 3px lime
  top edge.
- Samp demo: the chosen service, day and time take the same lime edge and face; a lime bar under "Step n of 3" fills a
  third, two thirds, all; the done screen opens with a lime tick.
- The main buttons stay cream (day: ink), as set on 11 Dec 2026.
- Unit gate G5 lists the two components as allowed to use lime; DESIGN.md says so.

## Tests

- New `tests/e2e/round16.spec.ts` (11 tests): the calculator's numbers and rules for each package, Care, keyboard use, 44px
  targets, no-JavaScript and no outgoing requests; the demonstration's steps, the service prompt, Sundays, sending nothing,
  keyboard and tap sizes, no-JavaScript, and only Samp's case study having it.
- Existing gates cover both pages unchanged (axe, hover twins, tap sizes, motion, tokens only).

## Preview and going live

Pushed to the preview branch `claude/intelligent-mccarthy-y9ykpd` only (Cloudflare builds a preview of it). The production
branch `ccr-96e3375f-xynmc5` was not touched, so mannpatel.me does not show these yet.
