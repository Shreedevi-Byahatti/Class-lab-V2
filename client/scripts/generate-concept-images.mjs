#!/usr/bin/env node
// Generates illustration images for concept theory bodies that currently use
// ASCII art. Same Discord-icon style as the wizard icons.
//
// v1: 1 image — the 2x2 panel-grid icon for the `slice` task.
// More can be added as new concepts replace text-art with real imagery.
//
// Run with:
//   FAL_KEY=$(grep ^FAL_KEY= .env.vercel.local | cut -d= -f2- | tr -d '"') \
//     node client/scripts/generate-concept-images.mjs

import { mkdir } from "node:fs/promises";
import sharp from "sharp";

const FAL_KEY = process.env.FAL_KEY;
if (!FAL_KEY) { console.error("FAL_KEY required"); process.exit(1); }

const ASSETS = [
  {
    file: "panel-grid-2x2.png",
    prompt:
      "Discord-style achievement icon: circular badge with thick neon outer ring, " +
      "soft inner glow, gradient backplate (vibrant magenta + violet), 3D rendered " +
      "with soft-light shading and gentle bloom. Inside the badge: a clean 2x2 grid " +
      "of four small comic-book panels, each panel a slightly different vibrant color " +
      "(top-left pink, top-right cyan, bottom-left yellow, bottom-right green), " +
      "separated by bold black grid lines. The 2x2 grid is the centerpiece of the icon. " +
      "Plain near-black background (#0a0a14) outside the badge. No text, no letters, " +
      "icon only.",
    aspect: "1:1",
    finalSize: 512,
  },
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
  const outDir = "client/public/icons/concepts";
  await mkdir(outDir, { recursive: true });
  for (const a of ASSETS) {
    console.log(`\n=== ${a.file} ===`);
    const url = await callFal({ prompt: a.prompt, aspect: a.aspect });
    const buf = Buffer.from(await (await fetch(url)).arrayBuffer());
    const outPath = `${outDir}/${a.file}`;
    await trimAndTransparentize(buf, outPath, a.finalSize);
    console.log(`  → ${outPath}`);
  }
  console.log(`\n✓ Done. ${ASSETS.length} concept images in ${outDir}/.`);
}

main().catch((e) => { console.error("FAILED:", e); process.exit(1); });
