// Generate the hero-comic-studio seed art (hero + strip) via fal.ai nano-banana-2.
// Reads FAL_KEY from api/.env (never printed). Writes local PNGs to
// client/public/demo/comic/ ONLY — no Supabase. Character consistency: "strip"
// uses "hero" as an edit reference.  Run: node api/_scripts/gen-comic-art.mjs
// (The NOVA/STATIC story panels belonged to the removed comic-origin lesson.)
import { fal } from "@fal-ai/client";
import { readFileSync, writeFileSync, mkdirSync } from "node:fs";

const env = readFileSync(new URL("../.env", import.meta.url), "utf8");
const FAL_KEY = env.split("\n").find((l) => l.startsWith("FAL_KEY="))?.slice("FAL_KEY=".length).trim();
if (!FAL_KEY) { console.error("no FAL_KEY"); process.exit(1); }
fal.config({ credentials: FAL_KEY });

const STYLE =
  "Bold modern superhero comic-book illustration, clean confident ink linework, flat vibrant saturated colors, dramatic rim lighting and glow, subtle halftone shading, high contrast, cinematic composition, professional digital comic art. VERY IMPORTANT: absolutely NO text, NO letters, NO words, NO speech bubbles, NO captions, NO logos, NO writing anywhere in the image.";
const SAFE = "Wholesome, kid-friendly, non-violent, bright and heroic.";

// key -> { chars, scene, aspect, refKey? }  (refKey pulls a previously-made image as an edit reference)
const JOBS = {
  "hero": { chars: "", aspect: "1:1", scene: "A single heroic full-body portrait of ONE brave teenager superhero in a vibrant comic-book style, dynamic confident pose, colorful costume with a cape and a glowing chest emblem, dramatic comic lighting, simple clean background — the star of a comic-book cover." },
  "strip": { chars: "", aspect: "1:1", refKey: "hero", scene: "ONE comic-book page divided into a clean even 2x2 grid of four separate action panels with bold thick solid black borders between them, showing the EXACT SAME superhero as the reference image (same face, same hair, same costume, same colours) across four dramatic moments: top-left a confident hero pose, top-right spotting danger, bottom-left leaping into action, bottom-right a triumphant victory. The identical hero in all four panels, four clearly distinct equal panels in a tidy 2x2 grid." },
};

const OUT = new URL("../../client/public/demo/comic/", import.meta.url);
mkdirSync(OUT, { recursive: true });
const urls = {};

// A ref image may come from THIS run (urls) or an earlier run's PNG on disk —
// upload the local file to fal storage so partial regens keep the same anchor.
async function refFor(key) {
  if (urls[key]) return urls[key];
  const path = new URL(`${key}.png`, OUT);
  const bytes = readFileSync(path);
  const blob = new Blob([bytes], { type: "image/png" });
  const url = await fal.storage.upload(blob);
  urls[key] = url;
  console.log(`  (uploaded local ${key}.png as ref)`);
  return url;
}

async function gen(key) {
  const j = JOBS[key];
  const refUrl = j.refKey ? await refFor(j.refKey) : null;
  const prompt = `${STYLE}\n\n${j.chars}\n\n${j.scene} ${SAFE}`.trim();
  const endpoint = refUrl ? "fal-ai/nano-banana-2/edit" : "fal-ai/nano-banana-2";
  const input = { prompt, num_images: 1, output_format: "png", aspect_ratio: j.aspect };
  if (refUrl) input.image_urls = [refUrl];
  console.log(`[gen] ${key} via ${endpoint}${refUrl ? ` (ref ${j.refKey})` : ""} ...`);
  const { request_id } = await fal.queue.submit(endpoint, { input });
  let url;
  for (let i = 0; i < 180; i++) {
    await new Promise((r) => setTimeout(r, 1000));
    const st = await fal.queue.status(endpoint, { requestId: request_id, logs: false });
    if (st.status === "COMPLETED") { const res = await fal.queue.result(endpoint, { requestId: request_id }); url = res?.data?.images?.[0]?.url ?? res?.images?.[0]?.url; break; }
    if (st.status === "FAILED") { console.error("FAILED", key, request_id); return; }
  }
  if (!url) { console.error("timeout", key); return; }
  urls[key] = url;
  const buf = Buffer.from(await (await fetch(url)).arrayBuffer());
  writeFileSync(new URL(`${key}.png`, OUT), buf);
  console.log(`  saved ${key}.png (${(buf.length / 1024 | 0)}KB)`);
}

// hero first (the reference), then strip. Pass keys as CLI args to regenerate
// only those (refs resolve from disk): node gen-comic-art.mjs strip
const order = process.argv.slice(2).length
  ? process.argv.slice(2)
  : ["hero", "strip"];
for (const k of order) { try { await gen(k); } catch (e) { console.error("ERR", k, e.message); } }
console.log("done:", order);
