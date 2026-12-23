import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { CREAM, INK, LIME } from '../../src/film/kit';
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

  it('every sign asked for has been photographed', () => {
    for (const b of shots.boxes) expect(cuts, b.say ?? b.price).toHaveProperty(boxFile((b.say ?? b.price)!, b.tone ?? 'paper'));
    expect(boxFile('NORTH YORK', 'lime')).toBe('north-york-lime');
    expect(boxFile('FIT?', 'lime')).toBe('fit-lime');
    expect(boxFile('$1,950', 'paper')).toBe('price-1950');
  });
});
