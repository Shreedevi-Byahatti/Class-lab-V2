#!/usr/bin/env node
// Cuts the 3 strips produced by generate-mascot-strips.mjs into 16 individual
// transparent PNGs at client/public/mascot/{state}-{category}.png.
//
// Layout assumptions (the prompts in generate-mascot-strips.mjs enforce these):
//   - locked strip:      1 row × 4 cols   (states all = "locked")
//   - active strip:      2 rows × 4 cols  (row 0 = "new", row 1 = "unlocked")
//   - celebrated strip:  1 row × 4 cols   (states all = "celebrated")
//   - Column order in EVERY strip: python, gen-ai, design, engineering
//
// Run with: node client/scripts/cut-mascot-strips.mjs
// Requires `sharp` — `pnpm add -D sharp` if not present.

import sharp from "sharp";
import { mkdir } from "node:fs/promises";
import { existsSync } from "node:fs";

const COLS = ["python", "gen-ai", "design", "engineering"];
const STRIPS = [
  { name: "locked",      src: "/tmp/mascot-locked-strip.png",      rows: ["locked"] },
  { name: "active",      src: "/tmp/mascot-active-strip.png",      rows: ["new", "unlocked"] },
  { name: "celebrated",  src: "/tmp/mascot-celebrated-strip.png",  rows: ["celebrated"] },
];

const OUT_DIR = "client/public/mascot";

async function cutStrip({ src, rows }) {
  if (!existsSync(src)) {
    console.error(`MISSING: ${src} — run generate-mascot-strips.mjs first`);
    return;
  }
  const meta = await sharp(src).metadata();
  const cellW = Math.floor(meta.width / COLS.length);
  const cellH = Math.floor(meta.height / rows.length);

  for (let r = 0; r < rows.length; r++) {
    for (let c = 0; c < COLS.length; c++) {
      const state = rows[r];
      const category = COLS[c];
      const outPath = `${OUT_DIR}/${state}-${category}.png`;
      await sharp(src)
        .extract({ left: c * cellW, top: r * cellH, width: cellW, height: cellH })
        .resize(512, 512, { fit: "contain", background: { r: 0, g: 0, b: 0, alpha: 0 } })
        .png()
        .toFile(outPath);
      console.log(`  → ${outPath} (${cellW}×${cellH} cropped from ${src})`);
    }
  }
}

async function main() {
  await mkdir(OUT_DIR, { recursive: true });
  for (const strip of STRIPS) {
    console.log(`\n=== cutting ${strip.name} ===`);
    await cutStrip(strip);
  }
  console.log(`\n✓ Done. ${STRIPS.flatMap((s) => s.rows).length * COLS.length} PNGs in ${OUT_DIR}/.`);
  console.log("Update ConceptCard.tsx to render <img src='/mascot/{state}-{category}.png'> instead of the emoji.");
}

main().catch((e) => {
  console.error("FAILED:", e);
  process.exit(1);
});
