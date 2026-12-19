# Inbound follow-up (Google Sheet + Apps Script)

The "Booked? Not yet → follow-up" loop of the inbound system ([`docs/42-inbound-system.md`](../../docs/42-inbound-system.md)).
Free: it runs on your Google account and sends from your Gmail. About 20 minutes to set up.

What it does:

- Every enquiry from the website lands as a row in a **Leads** sheet (your simple pipeline).
- Leads the fit check marks **fit** get up to six short emails (day 0 after one hour, then days 1, 3, 5, 7, 10), each with
  your booking link with their name and email filled in.
- The emails stop the moment they **book** (Cal.com tells the sheet), **reply** to you, or press **stop** (in every email).
- A **cancelled** booking gets one "want to pick a new time?" email.
- Optional: with an Anthropic API key, Claude writes the first email's middle two sentences from their answers.

Every email names you, shows your mailing address and has a stop link: Canada's anti-spam law (CASL) asks for all three.
A fit check is an enquiry, which gives implied consent for six months; the sequence ends after ten days.

## 1. Cal.com (the booking page)

1. Create a free Cal.com account and an event: **15-minute intro call**, video or phone, a 15-minute buffer, at least
   24 hours' notice.
2. In the event's settings (**Advanced**, or **Booking experience → Confirmation** in newer versions), turn on **Redirect on booking** → `https://mannpatel.me/start/booked/` with **Forward parameters** on.
   This is the thank-you page (it shows their time and gets them ready).
3. Copy the event's link (for example `https://cal.com/mannpatel/15min`).
4. In this repository, put the link in `src/data/site.ts` → `bookingUrl`. Every "Book a 15-minute call" button and the
   `/start/fit/` page use it.

## 2. The sheet and the script

1. Create a Google Sheet called **Mann Patel · Leads** (signed in to the Gmail that receives your enquiries, so replies
   are found).
2. **Extensions → Apps Script.** Replace `Code.gs` with [`Code.gs`](Code.gs) from this folder. In **Project Settings**,
   tick "Show appsscript.json", and replace it with [`appsscript.json`](appsscript.json).
3. **Project Settings → Script Properties**, add:

   | Property | Value |
   | --- | --- |
   | `SECRET` | 32+ random characters (a password manager can make one). It goes in both webhook URLs below. |
   | `BOOKING_URL` | your Cal.com link from step 1 |
   | `MAILING_ADDRESS` | a mailing address for the email footer, for example a PO box or virtual mailbox (not your home, if you'd rather not) |
   | `REPLY_TO` | optional, defaults to `info@mannpatel.me` |
   | `ANTHROPIC_API_KEY` | optional (see above) |

4. Back in the sheet, reload it: an **Inbound** menu appears. **Inbound → Set up (run once)** and allow the permissions
   (Sheets, Gmail, external requests, triggers). It creates the Leads tab and an hourly check.
5. **Deploy → New deployment → Web app**: execute as **Me**, who has access **Anyone**. Copy the web app URL (it ends in
   `/exec`).

## 3. Connect the website and Cal.com

1. **Cloudflare** → Workers & Pages → `mann-patel-website` → Settings → Variables and Secrets → add a **Secret**
   `ENQUIRY_WEBHOOK_URL` = `<web app URL>?key=<SECRET>`. The site keeps emailing you every enquiry as now, and also
   posts it to the sheet (`src/lib/enquiry/delivery.ts`). If the sheet is ever down, you still get the email.
2. **Cal.com** → Settings → Developer → Webhooks → new webhook: URL `<web app URL>?key=<SECRET>&source=cal`, events
   **Booking created**, **Booking rescheduled**, **Booking cancelled**.
3. In this repository, set `followUpEmails = true` in `src/data/inbound.ts` so the privacy page describes the sheet and
   the emails, and deploy.

## 4. Test it

1. **Inbound → Add a test lead (your own email)**: a "fit" row appears and the day-0 email arrives in a minute. Read it
   on your phone. Then set that row's `status` to `stopped`.
2. Go through `https://mannpatel.me/start/` yourself with another email address and fit answers: the row appears with
   status `following-up`. Book a time on Cal.com with that address: the status turns `booked` and you land on the
   thank-you page.
3. Cancel that booking in Cal.com: status `cancelled`, and one "pick a new time" email arrives.

## Day to day

- Open the sheet each morning. `following-up` rows are being chased for you; `replied` rows need your answer;
  `booked` rows have a call coming (see `bookingStart`).
- After each call, fill in `callOutcome` (`won`, `lost`, `later`). In a month you'll know your booking and close rates.
- To stop anyone by hand, set their `status` to `stopped`.
- To change the wording, edit `template_()` in Code.gs and **Deploy → Manage deployments → Edit → New version**.

Apps Script answers webhooks with a redirect; the work is done before it, so Cal.com may show the delivery as a
redirect rather than "200". Check the sheet, not the webhook log. Gmail sends up to 100 emails a day from Apps Script
on a personal account, far more than this needs.
