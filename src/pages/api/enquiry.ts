import type { APIRoute } from 'astro';
import {
  SITE_MODE,
  ENQUIRY_DELIVERY,
  ENQUIRY_TO_EMAIL,
  ENQUIRY_FROM_EMAIL,
  ENQUIRY_ACKNOWLEDGE,
  RESEND_API_KEY,
  ENQUIRY_WEBHOOK_URL,
  ENQUIRY_WEBHOOK_SECRET,
  FORM_TOKEN_SECRET,
  TURNSTILE_SECRET_KEY,
} from 'astro:env/server';
import { handleEnquiry, type HandlerConfig, type HandlerResponse } from '../../lib/enquiry/handler';
import { RateLimiter, Dedupe } from '../../lib/enquiry/limits';
import { deliveryReady } from '../../lib/enquiry/delivery';
import { buildMime, addressOf } from '../../lib/enquiry/mime';
import { issueToken } from '../../lib/enquiry/spam';
import { isCrossOriginPost, readBodyCapped } from '../../lib/enquiry/request-guard';

export const prerender = false;

const MAX_BODY_BYTES = 64 * 1024;
const production = SITE_MODE === 'production';
// The form's time-check token is signed with FORM_TOKEN_SECRET when set, otherwise with a
// random secret generated at build time (stable for one deploy, never stored in the repo).
const tokenSecret = (): string => FORM_TOKEN_SECRET || __FORM_BUILD_SECRET__;

// Per-instance memory (see limits.ts for the limitation).
const limiter = new RateLimiter();
const dedupe = new Dedupe<HandlerResponse>();

// ── Cloudflare Email (ENQUIRY_DELIVERY=cloudflare) ──
// Uses the Worker's send_email binding (wrangler.jsonc). Loaded only on Cloudflare.
interface SendEmailBinding {
  send(message: unknown): Promise<void>;
}
async function emailBinding(): Promise<SendEmailBinding | undefined> {
  if (ENQUIRY_DELIVERY !== 'cloudflare') return undefined;
  try {
    const mod = 'cloudflare:workers';
    const { env } = (await import(/* @vite-ignore */ mod)) as { env?: Record<string, unknown> };
    const binding = env?.ENQUIRY_EMAIL as SendEmailBinding | undefined;
    return binding && typeof binding.send === 'function' ? binding : undefined;
  } catch {
    return undefined;
  }
}
async function sendViaCloudflare(
  binding: SendEmailBinding,
  m: { to: string; subject: string; text: string; html?: string; replyTo?: string; messageId: string },
) {
  const mod = 'cloudflare:email';
  const { EmailMessage } = (await import(/* @vite-ignore */ mod)) as {
    EmailMessage: new (from: string, to: string, raw: string) => unknown;
  };
  const from = ENQUIRY_FROM_EMAIL ?? '';
  const raw = buildMime({ from, to: m.to, replyTo: m.replyTo, subject: m.subject, text: m.text, html: m.html, messageId: m.messageId });
  await binding.send(new EmailMessage(addressOf(from), addressOf(m.to), raw));
}

// ── Shared rate limit (security audit, 6 Dec 2026) ──
// Cloudflare's rate-limit binding (`ratelimits` in wrangler.jsonc) counts across every Worker instance in a Cloudflare
// location; the in-memory limiter counts within one instance only. Absent locally and in tests, where the in-memory
// limiter is the only one. If the binding errors, the enquiry is allowed: losing a real lead is worse than one more
// spam message, and the other checks still apply.
interface RateLimitBinding {
  limit(options: { key: string }): Promise<{ success: boolean }>;
}
let edgeLimitLoaded: Promise<((key: string) => Promise<boolean>) | undefined> | undefined;
function edgeLimit() {
  edgeLimitLoaded ??= (async () => {
    try {
      const mod = 'cloudflare:workers';
      const { env } = (await import(/* @vite-ignore */ mod)) as { env?: Record<string, unknown> };
      const binding = env?.ENQUIRY_RATE_LIMITER as RateLimitBinding | undefined;
      if (!binding || typeof binding.limit !== 'function') return undefined;
      return async (key: string) => {
        try {
          return (await binding.limit({ key: `enquiry:${key}` })).success;
        } catch {
          return true;
        }
      };
    } catch {
      return undefined;
    }
  })();
  return edgeLimitLoaded;
}

function config(binding?: SendEmailBinding): HandlerConfig {
  return {
    mode: ENQUIRY_DELIVERY ?? (production ? 'none' : 'file'),
    production,
    toEmail: ENQUIRY_TO_EMAIL,
    fromEmail: ENQUIRY_FROM_EMAIL,
    acknowledge: ENQUIRY_ACKNOWLEDGE ?? false,
    resendKey: RESEND_API_KEY,
    webhookUrl: ENQUIRY_WEBHOOK_URL,
    webhookSecret: ENQUIRY_WEBHOOK_SECRET,
    dataDir: '.data',
    tokenSecret: tokenSecret(),
    cloudflareEmail: Boolean(binding),
    turnstileSecret: TURNSTILE_SECRET_KEY,
  };
}

// Responses from this endpoint load nothing and are never framed (OWASP REST Security Cheat Sheet). The static pages
// get their own policy from _headers (src/lib/security-headers.ts).
const API_CSP = "default-src 'none'; frame-ancestors 'none'";
// The no-JavaScript error page: its one inline <style>, nothing else.
const ERROR_PAGE_CSP = "default-src 'none'; style-src 'unsafe-inline'; base-uri 'none'; form-action 'self'; frame-ancestors 'none'";

const json = (status: number, body: unknown, extra: Record<string, string> = {}) =>
  new Response(JSON.stringify(body), {
    status,
    headers: {
      'Content-Type': 'application/json; charset=utf-8',
      'Cache-Control': 'no-store',
      'Content-Security-Policy': API_CSP,
      ...extra,
    },
  });

function clientIp(request: Request, clientAddress: () => string): string {
  try {
    return clientAddress();
  } catch {
    return (
      request.headers.get('cf-connecting-ip') ||
      request.headers.get('x-forwarded-for')?.split(',')[0]?.trim() ||
      'unknown'
    );
  }
}

const log = (event: string, meta: Record<string, unknown>) => console.info(JSON.stringify({ event, ...meta }));

/** Form status + time-check token. Called when a visitor first interacts with the form. */
export const GET: APIRoute = async () => {
  const ready = deliveryReady(config(await emailBinding()));
  const secret = tokenSecret();
  const token = secret ? await issueToken(secret, Date.now()) : null;
  // `reason` is a fixed code only; it never names settings or secrets.
  return json(200, { connected: ready.ready, token, reason: ready.ready ? 'ready' : 'not_configured' });
};

export const POST: APIRoute = async (context) => {
  const { request } = context;
  if (isCrossOriginPost(request.method, request.headers, request.url)) {
    log('enquiry_rejected', { reason: 'cross_origin' });
    return json(403, { ok: false, code: 'bad_request', message: 'Please send your message from the form on this website.' });
  }
  const type = request.headers.get('content-type') ?? '';
  const wantsHtml = !type.includes('application/json');
  const tooLarge = () => json(413, { ok: false, code: 'bad_request', message: 'Your message is too large.' });
  const length = Number(request.headers.get('content-length') ?? 0);
  if (length > MAX_BODY_BYTES) return tooLarge();

  let body: Record<string, unknown>;
  try {
    const isJson = type.includes('application/json');
    const isForm = type.includes('application/x-www-form-urlencoded') || type.includes('multipart/form-data');
    if (!isJson && !isForm) return json(415, { ok: false, code: 'bad_request', message: 'Unsupported content type.' });
    // The limit applies to the bytes read, not just to Content-Length, which a chunked upload leaves out.
    const bytes = await readBodyCapped(request, MAX_BODY_BYTES);
    if (!bytes) return tooLarge();
    if (isJson) {
      body = JSON.parse(new TextDecoder().decode(bytes)) as Record<string, unknown>;
      if (!body || typeof body !== 'object' || Array.isArray(body)) throw new Error('not an object');
    } else {
      const form = await new Response(bytes, { headers: { 'Content-Type': type } }).formData();
      body = {};
      for (const [k, v] of form.entries()) {
        if (typeof v !== 'string') continue;
        // Lists: the brief's services, and the fit check's needs (more than one since "Cut", 21 Dec 2026).
        if (k === 'services' || k === 'need') body[k] = [...((body[k] as string[]) ?? []), v];
        else body[k] = v;
      }
    }
  } catch {
    return json(400, { ok: false, code: 'bad_request', message: 'The form data could not be read. Please try again.' });
  }

  const binding = await emailBinding();
  const result = await handleEnquiry(body, { ip: clientIp(request, () => context.clientAddress) }, config(binding), {
    sendEmail: binding ? (m) => sendViaCloudflare(binding, m) : undefined,
    edgeLimit: await edgeLimit(),
    fetch: globalThis.fetch.bind(globalThis),
    now: Date.now,
    limiter,
    dedupe,
    log,
    randomId: () => {
      const d = new Date();
      const ymd = `${d.getUTCFullYear()}${String(d.getUTCMonth() + 1).padStart(2, '0')}${String(d.getUTCDate()).padStart(2, '0')}`;
      return `enq_${ymd}_${crypto.randomUUID().slice(0, 8)}`;
    },
    // Local testing only (ENQUIRY_DELIVERY=file); loaded on demand because Workers have no disk.
    appendFile: async (path, data) => {
      const { appendFile, mkdir } = await import('node:fs/promises');
      const { dirname } = await import('node:path');
      await mkdir(dirname(path), { recursive: true });
      await appendFile(path, data, 'utf8');
    },
  });

  const retry: Record<string, string> = !result.body.ok && result.body.retryAfter ? { 'Retry-After': String(result.body.retryAfter) } : {};

  // No-JavaScript form posts get a page, not JSON.
  if (wantsHtml) {
    // The fit check goes on to its next step (src/lib/fit.ts → nextPath); the other forms to the confirmation page.
    if (result.body.ok)
      return new Response(null, { status: 303, headers: { Location: result.body.next ?? '/contact/received/', 'Cache-Control': 'no-store' } });
    const errs = result.body.errors ? Object.values(result.body.errors) : [];
    const html = `<!doctype html><html lang="en-CA"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="robots" content="noindex"><title>Message not sent · Mann Patel</title><style>body{font:18px/1.6 system-ui,sans-serif;max-width:40rem;margin:4rem auto;padding:0 1rem;color:#15171a;background:#f4f1ea}a{color:#b03a12;font-weight:700}</style></head><body><h1>Your message wasn’t sent</h1><p>${escapeHtml(result.body.message)}</p>${errs.length ? `<ul>${errs.map((e) => `<li>${escapeHtml(String(e))}</li>`).join('')}</ul>` : ''}<p>Use your browser’s Back button to return to your message (your answers should still be there), or <a href="/contact/">open the form again</a>.</p></body></html>`;
    return new Response(html, {
      status: result.status,
      headers: { 'Content-Type': 'text/html; charset=utf-8', 'Cache-Control': 'no-store', 'Content-Security-Policy': ERROR_PAGE_CSP, ...retry },
    });
  }
  return json(result.status, result.body, retry);
};

function escapeHtml(s: string) {
  return s.replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]!);
}
