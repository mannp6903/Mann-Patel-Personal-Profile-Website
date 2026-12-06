/**
 * Real screenshots of real projects (no mock-ups), with alt text and dated captions.
 * Keyed by the `scene` field of each work entry (src/content/work/*.md).
 */
import type { ImageMetadata } from 'astro';
import nrDesktop from '../assets/work/nest-and-rest/live-2026-11-08-desktop.png';
import nrMobile from '../assets/work/nest-and-rest/live-2026-11-08-mobile.png';
import nrEarlier from '../assets/work/nest-and-rest/live-2026-10-31-desktop.png';
import nrPrice from '../assets/work/nest-and-rest/detail-2026-11-08-price.png';
import nrSoon from '../assets/work/nest-and-rest/detail-2026-11-08-opening-soon.png';
import nrPostal from '../assets/work/nest-and-rest/detail-2026-11-08-postal-check.png';
import nrOwner from '../assets/work/nest-and-rest/detail-2026-11-08-owner.png';
import sampDesktop from '../assets/work/samp-hair-spa/preview-2026-10-31-desktop.png';
import sampMobile from '../assets/work/samp-hair-spa/preview-2026-10-31-mobile.png';
import sampType from '../assets/work/samp-hair-spa/detail-type.png';
import sampActions from '../assets/work/samp-hair-spa/detail-actions-mobile.png';
import krishDesktop from '../assets/work/krish-consultancy/preview-2026-12-06-desktop.png';
import krishMobile from '../assets/work/krish-consultancy/preview-2026-12-06-mobile.png';
import krishVisa from '../assets/work/krish-consultancy/detail-visa-page.png';
import krishQuote from '../assets/work/krish-consultancy/detail-quote.png';
import krishLandmark from '../assets/work/krish-consultancy/detail-banner-oci.png';
import krishNight from '../assets/work/krish-consultancy/detail-banner-night.png';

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
      alt: 'Nest & Rest Cleaning home page on desktop: an “Opening soon” notice above “We clean. You rest.” over a photo of the Toronto skyline and CN Tower at dawn, with a See prices button and a “Your price, in seconds” box showing $116 for a first regular clean.',
      caption: 'Live site on desktop, 1440 px, captured 8 Nov 2026, in “Opening soon” mode.',
    },
    mobile: {
      src: nrMobile,
      alt: 'Nest & Rest Cleaning home page on a phone: an “Opening soon: no bookings yet” bar, the Opening soon notice, “We clean. You rest.” over the Toronto skyline, a See prices button and an Opening soon bar at the bottom.',
      caption: 'Live site on a phone, 360 px, same day.',
      altShort: 'The same Nest & Rest Cleaning home page on a phone, 360 pixels wide.',
    },
    earlier: {
      src: nrEarlier,
      alt: 'Earlier Nest & Rest home page from 31 October 2026: a light hero with “We clean. You rest.”, a postal-code check, an illustrated Toronto skyline and a price estimator card.',
      caption:
        'Earlier version, 31 Oct 2026. A week later: a redesigned, answer-first site with a photo hero, a colour per service, and “Opening soon” mode until bookings open.',
    },
    details: [
      {
        src: nrPrice,
        alt: 'Nest & Rest price box: “Your price, in seconds”, Regular Cleaning for a 1-bedroom, 1-bathroom condo at $116 for the first visit, regular price $145, about 2 hours on site, 20% off for the first 50 households.',
        title: 'Price first',
        note: 'The first screen gives a real price with no contact details asked: service, home type, bedrooms and bathrooms, the regular price and the time on site.',
      },
      {
        src: nrSoon,
        alt: 'Nest & Rest “Opening soon” notice: “I’m still getting Nest & Rest ready, so I’m not taking bookings yet. Have a look around: prices and services are all here.”',
        title: 'Honest about timing',
        note: 'Until launch the site says plainly that it isn’t taking bookings. One setting pauses every form; prices, services and guides stay up so people can see what to expect.',
      },
      {
        src: nrPostal,
        alt: 'Nest & Rest postal-code check: “Do I come to you? Check your postal code” with a Check button.',
        title: 'Do I come to you?',
        note: 'A postal-code check answers the service-area question in one step, for Scarborough and North York only.',
      },
      {
        src: nrOwner,
        alt: 'Nest & Rest owner line with Mann’s photo: “Every clean is done by Mann Patel, the owner. The person at your door runs the business.”',
        title: 'The owner is the brand',
        note: 'With no reviews yet, the proof is the person: Mann’s photo and a promise that he cleans every home himself.',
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
    url: 'https://mannp6903.github.io/Krish-Consultancy/',
    desktop: {
      src: krishDesktop,
      alt: 'Krish Consultancy preview on desktop: the headline “Flights, visas and OCI help from Nairobi to the world” over a navy sky, a double-deck plane in the firm’s colours, the gold K and peacock-feather logo with six country flags, and a gold WhatsApp button.',
      caption: 'Work-in-progress preview on desktop, 1440 px, captured 6 Dec 2026. The photographs are free-licence stock.',
    },
    mobile: {
      src: krishMobile,
      alt: 'Krish Consultancy preview on a phone: the logo with six country flags and a menu button, the headline “Flights, visas and OCI help from Nairobi to the world”, the plane, and a Plan my trip on WhatsApp button above a WhatsApp and Call bar.',
      caption: 'Same preview on a phone, 360 px.',
      altShort: 'The same Krish Consultancy preview on a phone, 360 pixels wide.',
    },
    details: [
      {
        src: krishVisa,
        alt: 'Krish Consultancy Canada visa page: the title “Canada visa help” over an evening sky, with the Toronto skyline and CN Tower rising from a bank of clouds beside a low sun, then “Who decides: only the Canadian government. No agent can guarantee a visa.” and an Ask about a visa for Canada form.',
        title: 'A page for every visa',
        note: 'Each country has its own page: who decides, the government fee, the documents and an enquiry that opens WhatsApp. It says that no agent can guarantee a visa.',
      },
      {
        src: krishQuote,
        alt: 'Krish Consultancy quote pass: “Tell us about your trip”, a boarding-pass-style card with Flights, Visa, OCI and Holidays tabs and a Nairobi to London route, beside the WhatsApp number, the phone number and the Nairobi office.',
        title: 'One quote, four tabs',
        note: 'Flights, Visa, OCI and Holidays each write their own WhatsApp message. Nothing is stored on the site and no payment is taken.',
      },
      {
        src: krishLandmark,
        alt: 'Krish Consultancy OCI services page: the title “OCI services for applicants in Kenya” over the same evening sky, with the outline of the Taj Mahal rising from the clouds beside a low sun, above a note that new OCI applications must be handed in by the applicant in person.',
        title: 'A landmark for every section',
        note: 'Inner pages keep the home page’s sky and clouds, and the page’s place rises from them: the CN Tower for Canada, Big Ben for the UK, the Taj Mahal for OCI. Each outline is traced from the site’s own photos or drawn from simple shapes.',
      },
      {
        src: krishNight,
        alt: 'Krish Consultancy UAE visa page in dark mode: the title “United Arab Emirates visa help” under a full moon and stars, with the Dubai skyline and the Burj Khalifa, a red light on its tip, rising from moonlit blue clouds.',
        title: 'The same sky at night',
        note: 'In dark mode the sky turns to moonlight and stars, and a red light blinks on the tallest towers. A pause button stops the motion, and nothing moves when the device asks for reduced motion.',
      },
    ],
  },
};
