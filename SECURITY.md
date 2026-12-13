# Security checklist: mannpatel.me

What the site is: static pages plus one server route, the enquiry form (`/api/enquiry/`), on Cloudflare Workers.
No logins, no admin area, no user accounts, no passwords and no database, so there is nothing to authenticate and no
roles to separate. Enquiries are emailed to Mann and not stored. Full audit: docs/33-security-audit-dec-2026.md.

## In place
- No secrets in the repository or git history (all 299 commits on every branch scanned, 6 Dec 2026); `.env*` ignored;
  secrets live in Cloudflare (docs/infrastructure.md). Public by design: the GA4 Measurement ID, the IndexNow key file,
  the business phone and info@mannpatel.me.
- Headers (src/lib/security-headers.ts): HSTS 1 year + subdomains, nosniff, X-Frame-Options DENY, strict referrer,
  Permissions-Policy, COOP, and an **enforced** hash-based Content Security Policy (no `unsafe-inline` scripts). The
  form endpoint's own responses carry `default-src 'none'`.
- `http://` and `www` redirect to `https://mannpatel.me` (src/worker/entry.ts).
- CORS: no `Access-Control-Allow-Origin` anywhere, so other sites can't read the endpoint's answers; posts from
  another site's pages are refused (Sec-Fetch-Site / Origin check, src/lib/enquiry/request-guard.ts).
- Enquiry form: honeypot, signed time token, optional Turnstile, server-side validation against allow-lists, link
  limit, dedupe, a body limit on the bytes actually read, an in-memory rate limit plus Cloudflare's shared rate-limit
  binding (`ratelimits` in wrangler.jsonc); visitor text is HTML-escaped in the email and stripped of line breaks in
  headers; logs hold metadata only.
- Privacy Policy and Terms linked in the footer (drafts: have a lawyer review). Payment notice on /contact/.
- Dependabot weekly (npm + GitHub Actions); `npm audit` clean on 6 Dec 2026. CI runs with a read-only token that is
  not kept on disk.

## Re-checked 13 Dec 2026
- No changes to the form endpoint, Worker, headers or CI permissions since the 6 Dec audit. No secrets in any
  commit since then on any branch. Every page is built ahead of time, so the two `set:html` uses added since
  (page titles and button labels) only ever hold the site's own text.
- Against a local build: cross-site posts and foreign `Origin`s get 403, a 100 KB body 413 (chunked: 400), JSON
  bodies 400, a post missing required fields 400, and `/.env`, `/.git/config`, `/package.json`, source files and `..`
  paths are 404. The endpoint answers with `default-src 'none'` and no CORS header. 188 unit tests pass.
- A post without the time token is accepted as low trust, on purpose: visitors without JavaScript have none. A
  script can send `Sec-Fetch-Site` itself, so until Turnstile is on, the rate limit (3 a minute per address) is
  what slows scripted spam. Turnstile is the step below that closes it.
- `npm audit`: 6 moderate, all one advisory in `css-what` (GHSA-4x64-245j-54h4, GHSA-2xp8-p559-r942), reached only
  through `svgo`, which Astro loads only when a site opts into `svgoOptimizer`. This site doesn't, and neither
  package is in `dist/`. Left for Astro/SVGO to update; `npm audit fix --force` would downgrade Astro to 5.
- GitHub reports Dependabot alerts as turned off for this repository (version updates are on).

## Still to do by hand
- **GitHub → Settings → Advanced Security: turn on Dependabot alerts** (and, while there, secret scanning with push
  protection), so a vulnerable dependency or a pushed key is flagged by GitHub itself.
- **GitHub → Settings → Pages: turn GitHub Pages off** (it is on, but Cloudflare serves the site). Only then delete
  the root `CNAME` file; deleting it first would publish the repository's files at mannp6903.github.io.
- Cloudflare: switch on Turnstile, site key first (build variable `PUBLIC_TURNSTILE_SITE_KEY`, redeploy, check the
  box shows on both forms), then the secret (`TURNSTILE_SECRET_KEY`). Steps: docs/infrastructure.md §3. Until
  13 Dec 2026 only the project brief had the box and the build refused a site key without the secret it can't see;
  both are fixed.
- Cloudflare: keep Rocket Loader and Zaraz off (the enforced CSP would block the scripts they inject).
- After the next deploy: open the site with the browser console open and check there are no CSP errors; send one
  test enquiry. If something is blocked, roll back the deployment in Cloudflare (Workers & Pages → Deployments).
- Add SPF/DKIM/DMARC per docs/email-dns.md; scan at securityheaders.com and ssllabs.com/ssltest.
- Consider making this repository private: the site doesn't need it public, and docs/ holds business notes.

## Monthly
- Review and merge Dependabot PRs; run `npm audit`, `npm test`, `npm run build`.
- Check Cloudflare logs for `enquiry_rate_limited` and `enquiry_rejected`; read DMARC reports; rotate any key shared
  outside Cloudflare.
