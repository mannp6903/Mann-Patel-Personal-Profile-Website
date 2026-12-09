// LiquidMetal's own defaults: the look of liquid.paper.design (scale and speed as in Paper's "Default" preset), plus
// loopCycles, which only this tool uses (see lib/looping-liquid-metal.js). Settings files override any of these.
export const paperDefaults = Object.freeze({
  colorBack: '#AAAAAC',
  colorTint: '#FFFFFF',
  repetition: 2,
  softness: 0.1,
  shiftRed: 0.3,
  shiftBlue: 0.3,
  distortion: 0.07,
  contour: 0.4,
  angle: 70,
  speed: 1,
  scale: 0.6,
  loopCycles: 1,
});

/** Settings with every key present: the defaults, then whatever `partial` sets. */
export const withDefaults = (partial = {}) => ({ ...paperDefaults, ...partial });
