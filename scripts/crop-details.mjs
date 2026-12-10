// Cuts the magnified details that round 13 "Proof" shows beside each project (docs/33-proof-redesign.md) out of the
// dated captures, so a detail is the real screen, not a redrawing. Regions are in the capture's own pixels (2x).
// Run: node scripts/crop-details.mjs
import sharp from 'sharp';

const JOBS = [
  {
    from: 'src/assets/work/nest-and-rest/live-2026-12-10-desktop.png',
    to: 'src/assets/work/nest-and-rest/detail-2026-12-10-price.png',
    // "Your price, in seconds" and the $116 first-visit box (CSS 838,180 → 1265,376 at 1440 × 900).
    region: { left: 1676, top: 360, width: 854, height: 392 },
  },
  {
    from: 'src/assets/work/krish-consultancy/preview-2026-12-10-quote.png',
    to: 'src/assets/work/krish-consultancy/detail-2026-12-10-whatsapp.png',
    // The quote pass's last row: name, "Get my fare on WhatsApp" and the note under it (CSS 152,636 → 830,756).
    region: { left: 304, top: 1272, width: 1356, height: 240 },
  },
];

for (const job of JOBS) {
  const info = await sharp(job.from).extract(job.region).png({ compressionLevel: 9 }).toFile(job.to);
  console.log(job.to, `${info.width}×${info.height}`, `${Math.round(info.size / 1024)} KB`);
}
