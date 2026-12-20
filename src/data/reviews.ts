/**
 * Real client reviews and testimonials (SEO audit Phase 2, 14 Nov 2026). Empty until there are real ones:
 * the reviews strip (src/components/ReviewsStrip.astro) renders nothing while this list is empty.
 *
 * Rules (docs/seo/PLAN.md → RULES): only real words from real clients, with their permission to publish,
 * copied exactly. Never invented, paraphrased, bought or swapped. No Review/AggregateRating structured data
 * for Mann's own business. Add a review only with its source and date, so anyone can check it.
 *
 * SEO audit, 20 Dec 2026: each entry also records where the client is (`area`), how they agreed to be quoted
 * (`permission`) and which project it is about (`project`), so the strip can sit on the home page near the work,
 * on that project's case study, and on the service, industry, area and pricing pages. An entry without a
 * recorded permission is never shown.
 */
export interface Review {
  /** The client's words, exactly as written. */
  quote: string;
  /** Name as the client agreed to show it (for example "Priya S."). */
  name: string;
  /** The client's business, if they agreed to show it. */
  business?: string;
  /** Their area or neighbourhood, if they agreed to show it (for example "Scarborough"). */
  area?: string;
  /** Where the review was given. */
  source: 'Google review' | 'Written testimonial';
  /** When it was given (YYYY-MM-DD). */
  date: string;
  /**
   * How and when the client agreed to have these words on this site (for example "Email, 2027-01-05"). Required:
   * a review with no recorded permission is never shown.
   */
  permission: string;
  /** The case study it is about (its id in src/content/work/, for example "samp-hair-spa"), if any. */
  project?: string;
  /** A public link to the review, if there is one (for example the Google review). */
  url?: string;
}

export const reviews: Review[] = [];

/**
 * The reviews to show, newest first: only those with a quote, a name and a recorded permission, and, for a case study,
 * only the ones about that project. Pure, so the "show nothing without real data" rule is unit tested.
 */
export function reviewsToShow(list: readonly Review[], { project, limit = 3 }: { project?: string; limit?: number } = {}): Review[] {
  return list
    .filter((r) => r.quote.trim() && r.name.trim() && r.permission.trim())
    .filter((r) => project === undefined || r.project === project)
    .sort((a, b) => b.date.localeCompare(a.date))
    .slice(0, limit);
}
