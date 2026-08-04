// Generate robo-junior's warm-day targets/friends as chunky 16-bit pixel-art
// sprites on a flat green screen (keyed to transparent later). Matches the
// existing Robo sprite's style so the cast coheres. Writes raw PNGs to rj-art/.
import { fal } from "@fal-ai/client";
import { readFileSync, writeFileSync } from "node:fs";
const env = readFileSync("/Users/suneetjagdev/class-lab-hawkeye/api/.env", "utf8");
const FAL_KEY = env.split("\n").find((l) => l.startsWith("FAL_KEY="))?.slice("FAL_KEY=".length).trim();
if (!FAL_KEY) { console.error("no FAL_KEY"); process.exit(1); }
fal.config({ credentials: FAL_KEY });

const STYLE = `chunky cute 16-bit pixel-art video-game sprite, thick dark outline, clean readable pixels, soft cheerful warm daytime colors, kid-friendly. CENTERED and full on a FLAT UNIFORM PURE GREEN (#00FF00) background, nothing else. No text, no words, no letters, no grid, no drop shadow on the ground.`;
const JOBS = [
  { id: "sun", prompt: `A happy glowing morning SUN with a friendly smiling face and warm rounded rays, bright golden-yellow and orange. ${STYLE}` },
  { id: "door", prompt: `A cute welcoming little wooden HOUSE DOOR standing open, warm brown wood with a round golden doorknob and a small window, cheerful. ${STYLE}` },
  { id: "whiskers", prompt: `A cute chubby sleepy GINGER CAT named Whiskers sitting upright, big round eyes, little pink nose, stripy orange fur, friendly. ${STYLE}` },
  { id: "beep", prompt: `A cute bouncy little brown PUPPY named Beep, floppy ears, big happy eyes, tongue out, tiny wagging tail, joyful. ${STYLE}` },
  { id: "home", prompt: `A cozy little cottage HOUSE with a red roof, a round door and warm-lit windows, a tiny party flag and a balloon on top, welcoming. ${STYLE}` },
];
const endpoint = "fal-ai/nano-banana-2";
const OUT = "/private/tmp/claude-501/-Users-suneetjagdev-class-lab/8accc9f2-734e-486d-9c3e-2de310b5f870/scratchpad/rj-art";
for (const job of JOBS) {
  try {
    const { request_id } = await fal.queue.submit(endpoint, { input: { prompt: job.prompt, num_images: 2, output_format: "png", aspect_ratio: "1:1" } });
    let images;
    for (let i = 0; i < 200; i++) {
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
  } catch (e) { console.error("err", job.id, String(e).slice(0, 120)); }
}
console.log("ALL DONE");
