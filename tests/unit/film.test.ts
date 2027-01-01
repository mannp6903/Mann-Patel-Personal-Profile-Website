import { readFileSync, readdirSync, statSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { CREAM, INK, LIME } from '../../src/film/kit';
import { SHAPES } from '../../src/film/build';
import { boxFile } from '../../src/film/files';
import { listedPrices } from '../../src/data/packages';
import { barColour } from '../../src/lib/rooms';

/**
 * "Film" (23 Dec 2026, docs/48-film.md): WebGL can't read CSS custom properties, so the 3D engine holds its own copy of the
 * brand's colours. These checks keep the copies the same as src/styles/tokens.css, and the names of the pictures one rule.
 */
const read = (f: string) => readFileSync(join(process.cwd(), f), 'utf8');
const tokens = read('src/styles/tokens.css');
const token = (name: string) => tokens.match(new RegExp(`${name}:\\s*(#[0-9a-f]{6});`))?.[1] ?? '';

describe('film: the 3D engine wears the brand’s colours', () => {
  it('ink, cream and lime are the tokens, to the digit', () => {
    expect([INK, CREAM, LIME]).toEqual([token('--ink'), token('--cream'), token('--lime')]);
  });

  it('the browser’s own bar takes the colour of the room you are in', () => {
    expect(barColour).toEqual({ ink: token('--ink'), lime: token('--lime'), paper: token('--cream') });
  });
});

describe('film: a picture for everything it can show', () => {
  const shots = JSON.parse(read('tools/film/stills.json')) as { shots: { file?: string; price?: string }[]; boxes: { say?: string; tone?: string; price?: string }[] };
  const cuts = JSON.parse(read('src/assets/film/box.json')) as Record<string, unknown>;

  it('every price on the site is drawn, at its own amount', () => {
    for (const p of listedPrices) {
      expect(p.big.text).toMatch(/^\$[\d,]+$/);
      expect(shots.shots.find((s) => s.price === p.big.text)?.file, p.name).toBe(p.big.still);
      expect(cuts, p.name).toHaveProperty(boxFile(p.big.text, 'paper'));
    }
  });

  it('an ordinary phone’s first picture is light enough for the 1.8 s budget', () => {
    // Lighthouse's phone, 412px wide at 1.75×. Still.astro draws a world 124vw wide there, and Mann 160vw. At 48 KB the
    // bubble took one more round trip in some runs, and CI failed by chance (24 Dec 2026).
    const dir = 'src/assets/film/stills';
    for (const [world, vw] of [['sky', 1.24], ['bubble', 1.24], ['hair', 1.24], ['hi', 1.6]] as const) {
      const widths = readdirSync(dir).flatMap((f) => f.match(new RegExp(`^${world}-tall-(\\d+)\\.avif$`))?.[1] ?? []).map(Number).sort((a, b) => a - b);
      const w = widths.find((n) => n >= 412 * vw * 1.75);
      expect(statSync(join(dir, `${world}-tall-${w}.avif`)).size, `${world} at ${w}px`).toBeLessThanOrEqual(36 * 1024);
    }
  });

  it('the website being built is as the page thinks it is: its shape, and Mann and the sign on it', () => {
    // src/assets/film/build.json is written with the pictures; a change to the scene without new ones would put his photo beside it
    const at = JSON.parse(read('src/assets/film/build.json')) as Record<'wide' | 'tall', { r: number; me: { x: number; y: number; w: number; cut: number }; sign: { x: number; y: number; w: number; h: number } }>;
    for (const k of ['wide', 'tall'] as const) {
      const { r, me, sign } = at[k], high = me.w * r * (740 / 820);
      expect(r, k).toBeCloseTo(SHAPES[k], 3);
      for (const v of [me.x - me.w / 2, me.y - high, sign.x - sign.w / 2, sign.y - sign.h / 2]) expect(v, k).toBeGreaterThan(0);
      for (const v of [me.x + me.w / 2, me.y, sign.x + sign.w / 2, sign.y + sign.h / 2]) expect(v, k).toBeLessThan(1);
    }
  });

  it('every sign asked for has been photographed', () => {
    for (const b of shots.boxes) expect(cuts, b.say ?? b.price).toHaveProperty(boxFile((b.say ?? b.price)!, b.tone ?? 'paper'));
    expect(boxFile('NORTH YORK', 'lime')).toBe('north-york-lime');
    expect(boxFile('FIT?', 'lime')).toBe('fit-lime');
    expect(boxFile('$1,950', 'paper')).toBe('price-1950');
  });
});
