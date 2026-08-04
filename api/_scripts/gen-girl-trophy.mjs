// Generate the GIRL-champion finale illustration (L13 "WORLD CHAMPIONS!") via fal
// nano-banana-2-edit, using the existing gold-trophy.png (the BOY lifting the cup)
// as the scene reference so the stadium/crowd/confetti/composition stay identical —
// only the trophy-lifter changes to the girl striker (dark ponytail + red tie, warm
// brown skin, blue star kit) so a girl-picker's finale matches her player.
// Reads FAL_KEY from api/.env (never printed). Writes local PNGs only, NO Supabase.
// Usage: node _scripts/gen-girl-trophy.mjs   (from api/ dir)
import { fal } from "@fal-ai/client";
import { readFileSync, writeFileSync } from "node:fs";

const env = readFileSync(new URL("../.env", import.meta.url), "utf8");
const FAL_KEY = env.split("\n").find((l) => l.startsWith("FAL_KEY="))?.slice("FAL_KEY=".length).trim();
if (!FAL_KEY) { console.error("no FAL_KEY"); process.exit(1); }
fal.config({ credentials: FAL_KEY });

const refPath = new URL("../../client/public/tiny/football/gold-trophy.png", import.meta.url);
const refBuf = readFileSync(refPath);
const refFile = new File([refBuf], "gold-trophy.png", { type: "image/png" });
const refUrl = await fal.storage.upload(refFile);
console.log("[ref] uploaded");

const PROMPT =
  `Use the reference image: a cute cartoon child football player in a blue jersey lifting the golden ` +
  `World Cup trophy overhead at the center of a packed floodlit stadium, on a green pitch with gold ` +
  `confetti falling, a cheering blurred crowd and national flags behind, warm sunset stadium lighting. ` +
  `Redraw the EXACT same scene — same stadium, same crowd, same confetti, same flags, same lighting, ` +
  `same golden trophy, same centered composition, same camera framing, same soft rounded 3D cartoon ` +
  `style — but the child lifting the trophy is now a GIRL: dark brown hair in a ponytail with a small ` +
  `red hair tie, warm brown skin, the same joyful proud smile, wearing the same royal-blue jersey with ` +
  `white shorts and a small gold star badge on the chest. Keep every other element of the scene ` +
  `identical and in the same place. No text, no words, no watermark, no letters.`;

const endpoint = "fal-ai/nano-banana-2/edit";
const input = { prompt: PROMPT, num_images: 2, output_format: "png", aspect_ratio: "16:9", image_urls: [refUrl] };

console.log("[gen] girl-trophy via", endpoint, "...");
const { request_id } = await fal.queue.submit(endpoint, { input });
let images;
for (let i = 0; i < 180; i++) {
  await new Promise((r) => setTimeout(r, 1000));
  const st = await fal.queue.status(endpoint, { requestId: request_id, logs: false });
  if (st.status === "COMPLETED") { const res = await fal.queue.result(endpoint, { requestId: request_id }); images = res?.data?.images ?? res?.images; break; }
  if (st.status === "FAILED") { console.error("FAILED", request_id); process.exit(1); }
}
if (!images?.length) { console.error("timeout", request_id); process.exit(1); }
const OUT = "/private/tmp/claude-501/-Users-suneetjagdev-class-lab/8accc9f2-734e-486d-9c3e-2de310b5f870/scratchpad";
for (let i = 0; i < images.length; i++) {
  const buf = Buffer.from(await (await fetch(images[i].url)).arrayBuffer());
  writeFileSync(`${OUT}/girl-trophy-${i + 1}.png`, buf);
  console.log(`[ok] girl-trophy-${i + 1}.png (${(buf.length / 1024).toFixed(0)} KB)`);
}
