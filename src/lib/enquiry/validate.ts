/**
 * Enquiry validation — the same rules run in the browser and on the server.
 * Keep messages plain and specific; they are shown next to the field.
 */
import { SERVICE_IDS, PACKAGE_IDS, BUDGET_IDS, TIMEFRAME_IDS } from './options';
import { normalizePackageId } from '../../data/packages';
import { FIT_FORM, FIT_TYPE_IDS, FIT_NEED_IDS, FIT_OPENING_IDS, FIT_DECISION_IDS } from '../fit';

export const LIMITS = {
  name: 100,
  email: 254,
  business: 120,
  website: 200,
  phone: 30,
  messageMin: 20,
  message: 3000,
  services: 20,
} as const;

export interface Enquiry {
  name: string;
  email: string;
  business: string;
  website: string;
  phone: string;
  services: string[];
  packageId: string;
  budget: string;
  timeframe: string;
  message: string;
  /** Which form sent it: '' for the project brief and the free check, 'fit' for the fit check at /start/ (src/lib/fit.ts). */
  form: string;
  /** Fit check answers ('' on the other forms). */
  businessType: string;
  /** The first need chosen (answers sent before "Cut" had one). */
  need: string;
  /**
   * Every need chosen at /start/ ("Cut", 21 Dec 2026: more than one may be picked). Optional so a lead made before
   * "Cut" still reads: every reader goes through needsOf() (src/lib/fit.ts), which falls back to `need`.
   */
  needs?: string[];
  opening: string;
  decision: string;
}

export type FieldErrors = Partial<Record<keyof Enquiry, string>>;
export type ValidationResult = { ok: true; value: Enquiry } | { ok: false; errors: FieldErrors };

// One @, a dot in the domain, and none of the characters that only appear in quoted or display-name forms
// (< > ( ) [ ] \ , ; : "). The address is used as the Reply-To of the owner's email, so "Name <other@address>" tricks
// are refused rather than reinterpreted (security audit, 6 Dec 2026). Letters outside ASCII are still allowed.
const EMAIL = /^[^\s@<>()[\]\\,;:"]+@[^\s@<>()[\]\\,;:"]+\.[^\s@<>()[\]\\,;:"]{2,}$/;
const PHONE = /^[+()\-.\s\d]{7,30}$/;

const str = (v: unknown) => (typeof v === 'string' ? v : Array.isArray(v) ? String(v[0] ?? '') : v == null ? '' : String(v));
const clean = (v: unknown) => str(v).replace(/\s+/g, ' ').trim();
const cleanMultiline = (v: unknown) =>
  str(v)
    .replace(/\r\n?/g, '\n')
    .replace(/[^\S\n]+/g, ' ')
    .replace(/\n{3,}/g, '\n\n')
    .trim();

export function normaliseWebsite(raw: string): string {
  const v = raw.trim();
  if (!v) return '';
  const withProtocol = /^https?:\/\//i.test(v) ? v : `https://${v}`;
  try {
    const u = new URL(withProtocol);
    if (!u.hostname.includes('.')) return '';
    return u.toString();
  } catch {
    return '';
  }
}

export function toList(v: unknown): string[] {
  if (Array.isArray(v)) return v.map(String);
  if (typeof v === 'string' && v) return v.split(',').map((s) => s.trim()).filter(Boolean);
  return [];
}

/** The free check only needs something to check (a website, or a business name) and a way to reply. */
export const CHECK_PACKAGE = 'check-up';

export function validateEnquiry(raw: Record<string, unknown>): ValidationResult {
  const errors: FieldErrors = {};
  const isCheck = clean(raw.packageId) === CHECK_PACKAGE;

  const name = clean(raw.name);
  if (!name) errors.name = 'Please tell me your name.';
  else if (name.length > LIMITS.name) errors.name = `Please keep your name under ${LIMITS.name} characters.`;

  const email = clean(raw.email).toLowerCase();
  if (!email) errors.email = 'Please add an email address so I can reply.';
  else if (email.length > LIMITS.email || !EMAIL.test(email)) errors.email = 'That email address doesn’t look complete. Please check it.';

  const business = clean(raw.business);
  if (business.length > LIMITS.business) errors.business = `Please keep this under ${LIMITS.business} characters.`;

  const websiteRaw = clean(raw.website);
  let website = '';
  if (websiteRaw) {
    website = normaliseWebsite(websiteRaw);
    if (!website || websiteRaw.length > LIMITS.website) errors.website = 'That website address doesn’t look right. Try something like yourbusiness.ca.';
  }

  const phone = clean(raw.phone);
  if (phone && !PHONE.test(phone)) errors.phone = 'Please use digits, spaces, brackets, + or - only.';

  const services = [...new Set(toList(raw.services))];
  if (services.length > LIMITS.services || services.some((s) => !SERVICE_IDS.includes(s))) {
    errors.services = 'Please choose from the listed options.';
  }

  // Old package ids (from pages or links before round 10) map to the current offer.
  const packageId = normalizePackageId(clean(raw.packageId)) || clean(raw.packageId);
  if (packageId && !PACKAGE_IDS.includes(packageId)) errors.packageId = 'Unknown starting point.';

  const budget = clean(raw.budget);
  if (budget && !BUDGET_IDS.includes(budget)) errors.budget = 'Please choose from the list.';

  const timeframe = clean(raw.timeframe);
  if (timeframe && !TIMEFRAME_IDS.includes(timeframe)) errors.timeframe = 'Please choose from the list.';

  // The fit check (src/lib/fit.ts): every question has a fixed set of answers, and the budget and timeframe come from
  // the same lists as the brief. Its note is optional, like the free check's.
  const form = clean(raw.form);
  const isFit = form === FIT_FORM;
  if (form && !isFit) errors.form = 'Unknown form.';
  const pick = (key: 'businessType' | 'need' | 'opening' | 'decision', ids: readonly string[], ask: string): string => {
    const v = clean(raw[key]);
    if (v && !ids.includes(v)) errors[key] = 'Please choose from the list.';
    else if (isFit && !v) errors[key] = ask;
    return v;
  };
  const businessType = pick('businessType', FIT_TYPE_IDS, 'Please choose the kind of business.');
  // Several needs may be chosen (a list, or one value from an older page).
  const needs = [...new Set(toList(raw.needs ?? raw.need))];
  if (needs.length > FIT_NEED_IDS.length || needs.some((n) => !FIT_NEED_IDS.includes(n))) errors.need = 'Please choose from the list.';
  else if (isFit && !needs.length) errors.need = 'Please choose what you need, or “Help me decide”.';
  const need = needs[0] ?? '';
  const decision = pick('decision', FIT_DECISION_IDS, 'Please choose who makes the final call.');
  let opening = clean(raw.opening);
  if (businessType === 'not-started') opening = pick('opening', FIT_OPENING_IDS, 'Please choose when you plan to open.');
  else opening = '';
  if (isFit) {
    if (!budget && !errors.budget) errors.budget = 'Please choose a budget (“Not sure yet” is fine).';
    if (!timeframe && !errors.timeframe) errors.timeframe = 'Please choose when you’d like to start.';
  }

  const message = cleanMultiline(raw.message);
  if (isCheck || isFit) {
    // A short note is welcome but optional for the free check and the fit check.
    if (message.length > LIMITS.message) errors.message = `Please keep this under ${LIMITS.message} characters.`;
    if (isCheck && !website && !business && !errors.website && !errors.business)
      errors.website = 'Add your website, or your business name if you don’t have a site yet.';
  } else if (!message) errors.message = 'Please tell me a little about your business and what you need.';
  else if (message.length < LIMITS.messageMin) errors.message = `A little more detail helps. At least ${LIMITS.messageMin} characters, please.`;
  else if (message.length > LIMITS.message) errors.message = `Please keep this under ${LIMITS.message} characters.`;

  if (Object.keys(errors).length) return { ok: false, errors };
  return {
    ok: true,
    value: { name, email, business, website, phone, services, packageId, budget, timeframe, message, form: isFit ? FIT_FORM : '', businessType, need, needs: errors.need ? [] : needs, opening, decision },
  };
}
