// Round 14 "Live" (11 Dec 2026, docs/34-live-redesign.md): the three "moments" around Mann's portrait on Home are crops
// of the real captures in src/assets/work (no mock-ups): Samp Hair & Spa's booking button, Nest & Rest's estimate and
// Krish Consultancy's WhatsApp button. Run `node scripts/make-moments.mjs` after replacing a capture.
// 18 Dec 2026: only Samp Hair & Spa's moment is still used (src/data/captures.ts); Nest & Rest's estimate and Krish's
// button moments went with the captures they were cut from.
import sharp from 'sharp';

const crops = [
  {
    // 3× capture of the phone screen (390 × 844 CSS px): the "Book an appointment" button with the salon's cream around it.
    from: 'src/assets/work/samp-hair-spa/preview-2026-12-10-mobile.png',
    to: 'src/assets/work/samp-hair-spa/moment-2026-12-10-book.png',
    rect: { left: 30, top: 1448, width: 786, height: 236 },
  },
];

for (const c of crops) {
  await sharp(c.from).extract(c.rect).png({ compressionLevel: 9 }).toFile(c.to);
  console.log(c.to, `${c.rect.width}×${c.rect.height}`);
}
