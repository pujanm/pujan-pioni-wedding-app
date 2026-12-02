import sharp from "sharp";
import { fileURLToPath } from "node:url";

const source = fileURLToPath(new URL("../public/images/wedding-logo.webp", import.meta.url));
const icon192 = fileURLToPath(new URL("../public/icon-192.png", import.meta.url));
const icon512 = fileURLToPath(new URL("../public/icon-512.png", import.meta.url));
const maskable512 = fileURLToPath(new URL("../public/icon-maskable-512.png", import.meta.url));

async function ivoryMark(size) {
  const { data, info } = await sharp(source)
    .resize({ width: size, height: size, fit: "contain" })
    .ensureAlpha()
    .raw()
    .toBuffer({ resolveWithObject: true });

  for (let index = 0; index < data.length; index += 4) {
    data[index] = 250;
    data[index + 1] = 248;
    data[index + 2] = 246;
  }

  return sharp(data, { raw: info }).png().toBuffer();
}

async function createIcon(output, canvasSize, markSize) {
  const mark = await ivoryMark(markSize);
  const offset = Math.round((canvasSize - markSize) / 2);
  await sharp({
    create: {
      width: canvasSize,
      height: canvasSize,
      channels: 4,
      background: "#4A2545",
    },
  })
    .composite([{ input: mark, left: offset, top: offset }])
    .png()
    .toFile(output);
}

await createIcon(icon192, 192, 150);
await createIcon(icon512, 512, 400);
await createIcon(maskable512, 512, 310);
console.log("Generated PWA icons from the wedding monogram.");
