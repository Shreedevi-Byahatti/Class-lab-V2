#!/usr/bin/env node
// Generates 9 Discord-style achievement badges via fal.ai nano-banana-2.
// 3 strips × $0.04 = $0.12 total, then cut into 9 PNGs under client/public/badges/.
//
// Run with:
//   FAL_KEY=$(grep ^FAL_KEY= .env.vercel-prod | cut -d= -f2- | tr -d '"') \
//     node client/scripts/generate-badges.mjs

import { writeFile } from "node:fs/promises";
import sharp from "sharp";

const FAL_KEY = process.env.FAL_KEY;
if (!FAL_KEY) { console.error("FAL_KEY required"); process.exit(1); }

const STYLE =
  "Discord-style achievement badges, all SAME consistent style: rounded squircle shape, " +
  "thick neon outer ring, soft inner glow, gradient backplate, vibrant Snap-style palette " +
  "(electric pinks, purples, yellows). 3D rendered with soft-light shading and gentle bloom. " +
  "Plain near-black background (#0a0a14) outside each badge. No text, no letters, icon only. " +
  "Horizontal strip of THREE separate badges in a 3-column grid, evenly spaced, each badge " +
  "fully inside its own square cell with a dark gap between them.";

const STRIPS = [
  {
    name: "set-a",
    model: "fal-ai/nano-banana-2",
    aspect: "16:9",
    prompt:
      `${STYLE} ` +
      `BADGE 1 (pink/magenta backplate): paint palette icon. ` +
      `BADGE 2 (red/orange backplate): film clapperboard icon. ` +
      `BADGE 3 (yellow/gold backplate): open book with bookmark icon.`,
  },
  {
    name: "set-b",
    model: "fal-ai/nano-banana-2",
    aspect: "16:9",
    prompt:
      `${STYLE} ` +
      `BADGE 1 (green backplate): terminal window with a triangular play button icon. ` +
      `BADGE 2 (electric blue/purple backplate): rocket flying upward with motion trails. ` +
      `BADGE 3 (cyan/violet backplate): wizard hat with sparkles around it.`,
  },
  {
    name: "set-c",
    model: "fal-ai/nano-banana-2",
    aspect: "16:9",
    prompt:
      `${STYLE} ` +
      `BADGE 1 (fiery orange/red backplate): single flame with embers. ` +
      `BADGE 2 (silver/white-gold backplate): one 5-pointed star with shimmer. ` +
      `BADGE 3 (deep gold backplate): one large 5-pointed star with radiating sun rays and stronger bloom.`,
  },
];

const OUTPUTS = [
  // set-a (left, middle, right)
  { setName: "set-a", col: 0, file: "first-image.png" },
  { setName: "set-a", col: 1, file: "first-video.png" },
  { setName: "set-a", col: 2, file: "first-pdf.png" },
  // set-b
  { setName: "set-b", col: 0, file: "first-code.png" },
  { setName: "set-b", col: 1, file: "first-project.png" },
  { setName: "set-b", col: 2, file: "ai-wizard.png" },
  // set-c
  { setName: "set-c", col: 0, file: "streak-3.png" },
  { setName: "set-c", col: 1, file: "level-5.png" },
  { setName: "set-c", col: 2, file: "level-10.png" },
];

async function callFal({ model, prompt, image_url, aspect }) {
  const submit = await fetch(`https://queue.fal.run/${model}`, {
    method: "POST",
    headers: { "Authorization": `Key ${FAL_KEY}`, "Content-Type": "application/json" },
    body: JSON.stringify({
      prompt,
      ...(image_url ? { image_urls: [image_url] } : {}),
      ...(aspect ? { aspect_ratio: aspect } : {}),
    }),
  });
  const sj = await submit.json();
  if (!submit.ok) throw new Error(`submit failed: ${JSON.stringify(sj)}`);
  const requestId = sj.request_id;
  console.log(`  [${model}] request_id=${requestId}`);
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

async function main() {
  const generated = {};
  for (const strip of STRIPS) {
    console.log(`\n=== ${strip.name} ===`);
    const ref = strip.referenceFrom ? generated[strip.referenceFrom]?.url : undefined;
    if (strip.referenceFrom && !ref) throw new Error(`reference ${strip.referenceFrom} missing`);
    const url = await callFal({
      model: strip.model,
      prompt: strip.prompt,
      image_url: ref,
      aspect: strip.aspect,
    });
    const buf = Buffer.from(await (await fetch(url)).arrayBuffer());
    const path = `/tmp/badges-${strip.name}.png`;
    await writeFile(path, buf);
    console.log(`  → ${path} (${buf.length} bytes)`);
    generated[strip.name] = { url, path, buf };
  }

  // Cut each 3-column strip into individual badges
  console.log("\n=== cutting ===");
  const outDir = "client/public/badges";
  await import("node:fs/promises").then((fs) => fs.mkdir(outDir, { recursive: true }));
  for (const out of OUTPUTS) {
    const src = generated[out.setName].path;
    const meta = await sharp(src).metadata();
    const cellW = Math.floor(meta.width / 3);
    const cellH = meta.height;
    const outPath = `${outDir}/${out.file}`;
    await sharp(src)
      .extract({ left: out.col * cellW, top: 0, width: cellW, height: cellH })
      .resize(512, 512, { fit: "contain", background: { r: 17, g: 17, b: 27, alpha: 0 } })
      .png()
      .toFile(outPath);
    console.log(`  → ${outPath}`);
  }
  console.log(`\n✓ Done. 9 badges in ${outDir}/.`);
}

main().catch((e) => { console.error("FAILED:", e); process.exit(1); });
