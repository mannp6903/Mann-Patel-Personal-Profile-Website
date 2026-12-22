import { describe, expect, it } from 'vitest';
import { scoreFit, nextPath, startingPrice, fitSummary, needsSummary, FIT_NEED_IDS, QUOTED_NEEDS, type FitAnswers } from '../../src/lib/fit';
import { validateEnquiry } from '../../src/lib/enquiry/validate';
import { handleEnquiry } from '../../src/lib/enquiry/handler';
import { RateLimiter, Dedupe } from '../../src/lib/enquiry/limits';
import { ownerSubject, ownerEmailText } from '../../src/lib/enquiry/delivery';
import { ownerEmailHtml } from '../../src/lib/enquiry/email-html';
import { briefText } from '../../src/lib/enquiry/client';
import { packageById } from '../../src/data/packages';

const base: FitAnswers = { businessType: 'beauty', need: 'booking', budget: '2500-5000', timeframe: 'asap', decision: 'me' };

describe('fit check scoring (the inbound system, src/lib/fit.ts)', () => {
  it('a ready owner with the budget is a fit and goes to the calendar', () => {
    expect(scoreFit(base)).toEqual({ outcome: 'fit', reasons: [] });
    expect(nextPath(scoreFit(base))).toBe('/start/fit/');
  });

  it('measures the budget against the published starting price for the need', () => {
    expect(startingPrice('new-website')).toBe(packageById('website-launch')!.price.amount);
    expect(startingPrice('google')).toBe(packageById('local-visibility')!.price.amount);
    // Every need has a published starting price, or is quoted by scope ("Cut": AEO, GEO & SEO and the pilot).
    for (const need of FIT_NEED_IDS) expect(startingPrice(need) !== null || QUOTED_NEEDS.includes(need), need).toBe(true);
    // Under $1,000 can't buy a website, but it can buy a fix or a Google listing.
    expect(scoreFit({ ...base, need: 'new-website', budget: 'under-1000' }).outcome).toBe('smaller-start');
    expect(scoreFit({ ...base, need: 'booking', budget: 'under-1000' }).outcome).toBe('smaller-start');
    expect(scoreFit({ ...base, need: 'redo-website', budget: 'under-1000' }).outcome).toBe('fit');
    expect(scoreFit({ ...base, need: 'google', budget: 'under-1000' }).outcome).toBe('fit');
    // Booking starts with the Website package, so $1,000–$2,500 is enough to start.
    expect(scoreFit({ ...base, need: 'booking', budget: '1000-2500' }).outcome).toBe('fit');
    // "Not sure" never rules anyone out.
    expect(scoreFit({ ...base, need: 'new-website', budget: 'not-sure' }).outcome).toBe('fit');
    expect(nextPath(scoreFit({ ...base, need: 'new-website', budget: 'under-1000' }))).toBe('/start/resources/?why=budget');
  });

  it('with several needs, the budget rules a lead out only when it can start none of them ("Cut")', () => {
    expect(scoreFit({ ...base, need: 'web-design', needs: ['web-design', 'booking'], budget: 'under-1000' }).outcome).toBe('smaller-start');
    // A Google profile ($650) fits under $1,000 even beside a website.
    expect(scoreFit({ ...base, need: 'web-design', needs: ['web-design', 'profiles'], budget: 'under-1000' }).outcome).toBe('fit');
    // Quoted work has no price to measure against, so it never rules anyone out.
    expect(scoreFit({ ...base, need: 'search', needs: ['search'], budget: 'under-1000' }).outcome).toBe('fit');
    expect(needsSummary({ need: 'booking', needs: ['booking', 'web-design'] })).toEqual({
      names: ['Websites That Book Appointments', 'Website Design & Redesign'],
      estimate: '$3,350 once',
    });
  });

  it('too early is "not yet": not open and not opening soon, or more than 3 months away', () => {
    expect(scoreFit({ ...base, businessType: 'not-started', opening: 'soon' }).outcome).toBe('fit');
    expect(scoreFit({ ...base, businessType: 'not-started', opening: 'later' })).toEqual({ outcome: 'not-yet', reasons: ['not-open'] });
    expect(scoreFit({ ...base, businessType: 'not-started', opening: 'not-sure' }).outcome).toBe('not-yet');
    expect(nextPath(scoreFit({ ...base, businessType: 'not-started', opening: 'later' }))).toBe('/start/resources/?why=not-open');
    expect(scoreFit({ ...base, timeframe: 'later' })).toEqual({ outcome: 'not-yet', reasons: ['later'] });
    expect(nextPath(scoreFit({ ...base, timeframe: 'later' }))).toBe('/start/resources/?why=later');
    // "Not yet" wins over a budget gap: it's the reason that matters first.
    expect(scoreFit({ ...base, timeframe: 'later', need: 'new-website', budget: 'under-1000' }).outcome).toBe('not-yet');
  });

  it('someone else deciding never rules a lead out; it only adds a note for the call', () => {
    const r = scoreFit({ ...base, decision: 'other' });
    expect(r).toEqual({ outcome: 'fit', reasons: ['decider'] });
    expect(fitSummary(r)).toMatch(/invite them to the call/);
  });
});

describe('fit check validation and handling', () => {
  const answers = { form: 'fit', name: 'Priya Shah', email: 'priya@example.ca', ...base };

  it('asks every question, the opening date only for a business that has not opened, and no message', () => {
    const r = validateEnquiry({ form: 'fit', name: 'A', email: 'a@example.ca' });
    expect(r.ok).toBe(false);
    if (!r.ok) expect(Object.keys(r.errors).sort()).toEqual(['budget', 'businessType', 'decision', 'need', 'timeframe']);
    const early = validateEnquiry({ ...answers, businessType: 'not-started' });
    expect(early.ok).toBe(false);
    if (!early.ok) expect(Object.keys(early.errors)).toEqual(['opening']);
    const ok = validateEnquiry(answers);
    expect(ok.ok).toBe(true);
    if (ok.ok) expect(ok.value).toMatchObject({ form: 'fit', businessType: 'beauty', need: 'booking', opening: '', decision: 'me', message: '' });
    // An opening date given by a business that is open is dropped, not stored.
    const open = validateEnquiry({ ...answers, opening: 'later' });
    if (open.ok) expect(open.value.opening).toBe('');
  });

  it('refuses unknown answers and unknown forms; the other forms are unchanged', () => {
    const r = validateEnquiry({ ...answers, need: 'a-yacht', form: 'fit' });
    expect(r.ok).toBe(false);
    expect(validateEnquiry({ ...answers, form: 'other' }).ok).toBe(false);
    const brief = validateEnquiry({ name: 'A', email: 'a@example.ca', message: 'We need a new website for our bakery soon.' });
    expect(brief.ok).toBe(true);
    if (brief.ok) expect(brief.value.form).toBe('');
  });

  it('scores on the server and returns the next page; the owner email says which kind of lead it is', async () => {
    const sent: { lead: Record<string, unknown> }[] = [];
    const res = await handleEnquiry(
      { ...answers, need: 'new-website', budget: 'under-1000' },
      { ip: '1.2.3.4' },
      { mode: 'webhook', production: false, webhookUrl: 'https://example.invalid/hook' },
      {
        fetch: (async (_url: string, init: RequestInit) => {
          sent.push(JSON.parse(String(init.body)));
          return new Response('{}', { status: 200 });
        }) as unknown as typeof fetch,
        now: () => Date.parse('2026-12-19T12:00:00Z'),
        limiter: new RateLimiter(),
        dedupe: new Dedupe(),
        log: () => {},
        randomId: () => 'enq_fit_1',
      },
    );
    expect(res.status).toBe(200);
    expect(res.body).toMatchObject({ ok: true, fit: 'smaller-start', next: '/start/resources/?why=budget' });
    // The follow-up sheet (tools/inbound-followup) reads lead.fit.outcome to decide who gets the emails.
    expect(sent[0].lead).toMatchObject({ form: 'fit', fit: { outcome: 'smaller-start', reasons: ['budget'] } });

    const lead = { ...(sent[0].lead as never as Parameters<typeof ownerSubject>[0]) };
    expect(ownerSubject(lead)).toBe('Fit check, smaller start: Priya Shah');
    expect(ownerEmailText(lead)).toContain('Fit check: Budget below the starting price');
    expect(ownerEmailHtml(lead, ownerSubject(lead))).toContain('Needs');
    expect(ownerEmailText(lead)).toContain('Needs: A new website. Estimate: $1,950 once');
    expect(ownerSubject({ ...lead, fit: { outcome: 'fit', reasons: [] } })).toBe('Qualified lead: Priya Shah');
  });

  it('the email-app fallback carries the fit answers', () => {
    const text = briefText({ ...answers, businessType: 'not-started', opening: 'soon' });
    expect(text).toContain('Business type: I haven’t opened yet');
    expect(text).toContain('Opening: In the next 3 months');
    expect(text).toContain('Needs: Websites That Book Appointments. Estimate: $3,350 once');
    expect(text).toContain('Decides: I do');
  });
});
