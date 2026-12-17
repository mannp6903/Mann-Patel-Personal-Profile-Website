/**
 * Round 20 "Depth": the design tokens, read from the page's CSS so the 3D layer has no colours or timings of its own
 * (gates C2 and M1 in spirit: one palette, one set of durations). Durations come back in seconds, for GSAP.
 */
const css = () => getComputedStyle(document.documentElement);

export const token = (name: string) => css().getPropertyValue(name).trim();

/** A CSS time ("800ms", or ".8s" as the built CSS writes it) in seconds. */
export const seconds = (v: string) => {
  const n = parseFloat(v) || 0;
  return /ms$/i.test(v.trim()) ? n / 1000 : n;
};

/** A duration token (--dur-1 … --dur-5, --stagger, --dur-page-in) in seconds. */
export const sec = (name: string) => seconds(token(name));

/** The brand's colours, as CSS colour strings Three.js can read. */
export const palette = () => ({
  lime: token('--signal') || 'rgb(212 248 74)',
  limeStrong: token('--signal-strong') || 'rgb(228 255 115)',
  cream: token('--paper') || 'rgb(242 241 236)',
  ink: token('--ink') || 'rgb(11 11 12)',
  paperText: token('--paper-text') || 'rgb(24 26 19)',
  /** The page's own paper and ink for this page's theme (cream and ink by day, black and cream at night). */
  bg: token('--bg') || 'rgb(242 241 236)',
  text: token('--text') || 'rgb(24 26 19)',
  day: document.documentElement.dataset.theme !== 'night',
});
