/** The scenes (docs/46-pieces.md): which shape the pieces make, the colour of the room, where the camera stands on a wide
 *  and on a tall window, and what keeps moving. The live scene and the still pictures both read this list. */
import { qAxis, qMul, type Q } from './kit';
import { clamp, lin, smooth, smoother, type V3 } from './gl';
import * as S from './shapes';
import { CREAM, INK, LIME } from './kit';

export type Tone = 'ink' | 'lime' | 'cream';
export interface Room { bg: V3; look: [number, number, number, number] }
/** look: how dark the room is, how glossy its floor, how deep its shadows, how much light spills. */
export const rooms: Record<Tone, Room> = {
  ink: { bg: lin('#0b0b0a'), look: [1, 0.34, 0.12, 1] },
  lime: { bg: lin('#d4f84a'), look: [0, 0.07, 0.34, 0.05] },
  cream: { bg: lin('#f2f1ec'), look: [0, 0.09, 0.5, 0.08] },
};
export interface Cam { eye: V3; aim: V3; fov: number; sh?: [number, number] }
/** Moves a scene's groups: `t` seconds on screen, `at` how far through the scene the page is (0 to 1). */
export interface Groups { set(g: number, o: { x?: number; y?: number; z?: number; s?: number; q?: Q }): void }
export interface Scene {
  shape: S.Shape;
  tone: Tone;
  wide: Cam;
  tall: Cam;
  /** What the pieces do by themselves (src/pieces/shaders.ts, live): kind, amount, speed. */
  act?: [number, number, number];
  /** The way in: swirl, spread, where it starts (-1: everywhere), tumble. */
  fly?: [number, number, number, number];
  flip?: boolean;
  move?: (g: Groups, t: number, at: number) => void;
}
const Z = (a: number) => qAxis(0, 0, 1, a), X = (a: number) => qAxis(1, 0, 0, a), Y = (a: number) => qAxis(0, 1, 0, a);
const sway = (t: number, a = 0.3, base = 0): Q => qMul(Z(base + Math.sin(t * 0.55) * a), X(Math.sin(t * 0.4) * 0.05));
/** A slow turn, with the pieces around it going the other way. */
const turn = (base = 0, a = 0.42) => (g: Groups, t: number, at: number) => {
  const q = sway(t, a, base + (at - 0.5) * 0.5), z = 0.12 + Math.sin(t * 0.9) * 0.1;
  for (let i = 1; i < 6; i++) g.set(i, { q, z });
  g.set(11, { q: Z(-t * 0.12) });
};
/** An object beside the words on a wide window, above them on a tall one. */
const beside = (d = 11.5, z = 2.2, sh: [number, number] = [0.42, 0], far = d * 1.4): { wide: Cam; tall: Cam } => ({
  wide: { eye: [0, -d, z + 1.5], aim: [0, 0, z], fov: 30, sh },
  tall: { eye: [0, -far, z + 1.9], aim: [0, 0, z], fov: 34, sh: [0, 0.32] },
});
const project = (pic: number): Scene => ({
  shape: S.wall(pic),
  tone: 'ink',
  act: [2, 0.1, 1],
  fly: [0.25, 0.8, 0, 1],
  flip: true,
  wide: { eye: [-4.2, -13.4, 3.4], aim: [0, 0, 3.1], fov: 34, sh: [0.36, 0] },
  tall: { eye: [0.9, -12, 3.4], aim: [0, 0, 3.55], fov: 38, sh: [0, 0.18] },
  move: (g, t) => g.set(0, { q: Z(Math.sin(t * 0.35) * 0.05) }),
});

const list = {
  logo: {
    shape: S.logo, tone: 'ink', act: [1, 1, 1], fly: [0.5, 1, -1, 1],
    wide: { eye: [-2.6, -11.6, 2.3], aim: [0, 0, 1.72], fov: 33, sh: [0, 0.16] },
    tall: { eye: [-5, -32.4, 5.6], aim: [0, 0, 1.75], fov: 32, sh: [0, 0.26] },
    move: (g, t) => { g.set(11, { q: Z(t * 0.1) }); },
  },
  site: {
    shape: S.site, tone: 'lime', fly: [0.9, 1.1, -1, 1], ...beside(13, 2.1, [0.4, 0.02], 25),
    move: (g, t, at) => {
      const q = qMul(Z(-0.62 + Math.sin(t * 0.5) * 0.14 + at * 0.25), X(-0.1 + Math.sin(t * 0.37) * 0.04)), z = 0.28 + Math.sin(t * 0.8) * 0.08;
      // The page's parts float apart and come together again
      const open = 0.5 - 0.5 * Math.cos(t * 0.6), out = (d: number): V3 => rot(q, [0, -d * open, 0]);
      const put = (i: number, d: number) => { const o = out(d); g.set(i, { q, x: o[0], y: o[1], z: z + o[2] }); };
      g.set(1, { q, z });
      put(2, 0.55); put(3, 0.95); put(4, 1.1);
      const press = Math.max(0, Math.sin(t * 1.2 - 1)) ** 8, c = rot(q, [Math.sin(t * 0.6) * 0.5, -0.5 + press * 0.7, Math.cos(t * 0.6) * 0.3]);
      g.set(5, { q, x: c[0], y: c[1], z: z + c[2] });
      g.set(11, { q: Z(-t * 0.1) });
    },
  },
  phone: {
    shape: S.phone, tone: 'cream', fly: [1.1, 0.9, -1, 1], ...beside(12, 2.35, [-0.42, 0]),
    move: (g, t, at) => {
      const spin = smoother(clamp(((t + 2) % 9) / 1.7)) * Math.PI * 2, q = qMul(Z(0.34 + Math.sin(t * 0.6) * 0.18 - at * 0.3 + spin), X(-0.05)), z = 0.16 + Math.sin(t * 0.9) * 0.08;
      g.set(1, { q, z });
      const o = rot(q, [0, -0.16 - 0.14 * Math.sin(t * 0.7), 0]);
      g.set(2, { q, x: o[0], y: o[1], z }); g.set(3, { q, x: o[0], y: o[1], z });
      const p = rot(q, [0, -0.1 + 0.12 * Math.max(0, Math.sin(t * 1.4)) ** 10, 0]);
      g.set(4, { q, x: p[0], y: p[1], z });
      g.set(11, { q: Z(t * 0.14) });
    },
  },
  booked: {
    shape: S.booked, tone: 'ink', fly: [0.8, 1.2, -1, 1], ...beside(12, 2.1, [0.42, 0], 17.6),
    move: (g, t, at) => {
      const q = qMul(Z(-0.6 + Math.sin(t * 0.5) * 0.18 + at * 0.3), X(-0.08)), z = 0.22 + Math.sin(t * 0.8) * 0.08, b = Math.abs(Math.sin(t * 1.3)) * 0.35, o = rot(q, [0, -0.15 - b, 0]);
      g.set(1, { q, z });
      g.set(2, { q, x: o[0], y: o[1], z: z + o[2], s: 1 + b * 0.18 });
      g.set(11, { q: Z(t * 0.12) });
    },
  },
  krish: project(S.PIC.krish),
  nest: project(S.PIC.nest),
  samp: project(S.PIC.samp),
  search: { shape: S.search, tone: 'lime', act: [0, 0, 0], fly: [0.9, 0.9, -1, 1], ...beside(), move: (g, t, at) => {
    turn(-0.35)(g, t, at);
    g.set(2, { q: qMul(sway(t, 0.42, -0.35 + (at - 0.5) * 0.5), Y(t * 0.8)), z: 0.12 + Math.sin(t * 0.9) * 0.1, s: 1 + Math.sin(t * 2.2) * 0.06 });
  } },
  pin: { shape: S.pin, tone: 'lime', fly: [0.9, 0.9, -1, 1], ...beside(), move: (g, t) => {
    const hop = Math.abs(Math.sin(t * 1.25)), q = Z(Math.sin(t * 0.7) * 0.75 - 0.2);
    g.set(1, { q, z: 0.1 + hop * 0.55 });
    g.set(2, { q, z: 0.1 + hop * 0.55 });
    for (let i = 0; i < 3; i++) g.set(3 + i, { q: Z(t * 0.2 * (i % 2 ? -1 : 1)), s: 1 + 0.07 * Math.sin(t * 2.5 - i * 1.1) });
    g.set(11, { q: Z(-t * 0.12) });
  } },
  call: { shape: S.call, tone: 'lime', fly: [0.9, 0.9, -1, 1], ...beside(11.8, 2.2, [0.38, 0], 18), move: (g, t, at) => {
    const ring = Math.max(0, Math.sin(t * 0.9)) * Math.sin(t * 34) * 0.05, q = qMul(sway(t, 0.3, -0.3 + (at - 0.5) * 0.4), Y(ring));
    g.set(1, { q, z: 0.12 });
    for (let i = 0; i < 3; i++) g.set(2 + i, { q, z: 0.12, s: 1 + 0.12 * Math.sin(t * 5 - i * 1.2) });
    g.set(11, { q: Z(-t * 0.12) });
  } },
  diary: { shape: S.booked, tone: 'lime', fly: [0.9, 0.9, -1, 1], ...beside(12, 2.1, [0.42, 0], 17.6), move: (g, t, at) => list.booked.move(g, t, at) },
  page: { shape: S.site, tone: 'lime', fly: [0.9, 0.9, -1, 1], ...beside(13, 2.2, [0.42, 0], 25), move: (g, t, at) => list.site.move(g, t, at) },
  face: {
    shape: S.face, tone: 'ink', act: [5, 0.6, 1], fly: [0.4, 1, 0, 1],
    wide: { eye: [1.2, -11, 3.1], aim: [0, 0, 2.7], fov: 30, sh: [0.4, 0] },
    tall: { eye: [0.8, -14.4, 3.2], aim: [0, 0, 2.7], fov: 30, sh: [0, 0.32] },
    move: (g, t) => { g.set(0, { q: Z(Math.sin(t * 0.45) * 0.24) }); g.set(11, { q: Z(t * 0.12) }); },
  },
  yours: {
    shape: S.sign('Your name', LIME, { e: 0.3 }), tone: 'ink', act: [1, 1, 1.25], fly: [0.7, 1, -1, 1],
    wide: { eye: [2.2, -11, 2.2], aim: [0, 0, 1.2], fov: 32, sh: [0, 0.34] },
    tall: { eye: [2.4, -19.6, 4], aim: [0, 0, 1.3], fov: 33, sh: [0, 0.36] },
  },
  dominoes: {
    shape: S.dominoes, tone: 'lime', act: [3, 1, 1], fly: [0.5, 0.9, -1, 1],
    wide: { eye: [-1.6, -11.5, 5.6], aim: [0, 0.4, 1], fov: 38, sh: [0.36, 0] },
    tall: { eye: [-1.6, -17.4, 8.6], aim: [0, 0.4, 1], fov: 37, sh: [0, 0.3] },
  },
  /* Inner pages */
  chat: { shape: S.chat, tone: 'lime', ...beside(12.4, 2.2, [0.42, 0], 19), move: (g, t, at) => {
    const q = sway(t, 0.3, -0.25 + (at - 0.5) * 0.4), z = 0.1 + Math.sin(t * 0.9) * 0.08;
    g.set(1, { q, z });
    for (let i = 0; i < 3; i++) g.set(2 + i, { q, z: z + Math.max(0, Math.sin(t * 4.2 - i * 0.75)) * 0.3 });
    g.set(11, { q: Z(-t * 0.12) });
  } },
  lock: { shape: S.lock, tone: 'ink', ...beside(), move: turn(-0.4) },
  heart: { shape: S.heart, tone: 'lime', ...beside(10.5, 1.8), move: (g, t) => {
    const b = 1 + 0.08 * (Math.max(0, Math.sin(t * 2.6)) ** 6 + 0.6 * Math.max(0, Math.sin(t * 2.6 - 0.9)) ** 6);
    g.set(1, { q: Z(Math.sin(t * 0.5) * 0.5 - 0.3), z: 0.15, s: b });
    g.set(11, { q: Z(-t * 0.12) });
  } },
  tick: { shape: S.tick, tone: 'ink', ...beside(), move: turn(-0.35, 0.5) },
  city: {
    shape: S.city, tone: 'ink', fly: [0, 0.6, -1, 0],
    wide: { eye: [-3.4, -13, 2.7], aim: [-0.2, 0, 2.05], fov: 34, sh: [0.2, 0.05] },
    tall: { eye: [-2.6, -17.6, 3.4], aim: [0, 0, 2.6], fov: 34, sh: [0, 0.32] },
  },
  stairs: {
    shape: S.stairs, tone: 'ink',
    wide: { eye: [-4.6, -12.4, 4], aim: [0, 0, 1.9], fov: 34, sh: [0.36, 0] },
    tall: { eye: [-5.6, -20.6, 5.4], aim: [0, 0, 2.1], fov: 34, sh: [0, 0.32] },
    move: (g, t) => g.set(2, { q: Z(t * 0.8), z: 0.1 + Math.abs(Math.sin(t * 1.6)) * 0.4 }),
  },
  lost: {
    shape: S.sign('404', CREAM, { width: 5.6, height: 3.2 }), tone: 'ink', act: [4, 0.3, 1],
    wide: { eye: [1.8, -11.4, 3], aim: [0, 0, 1.7], fov: 33, sh: [0.4, 0.04] },
    tall: { eye: [1.8, -21.8, 4], aim: [0, 0, 1.7], fov: 33, sh: [0, 0.32] },
  },
  ask: { shape: S.sign('?', INK, { width: 3, height: 3.9, rows: 34 }), tone: 'lime', act: [1, 1, 1.2], ...beside(11, 2) },
  read: { shape: S.sign('Q&A', INK, { width: 5.4, height: 2.8, rows: 32 }), tone: 'cream', act: [1, 1, 1.2], ...beside(11.4, 1.7, [0.42, 0], 21.5) },
  terms: { shape: S.sign('§', INK, { width: 3, height: 3.9, rows: 34 }), tone: 'cream', act: [1, 1, 1.2], ...beside(11, 2) },
  /* Prices: the sign here, and the numbers themselves by name ('$450', sceneBy) */
  price: price('$'),
  work: { shape: S.sign('WORK', CREAM, { width: 5.8, height: 2.4, rows: 32 }), tone: 'ink', act: [1, 1, 1.2], ...beside(11.8, 1.4, [0.42, 0], 23) },
  /* The name along the foot of every page: a picture only (Foot.astro) */
  foot: {
    shape: S.line, tone: 'ink',
    wide: { eye: [-3.2, -17, 1.7], aim: [0, 0, 0.42], fov: 14.6 },
    tall: { eye: [-2.6, -19, 3.2], aim: [0, 0, 1.3], fov: 27 },
  },
} satisfies Record<string, Scene>;
function price(text: string): Scene {
  if (text === '$') return { shape: S.sign('$', LIME, { width: 3, height: 3.9, rows: 34, e: 0.25 }), tone: 'ink', act: [1, 1, 1.25], ...beside(11, 2) };
  return { shape: S.sign(text, LIME, { width: 5.4, height: 2.8, rows: 30, e: 0.25 }), tone: 'ink', act: [1, 1, 1.25], ...beside(11.6, 1.5, [0.42, 0], 21.5) };
}
function rot(q: Q, v: V3): V3 {
  const [a, b, c, w] = q, x = 2 * (b * v[2] - c * v[1]), y = 2 * (c * v[0] - a * v[2]), z = 2 * (a * v[1] - b * v[0]);
  return [v[0] + w * x + b * z - c * y, v[1] + w * y + c * x - a * z, v[2] + w * z + a * y - b * x];
}
export type SceneName = keyof typeof list;
export const scenes: Record<SceneName, Scene> = list;
/** Any scene by name: one of the list, or a price ('$1,950'). */
const made = new Map<string, Scene>();
export function sceneBy(name: string): Scene {
  if (name[0] !== '$') return scenes[name as SceneName];
  if (!made.has(name)) made.set(name, price(name));
  return made.get(name)!;
}
/** A scene as a file name, for its still pictures. */
export const fileName = (name: string): string => (name[0] === '$' ? `price-${name.replace(/\D/g, '')}` : name);
/** When each still picture is taken, in seconds; the live scene starts on the same moment, so nothing jumps. */
export const stillAt = (name: string): number => ({ logo: 0.5, face: 1, dominoes: 2.2, city: 1, lost: 3 })[name] ?? 3;
/** 0 for a wide window, 1 for a tall one, in between for a square. */
export const tallness = (w: number, h: number): number => smooth(clamp((1.12 - w / Math.max(1, h)) / 0.24));
