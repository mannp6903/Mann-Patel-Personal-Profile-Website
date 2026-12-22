import sharp from 'sharp';
const w='src/assets/work/', o='src/assets/pieces/pics/';
const wide={krish:'krish-consultancy/live-2026-12-18-desktop.png',nest:'nest-and-rest/live-2026-12-18-desktop.png',samp:'samp-hair-spa/preview-2026-10-31-desktop.png'};
const tall={krish:'krish-consultancy/live-2026-12-18-mobile.png',nest:'nest-and-rest/live-2026-12-18-mobile.png',samp:'samp-hair-spa/preview-2026-12-10-mobile.png'};
for (const [k,f] of Object.entries(wide)) await sharp(w+f).resize(1440,893,{fit:'cover',position:'top'}).webp({quality:78}).toFile(`${o}${k}-wide.webp`);
for (const [k,f] of Object.entries(tall)) await sharp(w+f).resize(640,1280,{fit:'cover',position:'top'}).webp({quality:76}).toFile(`${o}${k}-tall.webp`);
await sharp('src/assets/mann-patel-portrait.png').resize(1000,1000).webp({quality:80}).toFile(`${o}face.webp`);
