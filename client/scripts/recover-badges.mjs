#!/usr/bin/env node
// Recovery: pulls set-b's completed image by request_id (base endpoint —
// strip /edit), generates set-c fresh, then cuts all 3 strips into 9 badges.

import { writeFile, mkdir } from "node:fs/promises";
import { existsSync } from "node:fs";
import sharp from "sharp";

const FAL_KEY = process.env.FAL_KEY;
if (!FAL_KEY) { console.error("FAL_KEY required"); process.exit(1); }

// Known request IDs from the prior runs
const SET_B_REQUEST_ID = "019e5991-0426-78e0-9da7-fdcb2198e83f";
const BASE_MODEL = "fal-ai/nano-banana-2";

async function fetchResultByRequestId(model, requestId) {
  const r = await fetch(`https://queue.fal.run/${model}/requests/${requestId}`, {
    headers: { "Authorization": `Key ${FAL_KEY}` },
  });
  const txt = await r.text();
  if (!txt) throw new Error(`empty body status=${r.status}`);
  const j = JSON.parse(txt);
  const url = j.images?.[0]?.url ?? j.image?.url;
  if (!url) throw new Error(`no image url: ${JSON.stringify(j).slice(0, 200)}`);
  return url;
}

async function generateStrip({ prompt, aspect = "16:9" }) {
  const sub = await fetch(`https://queue.fal.run/${BASE_MODEL}`, {
    method: "POST",
    headers: { "Authorization": `Key ${FAL_KEY}`, "Content-Type": "application/json" },
    body: JSON.stringify({ prompt, aspect_ratio: aspect }),
  });
  const sj = await sub.json();
  const requestId = sj.request_id;
  console.log(`  request_id=${requestId}`);
  for (let i = 0; i < 60; i++) {
    await new Promise((r) => setTimeout(r, 2500));
    let stj;
    try {
      const st = await fetch(`https://queue.fal.run/${BASE_MODEL}/requests/${requestId}/status`, {
        headers: { "Authorization": `Key ${FAL_KEY}` },
      });
      const txt = await st.text();
      if (!txt) { console.log(`    [${i}] empty body, retry`); continue; }
      stj = JSON.parse(txt);
    } catch { continue; }
    console.log(`    [${i}] ${stj.status}`);
    if (stj.status === "COMPLETED") break;
    if (stj.status === "FAILED") throw new Error("failed");
  }
  return fetchResultByRequestId(BASE_MODEL, requestId);
}

async function downloadTo(url, path) {
  const buf = Buffer.from(await (await fetch(url)).arrayBuffer());
  await writeFile(path, buf);
  console.log(`  → ${path} (${buf.length} bytes)`);
}

const STYLE =
  "Discord-style achievement badges, all SAME consistent style: rounded squircle shape, " +
  "thick neon outer ring, soft inner glow, gradient backplate, vibrant Snap-style palette " +
  "(electric pinks, purples, yellows). 3D rendered with soft-light shading and gentle bloom. " +
  "Plain near-black background (#0a0a14) outside each badge. No text, no letters, icon only. " +
  "Horizontal strip of THREE separate badges in a 3-column grid, evenly spaced, each badge " +
  "fully inside its own square cell with a dark gap between them.";

const SET_C_PROMPT =
  `${STYLE} ` +
  `BADGE 1 (fiery orange/red backplate): single flame with embers. ` +
  `BADGE 2 (silver/white-gold backplate): one 5-pointed star with shimmer. ` +
  `BADGE 3 (deep gold backplate): one large 5-pointed star with radiating sun rays and stronger bloom.`;

const OUTPUTS = [
  { strip: "set-a", col: 0, file: "first-image.png" },
  { strip: "set-a", col: 1, file: "first-video.png" },
  { strip: "set-a", col: 2, file: "first-pdf.png" },
  { strip: "set-b", col: 0, file: "first-code.png" },
  { strip: "set-b", col: 1, file: "first-project.png" },
  { strip: "set-b", col: 2, file: "ai-wizard.png" },
  { strip: "set-c", col: 0, file: "streak-3.png" },
  { strip: "set-c", col: 1, file: "level-5.png" },
  { strip: "set-c", col: 2, file: "level-10.png" },
];

async function main() {
  // set-a already on disk
  if (!existsSync("/tmp/badges-set-a.png")) throw new Error("missing /tmp/badges-set-a.png — re-run base generator");

  // Recover set-b
  console.log("=== recovering set-b ===");
  const setBUrl = await fetchResultByRequestId(BASE_MODEL, SET_B_REQUEST_ID);
  await downloadTo(setBUrl, "/tmp/badges-set-b.png");

  // Generate set-c fresh (one $0.04 call)
  console.log("\n=== generating set-c ===");
  const setCUrl = await generateStrip({ prompt: SET_C_PROMPT });
  await downloadTo(setCUrl, "/tmp/badges-set-c.png");

  // Cut all 3
  console.log("\n=== cutting ===");
  const outDir = "client/public/badges";
  await mkdir(outDir, { recursive: true });
  for (const out of OUTPUTS) {
    const src = `/tmp/badges-${out.strip}.png`;
    const meta = await sharp(src).metadata();
    const cellW = Math.floor(meta.width / 3);
    const cellH = meta.height;
    const outPath = `${outDir}/${out.file}`;
    await sharp(src)
      .extract({ left: out.col * cellW, top: 0, width: cellW, height: cellH })
      .resize(512, 512, { fit: "contain", background: { r: 10, g: 10, b: 20, alpha: 0 } })
      .png()
      .toFile(outPath);
    console.log(`  → ${outPath}`);
  }
  console.log("\n✓ Done.");
}

main().catch((e) => { console.error("FAILED:", e); process.exit(1); });
