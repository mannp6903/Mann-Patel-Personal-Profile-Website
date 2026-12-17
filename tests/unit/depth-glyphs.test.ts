// Round 20 "Depth": the 3D logo and the hero's Λ's are drawn from the wordmark's own outlines, so they must stay the same.
import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { LETTERS } from '../../src/scripts/depth/glyphs';

describe('depth glyphs', () => {
  it('match the regular cut in Wordmark.astro, letter for letter', () => {
    const src = readFileSync('src/components/ui/Wordmark.astro', 'utf8');
    const regular = src.slice(src.indexOf('const regular'), src.indexOf('const small'));
    const ds = [...regular.matchAll(/d: '([^']+)'/g)].map((m) => m[1]);
    expect(LETTERS.map((l) => l.d)).toEqual(ds);
    expect(LETTERS.filter((l) => l.lam)).toHaveLength(2);
  });
});
