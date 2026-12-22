/**
 * Per-page sharing images (Nov 2026 audit fixes). Every page gets its own 1200 × 630 Open Graph image, made at build
 * time from its title and what its bricks build, by scripts/og-images.mjs (astro.config.mjs → `og-images`), instead of one
 * /og/default.png for all.
 *
 * Pure functions only: BaseLayout uses them for the meta tags, the build step uses them to draw the same image.
 */

/** Where a page's image lives: /og/p/<path>.jpg, e.g. /services/web-design/ → /og/p/services--web-design.jpg. */
export function ogImagePath(pathname: string): string {
  const slug =
    pathname
      .replace(/\.html$/, '')
      .replace(/^\/+|\/+$/g, '')
      .replace(/[^a-z0-9/-]/gi, '')
      .replace(/\//g, '--') || 'home';
  return `/og/p/${slug}.jpg`;
}

/**
 * The words on the card: the page's own part of its title, without the site name the wordmark already shows.
 * "How Much Does a Website Cost in Toronto? | Mann Patel" → "How Much Does a Website Cost in Toronto?"
 * "Contact Mann Patel | Web Design & Local SEO in Toronto" → "Contact Mann Patel"
 * "Web Design & Local SEO in Scarborough, Toronto | Mann Patel" (the home page) → "Web Design & Local SEO in Scarborough, Toronto"
 * "Mann Patel — Web Design & Local SEO, Scarborough & Toronto" → "Web Design & Local SEO, Scarborough & Toronto"
 */
export function ogCardTitle(pageTitle: string): string {
  const parts = pageTitle.split(/\s+\|\s+/).map((s) => s.trim()).filter(Boolean);
  const own = parts.find((s) => !/^Mann Patel\b/.test(s)) ?? parts[0] ?? '';
  const t = own.replace(/^Mann Patel\s*[—–:-]\s*/, '').trim();
  return t || pageTitle.trim();
}

/** The image's alt text (og:image:alt): what the card shows. */
export function ogAlt(pageTitle: string): string {
  return `${ogCardTitle(pageTitle)}. Mann Patel, web design and local SEO in Toronto, mannpatel.me.`;
}
