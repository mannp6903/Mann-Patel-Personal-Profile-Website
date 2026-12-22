/** What can change on the street from one frame to the next, and the moods of the night. Small and drawing nothing, so a
 *  page can hold it without the engine (world.ts), which loads only where it will run (docs/45-the-street.md). */
import { lerp, lin, mix3, type V3 } from './gl';

export type Group = 'sky' | 'sun' | 'street' | 'roof' | 'krish' | 'nest' | 'samp' | 'studio' | 'yours';
export const GROUPS: Group[] = ['sky', 'sun', 'street', 'roof', 'krish', 'nest', 'samp', 'studio', 'yours'];

export interface Mood {
  top: V3; mid: V3; hor: V3; fog: V3; sky: V3; sun: V3; street: V3; haze: V3; snow: V3;
  fogD: number; stars: number; sunK: number; cloud: number; exp: number; windows: number; bloom: number;
  /** How much the shops' and the sign's own light counts. */
  lit: number;
}
const m = (o: Mood) => o;
export const MOODS = {
  night: m({ top: lin('#070d26'), mid: lin('#122256'), hor: lin('#2d3f86'), fog: lin('#1b2b63'), sky: [0.062, 0.108, 0.27], sun: [0, 0, 0], street: [1, 0.6, 0.27], haze: lin('#22367a'), snow: [0.5, 0.62, 1], fogD: 0.0105, stars: 1, sunK: 0, cloud: 0.55, exp: 1.25, windows: 1, bloom: 0.62, lit: 1 }),
  late: m({ top: lin('#060a1e'), mid: lin('#0f1b48'), hor: lin('#2a2f72'), fog: lin('#171f4c'), sky: [0.05, 0.08, 0.22], sun: [0, 0, 0], street: [1, 0.6, 0.27], haze: lin('#1f2a66'), snow: [0.5, 0.6, 1], fogD: 0.0105, stars: 1, sunK: 0, cloud: 0.5, exp: 1.28, windows: 0.75, bloom: 0.62, lit: 1 }),
  early: m({ top: lin('#101a47'), mid: lin('#3a3a80'), hor: lin('#c27a86'), fog: lin('#4b4684'), sky: [0.12, 0.13, 0.27], sun: [0.05, 0.022, 0.014], street: [0.9, 0.54, 0.25], haze: lin('#4d4a8c'), snow: [0.75, 0.72, 0.95], fogD: 0.0105, stars: 0.35, sunK: 0.25, cloud: 0.8, exp: 1.2, windows: 0.6, bloom: 0.58, lit: 0.9 }),
  dawn: m({ top: lin('#4f79c4'), mid: [1.05, 0.52, 0.42], hor: [1.75, 1.02, 0.46], fog: [1.3, 0.72, 0.4], sky: [0.36, 0.38, 0.52], sun: [1.75, 1.0, 0.5], street: [0.12, 0.07, 0.03], haze: lin('#b583a8'), snow: [1, 0.93, 0.88], fogD: 0.0092, stars: 0, sunK: 1.25, cloud: 1, exp: 0.95, windows: 0.18, bloom: 0.5, lit: 0.5 }),
} as const;
export type MoodName = keyof typeof MOODS;
export function mixMood(a: Mood, b: Mood, t: number): Mood {
  if (t <= 0) return a;
  if (t >= 1) return b;
  const o = {} as Record<string, unknown>;
  for (const k of Object.keys(a) as (keyof Mood)[]) {
    const x = a[k], y = b[k];
    o[k] = typeof x === 'number' ? lerp(x, y as number, t) : mix3(x as V3, y as V3, t);
  }
  return o as unknown as Mood;
}

/** Everything that can change from one frame to the next. */
export interface Look {
  eye: V3; aim: V3; fov: number; shift: [number, number];
  mood: Mood;
  power: Record<Exclude<Group, 'sky' | 'sun' | 'street'>, number>;
  letters: number[];
  tint: V3; neon: V3; neonOn: number;
  walkX: number; walkYaw: number; walkY: number; gaze: number;
  tramX: number;
  door: number; flip: number; lease: number;
  /** Which of the five things on the plinths is being talked about (-1: none). */
  thing: number;
  scroll: { krish: number; nest: number; samp: number };
  burst: number;
  tilt: number; fade: number; wind: number;
}
export const WARM: Record<Exclude<Group, 'sky' | 'sun' | 'street'>, V3> = {
  roof: [0.9, 0.97, 0.62], krish: [1, 0.7, 0.36], nest: [1, 0.8, 0.54], samp: [1, 0.56, 0.62], studio: [1, 0.79, 0.55], yours: [1, 0.72, 0.42],
};
export function restLook(): Look {
  return {
    eye: [6, -20, 3], aim: [6, 0, 8], fov: 40, shift: [0, 0], mood: MOODS.night,
    power: { roof: 1, krish: 1, nest: 1, samp: 1, studio: 1, yours: 0 }, letters: Array(9).fill(1),
    tint: [0.72, 0.74, 0.8], neon: lin('#ff6a4d'), neonOn: 0, walkX: 13.6, walkYaw: 0, walkY: -2, gaze: 0, tramX: 90, door: 0, flip: 0, lease: 1, thing: -1,
    scroll: { krish: 0, nest: 0, samp: 0 }, burst: -1, tilt: 1, fade: 1, wind: 0,
  };
}
