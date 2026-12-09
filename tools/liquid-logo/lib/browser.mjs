// Headless Chromium for make-logo.mjs and render.mjs. Uses the repo's own @playwright/test (a root devDependency, so
// `npm ci` at the repo root and `npx playwright install chromium` cover it), or a global `playwright` as a fallback.
import { createRequire } from 'node:module';

const require = createRequire(import.meta.url);

export async function launchChromium() {
  let playwright;
  for (const name of ['@playwright/test', 'playwright']) {
    try {
      playwright = require(name);
      break;
    } catch {}
  }
  if (!playwright) {
    throw new Error('Playwright not found. Run `npm ci` at the repo root, then `npx playwright install chromium`.');
  }
  return playwright.chromium.launch({
    executablePath: process.env.PLAYWRIGHT_CHROMIUM_PATH || undefined,
    // WebGL in headless Chromium: use the GPU when there is one, else the SwiftShader software renderer.
    args: ['--enable-unsafe-swiftshader', '--ignore-gpu-blocklist', '--enable-webgl'],
  });
}
