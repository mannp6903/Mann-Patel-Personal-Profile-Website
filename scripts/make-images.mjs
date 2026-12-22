// Generates the favicon PNGs, the 512 px logo and the default Open Graph image (1200×630).
// Run: npm run images   (when the favicon or Home's headline changes)
import sharp from 'sharp';
import { mkdir, readFile, writeFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import { renderOgCard } from './og-images.mjs';

const root = fileURLToPath(new URL('..', import.meta.url));
await mkdir(`${root}public/og`, { recursive: true });

// favicon.svg is the stacked MΛNN / PΛTEL icon (built by scripts/make-favicon.py).
// Google Search wants a square icon whose size is a multiple of 48 px and crops it to a circle;
// /favicon.ico is also the first place crawlers and older browsers look.
const favicon = await readFile(`${root}public/favicon.svg`);
const iconPng = (size) => sharp(favicon, { density: 1024 }).resize(size, size).png().toBuffer();
await writeFile(`${root}public/favicon-192.png`, await iconPng(192));
await writeFile(`${root}public/apple-touch-icon.png`, await iconPng(180));
// The business logo in structured data (src/data/site.ts → logo): the same icon, 512 × 512.
await writeFile(`${root}public/brand/mann-patel-logo.png`, await iconPng(512));
// A multi-size .ico (16, 32, 48 px) holding PNG images, which every current browser reads.
const icoSizes = [16, 32, 48];
const icoImages = await Promise.all(icoSizes.map(iconPng));
const icoHeader = Buffer.alloc(6 + 16 * icoSizes.length);
icoHeader.writeUInt16LE(0, 0); // reserved
icoHeader.writeUInt16LE(1, 2); // type: icon
icoHeader.writeUInt16LE(icoSizes.length, 4);
let icoOffset = icoHeader.length;
icoSizes.forEach((size, i) => {
  const entry = 6 + 16 * i;
  icoHeader.writeUInt8(size, entry); // width
  icoHeader.writeUInt8(size, entry + 1); // height
  icoHeader.writeUInt16LE(1, entry + 4); // colour planes
  icoHeader.writeUInt16LE(32, entry + 6); // bits per pixel
  icoHeader.writeUInt32LE(icoImages[i].length, entry + 8);
  icoHeader.writeUInt32LE(icoOffset, entry + 12);
  icoOffset += icoImages[i].length;
});
await writeFile(`${root}public/favicon.ico`, Buffer.concat([icoHeader, ...icoImages]));

// The shared sharing image, used only if a page's own can't be drawn at build time: the bricks from Home.
await writeFile(`${root}public/og/default.png`, await sharp(await renderOgCard({ title: 'I build websites.', scene: 'name', room: 'lime' })).png({ palette: true }).toBuffer());
console.log('wrote favicon.ico, favicon-192.png, apple-touch-icon.png, brand/mann-patel-logo.png, og/default.png');
