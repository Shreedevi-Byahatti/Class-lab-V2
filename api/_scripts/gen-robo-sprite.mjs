// Generate a cute pixel-art ROBOT character (idle + celebrate) for the youngest
// Robo variant's maze hero, on a flat green screen for keying. Packed into the
// 4x7 sprite-sheet the MazeStage expects by pack-robo-sheet.py.
// Reads FAL_KEY from api/.env. Writes local PNGs only. Usage: node _scripts/gen-robo-sprite.mjs (from api/)
import { fal } from "@fal-ai/client";
import { readFileSync, writeFileSync } from "node:fs";
const env = readFileSync(new URL("../.env", import.meta.url), "utf8");
const FAL_KEY = env.split("\n").find((l) => l.startsWith("FAL_KEY="))?.slice("FAL_KEY=".length).trim();
if (!FAL_KEY) { console.error("no FAL_KEY"); process.exit(1); }
fal.config({ credentials: FAL_KEY });

const BASE = `A cute chunky 16-bit pixel-art video-game sprite of ONE friendly little robot: a rounded boxy head with two big round glowing cyan eyes, a short antenna with a round glowing tip, a small rounded light blue-grey metal body with a tiny heart-light on the chest, stubby arms and little rounded feet. Thick dark outline, clean readable pixels, soft cheerful colors, kid-friendly. The robot is CENTERED and full-body on a FLAT UNIFORM PURE GREEN (#00FF00) background, nothing else in the scene. No text, no words, no letters, no grid, no shadow on the ground.`;
const JOBS = [
  { id: "robo-idle", prompt: `${BASE} Front view, standing still, calm friendly smile in the eyes, arms relaxed at its sides.` },
  { id: "robo-cheer", prompt: `${BASE} Front view, both stubby arms raised UP celebrating, eyes as happy upward curves, joyful.` },
];
const endpoint = "fal-ai/nano-banana-2";
const OUT = "/private/tmp/claude-501/-Users-suneetjagdev-class-lab/8accc9f2-734e-486d-9c3e-2de310b5f870/scratchpad";
for (const job of JOBS) {
  const { request_id } = await fal.queue.submit(endpoint, { input: { prompt: job.prompt, num_images: 2, output_format: "png", aspect_ratio: "1:1" } });
  let images;
  for (let i = 0; i < 180; i++) {
    await new Promise((r) => setTimeout(r, 1000));
    const st = await fal.queue.status(endpoint, { requestId: request_id, logs: false });
    if (st.status === "COMPLETED") { const res = await fal.queue.result(endpoint, { requestId: request_id }); images = res?.data?.images ?? res?.images; break; }
    if (st.status === "FAILED") { console.error("FAILED", job.id); break; }
  }
  if (!images?.length) { console.error("timeout", job.id); continue; }
  for (let i = 0; i < images.length; i++) {
    const buf = Buffer.from(await (await fetch(images[i].url)).arrayBuffer());
    writeFileSync(`${OUT}/${job.id}-${i + 1}.png`, buf);
    console.log(`[ok] ${job.id}-${i + 1}.png (${(buf.length / 1024).toFixed(0)} KB)`);
  }
}
console.log("done");
