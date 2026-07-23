// Generate the GIRL striker sprite sheet via fal nano-banana-2-edit, using the
// existing striker_packed.png as the layout/style reference so the 3×2 pose grid
// stays aligned (idle, run, stride / kick, follow, celebrate — footballScene's
// STRIKER_POSE map). Output: a green-screen sheet, keyed + packed by
// slice-striker-girl.py into striker-girl_packed.png.
// Reads FAL_KEY from api/.env (never printed). Writes local PNGs only, NO Supabase.
// Usage: node _scripts/gen-striker-girl.mjs   (from api/ dir)
import { fal } from "@fal-ai/client";
import { readFileSync, writeFileSync } from "node:fs";

const env = readFileSync(new URL("../.env", import.meta.url), "utf8");
const FAL_KEY = env.split("\n").find((l) => l.startsWith("FAL_KEY="))?.slice("FAL_KEY=".length).trim();
if (!FAL_KEY) { console.error("no FAL_KEY"); process.exit(1); }
fal.config({ credentials: FAL_KEY });

// Flatten the reference onto FLAT GREEN first (the model would otherwise see the
// alpha as a baked checkerboard); done by the caller (slice-striker-girl.py --prep).
const refPath = new URL("../../scratch-striker-ref-green.png", import.meta.url);
const refBuf = readFileSync(refPath);
const refFile = new File([refBuf], "striker-ref-green.png", { type: "image/png" });
const refUrl = await fal.storage.upload(refFile);
console.log("[ref] uploaded");

const PROMPT =
  `Use the reference image: a 3x2 sprite sheet of ONE cartoon child football striker in six poses ` +
  `(top row: standing with ball, running, big stride; bottom row: kicking, follow-through, celebrating). ` +
  `Redraw the EXACT same sheet — same grid layout, same six poses in the same cells, same camera angle, ` +
  `same smooth rounded vector cartoon style, same blue jersey with white shorts kit, same proportions — ` +
  `but the player is now a GIRL: a dark ponytail with a red hair tie, warm brown skin, the same determined smile. ` +
  `Keep every pose position and silhouette matched to the reference cells so the frames animate identically. ` +
  `FLAT UNIFORM PURE GREEN background (#00FF00) everywhere behind the character, no checkerboard, no gradients, ` +
  `no text, no words, no watermark, no grid lines.`;

const endpoint = "fal-ai/nano-banana-2/edit";
const input = { prompt: PROMPT, num_images: 1, output_format: "png", aspect_ratio: "1:1", image_urls: [refUrl] };

console.log("[gen] striker-girl sheet via", endpoint, "...");
const { request_id } = await fal.queue.submit(endpoint, { input });
let url;
for (let i = 0; i < 120; i++) {
  await new Promise((r) => setTimeout(r, 1000));
  const st = await fal.queue.status(endpoint, { requestId: request_id, logs: false });
  if (st.status === "COMPLETED") { const res = await fal.queue.result(endpoint, { requestId: request_id }); url = res?.data?.images?.[0]?.url ?? res?.images?.[0]?.url; break; }
  if (st.status === "FAILED") { console.error("FAILED", request_id); process.exit(1); }
}
if (!url) { console.error("timeout", request_id); process.exit(1); }
const buf = Buffer.from(await (await fetch(url)).arrayBuffer());
writeFileSync(new URL("../../scratch-striker-girl-raw.png", import.meta.url), buf);
console.log(`[ok] scratch-striker-girl-raw.png (${(buf.length / 1024).toFixed(0)} KB)`);
