// Round 20 "Depth": durations read from the CSS tokens, which the build minifies ("800ms" becomes ".8s").
import { describe, expect, it } from 'vitest';
import { seconds } from '../../src/scripts/depth/tokens';

describe('the 3D layer’s durations', () => {
  it('reads a CSS time in milliseconds or seconds, as written or as minified', () => {
    expect(seconds('800ms')).toBe(0.8);
    expect(seconds('.8s')).toBe(0.8);
    expect(seconds(' 60ms')).toBeCloseTo(0.06);
    expect(seconds('0s')).toBe(0);
    expect(seconds('')).toBe(0);
  });
});
