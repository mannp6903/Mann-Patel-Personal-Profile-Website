import { describe, expect, it } from 'vitest';
import { estimate, NEED_IDS, toNeed } from '../../src/lib/estimate';

// "Cut" (21 Dec 2026): the combinations the price calculator, the fit check and the owner summary all add up.
describe('estimate (combined services)', () => {
  it('website + booking is the booking website’s price, once', () => {
    const e = estimate(['web-design', 'booking']);
    expect(e.once).toEqual({ low: 3350, high: 3350 });
    expect(e.monthly).toBeNull();
    expect(e.summary).toBe('$3,350 once');
    expect(e.lines.find((l) => l.id === 'web-design')?.kind).toBe('included');
  });

  it('booking + care is $3,350 once, with $149 a month listed separately', () => {
    const e = estimate(['booking', 'care']);
    expect(e.once).toEqual({ low: 3350, high: 3350 });
    expect(e.monthly).toBe(149);
    expect(e.summary).toBe('$3,350 once, and $149 a month for Website Care');
  });

  it('a quote-only service is never free or $0, and qualifies a subtotal', () => {
    const only = estimate(['search']);
    expect(only.once).toBeNull();
    expect(only.summary).toBe('AEO, GEO & SEO: quoted by scope');
    const mixed = estimate(['profiles', 'search', 'ai-receptionist']);
    expect(mixed.summary).toBe('$650 once, plus AEO, GEO & SEO and AI Receptionist Pilot, quoted by scope');
    // Only the check itself is free; nothing quoted is ever called free or priced at $0.
    for (const ids of [['search'], ['ai-receptionist'], ['search', 'care'], ['search', 'not-sure'], []]) {
      const s = estimate(ids).summary;
      expect(s, ids.join('+')).not.toMatch(/free\b|\$0\b/i);
    }
  });

  it('a fix is a range, and drops out when a website is chosen', () => {
    expect(estimate(['fix']).summary).toBe('$450–$850 once');
    expect(estimate(['fix', 'profiles']).once).toEqual({ low: 1100, high: 1500 });
    expect(estimate(['fix', 'web-design']).once).toEqual({ low: 1950, high: 1950 });
  });

  it('“Help me decide” alone points to the free check; unknown ids are ignored; older ids still read', () => {
    expect(estimate(['not-sure']).summary).toBe('Not sure yet: start with the free website check');
    expect(estimate(['a-yacht']).needs).toEqual([]);
    expect(toNeed('new-website')).toBe('web-design');
    expect(toNeed('google')).toBe('profiles');
    expect(estimate(['booking', 'booking', 'new-website']).needs).toEqual(['web-design', 'booking']);
    expect(NEED_IDS).toContain('ai-receptionist');
  });
});
