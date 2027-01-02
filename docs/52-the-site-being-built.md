# 52 · Home's opening: a website being built (1 Jan 2027)

**Why.** Mann: "on home page for phone and pc … I do not [want] that huge name of mine in the center, remove that and build
something unique, you can take inspiration from the web". The name is in the header on every page; large, it said nothing a
visitor needs.

**What it is.** The headline is "I build websites.", so that is what you see. A small crane in the brand's three colours stands
over a website on a striped beam and sets a shop sign into it: YOUR BUSINESS. It lifts it off, turns it round and sets down the
next one (YOUR SALON, YOUR SPA, YOUR CLINIC, YOUR STUDIO, YOUR SHOP); the page's lines and button appear as it lands. Mann's own photo
stands on that website, as it would on a real one. Type a business name and it goes on the sign. Scroll, and the page opens on
the next world and the camera flies in.

Until 2 Jan 2027 the first sign was YOUR SALON. Mann: "it should be your business, right?" It is the one on the still picture and
on Home's sharing card, and many visitors see no other, so it has to be true for a plumber too.

**Where the idea came from.** Two things seen in the lists of good 3D sites: one object that does one job
([Utsubo's 2026 list](https://www.utsubo.com/blog/best-threejs-websites-2026)) and small scenes seen a little from above
([Awwwards, isometric navigation](https://www.awwwards.com/inspiration/isometric-3d-navigation-icg-galleries)). No site found in
those searches builds its own page with a crane. No layout, model, code or artwork was taken: every shape is made in
`src/film/build.ts` from boxes, tubes and the letters already here. No package was added.

## How it is put together

- **Two plans, one scene** (`PLANS` in `build.ts`): a wide page for a wide window, and a phone's page for a tall one, with the
  sign across its top and Mann under it almost as wide as the page. Each fills a box of its own shape (`Site.astro`), beside the
  words or, on a tall window, above them.
- **Mann is an ordinary picture**, not part of the 3D: sharp at every size, described in words, and the first thing a phone
  fetches. `src/assets/film/build.json` says where he stands and where the sign hangs; `tools/film/stills.mjs` writes it with the
  pictures, so the numbers can't drift from the scene (`tests/unit/film.test.ts` checks the shape). His foot is cut along the
  beam, so he stands behind it. Live, `build.ts` works out how the page has moved and `film.ts` moves him with it.
- **The still picture** is the sign about to land, and the live one starts from that very moment.
- A typed name without the 3D is set in type on a lime sign over the one in the picture.
- The opening's room can change while the page does not: the question about counting visits takes 60 px of it until it is
  answered. So `film.ts` watches the room as well as the page. (For the first minutes live, on 1 Jan 2027, it did not, and Mann's
  photo slid over the beam once the question was answered. The preview has no such question; the consent build on port 4323 has.)
- Nothing of it hangs on the scroll position, so there is no half-built page to be left with; the pause button stops it.
- After any change to `build.ts`: `CHROMIUM=… node tools/film/stills.mjs build`, then `node scripts/make-images.mjs` for
  `public/og/default.png`. Home's sharing card is drawn from the same pictures in the build.

**What went:** `src/film/name.ts`, the logo's 3D model and its generator, and its pictures. They are in git history at 1a0f437.

## The same day: two fixes from the audit (`51-seo-audit-jan-1-2027.md`)

- **A-06.** "This form can't send to my inbox directly yet" was in the page on `/contact/`, `/free-check/` and `/start/`, hidden,
  while the forms work. Search engines and AI tools read what is hidden. It now waits in a `<template>` and is put in the page
  only when the form says it isn't connected (`notConnectedNotice` in `src/lib/enquiry/client.ts`).
- **A-09.** The monthly AI question is now the audit's six (`docs/seo/ai-answer-log.md`), and the note that the enquiry form is
  not connected says what is left: one test enquiry (`docs/OWNER-INPUTS.md`).
