#!/usr/bin/env node
// Generates art for the "Robo and the Star-Lantern" (robo-junior) lesson:
//   4 story illustrations (story-hook x3 + finale) → /public/robo/jr/*.png
//   1 chibi Robo hero sprite (trimmed transparent) → /public/robo/jr/robot.png
// Same fal.ai recipe as generate-default-pets.mjs (nano-banana-2).
//
// Cost: ~5 images x ~$0.04 = ~$0.20.
// Run:
//   FAL_KEY=$(grep ^FAL_KEY= api/.env | cut -d= -f2- | tr -d '"') \
//     node client/scripts/generate-robo-jr-art.mjs

import { mkdir, writeFile } from "node:fs/promises";
import sharp from "sharp";

const FAL_KEY = process.env.FAL_KEY;
if (!FAL_KEY) { console.error("FAL_KEY required"); process.exit(1); }

const OUTDIR = new URL("../public/robo/jr/", import.meta.url);

const STORY_STYLE =
  " Soft painted storybook illustration for young children, warm and cozy, " +
  "rounded friendly chibi characters, children's picture-book art, gentle glow, " +
  "no text, no words, no letters.";

// Story illustrations — full-bleed 4:3, no transparency (kept as-is).
const STORY = [
  { file: "hook-1.png", aspect: "4:3", prompt:
    "A small friendly round robot with a soft glowing face stands alone at night in a huge moonlit garden. Big moon, a few sleepy stars, tall flowers looming taller than the robot, fireflies. Mood: small, brave, a little lonely. Cool blue-purple night palette." + STORY_STYLE },
  { file: "hook-2.png", aspect: "4:3", prompt:
    "Three cute chibi animal friends scattered and hiding in a dark moonlit garden at night: an orange tabby cat, a small golden puppy, and a pastel unicorn, each peeking out nervously from behind giant flowers and leaves, a warm little glow around each one. Cool blue night palette." + STORY_STYLE },
  { file: "hook-3.png", aspect: "4:3", prompt:
    "A glowing golden star-shaped lantern, half-built from a gear, a spring, and a glass lens, floating over a dark winding garden path that leads up toward a tall tower where a tiny scared green baby dragon waits at the very top. Warm gold light cutting through the cool blue night." + STORY_STYLE },
  { file: "finale.png", aspect: "4:3", prompt:
    "A big glowing golden star-shaped lantern blazing bright over a cozy garden as night turns to soft warm dawn. A happy round robot in the middle surrounded by four cheering chibi friends: an orange cat, a golden puppy, a pastel unicorn, and a little green dragon. Confetti, sparkles, pure joy." + STORY_STYLE },
];

// Robo hero sprite — near-black bg so we can trim to transparent like the pets.
const ROBOT = {
  file: "robot.png", aspect: "1:1", prompt:
    "A single cute friendly cartoon robot mascot, SAME rounded chibi style as cute kid pets, " +
    "soft pastel metal-blue and cream colors, one big round head with a warm glowing smiley face screen, " +
    "a small round body, tiny arms, a little antenna with a glowing bulb, big sparkly friendly eyes, " +
    "kid-friendly, standing upright, full body centered, cheerful. " +
    "Plain near-black background (#0a0a14), nothing else in the frame, no text.",
};

const MODEL = "fal-ai/nano-banana-2";
async function callFal({ prompt, aspect }) {
  const submit = await fetch(`https://queue.fal.run/${MODEL}`, {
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
      const st = await fetch(`https://queue.fal.run/${MODEL}/requests/${requestId}/status`, {
        headers: { "Authorization": `Key ${FAL_KEY}` },
      });
      const txt = await st.text();
      if (!txt) continue;
      stj = JSON.parse(txt);
    } catch { continue; }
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

async function fetchBuf(url) {
  const res = await fetch(url);
  return Buffer.from(await res.arrayBuffer());
}

async function trimTransparent(srcBuf, outURL, finalSize = 512) {
  const { data, info } = await sharp(srcBuf).ensureAlpha().raw().toBuffer({ resolveWithObject: true });
  for (let i = 0; i < data.length; i += 4) {
    if (data[i] < 35 && data[i + 1] < 35 && data[i + 2] < 35) data[i + 3] = 0;
  }
  await sharp(data, { raw: { width: info.width, height: info.height, channels: 4 } })
    .png()
    .trim()
    .resize(finalSize, finalSize, { fit: "contain", background: { r: 0, g: 0, b: 0, alpha: 0 } })
    .toFile(outURL);
}

async function main() {
  await mkdir(OUTDIR, { recursive: true });
  for (const s of STORY) {
    console.log(`\n[story] ${s.file}`);
    const url = await callFal({ prompt: s.prompt, aspect: s.aspect });
    const buf = await fetchBuf(url);
    await writeFile(new URL(s.file, OUTDIR), buf);
    console.log(`  saved ${s.file} (${(buf.length / 1024) | 0} KB)`);
  }
  console.log(`\n[robot] ${ROBOT.file}`);
  const rurl = await callFal({ prompt: ROBOT.prompt, aspect: ROBOT.aspect });
  const rbuf = await fetchBuf(rurl);
  const outPath = new URL(ROBOT.file, OUTDIR).pathname;
  await trimTransparent(rbuf, outPath, 512);
  console.log(`  saved ${ROBOT.file} (trimmed transparent)`);
  console.log("\nDONE.");
}
main().catch((e) => { console.error(e); process.exit(1); });
