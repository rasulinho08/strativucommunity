#!/usr/bin/env node
/**
 * Derives web-ready brand assets from the Strativu Community logo JPEG (glowing blue mark on
 * an opaque black background). Re-run after replacing public/brand/community-logo.jpg:
 *   pnpm --filter @strativu/web brand:assets
 *
 * Outputs:
 *   public/brand/community-mark.png  trimmed mark, black turned into transparency (glow kept)
 *   src/app/icon.png                 512px favicon/app icon
 *   src/app/apple-icon.png           180px Apple touch icon
 *   public/brand/og-image.png        1200x630 Open Graph image (mark + "Strativu Community")
 *
 * public/brand/strativu-mark.png (the parent Strativu tent) is kept as is for "by Strativu".
 */
import { fileURLToPath } from 'node:url';
import sharp from 'sharp';

const root = fileURLToPath(new URL('..', import.meta.url));
const SOURCE = `${root}public/brand/community-logo.jpg`;
const PAGE_BG = '#07080A';

/** Alpha from the brightest channel, colour un-multiplied: no dark fringe on the glow. */
async function blackToAlpha(input) {
  const { data, info } = await sharp(input)
    .removeAlpha()
    .raw()
    .toBuffer({ resolveWithObject: true });
  const out = Buffer.alloc(info.width * info.height * 4);
  for (let i = 0, o = 0; i < data.length; i += 3, o += 4) {
    const peak = Math.max(data[i], data[i + 1], data[i + 2]);
    const alpha = Math.min(1, Math.max(0, (peak - 10) / 150));
    for (let c = 0; c < 3; c++)
      out[o + c] = alpha ? Math.min(255, Math.round(data[i + c] / alpha)) : 0;
    out[o + 3] = Math.round(alpha * 255);
  }
  return sharp(out, { raw: { width: info.width, height: info.height, channels: 4 } })
    .png()
    .toBuffer();
}

/** Bounding box of pixels whose alpha is above `min`. */
async function alphaBox(png, min = 24) {
  const { data, info } = await sharp(png).raw().toBuffer({ resolveWithObject: true });
  let minX = Infinity,
    minY = Infinity,
    maxX = -1,
    maxY = -1;
  for (let y = 0; y < info.height; y++)
    for (let x = 0; x < info.width; x++)
      if (data[(y * info.width + x) * 4 + 3] > min) {
        minX = Math.min(minX, x);
        maxX = Math.max(maxX, x);
        minY = Math.min(minY, y);
        maxY = Math.max(maxY, y);
      }
  return { left: minX, top: minY, width: maxX - minX + 1, height: maxY - minY + 1 };
}

const alpha = await blackToAlpha(SOURCE);
const box = await alphaBox(alpha);
const pad = Math.round(Math.max(box.width, box.height) * 0.04);
const side = Math.max(box.width, box.height) + pad * 2;
const cx = box.left + box.width / 2;
const cy = box.top + box.height / 2;
const meta0 = await sharp(alpha).metadata();
const left = Math.max(0, Math.round(cx - side / 2));
const top = Math.max(0, Math.round(cy - side / 2));
const mark = await sharp(alpha)
  .extract({
    left,
    top,
    width: Math.min(side, meta0.width - left),
    height: Math.min(side, meta0.height - top),
  })
  .resize({ width: 256, height: 256, fit: 'contain', background: { r: 0, g: 0, b: 0, alpha: 0 } })
  .png({ compressionLevel: 9 })
  .toBuffer();
await sharp(mark).toFile(`${root}public/brand/community-mark.png`);

async function squareIcon(size, file) {
  const inner = Math.round(size * 0.84);
  const img = await sharp(mark).resize({ width: inner, height: inner }).toBuffer();
  await sharp({ create: { width: size, height: size, channels: 4, background: PAGE_BG } })
    .composite([{ input: img, gravity: 'center' }])
    .png({ compressionLevel: 9 })
    .toFile(file);
}
await squareIcon(512, `${root}src/app/icon.png`);
await squareIcon(180, `${root}src/app/apple-icon.png`);

const ogMark = await sharp(mark).resize({ width: 300, height: 300 }).toBuffer();
const text = Buffer.from(`<svg xmlns="http://www.w3.org/2000/svg" width="620" height="300">
  <text x="0" y="150" font-family="Inter, sans-serif" font-weight="700" font-size="72" fill="#eff0f2" letter-spacing="-2">Strativu</text>
  <text x="0" y="232" font-family="Inter, sans-serif" font-weight="700" font-size="72" fill="#3fb5ff" letter-spacing="-2">Community</text>
</svg>`);
await sharp({ create: { width: 1200, height: 630, channels: 4, background: PAGE_BG } })
  .composite([
    { input: ogMark, left: 150, top: 165 },
    { input: text, left: 490, top: 150 },
  ])
  .png({ compressionLevel: 9 })
  .toFile(`${root}public/brand/og-image.png`);

console.log('community-mark.png 256x256; source box', box);
