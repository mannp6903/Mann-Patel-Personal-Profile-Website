/**
 * FAQs. `confirm` marks an answer that states something about how Mann works
 * which he has not confirmed yet. The production build refuses to render it.
 *
 * SEO audit Phase 2 (14 Nov 2026): the long /services/ page used to list fifteen questions. Each now lives in
 * one place (docs/seo/PLAN.md, "/services/ inventory"): these are the home page's questions (since 22 Nov 2026,
 * upgrade report R1.1, Home shows the first three: order matters);
 * `overviewFaqs` is the question on /services/; questions about one service moved to that service page
 * (src/data/service-pages.ts); questions already answered on /pricing/ or a service page were not repeated.
 */
export interface Faq {
  q: string;
  a: string;
  confirm?: string;
}

export const faqs: Faq[] = [
  // Round 12 "Plain" (10 Dec 2026): every answer rewritten in short, plain sentences. Same facts and prices.
  {
    q: 'What do you do for a local business?',
    a: 'I help customers find you, pick you and book you. I build websites, set up your Google listing, and connect online booking and quick replies to messages. I also check what ChatGPT and other AI tools say about you. Most people start with the free check and one service, not all of them.',
  },
  {
    q: 'How much does a website cost?',
    a: 'A website of up to five pages is $1,950. With online booking and quick replies, it is $3,350. Fixing one problem on your current site is $450 to $850. Google listing setup is $650, and care after launch is $149 a month. Prices are in Canadian dollars, plus tax. Your domain and hosting are billed to you directly.',
  },
  {
    q: 'Do I own the website and the accounts?',
    a: 'Yes. Your domain, hosting and Google listing are in your name and billed to you. At the end you get every login, written down.',
  },
  {
    q: 'Can you get my business into ChatGPT and other AI answers?',
    a: 'I can make your business easy for AI tools to find and describe correctly: the same details on Google, Apple Maps and Bing, clear service pages and real reviews. This is sometimes called GEO or AEO. I write down what each AI tool says about you, before and after. Nobody can promise what an AI tool will say, so I show you the results instead.',
  },
  {
    q: 'What do I get for $1,950?',
    a: 'Up to five pages with your text and photos (I tidy the wording), two rounds of changes, a tested contact form or booking link, basic Google setup and a handover. Writing all your text from scratch, extra pages and online booking cost extra, and I quote them in writing first.',
  },
  {
    q: 'How do payments work?',
    a: 'For a website, you pay half at the start and half when the site passes the checks we agreed in writing. Website Care is paid monthly, and you can stop any month.',
  },
];

/** The question on /services/ (the page itself answers what the services are). */
export const overviewFaqs: Faq[] = [
  {
    q: 'Where do you work?',
    // "Cut" (21 Dec 2026): the answer /services/ shows under the question, word for word (its FAQPage repeats it).
    a: 'I’m based in Scarborough, Toronto, and work with businesses across Toronto and the GTA, on a call, by email or in person.',
  },
];
