// Cuts the magnified details that round 13 "Proof" shows beside each project (docs/33-proof-redesign.md) out of the
// dated captures, so a detail is the real screen, not a redrawing. Regions are in the capture's own pixels (2x).
// Run: node scripts/crop-details.mjs
import sharp from 'sharp';

const JOBS = [
  {
    from: 'src/assets/work/nest-and-rest/live-2026-12-18-price.png',
    to: 'src/assets/work/nest-and-rest/detail-2026-12-18-price.png',
    // The 3D home page's price builder: the steppers, the pets box and "$116 first visit, then $145"
    // (CSS 70,470 → 560,735 at 1440 × 900, scrolled to 5640).
    region: { left: 140, top: 940, width: 980, height: 530 },
  },
  {
    from: 'src/assets/work/nest-and-rest/live-2026-12-18-desktop.png',
    to: 'src/assets/work/nest-and-rest/detail-2026-12-18-owner.png',
    // The first screen's service line and "Done by Mann, the owner. From $145." (CSS 75,450 → 605,550).
    region: { left: 150, top: 900, width: 1060, height: 200 },
  },
  {
    from: 'src/assets/work/krish-consultancy/live-2026-12-18-quote.png',
    to: 'src/assets/work/krish-consultancy/detail-2026-12-18-whatsapp.png',
    // The quote pass's last row: "Your name", "Get my fare on WhatsApp" and the note under it (CSS 152,595 → 830,715).
    region: { left: 304, top: 1190, width: 1356, height: 240 },
  },
];

// Not here: detail-2026-12-18-checklist.png (Nest & Rest's kitchen checklist) was cut from the 2x "Kitchen" frame at
// CSS 75,250 → 435,645 (2x: left 150, top 500, 720 × 790) before that frame was halved into detail-2026-12-18-kitchen.png.

for (const job of JOBS) {
  const info = await sharp(job.from).extract(job.region).png({ compressionLevel: 9 }).toFile(job.to);
  console.log(job.to, `${info.width}×${info.height}`, `${Math.round(info.size / 1024)} KB`);
}
