/** What the bricks can make (docs/47-sharp.md), and where the camera stands to see it. A name here is one of the list, or
 *  the words themselves ('$1,950', 'HELLO'). The live scene and the still pictures both read this. */
import type { V3 } from './gl';
import { lin } from './gl';
import { CREAM, LIME } from './kit';
import * as S from './shapes';

export type Tone = 'ink' | 'lime' | 'cream';
/** The three rooms: the ground's colour, how dark the room is, how deep its shadows are. */
export const rooms: Record<Tone, { bg: V3; dark: number; shadow: number }> = {
  ink: { bg: lin('#0b0b0a'), dark: 1, shadow: 0.55 },
  lime: { bg: lin('#d4f84a'), dark: 0, shadow: 0.5 },
  cream: { bg: lin('#f2f1ec'), dark: 0, shadow: 0.46 },
};
/** Which way the camera looks (radians round to the left, and down) and from how far. It then frames the shape itself. */
export interface Cam { yaw: number; pitch: number; far: number }
export interface Scene {
  shape: S.Shape;
  cam: Cam;
  /** On a tall window, if it stands somewhere else there. */
  tallCam?: Cam;
  /** The letters turn round by themselves, one after another, this often (seconds). */
  act?: number;
  /** Stands on the floor, and throws a shadow there. */
  floor?: boolean;
  /** Holds a picture: the page's own image takes over once the bricks have built it. */
  picture?: boolean;
}
const BLACK = lin('#121211');
/** Letters by room: the ones that stand out, and the Λ's. */
const ink: Record<Tone, [V3, V3]> = { ink: [CREAM, LIME], lime: [BLACK, CREAM], cream: [BLACK, LIME] };
/** A picture's shape on a wide window and on a tall one (tools/pieces/pics.mjs cuts them to match). */
export const RATIO = { site: { wide: 1440 / 893, tall: 3 / 4 } };
const site = (n: keyof typeof S.PIC): Scene => ({ shape: S.wall(S.PIC[n], (tall) => (tall ? RATIO.site.tall : RATIO.site.wide)), cam: { yaw: 0, pitch: 0, far: 15 }, picture: true });
/** Three real screens, square to the page, and Mann: a wall that stands on the floor. */
const pictures: Record<string, Scene> = {
  krish: site('krish'),
  nest: site('nest'),
  samp: site('samp'),
  face: { shape: S.wall(S.PIC.face, () => 1), cam: { yaw: -0.34, pitch: 0.2, far: 15 }, floor: true },
};

const made = new Map<string, Scene>();
export function sceneBy(name: string, tone: Tone): Scene {
  if (pictures[name]) return pictures[name];
  const id = `${name}@${tone}`;
  let s = made.get(id);
  if (!s) {
    const [c, l] = ink[tone];
    s = name === 'name'
      ? { shape: S.name(c, l), cam: { yaw: 0.2, pitch: 0.73, far: 17.5 }, tallCam: { yaw: 0.2, pitch: 0.86, far: 19 }, act: 11, floor: true }
      : { shape: S.sign(name, c), cam: { yaw: 0.2, pitch: 0.5, far: 17 }, act: 11, floor: true };
    if (made.size > 60) made.clear();
    made.set(id, s);
  }
  return s;
}
export const isPicture = (name: string): boolean => !!pictures[name]?.picture;
export { fileName } from './names';
/** A shape's clock when its still is taken, in seconds; the live scene starts there, so nothing jumps. */
export const STILL = 0.4;
/** The bricks' own answer to "is this a tall window?", the same as the page's (max-aspect-ratio: 1/1). */
export const isTall = (w: number, h: number): boolean => w <= h;
