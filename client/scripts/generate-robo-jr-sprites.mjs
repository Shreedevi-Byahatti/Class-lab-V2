#!/usr/bin/env node
// Clean flat-chibi board sprites for robo-junior: gear/spring/lens parts + moon + door.
// Generated on PURE BLACK so the near-black alpha trims cleanly (no painterly halo).
//   FAL_KEY=$(grep ^FAL_KEY= api/.env | cut -d= -f2- | tr -d '"') node client/scripts/generate-robo-jr-sprites.mjs

import sharp from "sharp";
const FAL_KEY = process.env.FAL_KEY;
if (!FAL_KEY) { console.error("FAL_KEY required"); process.exit(1); }
const OUTDIR = new URL("../public/robo/jr/", import.meta.url);

const STYLE = " Simple cute flat cartoon chibi game icon, clean soft cel-shading, rounded friendly, children's storybook game asset, thick clean outline, NO glow, NO drop shadow, NO vignette, sharp clean edges. Centered single object on a pure flat solid pure-black background (#000000), absolutely nothing else in the frame, no text.";
const JOBS = [
  { file: "part-gear.png",  prompt: "A shiny golden gear cog." + STYLE },
  { file: "part-spring.png", prompt: "A springy blue coiled bouncy spring." + STYLE },
  { file: "part-lens.png",  prompt: "A round glass lens in a gold rim." + STYLE },
  { file: "target-moon.png", prompt: "A friendly glowing pale-yellow crescent moon with a tiny smile." + STYLE },
  { file: "target-door.png", prompt: "A cozy little wooden garden gate door with a round handle." + STYLE },
];

const MODEL = "fal-ai/nano-banana-2";
async function rfetch(u, o, t = 5) { let e; for (let i = 0; i < t; i++) { try { return await fetch(u, o); } catch (x) { e = x; await new Promise(r => setTimeout(r, 2500)); } } throw e; }
async function callFal(prompt) {
  const s = await rfetch(`https://queue.fal.run/${MODEL}`, { method: "POST", headers: { Authorization: `Key ${FAL_KEY}`, "Content-Type": "application/json" }, body: JSON.stringify({ prompt, aspect_ratio: "1:1" }) });
  const sj = await s.json(); if (!s.ok) throw new Error(JSON.stringify(sj));
  const id = sj.request_id; console.log(`  req=${id}`);
  for (let i = 0; i < 90; i++) { await new Promise(r => setTimeout(r, 2000)); let st; try { const r = await rfetch(`https://queue.fal.run/${MODEL}/requests/${id}/status`, { headers: { Authorization: `Key ${FAL_KEY}` } }); const t = await r.text(); if (!t) continue; st = JSON.parse(t); } catch { continue; } if (st.status === "COMPLETED") break; if (st.status === "FAILED") throw new Error(JSON.stringify(st)); }
  const r = await rfetch(`https://queue.fal.run/${MODEL}/requests/${id}`, { headers: { Authorization: `Key ${FAL_KEY}` } });
  const rj = await r.json(); const url = rj.images?.[0]?.url ?? rj.image?.url; if (!url) throw new Error("no url"); return url;
}
async function main() {
  for (const j of JOBS) {
    console.log(`[sprite] ${j.file}`);
    const url = await callFal(j.prompt);
    const buf = Buffer.from(await (await rfetch(url)).arrayBuffer());
    const { data, info } = await sharp(buf).ensureAlpha().raw().toBuffer({ resolveWithObject: true });
    // generous near-black cut (pure-black bg) then trim + resize
    for (let i = 0; i < data.length; i += 4) if (data[i] < 60 && data[i + 1] < 60 && data[i + 2] < 60) data[i + 3] = 0;
    await sharp(data, { raw: { width: info.width, height: info.height, channels: 4 } }).png().trim({ threshold: 10 }).resize(220, 220, { fit: "contain", background: { r: 0, g: 0, b: 0, alpha: 0 } }).toFile(new URL(j.file, OUTDIR).pathname);
    console.log(`  saved ${j.file}`);
  }
  console.log("DONE.");
}
main().catch(e => { console.error(e); process.exit(1); });
