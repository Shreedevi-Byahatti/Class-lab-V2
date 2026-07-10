// One-off: derive a RAIL SPRITE SHEET for a story customer by EDITING its story
// slide — so the rail characters MATCH the slide characters the child just met
// (same faces, same outfits). Output is a green-screen 2×2 pose grid ready for
// slice_sheet.py keying. Writes to scratchpad for QA (NOT straight into the repo).
//
// Usage: node edit-cust.mjs <slidePath> <outPath> <"prompt">
import { fal } from "@fal-ai/client";
import fs from "fs";
const env = fs.readFileSync(new URL("../.env", import.meta.url), "utf8");
const FAL_KEY = env.split("\n").find((l) => l.startsWith("FAL_KEY="))?.slice("FAL_KEY=".length).trim();
if (!FAL_KEY) { console.error("no FAL_KEY"); process.exit(1); }
fal.config({ credentials: FAL_KEY });

const [slidePath, outPath, prompt, ar = "1:1"] = process.argv.slice(2);
if (!slidePath || !outPath || !prompt) { console.error("args: <slide> <out> <prompt> [aspect]"); process.exit(1); }

console.log("[edit] uploading", slidePath);
const buf = fs.readFileSync(slidePath);
const refUrl = await fal.storage.upload(new Blob([buf], { type: "image/png" }));
console.log("[edit] ref:", refUrl);

const input = { prompt, num_images: 1, output_format: "png", aspect_ratio: ar, image_urls: [refUrl] };
const { request_id } = await fal.queue.submit("fal-ai/nano-banana-2/edit", { input });
let url;
for (let i = 0; i < 180; i++) {
  await new Promise((r) => setTimeout(r, 1000));
  const st = await fal.queue.status("fal-ai/nano-banana-2/edit", { requestId: request_id, logs: false });
  if (st.status === "COMPLETED") { const res = await fal.queue.result("fal-ai/nano-banana-2/edit", { requestId: request_id }); url = res?.data?.images?.[0]?.url ?? res?.images?.[0]?.url; break; }
  if (st.status === "FAILED") { console.error("FAILED"); process.exit(1); }
}
if (!url) { console.error("timeout"); process.exit(1); }
fs.writeFileSync(outPath, Buffer.from(await (await fetch(url)).arrayBuffer()));
console.log("[ok] wrote", outPath);
