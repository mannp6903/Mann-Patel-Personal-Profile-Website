/**
 * The Toronto skyline under the footer's links (Mann's request, 15 Dec 2026; docs/41-skyline-footer.md).
 *
 * An elevation of the city seen from the islands, west on the left: the dome and the CN Tower, the towers south of
 * Front Street, the financial district behind them, One Yonge on the water and the condos to the east. Drawn from the
 * data below when the site is built (no image, no script), as an architect would: hairlines, floors on a few towers, and
 * four rows of depth, each filled with the page colour so it hides the row behind it. Heights are in metres, a unit
 * across is about a metre, and the spacing is drawn freely: a portrait of the skyline, not a map.
 *
 * Two lines up with the wordmark under it: the CN Tower stands over the Λ of MΛNN, and the SkyTower at One Yonge (the
 * country's tallest building) over the Λ of PΛTEL. The lake under the city holds its reflection, cut into ripples.
 */

/** Width of the drawing; the footer scales it to the container's width, like the wordmark under it. */
export const SKY_W = 2800;
/** The CN Tower's tip (553 m) sits this far below the drawing's top edge; the beacon and its ping hang over it. */
const TOP = 14;
/** The shoreline: ground level for every building. */
export const SKY_GROUND = TOP + 553;
/** The city's drawing is as tall as the CN Tower plus the room for the shoreline's hairline. */
export const SKY_H = SKY_GROUND + 1;

/**
 * Where the two Λ's of the wordmark sit, as a share of its width: the centres of its regular cut (Wordmark.astro, viewBox
 * 92 0 7980 710; Λ centres at 1416 and 5445). The unit test reads the wordmark to keep these in step.
 */
export const LAMBDA_AT = [(1416 - 92) / 7980, (5445 - 92) / 7980] as const;
const CN_X = Math.round(SKY_W * LAMBDA_AT[0] * 10) / 10;
const SKYTOWER_X = Math.round(SKY_W * LAMBDA_AT[1]);

/** The CN Tower's beacon: its tip, in the drawing's units. */
export const SKY_BEACON = { x: CN_X, y: TOP };

type Crown =
  | { kind: 'flat' }
  /** Setbacks at the top: each [inset on both sides, rise]. */
  | { kind: 'step'; steps: [number, number][] }
  /** A sloped roof: the right side `drop` lower (negative: the left side). */
  | { kind: 'slant'; drop: number }
  /** A roof that bows up `rise` in the middle. */
  | { kind: 'arc'; rise: number }
  /** A roof that sweeps down from the left corner by `drop` (the L Tower's profile). */
  | { kind: 'swoop'; drop: number };

type Tower = {
  x: number;
  w: number;
  /** Height to the top of the roof (not counting a mast). */
  h: number;
  crown?: Crown;
  /** A mast or spire on the roof's centre, this tall. */
  mast?: number;
  /** Floor lines across the face every few floors. */
  floors?: boolean;
  /** Vertical lines this far in from each side (First Canadian Place's notched corners). */
  notch?: number;
  /** Vertical facets across the face (Royal Bank Plaza's sawtooth walls). */
  fins?: number;
};

const flat = (x: number, w: number, h: number, more: Partial<Tower> = {}): Tower => ({ x, w, h, ...more });
const step = (...steps: [number, number][]): Crown => ({ kind: 'step', steps });

/** Midtown and Yorkville, far behind: faint. */
const BACK: Tower[] = [
  flat(30, 24, 132),
  flat(150, 28, 166, { crown: step([4, 8]) }),
  flat(520, 26, 184),
  flat(612, 26, 236, { crown: step([4, 10]) }),
  flat(650, 30, 214),
  flat(842, 28, 250, { crown: { kind: 'arc', rise: 12 } }),
  flat(1520, 30, 272, { mast: 16 }), // Aura
  flat(1560, 26, 232),
  flat(1652, 34, 306, { crown: step([6, 14], [5, 10]) }), // The One
  flat(1700, 30, 248),
  flat(1742, 28, 210),
  flat(2010, 30, 205, { crown: step([4, 8]) }),
  flat(2080, 26, 226),
  flat(2190, 28, 176),
  flat(2300, 26, 150),
  flat(2420, 28, 120),
];

/** The financial district, around King and Bay: the tallest mass after the tower. */
const CORE: Tower[] = [
  flat(952, 44, 196, { floors: true }),
  flat(1000, 50, 223, { fins: 6 }), // TD Bank Tower
  flat(1054, 40, 168, { fins: 5 }), // Royal Trust Tower
  flat(1098, 58, 298, { notch: 7, floors: true }), // First Canadian Place
  flat(1160, 32, 240, { crown: step([5, 10]), mast: 37 }), // St. Regis
  flat(1196, 56, 275, { crown: step([7, 10], [7, 10]) }), // Scotia Plaza
  flat(1256, 56, 239, { floors: true }), // Commerce Court West
  flat(1316, 46, 218, { fins: 6 }), // Bay Adelaide Centre
  flat(1366, 52, 261, { crown: step([6, 12]) }), // TD Canada Trust Tower
  flat(1422, 44, 207, { floors: true }), // Bay Wellington Tower
  flat(1470, 40, 230, { crown: { kind: 'slant', drop: 18 } }),
  flat(1514, 34, 196, { crown: { kind: 'arc', rise: 8 } }),
  flat(1552, 36, 176),
];

/** The towers along the water, CityPlace to the Distillery, lower in front of the financial district. */
const SHORE: Tower[] = [
  flat(6, 30, 140, { floors: true }),
  flat(44, 26, 156),
  flat(78, 30, 128, { crown: step([4, 6]) }),
  flat(116, 28, 150, { floors: true }),
  flat(188, 32, 138),
  flat(494, 28, 150),
  flat(526, 30, 207, { floors: true }), // ICE
  flat(560, 28, 183),
  flat(594, 62, 150, { floors: true }), // RBC WaterPark Place
  flat(662, 34, 220, { floors: true }), // Harbour Plaza
  flat(700, 32, 200),
  flat(736, 46, 150, { crown: { kind: 'slant', drop: 14 } }), // One York
  flat(788, 42, 180, { fins: 5 }), // Royal Bank Plaza
  flat(832, 40, 112, { fins: 5 }),
  flat(878, 50, 241, { crown: { kind: 'slant', drop: 16 }, floors: true }), // CIBC Square
  flat(932, 46, 205, { crown: { kind: 'slant', drop: -14 } }),
  flat(984, 40, 118),
  flat(1030, 34, 140, { crown: step([4, 6]) }),
  flat(1070, 30, 100),
  flat(1106, 44, 128, { floors: true }),
  flat(1156, 32, 112),
  flat(1194, 36, 96),
  flat(1236, 30, 124),
  flat(1272, 40, 86),
  flat(1318, 34, 118),
  flat(1358, 30, 104, { crown: { kind: 'arc', rise: 6 } }),
  flat(1394, 38, 92),
  flat(1438, 32, 120),
  flat(1476, 36, 104),
  flat(1518, 30, 88),
  flat(1592, 36, 170, { floors: true }),
  flat(1634, 34, 150),
  flat(1690, 36, 205, { crown: { kind: 'swoop', drop: 34 } }), // L Tower
  flat(1732, 30, 140),
  flat(1770, 44, 262, { floors: true }), // One Yonge
  flat(SKYTOWER_X - 20, 40, 325, { crown: step([5, 12], [6, 8]), floors: true }), // SkyTower, 345 m
  flat(SKYTOWER_X + 26, 38, 224, { crown: step([4, 8]) }),
  flat(1950, 40, 250, { floors: true }), // Sugar Wharf
  flat(1998, 34, 212),
  flat(2044, 30, 176),
  flat(2084, 46, 150, { crown: { kind: 'arc', rise: 8 } }),
  flat(2140, 30, 160, { floors: true }),
  flat(2180, 52, 118),
  flat(2244, 30, 134),
  flat(2284, 44, 100, { floors: true }),
  flat(2340, 30, 112),
  flat(2380, 60, 74),
  flat(2452, 32, 92),
  flat(2494, 54, 62),
  flat(2560, 30, 76),
  flat(2600, 64, 48),
  flat(2676, 34, 58),
  flat(2720, 50, 40),
  flat(2780, 18, 30),
];

/** Low buildings at the water's edge, in front of everything. */
const FRONT: Tower[] = [
  flat(0, 40, 70),
  flat(48, 34, 88),
  flat(90, 44, 62),
  flat(142, 38, 80),
  flat(CN_X + 24, 86, 24), // the convention centre
  flat(600, 120, 30),
  flat(1150, 76, 36),
  flat(1400, 96, 26),
  flat(1612, 60, 34),
  flat(2110, 130, 22),
  flat(2440, 96, 30),
  flat(2620, 120, 20),
];

const r1 = (n: number) => Math.round(n * 10) / 10;
const Y = (h: number) => r1(SKY_GROUND - h);

/** The roof's outline, left to right, from the left wall's top to the right wall's top. */
function roof(t: Tower): { top: number; d: string; outline: [number, number][] } {
  const { x, w, h } = t;
  const c = t.crown ?? { kind: 'flat' };
  const x1 = x + w;
  if (c.kind === 'step') {
    const rise = c.steps.reduce((s, [, r]) => s + r, 0);
    let y = h - rise;
    let l = x;
    const pts: [number, number][] = [[l, y]];
    for (const [inset, up] of c.steps) {
      pts.push([l + inset, y]);
      l += inset;
      y += up;
      pts.push([l, y]);
    }
    // Down the other side, mirrored.
    const right = pts.map(([px, py]): [number, number] => [x + x1 - px, py]).reverse();
    const outline = [...pts, ...right];
    return { top: h, outline, d: outline.map(([px, py]) => `L${r1(px)} ${Y(py)}`).join('') };
  }
  if (c.kind === 'slant') {
    const [hl, hr] = c.drop >= 0 ? [h, h - c.drop] : [h + c.drop, h];
    return { top: h, outline: [[x, hl], [x1, hr]], d: `L${x} ${Y(hl)}L${x1} ${Y(hr)}` };
  }
  if (c.kind === 'arc') {
    const body = h - c.rise;
    return { top: h, outline: [[x, body], [x1, body]], d: `L${x} ${Y(body)}Q${r1(x + w / 2)} ${Y(h + c.rise)} ${x1} ${Y(body)}` };
  }
  if (c.kind === 'swoop') {
    return { top: h, outline: [[x, h], [x1, h - c.drop]], d: `L${x} ${Y(h)}Q${x1} ${Y(h)} ${x1} ${Y(h - c.drop)}` };
  }
  return { top: h, outline: [[x, h], [x1, h]], d: `L${x} ${Y(h)}L${x1} ${Y(h)}` };
}

/** One tower: its outline (open at the ground, where the shoreline runs) and its face's lines. */
function tower(t: Tower): { d: string; face: string } {
  const { x, w } = t;
  const x1 = x + w;
  const top = roof(t);
  let d = `M${x} ${SKY_GROUND}${top.d}L${x1} ${SKY_GROUND}`;
  if (t.mast) d += `M${r1(x + w / 2)} ${Y(t.h)}V${Y(t.h + t.mast)}`;
  let face = '';
  // The lowest roof edge: lines on the face stop under it.
  const eaves = Math.min(...top.outline.map(([, py]) => py));
  if (t.floors) for (let f = 16; f < eaves - 6; f += 16) face += `M${x} ${Y(f)}H${x1}`;
  if (t.notch) face += `M${x + t.notch} ${SKY_GROUND}V${Y(eaves)}M${x1 - t.notch} ${SKY_GROUND}V${Y(eaves)}`;
  if (t.fins) for (let i = 1; i < t.fins; i++) face += `M${r1(x + (w * i) / t.fins)} ${SKY_GROUND}V${Y(eaves)}`;
  return { d, face };
}

/** The CN Tower's profile: [height, half-width] from the ground to the tip, in metres. */
const CN: [number, number][] = [
  [0, 16],
  [60, 12.5],
  [200, 9],
  [330, 6.5],
  [334, 11],
  [339, 20],
  [341, 23],
  [349, 23],
  [352, 21],
  [358, 21],
  [362, 15],
  [365, 8],
  [367, 5],
  [440, 4],
  [441, 8],
  [448, 8],
  [451, 5],
  [453, 3],
  [478, 2.5],
  [480, 1.8],
  [515, 1.4],
  [517, 1],
  [553, 0.4],
];

function cnTower(): string {
  const left = CN.map(([h, hw]) => `${r1(CN_X - hw)} ${Y(h)}`);
  const right = [...CN].reverse().map(([h, hw]) => `${r1(CN_X + hw)} ${Y(h)}`);
  let d = `M${left.join('L')}L${right.join('L')}`;
  // The shaft's front edge, the pod's window bands and the SkyPod's deck.
  d += `M${CN_X} ${SKY_GROUND}V${Y(330)}`;
  for (const h of [341, 349, 352, 358]) {
    const hw = h === 341 || h === 349 ? 23 : 21;
    d += `M${r1(CN_X - hw)} ${Y(h)}H${r1(CN_X + hw)}`;
  }
  d += `M${r1(CN_X - 8)} ${Y(444)}H${r1(CN_X + 8)}`;
  return d;
}

/** Rogers Centre: walls, then the roof's three panels as arcs. */
const DOME = { x: 236, w: 210, wall: 34, h: 86 };
function dome(): string {
  const { x, w, wall, h } = DOME;
  const x1 = x + w;
  let d = `M${x} ${SKY_GROUND}V${Y(wall)}A${w / 2} ${h - wall} 0 0 1 ${x1} ${Y(wall)}V${SKY_GROUND}`;
  for (const rise of [36, 20]) d += `M${x} ${Y(wall)}A${w / 2} ${rise} 0 0 1 ${x1} ${Y(wall)}`;
  d += `M${x} ${Y(wall)}H${x1}M${x} ${Y(16)}H${x1}`;
  return d;
}

/** Every row of the city, back to front, with its depth (how faint its lines are). */
const ROWS = [
  { towers: BACK, depth: 3 },
  { towers: CORE, depth: 2 },
  { towers: SHORE, depth: 1 },
  { towers: FRONT, depth: 0 },
];

export type SkyLayer = { d: string; face: string; depth: number };

export const SKY_LAYERS: SkyLayer[] = ROWS.map(({ towers, depth }) => {
  const parts = towers.map(tower);
  let d = parts.map((p) => p.d).join('');
  if (depth === 0) d += cnTower() + dome();
  return { d, face: parts.map((p) => p.face).join(''), depth };
});

/* ── The lake: the city upside down, squashed and cut into ripples ─────────── */

/** How much the reflection is squashed: the CN Tower's reflection is this share of its height. */
const SQUASH = 0.4;
/** The lake's drawing is as deep as the CN Tower's reflection, plus a little. */
export const LAKE_H = Math.ceil(553 * SQUASH) + 4;

/** Which stretches of the shoreline have something standing at least `h` metres tall. */
function cover(h: number): [number, number][] {
  const spans: [number, number][] = [];
  for (const t of [...BACK, ...CORE, ...SHORE, ...FRONT]) {
    const out = roof(t).outline;
    if (Math.max(...out.map(([, py]) => py)) >= h) spans.push([t.x, t.x + t.w]);
  }
  // The dome is an ellipse above its walls.
  if (h <= DOME.h) {
    const half = DOME.w / 2;
    const k = h <= DOME.wall ? 1 : Math.sqrt(Math.max(0, 1 - ((h - DOME.wall) / (DOME.h - DOME.wall)) ** 2));
    spans.push([DOME.x + half - half * k, DOME.x + half + half * k]);
  }
  // The CN Tower: its half-width at that height.
  for (let i = 1; i < CN.length; i++) {
    const [h0, w0] = CN[i - 1];
    const [h2, w2] = CN[i];
    if (h >= h0 && h <= h2) {
      const hw = w0 + ((w2 - w0) * (h - h0)) / (h2 - h0 || 1);
      spans.push([CN_X - Math.max(hw, 1.5), CN_X + Math.max(hw, 1.5)]);
      break;
    }
  }
  spans.sort((a, b) => a[0] - b[0]);
  const merged: [number, number][] = [];
  for (const s of spans) {
    const last = merged[merged.length - 1];
    if (last && s[0] <= last[1] + 2) last[1] = Math.max(last[1], s[1]);
    else merged.push([...s]);
  }
  return merged;
}

/** A small fixed random sequence (mulberry32), so every build draws the same ripples. */
function random(seed: number) {
  return () => {
    seed |= 0;
    seed = (seed + 0x6d2b79f5) | 0;
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** The ripples in three bands, nearest the shore first (strongest). */
export const LAKE_BANDS: string[] = (() => {
  const rand = random(553);
  const bands = ['', '', ''];
  // Rows closer together near the shore, further apart out on the water.
  const rows: number[] = [];
  for (let d = 8, gap = 7; d < LAKE_H - 2; d += gap, gap *= 1.16) rows.push(r1(d));
  rows.forEach((depth, i) => {
    const shift = Math.sin(i * 1.9) * 5;
    const band = Math.min(2, Math.floor((depth / LAKE_H) * 3));
    let row = '';
    let pen: number | null = null;
    for (const [a, b] of cover(depth / SQUASH)) {
      // A narrow span (the tower's shaft, far out on the water) is one short ripple.
      if (b - a < 14) {
        const x = Math.round(a + shift);
        const len = Math.max(3, Math.round(b - a));
        row += pen === null ? `M${x} ${depth}h${len}` : `m${x - pen} 0h${len}`;
        pen = x + len;
        continue;
      }
      let x = Math.round(a + shift + rand() * 4);
      while (x < b + shift) {
        const end = Math.round(Math.min(x + 16 + rand() * (46 - depth / 6), b + shift));
        if (end - x > 2) {
          // The first ripple in a row is placed outright, the rest from the end of the one before.
          row += pen === null ? `M${x} ${depth}h${end - x}` : `m${x - pen} 0h${end - x}`;
          pen = end;
        }
        x = end + 4 + Math.round(rand() * (4 + depth / 10));
      }
    }
    bands[band] += row;
  });
  return bands;
})();

/* ── Lit windows, for the night pages (About, Vision) ─────────── */

/**
 * The window grid on a face: two rows of windows between each pair of floor lines (16 m apart), a column every 7 m, each
 * light 4 m square. A light is a short stroke 4 m thick, so a window is only `h4` in the path.
 */
const WIN = { band: 16, rows: [5, 11], pitch: 7, w: 4, h: 4, margin: 4 } as const;

export type SkyWindow = { x: number; y: number; depth: number; bright: boolean };

/** Does a nearer building hide the stretch [a, b] up to height `h`? (Its lowest roof edge is high enough.) */
function hidden(a: number, b: number, h: number, nearer: Tower[]): boolean {
  return nearer.some((t) => t.x <= a && t.x + t.w >= b && Math.min(...roof(t).outline.map(([, py]) => py)) >= h);
}

/**
 * Every lit window, row by row. A few towers stay dark, most have a scatter of lights and a few are busy; lit windows
 * often run in twos and threes along a floor, as offices do. Windows a nearer building hides are left out. The pod on the
 * CN Tower, its restaurant, is lit all round. A fixed random sequence, so every build lights the same windows.
 */
export const SKY_WINDOWS: SkyWindow[] = (() => {
  const rand = random(345);
  const out: SkyWindow[] = [];
  ROWS.forEach(({ towers, depth }, i) => {
    const nearer = ROWS.slice(i + 1).flatMap((r) => r.towers);
    for (const t of towers) {
      const dark = rand() < 0.2;
      // How busy the tower is: most are quiet, a few are lit up.
      const busy = 0.02 + rand() ** 3 * 0.24;
      if (dark) continue;
      const eaves = Math.min(...roof(t).outline.map(([, py]) => py));
      const cols = Math.floor((t.w - 2 * WIN.margin - WIN.w) / WIN.pitch) + 1;
      if (cols < 1) continue;
      const x0 = t.x + (t.w - ((cols - 1) * WIN.pitch + WIN.w)) / 2;
      // Lines on the face the windows keep clear of: First Canadian Place's notches, Royal Bank Plaza's facets.
      const lines: number[] = [];
      if (t.notch) lines.push(t.x + t.notch, t.x + t.w - t.notch);
      if (t.fins) for (let f = 1; f < t.fins; f++) lines.push(t.x + (t.w * f) / t.fins);
      for (let band = 0; band * WIN.band < eaves; band++) {
        for (const off of WIN.rows) {
          const low = band * WIN.band + off - WIN.h / 2;
          if (low + WIN.h > eaves - 6) continue;
          let run = false;
          for (let c = 0; c < cols; c++) {
            const x = r1(x0 + c * WIN.pitch);
            if (lines.some((l) => l > x - 1.5 && l < x + WIN.w + 1.5)) {
              run = false;
              continue;
            }
            run = rand() < (run ? 0.45 : busy);
            if (!run || hidden(x, x + WIN.w, low + WIN.h, nearer)) continue;
            out.push({ x, y: Y(low + WIN.h / 2), depth, bright: rand() < 0.7 });
          }
        }
      }
    }
  });
  // The CN Tower's pod, between the window bands drawn at 341 and 349 m.
  for (let x = CN_X - 19.5; x + WIN.w <= CN_X + 19.5; x += 5) out.push({ x: r1(x), y: Y(345), depth: 0, bright: true });
  return out;
})();

/** The lit windows of each row (same order as SKY_LAYERS), as two paths: the bright lights and the softer ones. */
export const SKY_LIGHTS: { bright: string; soft: string }[] = SKY_LAYERS.map(({ depth }) => {
  const path = (bright: boolean) => {
    let d = '';
    let pen: [number, number] | null = null;
    for (const w of SKY_WINDOWS.filter((w) => w.depth === depth && w.bright === bright)) {
      // The first light on a level is placed outright, the next ones along it from the end of the one before.
      d += pen && pen[1] === w.y ? `m${r1(w.x - pen[0])} 0h${WIN.w}` : `M${w.x} ${w.y}h${WIN.w}`;
      pen = [w.x + WIN.w, w.y];
    }
    return d;
  };
  return { bright: path(true), soft: path(false) };
});
/** How thick a light's stroke is: the window's height. */
export const SKY_LIGHT_H = WIN.h;

/** Every building's footprint and full height (a mast included), for the unit tests. */
export const SKY_TOWERS = [...BACK, ...CORE, ...SHORE, ...FRONT].map((t) => ({ x: t.x, w: t.w, top: t.h + (t.mast ?? 0) }));
/** The SkyTower's centre, over the second Λ. */
export const SKYTOWER_AT = SKYTOWER_X;
