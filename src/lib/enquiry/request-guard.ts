/**
 * Request checks for /api/enquiry/ (security audit, 6 Dec 2026). Framework-free, so they can be unit tested.
 *
 * - `isCrossOriginPost`: the form endpoint takes posts from this site's own pages only. Without it, any other website
 *   could make its visitors' browsers post enquiries here, each from a different IP address, which gets around the
 *   per-address rate limit. Same rule as Go's net/http CrossOriginProtection: trust `Sec-Fetch-Site` (sent by every
 *   current browser, and not settable by page scripts), else compare `Origin` with the request's own host. A request
 *   with neither header is not from a browser page (curl, scripts/check-enquiry.mjs, the tests) and is allowed: it
 *   gains nothing a direct request wouldn't, and the other checks still apply.
 * - `readBodyCapped`: Content-Length can be left out (chunked uploads), so the size limit is enforced on the bytes
 *   actually read. Cloudflare Workers accept bodies far larger than this form needs.
 */

const SAFE_METHODS = new Set(['GET', 'HEAD', 'OPTIONS']);

/** True when a browser sent this state-changing request from another site's page. */
export function isCrossOriginPost(method: string, headers: Headers, requestUrl: string): boolean {
  if (SAFE_METHODS.has(method.toUpperCase())) return false;
  const site = headers.get('sec-fetch-site');
  // "none" is a request the person started themselves (address bar, bookmark); "same-site" would be another
  // subdomain of mannpatel.me, which has no forms of its own.
  if (site) return site !== 'same-origin' && site !== 'none';
  const origin = headers.get('origin');
  if (!origin) return false;
  try {
    return new URL(origin).host !== new URL(requestUrl).host;
  } catch {
    return true; // "null" (a sandboxed frame or a file) or a malformed value
  }
}

/** The request body, or null when it is larger than `maxBytes` (reading stops as soon as it is). */
export async function readBodyCapped(request: Request, maxBytes: number): Promise<Uint8Array<ArrayBuffer> | null> {
  if (!request.body) return new Uint8Array(0);
  const reader = request.body.getReader();
  const chunks: Uint8Array[] = [];
  let size = 0;
  for (;;) {
    const { done, value } = await reader.read();
    if (done) break;
    size += value.byteLength;
    if (size > maxBytes) {
      await reader.cancel().catch(() => {});
      return null;
    }
    chunks.push(value);
  }
  const out = new Uint8Array(size);
  let offset = 0;
  for (const c of chunks) {
    out.set(c, offset);
    offset += c.byteLength;
  }
  return out;
}
