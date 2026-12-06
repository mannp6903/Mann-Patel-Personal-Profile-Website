# Security audit, 6 Dec 2026

Scope: the whole repository, all 299 commits on every branch, the built output (`dist/client`, what visitors can
download) and the dependency tree. The live site couldn't be reached from the audit sandbox, so its response headers
are checked after the next deploy (SECURITY.md → "Still to do by hand").

The attack surface is small: static pages, and one server route, `POST /api/enquiry/` (plus `GET`, which hands out
the form's time token). There are no logins, admin pages, user roles, passwords or database, so the authentication,
access-control, password-hashing and database items of a usual checklist have nothing to apply to. Adding a login
would add risk, not remove it.

## Findings and what changed

| # | Finding | Severity | Change |
| --- | --- | --- | --- |
| 1 | `ws` (WebSocket library, via Wrangler/Miniflare, local tooling only) had a memory-exhaustion DoS (GHSA-37g9-w4hg-h9qr); 4 high-severity `npm audit` entries | High (dev machine and CI only; not in the deployed Worker) | `npm audit fix`; `ws` 8.23.1; package floors raised so a fresh install can't resolve the old version |
| 2 | Content Security Policy was report-only, with no reporting endpoint, so nothing was ever blocked or reported | Medium | Enforced (`Content-Security-Policy`); the e2e suite applies the exact built policy to every page and expects no violations |
| 3 | Rate limit lived in one Worker instance's memory; Cloudflare runs many instances, so on the live site it barely limited anything | Medium | Cloudflare rate-limit binding `ENQUIRY_RATE_LIMITER` (3 per minute per address, per location) in front of delivery; the in-memory limit stays as a second layer; the form still works if the binding is missing or errors |
| 4 | Any website could make its visitors' browsers post to the form (cross-site form posts), each from a different IP, getting around the per-address limit | Medium | Posts whose `Sec-Fetch-Site` is not `same-origin`/`none`, or (older browsers) whose `Origin` host differs, get 403 (`src/lib/enquiry/request-guard.ts`) |
| 5 | The 64 KB body limit read only `Content-Length`; a chunked upload leaves it out, and Workers accept far larger bodies | Medium | The limit is applied to the bytes actually read (`readBodyCapped`); reading stops at 64 KB |
| 6 | Personal Gmail address of the owner in `docs/02-positioning-and-profile.md` in this public repository | Low (privacy, spam) | Replaced with info@mannpatel.me. Earlier commits still contain it; history was not rewritten |
| 7 | Email addresses could contain `< > ( ) [ ] \ , ; : "`, and the owner email linked the address in a `mailto:` without encoding (`?`/`&` could add fields) | Low | Those characters refused; the link is percent-encoded like the Reply button's |
| 8 | Form endpoint responses had no CSP; the no-JavaScript error page used a `javascript:` link (dead for its own readers, and blocked by any CSP) | Low | `default-src 'none'` on JSON; a strict policy on the error page; plain "use your Back button" text |
| 9 | JSON-LD written with plain `JSON.stringify` inside `<script>`: data containing `</script>` would end the element | Low (all data is the owner's own) | `<` written as `\u003c`; output is byte-identical today |
| 10 | `Permissions-Policy: interest-cohort=()` (FLoC, withdrawn) is logged by Chrome as an unrecognized feature | Info | `browsing-topics=()` (its successor) |
| 11 | CI checkout kept the job token in `.git/config` for later steps, third-party actions included | Info (token is read-only) | `persist-credentials: false` |
| 12 | Three unused font packages (`@fontsource-variable/geist-mono`, `@fontsource-variable/mona-sans`, `@fontsource/instrument-serif`); fonts are self-hosted in `public/fonts/` since 10 Nov 2026 | Info | Removed |
| 13 | `.env.example` said to keep the phone number out of the repository, but it is public by decision (14 Nov 2026) and in `src/data/site.ts` | Info | Comment corrected |

## Checked and fine

- **Secrets:** no API keys, tokens, private keys, webhook URLs or `.env` files in any commit on any branch. Public by
  design: the GA4 Measurement ID, the IndexNow key file, the phone number, info@mannpatel.me. The build's form-signing
  secret is in the server bundle only (0 of the files under `dist/client`).
- **Exposed files:** `dist/client` has no source maps, dotfiles, Markdown, TypeScript, JSON or `.data/` files.
  `robots.txt` disallows `/api/`.
- **XSS:** every `set:html` and the one `insertAdjacentHTML` take fixed markup from the code; URL parameters and the
  `#hash` are only compared with allow-lists; the owner email escapes every visitor value; email headers can't take
  line breaks.
- **CORS:** no `Access-Control-Allow-Origin` header anywhere, which is right for a same-site form.
- **Debug:** Astro's dev toolbar is off; production builds set `SITE_MODE=production`; error responses use fixed
  codes and never include settings, stack traces or visitor data; logs hold metadata only.
- **Database:** none. The local `file` delivery mode is refused in production.

## Left for the owner (settings this repository can't change)

See SECURITY.md → "Still to do by hand": turn GitHub Pages off (then delete `CNAME`), add the Turnstile keys, keep
Rocket Loader and Zaraz off, check the console once after deploying, and consider making the repository private.
TypeScript 7 (a major version) is left to its Dependabot PR. Pinning GitHub Actions to commit SHAs is worth doing
when Dependabot next opens action updates.
