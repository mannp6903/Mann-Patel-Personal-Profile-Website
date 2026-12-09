// Paper Shaders' LiquidMetal fragment shader (Apache-2.0, https://github.com/paper-design/shaders), patched at
// runtime so it can loop seamlessly. Nothing else in the shader changes.
//
// Why: the shader moves its stripes by `t` (they repeat every 1.0 of t) but slides its noise field in a straight
// line, `snoise(uv - t)`, which never comes back to where it started. So no clip of it loops cleanly. The patch slides
// the noise round a circle instead, at the same speed, so everything repeats after `u_loopCycles` stripe cycles.
// With u_loopCycles = 0 the original straight-line drift is used: the image is then identical to <LiquidMetal>.
import { liquidMetalFragmentShader } from '@paper-design/shaders';

const NOISE_LINE = 'float noise = snoise(uv - t);';
const UNIFORM_LINE = 'uniform float u_angle;';

if (!liquidMetalFragmentShader.includes(NOISE_LINE) || !liquidMetalFragmentShader.includes(UNIFORM_LINE)) {
  throw new Error(
    'The installed @paper-design/shaders LiquidMetal shader has changed, so the loop patch no longer applies. ' +
      'Install the version in package.json (npm install), or update lib/looping-liquid-metal.js.',
  );
}

export const loopingLiquidMetalShader = liquidMetalFragmentShader.replace(UNIFORM_LINE, `${UNIFORM_LINE}\nuniform float u_loopCycles;`).replace(
  NOISE_LINE,
  `vec2 noiseDrift = vec2(t);
  if (u_loopCycles > 0.) {
    // Round a circle of the same speed as the straight drift (sqrt(2) per unit of t), once per loop.
    float loopAngle = TWO_PI * t / u_loopCycles;
    float loopRadius = 1.41421356 * u_loopCycles / TWO_PI;
    noiseDrift = loopRadius * vec2(sin(loopAngle), 1. - cos(loopAngle));
  }
  float noise = snoise(uv - noiseDrift);`,
);

/** The shader's clock: t = 0.3 × seconds × speed, and the stripes repeat every 1.0 of t. */
export const T_PER_SECOND = 0.3;

/** Seconds of shader time (speed 1) in one loop of `cycles` stripe cycles. */
export const loopShaderSeconds = (cycles) => cycles / T_PER_SECOND;

/** Real seconds one loop lasts when played at `speed`. */
export const loopSeconds = (cycles, speed) => loopShaderSeconds(cycles) / speed;
