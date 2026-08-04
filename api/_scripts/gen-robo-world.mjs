// Generate a UNIQUE "twilight star-meadow" art set for Robo & the Lost Friends
// (NOT the Tiny mouse-garden). Test batch: ground backdrop + a glowing star-friend
// + a glowing crystal obstacle. Character/friend/crystal on green screen for keying.
// Reads FAL_KEY from api/.env. Usage: node _scripts/gen-robo-world.mjs (from api/)
import { fal } from "@fal-ai/client";
import { readFileSync, writeFileSync } from "node:fs";
const env = readFileSync(new URL("../.env", import.meta.url), "utf8");
const FAL_KEY = env.split("\n").find((l) => l.startsWith("FAL_KEY="))?.slice("FAL_KEY=".length).trim();
if (!FAL_KEY) { console.error("no FAL_KEY"); process.exit(1); }
fal.config({ credentials: FAL_KEY });

const CHAR = `chunky 16-bit pixel-art, thick dark outline, clean readable pixels, soft magical glow, cute and kid-friendly, on a FLAT UNIFORM PURE GREEN (#00FF00) background, centered, nothing else, no text, no words, no letters, no shadow on the ground`;
const JOBS = [
  { id: "twilight-ground", n: 2, ar: "1:1",
    prompt: `Top-down 16-bit pixel-art game ground tile of a dreamy TWILIGHT star-meadow: soft dark teal-and-emerald glowing grass at dusk, scattered tiny glowing dew dots and little fireflies, a gentle magical blue-purple ambient glow, cohesive cute pixel style. Fills the whole square edge to edge, seamless-looking, no characters, no text, no words, no UI, no border.` },
  { id: "star-friend", n: 2, ar: "1:1",
    prompt: `A cute little glowing STAR creature character with a happy smiling face, two big friendly eyes, tiny rounded arms and little feet, warm golden-yellow glow with a soft cyan sparkle. ${CHAR}` },
  { id: "crystal", n: 2, ar: "1:1",
    prompt: `A cute glowing violet-and-cyan CRYSTAL cluster (a soft obstacle), rounded gem shards with a gentle magical glow, friendly not scary. ${CHAR}` },
];
const endpoint = "fal-ai/nano-banana-2";
const OUT = "/private/tmp/claude-501/-Users-suneetjagdev-class-lab/8accc9f2-734e-486d-9c3e-2de310b5f870/scratchpad";
for (const job of JOBS) {
  const { request_id } = await fal.queue.submit(endpoint, { input: { prompt: job.prompt, num_images: job.n, output_format: "png", aspect_ratio: job.ar } });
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
    writeFileSync(`${OUT}/tw-${job.id}-${i + 1}.png`, buf);
    console.log(`[ok] tw-${job.id}-${i + 1}.png (${(buf.length / 1024).toFixed(0)} KB)`);
  }
}
console.log("done");
