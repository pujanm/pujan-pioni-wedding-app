import sharp from "sharp";
import { fileURLToPath } from "node:url";

const sourcePath = fileURLToPath(new URL("../public/images/wedding-logo.png", import.meta.url));
const outputPath = fileURLToPath(new URL("../public/images/wedding-logo.webp", import.meta.url));
const { data, info } = await sharp(sourcePath)
  .removeAlpha()
  .raw()
  .toBuffer({ resolveWithObject: true });

const output = Buffer.alloc(info.width * info.height * 4);
let minX = info.width;
let minY = info.height;
let maxX = 0;
let maxY = 0;

for (let y = 0; y < info.height; y += 1) {
  for (let x = 0; x < info.width; x += 1) {
    const sourceIndex = (y * info.width + x) * 3;
    const targetIndex = (y * info.width + x) * 4;
    const red = data[sourceIndex];
    const green = data[sourceIndex + 1];
    const blue = data[sourceIndex + 2];

    // The logo ink is lavender (blue and red above green); the paper is warm neutral.
    const chromaSignal = Math.max(0, blue - green) * 1.15 + Math.max(0, red - green) * 0.45;
    const rawAlpha = Math.max(0, Math.min(255, Math.round((chromaSignal - 4) * 9)));
    const alpha = rawAlpha < 20 ? 0 : rawAlpha < 80 ? 64 : rawAlpha < 150 ? 128 : rawAlpha < 220 ? 192 : 255;

    output[targetIndex] = 125;
    output[targetIndex + 1] = 82;
    output[targetIndex + 2] = 118;
    output[targetIndex + 3] = alpha;

    if (alpha > 14) {
      minX = Math.min(minX, x);
      minY = Math.min(minY, y);
      maxX = Math.max(maxX, x);
      maxY = Math.max(maxY, y);
    }
  }
}

if (minX > maxX || minY > maxY) throw new Error("Could not isolate logo artwork.");

const padding = 48;
const left = Math.max(0, minX - padding);
const top = Math.max(0, minY - padding);
const width = Math.min(info.width - left, maxX - minX + 1 + padding * 2);
const height = Math.min(info.height - top, maxY - minY + 1 + padding * 2);

await sharp(output, {
  raw: { width: info.width, height: info.height, channels: 4 },
})
  .extract({ left, top, width, height })
  .resize({ width: 720, height: 720, fit: "contain", background: { r: 0, g: 0, b: 0, alpha: 0 } })
  .webp({ quality: 90, alphaQuality: 100, effort: 6 })
  .toFile(outputPath);

console.log("Generated transparent wedding logo.");
