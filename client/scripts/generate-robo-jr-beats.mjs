#!/usr/bin/env node
// Painted CONCEPT-BEAT images for robo-junior (replace the borrowed animated scenes).
// Each is a painted storybook MOMENT with the CORRECT content (night, real friend,
// correct direction, GO, dragon) — the visible caption carries the concept name.
// Plus: a clean part-lens, a brighter dusk garden scene, and a vertical climb scene.
//   FAL_KEY=$(grep ^FAL_KEY= api/.env | cut -d= -f2- | tr -d '"') node client/scripts/generate-robo-jr-beats.mjs

import { writeFile } from "node:fs/promises";
import { existsSync } from "node:fs";
import sharp from "sharp";
const FAL_KEY = process.env.FAL_KEY; if (!FAL_KEY) { console.error("FAL_KEY required"); process.exit(1); }
const OUTDIR = new URL("../public/robo/jr/", import.meta.url);
const exists = (f) => existsSync(new URL(f, OUTDIR).pathname);

const STYLE = " Painted storybook children's picture-book illustration, warm cozy, rounded friendly chibi, cool blue-purple moonlit night palette with warm gold glow, no text, no words, no letters.";
const ROBO = "a cute chibi robot named Robo, round head with a glowing pale-yellow smiley face screen, pastel metal-blue and cream body, small antenna with a glowing bulb";

// Concept beats (4:3, kept full — caption renders over them in-app)
const BEATS = [
  { file: "beat-ev-asleep.png", prompt: `${ROBO} curled up fast asleep on soft grass in a cozy moonlit night garden, gentle Zzz sleep bubbles floating up, peaceful and still.` + STYLE },
  { file: "beat-ev-wake.png", prompt: `${ROBO} just waking up wide-eyed and happy, stretching its arms up, as a big bright glowing round green button shines like a friendly sun above it in the night garden.` + STYLE },
  { file: "beat-seq-order.png", prompt: `${ROBO} walking along a glowing garden path at night that has three softly glowing round stepping-stones in a neat row leading straight up to a little wooden garden gate.` + STYLE },
  { file: "beat-turn-whiskers.png", prompt: `${ROBO} at the bottom-left, a glowing dotted path curving UP and then turning RIGHT across to an orange tabby cat sitting waiting on the right, moonlit night garden.` + STYLE },
  { file: "beat-turn-beep.png", prompt: `${ROBO} at the bottom-left, a glowing dotted path going RIGHT along the ground and then turning UP to a fluffy golden puppy waiting up high on the right, moonlit night garden.` + STYLE },
  { file: "beat-turn-glimmer.png", prompt: `${ROBO} at the bottom-right, a glowing dotted path going UP and then turning LEFT to a pastel unicorn waiting on the upper left, moonlit night garden.` + STYLE },
  { file: "beat-loop-pain.png", prompt: `${ROBO} looking tiny and tired with a worried face and sweat drops, standing at the bottom of a HUGE impossibly tall staircase of glowing steps that towers up into the night sky.` + STYLE },
  { file: "beat-loop-boing.png", prompt: `${ROBO} joyfully launching HIGH up into the air in one big bounce on a magical glowing coiled spring, leaping up toward a tiny happy green baby dragon waiting at the very top of a tall flowered tower, starry night.` + STYLE },
];
// Scenes
const SCENES = [
  { file: "floor-dusk.png", aspect: "1:1", prompt: "Seamless painted top-down overhead view of a BRIGHT magical twilight garden ground, soft glowing teal-green grass with a warm sandy path, lots of glowing yellow and pink flowers, gentle fireflies and sparkles, LIGHT and cheerful dusk palette (not dark), edges tile softly, no characters, no text." + STYLE },
  { file: "scene-climb.png", aspect: "9:16", prompt: "Painted view looking straight UP a tall magical flowered tower-trellis at night, glowing vines and blossoms climbing high, a soft winding path of glowing stepping stones leading up toward a bright warm glow at the very top, sense of great height, starry sky, no characters, no text." + STYLE },
];
const LENS = { file: "part-lens.png", prompt: "A single round glass lens in a shiny gold rim, simple cute flat cartoon chibi game icon, clean soft cel-shading, thick clean outline, NO glow, NO drop shadow, NO white box, NO frame, sharp clean edges. Centered on a pure flat solid pure-black background (#000000), absolutely nothing else, no text." };

const MODEL = "fal-ai/nano-banana-2";
async function rfetch(u, o, t = 5) { let e; for (let i = 0; i < t; i++) { try { return await fetch(u, o); } catch (x) { e = x; await new Promise(r => setTimeout(r, 2500)); } } throw e; }
async function callFal(prompt, aspect) {
  const s = await rfetch(`https://queue.fal.run/${MODEL}`, { method: "POST", headers: { Authorization: `Key ${FAL_KEY}`, "Content-Type": "application/json" }, body: JSON.stringify({ prompt, aspect_ratio: aspect }) });
  const sj = await s.json(); if (!s.ok) throw new Error(JSON.stringify(sj)); const id = sj.request_id; console.log(`  req=${id}`);
  for (let i = 0; i < 90; i++) { await new Promise(r => setTimeout(r, 2000)); let st; try { const r = await rfetch(`https://queue.fal.run/${MODEL}/requests/${id}/status`, { headers: { Authorization: `Key ${FAL_KEY}` } }); const t = await r.text(); if (!t) continue; st = JSON.parse(t); } catch { continue; } if (st.status === "COMPLETED") break; if (st.status === "FAILED") throw new Error(JSON.stringify(st)); }
  const r = await rfetch(`https://queue.fal.run/${MODEL}/requests/${id}`, { headers: { Authorization: `Key ${FAL_KEY}` } }); const rj = await r.json(); const url = rj.images?.[0]?.url ?? rj.image?.url; if (!url) throw new Error("no url"); return url;
}
const fetchBuf = async (u) => Buffer.from(await (await rfetch(u)).arrayBuffer());
async function main() {
  const fails = [];
  const run = async (label, fn) => { if (exists(label)) { console.log(`  skip ${label}`); return; } try { await fn(); } catch (e) { console.log(`  FAIL ${label}: ${e.message}`); fails.push(label); } };
  for (const b of BEATS) { console.log(`[beat] ${b.file}`); await run(b.file, async () => { const u = await callFal(b.prompt, "4:3"); await writeFile(new URL(b.file, OUTDIR), await fetchBuf(u)); console.log(`  saved ${b.file}`); }); }
  for (const s of SCENES) { console.log(`[scene] ${s.file}`); await run(s.file, async () => { const u = await callFal(s.prompt, s.aspect); await writeFile(new URL(s.file, OUTDIR), await fetchBuf(u)); console.log(`  saved ${s.file}`); }); }
  // lens: regenerate clean, force-overwrite (existing one is broken)
  console.log(`[lens] ${LENS.file}`);
  try {
    const u = await callFal(LENS.prompt, "1:1"); const buf = await fetchBuf(u);
    const { data, info } = await sharp(buf).ensureAlpha().raw().toBuffer({ resolveWithObject: true });
    for (let i = 0; i < data.length; i += 4) if (data[i] < 60 && data[i + 1] < 60 && data[i + 2] < 60) data[i + 3] = 0;
    await sharp(data, { raw: { width: info.width, height: info.height, channels: 4 } }).png().trim({ threshold: 10 }).resize(220, 220, { fit: "contain", background: { r: 0, g: 0, b: 0, alpha: 0 } }).toFile(new URL(LENS.file, OUTDIR).pathname);
    console.log("  saved part-lens.png (clean)");
  } catch (e) { console.log("  FAIL lens:", e.message); fails.push("part-lens.png"); }
  console.log(fails.length ? `DONE with failures: ${fails.join(", ")}` : "DONE clean.");
}
main().catch(e => { console.error(e); process.exit(1); });
