/** Every page is a place on the street: which one, by its address (docs/45-the-street.md). */
import type { ShotName } from './shots';

const exact: Record<string, ShotName> = {
  '/work/': 'work',
  '/work/krish-consultancy/': 'krish',
  '/work/nest-and-rest-cleaning/': 'nest',
  '/work/samp-hair-spa/': 'samp',
  '/services/': 'studio',
  '/services/web-design/': 'thing0',
  '/services/website-redesign/': 'thing0',
  '/services/website-care/': 'thing0',
  '/services/enquiry-follow-up/': 'thing1',
  '/services/ai-search-optimization/': 'thing2',
  '/services/local-visibility/': 'thing3',
  '/services/ai-receptionist/': 'thing4',
  '/pricing/': 'prices',
  '/about/': 'who',
  '/vision/': 'roof',
  '/contact/': 'phone',
  '/contact/received/': 'phone',
  '/free-check/': 'phone',
  '/websites-for-cleaning-companies/': 'nest',
  '/websites-for-salons-and-spas/': 'samp',
  '/start/': 'prices',
  '/start/booked/': 'roof',
  '/start/fit/': 'phone',
};
export function placeFor(path: string): ShotName {
  if (exact[path]) return exact[path];
  if (path.startsWith('/web-design-')) return 'street';
  if (path.startsWith('/services/')) return 'studio';
  return 'far';
}
