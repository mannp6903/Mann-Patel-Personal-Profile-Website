/** The pictures the bricks build, and the sharp ones the page shows once they have (src/assets/pieces/pics): three real
 *  screens, taken from the live sites on 22 Dec 2026, and a photo of Mann. Cut to the shapes in src/pieces/scenes.ts (RATIO).
 *    node tools/pieces/pics.mjs */
import fs from 'node:fs';
import sharp from 'sharp';

const from = 'src/assets/pieces/src/', to = 'src/assets/pieces/pics/';
fs.rmSync(to, { recursive: true, force: true });
fs.mkdirSync(to, { recursive: true });
/** Samp's screen stops above the salon's review score: that is theirs to show, not Mann's. */
const wide = { krish: [0, 0, 2880, 1786], nest: [0, 0, 2880, 1786], samp: [160, 0, 2580, 1600] };
const jobs = [];
for (const [n, [left, top, width, height]] of Object.entries(wide)) {
  const cut = () => sharp(`${from}${n}-2026-12-22-desktop.webp`).extract({ left, top, width, height });
  jobs.push(cut().resize(1440, 893, { fit: 'fill' }).webp({ quality: 78 }).toFile(`${to}${n}-wide.webp`));
  for (const w of [800, 1280, 1920, 2560]) jobs.push(cut().resize({ width: w }).avif({ quality: 52, effort: 5 }).toFile(`${to}${n}-wide-${w}.avif`));
  const phone = () => sharp(`${from}${n}-2026-12-22-phone.webp`).extract({ left: 0, top: 0, width: 1170, height: 1560 });
  jobs.push(phone().resize(768, 1024, { fit: 'fill' }).webp({ quality: 74 }).toFile(`${to}${n}-tall.webp`));
  for (const w of [480, 780, 1170]) jobs.push(phone().resize({ width: w }).avif({ quality: 48, effort: 5 }).toFile(`${to}${n}-tall-${w}.avif`));
}
jobs.push(sharp('src/assets/mann-patel-hero.jpg').extract({ left: 200, top: 60, width: 860, height: 860 }).webp({ quality: 78 }).toFile(`${to}face.webp`));
await Promise.all(jobs);
