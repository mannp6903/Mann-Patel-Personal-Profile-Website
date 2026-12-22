import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { CREAM, GREY, INK, LIME } from '../../src/pieces/kit';
import { lin } from '../../src/pieces/gl';
import { barColour } from '../../src/pieces/places';

/**
 * "Pieces" (22 Dec 2026, docs/46-pieces.md): WebGL can't read CSS custom properties, so the 3D engine holds its own copy
 * of the brand's colours. These checks keep the copies the same as src/styles/tokens.css.
 */
const tokens = readFileSync(join(process.cwd(), 'src/styles/tokens.css'), 'utf8');
const token = (name: string) => tokens.match(new RegExp(`${name}:\\s*(#[0-9a-f]{6});`))?.[1] ?? '';

describe('pieces: the 3D engine wears the brand’s colours', () => {
  it('cream and lime bricks are the tokens, to the digit', () => {
    expect(CREAM).toEqual(lin(token('--cream')));
    expect(LIME).toEqual(lin(token('--lime')));
  });

  it('ink bricks are a shade lighter than the ink ground, so they can be seen on it; grey sits between ink and cream', () => {
    const ground = lin(token('--ink'));
    for (let i = 0; i < 3; i++) {
      expect(INK[i]).toBeGreaterThan(ground[i]);
      expect(INK[i]).toBeLessThan(0.02);
      expect(GREY[i]).toBeGreaterThan(INK[i]);
      expect(GREY[i]).toBeLessThan(CREAM[i]);
    }
  });

  it('the browser’s own bar takes the colour of the room you are in', () => {
    expect(barColour).toEqual({ ink: token('--ink'), lime: token('--lime'), paper: token('--paper') });
  });
});
