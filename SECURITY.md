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

## Still to do by hand
- **GitHub → Settings → Pages: turn GitHub Pages off** (it is on, but Cloudflare serves the site). Only then delete
  the root `CNAME` file; deleting it first would publish the repository's files at mannp6903.github.io.
- Cloudflare: set `PUBLIC_TURNSTILE_SITE_KEY` (build variable) + `TURNSTILE_SECRET_KEY` (secret).
- Cloudflare: keep Rocket Loader and Zaraz off (the enforced CSP would block the scripts they inject).
- After the next deploy: open the site with the browser console open and check there are no CSP errors; send one
  test enquiry. If something is blocked, roll back the deployment in Cloudflare (Workers & Pages → Deployments).
- Add SPF/DKIM/DMARC per docs/email-dns.md; scan at securityheaders.com and ssllabs.com/ssltest.
- Consider making this repository private: the site doesn't need it public, and docs/ holds business notes.

## Monthly
- Review and merge Dependabot PRs; run `npm audit`, `npm test`, `npm run build`.
- Check Cloudflare logs for `enquiry_rate_limited` and `enquiry_rejected`; read DMARC reports; rotate any key shared
  outside Cloudflare.
