// The Toronto skyline in the footer (15 Dec 2026, docs/41-skyline-footer.md): drawn from data when the site is built.
import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import {
  LAKE_BANDS,
  LAKE_H,
  LAMBDA_AT,
  SKY_BEACON,
  SKY_GROUND,
  SKY_H,
  SKY_LAYERS,
  SKY_LIGHTS,
  SKY_TOWERS,
  SKY_W,
  SKY_WINDOWS,
  SKYTOWER_AT,
} from '../../src/lib/skyline';

describe('the footer skyline', () => {
  it('keeps the two Λ shares in step with the wordmark it stands on', () => {
    const src = readFileSync('src/components/ui/Wordmark.astro', 'utf8');
    const regular = src.slice(src.indexOf('const regular'), src.indexOf('const small'));
    const centres = [...regular.matchAll(/c: (\d+), lam: true/g)].map((m) => Number(m[1]));
    const [vx, , vw] = src.match(/regular: \{ letters: regular, viewBox: '([\d ]+)'/)![1].split(' ').map(Number);
    expect(centres.map((c) => (c - vx) / vw)).toEqual([...LAMBDA_AT]);
  });

  it('stands the CN Tower (553 m) over the first Λ, its beacon at the tip, and nothing taller', () => {
    expect(SKY_BEACON.x / SKY_W).toBeCloseTo(LAMBDA_AT[0], 3);
    expect(SKY_GROUND - SKY_BEACON.y).toBe(553);
    expect(SKY_BEACON.y).toBeGreaterThan(0);
    expect(Math.max(...SKY_TOWERS.map((t) => t.top))).toBeLessThan(553);
  });

  it('stands the tallest building, the SkyTower at One Yonge, over the second Λ', () => {
    const tallest = SKY_TOWERS.reduce((a, b) => (b.top > a.top ? b : a));
    expect(tallest.x + tallest.w / 2).toBe(SKYTOWER_AT);
    expect(SKYTOWER_AT / SKY_W).toBeCloseTo(LAMBDA_AT[1], 3);
  });

  it('keeps every building inside the drawing and on the shoreline', () => {
    for (const t of SKY_TOWERS) {
      expect(t.x).toBeGreaterThanOrEqual(0);
      expect(t.x + t.w).toBeLessThanOrEqual(SKY_W);
      expect(t.top).toBeGreaterThan(0);
    }
    expect(SKY_H).toBe(SKY_GROUND + 1);
    // Four rows of depth, back (3) to front (0); only the middle two carry floors and facets.
    expect(SKY_LAYERS.map((l) => l.depth)).toEqual([3, 2, 1, 0]);
    for (const l of SKY_LAYERS) expect(l.d).toMatch(/^M[\d.]+ [\d.]+[MLVHQA\d. -]+$/);
  });

  it('cuts the lake into ripples: whole-unit dashes within its depth, fading with distance', () => {
    expect(LAKE_BANDS).toHaveLength(3);
    for (const band of LAKE_BANDS.filter(Boolean)) {
      expect(band).toMatch(/^(M-?\d+ [\d.]+h\d+|m-?\d+ 0h\d+)+$/);
      for (const [, depth] of band.matchAll(/M-?\d+ ([\d.]+)/g)) expect(Number(depth)).toBeLessThan(LAKE_H);
    }
    // The CN Tower's reflection reaches the far band.
    expect(LAKE_BANDS[2]).not.toBe('');
  });

  it('ships in every page, so its drawing stays small', () => {
    const size = SKY_LAYERS.reduce((s, l) => s + l.d.length + l.face.length, 0) + LAKE_BANDS.join('').length;
    expect(size).toBeLessThan(12_000);
  });

  // Lit windows at night (Mann's request, 15 Dec 2026): a scatter, not every window, on the faces between floor lines.
  describe('the lit windows (night pages)', () => {
    const pod = SKY_GROUND - 345;

    it('lights a few hundred windows, a short path for each row', () => {
      expect(SKY_WINDOWS.length).toBeGreaterThan(200);
      expect(SKY_WINDOWS.length).toBeLessThan(600);
      expect(SKY_LIGHTS).toHaveLength(SKY_LAYERS.length);
      for (const l of SKY_LIGHTS) for (const d of [l.bright, l.soft].filter(Boolean)) expect(d).toMatch(/^(M[\d.]+ [\d.]+h4|m-?[\d.]+ 0h4)+$/);
      expect(SKY_LIGHTS.reduce((s, l) => s + l.bright.length + l.soft.length, 0)).toBeLessThan(5_000);
    });

    it('puts every light on a building, between its floor lines and under its roof', () => {
      for (const w of SKY_WINDOWS) {
        if (w.y === pod) {
          // The CN Tower's pod, its restaurant, between the window bands at 341 and 349 m.
          expect(Math.abs(w.x + 2 - SKY_BEACON.x)).toBeLessThan(21);
          continue;
        }
        const h = SKY_GROUND - w.y;
        // Centred 5 or 11 m into a 16 m floor band: clear of the floor lines by 3 m.
        expect([5, 11]).toContain(Math.round((h % 16) * 10) / 10);
        expect(SKY_TOWERS.some((t) => w.x >= t.x && w.x + 4 <= t.x + t.w && h + 2 <= t.top - 6)).toBe(true);
      }
    });

    it('lights the CN Tower’s pod all round', () => {
      expect(SKY_WINDOWS.filter((w) => w.y === pod).length).toBeGreaterThanOrEqual(7);
    });
  });
});
