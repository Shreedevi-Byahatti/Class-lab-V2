#!/usr/bin/env node
// One-shot script: generate 3 mascot strips via fal.ai nano-banana-2 (+ /edit).
// Total cost: 3 × $0.04 = $0.12. Writes PNGs to /tmp/mascot-{locked|active|celebrated}-strip.png.
// Run with: FAL_KEY=... node client/scripts/generate-mascot-strips.mjs
//
// Next step after this: run `node client/scripts/cut-mascot-strips.mjs` to cut
// the 3 strips into 16 transparent PNGs under client/public/mascot/.

import { writeFile } from "node:fs/promises";

const FAL_KEY = process.env.FAL_KEY;
if (!FAL_KEY) {
  console.error("FAL_KEY env var required");
  process.exit(1);
}

const CHARACTER_BIBLE =
  "A small round friendly Studio-Ghibli-style hoodie creature mascot, " +
  "named 'Concy'. Big curious eyes, soft pastel-mint hoodie with a tiny lightning-bolt sticker, " +
  "stubby arms, no visible mouth except in expression-specific frames. " +
  "Soft watercolor + comic ink shading, cream/transparent background, character-consistent across all frames.";

const STRIPS = [
  {
    name: "locked",
    model: "fal-ai/nano-banana-2",
    aspect_ratio: "16:9",
    prompt:
      `${CHARACTER_BIBLE} ` +
      "4 horizontal frames in one image (1x4 grid), gentle dim color palette, mascot has eyes closed asleep. " +
      "Frame 1 (Python): mascot wearing a green snake-shaped scarf. " +
      "Frame 2 (Generative AI): mascot holding a glowing purple magic wand pointed downward. " +
      "Frame 3 (Design): mascot holding a small paintbrush. " +
      "Frame 4 (Engineering): mascot holding a wrench. " +
      "Each frame square, same lighting, same character pose silhouette, only accessory + faint background tint changes.",
  },
  {
    name: "active",
    model: "fal-ai/nano-banana-2/edit",
    aspect_ratio: "16:9",
    prompt:
      "Same mascot character as the reference image, but now in 8 frames arranged 4 columns × 2 rows. " +
      "TOP ROW (new/just-unlocked): eyes wide open with ✨ sparkles around them, slight smile, holding accessory excitedly. " +
      "BOTTOM ROW (unlocked/idle): confident closed-mouth smile + thumbs-up, accessory shown proudly. " +
      "Columns left-to-right always: green snake-scarf, glowing purple magic wand, paintbrush, wrench. " +
      "Character fully consistent with reference, brighter color palette, same comic-ink soft-watercolor style.",
    requiresReferenceFrom: "locked",
  },
  {
    name: "celebrated",
    model: "fal-ai/nano-banana-2/edit",
    aspect_ratio: "16:9",
    prompt:
      "Same mascot character as the reference image, 4 horizontal frames (1x4 grid). " +
      "Mascot hoisting accessory triumphantly overhead with a tiny gold trophy-glow halo + confetti specks. " +
      "Frames left-to-right: green snake-scarf, glowing purple magic wand, paintbrush, wrench. " +
      "Same color palette + character + style as reference.",
    requiresReferenceFrom: "locked",
  },
];

async function callFal({ model, prompt, image_url, aspect_ratio }) {
  // Submit
  const submit = await fetch(`https://queue.fal.run/${model}`, {
    method: "POST",
    headers: {
      "Authorization": `Key ${FAL_KEY}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      prompt,
      ...(image_url ? { image_urls: [image_url] } : {}),
      ...(aspect_ratio ? { aspect_ratio } : {}),
    }),
  });
  const submitJson = await submit.json();
  if (!submit.ok) throw new Error(`submit failed: ${JSON.stringify(submitJson)}`);
  const requestId = submitJson.request_id;
  console.log(`[${model}] submitted request_id=${requestId}`);

  // Poll
  for (let i = 0; i < 60; i++) {
    await new Promise((r) => setTimeout(r, 2000));
    const status = await fetch(`https://queue.fal.run/${model}/requests/${requestId}/status`, {
      headers: { "Authorization": `Key ${FAL_KEY}` },
    });
    const statusJson = await status.json();
    console.log(`  [${i}] status=${statusJson.status}`);
    if (statusJson.status === "COMPLETED") break;
    if (statusJson.status === "FAILED") throw new Error(`failed: ${JSON.stringify(statusJson)}`);
  }

  // Fetch result
  const result = await fetch(`https://queue.fal.run/${model}/requests/${requestId}`, {
    headers: { "Authorization": `Key ${FAL_KEY}` },
  });
  const resultJson = await result.json();
  const imageUrl = resultJson.images?.[0]?.url ?? resultJson.image?.url;
  if (!imageUrl) throw new Error(`no image url: ${JSON.stringify(resultJson)}`);
  return imageUrl;
}

async function downloadTo(url, path) {
  const r = await fetch(url);
  const buf = Buffer.from(await r.arrayBuffer());
  await writeFile(path, buf);
  console.log(`  → ${path} (${buf.length} bytes)`);
}

async function main() {
  const generated = {};
  for (const strip of STRIPS) {
    console.log(`\n=== ${strip.name} strip ===`);
    const referenceUrl = strip.requiresReferenceFrom
      ? generated[strip.requiresReferenceFrom]?.url
      : undefined;
    if (strip.requiresReferenceFrom && !referenceUrl) {
      throw new Error(`reference ${strip.requiresReferenceFrom} not yet generated`);
    }
    const imageUrl = await callFal({
      model: strip.model,
      prompt: strip.prompt,
      image_url: referenceUrl,
      aspect_ratio: strip.aspect_ratio,
    });
    const localPath = `/tmp/mascot-${strip.name}-strip.png`;
    await downloadTo(imageUrl, localPath);
    generated[strip.name] = { url: imageUrl, path: localPath };
  }
  console.log("\n✓ All 3 strips generated. Now run:");
  console.log("    node client/scripts/cut-mascot-strips.mjs");
}

main().catch((e) => {
  console.error("FAILED:", e);
  process.exit(1);
});
