#!/usr/bin/env node
// Generates the Concy avatar used in the LabChat empty state.
// Writes to client/public/labchat-avatar.png. One-shot, $0.04.
//
// Run with:
//   FAL_KEY=$(grep ^FAL_KEY= .env.vercel | cut -d= -f2-) \
//     node client/scripts/generate-labchat-avatar.mjs

import { writeFile } from "node:fs/promises";

const FAL_KEY = process.env.FAL_KEY;
if (!FAL_KEY) { console.error("FAL_KEY required"); process.exit(1); }

const MODEL = "fal-ai/nano-banana-2";
const PROMPT =
  "Discord-style circular avatar of 'Concy' — a small round friendly creature mascot " +
  "for a kid-friendly coding chatbot. Soft pastel-mint hoodie with a tiny lightning-bolt " +
  "sticker on the chest, big curious black eyes, gentle smile, no visible mouth lines. " +
  "Soft watercolor + comic ink shading. CENTERED HEADSHOT, generous transparent-friendly " +
  "background (solid #11111b dark, no busy details). Square aspect, character framed " +
  "head-and-shoulders. Slightly glowing pink + yellow rim light for a Snap/Discord vibe.";

async function callFal({ prompt }) {
  const submit = await fetch(`https://queue.fal.run/${MODEL}`, {
    method: "POST",
    headers: { "Authorization": `Key ${FAL_KEY}`, "Content-Type": "application/json" },
    body: JSON.stringify({ prompt, aspect_ratio: "1:1" }),
  });
  const sj = await submit.json();
  if (!submit.ok) throw new Error(`submit failed: ${JSON.stringify(sj)}`);
  const requestId = sj.request_id;
  console.log(`[${MODEL}] request_id=${requestId}`);

  for (let i = 0; i < 60; i++) {
    await new Promise((r) => setTimeout(r, 2000));
    const st = await fetch(`https://queue.fal.run/${MODEL}/requests/${requestId}/status`, {
      headers: { "Authorization": `Key ${FAL_KEY}` },
    });
    const stj = await st.json();
    console.log(`  [${i}] ${stj.status}`);
    if (stj.status === "COMPLETED") break;
    if (stj.status === "FAILED") throw new Error(`failed: ${JSON.stringify(stj)}`);
  }

  const r = await fetch(`https://queue.fal.run/${MODEL}/requests/${requestId}`, {
    headers: { "Authorization": `Key ${FAL_KEY}` },
  });
  const rj = await r.json();
  const imageUrl = rj.images?.[0]?.url ?? rj.image?.url;
  if (!imageUrl) throw new Error(`no image url: ${JSON.stringify(rj)}`);
  return imageUrl;
}

async function main() {
  const url = await callFal({ prompt: PROMPT });
  console.log("image url:", url);
  const r = await fetch(url);
  const buf = Buffer.from(await r.arrayBuffer());
  const outPath = "client/public/labchat-avatar.png";
  await writeFile(outPath, buf);
  console.log(`✓ wrote ${outPath} (${buf.length} bytes)`);
}

main().catch((e) => { console.error("FAILED:", e); process.exit(1); });
