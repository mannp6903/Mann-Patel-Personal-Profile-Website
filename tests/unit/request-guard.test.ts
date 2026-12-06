import { describe, it, expect } from 'vitest';
import { isCrossOriginPost, readBodyCapped } from '../../src/lib/enquiry/request-guard';

const URL_ = 'https://mannpatel.me/api/enquiry/';
const h = (init: Record<string, string>) => new Headers(init);

describe('isCrossOriginPost', () => {
  it('allows posts from this site (Sec-Fetch-Site same-origin, or a matching Origin when that header is missing)', () => {
    expect(isCrossOriginPost('POST', h({ 'sec-fetch-site': 'same-origin', origin: 'https://mannpatel.me' }), URL_)).toBe(false);
    expect(isCrossOriginPost('POST', h({ origin: 'https://mannpatel.me' }), URL_)).toBe(false);
    expect(isCrossOriginPost('POST', h({ 'sec-fetch-site': 'none' }), URL_)).toBe(false);
    // Local preview: the host includes the port.
    expect(isCrossOriginPost('POST', h({ origin: 'http://127.0.0.1:4321' }), 'http://127.0.0.1:4321/api/enquiry/')).toBe(false);
  });

  it('allows requests that are not from a browser page (no Sec-Fetch-Site, no Origin): curl, the check script, tests', () => {
    expect(isCrossOriginPost('POST', h({}), URL_)).toBe(false);
  });

  it('blocks posts made from another website, including a sandboxed frame (Origin: null)', () => {
    expect(isCrossOriginPost('POST', h({ 'sec-fetch-site': 'cross-site', origin: 'https://evil.example' }), URL_)).toBe(true);
    expect(isCrossOriginPost('POST', h({ 'sec-fetch-site': 'cross-site', origin: 'null' }), URL_)).toBe(true);
    expect(isCrossOriginPost('POST', h({ 'sec-fetch-site': 'same-site' }), URL_)).toBe(true);
    // Browsers without Sec-Fetch-Site (Safari before 16.4) fall back to Origin.
    expect(isCrossOriginPost('POST', h({ origin: 'https://evil.example' }), URL_)).toBe(true);
    expect(isCrossOriginPost('POST', h({ origin: 'https://mannpatel.me.evil.example' }), URL_)).toBe(true);
    expect(isCrossOriginPost('POST', h({ origin: 'null' }), URL_)).toBe(true);
    // Sec-Fetch-Site wins over a matching Origin, so it can't be faked by choosing the header.
    expect(isCrossOriginPost('POST', h({ 'sec-fetch-site': 'cross-site', origin: 'https://mannpatel.me' }), URL_)).toBe(true);
  });

  it('never blocks GET or HEAD (the form fetches its time token with GET)', () => {
    expect(isCrossOriginPost('GET', h({ 'sec-fetch-site': 'cross-site' }), URL_)).toBe(false);
    expect(isCrossOriginPost('HEAD', h({ origin: 'https://evil.example' }), URL_)).toBe(false);
  });
});

describe('readBodyCapped', () => {
  /** A body sent in pieces, with no Content-Length (as a chunked upload is). */
  const chunked = (parts: string[]) =>
    new Request(URL_, {
      method: 'POST',
      body: new ReadableStream<Uint8Array>({
        start(c) {
          for (const p of parts) c.enqueue(new TextEncoder().encode(p));
          c.close();
        },
      }),
      // Node needs this for a streamed request body; browsers and Workers ignore it.
      duplex: 'half',
    } as RequestInit);

  it('returns the whole body when it fits', async () => {
    const bytes = await readBodyCapped(chunked(['{"a":', '1}']), 64);
    expect(new TextDecoder().decode(bytes!)).toBe('{"a":1}');
  });

  it('returns null as soon as the body passes the limit, even with no Content-Length', async () => {
    expect(await readBodyCapped(chunked(['x'.repeat(40), 'y'.repeat(40)]), 64)).toBeNull();
    expect(await readBodyCapped(chunked(['x'.repeat(64)]), 64)).not.toBeNull(); // exactly the limit is fine
  });

  it('treats a request without a body as empty', async () => {
    expect((await readBodyCapped(new Request(URL_, { method: 'POST' }), 64))!.byteLength).toBe(0);
  });
});
