// Round 14 "Live" (11 Dec 2026, docs/34-live-redesign.md): the three "moments" around Mann's portrait on Home are crops
// of the real captures in src/assets/work (no mock-ups): Samp Hair & Spa's booking button, Nest & Rest's estimate and
// Krish Consultancy's WhatsApp button. Run `node scripts/make-moments.mjs` after replacing a capture.
import sharp from 'sharp';

const crops = [
  {
    // 3× capture of the phone screen (390 × 844 CSS px): the "Book an appointment" button with the salon's cream around it.
    from: 'src/assets/work/samp-hair-spa/preview-2026-12-10-mobile.png',
    to: 'src/assets/work/samp-hair-spa/moment-2026-12-10-book.png',
    rect: { left: 30, top: 1448, width: 786, height: 236 },
  },
  {
    // The estimate card alone, without the "Your price, in seconds" heading above it.
    from: 'src/assets/work/nest-and-rest/detail-2026-12-10-price.png',
    to: 'src/assets/work/nest-and-rest/moment-2026-12-10-price.png',
    rect: { left: 36, top: 95, width: 786, height: 276 },
  },
  {
    // The gold "Get my fare on WhatsApp" button.
    from: 'src/assets/work/krish-consultancy/detail-2026-12-10-whatsapp.png',
    to: 'src/assets/work/krish-consultancy/moment-2026-12-10-whatsapp.png',
    rect: { left: 776, top: 40, width: 566, height: 136 },
  },
];

for (const c of crops) {
  await sharp(c.from).extract(c.rect).png({ compressionLevel: 9 }).toFile(c.to);
  console.log(c.to, `${c.rect.width}×${c.rect.height}`);
}
