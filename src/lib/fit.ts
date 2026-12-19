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

export const FIT_NEED_OPTIONS = [
  { id: 'new-website', label: 'A new website' },
  { id: 'redo-website', label: 'Fix or redo my website' },
  { id: 'google', label: 'Show up on Google and Maps' },
  { id: 'booking', label: 'Online booking and follow-up' },
  { id: 'not-sure', label: 'Not sure yet' },
] as const;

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
export const FIT_NEED_IDS: readonly string[] = FIT_NEED_OPTIONS.map((o) => o.id);
export const FIT_OPENING_IDS: readonly string[] = FIT_OPENING_OPTIONS.map((o) => o.id);
export const FIT_DECISION_IDS: readonly string[] = FIT_DECISION_OPTIONS.map((o) => o.id);

/**
 * The smallest package that starts each need. Online booking starts with the Website package (booking is added to a
 * site), so a booking budget is measured against it, not against Website + Booking.
 */
const STARTS_WITH: Record<string, PackageId> = {
  'new-website': 'website-launch',
  'redo-website': 'website-fix',
  google: 'local-visibility',
  booking: 'website-launch',
  'not-sure': 'website-fix',
};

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
  need: string;
  opening?: string;
  budget: string;
  timeframe: string;
  decision: string;
}

export interface FitResult {
  outcome: FitOutcome;
  reasons: FitReason[];
}

export function scoreFit(a: FitAnswers): FitResult {
  const reasons: FitReason[] = [];
  const notOpen = a.businessType === 'not-started' && a.opening !== 'soon';
  if (notOpen) reasons.push('not-open');
  if (a.timeframe === 'later') reasons.push('later');
  const price = startingPrice(a.need);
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
