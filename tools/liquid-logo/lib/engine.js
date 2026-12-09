// Mounts the (looping) LiquidMetal shader on an element, the same way <LiquidMetal> from @paper-design/shaders-react
// does: the same uniforms and the same image preprocessing (toProcessedLiquidMetal), so a look tuned here pastes
// straight into that React component. Shared by the studio (index.html) and the exporter (render.mjs).
import {
  ShaderMount,
  ShaderFitOptions,
  getShaderColorFromString,
  toProcessedLiquidMetal,
} from '@paper-design/shaders';
import { loopingLiquidMetalShader } from './looping-liquid-metal.js';

export { paperDefaults, withDefaults } from './defaults.js';

/** Settings → shader uniforms. `transparent` drops the background (the exporter composites it later). */
export function toUniforms(s, { transparent = false } = {}) {
  return {
    u_colorBack: transparent ? [0, 0, 0, 0] : getShaderColorFromString(s.colorBack),
    u_colorTint: getShaderColorFromString(s.colorTint),
    u_repetition: s.repetition,
    u_softness: s.softness,
    u_shiftRed: s.shiftRed,
    u_shiftBlue: s.shiftBlue,
    u_distortion: s.distortion,
    u_contour: s.contour,
    u_angle: s.angle,
    u_loopCycles: s.loopCycles ?? 0,
    u_isImage: true,
    u_shape: 0,
    // Sizing, as <LiquidMetal> with fit="contain"
    u_fit: ShaderFitOptions.contain,
    u_scale: s.scale,
    u_rotation: 0,
    u_offsetX: 0,
    u_offsetY: 0,
    u_originX: 0.5,
    u_originY: 0.5,
    u_worldWidth: 0,
    u_worldHeight: 0,
  };
}

/**
 * Where the logo sits in a width × height canvas: fit "contain", then `scale`, centred (as the shader places it).
 * The accent mask is drawn into this box. `image` is anything with naturalWidth/naturalHeight (or width/height).
 */
export function logoRect(width, height, image, scale) {
  const aspect = (image.naturalWidth || image.width) / (image.naturalHeight || image.height);
  let w = width;
  let h = width / aspect;
  if (h > height) {
    h = height;
    w = height * aspect;
  }
  w *= scale;
  h *= scale;
  return { x: (width - w) / 2, y: (height - h) / 2, w, h };
}

/** Runs Paper's preprocessing on a logo (PNG/SVG URL) and returns the loaded result as an <img>. */
export async function processLogo(url) {
  const { pngBlob } = await toProcessedLiquidMetal(url);
  const img = new Image();
  img.src = URL.createObjectURL(pngBlob);
  await img.decode();
  return img;
}

/**
 * @param {HTMLElement} el the element to fill (the canvas follows its size)
 * @param {object} settings
 * @param {HTMLImageElement} image from processLogo()
 * @param {{ transparent?: boolean, speed?: number, minPixelRatio?: number, maxPixelCount?: number, preserveDrawingBuffer?: boolean }} [options]
 */
export function mountLiquidLogo(el, settings, image, options = {}) {
  const { transparent = false, speed = settings.speed, minPixelRatio = 2, maxPixelCount, preserveDrawingBuffer = false } = options;
  let current = { ...settings };
  let currentTransparent = transparent;
  const mount = new ShaderMount(
    el,
    loopingLiquidMetalShader,
    { ...toUniforms(current, { transparent }), u_image: image },
    { preserveDrawingBuffer, premultipliedAlpha: true },
    speed,
    0,
    minPixelRatio,
    maxPixelCount,
    ['u_image'],
  );
  return {
    mount,
    update(next, { transparent: t = currentTransparent } = {}) {
      const speedChanged = next.speed !== current.speed;
      current = { ...next };
      currentTransparent = t;
      mount.setUniforms(toUniforms(current, { transparent: t }));
      if (speedChanged) mount.setSpeed(current.speed);
    },
    setImage(img) {
      mount.setUniforms({ u_image: img });
    },
    dispose: () => mount.dispose(),
  };
}
