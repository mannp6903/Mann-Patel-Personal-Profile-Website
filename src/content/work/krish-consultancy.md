---
title: Krish Consultancy
seoTitle: Krish Consultancy Website Case Study
order: 1
status: launched
kind: Client website, travel and visa consultancy in Nairobi
year: '2026'
summary: 'A new website for Krish Consultancy, a travel and documentation service run by Dhruv Patel in Nairobi, Kenya: flight bookings, visa help for six countries, OCI applications and holidays. It launched on 17 December 2026 at krishconsultancy.org.'
role: I designed and built it for the owner, Dhruv Patel, with a layout based on a reference site he chose, his own logo and slogan, and a written list of what had to be checked before launch.
serviceIds: [websites, seo, enquiry-workflows]
tags: [Website, WhatsApp quotes]
highlights:
  - Every enquiry form writes a ready-to-send WhatsApp message, so the site stores nothing and takes no payment
  - One page for each visa country and each OCI service, with the official links and the date they were last read
  - Dubai and Vietnam holiday pages and a plan-your-own-trip form
  - The client's slogan, “Your Dreams Are Cleared For Takeoff”, as the headline, with a gold plane taking off from “For”
  - The client's own logo, an Airbus A380 flying over moving clouds, a landmark and a sky colour for each section, a dark mode and a calm phone layout
scene: krish
links:
  - label: Visit Krish Consultancy
    url: https://krishconsultancy.org/
relationship: Client website
websiteStatus: Website live since 17 Dec 2026
checked: '2026-12-18'
roleShort: Designed and built it for the owner, Dhruv Patel.
problem: People planning a trip or a visa from Kenya want a clear fare or fee, the right forms and a person to message, not a call-centre queue.
verification:
  - behaviour: Layout
    how: Home page of the live site at 360, 390, 768 and 1440 px (18 Dec 2026)
    result: No sideways scrolling at any of the four widths.
  - behaviour: Phone and WhatsApp links
    how: Every call and WhatsApp link on the live home page (22 links)
    result: All of them use the same number, +1 437 366 0458.
  - behaviour: Banner text contrast
    how: Every inner-page banner (26 pages, checked 6 Dec 2026) at 360, 390, 820, 1024, 1280, 1440 and 1920 px, light and dark, measured pixel by pixel behind each line of text
    result: Every line meets the WCAG AA ratios (4.5:1 for body text, 3:1 for headings) against at least 97% of the sky behind it. The only lower readings are single pixels, such as a star behind a letter.
  - behaviour: Reduced motion
    how: The live home, Canada visa and OCI pages with the device set to reduce motion
    result: No animation runs, the pause button is hidden and the screen stays still.
  - behaviour: Links
    how: Every internal link in a build of the code the live site runs (18 Dec 2026)
    result: 29 pages, 1,812 internal links and assets, 0 broken.
  - behaviour: Security policy
    how: The site's own security check on the same build, and the live home page
    result: 108 inline scripts across 29 pages match the Content Security Policy, with 0 problems; on the live page the policy comes first in the page head, followed by a script that hides the page if another site puts it in a frame.
  - behaviour: Automated accessibility scan
    how: axe-core, WCAG 2.2 A/AA rules, live home page at 390 and 1440 px
    result: No violations found. This is not a full manual audit.
limitations:
  - The photographs are free-licence stock images, not photos of the business or its team. Since 18 December 2026 the hero plane is a plain white A380 with no airline's livery; until then it was a photograph of an Emirates A380.
  - Prices, licence numbers, the Google rating and street addresses are left out until the owner confirms them. Empty values are hidden, so nothing made-up is shown.
  - The FAQ answers, privacy policy and terms describe how the business works; on the site's own owner checklist (18 Dec 2026) his approval of them is still open.
  - The pictures were taken on the live site. The link and security checks ran on a build of the same code. A full speed test has not been run since launch.
  - GitHub Pages, the host, can't send security headers, so the policy is set inside each page; a frame that blocks scripts can still show the page. Moving to a host that sends headers closes that.
outcomes: Not yet measured. The site launched on 17 December 2026.
industry: Travel, visa and OCI consultancy (client)
location: Nairobi, Kenya
result: No results yet. The site launched on 17 December 2026, and no visitor or enquiry figures are claimed.
fact: Live since 17 December 2026. 29 pages, 0 broken links in a check the next day.
nextStep: In the weeks after launch, add the site to Google Search Console and Bing, set up a Google Business Profile for the Nairobi office, and fill in the owner's details (email, office address, licence numbers) as he confirms them.
description: 'How I built the website for Krish Consultancy, a Nairobi travel and visa firm, with every enquiry sent as a WhatsApp message. Live since 17 December 2026.'
scopeNote: "I designed and built this website to a custom scope. I'm not part of Krish Consultancy and don't provide, arrange or vouch for its travel, visa or OCI services. A quote request isn't a booked trip: the form writes a WhatsApp message, the owner replies with a price, and nothing is booked or paid on the website."
updated: '2026-12-18'
---

## The situation

Krish Consultancy is a travel and documentation service run by Dhruv Patel from an office in Nairobi, Kenya. It books flights from anywhere in the world, prepares visa applications for Canada, the USA, the UK, Australia, India and Kenya, gets OCI applications ready for the High Commission of India in Nairobi, and sells holiday packages. Customers mostly talk to the business on WhatsApp, so the site's job is to explain each service clearly and hand the visitor to that chat with the details already written.

## What I built

- **One enquiry path.** Four tabs (Flights, Visa, OCI, Holidays) each write their own WhatsApp message. The site stores nothing and takes no payment, and it says so.
- **A page for every service.** Each visa country and OCI service has its own page with the documents, the government fee note and the official links. OCI facts are based on the High Commission of India's Nairobi pages, and each page shows the day the official source was last read.
- **Honest wording.** The site says plainly that no one can promise a visa or an OCI card, and that the service fee is shown separately from airline, hotel and government charges.
- **The client's brand.** His slogan, “Your Dreams Are Cleared For Takeoff”, as the home page headline and atop every footer, set as in his own image: white, then gold italic, with a gold plane and contrail taking off from “For”. His own logo, used as he sent it, navy and gold colours from it, a colour of its own for each service (sea-green for visas, saffron for OCI, blue for flights), and, as he asked, a hero with an Airbus A380 flying over moving clouds, in plain white with no airline's livery. The layout follows a reference site he chose, for structure only: no text, photos, logo or colours were copied.
- **A landmark for each section.** Inner pages keep the home page's sky and clouds, with an outline of the page's place rising from them: the CN Tower on the Canada page, Big Ben on the UK page, the Taj Mahal on the OCI pages and a balloon over the Maasai Mara on About. Six outlines are traced from the site's own photos and three are drawn from simple shapes; none is AI-generated.
- **Motion that can be switched off.** A pause button, a dark mode, and everything still when the visitor's device asks for reduced motion.

## Decisions

1. **WhatsApp, not a booking engine.** The owner already sells over WhatsApp, so each form prepares the message and he finishes the sale.
2. **Blank until confirmed.** Prices, licence numbers, ratings and street addresses are empty until he confirms them, and empty values are hidden.
3. **Visa pages with dates.** A country page shows its "last checked" date only once every official link on it has been opened.
4. **One sky, many places.** The owner wanted the inner pages to match the home page, so every banner keeps the same clouds and only the sky's colour and what stands in it change.

## Status

**Launched on 17 December 2026** at [krishconsultancy.org](https://krishconsultancy.org/). In the last days before launch the site gained the client's slogan, a redrawn footer with the slogan and both buttons, a phone hero whose WhatsApp and Call buttons always stay on one row, and a final full check that fixed the flight dates, long button labels on small phones and the wording. On 18 December it had a security pass to the same standard as this site, and the hero's Emirates A380 photo was replaced by a plain white A380 with no livery; on phones the hero is now shorter, with the clouds right under the buttons. No results are claimed yet.
