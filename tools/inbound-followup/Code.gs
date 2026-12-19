/**
 * Inbound follow-up for mannpatel.me (the inbound system, 19 Dec 2026; docs/42-inbound-system.md).
 *
 * A Google Apps Script bound to a Google Sheet. It is the "Booked? Not yet → follow-up" loop of the inbound system:
 *
 *   1. The website posts every enquiry here (ENQUIRY_WEBHOOK_URL on Cloudflare = this web app's URL + ?key=SECRET).
 *      Each one becomes a row in the "Leads" tab, so the sheet is also a simple pipeline.
 *   2. Leads the fit check marked "fit" get short follow-up emails from your Gmail, each with your booking link, on the
 *      days in STEPS below, until they book, reply, or click "stop". Everyone else is logged with no emails.
 *   3. Cal.com tells this script when someone books, reschedules or cancels (a webhook to the same URL +
 *      &source=cal). Booking stops the emails; a cancellation sends one "pick a new time" email.
 *
 * Every email names you, gives your mailing address and has a one-click stop link (Canada's anti-spam law, CASL).
 * The fit check is an enquiry, which gives implied consent for six months; these emails stop after ten days.
 *
 * Settings live in Project Settings → Script Properties (never in this file):
 *   SECRET          a long random string, also put in both webhook URLs (required)
 *   BOOKING_URL     your Cal.com event link, e.g. https://cal.com/yourname/15min (required)
 *   MAILING_ADDRESS the mailing address shown in every email, e.g. a PO box (required by CASL)
 *   REPLY_TO        where replies go (optional; default info@mannpatel.me)
 *   ANTHROPIC_API_KEY optional: Claude writes the first email's middle paragraph from the answers; without it, the
 *                   template below is used. Nothing else is sent to Claude.
 *
 * Setup, step by step: tools/inbound-followup/README.md.
 */

// ── The sequence ──────────────────────────────────────────────────────────────────────────────────────────────────
// Day 0 waits an hour, so people who book straight away never get it. Later steps go out mid-morning, Toronto time.
const STEPS = [
  { day: 0, key: 'd0' },
  { day: 1, key: 'd1' },
  { day: 3, key: 'd3' },
  { day: 5, key: 'd5' },
  { day: 7, key: 'd7' },
  { day: 10, key: 'd10' },
];
const TZ = 'America/Toronto';
const SEND_HOUR = 10; // later steps go out at about 10:00
const QUIET = { from: 21, to: 8 }; // never send between 9 p.m. and 8 a.m.
const SITE = 'https://mannpatel.me';
const SENDER_NAME = 'Mann Patel';

const SHEET = 'Leads';
const COLUMNS = [
  'id', 'received', 'name', 'email', 'phone', 'business', 'website', 'businessType', 'need', 'budget', 'timeframe',
  'decision', 'fit', 'reasons', 'status', 'step', 'nextSendAt', 'lastSentAt', 'bookedAt', 'bookingStart', 'stopReason',
  'callOutcome', 'notes',
];
// Status values: following-up · booked · replied · stopped · done · cancelled · no-sequence. Edit `status` to "stopped"
// by hand to stop anyone; fill in `callOutcome` (won / lost / later) after the call for your own numbers.

const LABELS = {
  businessType: {
    beauty: 'salon, spa or beauty', 'home-services': 'cleaning or home services', trades: 'trades', health: 'clinic or wellness',
    food: 'restaurant or food', professional: 'professional services', other: '', 'not-started': 'new',
  },
  need: {
    'new-website': 'a new website', 'redo-website': 'fixing or redoing your website', google: 'showing up on Google and Maps',
    booking: 'online booking and follow-up', 'not-sure': 'working out what to do first',
  },
};

// ── Web app endpoints ─────────────────────────────────────────────────────────────────────────────────────────────

function doPost(e) {
  if (!authorised_(e)) return text_('forbidden');
  let body;
  try {
    body = JSON.parse(e.postData.contents);
  } catch (err) {
    return text_('bad json');
  }
  const lock = LockService.getScriptLock();
  lock.waitLock(20000);
  try {
    if (body && body.type === 'enquiry' && body.lead) return text_(addLead_(body.lead));
    if (body && body.triggerEvent) return text_(calEvent_(body));
    return text_('ignored');
  } finally {
    lock.releaseLock();
  }
}

/** The stop link in every email: ?action=stop&id=…&sig=… */
function doGet(e) {
  const p = (e && e.parameter) || {};
  if (p.action === 'stop' && p.id && p.sig === sign_(p.id)) {
    const row = findRow_('id', p.id);
    if (row) update_(row.index, { status: 'stopped', stopReason: 'stop link', nextSendAt: '' });
    return HtmlService.createHtmlOutput(
      '<meta name="viewport" content="width=device-width,initial-scale=1"><div style="font:18px/1.6 system-ui;max-width:32rem;margin:4rem auto;padding:0 1rem">' +
        '<h1 style="font-size:1.6rem">Done. No more emails.</h1><p>You won’t hear from me again about this. If you ever want to talk, ' +
        '<a href="' + SITE + '">mannpatel.me</a> has every way to reach me.</p><p>Mann</p></div>',
    ).setTitle('Unsubscribed');
  }
  return text_('ok');
}

// ── Leads ─────────────────────────────────────────────────────────────────────────────────────────────────────────

function addLead_(lead) {
  if (!lead.id || !lead.email) return 'missing fields';
  if (findRow_('id', lead.id)) return 'duplicate';
  const fit = lead.fit || null;
  const following = Boolean(fit && fit.outcome === 'fit');
  const received = new Date(lead.receivedAt || Date.now());
  const row = {
    id: lead.id, received: received, name: lead.name, email: String(lead.email).toLowerCase(), phone: lead.phone || '',
    business: lead.business || '', website: lead.website || '', businessType: lead.businessType || '', need: lead.need || '',
    budget: lead.budget || '', timeframe: lead.timeframe || '', decision: lead.decision || '',
    fit: fit ? fit.outcome : lead.form === 'fit' ? '' : 'other form', reasons: fit ? (fit.reasons || []).join(', ') : '',
    status: following ? 'following-up' : 'no-sequence', step: 0,
    nextSendAt: following ? new Date(received.getTime() + 60 * 60 * 1000) : '',
    lastSentAt: '', bookedAt: '', bookingStart: '', stopReason: '', callOutcome: '', notes: lead.message || '',
  };
  // Someone who booked before the website's post arrived (it happens) is already marked by Cal.com's webhook.
  const earlier = findRow_('email', row.email);
  if (following && earlier && earlier.values.status === 'booked') {
    row.status = 'booked';
    row.bookedAt = earlier.values.bookedAt;
    row.bookingStart = earlier.values.bookingStart;
    row.nextSendAt = '';
  }
  sheet_().appendRow(COLUMNS.map((c) => (row[c] === undefined ? '' : row[c])));
  return following ? 'following up' : 'logged';
}

/** Cal.com webhook: BOOKING_CREATED, BOOKING_RESCHEDULED, BOOKING_CANCELLED. */
function calEvent_(body) {
  const p = body.payload || {};
  const attendee = (p.attendees && p.attendees[0]) || {};
  const email = String(attendee.email || p.email || '').toLowerCase();
  if (!email) return 'no attendee';
  const rows = findRows_('email', email);
  if (body.triggerEvent === 'BOOKING_CREATED' || body.triggerEvent === 'BOOKING_RESCHEDULED') {
    const start = p.startTime ? new Date(p.startTime) : '';
    if (!rows.length) {
      // Booked without the fit check (a direct link): log it so the sheet still shows every call.
      sheet_().appendRow(COLUMNS.map((c) => ({ id: 'cal_' + (p.uid || Date.now()), received: new Date(), name: attendee.name || '', email: email,
        fit: 'direct booking', status: 'booked', bookedAt: new Date(), bookingStart: start })[c] || ''));
      return 'logged booking';
    }
    rows.forEach((r) => update_(r.index, { status: 'booked', bookedAt: new Date(), bookingStart: start, nextSendAt: '' }));
    return 'booked';
  }
  if (body.triggerEvent === 'BOOKING_CANCELLED') {
    rows.forEach((r) => {
      if (r.values.status === 'stopped') return;
      update_(r.index, { status: 'cancelled', nextSendAt: '' });
      sendTemplate_(r.values, 'rebook');
      update_(r.index, { lastSentAt: new Date() });
    });
    return 'cancelled';
  }
  return 'ignored';
}

// ── The hourly run ────────────────────────────────────────────────────────────────────────────────────────────────

/** Runs every hour (setup() installs the trigger): sends whatever is due. */
function processDue() {
  const props = settings_();
  if (!props.ok) {
    console.warn('Not sending: ' + props.problem);
    return;
  }
  const lock = LockService.getScriptLock();
  if (!lock.tryLock(30000)) return;
  try {
    const now = new Date();
    if (quietHours_(now)) return;
    const data = sheet_().getDataRange().getValues();
    for (let i = 1; i < data.length; i++) {
      const lead = toObject_(data[i]);
      if (lead.status !== 'following-up' || !lead.nextSendAt || new Date(lead.nextSendAt) > now) continue;
      const index = i + 1;
      // Any reply from them stops the sequence: you answer that one yourself.
      if (!String(lead.id).startsWith('test_') && repliedSince_(lead.email, new Date(lead.received))) {
        update_(index, { status: 'replied', stopReason: 'they replied', nextSendAt: '' });
        continue;
      }
      const step = Number(lead.step) || 0;
      if (step >= STEPS.length) {
        update_(index, { status: 'done', nextSendAt: '' });
        continue;
      }
      try {
        sendTemplate_(lead, STEPS[step].key);
      } catch (err) {
        console.error('Send failed for ' + lead.id + ': ' + err);
        continue; // try again next hour
      }
      const next = step + 1;
      update_(index, {
        step: next,
        lastSentAt: now,
        nextSendAt: next < STEPS.length ? dayAt_(new Date(lead.received), STEPS[next].day) : '',
        status: next < STEPS.length ? 'following-up' : 'done',
      });
    }
  } finally {
    lock.releaseLock();
  }
}

// ── Emails ────────────────────────────────────────────────────────────────────────────────────────────────────────

function sendTemplate_(lead, key) {
  const props = settings_();
  if (!props.ok) throw new Error(props.problem);
  const t = template_(key, lead, props);
  const stop = ScriptApp.getService().getUrl() + '?action=stop&id=' + encodeURIComponent(lead.id) + '&sig=' + sign_(lead.id);
  const footer = [
    '',
    '--',
    'Mann Patel · Web design, local SEO and booking for Toronto small businesses',
    props.address + ' · ' + SITE,
    'You’re getting this because you filled in the fit check on mannpatel.me. Don’t want these? ' + stop,
  ].join('\n');
  GmailApp.sendEmail(lead.email, t.subject, t.body + '\n' + footer, { name: SENDER_NAME, replyTo: props.replyTo });
}

function template_(key, lead, props) {
  const first = String(lead.name || '').trim().split(/\s+/)[0] || 'there';
  const biz = lead.business ? String(lead.business) : '';
  const need = LABELS.need[lead.need] || 'your project';
  const link = bookingLink_(props.bookingUrl, lead);
  const sign = '\n\nMann';
  switch (key) {
    case 'd0': {
      const middle = aiParagraph_(lead, props) ||
        'From what you told me, ' + need + (biz ? ' for ' + biz : '') + ' is something I do every week, so it sounds like a good fit.';
      return {
        subject: 'Your next step, ' + first,
        body: 'Hi ' + first + ',\n\nThanks for answering the questions on my website. ' + middle +
          '\n\nThe next step is a free 15-minute call. I’ll come with a plan for ' + (biz || 'your business') +
          ' and what it costs, and you decide after. Pick any time that suits you:\n\n' + link +
          '\n\nIf none of the times work, reply with two that do and I’ll make it happen.' + sign,
      };
    }
    case 'd1':
      return {
        subject: 'Quick one about ' + (biz || 'your project'),
        body: 'Hi ' + first + ',\n\nMost owners ask me one thing first: what will it cost? My prices are published, so there are no surprises: ' +
          SITE + '/pricing/\n\nOn the call we work out which one fits ' + (biz || 'you') + ', and what to do first.\n\n' + link + sign,
      };
    case 'd3':
      return {
        subject: 'What a booking-first website looks like',
        body: 'Hi ' + first + ',\n\nHere’s one I built for a salon in Scarborough: the booking button is the first thing you see on a phone, ' +
          'and every page ends with it.\n\n' + SITE + '/work/samp-hair-spa/\n\nHappy to walk you through what I’d do for you. 15 minutes:\n\n' + link + sign,
      };
    case 'd5':
      return {
        subject: 'No pressure, just the facts',
        body: 'Hi ' + first + ',\n\nIn case it helps you decide: the call is free, you get a written quote before any work starts, ' +
          'and every login (domain, website, Google) stays in your name.\n\nIf now’s a good time:\n\n' + link + sign,
      };
    case 'd7':
      return {
        subject: 'Something you can do today, free',
        body: 'Hi ' + first + ',\n\nWhatever you decide, this checklist is worth ten minutes: it’s how customers nearby find you on Google.\n\n' +
          SITE + '/guides/how-to-optimize-google-business-profile/\n\nAnd if you’d rather I just look at it with you:\n\n' + link + sign,
      };
    case 'd10':
      return {
        subject: 'Should I close your file?',
        body: 'Hi ' + first + ',\n\nI haven’t heard back, so this is my last email about it. No hard feelings: timing is everything.\n\n' +
          'If it changes, the link still works:\n\n' + link + '\n\nOr reply “later” and I’ll leave it with you.' + sign,
      };
    case 'rebook':
      return {
        subject: 'Want to pick a new time?',
        body: 'Hi ' + first + ',\n\nI saw our call was cancelled. No problem at all. If you’d still like to talk, pick whatever time suits you now:\n\n' +
          link + sign,
      };
  }
  throw new Error('Unknown template ' + key);
}

/** The booking link with their name and email filled in (Cal.com reads ?name= and ?email=). */
function bookingLink_(url, lead) {
  if (!/cal\.com/.test(url)) return url;
  const sep = url.indexOf('?') === -1 ? '?' : '&';
  return url + sep + 'name=' + encodeURIComponent(lead.name || '') + '&email=' + encodeURIComponent(lead.email || '');
}

/** Optional: two plain sentences from Claude, from the answers only. Falls back to the template on any problem. */
function aiParagraph_(lead, props) {
  if (!props.anthropicKey) return '';
  try {
    const answers = {
      businessType: LABELS.businessType[lead.businessType] || lead.businessType,
      business: lead.business, needsMost: LABELS.need[lead.need] || lead.need, timeframe: lead.timeframe, note: String(lead.notes || '').slice(0, 600),
    };
    const res = UrlFetchApp.fetch('https://api.anthropic.com/v1/messages', {
      method: 'post',
      contentType: 'application/json',
      muteHttpExceptions: true,
      headers: { 'x-api-key': props.anthropicKey, 'anthropic-version': '2023-06-01' },
      payload: JSON.stringify({
        model: 'claude-haiku-5-5',
        max_tokens: 160,
        system:
          'You write one short paragraph (two sentences, under 45 words) for Mann Patel, a Toronto web designer, to a small-business owner who just ' +
          'answered his fit-check form. Plain, warm, specific to their answers, no hype, no exclamation marks, no promises of results, no prices, ' +
          'no greeting and no sign-off. Second person. Canadian spelling.',
        messages: [{ role: 'user', content: 'Their answers: ' + JSON.stringify(answers) }],
      }),
    });
    if (res.getResponseCode() !== 200) return '';
    const out = JSON.parse(res.getContentText());
    const text = out && out.content && out.content[0] && out.content[0].text ? String(out.content[0].text).trim() : '';
    return text.length > 20 && text.length < 400 ? text : '';
  } catch (err) {
    return '';
  }
}

// ── Setup and helpers ─────────────────────────────────────────────────────────────────────────────────────────────

function onOpen() {
  SpreadsheetApp.getUi()
    .createMenu('Inbound')
    .addItem('Set up (run once)', 'setup')
    .addItem('Send due emails now', 'processDue')
    .addItem('Add a test lead (your own email)', 'addTestLead')
    .addToUi();
}

/** Run once from the menu: creates the Leads tab and the hourly trigger, and checks the settings. */
function setup() {
  const s = sheet_();
  if (s.getLastRow() === 0) {
    s.appendRow(COLUMNS);
    s.setFrozenRows(1);
    s.getRange(1, 1, 1, COLUMNS.length).setFontWeight('bold');
  }
  ScriptApp.getProjectTriggers().filter((t) => t.getHandlerFunction() === 'processDue').forEach((t) => ScriptApp.deleteTrigger(t));
  ScriptApp.newTrigger('processDue').timeBased().everyHours(1).create();
  const props = settings_();
  const msg = props.ok ? 'Ready. The sheet checks for due emails every hour.' : 'Almost: ' + props.problem;
  try {
    SpreadsheetApp.getUi().alert(msg);
  } catch (err) {
    console.log(msg);
  }
}

/** A fake "fit" lead with your own address, due now, so you can see the first email arrive. */
function addTestLead() {
  const me = Session.getActiveUser().getEmail();
  addLead_({
    id: 'test_' + Date.now(), receivedAt: new Date(Date.now() - 2 * 60 * 60 * 1000).toISOString(), name: 'Test Owner', email: me,
    business: 'Test Salon', businessType: 'beauty', need: 'booking', budget: '2500-5000', timeframe: 'asap', decision: 'me',
    form: 'fit', fit: { outcome: 'fit', reasons: [] },
  });
  processDue();
}

function settings_() {
  const p = PropertiesService.getScriptProperties().getProperties();
  const problems = [];
  if (!p.SECRET || p.SECRET.length < 24) problems.push('set SECRET (24+ random characters)');
  if (!p.BOOKING_URL || !/^https:\/\//.test(p.BOOKING_URL)) problems.push('set BOOKING_URL (your Cal.com link)');
  if (!p.MAILING_ADDRESS) problems.push('set MAILING_ADDRESS (CASL needs one in every email)');
  return {
    ok: problems.length === 0,
    problem: problems.join('; '),
    bookingUrl: p.BOOKING_URL || '',
    address: p.MAILING_ADDRESS || '',
    replyTo: p.REPLY_TO || 'info@mannpatel.me',
    anthropicKey: p.ANTHROPIC_API_KEY || '',
  };
}

function authorised_(e) {
  const secret = PropertiesService.getScriptProperties().getProperty('SECRET');
  return Boolean(secret && e && e.parameter && e.parameter.key === secret);
}

function sign_(id) {
  const secret = PropertiesService.getScriptProperties().getProperty('SECRET') || '';
  const bytes = Utilities.computeHmacSha256Signature(String(id), secret);
  return Utilities.base64EncodeWebSafe(bytes).replace(/=+$/, '').slice(0, 22);
}

function repliedSince_(email, since) {
  const days = Math.max(1, Math.ceil((Date.now() - since.getTime()) / 86400000) + 1);
  const threads = GmailApp.search('from:' + email + ' newer_than:' + days + 'd', 0, 1);
  return threads.length > 0;
}

/** `days` after the lead arrived, at SEND_HOUR Toronto time (day 0 is handled by addLead_). */
function dayAt_(received, days) {
  const d = new Date(received.getTime() + days * 86400000);
  const ymd = Utilities.formatDate(d, TZ, 'yyyy-MM-dd');
  const offset = Utilities.formatDate(d, TZ, 'XXX'); // e.g. -05:00
  return new Date(ymd + 'T' + String(SEND_HOUR).padStart(2, '0') + ':00:00' + offset);
}

function quietHours_(now) {
  const h = Number(Utilities.formatDate(now, TZ, 'H'));
  return h >= QUIET.from || h < QUIET.to;
}

function sheet_() {
  const ss = SpreadsheetApp.getActiveSpreadsheet();
  return ss.getSheetByName(SHEET) || ss.insertSheet(SHEET);
}

function toObject_(values) {
  const o = {};
  COLUMNS.forEach((c, i) => (o[c] = values[i]));
  return o;
}

function findRows_(column, value) {
  const data = sheet_().getDataRange().getValues();
  const col = COLUMNS.indexOf(column);
  const out = [];
  for (let i = 1; i < data.length; i++) {
    if (String(data[i][col]).toLowerCase() === String(value).toLowerCase()) out.push({ index: i + 1, values: toObject_(data[i]) });
  }
  return out;
}

function findRow_(column, value) {
  const rows = findRows_(column, value);
  return rows.length ? rows[rows.length - 1] : null;
}

function update_(rowIndex, changes) {
  const s = sheet_();
  Object.keys(changes).forEach((k) => {
    const col = COLUMNS.indexOf(k);
    if (col >= 0) s.getRange(rowIndex, col + 1).setValue(changes[k]);
  });
}

function text_(s) {
  return ContentService.createTextOutput(String(s)).setMimeType(ContentService.MimeType.TEXT);
}
