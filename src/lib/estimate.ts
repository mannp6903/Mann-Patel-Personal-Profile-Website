/**
 * What a set of needs costs together ("Cut", 21 Dec 2026, docs/44-cut.md). One pure function, used by the price
 * calculator on /pricing/, the fit check at /start/ and its next pages, and the server's owner summary and receipt, so
 * every place that adds services up says the same thing.
 *
 * The rules, all from the published prices (src/data/packages.ts):
 * - A booking website includes the website: Website Design & Redesign + Websites That Book Appointments is the booking
 *   website's price, once (never both added up).
 * - A new or rebuilt website replaces a one-off Website Fix, so the fix drops out when either website is chosen.
 * - Website Care is monthly and is listed on its own line, never added to the one-time total.
 * - AEO, GEO & SEO and the AI Receptionist Pilot are quoted by scope. A quoted service is never "free" and never $0:
 *   when one is chosen, the one-time figure is qualified ("plus quoted work"), and when only quoted work is chosen
 *   there is no figure at all.
 * - "Help me decide" adds nothing: alone, it points to the free check.
 * - A price set back to null in packages.ts makes that service quoted here too.
 *
 * No tax is added: prices are in Canadian dollars, plus tax.
 */
import { packageById, type PackageId } from '../data/packages';

export const NEED_IDS = ['web-design', 'booking', 'search', 'profiles', 'ai-receptionist', 'fix', 'care', 'not-sure'] as const;
export type NeedId = (typeof NEED_IDS)[number];

/** The public names (src/data/offer.ts) and the extras the price list also sells. */
export const NEED_NAMES: Record<NeedId, string> = {
  'web-design': 'Website Design & Redesign',
  booking: 'Websites That Book Appointments',
  search: 'AEO, GEO & SEO',
  profiles: 'ChatGPT & Google Business Profiles',
  'ai-receptionist': 'AI Receptionist Pilot',
  fix: 'Website Fix',
  care: 'Website Care',
  'not-sure': 'Help me decide',
};

/** The package that prices each need; none = quoted by scope. */
const PRICED_BY: Partial<Record<NeedId, PackageId>> = {
  'web-design': 'website-launch',
  booking: 'website-enquiry',
  profiles: 'local-visibility',
  fix: 'website-fix',
  care: 'care',
};

/** Older answers (the fit check before "Cut", and links shared before it) read as the current needs. */
export const LEGACY_NEEDS: Record<string, NeedId> = {
  'new-website': 'web-design',
  'redo-website': 'web-design',
  google: 'profiles',
  'website-launch': 'web-design',
  'website-enquiry': 'booking',
  'local-visibility': 'profiles',
  'website-fix': 'fix',
};

export const toNeed = (id: string): NeedId | null =>
  (NEED_IDS as readonly string[]).includes(id) ? (id as NeedId) : (LEGACY_NEEDS[id] ?? null);

export type LineKind = 'once' | 'monthly' | 'quoted' | 'included' | 'none';
export interface EstimateLine {
  id: NeedId;
  name: string;
  kind: LineKind;
  /** "$1,950", "$450–$850", "$149 a month", "Quoted by scope", "Included", or "" for "Help me decide". */
  text: string;
  low?: number;
  high?: number;
  /** Why a line costs nothing extra ("Included in …"). */
  note?: string;
}
export interface Estimate {
  needs: NeedId[];
  lines: EstimateLine[];
  /** The one-time figure: a range when a fix is in it. Null when nothing chosen has a fixed price. */
  once: { low: number; high: number } | null;
  /** Website Care, per month, listed on its own. */
  monthly: number | null;
  /** Names of what is quoted by scope. */
  quoted: string[];
  /** One line for a page, an email or a receipt. Never "Free" and never "$0". */
  summary: string;
}

const cad = new Intl.NumberFormat('en-CA', { style: 'currency', currency: 'CAD', maximumFractionDigits: 0 });
const money = (low: number, high: number) => (high > low ? `${cad.format(low)}–${cad.format(high)}` : cad.format(low));
const list = (names: string[]) => (names.length < 2 ? names.join('') : `${names.slice(0, -1).join(', ')} and ${names[names.length - 1]}`);

export function estimate(input: readonly string[]): Estimate {
  // Known needs only, each once, in the price list's order.
  const chosen = new Set(input.map(toNeed).filter((n): n is NeedId => n !== null));
  const needs = NEED_IDS.filter((n) => chosen.has(n));
  const lines: EstimateLine[] = [];
  let low = 0;
  let high = 0;
  let priced = false;
  let monthly: number | null = null;
  const quoted: string[] = [];

  for (const id of needs) {
    const name = NEED_NAMES[id];
    if (id === 'not-sure') {
      lines.push({ id, name, kind: 'none', text: '' });
      continue;
    }
    if (id === 'web-design' && chosen.has('booking')) {
      lines.push({ id, name, kind: 'included', text: 'Included', note: `Included in ${NEED_NAMES.booking}` });
      continue;
    }
    if (id === 'fix' && (chosen.has('web-design') || chosen.has('booking'))) {
      lines.push({ id, name, kind: 'included', text: 'Not needed', note: 'A new or rebuilt website replaces a one-off fix' });
      continue;
    }
    const pkgId = PRICED_BY[id];
    const p = pkgId ? packageById(pkgId) : undefined;
    const amount = p?.price.amount ?? null;
    if (!p || amount === null) {
      quoted.push(name);
      lines.push({ id, name, kind: 'quoted', text: id === 'ai-receptionist' ? 'Pilot, quoted by scope' : 'Quoted by scope' });
      continue;
    }
    if (p.price.unit === 'month') {
      monthly = (monthly ?? 0) + amount;
      lines.push({ id, name, kind: 'monthly', text: `${cad.format(amount)} a month`, low: amount });
      continue;
    }
    const max = p.price.max ?? amount;
    low += amount;
    high += max;
    priced = true;
    lines.push({ id, name, kind: 'once', text: money(amount, max), low: amount, high: max });
  }

  const once = priced ? { low, high } : null;
  const parts: string[] = [];
  if (once) parts.push(`${money(once.low, once.high)} once`);
  if (quoted.length) parts.push(once ? `plus ${list(quoted)}, quoted by scope` : `${list(quoted)}: quoted by scope`);
  if (monthly !== null) parts.push(once || quoted.length ? `and ${cad.format(monthly)} a month for Website Care` : `${cad.format(monthly)} a month for Website Care`);
  let summary = parts.join(', ');
  if (!summary) summary = needs.length ? 'Not sure yet: start with the free website check' : 'Nothing chosen yet';
  summary = summary.charAt(0).toUpperCase() + summary.slice(1);
  return { needs, lines, once, monthly, quoted, summary };
}
