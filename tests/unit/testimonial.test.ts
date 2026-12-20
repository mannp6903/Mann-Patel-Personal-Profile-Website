import { describe, expect, it } from 'vitest';
import { testimonialData } from '../../src/lib/testimonial';

describe('Testimonial (Website Playbook, 16 Nov 2026): nothing without real data', () => {
  it('shows nothing without both a quote and a name', () => {
    expect(testimonialData(undefined)).toBeNull();
    expect(testimonialData(null)).toBeNull();
    expect(testimonialData({})).toBeNull();
    expect(testimonialData({ quote: 'Great work.' })).toBeNull();
    expect(testimonialData({ name: 'Client Name' })).toBeNull();
    expect(testimonialData({ quote: '   ', name: 'Client Name' })).toBeNull();
    expect(testimonialData({ quote: 'Great work.', name: '', business: 'Shop', suburb: 'Agincourt' })).toBeNull();
  });

  it('keeps the words exactly (trimmed), drops empty extras, and links only a real https address', () => {
    expect(testimonialData({ quote: ' Great work. ', name: ' Client Name ', business: '', suburb: 'Agincourt', reviewUrl: 'not a url' })).toEqual({
      quote: 'Great work.',
      name: 'Client Name',
      business: null,
      suburb: 'Agincourt',
      reviewUrl: null,
    });
    expect(testimonialData({ quote: 'Q', name: 'N', reviewUrl: 'https://g.page/r/abc/review' })?.reviewUrl).toBe('https://g.page/r/abc/review');
    expect(testimonialData({ quote: 'Q', name: 'N', reviewUrl: 'javascript:alert(1)' })?.reviewUrl).toBeNull();
  });
});

// SEO audit, 20 Dec 2026: the reviews strip (src/components/ReviewsStrip.astro) reads src/data/reviews.ts through
// reviewsToShow(). The list is empty until Mann has real words with permission, so these use made-up entries that
// never reach the site.
describe('reviews to show', async () => {
  const { reviews, reviewsToShow } = await import('../../src/data/reviews');
  const base = { quote: 'Words.', name: 'A. B.', source: 'Written testimonial' as const, date: '2027-01-01', permission: 'Email, 2027-01-02' };

  it('the real list is empty, so the strip shows nothing anywhere', () => {
    expect(reviews).toEqual([]);
    expect(reviewsToShow(reviews)).toEqual([]);
  });

  it('never shows an entry without a quote, a name or a recorded permission', () => {
    expect(reviewsToShow([{ ...base, permission: '' }, { ...base, quote: ' ' }, { ...base, name: '' }])).toEqual([]);
  });

  it('newest first, at most the limit, and on a case study only that project', () => {
    const list = [
      { ...base, date: '2027-01-01', project: 'samp-hair-spa' },
      { ...base, date: '2027-03-01', project: 'krish-consultancy', area: 'Scarborough' },
      { ...base, date: '2027-02-01' },
    ];
    expect(reviewsToShow(list).map((r) => r.date)).toEqual(['2027-03-01', '2027-02-01', '2027-01-01']);
    expect(reviewsToShow(list, { limit: 1 })).toHaveLength(1);
    expect(reviewsToShow(list, { project: 'samp-hair-spa' }).map((r) => r.date)).toEqual(['2027-01-01']);
    expect(reviewsToShow(list, { project: 'nest-and-rest-cleaning' })).toEqual([]);
  });
});
