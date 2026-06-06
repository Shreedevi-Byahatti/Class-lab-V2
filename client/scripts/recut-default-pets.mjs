#!/usr/bin/env node
// fal returned a 2-row × 4-col grid (8 pets) instead of the requested
// single-row 4-up. Re-cut: just take the top row (the 4 we want),
// which already lines up with cat/dog/dragon/unicorn left-to-right.

import { mkdir } from "node:fs/promises";
import sharp from "sharp";

const OUTPUTS = [
  { row: 0, col: 0, file: "cat.png" },
  { row: 0, col: 1, file: "dog.png" },
  { row: 0, col: 2, file: "dragon.png" },
  { row: 0, col: 3, file: "unicorn.png" },
];

async function trimAndTransparentize(srcBuf, outPath, finalSize = 512) {
  const { data, info } = await sharp(srcBuf)
    .ensureAlpha()
    .raw()
    .toBuffer({ resolveWithObject: true });
  for (let i = 0; i < data.length; i += 4) {
    if (data[i] < 35 && data[i + 1] < 35 && data[i + 2] < 35) {
      data[i + 3] = 0;
    }
  }
  await sharp(data, {
    raw: { width: info.width, height: info.height, channels: 4 },
  })
    .png()
    .trim()
    .resize(finalSize, finalSize, {
      fit: "contain",
      background: { r: 0, g: 0, b: 0, alpha: 0 },
    })
    .toFile(outPath);
}

async function main() {
  const src = "/tmp/pets-set-a.png";
  const meta = await sharp(src).metadata();
  const ROWS = 2, COLS = 4;
  const cellW = Math.floor(meta.width / COLS);
  const cellH = Math.floor(meta.height / ROWS);
  const outDir = "client/public/pets";
  await mkdir(outDir, { recursive: true });
  for (const out of OUTPUTS) {
    const cellBuf = await sharp(src)
      .extract({ left: out.col * cellW, top: out.row * cellH, width: cellW, height: cellH })
      .png()
      .toBuffer();
    const outPath = `${outDir}/${out.file}`;
    await trimAndTransparentize(cellBuf, outPath, 512);
    console.log(`  → ${outPath}`);
  }
  console.log(`\n✓ Done.`);
}

main().catch((e) => { console.error("FAILED:", e); process.exit(1); });
