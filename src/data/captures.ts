/**
 * Real screenshots of real projects (no mock-ups), with alt text and dated captions.
 * Keyed by the `scene` field of each work entry (src/content/work/*.md).
 */
import type { ImageMetadata } from 'astro';
// 18 Dec 2026: Nest & Rest's home page as it is now, the animated 3D house (live since 16 Dec 2026), in winter.
import nrDesktop from '../assets/work/nest-and-rest/live-2026-12-18-desktop.png';
import nrMobile from '../assets/work/nest-and-rest/live-2026-12-18-mobile.png';
import nrEarlier from '../assets/work/nest-and-rest/live-2026-12-10-desktop.png';
import nrBuilder from '../assets/work/nest-and-rest/detail-2026-12-18-builder.png';
import nrKitchen from '../assets/work/nest-and-rest/detail-2026-12-18-kitchen.png';
import nrAirbnb from '../assets/work/nest-and-rest/detail-2026-12-18-airbnb.png';
import nrWaitlist from '../assets/work/nest-and-rest/detail-2026-12-18-waitlist.png';
import nrChecklist from '../assets/work/nest-and-rest/detail-2026-12-18-checklist.png';
import nrOwner from '../assets/work/nest-and-rest/detail-2026-12-18-owner.png';
import sampDesktop from '../assets/work/samp-hair-spa/preview-2026-10-31-desktop.png';
import sampMobile from '../assets/work/samp-hair-spa/preview-2026-10-31-mobile.png';
import sampType from '../assets/work/samp-hair-spa/detail-type.png';
import sampActions from '../assets/work/samp-hair-spa/detail-actions-mobile.png';
// 18 Dec 2026: Krish Consultancy as launched at krishconsultancy.org (main 9442707, 17 Dec 2026). The home page frames were
// taken again that afternoon, after the hero's Emirates A380 photo was replaced by a plain white A380 with no livery.
import krishDesktop from '../assets/work/krish-consultancy/live-2026-12-18-desktop.png';
import krishMobile from '../assets/work/krish-consultancy/live-2026-12-18-mobile.png';
import krishVisa from '../assets/work/krish-consultancy/detail-2026-12-18-visa-canada.png';
import krishQuote from '../assets/work/krish-consultancy/detail-2026-12-18-quote.png';
import krishLandmark from '../assets/work/krish-consultancy/detail-2026-12-18-oci.png';
import krishNight from '../assets/work/krish-consultancy/detail-2026-12-18-night-uk.png';
// Round 13 "Proof" (10 Dec 2026): fresh captures for the question, detail and sentence each project opens with.
import sampProofShot from '../assets/work/samp-hair-spa/preview-2026-12-10-mobile.png';
import nrProofShot from '../assets/work/nest-and-rest/live-2026-12-18-price.png';
import nrProofDetail from '../assets/work/nest-and-rest/detail-2026-12-18-price.png';
import krishProofShot from '../assets/work/krish-consultancy/live-2026-12-18-quote.png';
import krishProofDetail from '../assets/work/krish-consultancy/detail-2026-12-18-whatsapp.png';
import sampStep1 from '../assets/work/samp-hair-spa/booking-2026-12-10-step1.png';
import sampStep2 from '../assets/work/samp-hair-spa/booking-2026-12-10-step2.png';
import sampStep3 from '../assets/work/samp-hair-spa/booking-2026-12-10-step3.png';
import sampBook from '../assets/work/samp-hair-spa/moment-2026-12-10-book.png';

export interface Shot {
  src: ImageMetadata;
  alt: string;
  caption: string;
  /**
   * Short alt for the phone capture where it overlaps the desktop one (ProjectMedia): it shows the same
   * page, so it says only what the desktop alt doesn't: that this is the phone view (SEO audit, 14 Nov 2026).
   */
  altShort?: string;
}
export interface Detail {
  src: ImageMetadata;
  alt: string;
  title: string;
  note: string;
}
export interface CaptureSet {
  url: string;
  desktop: Shot;
  mobile: Shot;
  earlier?: Shot;
  details: Detail[];
}

export const captures: Record<'nest-and-rest' | 'samp' | 'krish', CaptureSet> = {
  'nest-and-rest': {
    url: 'https://nestnrestcleaning.com/',
    desktop: {
      src: nrDesktop,
      alt: 'Nest & Rest Cleaning home page on desktop, in winter: an “Opening soon” dot, “We clean.”, “House cleaning in Scarborough & North York”, “Done by Mann, the owner. From $145.”, See your price and Join the waitlist buttons, and an animated 3D house with its roof lifted to show the rooms, in the snow with a snowman, pine trees, a small figure of Mann and the city behind.',
      caption: 'Live site on desktop, 1440 px, captured 18 Dec 2026, in “Opening soon” mode.',
    },
    mobile: {
      src: nrMobile,
      alt: 'Nest & Rest Cleaning home page on a phone: “We clean.”, the service area, “Done by Mann, the owner. From $145.”, the See your price and Join the waitlist buttons, and above them the 3D house in the snow, with a snowman and a small figure of Mann, under the Toronto skyline and the CN Tower.',
      caption: 'Live site on a phone, 360 px, same day.',
      altShort: 'The same Nest & Rest Cleaning home page on a phone, 360 pixels wide.',
    },
    earlier: {
      src: nrEarlier,
      alt: 'Earlier Nest & Rest home page, from 10 December 2026: an “Opening soon” bar, “We clean. You rest.” over a photo of the Toronto skyline at dusk, and a “Your price, in seconds” box showing $116 for a first visit to a one-bedroom condo.',
      caption: 'Earlier version, 10 Dec 2026: a photo of Toronto, with the price box on the first screen.',
    },
    details: [
      {
        src: nrBuilder,
        alt: 'Nest & Rest price builder: “Build your home, see your price”, with Regular, Deep, Move-out and Kitchen & bath, Condo, Townhouse and House, 1 bed and 1 bath steppers, a “Pets that shed a lot, +$20” box, and “$116 first visit, then $145”, beside the 3D house grown into a condo building.',
        title: 'Build your home, see your price',
        note: 'Service, home type, rooms and pets give a real price, with no name, email or phone asked, and the 3D house becomes your kind of home.',
      },
      {
        src: nrKitchen,
        alt: 'Nest & Rest “Kitchen” chapter: “In every regular clean.” and a checklist (counters and backsplash wiped, sink and taps cleaned and shined, stovetop degreased, appliance fronts and handles, floors vacuumed and mopped) ticking off beside a close-up of the 3D kitchen, where a small figure of Mann is cleaning.',
        title: 'What’s cleaned, room by room',
        note: 'Each room’s checklist ticks off as I clean it: the same list that decides what every price includes.',
      },
      {
        src: nrAirbnb,
        alt: 'Nest & Rest Airbnb chapter: a large clock reading 12:30 pm, “Airbnb guests out at 11. Ready for 4.”, a timeline (11:00 guests check out, 11:15 I let myself in, 11:30 the full reset, 4:00 next guests arrive) and a See the host page button, beside the 3D house mid-reset.',
        title: 'A turnover, told by the clock',
        note: 'For Airbnb hosts the clock runs from check-out to the next arrival, and the house is reset in between.',
      },
      {
        src: nrWaitlist,
        alt: 'Nest & Rest night chapter: “You rest.” in a teal serif, “Be first to know when bookings open. The first 50 households get 20% off their first visit.”, a waitlist form with first name, postal code and email, and the 3D house asleep at night, a lamp on, beside a snowman.',
        title: 'Honest about timing',
        note: 'Until bookings open, the day ends with a waitlist, not a booking form: a first name, a postal code and an email.',
      },
    ],
  },
  samp: {
    url: 'https://samp-hair-spa.lovable.app/',
    desktop: {
      src: sampDesktop,
      alt: 'Samp Hair & Spa preview on desktop: the headline “Where beauty meets calm.” in an elegant serif, with Book an appointment and phone buttons beside salon photography.',
      caption:
        'Work-in-progress preview on desktop, captured 31 Oct 2026. The preview’s photography is stock, labelled “Illustrative photography” on the site.',
    },
    mobile: {
      src: sampMobile,
      alt: 'Samp Hair & Spa preview on a phone: the salon logo, the headline “Where beauty meets calm.” and a short description of services.',
      caption: 'Same preview on a phone, 360 px.',
      altShort: 'The same Samp Hair & Spa preview on a phone, 360 pixels wide.',
    },
    details: [
      {
        src: sampType,
        alt: 'Samp Hair & Spa headline “Where beauty meets calm.” in an elegant serif, with “beauty” in plum italic, under the line Hair · Skin · Spa — Scarborough.',
        title: 'A calm, premium look',
        note: 'Deep plum, blush and an elegant serif set the tone of a salon visit before anyone reads a price.',
      },
      {
        src: sampActions,
        alt: 'Samp Hair & Spa on a phone: a Book an appointment button, a call button, 4.4 stars from about 300 reviews, and an “Open now · until 6:00 PM” badge.',
        title: 'Book, call or check the hours',
        note: 'On a phone, the appointment request and a one-tap call sit together, with the public rating and a live “Open now” badge worked out in Toronto time.',
      },
    ],
  },
  krish: {
    url: 'https://krishconsultancy.org/',
    desktop: {
      src: krishDesktop,
      alt: 'Krish Consultancy home page on desktop: the client’s slogan “Your Dreams Are Cleared For Takeoff”, with “Cleared For Takeoff” in gold italic and a small gold plane taking off from “For”, over a navy sky that turns to sunset; “Flights, visas and OCI help from Nairobi to the world.”; a gold Get a quote on WhatsApp button beside a Call button; an Airbus A380 in plain white, with no airline’s livery, flying above the clouds; and the gold K and peacock-feather logo with six country flags.',
      caption: 'The launched site on desktop, 1440 px, captured 18 Dec 2026.',
    },
    mobile: {
      src: krishMobile,
      alt: 'Krish Consultancy home page on a phone: the logo with six country flags, a dark-mode switch and a menu button, the slogan “Your Dreams Are Cleared For Takeoff” in white and gold, the plain white A380 right under it, and Get a quote and Call buttons side by side, with the clouds right below them.',
      caption: 'The same page on a phone, 360 px.',
      altShort: 'The same Krish Consultancy home page on a phone, 360 pixels wide.',
    },
    details: [
      {
        src: krishVisa,
        alt: 'Krish Consultancy Canada visa page: the title “Canada visa help” over a sea-green dusk sky, with the Toronto skyline and CN Tower rising from a bank of clouds beside a low sun, then “Who decides: only the Canadian government. No agent can guarantee a visa.”, the government fee and an Ask about a visa for Canada form.',
        title: 'A page for every visa',
        note: 'Each country has its own page: who decides, the government fee, the documents and an enquiry that opens WhatsApp. It says that no agent can guarantee a visa.',
      },
      {
        src: krishQuote,
        alt: 'Krish Consultancy quote pass: “Tell us about your trip”, a boarding-pass-style card with Flights, Visa, OCI and Holidays tabs, a Nairobi to London route, dates, travellers, cabin and a Get my fare on WhatsApp button, beside the WhatsApp number, the Nairobi office and the Instagram account.',
        title: 'One quote, four tabs',
        note: 'Flights, Visa, OCI and Holidays each write their own WhatsApp message. Nothing is stored on the site and no payment is taken.',
      },
      {
        src: krishLandmark,
        alt: 'Krish Consultancy OCI services page: the title “OCI services for applicants in Kenya” over a saffron sunset, with the outline of the Taj Mahal rising from the clouds beside a low sun, above a note that new OCI applications must be handed in by the applicant in person.',
        title: 'A landmark for every section',
        note: 'Inner pages keep the home page’s sky and clouds, and the page’s place rises from them: the CN Tower for Canada, Big Ben for the UK, the Taj Mahal for OCI. Each service has its own sky: sea-green for visas, saffron for OCI, blue for flights.',
      },
      {
        src: krishNight,
        alt: 'Krish Consultancy United Kingdom visa page in dark mode: the title “United Kingdom visa help” under a full moon and stars, with the outline of Westminster and Big Ben rising from moonlit blue clouds, and the Ask about a visa form below.',
        title: 'The same sky at night',
        note: 'In dark mode every sky turns to moonlight and stars. A pause button stops the motion, and nothing moves when the device asks for reduced motion.',
      },
    ],
  },
};

/**
 * Round 13 "Proof" (docs/33-proof-redesign.md): each featured project opens with one customer question, one magnified
 * detail from the real screen, and one sentence on the design choice behind it. Home and the case studies read these,
 * so the words and the crops are written once.
 * Geometry is in the capture's CSS pixels (the screen it was taken at): `anchor` is the corner held still when the
 * crop pulls back to the full screen; `crop` is the magnified region.
 */
export interface Proof {
  /** The whole screen, as captured. */
  shot: ImageMetadata;
  /** The capture's size in CSS pixels. */
  screen: { w: number; h: number };
  alt: string;
  /** The magnified detail as its own image (cut by scripts/crop-details.mjs), where the page shows it on its own. */
  detail?: ImageMetadata;
  detailAlt?: string;
  captured: string;
  question: string;
  /** The design choice, in one sentence. */
  sentence: string;
  /** Plain caption under the detail. */
  caption: string;
  /** Caption once the full screen shows. */
  fullCaption: string;
  anchor?: { x: number; y: number };
  crop?: { top: number; bottom: number };
  cropPhone?: { top: number; bottom: number };
  /** Phones: how far the detail is magnified (1 = column width) and which part stays in view (0 left … 1 right). */
  detailPhone?: { zoom: number; align: number };
}

export const proofs: Record<'samp' | 'nest-and-rest' | 'krish', Proof> = {
  samp: {
    shot: sampProofShot,
    screen: { w: 390, h: 844 },
    alt: 'Samp Hair & Spa’s home page on a phone: the logo and a menu button, “Hair · Skin · Spa — Scarborough”, the headline “Where beauty meets calm.”, a line on the salon’s services, a dark “Book an appointment” button, a call button with the salon’s number, 4.4 stars from about 300 reviews, an “Open now · until 8:00 PM” badge, and the top of a photograph.',
    captured: '2026-12-10',
    question: 'Can I book from my phone?',
    sentence: 'The booking button sits right under the headline, beside the phone number, so a thumb can book or call without scrolling.',
    caption: 'Samp Hair & Spa’s booking button, on a phone.',
    fullCaption: 'The whole first screen, as a customer sees it. The photograph is illustrative.',
    // The top-left corner of "Book an appointment" (its box: 20, 492.7, 241.9 × 58 at 390 × 844).
    anchor: { x: 20, y: 492.7 },
    // Desktop: from under the description to below the call button. Phones: tighter, the two buttons only.
    crop: { top: 470, bottom: 650 },
    cropPhone: { top: 476, bottom: 636 },
  },
  'nest-and-rest': {
    shot: nrProofShot,
    screen: { w: 1440, h: 900 },
    alt: 'Nest & Rest Cleaning’s price builder on desktop: “Build your home, see your price”, the type of clean and of home, 1 bed and 1 bath, a pets box and “$116 first visit, then $145”, beside the 3D house grown into a condo building.',
    detail: nrProofDetail,
    detailAlt: 'The price builder: 1 bed and 1 bath steppers, “Pets that shed a lot, +$20”, and “$116 first visit, then $145”.',
    captured: '2026-12-18',
    question: 'What will it cost?',
    sentence: 'The price is one tap from the first screen, before any form, because a new business with no reviews earns trust with a straight answer.',
    caption: 'The price builder on Nest & Rest’s home page: your home in, the first-visit and regular price out.',
    fullCaption: 'The live home page, in “Opening soon” mode: prices are public before bookings open.',
  },
  krish: {
    shot: krishProofShot,
    screen: { w: 1440, h: 900 },
    alt: 'Krish Consultancy’s quote pass on desktop: “Tell us about your trip”, a boarding-pass-style card with Flights, Visa, OCI and Holidays tabs, a Nairobi to London route, dates, travellers and cabin, a name field and a “Get my fare on WhatsApp” button.',
    detail: krishProofDetail,
    detailAlt: 'The end of the quote pass: a “Your name” field, a gold “Get my fare on WhatsApp” button, and the note “Opens WhatsApp with your request written out. Nothing is stored here and no payment is taken.”',
    captured: '2026-12-18',
    question: 'Can I just message someone?',
    sentence: 'Each form writes the WhatsApp message for you, so the owner gets a complete request and the site stores nothing.',
    caption: 'The last step of Krish Consultancy’s quote pass: the name, and the button that writes the message.',
    fullCaption: 'The whole quote pass, on the launched site.',
    // Phones: the name field and the button at a readable size (the same framing as Home's Krish section).
    detailPhone: { zoom: 1.85, align: 1 },
  },
};

/**
 * Samp Hair & Spa: the three steps from "Book an appointment" to a request, on the preview, captured on a phone
 * (390 × 844) on 10 Dec 2026. The capture stopped at step 3's empty form; nothing was sent.
 */
export const sampBookingPath: { src: ImageMetadata; alt: string; title: string; note: string }[] = [
  {
    src: sampStep1,
    alt: 'Step 1 of 3 of the booking card on a phone: “What would you like?” above a list of services (haircut and styling, hair colour and highlights, hair treatment, eyebrow threading, face threading), with “Haircut & styling” selected.',
    title: 'Pick a service.',
    note: 'One tap, from a short list in the salon’s own words.',
  },
  {
    src: sampStep2,
    alt: 'Step 2 of 3: “When suits you?”, a row of days (today 10 December, tomorrow 11 December selected, Saturday 12, Sunday 13 struck through as closed), then “Friday, December 11, 2026” and half-hour times with 10:00 AM selected.',
    title: 'Pick a day and time.',
    note: 'Closed days are struck through and can’t be chosen.',
  },
  {
    src: sampStep3,
    alt: 'Step 3 of 3: “A few details”, a summary reading “Haircut & styling · Friday, December 11, 2026 · 10:00 AM”, and empty fields for name, phone and email.',
    title: 'Leave a name and contact details.',
    note: 'The summary repeats the choice. The form sends a request; the salon confirms it.',
  },
];

/**
 * Round 15 "Day and night" (11 Dec 2026, docs/35-day-and-night.md): the picture on each project's card (Home and
 * /work/), the first screen of the site on desktop. The card's tags name the project, so the picture is decoration there.
 */
export const cardShots: Record<'nest-and-rest' | 'samp' | 'krish', ImageMetadata> = {
  samp: sampDesktop,
  'nest-and-rest': nrDesktop,
  krish: krishDesktop,
};

/**
 * Round 18 "Showcase" (13 Dec 2026, docs/38-showcase-and-pricing.md): the phone screen that stands in front of each
 * project's desktop screen in the showcase. The newest phone capture of each site.
 */
export const cardPhones: Record<'nest-and-rest' | 'samp' | 'krish', ImageMetadata> = {
  samp: sampProofShot,
  'nest-and-rest': nrMobile,
  krish: krishMobile,
};

/**
 * Round 15: small parts of the real screens, on Home's strip of tilted cards. Each answers a question a customer has
 * before they book. All are crops of the captures above; none is mocked up.
 */
export const detailStrip: { src: ImageMetadata; alt: string; caption: string; href: string }[] = [
  {
    src: nrProofDetail,
    alt: 'Nest & Rest’s price builder: 1 bed, 1 bath, $116 for a first visit, then $145.',
    caption: 'Your home in, the price out, before any form.',
    href: '/work/nest-and-rest-cleaning/',
  },
  {
    src: sampBook,
    alt: 'Samp Hair & Spa’s dark “Book an appointment” button.',
    caption: 'Book or call without scrolling.',
    href: '/work/samp-hair-spa/',
  },
  {
    src: krishProofDetail,
    alt: 'Krish Consultancy’s name field and gold “Get my fare on WhatsApp” button.',
    caption: 'The form writes the WhatsApp message for you.',
    href: '/work/krish-consultancy/',
  },
  {
    src: nrChecklist,
    alt: 'Nest & Rest’s kitchen checklist: counters, sink and taps, stovetop and appliance fronts ticked, floors still to do.',
    caption: 'What’s cleaned, ticked off room by room.',
    href: '/work/nest-and-rest-cleaning/',
  },
  {
    src: sampStep2,
    alt: 'Step 2 of Samp Hair & Spa’s booking card: “When suits you?”, with the next few days and times as buttons.',
    caption: 'A day and a time, in two taps.',
    href: '/work/samp-hair-spa/',
  },
  {
    src: krishLandmark,
    alt: 'Krish Consultancy’s OCI services page: the heading over a night sky and a domed landmark at sunrise.',
    caption: 'Each service page has its own landmark.',
    href: '/work/krish-consultancy/',
  },
  {
    src: nrOwner,
    alt: 'Nest & Rest’s first screen: “House cleaning in Scarborough & North York. Done by Mann, the owner. From $145.”',
    caption: 'The owner’s name and the starting price, on the first screen.',
    href: '/work/nest-and-rest-cleaning/',
  },
];
