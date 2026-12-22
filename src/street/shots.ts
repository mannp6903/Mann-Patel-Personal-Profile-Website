/** Where the camera stands. One list, used by Home's walk, the inner pages' openings and the still pictures
 *  (tools/street/stills.mjs), so a still is always the frame the live street would show. */
import { clamp, lerp, mix3, smooth, type V3 } from './gl';
import { MOODS, mixMood, restLook, type Look, type Mood, type MoodName } from './look';

export interface Frame {
  eye: V3;
  aim: V3;
  fov: number;
  shift?: [number, number];
}
export interface Shot {
  /** Landscape and portrait framings; the camera blends between them by the window's shape. */
  wide: Frame;
  tall: Frame;
  mood: MoodName | [MoodName, MoodName, number];
  walk: number;
  yaw?: number;
  power?: Partial<Look['power']>;
  tilt?: number;
  /** Streetcar's place along the street. */
  tram?: number;
  thing?: number;
}
const LEFT = -Math.PI / 2, RIGHT = Math.PI / 2;
const thing = (n: number, x: number): Shot => ({
  wide: { eye: [x - 0.5, -2.5, 1.95], aim: [x + 0.05, 1.75, 1.42], fov: 36, shift: [0.42, 0] },
  tall: { eye: [x - 0.2, -3.7, 2.05], aim: [x, 1.75, 1.3], fov: 40, shift: [0, 0.42] },
  mood: 'late', walk: 13.2, tilt: 0.5, thing: n,
});
export const shots = {
  hero: {
    wide: { eye: [1.6, -21, 2.3], aim: [4.9, 0, 9.4], fov: 46, shift: [0.42, 0] },
    tall: { eye: [6.8, -38, 2.6], aim: [6.8, 0, 9.2], fov: 46, shift: [0, 0.27] },
    mood: 'night', walk: 13.4, yaw: -0.35, tram: 60,
  },
  down: {
    wide: { eye: [-9, -19, 3.2], aim: [-7, 0, 5.2], fov: 44, shift: [0, -0.2] },
    tall: { eye: [-11, -26, 3.4], aim: [-10, 0, 5.2], fov: 46, shift: [0, 0.2] },
    mood: 'night', walk: -6, yaw: LEFT, tram: -46,
  },
  krish: {
    wide: { eye: [-16.4, -10.6, 1.85], aim: [-17.6, 0, 3.35], fov: 40, shift: [0.42, 0.04] },
    tall: { eye: [-17.6, -19.6, 2.5], aim: [-17.85, 0, 4.0], fov: 44, shift: [0, 0.36] },
    mood: 'night', walk: -20.9, yaw: 0.55,
  },
  nest: {
    wide: { eye: [-11.9, -10.2, 1.75], aim: [-10.5, 0, 3.0], fov: 40, shift: [-0.42, 0.04] },
    tall: { eye: [-10.4, -17.2, 2.3], aim: [-10.25, 0, 3.7], fov: 44, shift: [0, 0.38] },
    mood: ['night', 'late', 0.5], walk: -6.6, yaw: 0.4,
  },
  samp: {
    wide: { eye: [-1.0, -10.8, 1.85], aim: [-2.2, 0, 3.5], fov: 40, shift: [0.42, 0.04] },
    tall: { eye: [-2.4, -19.0, 2.5], aim: [-2.5, 0, 4.2], fov: 44, shift: [0, 0.36] },
    mood: 'late', walk: 0.7, yaw: -0.5,
  },
  studio: {
    wide: { eye: [4.9, -7.4, 1.95], aim: [5.9, 2.2, 1.85], fov: 42, shift: [0.32, -0.02] },
    tall: { eye: [7.3, -13.4, 3.2], aim: [6.9, 1.6, 2.15], fov: 42, shift: [0, 0.4] },
    mood: 'late', walk: 12.2, yaw: -0.7, tilt: 0.6,
  },
  who: {
    wide: { eye: [7.6, 1.3, 1.85], aim: [7.4, 5.2, 1.95], fov: 40, shift: [-0.3, 0] },
    tall: { eye: [7.62, 0.9, 1.8], aim: [6.95, 5.2, 1.95], fov: 58, shift: [0, 0.38] },
    mood: 'late', walk: 12.4, yaw: -0.7, tilt: 0.5,
  },
  yours: {
    wide: { eye: [15.0, -9.8, 1.8], aim: [16.2, 0, 3.1], fov: 41, shift: [-0.4, 0.04] },
    tall: { eye: [16.0, -18.6, 2.4], aim: [16.0, 0, 3.9], fov: 44, shift: [0, 0.38] },
    mood: ['late', 'early', 0.25], walk: 12.55, yaw: 0.45,
  },
  morning: {
    wide: { eye: [4.4, -45, 8.6], aim: [5.4, 0, 8.4], fov: 45, shift: [0, 0.26] },
    tall: { eye: [6.8, -42, 8.6], aim: [6.8, 0, 9.4], fov: 46, shift: [0, 0.24] },
    mood: 'dawn', walk: 16.6, yaw: 0.2, power: { yours: 1 }, tram: 62,
  },
  // ── The other pages' openings ──
  work: {
    wide: { eye: [-20.5, -14.5, 3.0], aim: [-8.6, 0, 3.4], fov: 42, shift: [-0.1, -0.08] },
    tall: { eye: [-15, -21, 2.8], aim: [-10.5, 0, 4.2], fov: 48, shift: [0, 0.3] },
    mood: 'night', walk: -13.2, yaw: RIGHT * 0.8,
  },
  phone: {
    wide: { eye: [19.6, -8.4, 1.6], aim: [20.9, 0, 2.5], fov: 40, shift: [0.4, 0] },
    tall: { eye: [20.9, -12.4, 1.8], aim: [21.1, 0, 2.6], fov: 44, shift: [0, 0.4] },
    mood: 'night', walk: 20.6, yaw: 0.6,
  },
  prices: {
    wide: { eye: [12.4, -12.5, 1.9], aim: [12.6, 0, 3.6], fov: 42, shift: [0.38, 0] },
    tall: { eye: [15.8, -18.4, 2.2], aim: [15.9, 0, 3.7], fov: 44, shift: [0, 0.4] },
    mood: 'late', walk: 17.4, yaw: -0.5,
  },
  roof: {
    wide: { eye: [0.5, -17, 15.2], aim: [6.6, 0, 15.2], fov: 44, shift: [0.46, 0] },
    tall: { eye: [4.6, -31, 14.2], aim: [6.8, 0, 14.8], fov: 46, shift: [0, 0.4] },
    mood: ['late', 'early', 0.7], walk: 5,
  },
  street: {
    wide: { eye: [24.5, -7.6, 1.7], aim: [6, -1.6, 4.0], fov: 40, shift: [0.2, -0.04] },
    tall: { eye: [24.5, -8.6, 1.8], aim: [10, -1.4, 4.6], fov: 50, shift: [0, 0.3] },
    mood: 'night', walk: 12.5, yaw: RIGHT,
  },
  // The studio window, close up: one service on its plinth
  thing0: thing(0, 3.6), thing1: thing(1, 5.2), thing2: thing(2, 6.8), thing3: thing(3, 8.4), thing4: thing(4, 10),
  far: {
    wide: { eye: [-24.5, -8.8, 1.9], aim: [-7, -1.4, 4.2], fov: 44, shift: [0.34, -0.04] },
    tall: { eye: [-25, -9.6, 1.9], aim: [-10, -1, 4.8], fov: 50, shift: [0, 0.3] },
    mood: 'late', walk: -19.5, yaw: RIGHT,
  },
  // The whole street from across the road, for the foot of every page (Footer.astro): a picture only, never live
  whole: {
    wide: { eye: [-0.6, -72, 5.4], aim: [-0.6, 0, 9.2], fov: 16.4 },
    tall: { eye: [6.4, -72, 5.4], aim: [6.4, 0, 9.2], fov: 16.4 },
    mood: 'late', walk: -13.4, yaw: RIGHT, tram: -50, tilt: 0,
  },
} satisfies Record<string, Shot>;
export type ShotName = keyof typeof shots;

const moodOf = (m: Shot['mood']): Mood => (typeof m === 'string' ? MOODS[m] : mixMood(MOODS[m[0]], MOODS[m[1]], m[2]));

/** Which framing fits this window: 0 landscape, 1 portrait. */
export const tallness = (w: number, h: number) => smooth(clamp((1.25 - w / h) / 0.5));

export function frameOf(s: Shot, tall: number): Required<Frame> {
  const a = s.wide, b = s.tall, sa = a.shift ?? [0, 0], sb = b.shift ?? [0, 0];
  return { eye: mix3(a.eye, b.eye, tall), aim: mix3(a.aim, b.aim, tall), fov: lerp(a.fov, b.fov, tall), shift: [lerp(sa[0], sb[0], tall), lerp(sa[1], sb[1], tall)] };
}

/** Sets the camera, the light and the walker between two shots. */
export function between(L: Look, A: Shot, B: Shot, t: number, tall: number): void {
  const a = frameOf(A, tall), b = frameOf(B, tall), r = restLook();
  L.eye = mix3(a.eye, b.eye, t);
  // The camera swings out a little on the way, so a move between shops reads as a walk and not a slide
  const out = Math.sin(Math.PI * t) * Math.min(3.2, Math.abs(b.eye[0] - a.eye[0]) * 0.22);
  L.eye[1] -= out;
  L.aim = mix3(a.aim, b.aim, t);
  L.fov = lerp(a.fov, b.fov, t);
  L.shift = [lerp(a.shift[0], b.shift[0], t), lerp(a.shift[1], b.shift[1], t)];
  L.mood = mixMood(moodOf(A.mood), moodOf(B.mood), t);
  L.tilt = lerp(A.tilt ?? 1, B.tilt ?? 1, t);
  L.walkX = lerp(A.walk, B.walk, t);
  const going = Math.sign(B.walk - A.walk) * (Math.abs(B.walk - A.walk) > 0.4 ? 1 : 0);
  const rest = lerp(A.yaw ?? 0, B.yaw ?? 0, smooth(t)), turn = clamp(Math.sin(Math.PI * clamp(t)) * 3);
  L.walkYaw = going ? lerp(rest, going > 0 ? RIGHT : LEFT, turn) : rest;
  L.tramX = lerp(A.tram ?? 60, B.tram ?? 60, t);
  for (const k of Object.keys(r.power) as (keyof Look['power'])[]) L.power[k] = lerp(A.power?.[k] ?? r.power[k], B.power?.[k] ?? r.power[k], t);
}
