#!/usr/bin/env node
/**
 * Derives web-ready brand assets from the source logo JPEG (opaque, near-black background).
 * Re-run after replacing public/brand/strativu-logo.jpg:  pnpm --filter @strativu/web brand:assets
 *
 * TEMPORARY: once a transparent SVG/PNG of the mark and wordmark exists, replace the outputs
 * (and src/components/brand/Logo.tsx) and delete this script.
 *
 * Outputs:
 *   public/brand/logo-lockup.png  trimmed mark + wordmark, background crushed to pure black
 *   src/app/icon.png              512px favicon/app icon (mark only on the page background)
 *   src/app/apple-icon.png        180px Apple touch icon
 *   public/brand/og-image.png     1200x630 Open Graph image
 */
import { fileURLToPath } from 'node:url';
import sharp from 'sharp';

const root = fileURLToPath(new URL('..', import.meta.url));
const SOURCE = `${root}public/brand/strativu-logo.jpg`;
const PAGE_BG = '#05080F';
/** Pixels at or below this level count as background (the JPEG is ~#000C14, not #000). */
const BLACK_POINT = 26;

/** Map [BLACK_POINT..255] to [0..255] so the background becomes exactly #000000. */
function crushBlacks(image) {
  const a = 255 / (255 - BLACK_POINT);
  return image.linear([a, a, a], [-BLACK_POINT * a, -BLACK_POINT * a, -BLACK_POINT * a]);
}

/** Bounding box of non-background pixels, optionally limited to a column range. */
async function contentBox(buffer, { fromX = 0, toX } = {}) {
  const { data, info } = await sharp(buffer)
    .greyscale()
    .raw()
    .toBuffer({ resolveWithObject: true });
  const lastX = toX ?? info.width - 1;
  let minX = Infinity,
    minY = Infinity,
    maxX = -1,
    maxY = -1;
  for (let y = 0; y < info.height; y++) {
    for (let x = fromX; x <= lastX; x++) {
      if (data[y * info.width + x] > 8) {
        minX = Math.min(minX, x);
        maxX = Math.max(maxX, x);
        minY = Math.min(minY, y);
        maxY = Math.max(maxY, y);
      }
    }
  }
  return { left: minX, top: minY, width: maxX - minX + 1, height: maxY - minY + 1 };
}

/** Column ranges that contain content, to split the mark from the wordmark. */
async function columnRuns(buffer) {
  const { data, info } = await sharp(buffer)
    .greyscale()
    .raw()
    .toBuffer({ resolveWithObject: true });
  const runs = [];
  let start = -1;
  for (let x = 0; x <= info.width; x++) {
    let on = false;
    if (x < info.width) {
      for (let y = 0; y < info.height && !on; y++) on = data[y * info.width + x] > 8;
    }
    if (on && start < 0) start = x;
    if (!on && start >= 0) {
      runs.push([start, x - 1]);
      start = -1;
    }
  }
  return runs;
}

const crushed = await crushBlacks(sharp(SOURCE)).png().toBuffer();

/**
 * Turns the black background into transparency: alpha comes from the brightest channel and the
 * colour is un-multiplied, so antialiased edges don't get a dark fringe.
 */
async function blackToAlpha(buffer) {
  const { data, info } = await sharp(buffer)
    .removeAlpha()
    .raw()
    .toBuffer({ resolveWithObject: true });
  const out = Buffer.alloc(info.width * info.height * 4);
  for (let i = 0, o = 0; i < data.length; i += 3, o += 4) {
    const peak = Math.max(data[i], data[i + 1], data[i + 2]);
    const alpha = Math.min(1, Math.max(0, (peak - 6) / 134));
    for (let c = 0; c < 3; c++)
      out[o + c] = alpha ? Math.min(255, Math.round(data[i + c] / alpha)) : 0;
    out[o + 3] = Math.round(alpha * 255);
  }
  return sharp(out, { raw: { width: info.width, height: info.height, channels: 4 } })
    .png({ compressionLevel: 9 })
    .toBuffer();
}

// 1. Lockup (mark + wordmark), trimmed with a little breathing room.
const all = await contentBox(crushed);
const pad = 8;
const lockup = await sharp(crushed)
  .extract({
    left: all.left - pad,
    top: all.top - pad,
    width: all.width + pad * 2,
    height: all.height + pad * 2,
  })
  .resize({ width: 640 })
  .png({ compressionLevel: 9 })
  .toBuffer();
await sharp(await blackToAlpha(lockup)).toFile(`${root}public/brand/logo-lockup.png`);

// 2. Mark only: the first (widest-left) run of columns is the tent mark.
const [markRun] = await columnRuns(crushed);
const markBox = await contentBox(crushed, { fromX: markRun[0], toX: markRun[1] });
const mark = await sharp(crushed).extract(markBox).png().toBuffer();

async function squareIcon(size, file) {
  const inner = Math.round(size * 0.78);
  const markImg = await sharp(mark)
    .resize({ width: inner, height: inner, fit: 'inside' })
    .toBuffer();
  await sharp({ create: { width: size, height: size, channels: 3, background: PAGE_BG } })
    // "lighten" over the page colour: black stays page-bg, the gradient stays as is.
    .composite([{ input: markImg, gravity: 'center', blend: 'lighten' }])
    .png({ compressionLevel: 9 })
    .toFile(file);
}
await squareIcon(512, `${root}src/app/icon.png`);
await squareIcon(180, `${root}src/app/apple-icon.png`);

// 3. Open Graph image.
const ogLogo = await sharp(lockup).resize({ width: 760 }).toBuffer();
await sharp({ create: { width: 1200, height: 630, channels: 3, background: PAGE_BG } })
  .composite([{ input: ogLogo, gravity: 'center', blend: 'lighten' }])
  .png({ compressionLevel: 9 })
  .toFile(`${root}public/brand/og-image.png`);

const meta = await sharp(`${root}public/brand/logo-lockup.png`).metadata();
console.log(`logo-lockup.png ${meta.width}x${meta.height}; mark box`, markBox);
