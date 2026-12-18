// One-off image preparation. Run again when replacing the portrait:
//   npm run images -- "/path/to/new-photo.jpg"
// (in Docker: docker compose run --rm dev npm run images -- /app/new-photo.jpg)
//
// 1. Crops the source photo to a square (full width, positioned 10 % from the
//    top, the same framing as `object-position: 50% 10%` in the design) and
//    saves a 1008 px master to src/assets/portrait.jpg. Astro then generates
//    the AVIF/WebP/JPEG 1x/2x files from it at build time.
// 2. Renders favicon PNG/ICO fallbacks from public/favicon.svg.
// The original photo is only read, never modified.
import sharp from "sharp";
import { readFile, writeFile } from "node:fs/promises";

const root = new URL("../", import.meta.url);
const src = process.argv[2];

if (src) {
  const img = sharp(src).rotate(); // honour EXIF orientation
  const { width, height } = await img.metadata();
  const side = Math.min(width, height);
  const top = Math.round((height - side) * 0.1);
  const left = Math.round((width - side) * 0.5);
  await img
    .extract({ left, top, width: side, height: side })
    .resize(1008, 1008)
    .jpeg({ quality: 88, mozjpeg: true })
    .keepIccProfile()
    .toFile(new URL("src/assets/portrait.jpg", root).pathname);
  console.log(`portrait: ${width}x${height} -> crop ${side}px @ top ${top} -> src/assets/portrait.jpg`);
} else {
  console.log("no photo path given, skipping portrait (usage: npm run images -- <photo.jpg>)");
}

// Favicons from the SVG source
const svg = await readFile(new URL("public/favicon.svg", root));
await sharp(svg, { density: 600 }).resize(180, 180).png().toFile(new URL("public/apple-touch-icon.png", root).pathname);

// favicon.ico with a single embedded 32x32 PNG (valid ICO since Windows Vista, supported by all browsers)
const png32 = await sharp(svg, { density: 300 }).resize(32, 32).png().toBuffer();
const header = Buffer.alloc(6);
header.writeUInt16LE(0, 0); // reserved
header.writeUInt16LE(1, 2); // type: icon
header.writeUInt16LE(1, 4); // image count
const entry = Buffer.alloc(16);
entry.writeUInt8(32, 0); // width
entry.writeUInt8(32, 1); // height
entry.writeUInt8(0, 2); // palette
entry.writeUInt8(0, 3); // reserved
entry.writeUInt16LE(1, 4); // colour planes
entry.writeUInt16LE(32, 6); // bits per pixel
entry.writeUInt32LE(png32.length, 8);
entry.writeUInt32LE(6 + 16, 12); // data offset
await writeFile(new URL("public/favicon.ico", root), Buffer.concat([header, entry, png32]));
console.log("favicons: apple-touch-icon.png, favicon.ico");
