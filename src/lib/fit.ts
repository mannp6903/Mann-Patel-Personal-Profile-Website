/**
 * The fit check (the inbound system, 19 Dec 2026; docs/42-inbound-system.md).
 *
 * A short, one-question-at-a-time form at /start/ that decides, from the answers, where the visitor goes next:
 *
 * - `fit`           → /start/fit/: pick a time for the 15-minute call. The follow-up emails (tools/inbound-followup)
 *                     chase only these leads, and only until they book, reply or say stop.
 * - `smaller-start` → /start/resources/?why=budget: what their budget does buy today (the smaller packages and the
 *                     free check), with no follow-up sequence.
 * - `not-yet`       → /start/resources/?why=…: too early (not open yet, or more than three months away), free help
 *                     and an open door, with no follow-up sequence.
 *
 * Pure and framework-free: the browser uses it to show the right next step, and the server
 * (src/lib/enquiry/handler.ts) runs the same function on what was actually sent, so the owner email, the follow-up
 * sheet and the page the visitor lands on always agree. Change a rule here and every one of them follows.
 *
 * The budget rule reads the published prices (src/data/packages.ts), so it can't drift from /pricing/.
 */
import { packages, type PackageId } from '../data/packages';
import { estimate, toNeed, NEED_NAMES, type NeedId } from './estimate';

export const FIT_FORM = 'fit';

export const FIT_TYPE_OPTIONS = [
  { id: 'beauty', label: 'Salon, spa or beauty' },
  { id: 'home-services', label: 'Cleaning or home services' },
  { id: 'trades', label: 'Trades or contractor' },
  { id: 'health', label: 'Clinic, health or wellness' },
  { id: 'food', label: 'Restaurant, café or food' },
  { id: 'professional', label: 'Consultant or professional services' },
  { id: 'other', label: 'Something else' },
  { id: 'not-started', label: 'I haven’t opened yet' },
] as const;

/**
 * "Cut" (21 Dec 2026): what they need, as the five public services plus "Help me decide", and more than one may be
 * chosen. The names are the services' own (src/lib/estimate.ts → NEED_NAMES).
 */
const FIT_NEEDS: NeedId[] = ['web-design', 'booking', 'search', 'profiles', 'ai-receptionist', 'not-sure'];
export const FIT_NEED_OPTIONS = FIT_NEEDS.map((id) => ({ id, label: NEED_NAMES[id] }));
/** Answers sent before "Cut" (one need, older ids) are still read, and labelled the way they were asked. */
const LEGACY_NEED_OPTIONS = [
  { id: 'new-website', label: 'A new website' },
  { id: 'redo-website', label: 'Fix or redo my website' },
  { id: 'google', label: 'Show up on Google and Maps' },
] as const;
export const FIT_NEED_LABELS: readonly { id: string; label: string }[] = [...FIT_NEED_OPTIONS, ...LEGACY_NEED_OPTIONS];

/** Asked only when the business hasn't opened yet. */
export const FIT_OPENING_OPTIONS = [
  { id: 'soon', label: 'In the next 3 months' },
  { id: 'later', label: 'More than 3 months from now' },
  { id: 'not-sure', label: 'Not sure yet' },
] as const;

export const FIT_DECISION_OPTIONS = [
  { id: 'me', label: 'I do' },
  { id: 'shared', label: 'Me and a partner' },
  { id: 'other', label: 'Someone else' },
] as const;

export const FIT_TYPE_IDS: readonly string[] = FIT_TYPE_OPTIONS.map((o) => o.id);
export const FIT_NEED_IDS: readonly string[] = FIT_NEED_LABELS.map((o) => o.id);
export const FIT_OPENING_IDS: readonly string[] = FIT_OPENING_OPTIONS.map((o) => o.id);
export const FIT_DECISION_IDS: readonly string[] = FIT_DECISION_OPTIONS.map((o) => o.id);

/**
 * The smallest package that starts each need. Online booking starts with the Website package (booking is added to a
 * site), so a booking budget is measured against it, not against Website + Booking.
 */
const STARTS_WITH: Record<string, PackageId> = {
  'web-design': 'website-launch',
  booking: 'website-launch',
  profiles: 'local-visibility',
  'not-sure': 'website-fix',
  // Older answers, as they were scored.
  'new-website': 'website-launch',
  'redo-website': 'website-fix',
  google: 'local-visibility',
};
/** Quoted by scope: no published price to measure a budget against, so the budget never rules these out. */
export const QUOTED_NEEDS: readonly string[] = ['search', 'ai-receptionist'];

/** The most each budget answer allows (src/lib/enquiry/options.ts → BUDGET_OPTIONS). "Not sure" never rules anyone out. */
const BUDGET_CEILING: Record<string, number> = {
  'under-1000': 999,
  '1000-2500': 2500,
  '2500-5000': 5000,
  'over-5000': Number.POSITIVE_INFINITY,
  'not-sure': Number.POSITIVE_INFINITY,
};

/** The lowest published price for a need (CAD, before tax), or null when that price isn't published. */
export function startingPrice(need: string): number | null {
  const id = STARTS_WITH[need];
  const p = id ? packages.find((x) => x.id === id) : undefined;
  return p?.price.amount ?? null;
}

export type FitOutcome = 'fit' | 'smaller-start' | 'not-yet';

/**
 * Why a lead landed where it did. `not-open` and `later` send it to "not yet"; `budget` to "a smaller start";
 * `decider` never rules anyone out, it only reminds Mann to ask for the decision-maker on the call.
 */
export type FitReason = 'not-open' | 'later' | 'budget' | 'decider';

export interface FitAnswers {
  businessType: string;
  /** The first need chosen (kept for answers sent before "Cut"). */
  need: string;
  /** Every need chosen ("Cut"); when empty or absent, `need` alone. */
  needs?: readonly string[];
  opening?: string;
  budget: string;
  timeframe: string;
  decision: string;
}

export interface FitResult {
  outcome: FitOutcome;
  reasons: FitReason[];
}

/** Every need in the answers, as given (old single answers included). */
export const needsOf = (a: Pick<FitAnswers, 'need' | 'needs'>): string[] => {
  const all = a.needs && a.needs.length ? [...a.needs] : a.need ? [a.need] : [];
  return [...new Set(all)];
};

export function scoreFit(a: FitAnswers): FitResult {
  const reasons: FitReason[] = [];
  const notOpen = a.businessType === 'not-started' && a.opening !== 'soon';
  if (notOpen) reasons.push('not-open');
  if (a.timeframe === 'later') reasons.push('later');
  // With several needs, the budget rules a lead out only when it can't start any of them: the cheapest published
  // starting price among what they chose. Quoted needs have no price, so they never trigger it.
  const prices = needsOf(a)
    .map(startingPrice)
    .filter((p): p is number => p !== null);
  const price = prices.length ? Math.min(...prices) : null;
  const ceiling = BUDGET_CEILING[a.budget] ?? Number.POSITIVE_INFINITY;
  if (price !== null && ceiling < price) reasons.push('budget');
  if (a.decision === 'other') reasons.push('decider');

  const outcome: FitOutcome = reasons.includes('not-open') || reasons.includes('later') ? 'not-yet' : reasons.includes('budget') ? 'smaller-start' : 'fit';
  return { outcome, reasons };
}

/** Where the visitor goes after sending. One place, so the browser and the no-JavaScript redirect agree. */
export function nextPath(result: FitResult): string {
  if (result.outcome === 'fit') return '/start/fit/';
  const why = result.outcome === 'smaller-start' ? 'budget' : result.reasons.includes('not-open') ? 'not-open' : 'later';
  return `/start/resources/?why=${why}`;
}

/** One line for the owner email and the follow-up sheet. */
export function fitSummary(result: FitResult): string {
  const head = { fit: 'Qualified: book a call', 'smaller-start': 'Budget below the starting price: sent to the smaller options', 'not-yet': 'Not yet: sent to free resources' }[result.outcome];
  const notes: Record<FitReason, string> = {
    'not-open': 'not open yet',
    later: 'more than 3 months away',
    budget: 'budget below the starting price',
    decider: 'someone else decides: invite them to the call',
  };
  return result.reasons.length ? `${head} (${result.reasons.map((r) => notes[r]).join('; ')})` : head;
}

/** What they chose and what it adds up to, for the next page, the receipt and the owner summary (src/lib/estimate.ts). */
export function needsSummary(a: Pick<FitAnswers, 'need' | 'needs'>): { names: string[]; estimate: string } {
  const ids = needsOf(a);
  const e = estimate(ids);
  const names = ids.map((id) => FIT_NEED_LABELS.find((o) => o.id === id)?.label ?? NEED_NAMES[toNeed(id) ?? 'not-sure']);
  return { names, estimate: e.summary };
}

/**
 * The needs as one line ("Websites That Book Appointments; Website Care. Estimate: …"), for the brief text, the owner
 * email and the receipt. Reads a list or a single value (forms and stored leads differ). Empty when none were chosen.
 */
export function needsLine(raw: { need?: unknown; needs?: unknown }): string {
  const read = (v: unknown): string[] => (Array.isArray(v) ? v.map(String) : typeof v === 'string' && v ? v.split(',').map((x) => x.trim()).filter(Boolean) : []);
  const needs = read(raw.needs);
  const { names, estimate: est } = needsSummary({ need: read(raw.need)[0] ?? '', needs: needs.length ? needs : read(raw.need) });
  return names.length ? `${names.join('; ')}. Estimate: ${est}` : '';
}
