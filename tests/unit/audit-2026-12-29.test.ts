import { describe, expect, it } from 'vitest';
import { rateLimitAddress } from '../../src/lib/enquiry/limits';
import { withScriptNonce } from '../../src/lib/security-headers';

describe('rateLimitAddress', () => {
  it('counts IPv4 addresses one by one, however they are written', () => {
    expect(rateLimitAddress('203.0.113.7')).toBe('203.0.113.7');
    expect(rateLimitAddress('::ffff:203.0.113.7')).toBe('203.0.113.7');
    expect(rateLimitAddress('unknown')).toBe('unknown');
  });
  it('counts a whole IPv6 /64 as one sender', () => {
    const one = rateLimitAddress('2001:db8:1:2::1');
    expect(one).toBe('2001:db8:1:2::/64');
    for (const ip of ['2001:db8:1:2:ffff:ffff:ffff:ffff', '2001:0DB8:0001:0002:0:0:0:9', '2001:db8:1:2:a::b']) expect(rateLimitAddress(ip), ip).toBe(one);
    expect(rateLimitAddress('2001:db8:1:3::1')).not.toBe(one);
    expect(rateLimitAddress('2001:db8::1')).toBe('2001:db8:0:0::/64');
    expect(rateLimitAddress('::1')).toBe('0:0:0:0::/64');
  });
});

describe('withScriptNonce', () => {
  const page = (type = 'text/html', csp = "default-src 'self'; script-src 'self' 'sha256-abc='; object-src 'none'") =>
    new Response('<p>', { headers: { 'Content-Type': type, 'Content-Security-Policy': csp } });
  const nonce = (r: Response) => r.headers.get('Content-Security-Policy')?.match(/script-src 'self' 'nonce-([^']+)'/)?.[1];

  it('gives each HTML page its own nonce and keeps the rest of the policy', () => {
    const [a, b] = [withScriptNonce(page()), withScriptNonce(page('text/html; charset=utf-8'))];
    expect(atob(nonce(a)!)).toHaveLength(16);
    expect(nonce(a)).not.toBe(nonce(b));
    expect(a.headers.get('Content-Security-Policy')).toContain("'sha256-abc='; object-src 'none'");
  });
  it('leaves files and the form endpoint alone', () => {
    expect(nonce(withScriptNonce(page('text/css')))).toBeUndefined();
    expect(withScriptNonce(page('text/html', "default-src 'none'")).headers.get('Content-Security-Policy')).toBe("default-src 'none'");
  });
});
