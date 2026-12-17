/**
 * Round 20 "Depth": the MΛNN PΛTEL wordmark's outlines, the regular cut, copied from src/components/ui/Wordmark.astro
 * (tests/unit/depth-glyphs.test.ts keeps the two the same). Units: the wordmark's own (710 tall, y down).
 */
export interface Glyph {
  d: string;
  /** The letter's centre (x). */
  c: number;
  lam?: boolean;
}

export const LETTERS: Glyph[] = [
  { d: 'M92 710V0H212L439 616L665 0H785V710H699V160L496 710H381L178 160V710Z', c: 438 },
  { d: 'M1102 710 1358 0 1474 0 1582 299 1502 324 1416 75 1196 710ZM1603 359 1730 710 1636 710 1523 384Z', c: 1416, lam: true },
  { d: 'M2037 710V0H2159L2510 624V0H2596V710H2468L2123 98V710Z', c: 2316 },
  { d: 'M3020 710V0H3142L3493 624V0H3579V710H3451L3106 98V710Z', c: 3300 },
  {
    d: 'M4393 710V0H4648Q4767 0 4833 57Q4899 114 4899 215Q4899 318 4833 376Q4767 434 4648 434H4479V710ZM4479 350H4648Q4809 350 4809 215Q4809 84 4648 84H4479Z',
    c: 4646,
  },
  { d: 'M5131 710 5387 0 5503 0 5611 299 5531 324 5445 75 5225 710ZM5632 359 5759 710 5665 710 5552 384Z', c: 5445, lam: true },
  { d: 'M6117 710V84H5896V0H6424V84H6203V710Z', c: 6160 },
  { d: 'M6768 710V0H7214V84H6854V313H7202V395H6854V626H7222V710Z', c: 6995 },
  { d: 'M7631 710V0H7717V626H8072V710Z', c: 7851 },
];

/** The wordmark's extent (regular cut viewBox: 92 0 7980 710). */
export const WORDMARK = { x: 92, width: 7980, height: 710 };
