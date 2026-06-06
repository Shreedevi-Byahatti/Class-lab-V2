#!/usr/bin/env node
// Generates the 4 default pet sprites used by App Lab's first-open picker
// (Cat, Dog, Dragon, Unicorn). Same recipe + trim pipeline as the wizard
// icon generator. Run ONCE; the resulting PNGs are committed to the repo.
//
// Cost: 1 strip × $0.04 = $0.04 (4-up grid). Pre-trimmed transparent.
//
// Run with:
//   cd /Users/paul/Documents/webinar/class-lab
//   FAL_KEY=$(grep ^FAL_KEY= .env.vercel.local | cut -d= -f2- | tr -d '"') \
//     node client/scripts/generate-default-pets.mjs

import { mkdir, writeFile } from "node:fs/promises";
import sharp from "sharp";

const FAL_KEY = process.env.FAL_KEY;
if (!FAL_KEY) { console.error("FAL_KEY required"); process.exit(1); }

const STRIP = {
  name: "pets-set-a",
  aspect: "16:9",
  prompt:
    "4 cute friendly cartoon pets, all SAME consistent rounded chibi style, " +
    "soft pastel colors, big sparkly eyes, friendly smile, kid-friendly. " +
    "ALL on plain near-black background (#0a0a14) — DARK GAPS between pets. " +
    "Horizontal row of 4 separate full-body pets in a 4-column grid, " +
    "evenly spaced, each pet centered in its own square cell with the " +
    "near-black background visible between them. " +
    "PET 1 (cat): an orange and white tabby kitten sitting upright. " +
    "PET 2 (dog): a fluffy golden retriever puppy sitting upright. " +
    "PET 3 (dragon): a small green friendly chubby baby dragon with tiny wings, sitting upright. " +
    "PET 4 (unicorn): a pastel pink and purple unicorn foal with a rainbow mane and a swirly horn, sitting upright.",
};

const OUTPUTS = [
  { col: 0, file: "cat.png" },
  { col: 1, file: "dog.png" },
  { col: 2, file: "dragon.png" },
  { col: 3, file: "unicorn.png" },
];

async function callFal({ prompt, aspect }) {
  const model = "fal-ai/nano-banana-2";
  const submit = await fetch(`https://queue.fal.run/${model}`, {
    method: "POST",
    headers: { "Authorization": `Key ${FAL_KEY}`, "Content-Type": "application/json" },
    body: JSON.stringify({ prompt, ...(aspect ? { aspect_ratio: aspect } : {}) }),
  });
  const sj = await submit.json();
  if (!submit.ok) throw new Error(`submit failed: ${JSON.stringify(sj)}`);
  const requestId = sj.request_id;
  console.log(`  request_id=${requestId}`);
  for (let i = 0; i < 60; i++) {
    await new Promise((r) => setTimeout(r, 2000));
    let stj;
    try {
      const st = await fetch(`https://queue.fal.run/${model}/requests/${requestId}/status`, {
        headers: { "Authorization": `Key ${FAL_KEY}` },
      });
      const txt = await st.text();
      if (!txt) { console.log(`    [${i}] empty body, retrying`); continue; }
      stj = JSON.parse(txt);
    } catch (e) {
      console.log(`    [${i}] poll error, retrying:`, e.message);
      continue;
    }
    console.log(`    [${i}] ${stj.status}`);
    if (stj.status === "COMPLETED") break;
    if (stj.status === "FAILED") throw new Error(`failed: ${JSON.stringify(stj)}`);
  }
  const r = await fetch(`https://queue.fal.run/${model}/requests/${requestId}`, {
    headers: { "Authorization": `Key ${FAL_KEY}` },
  });
  const rj = await r.json();
  const imageUrl = rj.images?.[0]?.url ?? rj.image?.url;
  if (!imageUrl) throw new Error(`no image url: ${JSON.stringify(rj)}`);
  return imageUrl;
}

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
  console.log(`=== generating ${STRIP.name} ===`);
  const url = await callFal({ prompt: STRIP.prompt, aspect: STRIP.aspect });
  const buf = Buffer.from(await (await fetch(url)).arrayBuffer());
  const stripPath = `/tmp/${STRIP.name}.png`;
  await writeFile(stripPath, buf);
  console.log(`  → ${stripPath} (${buf.length} bytes)`);

  console.log("\n=== cutting + trimming ===");
  const outDir = "client/public/pets";
  await mkdir(outDir, { recursive: true });
  const meta = await sharp(stripPath).metadata();
  const cellW = Math.floor(meta.width / 4);
  const cellH = meta.height;
  for (const out of OUTPUTS) {
    const cellBuf = await sharp(stripPath)
      .extract({ left: out.col * cellW, top: 0, width: cellW, height: cellH })
      .png()
      .toBuffer();
    const outPath = `${outDir}/${out.file}`;
    await trimAndTransparentize(cellBuf, outPath, 512);
    console.log(`  → ${outPath}`);
  }
  console.log(`\n✓ Done. 4 pet sprites in ${outDir}/.`);
}

main().catch((e) => { console.error("FAILED:", e); process.exit(1); });
