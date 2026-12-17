// Round 20 "Depth": the 3D map on Home's "Where I work" (src/data/map.ts, src/scripts/depth/map.ts).
import { describe, expect, it } from 'vitest';
import { areas } from '../../src/data/areas';
import { coords, project, shore } from '../../src/data/map';

describe('the 3D map', () => {
  it('has a place for every area page', () => {
    for (const a of areas) expect(coords[a.slug], a.slug).toBeDefined();
  });
  it('puts east to +x and north to −z, with every area and the shore inside ±10 units', () => {
    const [sx, sz] = project(...coords.scarborough);
    const [nx, nz] = project(...coords['north-york']);
    expect(sx).toBeGreaterThan(nx); // Scarborough is east of North York
    const [mx, mz] = project(...coords.markham);
    expect(mz).toBeLessThan(sz); // Markham is north of Scarborough
    for (const p of [...Object.values(coords), ...shore]) {
      const [x, z] = project(...p);
      expect(Math.abs(x)).toBeLessThanOrEqual(10);
      expect(Math.abs(z)).toBeLessThanOrEqual(10);
    }
    expect(Number.isFinite(nz + mx)).toBe(true);
  });
  it('keeps every area north of the lake shore at its longitude', () => {
    for (const [slug, [lat, lng]] of Object.entries(coords)) {
      const east = shore.findIndex(([, x]) => x > lng);
      const [la, lo] = shore[east - 1];
      const [lb, lob] = shore[east];
      const shoreLat = la + ((lng - lo) / (lob - lo)) * (lb - la);
      expect(lat, slug).toBeGreaterThan(shoreLat);
    }
  });
});
