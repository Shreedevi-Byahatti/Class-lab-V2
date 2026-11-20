#!/usr/bin/env node
// Cohesive painted-chibi art batch for "Robo and the Star-Lantern":
//   onboarding deck (5x 16:9) + maze scene (floor tile + 4 props) +
//   collectibles (gear/spring/lens) + a Robo walk-cycle sheet (4x7 attempt).
// Same fal.ai recipe as generate-robo-jr-art.mjs. ~$0.55.
//   FAL_KEY=$(grep ^FAL_KEY= api/.env | cut -d= -f2- | tr -d '"') node client/scripts/generate-robo-jr-art2.mjs

import { mkdir, writeFile } from "node:fs/promises";
import { existsSync } from "node:fs";
import sharp from "sharp";

// Retry any fetch on transient network errors (fal's queue occasionally times out).
async function rfetch(url, opts, tries = 5) {
  let last;
  for (let i = 0; i < tries; i++) {
    try { return await fetch(url, opts); }
    catch (e) { last = e; console.log(`  net retry ${i + 1}/${tries}: ${e.message}`); await new Promise((r) => setTimeout(r, 2500)); }
  }
  throw last;
}

const FAL_KEY = process.env.FAL_KEY;
if (!FAL_KEY) { console.error("FAL_KEY required"); process.exit(1); }
const OUTDIR = new URL("../public/robo/jr/", import.meta.url);

const STYLE = " Painted storybook children's picture-book illustration, warm and cozy, rounded friendly chibi, cool blue-purple moonlit night palette, gentle magical glow, no text, no words, no letters.";
const ROBO = "a cute friendly chibi robot named Robo, one big round head with a warm glowing pale-yellow smiley face screen, pastel metal-blue and cream body, a small antenna with a glowing bulb, big friendly eyes";

// ---- Onboarding deck (16:9, kept full) ----
const SLIDES = [
  { file: "slide-1.png", prompt: `Wide establishing shot: ${ROBO} stands tiny and alone at night in a huge magical moonlit garden, a big glowing moon, drifting fireflies, towering flowers taller than the robot.` + STYLE },
  { file: "slide-2.png", prompt: `${ROBO}'s three animal friends are lost and scattered in the dark garden at night: an orange tabby cat, a fluffy golden puppy, and a pastel unicorn, each peeking out scared from behind giant glowing leaves.` + STYLE },
  { file: "slide-3.png", prompt: `Close-up of a glowing golden star-shaped lantern being magically built from a shiny gear, a bouncy spring, and a round glass lens, floating in the night air, warm gold light against cool blue.` + STYLE },
  { file: "slide-4.png", prompt: `${ROBO} stands at the bottom of a tall dark tower at night, looking up bravely at a tiny scared green baby dragon stuck at the very top.` + STYLE },
  { file: "slide-5.png", prompt: `Big joyful celebration at dawn: a golden star-shaped lantern blazing bright, ${ROBO} in the middle with all four friends (orange cat, golden puppy, pastel unicorn, little green dragon) cheering together, confetti and sparkles.` + STYLE },
];

// ---- Maze scene: floor tile (kept full) + props (trimmed transparent) ----
const FLOOR = { file: "floor-night.png", aspect: "1:1", prompt: "Seamless tileable top-down overhead view of soft painted night garden grass ground with a faint dirt path, tiny glowing night flowers and dewdrops scattered, cool blue-purple moonlit tint, edges tile seamlessly, no characters, no text." + STYLE };
const PROPS = [
  { file: "prop-mushroom.png", prompt: "A single cute red-cap mushroom glowing with a soft warm light at night." + STYLE + " On a plain solid near-black background (#0a0a14), nothing else." },
  { file: "prop-flower.png", prompt: "A small cluster of glowing pale-blue night flowers on green stems." + STYLE + " On a plain solid near-black background (#0a0a14), nothing else." },
  { file: "prop-rock.png", prompt: "A rounded mossy grey garden rock at night." + STYLE + " On a plain solid near-black background (#0a0a14), nothing else." },
  { file: "prop-bush.png", prompt: "A small round leafy garden bush with a few tiny glowing berries at night." + STYLE + " On a plain solid near-black background (#0a0a14), nothing else." },
];
const COLLECT = [
  { file: "part-gear.png", prompt: "A single shiny golden gear cog glowing softly, floating." + STYLE + " On a plain solid near-black background (#0a0a14), nothing else." },
  { file: "part-spring.png", prompt: "A single bouncy blue coiled metal spring glowing softly, floating." + STYLE + " On a plain solid near-black background (#0a0a14), nothing else." },
  { file: "part-lens.png", prompt: "A single round glass lens in a gold rim, sparkling, floating." + STYLE + " On a plain solid near-black background (#0a0a14), nothing else." },
];
// ---- Robo walk-cycle sheet (attempt) ----
const SHEET = { file: "robot-sheet.png", aspect: "9:16", prompt:
  `A character sprite sheet of ${ROBO}. Arrange as a clean grid of 4 columns and 7 rows, 28 equal square cells, on a plain solid near-black background (#0a0a14) with clear dark gaps between every cell. `+
  `Row 1: Robo idle standing facing the viewer (4 gentle bob frames). Row 2: Robo walking to the RIGHT in profile (4 walk frames, legs and arms cycling). Row 3: Robo walking UP seen from behind (4 frames). Row 4: Robo walking DOWN toward the viewer (4 frames). Row 5: Robo celebrating with both arms up (4 frames). Row 6: Robo bonked and dizzy (4 frames). Row 7: Robo doing a happy hop jump (4 frames). `+
  `The exact same robot in every cell, evenly spaced, each robot fully centered inside its own cell. Simple flat painted chibi style, no text.` };

const MODEL = "fal-ai/nano-banana-2";
async function callFal({ prompt, aspect }) {
  const submit = await rfetch(`https://queue.fal.run/${MODEL}`, {
    method: "POST", headers: { "Authorization": `Key ${FAL_KEY}`, "Content-Type": "application/json" },
    body: JSON.stringify({ prompt, ...(aspect ? { aspect_ratio: aspect } : {}) }),
  });
  const sj = await submit.json();
  if (!submit.ok) throw new Error(`submit failed: ${JSON.stringify(sj)}`);
  const id = sj.request_id; console.log(`  req=${id}`);
  for (let i = 0; i < 90; i++) {
    await new Promise((r) => setTimeout(r, 2000));
    let stj; try {
      const st = await rfetch(`https://queue.fal.run/${MODEL}/requests/${id}/status`, { headers: { "Authorization": `Key ${FAL_KEY}` } });
      const txt = await st.text(); if (!txt) continue; stj = JSON.parse(txt);
    } catch { continue; }
    if (stj.status === "COMPLETED") break;
    if (stj.status === "FAILED") throw new Error(`failed: ${JSON.stringify(stj)}`);
  }
  const r = await rfetch(`https://queue.fal.run/${MODEL}/requests/${id}`, { headers: { "Authorization": `Key ${FAL_KEY}` } });
  const rj = await r.json();
  const url = rj.images?.[0]?.url ?? rj.image?.url;
  if (!url) throw new Error(`no url: ${JSON.stringify(rj)}`);
  return url;
}
const fetchBuf = async (url) => Buffer.from(await (await rfetch(url)).arrayBuffer());
const exists = (file) => existsSync(new URL(file, OUTDIR).pathname);
async function trim(srcBuf, outURL, size = 256) {
  const { data, info } = await sharp(srcBuf).ensureAlpha().raw().toBuffer({ resolveWithObject: true });
  for (let i = 0; i < data.length; i += 4) if (data[i] < 38 && data[i + 1] < 38 && data[i + 2] < 38) data[i + 3] = 0;
  await sharp(data, { raw: { width: info.width, height: info.height, channels: 4 } })
    .png().trim().resize(size, size, { fit: "contain", background: { r: 0, g: 0, b: 0, alpha: 0 } }).toFile(outURL);
}
async function saveFull(job) { if (exists(job.file)) { console.log(`  skip ${job.file} (exists)`); return; } const url = await callFal(job); const buf = await fetchBuf(url); await writeFile(new URL(job.file, OUTDIR), buf); console.log(`  saved ${job.file}`); }
async function saveTrim(job, size) { if (exists(job.file)) { console.log(`  skip ${job.file} (exists)`); return; } const url = await callFal(job); const buf = await fetchBuf(url); await trim(buf, new URL(job.file, OUTDIR).pathname, size); console.log(`  saved ${job.file} (trimmed)`); }

async function main() {
  await mkdir(OUTDIR, { recursive: true });
  const fails = [];
  const run = async (label, fn) => { try { await fn(); } catch (e) { console.log(`  FAILED ${label}: ${e.message}`); fails.push(label); } };
  for (const s of SLIDES) { console.log(`[slide] ${s.file}`); await run(s.file, () => saveFull({ ...s, aspect: "16:9" })); }
  console.log(`[floor] ${FLOOR.file}`); await run(FLOOR.file, () => saveFull(FLOOR));
  for (const p of PROPS) { console.log(`[prop] ${p.file}`); await run(p.file, () => saveTrim(p, 256)); }
  for (const c of COLLECT) { console.log(`[part] ${c.file}`); await run(c.file, () => saveTrim(c, 192)); }
  console.log(`[sheet] ${SHEET.file}`); await run(SHEET.file, () => saveFull(SHEET));
  console.log(fails.length ? `DONE with failures: ${fails.join(", ")}` : "DONE clean.");
}
main().catch((e) => { console.error(e); process.exit(1); });
