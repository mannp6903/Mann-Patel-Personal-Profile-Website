# Mann Patel: personal site

Personal profile and digital-services site for Mann Patel (production domain: **mannpatel.me**), founder of Nest & Rest Cleaning, who helps Toronto small businesses **look professional, get found, and follow up**.

Built with **Astro 7** (static pages + one server endpoint for the project-brief form), vanilla TypeScript islands, and self-hosted OFL fonts. No CMS, no client framework, no tracking unless configured.

**The design now is "Sharp" (22 Dec 2026)** ([`docs/47-sharp.md`](docs/47-sharp.md)): Mann's name in 3D bricks, four short rooms on Home, four links in the header, and one brick picture per page. The rounds below are how it got here.

**SEO audit fixes (20 Dec 2026)** ([`docs/43-seo-audit-dec-20-2026.md`](docs/43-seo-audit-dec-20-2026.md)). An improvement pass, not a redesign: no new pages, URLs or prices. The structured data says which Mann Patel this is; Home gains a line under the H1, headings that name the service and place, a dated fact under each project, a line on who you'd work with and a quieter "Call 647-978-6903" beside the free check; the area pages say where in the area in sentences instead of long lists of names; Google Listing Setup and Website + Booking get "Review management" and "Online booking" sections that the pages mentioning them link to; the trade pages are linked from Home and every footer; the web design, booking and About titles, and four descriptions, say what, where and how much.

**The inbound system (19 Dec 2026)** ([`docs/42-inbound-system.md`](docs/42-inbound-system.md)). A booking funnel for traffic Mann sends himself (ads, the Instagram bio, DMs): `/start/` asks a few quick questions one at a time, `src/lib/fit.ts` scores them in the browser and again on the server, a fit picks a time for the 15-minute call (`/start/fit/`, Cal.com), anyone else gets the smaller options and free guides that suit them (`/start/resources/`), and Cal.com returns bookers to a thank-you page that gets them ready (`/start/booked/`). Leads who don't book get up to six follow-up emails over ten days from a Google Sheet and Apps Script ([`tools/inbound-followup/`](tools/inbound-followup/README.md)), which stop on booking, reply or the stop link. GA4 gets `qualify_lead` / `disqualify_lead` and `booking_complete` for ad platforms. The pages are noindex and nothing links to them yet.

**Round 19 (13 Dec 2026): "Black, white and lime"** ([`docs/39-black-white-lime.md`](docs/39-black-white-lime.md)). Three colours only, at Mann's request: the sky, coral and lilac that round 17 added are gone. Lime keeps every place it had (Websites, the free check, Home's "chosen", one in every four of a list); everything else is black on white by day and white on black at night. The project scenes stand in front of lime and black discs in turn.

**Round 18 (13 Dec 2026): "Showcase and prices"** ([`docs/38-showcase-and-pricing.md`](docs/38-showcase-and-pricing.md)). The work is no longer in boxes: each project is an open scene, a desktop and a phone screen of the real site in front of a disc of the project's colour (Krish coral, Samp lilac, Nest & Rest sky), sides alternating, the whole scene one link. `/pricing/` shows the six offers as cards side by side, three to a row, each with its price, when it's paid, what's included and a quote button. Krish Consultancy's pictures and case study are the site as it is on 13 Dec 2026 (the A380 opening, Kenya among the visas, a sky for each section).

**Round 17 (13 Dec 2026): "Colour"** ([`docs/37-colour.md`](docs/37-colour.md)). Lime and three friendly colours (sky, coral, lilac) as a code: Google listings are sky, Websites lime, Booking and replies coral, Website Fix and Care lilac, wherever they appear (Home's highlighted "found, chosen and booked", the service columns, the price lists, the calculator). Places, story chapters, the small details and the footer take the four in turn; the Story page's light is all four. A new gate (C7) checks every colour pair reads at 4.5:1 or better.

**Round 16 (12 Dec 2026): the cost calculator and the Samp booking-card demonstration** ([`docs/36-calculator-and-samp-demo.md`](docs/36-calculator-and-samp-demo.md)). Two extras taken from a prototype Mann sent, rebuilt in the site's own colours: `/pricing/` gains "Work out your cost" (pick a package, add Website Care, see what you pay and when, from the published prices and payment terms), and Samp's case study gains a hands-on version of its three-step booking card (nothing is sent). Round 15's look is unchanged.

**Round 15 (11 Dec 2026): "Day and night"** ([`docs/35-day-and-night.md`](docs/35-day-and-night.md)). The site becomes a portfolio in two lights. Every page about the work is set by day (warm paper, ink, a blueprint frame of hairlines); Story (About) and Vision stay at night, and a Work | Story switch in the header moves between them. Home is one sentence with Mann's face in it ("Hi! I'm Mann Patel, a web designer helping Toronto's small businesses get found, chosen and booked."), the work as cards, where he works, what he does with prices, small details from the real screens, and three questions. Pages close with whether he's taking projects and his email in a box with a copy button. Layout patterns follow a reference portfolio Mann chose; the words, photos, projects, logo and lime are his own. A second pass the same day follows Mann's screen recording of the reference more closely: Newsreader (OFL) as the display serif, an opening lit from the top with the headline and button at the foot of the screen, bare work cards, a full-width sheet of areas, stacked services with large icons, a left-aligned close, Story's photo stack in a band of its own (it deals through once), and a cream button at night (section 7 of the doc).

**Round 14 (11 Dec 2026): "Live"** ([`docs/34-live-redesign.md`](docs/34-live-redesign.md)). Home comes alive. Mann's photo is the hero's centrepiece, in a soft lime light, with three real moments from his projects around it (each a link to its section) and his local time. The headline settles in word by word. As you scroll, the stage drifts apart, Samp's phone rises, Nest & Rest's screen tips up, Krish's WhatsApp message writes itself, and a dot travels the found → chosen → booked path. Nothing loops; reduced motion and no JavaScript show the still page. Logo and colours unchanged.

**Round 13 (10–11 Dec 2026): "Proof"** ([`docs/33-proof-redesign.md`](docs/33-proof-redesign.md)). The site shows the work first. Home opens with a two-line serif headline ("I design the moment someone decides to book."), Mann's sentence and photo, and a real crop of Samp Hair & Spa's booking button that pulls back to the whole phone screen ("See the full screen"). Each case study opens with the customer's question, one magnified detail of the real screen and the design choice in one sentence; Samp shows its three booking steps, Krish an inert demo of its quote form. Instrument Serif (OFL) joins Geist for display type. The logo, its SVG and the colours are unchanged.

**Round 12 (10 Dec 2026): "Plain"** ([`docs/32-plain-redesign.md`](docs/32-plain-redesign.md)). The whole site rebuilt with less text and plain words, so an owner understands the services and prices in a minute. Each section is a client's question ("What do you do?", "What does it cost?", "Have you done this before?") with a short answer beside it. Same brand colours, used quietly: lime only for the main button. The quick menu, phone action bar, dot field and scroll effects are gone.

**Round 11 (14 Nov 2026): an AI "agent graph" hero with Mann's photo at its core, published prices, and a Work / Services / Pricing / About / Contact menu** ([`docs/24-final-upgrade.md`](docs/24-final-upgrade.md)). **Design: "Signal", as a compact editorial portfolio (round 7, 8 Nov 2026), with the MΛNN PΛTEL logo (10 Nov 2026).** Dark, with one lime accent and Mann's portrait drawn as a live signal. Real work comes straight after a compact hero (both projects, honestly labelled), then three service summaries, the free check, how I work and questions. Enquiries: a 3-step project brief and a 1-minute free check, with honest sending states and an email/copy fallback while direct delivery is off. Case studies lead with a summary and show dated, real test evidence. The system is in [`DESIGN.md`](DESIGN.md); round 7 (audit response, verification, remaining blocker, deploy and rollback) is in [`docs/14-round-7-editorial.md`](docs/14-round-7-editorial.md).

> **Status: content confirmed (31 Oct 2026).** All "To confirm" items are answered. Production deploys still run the pre-launch check, and the form's inbox address (`ENQUIRY_TO_EMAIL`) and phone number (`PUBLIC_CONTACT_PHONE`) are added in Cloudflare. See [`docs/OWNER-INPUTS.md`](docs/OWNER-INPUTS.md).

## Quick start

```bash
npm install                 # Node ≥ 22.12
cp .env.example .env        # defaults: preview mode, enquiries saved to .data/enquiries.jsonl
npm run dev                 # http://localhost:4321
```

Build and run the production server locally:

```bash
npm run build
npm run preview             # node ./dist/server/entry.mjs → http://localhost:4321
```

## Scripts

| Command | What it does |
| --- | --- |
| `npm run dev` | Dev server with hot reload |
| `npm run build` | Build to `dist/` with the Node adapter (local preview and tests) |
| `npm run build:cloudflare` | Production build for Cloudflare Workers (mannpatel.me) + pre-launch check |
| `npm run deploy:cloudflare` | Build and deploy from your computer (`npx wrangler login` first) |
| `npm run preview` | Serve the built site, including the enquiry endpoint |
| `npm run check` | Astro + TypeScript diagnostics |
| `npm test` | Unit tests (Vitest): validation, guide logic, spam, limits, delivery, handler |
| `npm run test:e2e` | Browser tests (Playwright + axe): pages, accessibility, layout 320–1440 px and 200% text, menu, reduced motion, no-JS, every form path including the email fallback, page transitions and the script-free first screen. Run `npm run build` first. |
| `npm run qa:captures` | Full-page screenshots at 360/390/768/1024/1440 + overflow report (server must be running) |
| `npm run qa:lighthouse` | Lighthouse mobile run (`npm i --no-save lighthouse` first) |
| `python3 scripts/make-favicon.py` | Rebuild `public/favicon.svg`, the stacked MΛNN / PΛTEL icon (`pip install fonttools brotli` first; then run `npm run images`) |
| `npm run images` | Regenerate favicon.ico, the PNG icons and the 512 px logo, the default sharing image and one sharing card per case study (from its real capture and status). Every other page's sharing card is drawn at build time from its title and its scene (`scripts/og-images.mjs`) |
| `cd tools/liquid-logo && npm install && npm start` | The liquid-metal logo studio (Paper Shaders' LiquidMetal): tune the look live, then `npm run export` there renders seamless loops for the site and socials. See [`tools/liquid-logo/README.md`](tools/liquid-logo/README.md) |
| `python3 scripts/subset-fonts.py` | Re-cut the web fonts to the characters the copy uses (`pip install fonttools brotli` first) |
| `npm run preview:static` | Export a server-less copy with relative links to `preview-static/` (for private previews; the form shows "not connected") |
| `npm run check:redirects` | Trace www, http and slashless addresses: one permanent hop to https://mannpatel.me with path and ?utm_ kept, and a self-canonical page (needs internet) |
| `npm run indexnow` | After a deploy: send the pages whose sitemap date changed to IndexNow (Bing and others); `node scripts/indexnow.mjs ping --dry-run` lists them without sending |
| `npm run prelaunch` | Production gate: env, preview markers, canonicals, robots/sitemap, internal links |

## Editing content

All copy lives outside layout code. See the table in [`docs/OWNER-INPUTS.md`](docs/OWNER-INPUTS.md#where-to-edit-content). Two markers keep drafts honest:

- `<Confirm note="…">` marks a **claim** that needs Mann's confirmation. It shows in previews and **fails the production build**.
- `<PreviewNote note="…">` marks a missing **optional** item. It shows in previews only.

## Environment and integrations

Variable names are documented in [`.env.example`](.env.example). Never commit `.env`; this repository is public. Secrets are read at runtime through `astro:env` and are never inlined into the bundle.

- Enquiry delivery: `file` (local), `resend` (email), `webhook` (e.g. Google Sheet), `none` (honest "not connected").
- Analytics: off unless `PUBLIC_GA4_ID` is set; loads only after consent.
- Spam: honeypot + signed time token (`FORM_TOKEN_SECRET`), optional Turnstile.
- Demo line: `PUBLIC_DEMO_PHONE` (a build variable) shows a "Try it" box for the fictional Example Cleaning Co. on `/services/enquiry-follow-up/`. Set it only once that line's missed-call text-back is live and tested; empty = no box.
- Demo videos: add them to `src/data/videos.ts`; the "Watch it work" section, each transcript and the `VideoObject` data appear only while the list has entries.

Setup steps, monitoring, deploy, rollback and recurring costs: [`docs/05-launch-and-integrations.md`](docs/05-launch-and-integrations.md).

## Deploy (summary)

Cloudflare Workers, connected to GitHub: build command `npm run build:cloudflare`, deploy command `npx wrangler deploy && node scripts/indexnow.mjs ping` (the ping tells IndexNow search engines which pages changed), project name `mann-patel-website`. `wrangler.jsonc` connects mannpatel.me and www.mannpatel.me. The form emails briefs through Cloudflare Email (Email Routing + Secret `ENQUIRY_TO_EMAIL`); the phone number for the Call/WhatsApp/Text buttons is the build variable `PUBLIC_CONTACT_PHONE`. Full steps, secrets and rollback: [`docs/05-launch-and-integrations.md`](docs/05-launch-and-integrations.md) §4.

## Documentation

| Doc | Contents |
| --- | --- |
| [`docs/00-capabilities.md`](docs/00-capabilities.md) | Tools and connectors available during the build |
| [`docs/01-research.md`](docs/01-research.md) | 10 reference sites, matrix, principles, Nest & Rest evidence, guidance checked |
| [`docs/02-positioning-and-profile.md`](docs/02-positioning-and-profile.md) | Positioning, bios, principles, founder story, social bios, signature, portrait/wordmark direction |
| [`docs/03-services-and-journeys.md`](docs/03-services-and-journeys.md) | Service structure, packages, boundaries, sitemap, journeys |
| [`docs/04-design-system.md`](docs/04-design-system.md) | Three directions, tokens, components, motion, interactions |
| [`docs/05-launch-and-integrations.md`](docs/05-launch-and-integrations.md) | Enquiry pipeline, analytics, SEO, Search Console, hosting, costs |
| [`docs/06-qa-report.md`](docs/06-qa-report.md) | Test results, Lighthouse, accessibility, captures, rubric |
| [`docs/07-audit-round-2.md`](docs/07-audit-round-2.md) | Audit round 2 (1 Nov 2026): contact-form diagnosis, changes, verification, before/after score, SEO plan, handover |
| [`docs/21-growth-seo-launch.md`](docs/21-growth-seo-launch.md) | Growth and SEO launch (10 Nov 2026): service-led hero, search copy, structured data, services overview, redirects, release checklist |
| [`docs/08-studio-redesign.md`](docs/08-studio-redesign.md) | Studio-style redesign: hero, menu, work list, footer, motion and checks |
| [`docs/09-audit-round-3.md`](docs/09-audit-round-3.md) | Audit round 3: contact warning diagnosed, hero actions, touch work rows, package comparison |
| [`docs/10-round-4-original-design.md`](docs/10-round-4-original-design.md) | Round 4: original "front desk" design, Cloudflare Email form delivery, info@ + Call/WhatsApp/Text, zero overlaps, scorecard |
| [`docs/11-service-areas.md`](docs/11-service-areas.md) | Service areas rebuilt from research: A Get found and chosen, B Never miss an enquiry, C A website that books work |
| [`DESIGN.md`](DESIGN.md) | Design system: round 19 "Black, white and lime", round 18 "Showcase and prices", round 17 "Colour" (its tones, cut to lime and mono), round 15 "Day and night" and round 14 "Live" over round 13 "Proof" and round 12 "Plain", on the round 5 "Signal" tokens (colour roles and contrast, type, spacing, components, imagery, motion) |
| [`docs/43-seo-audit-dec-20-2026.md`](docs/43-seo-audit-dec-20-2026.md) | SEO audit fixes (20 Dec 2026): which Mann Patel, dated project facts, titles and headings, area pages in sentences, review management and online booking sections, the call link on Home, checks, going live and rollback |
| [`docs/49-seo-audit-dec-24-2026.md`](docs/49-seo-audit-dec-24-2026.md) | SEO audit fixes (24 Dec 2026): the words and links the redesign removed, put back without changing the design; opening hours, two new SEO checks, off-site copy, going live and rollback |
| [`docs/50-seo-report-dec-26-2026.md`](docs/50-seo-report-dec-26-2026.md) | SEO report (26 Dec 2026): what was done and checked, then the report itself. One location everywhere (North York), Home’s prices link to the service pages, and what waits for Mann |
| [`docs/44-cut.md`](docs/44-cut.md) | The Cut redesign (Dec 2026), replaced by The street |
| [`docs/45-the-street.md`](docs/45-the-street.md) | The street (Dec 2026): the 3D night street, and how to go back to it |
| [`docs/47-sharp.md`](docs/47-sharp.md) | Sharp, the current design: four rooms on Home, four links, one brick picture per page |
| [`docs/46-pieces.md`](docs/46-pieces.md) | Pieces (Dec 2026), the design before Sharp: the brick engine as a film down Home |
| [`docs/42-inbound-system.md`](docs/42-inbound-system.md) | The inbound system (19 Dec 2026): the reel decoded box by box, the fit rules, the four `/start/` pages, the follow-up sheet, analytics events, switches, checks and rollback |
| [`docs/39-black-white-lime.md`](docs/39-black-white-lime.md) | Round 19 "Black, white and lime" (13 Dec 2026): sky, coral and lilac removed, what each place became, the tone parts, gate C7, going live and rollback |
| [`docs/38-showcase-and-pricing.md`](docs/38-showcase-and-pricing.md) | Round 18 "Showcase and prices" (13 Dec 2026): the work as open scenes, the price cards side by side, Krish Consultancy recaptured and rechecked, going live and rollback |
| [`docs/37-colour.md`](docs/37-colour.md) | Round 17 "Colour" (13 Dec 2026): lime plus sky, coral and lilac as a code for the services, where each appears, the contrast gate C7, going live and rollback |
| [`docs/35-day-and-night.md`](docs/35-day-and-night.md) | Round 15 "Day and night" (11 Dec 2026): the request and how the reference was studied, what was protected, the two lights, tokens, pages, tests changed and why, items for Mann |
| [`docs/34-live-redesign.md`](docs/34-live-redesign.md) | Round 14 "Live" (11 Dec 2026): the stage, the scroll-driven motion and its rules, copy and order changes, gates changed and why, checks, what is emulated |
| [`docs/33-proof-redesign.md`](docs/33-proof-redesign.md) | Round 13 "Proof" (10–11 Dec 2026): the brief, what was protected, the reference study, art direction, the signature interaction, surfaces, gates changed and why, checks, brand comparison, licences, what is not verified |
| [`docs/32-plain-redesign.md`](docs/32-plain-redesign.md) | Round 12 "Plain" (10 Dec 2026): the brief, Mann's two decisions, the question-and-answer layout, tokens, principles and the review against the brief |
| [`docs/12-round-5-signal.md`](docs/12-round-5-signal.md) | Round 5: research, direction, every new feature, verification (tests, axe, Lighthouse), owner notes |
| [`docs/13-round-6-live-signal.md`](docs/13-round-6-live-signal.md) | Round 6: the "Live Signal" effects layer, bugs fixed (incl. the local Cloudflare build), Lighthouse 99–100 |
| [`docs/19-brand-black-and-white.md`](docs/19-brand-black-and-white.md) | Logo update: MΛNN PΛTEL wordmark, favicons and sharing image (colours unchanged) |
| [`docs/14-round-7-editorial.md`](docs/14-round-7-editorial.md) | Round 7: the 8 Nov audit applied (work first, free-check path, honest delivery states, case-study evidence, package comparison), verification, the delivery blocker, deploy and rollback |
| [`docs/23-website-audit/`](docs/23-website-audit/) | Full website audit (10 to 11 Nov 2026): review report and scorecard, prioritized issue register (CSV), approved copy deck, implementation prompt, plan and implementation report |
| [`docs/25-seo-report-followup.md`](docs/25-seo-report-followup.md) | SEO report follow-up (19 Nov 2026): the missed-call calculator, the demo line and videos (off until supplied), the after-hours study outline, area findings, breadcrumbs on About and Contact, and the tasks skipped for missing decisions |
| [`docs/28-answer-extractability.md`](docs/28-answer-extractability.md) | Answer extractability on Home (19 Nov 2026): a direct-answer hero subline, self-contained section intros, the "Mann Patel at a glance" summary with a quotable definition, and the two gates that moved (S1, S4) |
| [`docs/31-hero-portrait.md`](docs/31-hero-portrait.md) | The hero portrait (22 Nov 2026): Mann's cut-out photo in a studio panel in place of the agent graph, arriving as a halftone print that develops into the photo, with the research and sources behind it |
| [`docs/30-upgrade-report-phase-2.md`](docs/30-upgrade-report-phase-2.md) | Upgrade report, Phase 2 (22 Nov 2026): plain package names everywhere, Services and Prices as one Home section, "You work with me", the process as a line, eyebrows, mono capitals and middle dots removed site-wide, warmer neutrals, no drawn browser bars, lighter sharing images |
| [`docs/29-upgrade-report-phase-1.md`](docs/29-upgrade-report-phase-1.md) | Upgrade report, Phase 1 (22 Nov 2026, before the 25 Nov launch): one set of action labels and the "Book a 15-minute call" wiring, the phone action bar, Samp first, Option A hero copy, the summary and numbered eyebrows removed, the odometer, ring, magnetic pull and spotlight cut, and what only Mann can do |
| [`THIRD-PARTY-NOTICES.md`](THIRD-PARTY-NOTICES.md) | What the site uses that others made, and on what terms |
| [`docs/OWNER-INPUTS.md`](docs/OWNER-INPUTS.md) | Questions and owner actions |

## Licences

Fonts: Anybody (Etcetera Type Co) and Archivo (Omnibus-Type), SIL Open Font License 1.1 (`public/fonts/LICENSES.txt`). The MΛNN PΛTEL wordmark and monogram in `public/brand/` are outlined from Geist (Vercel, SIL OFL 1.1). The portrait is Mann's own photo. Nest & Rest captures are screenshots of Mann's own website, nestnrestcleaning.com (live site, 31 Oct and 8 Nov 2026).
