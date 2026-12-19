# The inbound system (19 Dec 2026)

Mann sent a reel (Eric Deeran, 18 Nov 2026) about the "inbound system" agencies use to book sales calls, and asked for
one on mannpatel.me. This is that system, built on the site's existing form pipeline. The operating playbook (setup
checklist, email copy, call script, ad ideas) is a separate document Mann keeps; this file is the technical record.

## The reel, decoded

The pitch: SEO, referrals, posting and networking are "hope, not a system". A predictable machine books qualified calls
that show up and close. Its flow:

| Reel box | What it does | On mannpatel.me |
| --- | --- | --- |
| 01 Ad (9 creative types) | Paid social, short video | Not built here: any ad, the Instagram bio, DMs and email signatures point at **`/start/`** (tag with UTMs) |
| 02 AI conditional-logic form | Qualifies as they answer | **`/start/`**: the fit check, one question at a time, the opening-date question only for a business that hasn't opened (`src/components/FitCheck.astro`) |
| Filter: qualified? | Conditional logic | **`src/lib/fit.ts` → `scoreFit()`**, run in the browser and again on the server |
| DQ → resource path | Free content, stay in touch | **`/start/resources/?why=budget|not-open|later`**: smaller packages from the published prices, the matching free guides, YouTube and Instagram |
| AI signal → ad platform | Qualified data trains targeting | GA4 `generate_lead`, then **`qualify_lead`** or **`disqualify_lead`**; `booking_complete` on the thank-you page. Import `qualify_lead` into Google Ads, or mirror it as a Meta event, when ads start |
| 03 Calendar | Pick a time | **`/start/fit/`** → `bookingUrl` (Cal.com), name and email filled in |
| Booked? Not yet → AI email + SMS follow-up, 7–10 days | Every message links to the calendar | **`tools/inbound-followup/`**: Google Sheet + Apps Script, six emails over ten days, stops on booking, reply or stop link. Optional Claude-written first paragraph. No SMS (cost, and CASL consent for texts) |
| 04 Thank-you page | Video, FAQs, confirmation | **`/start/booked/`** (Cal.com's redirect): their time in Toronto time, an optional hello video (`welcomeVideo`), the agenda, three things to prepare, proof, questions |
| 05 Closing call → new client | Discovery → offer → close | The call itself; the script is in the playbook. The sheet's `callOutcome` column records won / lost / later |

```mermaid
flowchart LR
  A[Ad / IG bio / DM] --> B[/start/ fit check/]
  B --> C{scoreFit}
  C -- fit --> D[/start/fit/ pick a time/]
  C -- smaller-start / not-yet --> E[/start/resources/]
  D --> F{Booked?}
  F -- yes --> G[/start/booked/ thank-you/] --> H[15-minute call] --> I[Written quote → client]
  F -- not yet --> J[Sheet + Gmail follow-up D0–D10] --> D
  B -. every lead .-> K[Owner email + Leads sheet]
  C -. qualify_lead .-> L[GA4 → ad platforms]
```

## The rules (`src/lib/fit.ts`)

| Outcome | When | Goes to |
| --- | --- | --- |
| `not-yet` | Not open and not opening in the next 3 months, or the start is more than 3 months away | `/start/resources/?why=not-open` or `?why=later` |
| `smaller-start` | The budget is below the published starting price for what they need (a new website or booking under $1,000) | `/start/resources/?why=budget` |
| `fit` | Everything else. "Someone else decides" is noted for the call, never ruled out | `/start/fit/` |

The starting prices are read from `src/data/packages.ts`, so changing a price changes the rule. Booking is measured
against the Website package (booking is added to a site). "Not sure" budgets never rule anyone out.

## What changed

- `src/lib/fit.ts` (new): questions, scoring, next page, the one-line summary.
- `src/lib/enquiry/validate.ts`: `form`, `businessType`, `need`, `opening`, `decision`; for `form: 'fit'` every question is
  required and the note optional. The brief and the free check are unchanged.
- `src/lib/enquiry/handler.ts`: scores fit-check leads on the server; the response carries `fit` and `next`.
- `src/lib/enquiry/delivery.ts`, `email-html.ts`: the owner email is titled "Qualified lead", "Fit check, smaller start" or
  "Fit check, not yet", with the answers and the reason.
- `src/lib/enquiry/client.ts`: the email-app fallback carries the fit answers.
- `src/pages/api/enquiry.ts`: without JavaScript, a fit check redirects to its next page instead of `/contact/received/`.
- `src/components/FitCheck.astro`, `src/pages/start/**` (new): the four pages. `src/data/inbound.ts` (new): the switches.
- `src/pages/privacy.astro`: the fit check's fields; the Sheet, the follow-up emails and Cal.com appear only while they
  are switched on (`followUpEmails`, a Cal.com `bookingUrl`).
- `astro.config.mjs`, `scripts/prelaunch-check.mjs`: the `/start/` pages are noindex and out of the sitemap, and may be linked.
- `tests/unit/fit.test.ts` (new): the rules, validation, server scoring, owner email and fallback text.

Nothing new loads from another host, so the Content Security Policy is unchanged. The booking button is a plain link.

## Switches (only Mann can set these)

| Setting | Where | Turns on |
| --- | --- | --- |
| Cal.com event link | `bookingUrl`, `src/data/site.ts` | "Pick a time" on `/start/fit/` (until then the page says Mann will email a few times, so reply to every qualified lead with times) and every "Book a 15-minute call" button |
| Cal.com redirect on booking → `https://mannpatel.me/start/booked/` | Cal.com event settings | The thank-you page and `booking_complete` |
| `ENQUIRY_WEBHOOK_URL` (Secret) | Cloudflare | Leads to the sheet; the follow-up emails |
| Cal.com webhook | Cal.com | Booking stops the emails; cancelling sends one rebook email |
| `followUpEmails = true` | `src/data/inbound.ts` | The privacy page's Sheet and follow-up paragraph (set it in the same deploy as the webhook) |
| `welcomeVideo` | `src/data/inbound.ts` | The hello video link on the thank-you page |
| GA4 key events | GA4 Admin | Mark `qualify_lead` and `booking_complete` as key events; link GA4 to Google Ads to import them |

Setup steps: [`tools/inbound-followup/README.md`](../tools/inbound-followup/README.md).

## Checks run (19 Dec 2026)

- Unit tests: 22 files, 201 tests pass (8 new in `tests/unit/fit.test.ts`), including the design-token gates on the new CSS.
- `astro check`: 0 errors. Production build (`node scripts/build-cloudflare.mjs`): the pre-launch check passes (0 errors;
  the two warnings are the existing ENQUIRY_TO_EMAIL and FORM_TOKEN_SECRET notes); `scripts/seo-check.mjs`: 0 errors.
- Browser tests (Playwright, local Chrome): `design-gates.spec.ts` 54 passed, including U4 (a main button within two
  screens) and axe on every built page; `site.spec.ts` + `round16.spec.ts` 214 passed, including the four `/start/`
  pages (one H1, no console errors, axe) and four new fit-check tests. The fit-check tests answer the POST themselves:
  the server's limit of 5 sends in 10 minutes is already reached by the rest of the suite.
- Local API by hand: fit → `/start/fit/`; under-$1,000 website → `?why=budget`; not open → `?why=not-open`;
  no-JavaScript post → 303 to `?why=later`; missing answers → field errors.
- The Apps Script run in Node with stubbed Google services: lead logged once, day-0 email with prefilled link and CASL
  footer, booking stops it, cancelling sends the rebook email, the stop link stops it.
- Later the same day, with `bookingUrl` set to Mann's Cal.com Intro Call: the whole browser suite again, 266 of 268 passed;
  the two phone-length budgets ("/" and the Nest & Rest case study) were over by the footer's new booking button
  (about 0.06 screens each), so both budgets were raised a quarter screen with a dated note. Rerun: all pass.
- Not run here: the real Google Sheet, Gmail and Cal.com services (they need Mann's accounts).

## Rollback

The pages are additive: nothing on the site links to `/start/` yet. To switch the follow-ups off, delete
`ENQUIRY_WEBHOOK_URL` in Cloudflare (enquiries keep arriving by email) and set `followUpEmails` back to false.
To remove the system, revert the commit.
