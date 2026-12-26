import { describe, expect, it, vi } from 'vitest';

// The structured data for a production build (absolute URLs on). Nothing here is fetched or sent anywhere.
vi.mock('astro:env/client', () => ({ PUBLIC_SITE_URL: 'https://mannpatel.me', PUBLIC_CONTACT_PHONE: undefined }));
vi.mock('astro:env/server', () => ({ SITE_MODE: 'production', SITE_INDEXING: true }));

const { businessJsonLd, offerPrice, packageOffer, personJsonLd, personRef, websiteJsonLd } = await import('../../src/lib/seo');
const { packages, packageById } = await import('../../src/data/packages');
const { businessSameAs, businessProfiles, gbp, logo, social } = await import('../../src/data/site');

type Offer = Record<string, unknown> & { name: string; itemOffered: { url: string } };

describe('structured data: prices come from src/data/packages.ts (the data /pricing/ shows)', () => {
  const catalog = (businessJsonLd({ withServices: true }) as { hasOfferCatalog: { itemListElement: Offer[] } }).hasOfferCatalog;
  const byName = Object.fromEntries(catalog.itemListElement.map((o) => [o.name, o]));

  it('every published package is an Offer in the business catalogue, in CAD', () => {
    for (const p of packages.filter((x) => x.price.amount !== null)) {
      expect(byName[p.name], p.name).toBeDefined();
      expect(byName[p.name].priceCurrency, p.name).toBe('CAD');
      expect(byName[p.name].itemOffered.url, p.name).toBe(`https://mannpatel.me${p.page}`);
    }
    // Every Offer in the catalogue carries a currency and a price (or a price range).
    for (const o of catalog.itemListElement) {
      expect(o.priceCurrency, o.name).toBe('CAD');
      expect(o.price !== undefined || (o.priceSpecification as { minPrice?: number })?.minPrice !== undefined, o.name).toBe(true);
    }
  });

  it('fixed prices, the Website Fix range and the Website Care monthly price follow the package data', () => {
    for (const id of ['website-launch', 'website-enquiry', 'local-visibility'] as const) {
      const p = packageById(id)!;
      expect(byName[p.name].price, id).toBe(p.price.amount);
    }
    const fix = packageById('website-fix')!;
    expect(byName[fix.name].price).toBeUndefined();
    expect(byName[fix.name].priceSpecification).toMatchObject({ minPrice: fix.price.amount, maxPrice: fix.price.max, priceCurrency: 'CAD' });
    const care = packageById('care')!;
    expect(byName[care.name].price).toBe(care.price.amount);
    expect(byName[care.name].priceSpecification).toMatchObject({ '@type': 'UnitPriceSpecification', unitCode: 'MON', price: care.price.amount });
  });

  it('service and industry pages use the same pricing (one helper)', () => {
    for (const p of packages) expect(packageOffer(p)).toMatchObject({ name: p.name, ...offerPrice(p) });
  });
});

describe('structured data: the business node', () => {
  const biz = businessJsonLd() as Record<string, any>;

  // SEO audit, 20 Dec 2026: the wider region too, as the profile says ("Toronto and the GTA").
  it('serves the Greater Toronto Area as well as its area pages and Toronto', () => {
    expect(JSON.stringify(biz.areaServed)).toContain('Greater Toronto Area');
  });

  it('has a logo of at least 112 px, on this site', () => {
    expect(biz.logo).toMatchObject({ '@type': 'ImageObject', url: `https://mannpatel.me${logo.src}` });
    expect(Math.min(logo.width, logo.height)).toBeGreaterThanOrEqual(112);
  });

  it('lists the Google Business Profile (the full Maps URL once supplied) and only real profile URLs', () => {
    expect(biz.sameAs).toEqual(businessSameAs);
    expect(biz.sameAs).toContain(gbp.mapsUrl ?? gbp.url);
    for (const u of biz.sameAs) expect(u).toMatch(/^https:\/\//);
  });

  it('has the Business Profile on Google Maps as hasMap while its full Maps address is set', () => {
    if (gbp.mapsUrl === null) expect(biz).not.toHaveProperty('hasMap');
    else {
      expect(biz.hasMap).toBe(gbp.mapsUrl);
      expect(biz.sameAs).toContain(biz.hasMap);
    }
  });

  // SEO audit, 13 Dec 2026: the directory profiles (Clutch, DesignRush, GoodFirms, Yelp) and the Facebook Page join
  // sameAs only once Mann supplies them, as plain profile URLs.
  const TRACKING = /[?&](utm_[a-z]+|fbclid|gclid|msclkid|igshid|si|ref|ref_src|source|mibextid)=/i;
  const DIRECTORIES = {
    clutch: /^https:\/\/clutch\.co\/profile\/[^\s/?#]+\/?$/,
    designrush: /^https:\/\/www\.designrush\.com\/agency\/profile\/[^\s/?#]+\/?$/,
    goodfirms: /^https:\/\/www\.goodfirms\.co\/company\/[^\s/?#]+\/?$/,
    yelp: /^https:\/\/www\.yelp\.(ca|com)\/biz\/[^\s/?#]+\/?$/,
  } as const;

  it('every sameAs URL is a plain https profile address, with no tracking parameters', () => {
    for (const u of biz.sameAs) {
      expect(u, u).toMatch(/^https:\/\/[^\s[\]]+$/);
      expect(u, u).not.toMatch(TRACKING);
    }
  });

  it('a directory profile is in sameAs once set (on its own site), and nowhere while it is null', () => {
    for (const [id, shape] of Object.entries(DIRECTORIES) as [keyof typeof DIRECTORIES, RegExp][]) {
      const url = businessProfiles[id];
      if (url === null) expect(biz.sameAs.some((u: string) => u.includes(id)), id).toBe(false);
      else {
        expect(url, id).toMatch(shape);
        expect(biz.sameAs, id).toContain(url);
      }
    }
  });

  it('the Facebook Page joins the business sameAs once set (and not before)', () => {
    const facebook = social.find((s) => s.id === 'facebook')!.url;
    if (facebook === null) expect(biz.sameAs.some((u: string) => /facebook\.com/.test(u))).toBe(false);
    else {
      expect(facebook).toMatch(/^https:\/\/www\.facebook\.com\/[^\s?#]+$/);
      expect(biz.sameAs).toContain(facebook);
    }
  });
});

// SEO audit, 13 Dec 2026: Mann's page is /about/ (where the full Person is the ProfilePage's main entity). The full
// Person and every reference to it (guide author, business founder, WebSite publisher) give the same url and @id.
describe('structured data: the Person', () => {
  it('the full Person and every reference agree on the @id and on the url, /about/', () => {
    const person = personJsonLd() as Record<string, any>;
    const refs = [personRef(), (businessJsonLd() as Record<string, any>).founder, (websiteJsonLd() as Record<string, any>).publisher];
    expect(person['@id']).toBe('https://mannpatel.me/#person');
    expect(person.url).toBe('https://mannpatel.me/about/');
    for (const r of refs) expect(r).toMatchObject({ '@type': 'Person', '@id': person['@id'], name: 'Mann Patel', url: person.url });
    // The portrait is still on this site, from the site root.
    expect(person.image).toBe('https://mannpatel.me/brand/mann-patel-portrait.jpg');
  });

  // SEO audit, 20 Dec 2026: the two entities point at each other, and the Person is told apart by place and businesses.
  it('works for the business (never Nest & Rest), studied at Seneca Polytechnic and says which Mann Patel this is', () => {
    const person = personJsonLd() as Record<string, any>;
    const biz = businessJsonLd() as Record<string, any>;
    expect(person.worksFor['@id']).toBe(biz['@id']);
    expect(JSON.stringify(person.worksFor)).not.toMatch(/Nest/);
    expect(biz.founder['@id']).toBe(person['@id']);
    expect(person.alumniOf).toEqual({ '@type': 'CollegeOrUniversity', name: 'Seneca Polytechnic' });
    expect(person.disambiguatingDescription).toContain('Scarborough, Toronto, Ontario');
    expect(person.disambiguatingDescription).toContain('mannpatel.me');
    expect(person.disambiguatingDescription).not.toMatch(/found(ed|er)/i);
  });
});

// SEO audit, 20 Dec 2026: the AI search check is part of Google Listing Setup, not a second product at $650.
describe('structured data: the AI search check', () => {
  const catalog = (businessJsonLd({ withServices: true }) as Record<string, any>).hasOfferCatalog.itemListElement as Record<string, any>[];
  it('is not an Offer of its own; Google Listing Setup names it as a related service', () => {
    expect(catalog.some((o) => /AI search/i.test(o.name))).toBe(false);
    const listing = catalog.find((o) => o.name === packageById('local-visibility')!.name)!;
    expect(listing.itemOffered.isRelatedTo).toMatchObject({ '@type': 'Service', url: 'https://mannpatel.me/services/ai-search-optimization/' });
    // One Offer per priced package, nothing else.
    expect(catalog).toHaveLength(packages.filter((p) => p.price.amount !== null).length);
  });
});

// SEO report follow-up (19 Nov 2026): demo videos (src/data/videos.ts) get VideoObject data on the page that shows
// them with their transcript. The list is empty until Mann posts the recordings, so this uses a made-up test entry
// that never reaches the site.
describe('structured data: demo videos', async () => {
  const { videoJsonLd } = await import('../../src/lib/seo');
  const { videos, videoLength } = await import('../../src/data/videos');
  const sample = {
    title: 'Test video',
    description: 'A test entry for this unit test only.',
    url: 'https://www.youtube.com/watch?v=test',
    thumbnail: 'https://i.ytimg.com/vi/test/hqdefault.jpg',
    duration: 'PT1M5S',
    uploadDate: '2026-11-19',
    transcript: 'Word for word.',
  };

  it('a VideoObject with Google’s required fields, the length and the transcript, made by Mann for the business', () => {
    const ld = videoJsonLd(sample);
    expect(ld).toMatchObject({
      '@type': 'VideoObject',
      name: sample.title,
      thumbnailUrl: sample.thumbnail,
      uploadDate: sample.uploadDate,
      duration: 'PT1M5S',
      transcript: sample.transcript,
      author: { '@id': 'https://mannpatel.me/#person' },
      publisher: { '@id': 'https://mannpatel.me/#business' },
    });
    expect(ld).not.toHaveProperty('embedUrl');
    expect(videoJsonLd({ ...sample, embedUrl: 'https://www.youtube.com/embed/test' }).embedUrl).toBe('https://www.youtube.com/embed/test');
    // Never a count or a rating.
    expect(JSON.stringify(ld)).not.toMatch(/interactionStatistic|aggregateRating|"review"/i);
  });

  it('every listed video is complete: an ISO 8601 length, a date, a thumbnail and its transcript', () => {
    for (const v of videos) {
      expect(videoLength(v.duration), v.title).not.toBeNull();
      expect(v.uploadDate, v.title).toMatch(/^\d{4}-\d{2}-\d{2}$/);
      expect(v.thumbnail, v.title).toMatch(/^https:\/\//);
      expect(v.url, v.title).toMatch(/^https:\/\//);
      expect(v.transcript.trim().length, v.title).toBeGreaterThan(20);
    }
  });

  it('shows lengths as minutes and seconds', () => {
    expect(videoLength('PT1M')).toBe('1:00');
    expect(videoLength('PT1M5S')).toBe('1:05');
    expect(videoLength('PT45S')).toBe('0:45');
    expect(videoLength('PT1H2M3S')).toBe('1:02:03');
    expect(videoLength('PT')).toBeNull();
    expect(videoLength('1 minute')).toBeNull();
  });
});
