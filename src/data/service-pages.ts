/**
 * Focused service pages (round 10): /services/web-design/, /services/local-visibility/ and
 * /services/enquiry-follow-up/. One template (src/pages/services/[slug].astro) renders each.
 *
 * Rules: say what is actually delivered, link only to real work with its honest status, label every
 * sample as a sample, and promise nothing Google or a customer decides. Prices come from
 * src/data/packages.ts (shown as "Written quote after a short brief" until Mann approves a figure).
 */
import { serviceById, type GroupId } from './services';
import { packageById, priceLabel, type PackageId } from './packages';

const price = (id: PackageId) => priceLabel(packageById(id)!).text;

export interface Faq {
  q: string;
  a: string;
}

/** One extra, clearly bounded block after the steps: a repair path, the AI search check, the scoped options. */
export interface Aside {
  /** Anchor on the page. */
  id: string;
  eyebrow: string;
  title: string;
  body: string;
  items: string[];
  note?: string;
  cta?: { label: string; href: string };
}

/** A labelled sample table (fictional data): a before-and-after snapshot or a test log. */
export interface Sample {
  id?: string;
  /** Defaults to "Sample · fictional business". */
  badge?: string;
  /** Column headings; defaults to Check / Before / After set-up. */
  cols?: [string, string, string];
  title: string;
  intro: string;
  rows: { check: string; before: string; after: string }[];
}

export interface ServicePage {
  slug: 'web-design' | 'local-visibility' | 'enquiry-follow-up' | 'website-care' | 'ai-search-optimization' | 'website-redesign' | 'ai-receptionist';
  /** The matching area on /services/ (its anchor keeps working). */
  group: GroupId;
  /** Short name used in navigation and breadcrumbs. */
  short: string;
  /** The plain name of the service, used on cards (home page and the services overview). */
  name: string;
  /** One sentence for those cards. */
  card: string;
  /** Page title for search results (" | Mann Patel" is added). */
  title: string;
  description: string;
  eyebrow: string;
  /** The H1 as one sentence: the service and the place (growth report copy map, 10 Nov 2026). */
  h1: string;
  /** The same H1 split into display lines; the last one is set in lime. Must join back to `h1`. */
  lines: string[];
  lead: string;
  packages: PackageId[];
  forWho: string[];
  notFor: string;
  /** What the work actually involves, in order. */
  steps: { title: string; body: string }[];
  /** Real projects (case-study ids) relevant to this service, if any. */
  work: string[];
  /** A checklist of what is tested, or a labelled sample deliverable. */
  checklist?: { title: string; intro: string; items: string[] };
  sample?: Sample;
  /** A fictional test log: what was tried, what should happen, what did (including a failure). */
  testLog?: Sample;
  asides?: Aside[];
  /** Show the fictional enquiry walkthrough. */
  demo?: boolean;
  /**
   * SEO report follow-up (19 Nov 2026): show the missed-call calculator (src/components/MissedCallCalculator.astro),
   * the demo line's "Try it" box (only while PUBLIC_DEMO_PHONE is set) and the demo videos (only while
   * src/data/videos.ts has entries).
   */
  proof?: boolean;
  limits: string[];
  /** Costs other providers bill, in plain words. */
  costs: string;
  handover: string;
  faqs: Faq[];
  /** Official sources the page relies on (shown as links). */
  sources?: { label: string; url: string }[];
  /**
   * Guides that lead to another service but answer this page's questions too (file names; SEO audit, 1 Dec 2026). Listed
   * with the page's own guides, only while published.
   */
  moreGuides?: string[];
  /** A pilot ("Cut", 21 Dec 2026): previews only, no price, no offer markup. */
  pilot?: boolean;
}

export const servicePages: ServicePage[] = [
  {
    slug: 'web-design',
    group: 'booked',
    short: 'Web design',
    name: 'Web design and redesign',
    card: 'A new website, or a redesign of a dated one: up to five pages, one tested enquiry path and a written handover.',
    // SEO audit, 20 Dec 2026: the price in the title and an answer-first description, both from the price data. The audit's
    // wording ("Small Business Web Design in Toronto, from $1,950") is 62 characters with " | Mann Patel", over the
    // 60 the SEO check allows, so the words are reordered (58).
    title: `Toronto Small Business Web Design from ${price('website-launch')}`,
    description: `Small business websites in Toronto from ${price('website-launch')} CAD: up to five pages, built for phones, tested before launch, in your name. Get a free website check.`,
    eyebrow: 'Web design and redesign',
    h1: 'Web design for Toronto small businesses',
    lines: ['Web design', 'for Toronto small businesses'],
    lead: 'A new website, or a website redesign when yours is dated or hard to use on a phone, for owner-run service businesses in Toronto, especially North York and Scarborough: up to five pages that answer what people ask before they call, one tested enquiry path, and every account in your name.',
    packages: ['website-launch', 'website-fix', 'care'],
    forWho: [
      'You run a cleaning, salon, maintenance, trades or other service business that meets customers in person',
      'You have no website, or one that is dated, slow on a phone or hard to update',
      'You want people to see your services, your area and how to reach you without having to call first',
    ],
    notFor: 'Online stores, member logins, or sites that need dozens of pages or custom software.',
    steps: [
      {
        title: 'A written scope',
        body: 'The pages, the one enquiry path, what you supply and a dated plan, agreed before any work starts.',
      },
      {
        title: 'What each page must answer',
        body: 'Price or how quotes work, the area you cover, what each service includes, and why someone can trust you. Structure first, design second.',
      },
      {
        title: 'Build for phones first',
        body: 'Plain language, fast pages, readable text, click-to-call, and forms with clear labels and error messages.',
      },
      {
        title: 'Test before launch',
        body: 'The enquiry form end to end, the layout at phone and laptop widths, and an automated accessibility scan. You get the results.',
      },
      {
        title: 'Launch and hand over',
        body: 'Every login in your name, a short guide to editing, and a list of anything still on your side.',
      },
    ],
    asides: [
      // SEO audit Phase 2 (14 Nov 2026): "website redesign toronto". Built only on the Website package.
      {
        id: 'redesign',
        eyebrow: 'Website redesign',
        // SEO audit, 20 Dec 2026: shorter, and the heading no longer repeats the redesign page's, so the two pages don't
        // compete for "website redesign toronto". The details live on /services/website-redesign/.
        title: 'Redesigning the website you have',
        body: 'A website redesign is the same Website package as a new site: up to five pages rebuilt for phones, live on the domain you already own. It starts with the free check of your current site, so you know what fails today.',
        items: [
          'Click-to-call and one clear next step on every page',
          'Page titles, descriptions, a sitemap and Search Console in your name',
        ],
        note: 'If most of your site works, a repair (below) costs less, and I’ll say so.',
        // 16 Nov 2026: the redesign has its own page now (competitor gap work); this section links to it.
        cta: { label: 'Website redesign: the steps, what’s included and the price', href: '/services/website-redesign/' },
      },
      {
        id: 'repair',
        eyebrow: 'Already have a website?',
        title: 'A repair, not a rebuild',
        body: 'If your current site has a usable foundation, a repair fixes one agreed page or one enquiry path and leaves the rest alone. It starts with the free check, which shows what fails today.',
        items: [
          'One agreed page or one enquiry path, named in a written scope before any work starts',
          'Checked at phone width, and the enquiry sent end to end with your permission',
          'Quoted on its own; if a rebuild would cost you less in the long run, I say so and you decide',
        ],
        cta: { label: 'Start with the free check', href: '/contact/?package=check-up#check' },
      },
    ],
    // "Cut" (21 Dec 2026): Krish Consultancy, the launched client site, leads.
    work: ['krish-consultancy', 'nest-and-rest-cleaning', 'samp-hair-spa'],
    checklist: {
      title: 'Checked before launch',
      intro: 'The same checks recorded on the case studies, run on every site before it goes live.',
      items: [
        'The enquiry form sends, confirms to the customer and reaches your inbox; a failure keeps what they typed and says what to do',
        'Click-to-call works on a phone',
        'No sideways scrolling at 360, 390, 768 and 1440 pixels wide',
        'An automated accessibility scan (axe, WCAG 2.2 A and AA rules), with anything found fixed or listed openly',
        'Page titles, descriptions and a sitemap in place, and Search Console verified in your name',
      ],
    },
    limits: [
      'Google decides rankings and traffic, so I don’t promise either.',
      'You supply the facts and photos; I edit your text for clarity rather than write everything from scratch.',
      'Two rounds of revisions are included; more are quoted before they start.',
    ],
    costs:
      'Your domain name is billed yearly by your registrar. Hosting and email at your domain are billed by those providers if they charge. Each is named in your scope before you decide.',
    handover: 'A login list, a short “how to edit” guide, the form test results and a list of anything you still need to do.',
    faqs: [
      {
        q: 'Can you fix my current site instead of rebuilding it?',
        a: 'Often, yes. Start with the free check: it shows what fails today. Fixes to an existing site are quoted on their own, without a rebuild.',
      },
      {
        q: 'Who owns the website?',
        a: 'You do. The domain, hosting and every account are in your name. If we stop working together, you keep everything and my access is removed.',
      },
      {
        q: 'What do you build with?',
        a: 'Whatever fits the job: a hand-built site, like Nest & Rest, or a website builder you can edit yourself, like the Samp Hair & Spa preview built with Lovable. Your scope says which, and why.',
      },
      {
        q: 'How long does it take?',
        a: 'Mostly it depends on how quickly your text, photos and feedback arrive. Your written scope includes a dated plan.',
      },
      // Moved from the old /services/ page (SEO audit Phase 2, 14 Nov 2026).
      {
        q: 'What do you need from me?',
        a: 'Your business details, real photos of your work, access to accounts in your name, and short reviews of drafts. Each scope lists exactly what is needed, and when.',
      },
      // Sourced fact (GEO follow-up, 13 Dec 2026): one checked official source per service page.
      {
        q: 'Does my website have to be accessible?',
        a: 'In Ontario, a business or non-profit with 50 or more employees has had to make its public website meet the WCAG 2.0 Level AA standard since January 1, 2021, under the AODA. Smaller businesses aren’t required to, but every site I build gets an automated accessibility scan before launch anyway, because readable text, clear labels and good contrast help every customer.',
      },
    ],
    sources: [{ label: 'Ontario: how to make websites accessible', url: 'https://www.ontario.ca/page/how-make-websites-accessible' }],
    // SEO audit, 20 Dec 2026: the redesign section is on this page, so its cost guide is listed here too.
    moreGuides: ['website-redesign-cost-toronto'],
  },
  {
    slug: 'local-visibility',
    group: 'found',
    short: 'Local SEO',
    name: 'Local SEO and Google Business Profile',
    card: 'One eligible Google Business Profile set up and optimized, your listings made consistent, and a routine for genuine reviews.',
    // SEO audit (14 Nov 2026): 56 characters with " | Mann Patel", so it isn't cut off in results.
    title: 'Local SEO & Google Business Profile Toronto',
    // SEO audit, 20 Dec 2026: the price and what it covers, from the price data; the title stays.
    description: `Google Business Profile setup and local SEO in Toronto for ${price('local-visibility')} CAD: categories, service area, listings and a simple way to ask for honest reviews.`,
    eyebrow: 'Local SEO and Google Maps',
    h1: 'Local SEO and Google Business Profile setup in Toronto',
    lines: ['Local SEO and Google Business', 'Profile setup in Toronto'],
    lead: 'Local SEO for small businesses in Toronto that are hard to find on Google or Google Maps, or have few recent reviews: Google Business Profile setup for one eligible profile, your other listings made consistent, and a simple routine for asking every customer for a genuine review. No ranking guarantees.',
    packages: ['local-visibility'],
    forWho: [
      'You meet customers in person, at your address or at theirs, during the hours you post',
      'People can’t find you on Google or Maps, or they find old details',
      'You have few recent reviews and no routine for asking',
    ],
    notFor:
      'Online-only businesses, or a virtual office used only to appear in a neighbourhood. Google’s guidelines don’t allow either, so I check eligibility first.',
    steps: [
      {
        title: 'Eligibility first',
        body: 'Google profiles are for businesses that make in-person contact with customers. Service-area businesses, like cleaners and trades, hide their address and show the area they serve.',
      },
      {
        title: 'A snapshot before anything changes',
        body: 'Your profile, listings and reviews as a customer sees them today, so you can compare afterwards.',
      },
      {
        title: 'Set up or clean up the profile',
        body: 'The right category, your services, hours, service area, real photos, and your contact or booking link.',
      },
      {
        title: 'Make the other listings match',
        body: 'Apple Maps, Bing and Facebook show the same name, number, hours and website. The exact list is named in your scope.',
      },
      {
        title: 'A review routine you can keep',
        body: 'Your review link, a QR review card, one request message for every customer after each job, and reply templates.',
      },
      {
        title: 'Website fixes, in priority order',
        body: 'If your website holds the profile back (an old phone number, no page for a service you list), you get the fixes in priority order. Doing them is quoted on its own or as part of a website package.',
      },
    ],
    asides: [
      // SEO audit, 20 Dec 2026: review management gets its own heading and anchor (#review-management), so Services,
      // Pricing, the reviews guide and the industry pages can link straight to it. Not #reviews: that is the Reviews
      // entry in this page's service list, where /services/#reviews forwards. Every point is from this page's steps,
      // limits and handover; no review counts are promised.
      {
        id: 'review-management',
        eyebrow: 'Included in the set-up',
        title: 'Review management',
        body: 'A routine you keep after I hand over: every customer is asked the same way, and every review gets a reply.',
        items: [
          'Your own review link, and a QR review card for the counter or the job',
          'One request message for every customer after each job, and reply templates',
          'The routine on one page, so anyone on your team can follow it',
        ],
        note: 'No one can promise how many reviews you’ll get. I never buy reviews, offer rewards for them or ask only happy customers.',
      },
      {
        id: 'ai-search',
        eyebrow: 'Included in the set-up',
        title: 'AI search visibility check (AEO)',
        body: 'People now ask ChatGPT, Gemini and Perplexity to recommend a local business. I ask each one the same short list of questions a customer might ask, and record what it says about you on a dated sheet. This work is called AEO (answer engine optimization), or sometimes GEO (generative engine optimization): making sure AI answers can find accurate, public facts about your business.',
        items: [
          'Questions customers really ask, answered in plain words on your website, with FAQ and service details marked up so machines can read them',
          'The same questions each time, so a later check can be compared with this one',
          'What each assistant said, whether it linked your website, and which facts it used',
          'The fixes are the ordinary local SEO ones: accurate public details, clear pages and consistent listings',
        ],
        note: 'No one can guarantee what an AI assistant says, or that it mentions you. Answers differ between tools and from one day to the next, so this is a dated check, not a ranking.',
        // SEO audit Phase 4 (14 Nov 2026): the check in full, on its own page.
        cta: { label: 'AI search optimization, in full', href: '/services/ai-search-optimization/' },
      },
    ],
    work: [],
    sample: {
      title: 'Sample: a before-and-after snapshot',
      intro:
        'A sample with a fictional business, so you can see the format. Your snapshot uses your real details, and “after” shows what was set up, not results nobody can promise.',
      rows: [
        { check: 'Primary category', before: 'Cleaning service', after: 'House cleaning service' },
        { check: 'Service area', before: 'Not set; home address shown', after: 'North York and Scarborough; address hidden' },
        { check: 'Hours', before: 'Weekdays only, no holiday hours', after: 'Posted hours and holiday hours set' },
        { check: 'Photos', before: 'Logo only', after: 'Twelve photos of real jobs' },
        { check: 'Website link', before: 'An old social page', after: 'The website’s quote page' },
        { check: 'Apple Maps and Bing', before: 'Old phone number', after: 'Same details as Google' },
        { check: 'Reviews', before: 'No routine; last review months ago', after: 'Review link, QR card and request message in use after every job' },
      ],
    },
    limits: [
      'Google decides rankings. It says local results depend mainly on relevance, distance and prominence, and that you can’t pay for a better local ranking.',
      'Verification is done by Google and can take days or longer.',
      'I never buy reviews, offer rewards for them, or ask only happy customers. Google doesn’t allow any of these.',
    ],
    costs: 'Nothing is required. If you want printed review cards, the printer bills you directly.',
    handover:
      'You own the profile. You get the before snapshot, a list of every change, the review routine on one page and a checklist for keeping details current.',
    faqs: [
      // SEO audit, 24 Dec 2026: the price, in the words people search ("google business profile setup cost").
      {
        q: `How much does Google Business Profile setup cost?`,
        a: `${price('local-visibility')} CAD plus tax, once. It covers one eligible profile, a short named list of other listings, a review routine and a before-and-after snapshot. Google doesn’t charge for the profile itself.`,
      },
      {
        q: 'Can you guarantee I’ll show up in the top three?',
        a: 'No, and you should be wary of anyone who does. Google decides local rankings. This work fixes what you control: accurate details, real photos, and steady, genuine reviews with replies.',
      },
      {
        q: 'I work from home. Can I still have a profile?',
        a: 'Yes, if you meet customers at their location. The profile is set up as a service-area business, with your home address hidden.',
      },
      {
        q: 'Do you buy, swap or filter reviews?',
        a: 'Never. Every customer is asked the same way, and every review gets a reply, including the critical ones.',
      },
      {
        q: 'What happens after the set-up?',
        a: 'You keep the profile, the listings and the routine. If you want ongoing help, the monthly “Stay found” plan (under “Service by service” on this page) covers posts, review reminders and a short report; it is quoted separately.',
      },
      // Moved from the old /services/ page (SEO audit Phase 2, 14 Nov 2026).
      {
        q: 'Can you get us more reviews?',
        a: 'I set up a simple, honest routine for asking every customer, with a review link and QR cards. I never buy, write or swap reviews, and I don’t offer discounts for them: Google forbids any incentive, and Canada’s Competition Bureau treats fake reviews as misleading advertising.',
      },
    ],
    sources: [
      { label: 'Google: how local results are ranked', url: 'https://support.google.com/business/answer/7091?hl=en' },
      { label: 'Google: guidelines for representing your business', url: 'https://support.google.com/business/answer/3038177?hl=en' },
      { label: 'Google: AI features and your website', url: 'https://developers.google.com/search/docs/appearance/ai-features' },
    ],
    // The AI search check is part of this set-up, so its guide is listed here too.
    moreGuides: ['how-to-get-recommended-by-chatgpt'],
  },
  {
    slug: 'enquiry-follow-up',
    group: 'answered',
    short: 'Enquiry follow-up',
    name: 'Enquiry follow-up and online booking',
    card: 'Missed-call text-back, form follow-up or an online booking path: one workflow in tools you own, tested and documented.',
    // SEO audit, 20 Dec 2026: the words people search ("online booking", "missed-call text-back") first, and the price.
    title: 'Online Booking & Missed-Call Text-Back, Toronto',
    description: `Online booking, missed-call text-back and quick replies for Toronto small businesses. ${price('website-enquiry')} CAD with a new website, or added to the site you have.`,
    eyebrow: 'Enquiry follow-up and booking',
    h1: 'Enquiry follow-up and online booking for Toronto businesses',
    lines: ['Enquiry follow-up and online booking', 'for Toronto businesses'],
    lead: 'For small businesses that miss calls or messages while they work: missed-call text-back, form follow-up, alerts or an online booking path. One workflow, agreed in writing, set up in tools you own, tested with sample data, and written down so you can pause or change it.',
    packages: ['website-enquiry'],
    forWho: [
      'Calls ring out while you are on a job, and some of those people call someone else',
      'Enquiries arrive by form, email, text and social messages, and some get answered late',
      'People can only book by phone, or forget appointments',
      'You run a salon, spa or other appointment business and want online booking set up with the tool you already use',
    ],
    notFor: 'Custom CRMs, client portals or chatbots. A chatbot needs maintained answers, testing and a way to reach a person; reliable replies come first.',
    steps: [
      {
        title: 'Map how enquiries arrive today',
        body: 'Phone, forms, email and messages: who answers, how long it takes, and where things get lost.',
      },
      {
        title: 'Agree one workflow in writing',
        body: 'For example: every web enquiry gets an instant reply and lands in one list, with a reminder before anyone waits too long. Or missed-call text-back on your business number.',
      },
      {
        title: 'Connect your booking tool',
        body: 'Your booking or quote link on the website and Google profile, with reminders before each appointment.',
      },
      {
        title: 'Test with sample data',
        body: 'Every step, including what happens when a step fails, so a silent failure doesn’t go unnoticed.',
      },
      {
        title: 'Hand over and stay in control',
        body: 'A diagram of the workflow, the test results, what to check each week, and how to pause it.',
      },
    ],
    asides: [
      // SEO audit, 20 Dec 2026: online booking gets its own heading and anchor (#online-booking), linked from Services,
      // Pricing and the industry pages. Every point is from this page's steps, tests and questions.
      {
        id: 'online-booking',
        eyebrow: 'Included in Website + Booking',
        title: 'Online booking',
        body: 'Customers can book, or ask for a time, without calling you. I connect the booking tool you already pay for where it can do the job; if it can’t, I recommend one and list its cost before you decide.',
        items: [
          'Your booking link on the website and on your Google Business Profile',
          'Reminders before each appointment, sent by your booking tool',
          'Tested with sample bookings before launch, including one that is started but not finished',
        ],
        note: 'A booking request is not a booking. The page says “request” until your booking tool, or you, confirm the appointment.',
      },
      {
        id: 'options',
        eyebrow: 'Scoped options',
        title: 'Start with one workflow',
        body: 'Each option is small enough to test properly. One workflow and one booking integration are included in Website + Booking; a second is quoted separately.',
        items: [
          'Missed-call text-back: a caller who rings out gets a text from your business number, marked as automatic, with what happens next',
          'Form follow-up: every website enquiry gets an instant reply and lands in one list you check',
          'Alerts: you get an alert when an enquiry has waited too long, or when a step fails',
          'Online booking set-up: your booking or quote link on the website and Google profile, with reminders before each appointment',
        ],
      },
    ],
    // "Cut": the quote request on Krish Consultancy (a request, not a booked trip) and Samp's booking request path.
    work: ['krish-consultancy', 'samp-hair-spa'],
    demo: true,
    proof: true,
    testLog: {
      id: 'test-log',
      badge: 'Sample, fictional test log',
      cols: ['Test', 'What should happen', 'Result'],
      title: 'Sample: the test log you get at handover',
      intro:
        'A sample with a fictional business, so you can see the format. Your log records the same kinds of tests on your real set-up, with sample data, including what happens when a step fails.',
      rows: [
        { check: 'A quote request is sent from the website form', before: 'The customer sees a confirmation; the enquiry appears in the list as New', after: 'Passed' },
        { check: 'The text provider can’t be reached', before: 'No silent failure: the owner gets an email alert and the enquiry is marked “Needs a call”', after: 'Passed: handed to the owner' },
        { check: 'The booking link is opened but not finished', before: 'The status stays Request, never Booked', after: 'Passed' },
        { check: 'The booking tool confirms an appointment', before: 'The status changes to Booked only after the booking tool confirms', after: 'Passed' },
        { check: 'The owner pauses the workflow', before: 'No automatic messages go out; the form still delivers', after: 'Passed' },
      ],
    },
    checklist: {
      title: 'When something fails',
      intro: 'Every workflow is built to fail in the open, the same way the forms on this site do.',
      items: [
        'If a form can’t deliver, the visitor is told and keeps what they typed, with another way to reach you',
        'An automatic reply says it is automatic and never pretends to be a person or promises a time you can’t keep',
        'A booking request says it is a request until your booking tool confirms it',
        'Follow-ups go only to people who contacted you, with their consent recorded (Canada’s anti-spam law)',
        'A short weekly checklist helps you notice if enquiries stop arriving',
      ],
    },
    limits: [
      'One booking integration and one workflow are included; a second is quoted separately.',
      'Your team still answers the enquiries; the workflow sends the first reply and reminds you before one is forgotten.',
      'Tools that offer no supported way to connect can’t be connected; I say so in the scope.',
    ],
    costs:
      'Your booking tool’s subscription, if it charges, and phone number and text-message usage if the workflow sends texts. These are billed to you by the provider at their rates, and listed in your scope before you decide.',
    handover: 'A diagram of the workflow, the test results with sample data, what to check each week, and how to pause or change it.',
    faqs: [
      {
        q: 'Do I have to change the tools I use?',
        a: 'No. I connect what you already pay for where it can do the job. If it can’t, I recommend an option and list its cost before you decide.',
      },
      {
        q: 'Will customers know a reply is automatic?',
        a: 'Yes. Automatic messages say who they are from and what happens next, and never pretend to be you typing.',
      },
      {
        q: 'Is a booking request the same as a booking?',
        a: 'No. A request form says it is a request. Only your booking tool, or you, confirms an appointment.',
      },
      {
        q: 'Can I start with just the enquiry part on my current website?',
        a: 'Yes. Start with the free check of your enquiry path; adding a workflow to a website that already works is quoted on its own.',
      },
      // Moved from the old /services/ page (SEO audit Phase 2, 14 Nov 2026).
      {
        q: 'Do you use AI tools?',
        a: 'Yes, for some drafting, design exploration and coding. I review and test everything myself, and I do not paste your private customer information into AI tools without your agreement.',
      },
      // Sourced fact (GEO follow-up, 13 Dec 2026): one checked official source per service page.
      {
        q: 'Can a follow-up message break Canada’s anti-spam law?',
        a: 'It can, if it goes further than the person agreed to. The CRTC says an inquiry gives implied consent to receive commercial messages for six months, and the maximum penalty is $10 million per violation for a business. So every follow-up I set up goes only to people who contacted you, with their consent recorded.',
      },
    ],
    sources: [{ label: 'CRTC: frequently asked questions about Canada’s anti-spam legislation', url: 'https://crtc.gc.ca/eng/com500/faq500.htm' }],
  },
];

/**
 * More service pages (SEO audit Phase 4, 14 Nov 2026; Mann chose these two): Website Care and AI search
 * optimization, each a search people make ("website maintenance toronto small business", "ai search optimization
 * toronto"). Same template as the three above, but not one of the three main services: they don't appear in the
 * service lists, the menu or the finder, carry no "Service by service" details, and end with the free check.
 * They sell existing packages only (Website Care; the AI search check is part of Google Listing Setup; the website
 * redesign page, added 16 Nov 2026, is the Website package or Website Fix).
 */
export const moreServicePages: ServicePage[] = [
  {
    slug: 'website-care',
    group: 'booked',
    short: 'Website care',
    name: 'Website care and maintenance',
    card: 'A monthly test of your enquiry form and booking link, up to 30 minutes of small edits, and a note of what changed.',
    title: 'Small Business Website Maintenance in Toronto',
    description:
      'Website Care, $149 a month: a monthly test enquiry through your form, your booking link checked, up to 30 minutes of edits and a note. Stop any month.',
    eyebrow: 'Website maintenance',
    h1: 'Website maintenance for Toronto small businesses',
    lines: ['Website maintenance', 'for Toronto small businesses'],
    lead: 'For small businesses in Toronto and the GTA that want their website and enquiry form kept working without having to think about it. Every month: a test enquiry through your form, your booking link checked end to end, up to 30 minutes of small edits and a short note. Stop any month.',
    packages: ['care'],
    forWho: [
      'Your website works on launch day, and you want to know it still works next month',
      'A form that quietly stops sending, or a missed renewal, would cost you customers',
      'You’d rather send an email than log in to change your hours, prices or photos',
    ],
    notFor: 'New pages, new features or a redesign: those are quoted as projects before any work starts.',
    steps: [
      {
        title: 'A test enquiry, every month',
        body: 'I send a test through your enquiry form and check it reaches you, with the reply the customer sees. Text-back too, if you have it.',
      },
      {
        title: 'Your booking link, end to end',
        body: 'Opened and followed the way a customer would, to check it still leads somewhere that takes the booking.',
      },
      {
        title: 'Small edits, on request',
        body: 'Up to 30 minutes a month of text, photo, hours and price changes. You email what you need.',
      },
      {
        title: 'Updates and renewals',
        body: 'Updates where your site needs them, and reminders before a renewal date. If something breaks, I tell you what happened and fix it, or quote the fix first.',
      },
      {
        title: 'A short note',
        body: 'What was checked, what changed, and anything that needs your decision, added to a change log you can read.',
      },
    ],
    work: [],
    sample: {
      title: 'Sample: a monthly care note',
      cols: ['Check', 'What was done', 'Result'],
      intro: 'A sample with a fictional business, so you can see the format. Your note covers your real site, dated, every month.',
      rows: [
        { check: 'Test enquiry', before: 'Sent through the quote form', after: 'Reached the inbox; the customer’s confirmation arrived' },
        { check: 'Booking link', before: 'Opened from the website and the Google profile', after: 'Both lead to the booking page' },
        { check: 'Edits', before: 'Holiday hours added, one price changed', after: 'Done, about 15 minutes' },
        { check: 'Updates', before: 'Checked the site for needed updates', after: 'None needed this month' },
        { check: 'Your decision', before: 'The domain renews next month', after: 'Reminder sent; your registrar bills you' },
      ],
    },
    limits: [
      'Up to 30 minutes of small edits a month. New pages or larger changes are quoted before any work starts.',
      'No emergency or after-hours support unless agreed in writing.',
      'I check and fix what I have access to. The access stays in your name: I use a user login, not ownership.',
    ],
    costs: 'Domain, hosting and tool subscriptions stay billed to you directly by each provider.',
    handover:
      'Stop any month: you keep the site, the change log and every login, and my access is removed.',
    faqs: [
      {
        q: 'Do I need Website Care after a new website?',
        a: 'No. Every website I build is handed over with every login in your name and a short editing guide, so you can look after it yourself. Website Care is for owners who would rather not.',
      },
      {
        q: 'What counts as a small edit?',
        a: 'Text, photos, opening hours and prices, up to 30 minutes a month. New pages, new features or a redesign are quoted before any work starts.',
      },
      {
        q: 'What happens if something breaks?',
        a: 'I tell you what happened and fix it, or quote the fix first if it is more than a small repair. The monthly test is there so you hear about a broken form from me, not from a lost customer.',
      },
      {
        q: 'How much does website maintenance cost?',
        a: 'Website Care is $149 a month, in Canadian dollars plus tax. Your domain, hosting and any tool subscriptions stay billed to you directly by each provider.',
      },
      // Sourced fact (GEO follow-up, 13 Dec 2026): one checked official source per service page.
      {
        q: 'Why do website updates matter?',
        a: 'Attackers look for known flaws in software that hasn’t been updated. Canada’s Cyber Centre advises small organizations to apply updates as soon as they are available, and cites a survey finding that patching could have prevented 57% of breaches. Website Care includes updates where your site needs them.',
      },
    ],
    sources: [{ label: 'Canadian Centre for Cyber Security: automatically patch operating systems and applications', url: 'https://www.cyber.gc.ca/en/guidance/automatically-patch-operating-systems-and-applications' }],
  },
  {
    slug: 'ai-search-optimization',
    group: 'found',
    short: 'AI search',
    name: 'AI search optimization (AEO and GEO)',
    card: 'What ChatGPT, Gemini and Perplexity say about your business, checked on a dated sheet, and the public facts they draw on fixed.',
    // SEO audit, 1 Dec 2026: "ChatGPT" leads the title and the H1 (the page ranked 41.5 for "chatgpt optimization toronto").
    title: 'ChatGPT & AI Search Optimization in Toronto',
    // "Cut" (21 Dec 2026): AEO, GEO & SEO work is quoted by scope after a search review; the AI answers check itself stays
    // part of Google Listing Setup.
    description:
      'See what ChatGPT, Gemini, Perplexity and Google say about your business, then fix what they draw on. Quoted by scope after a search review.',
    eyebrow: 'AI search visibility',
    h1: 'ChatGPT and AI search optimization for Toronto businesses',
    lines: ['ChatGPT and AI search optimization', 'for Toronto businesses'],
    lead: 'People now ask ChatGPT, Gemini and Perplexity to recommend a local business. I check what each one says about yours, record it on a dated sheet, and fix the public facts they draw on in your Google Business Profile and listings. The work is quoted by scope after a search review. The AI answers check is also part of Google Listing Setup, because the listing fixes are ordinary local SEO done carefully.',
    packages: ['local-visibility'],
    forWho: [
      'People ask an AI assistant for a business like yours, and you don’t know what it says',
      'An assistant has your hours, prices, area or phone number wrong',
      'You want accurate, matching facts about your business everywhere they are published',
    ],
    notFor:
      'Anyone looking for a promised mention or position in AI answers. No one can promise what an AI assistant says, so I show the evidence instead.',
    steps: [
      {
        title: 'The same questions, every time',
        body: 'A short list of questions a customer might ask, put to ChatGPT, Gemini and Perplexity, so a later check can be compared with this one.',
      },
      {
        title: 'A dated record',
        body: 'What each assistant said, whether it linked your website, and which facts it used, on a dated sheet you keep.',
      },
      {
        title: 'Fix the public facts',
        body: 'Your Google Business Profile, Apple Maps, Bing and Facebook made consistent: the same name, number, hours and website.',
      },
      {
        title: 'Website fixes, in priority order',
        body: 'The questions customers really ask, answered in plain words on your website, with your details and FAQs marked up so machines can read them. Doing them is quoted on its own or as part of a website package.',
      },
      {
        title: 'Check again',
        body: 'The same questions asked again later, so you can see what changed, and what didn’t.',
      },
    ],
    work: [],
    sample: {
      title: 'Sample: an AI answers check',
      badge: 'Sample, fictional business',
      cols: ['Question', 'Assistant', 'What it said'],
      intro: 'A sample with a fictional cleaning business, so you can see the format. Your sheet uses your business and the questions your customers ask, dated.',
      rows: [
        { check: 'Who cleans condos in North York and shows prices?', before: 'ChatGPT', after: 'Named two other businesses; the sample business wasn’t mentioned' },
        { check: 'Is the sample business open on Sundays?', before: 'Gemini', after: 'Said yes; its posted hours say closed. A fact to fix at the source' },
        { check: 'House cleaner in Scarborough with good reviews?', before: 'Perplexity', after: 'Mentioned the sample business and linked its website' },
      ],
    },
    limits: [
      'No one can guarantee what an AI assistant says, or that it mentions you. Answers differ between tools and from one day to the next.',
      'Google says its AI features need no special markup: the fixes are accurate public details, clear pages and consistent listings.',
      'The sheet is a record of what each assistant said on the day, not a ranking.',
    ],
    costs: 'Nothing is required beyond what Google Listing Setup lists. If you want printed review cards, the printer bills you directly.',
    handover:
      'You keep the dated sheet (the questions, each answer, whether it linked your website and which facts it used) and the list of fixes made, so you can repeat the check yourself.',
    faqs: [
      {
        q: 'Is AI search optimization different from local SEO?',
        a: 'Mostly not. AI assistants describe a local business from public facts: its Google Business Profile, its listings, its reviews and its website. Getting those facts right and consistent is local SEO done carefully, plus a dated record of what each assistant says.',
      },
      {
        q: 'Which AI assistants do you check?',
        a: 'ChatGPT, Gemini and Perplexity, with the same questions each time. Google’s AI Overviews draw on Google Search itself, so accurate Google details and clear pages matter there too.',
      },
      {
        q: 'Is this a separate package?',
        a: 'The AI answers check is part of Google Listing Setup ($650), together with your Google Business Profile and listings. Search work beyond that (website pages, structured data, a wider SEO review) is quoted by scope after a search review, in writing, before any work starts.',
      },
      {
        q: 'How often should the check be repeated?',
        a: 'Answers change between tools and from day to day, so one answer means little. The set-up includes the check before and after the changes; after that, you can repeat the same questions yourself every month or two with the dated sheet and compare.',
      },
    ],
    sources: [
      { label: 'Google: AI features and your website', url: 'https://developers.google.com/search/docs/appearance/ai-features' },
      { label: 'Google: how local results are ranked', url: 'https://support.google.com/business/answer/7091?hl=en' },
    ],
  },
  {
    // Competitor gap work (16 Nov 2026; "website redesign toronto"). Sells existing packages only: the Website package for a
    // redesign of up to five pages, Website Fix when one problem is the issue. Prices come from src/data/packages.ts.
    // No case study is shown: both projects are new builds, not redesigns.
    // TODO(Mann): if you set up redirects from old page addresses during a redesign, say so in a step or FAQ here.
    slug: 'website-redesign',
    group: 'booked',
    short: 'Website redesign',
    name: 'Website redesign',
    card: 'A dated or hard-to-use website rebuilt as up to five clear pages, with one tested enquiry path, on the domain you already own.',
    title: 'Website Redesign in Toronto',
    description: `Website redesign for Toronto small businesses: up to five pages rebuilt for phones for ${price('website-launch')} CAD, or one problem fixed for ${price('website-fix')}.`,
    eyebrow: 'Website redesign',
    h1: 'Website redesign for Toronto small businesses',
    lines: ['Website redesign', 'for Toronto small businesses'],
    lead: 'For small businesses in Toronto and the GTA whose website is dated, slow or hard to use on a phone. I rebuild it as up to five clear pages with one tested enquiry path, on the domain you already own, for a published price. If most of your site works, I say so and quote a repair instead.',
    packages: ['website-launch', 'website-fix'],
    forWho: [
      'Your website looks dated, or is hard to read and use on a phone',
      'Customers can’t easily find your services, your area, your prices or how to book',
      'You can’t update the site yourself, or don’t know who has the logins',
    ],
    notFor: 'Online stores, member logins, or sites that need dozens of pages or custom software. If only one thing is broken, a Website Fix costs less.',
    steps: [
      {
        title: 'The free check first',
        body: 'I look at your current site the way a customer would, on a phone and a laptop, and send a short written list of what fails today, most important first.',
      },
      {
        title: 'Redesign or repair',
        body: `If one problem is costing you customers, a Website Fix (${price('website-fix')}) solves it and leaves the rest alone. If the site needs rebuilding, the Website package (${price('website-launch')}) covers up to five pages. You decide with a written scope in hand.`,
      },
      {
        title: 'Keep what still works',
        body: 'Your domain stays, and so do the words and photos that still earn their place, edited for clarity. Every page is rebuilt for phones first, with click-to-call and one clear next step.',
      },
      {
        title: 'Test before the switch',
        body: 'The new enquiry path is tested end to end and the layout checked at phone and laptop widths before the new site replaces the old one.',
      },
      {
        title: 'Launch and hand over',
        body: 'The new site goes live on the domain you already own, with page titles, descriptions, a sitemap and Search Console in your name, plus every login and a short editing guide.',
      },
    ],
    work: [],
    checklist: {
      title: 'Redesign or repair: how to tell',
      intro: 'The free check answers this for your site. These are the usual signs.',
      items: [
        'A repair is enough when one thing fails: a form that doesn’t reach you, a booking button customers can’t find, an outdated menu or a slow page',
        'A redesign makes sense when several pages are hard to use on a phone, or the site doesn’t say what you do, where you work and how to book',
        'A redesign also makes sense when no one can edit the site, or the logins aren’t in your name',
        'Either way, the written scope says what changes, what stays and the price before any work starts',
      ],
    },
    limits: [
      'Google decides rankings and traffic, before and after a redesign, so I don’t promise either.',
      'You supply the facts and photos; I edit your existing text for clarity rather than write everything from scratch.',
      'Two rounds of revisions are included; more are quoted before they start.',
    ],
    costs:
      'Your domain name stays with your registrar, billed yearly. Hosting and email at your domain are billed by those providers if they charge. Each is named in your scope before you decide.',
    handover: 'A login list, a short “how to edit” guide, the form test results and a list of anything you still need to do.',
    faqs: [
      {
        q: 'How much does a website redesign cost?',
        a: `A redesign of up to five pages is the Website package: ${price('website-launch')} CAD plus tax, paid half at kickoff and half once the agreed launch checks pass. If only one thing on your site needs fixing, a Website Fix is ${price('website-fix')}, by size. Domain, hosting and tool subscriptions are billed to you directly by each provider.`,
      },
      {
        q: 'Do I need a redesign, or just a fix?',
        a: 'Start with the free check: it shows what fails today. If one problem is costing you customers, a fix costs less and I’ll say so. If several pages are hard to use on a phone, or no one can edit the site, I quote a redesign instead, and you decide.',
      },
      {
        q: 'Can I keep my domain and my content?',
        a: 'Yes. The new site goes live on the domain you already own. Text and photos that still work are kept and edited for clarity; writing everything from scratch is quoted separately.',
      },
      {
        q: 'Who owns the redesigned website?',
        a: 'You do. The domain, hosting and every account are in your name, and you get every login at handover. If we stop working together, you keep everything and my access is removed.',
      },
      // Sourced fact (GEO follow-up, 13 Dec 2026): one checked official source per service page.
      {
        q: 'Does a site that’s hard to use on a phone hurt me on Google?',
        a: 'It can. Google uses the mobile version of a site’s content for indexing and ranking, which it calls mobile-first indexing. That’s why every redesign is built for phones first and checked at phone and laptop widths before launch.',
      },
    ],
    sources: [{ label: 'Google: mobile site and mobile-first indexing best practices', url: 'https://developers.google.com/search/docs/crawling-indexing/mobile/mobile-sites-mobile-first-indexing' }],
  },
];

/**
 * "Cut" (21 Dec 2026): the AI Receptionist pilot. Preview builds only (src/lib/published.ts → showDrafts): never built,
 * listed in the sitemap or marked up as an offer in a release build, where its row links to the brief instead
 * (src/data/offer.ts → offerHref). Nothing here claims a client, a result or a price: it is a pilot, quoted by scope.
 */
export const pilotServicePages: ServicePage[] = [
  {
    slug: 'ai-receptionist',
    group: 'answered',
    short: 'AI receptionist',
    name: 'AI Receptionist (pilot)',
    card: 'A pilot: an assistant that answers the calls you miss, says it is automated, and sends you a short summary.',
    title: 'AI Receptionist Pilot for Toronto Businesses',
    description:
      'A pilot for Toronto service businesses: an AI receptionist that answers missed calls, says it is automated and sends you a summary. Quoted by scope.',
    eyebrow: 'AI receptionist, pilot',
    h1: 'AI receptionist pilot for Toronto service businesses',
    lines: ['AI receptionist pilot', 'for Toronto service businesses'],
    lead: 'A small pilot for owner-run businesses that miss calls while they work: when you can’t pick up, an assistant answers, says it is automated, takes the caller’s name, what they need and a good time to call back, and sends you a short summary. You approve every word it says before it answers anyone.',
    packages: [],
    pilot: true,
    forWho: [
      'Calls ring out while you are with a customer, and some callers don’t leave a voicemail',
      'Most calls are the same few questions: are you open, do you cover my area, can I book',
      'You want to try it on a small scale, with a way to switch it off, before deciding anything',
    ],
    notFor:
      'Anyone who wants an assistant to quote prices, promise times or confirm bookings on its own. In the pilot it takes messages; you or your booking tool confirm.',
    steps: [
      {
        title: 'Write down what callers ask',
        body: 'Your real questions and answers, your hours and area, and what the assistant must never say.',
      },
      {
        title: 'You approve the script',
        body: 'The greeting says it is an automated assistant. You read and approve every answer before it goes live.',
      },
      {
        title: 'Test with sample calls',
        body: 'Calls that go well, calls it can’t answer, and calls that drop, so you see what each one sends you.',
      },
      {
        title: 'A short pilot, then a decision',
        body: 'It runs on missed calls only, for an agreed time. Then you keep it, change it or switch it off.',
      },
    ],
    work: [],
    limits: [
      'A pilot: it is new, it can misunderstand a caller, and it takes messages rather than making decisions.',
      'It tells callers it is automated, and it never says it is you or a member of your staff.',
      'Call handling, recording and messages follow the phone service’s terms and Canadian privacy law; what it keeps, and for how long, is agreed in writing first.',
    ],
    costs: 'The phone and AI services bill you directly, at their published rates, in your name. Their costs are listed before you decide.',
    handover:
      'You keep the approved script, the test calls, the accounts in your name, and a one-page note on how to change an answer or switch it off.',
    faqs: [
      {
        q: 'Will callers know it isn’t a person?',
        a: 'Yes. The greeting says it is an automated assistant for your business, every time.',
      },
      {
        q: 'Can it book appointments?',
        a: 'Not in the pilot. It takes the caller’s request and sends it to you; you or your booking tool confirm the time. A request is not a booking.',
      },
      {
        q: 'What does the pilot cost?',
        a: 'It is quoted by scope after a short brief: how many calls you miss, what callers ask and which phone service you use. The written quote lists every outside cost.',
      },
    ],
  },
];

export const servicePageBySlug = (slug: string) => servicePages.find((p) => p.slug === slug);
export const servicePageForGroup = (group: GroupId) => servicePages.find((p) => p.group === group);

/**
 * Where a single service is described in full (SEO audit Phase 2, 14 Nov 2026): on its area's service page
 * ("Service by service", e.g. /services/enquiry-follow-up/#booking), or on /services/ for the add-ons
 * (#print-design, #social-content, #brand-content). Old /services/#id links forward here (services.astro).
 */
export function serviceHref(id: string): string {
  const s = serviceById(id);
  const page = s ? servicePageForGroup(s.group) : undefined;
  return page ? `/services/${page.slug}/#${id}` : `/services/#${id}`;
}
