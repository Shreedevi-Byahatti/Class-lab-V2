// Generate vertical CLIMB-WALL backdrops for L7 (leaf wall) + L8 (stone stairs).
// Face-on ELEVATION view (not top-down) so "move up" reads as climbing. No chars,
// no text. Writes to client/public/tiny/assets/. Reads FAL_KEY from api/.env.
import { fal } from "@fal-ai/client";
import { readFileSync, writeFileSync } from "node:fs";

const env = readFileSync("/Users/suneetjagdev/class-lab/api/.env", "utf8");
const FAL_KEY = env.split("\n").find((l) => l.startsWith("FAL_KEY="))?.slice("FAL_KEY=".length).trim();
if (!FAL_KEY) { console.error("no FAL_KEY"); process.exit(1); }
fal.config({ credentials: FAL_KEY });

const COMMON =
  "Children's storybook video-game background art, warm and magical, clean and readable. " +
  "STRAIGHT-ON ELEVATION VIEW (a flat face seen from the front, NOT a top-down floor, NOT a bird's-eye map). " +
  "It fills the whole frame from bottom to top. Rich and detailed but not too dark, so a small bright " +
  "character placed on top stays clearly readable. NO characters, no animals, no people, no text, no words, " +
  "no letters, no numbers, no logo, no watermark, no UI, no arrows. ONE single seamless full-bleed image, never a collage.";

const WALLS = {
  "pib-climb-leafwall":
    "A TOWERING VERTICAL WALL of dense lush overlapping green leaves — rows upon rows of rounded storybook " +
    "leaves climbing straight up from the bottom to the top, like a giant leafy hedge or ivy wall, with clear " +
    "horizontal rows of leaves stacked upward like green stairs you could climb. Soft magical moonlit night, a " +
    "few tiny glowing fireflies, gentle cool moonlight, a thin sliver of deep-blue night sky at the very top edge. " + COMMON,
  "pib-climb-stonestairs":
    "A TOWERING VERTICAL FLIGHT of big chunky mossy grey STONE STEPS climbing straight up from the bottom to the " +
    "top, a giant garden staircase / stone cliff face, with clear horizontal stone step ledges stacked upward one " +
    "above another. Patches of soft green moss and a few tiny glowing mushrooms tucked on the steps, warm early " +
    "dawn light glowing at the top, a thin sliver of pale peach dawn sky at the very top edge. " + COMMON,
};

const OUT = "/Users/suneetjagdev/class-lab/client/public/tiny/assets/";

for (const [key, prompt] of Object.entries(WALLS)) {
  console.log(`[gen] ${key} ...`);
  const { request_id } = await fal.queue.submit("fal-ai/nano-banana-2", {
    input: { prompt, num_images: 1, output_format: "png", aspect_ratio: "3:4" },
  });
  let url;
  for (let i = 0; i < 120; i++) {
    await new Promise((r) => setTimeout(r, 1000));
    const st = await fal.queue.status("fal-ai/nano-banana-2", { requestId: request_id, logs: false });
    if (st.status === "COMPLETED") { const res = await fal.queue.result("fal-ai/nano-banana-2", { requestId: request_id }); url = res?.data?.images?.[0]?.url ?? res?.images?.[0]?.url; break; }
    if (st.status === "FAILED") { console.error("FAILED", key); process.exit(1); }
  }
  if (!url) { console.error("timeout", key); process.exit(1); }
  const buf = Buffer.from(await (await fetch(url)).arrayBuffer());
  writeFileSync(OUT + `${key}.png`, buf);
  console.log(`[ok] ${key}.png (${(buf.length/1024).toFixed(0)} KB)`);
}
console.log("=== WALLS DONE ===");
