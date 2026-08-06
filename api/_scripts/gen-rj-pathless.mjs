// Regenerate robo-junior scenes as PATH-LESS OPEN GROUNDS + a stepping-stone
// sprite. Root cause of the earlier mismatch: the backgrounds had a PAINTED
// winding path, and the code overlaid a grid-computed step path on top — two
// paths fighting. Fix: the ground is neutral (no painted road), and the step
// path becomes a code-placed, grid-aligned STONE asset that always lines up.
import { fal } from "@fal-ai/client";
import { readFileSync, writeFileSync, mkdirSync } from "node:fs";
const ROOT = "/Users/suneetjagdev/class-lab-hawkeye";
const env = readFileSync(`${ROOT}/api/.env`, "utf8");
const FAL_KEY = env.split("\n").find((l) => l.startsWith("FAL_KEY="))?.slice("FAL_KEY=".length).trim();
if (!FAL_KEY) { console.error("no FAL_KEY"); process.exit(1); }
fal.config({ credentials: FAL_KEY });
const OUT = `${ROOT}/client/public/robo/junior`;
mkdirSync(`${OUT}/bg`, { recursive: true });

const STYLE = "Bright, warm, professional 2D cartoon STORYBOOK GAME BACKGROUND for a kids app (ages 4-6), lush and inviting, soft painterly shading, thick friendly shapes, high saturation. WIDE 16:9 landscape. CRITICAL: the whole CENTRE and FOREGROUND is ONE OPEN, SMOOTH, EMPTY grassy clearing (a character will walk there) — absolutely NO path, NO road, NO trail, NO dirt track, NO stepping stones, NO stairs, NO tiles. Scenery/props ONLY along the far LEFT and RIGHT edges. Generous open sky above. NO text, NO words, NO UI, NO characters or robots.";
const BG = [
  { id: "morning", prompt: `A cheerful alien play-planet at bright sunny MORNING: open rolling emerald meadow, TWO tiny smiling suns high in a soft blue sky, fluffy white clouds, a few candy-coloured round trees and bushes only at the far left and right edges. ${STYLE}` },
  { id: "meadow", prompt: `An open green meadow clearing on the alien planet at midday: gentle rolling green hills in the distance, round candy-coloured bushes and little flowers only at the far left and right edges, bright blue sky with puffy clouds. ${STYLE}` },
  { id: "dusk", prompt: `The alien play-planet at warm golden DUSK: open green meadow, a peach-and-lavender sunset sky with the first stars, gentle hills and a few glowing mushrooms and rocks only at the far left and right edges, fireflies over the grass. ${STYLE}` },
  { id: "hill", prompt: `A gentle green rolling hillside on the alien planet at midday: an open grassy clearing rising softly toward the back, small rounded rocks and little bushes only at the far left and right edges, bright sky with soft clouds. NO tower, NO structures. ${STYLE}` },
  { id: "party", prompt: `A festive evening clearing on the alien planet: tall leafy round trees at the far LEFT and RIGHT edges strung with glowing round lanterns and colourful bunting flags, a couple of balloon bunches at the lower corners, a warm twilight sky with soft stars and floating confetti, an open grassy centre. NO tent, NO dome. ${STYLE}` },
];

const STONE_PROMPT = "A single cute cartoon STEPPING STONE for a kids game: one smooth rounded flat-topped garden stepping pad / friendly pebble, warm sandy tan-grey with a soft lighter top face and a thin darker rim, thick friendly storybook cartoon style with clean bold outline, a soft dark contact shadow baked directly UNDER the stone. Viewed slightly from above (gentle 3/4 top view) so its flat top reads clearly. SINGLE object, centered, filling most of the frame. Solid FLAT PURE MAGENTA background #ff00ff everywhere around the stone. NO grass, NO other objects, NO text.";

const endpoint = "fal-ai/nano-banana-2";
const jobs = [
  ...BG.map((j) => ({ id: j.id, dir: "bg", prompt: j.prompt, ar: "16:9" })),
  { id: "stone", dir: "", prompt: STONE_PROMPT, ar: "1:1" },
];
console.log(`generating ${jobs.length} assets…`);
const submitted = await Promise.all(jobs.map(async (j) => {
  try { const { request_id } = await fal.queue.submit(endpoint, { input: { prompt: j.prompt, num_images: 1, output_format: "png", aspect_ratio: j.ar } }); return { j, request_id }; }
  catch (e) { console.error("submit-err", j.id, String(e).slice(0, 90)); return { j, request_id: null }; }
}));
await Promise.all(submitted.map(async ({ j, request_id }) => {
  if (!request_id) return;
  try {
    for (let i = 0; i < 240; i++) {
      await new Promise((r) => setTimeout(r, 1500));
      const st = await fal.queue.status(endpoint, { requestId: request_id, logs: false });
      if (st.status === "COMPLETED") {
        const res = await fal.queue.result(endpoint, { requestId: request_id });
        const imgs = res?.data?.images ?? res?.images;
        if (!imgs?.length) { console.error("no-image", j.id); return; }
        const buf = Buffer.from(await (await fetch(imgs[0].url)).arrayBuffer());
        const path = j.dir ? `${OUT}/${j.dir}/${j.id}.png` : `${OUT}/${j.id}-raw.png`;
        writeFileSync(path, buf);
        console.log(`[ok] ${path} (${(buf.length / 1024).toFixed(0)} KB)`);
        return;
      }
      if (st.status === "FAILED") { console.error("FAILED", j.id); return; }
    }
    console.error("timeout", j.id);
  } catch (e) { console.error("poll-err", j.id, String(e).slice(0, 90)); }
}));
console.log("ALL DONE");
