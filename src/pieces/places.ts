/** Which scene opens each page (docs/46-pieces.md). The page, the header's colour and the browser's own bar all read it. */
import { scenes, type SceneName, type Tone } from './scenes';

const exact: Record<string, SceneName> = {
  '/': 'logo',
  '/work/': 'work',
  '/work/krish-consultancy/': 'krish',
  '/work/nest-and-rest-cleaning/': 'nest',
  '/work/samp-hair-spa/': 'samp',
  '/services/': 'page',
  '/services/web-design/': 'page',
  '/services/website-redesign/': 'phone',
  '/services/website-care/': 'heart',
  '/services/enquiry-follow-up/': 'diary',
  '/services/ai-search-optimization/': 'search',
  '/services/local-visibility/': 'pin',
  '/services/ai-receptionist/': 'call',
  '/pricing/': 'price',
  '/about/': 'face',
  '/vision/': 'stairs',
  '/contact/': 'chat',
  '/contact/received/': 'tick',
  '/free-check/': 'search',
  '/privacy/': 'lock',
  '/terms/': 'terms',
  '/websites-for-cleaning-companies/': 'nest',
  '/websites-for-salons-and-spas/': 'samp',
  '/start/': 'ask',
  '/start/fit/': 'ask',
  '/start/booked/': 'tick',
  '/start/resources/': 'read',
};
const starts: [string, SceneName][] = [['/guides/', 'read'], ['/web-design-', 'city'], ['/services/', 'page']];

export function placeFor(path: string): SceneName {
  const p = path.endsWith('/') ? path : `${path}/`;
  return exact[p] ?? starts.find(([s]) => p.startsWith(s))?.[1] ?? 'lost';
}
/** The class that gives words the room's colours. */
export const roomClass: Record<Tone, 'ink' | 'lime' | 'paper'> = { ink: 'ink', lime: 'lime', cream: 'paper' };
export const roomFor = (scene: SceneName): 'ink' | 'lime' | 'paper' => roomClass[scenes[scene].tone];
export const barColour = { ink: '#0b0b0a', lime: '#d4f84a', paper: '#f2f1ec' } as const;
