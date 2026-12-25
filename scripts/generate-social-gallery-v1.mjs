import sharp from 'sharp';
import { fileURLToPath } from 'node:url';

// Photo-free social preview: only the site's crest and the gallery title.
const crest = await sharp(fileURLToPath(new URL('../assets/brand/foa-logo-ivory.svg', import.meta.url)))
  .resize(360, 360).png().toBuffer();
const layout = Buffer.from(`<svg xmlns="http://www.w3.org/2000/svg" width="1200" height="630" viewBox="0 0 1200 630">
  <rect width="1200" height="630" fill="#0b3826"/>
  <rect x="24" y="24" width="1152" height="582" rx="15" fill="none" stroke="#b99a5b" stroke-width="2"/>
  <text x="76" y="258" fill="#edcb83" font-family="DejaVu Sans" font-size="31" font-weight="bold" letter-spacing="1">THE FRIENDS OF ASHLEY</text>
  <text x="70" y="361" fill="#fff3d5" font-family="DejaVu Serif" font-size="93">Photo gallery</text>
  <path d="M76 400h430" fill="none" stroke="#b99a5b" stroke-width="2"/>
</svg>`);
await sharp(layout).composite([{ input: crest, left: 757, top: 135 }]).jpeg({ quality: 91, mozjpeg: true })
  .toFile(fileURLToPath(new URL('../assets/social/gallery-v1.jpg', import.meta.url)));
