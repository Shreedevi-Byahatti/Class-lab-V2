// GO/NO-GO drift test for the flagship art chain: does nano-banana-2-edit keep
// character likeness when remixing a generated hero portrait into a 2x2 strip?
// 5 deliberately varied heroes x (1 gen + 1 remix) = 10 calls (~$0.40).
// Writes to scratchpad drift/ ONLY (not client/public). FAL_KEY from api/.env.
import { fal } from "@fal-ai/client";
import { readFileSync, writeFileSync, mkdirSync } from "node:fs";

const env = readFileSync(new URL("../.env", import.meta.url), "utf8");
const FAL_KEY = env.split("\n").find((l) => l.startsWith("FAL_KEY="))?.slice("FAL_KEY=".length).trim();
if (!FAL_KEY) { console.error("no FAL_KEY"); process.exit(1); }
fal.config({ credentials: FAL_KEY });

const OUT = process.argv[2] || "/tmp/drift";
mkdirSync(OUT, { recursive: true });

const STYLE = "Bold modern superhero comic-book illustration, clean ink linework, flat vibrant colors, dramatic lighting, professional digital comic art. NO text, NO letters, NO speech bubbles, NO logos.";
// 5 varied Character Sheets (gender/age/look/colour spread — like real kids would enter)
const HEROES = [
  { key: "h1", sheet: "a teenage girl hero named BLAZE with long red curly hair and round glasses, power of fire, signature colour crimson red" },
  { key: "h2", sheet: "a teenage boy hero named FROSTBYTE with short black hair and a hearing aid, power of ice, signature colour ice blue" },
  { key: "h3", sheet: "a young hero named TERRA with brown skin and shoulder-length braids, power of growing plants, signature colour leaf green" },
  { key: "h4", sheet: "a tall thin hero named VOLT wearing a yellow hoodie under the suit, spiky blond hair, power of lightning, signature colour electric yellow" },
  { key: "h5", sheet: "a hero named ORBIT with a purple hijab, power of gravity, signature colour deep purple" },
];

async function run(endpoint, input) {
  const { request_id } = await fal.queue.submit(endpoint, { input });
  for (let i = 0; i < 180; i++) {
    await new Promise((r) => setTimeout(r, 1000));
    const st = await fal.queue.status(endpoint, { requestId: request_id, logs: false });
    if (st.status === "COMPLETED") {
      const res = await fal.queue.result(endpoint, { requestId: request_id });
      return res?.data?.images?.[0]?.url ?? res?.images?.[0]?.url;
    }
    if (st.status === "FAILED") throw new Error("FAILED " + request_id);
  }
  throw new Error("timeout");
}

for (const h of HEROES) {
  try {
    // GEN 1: the hero portrait (exactly the lesson's prompt shape)
    const heroPrompt = `${STYLE}\n\nSuperhero portrait of ${h.sheet}, comic book style, dramatic lighting, full body, dynamic heroic pose. Wholesome, kid-friendly.`;
    const heroUrl = await run("fal-ai/nano-banana-2", { prompt: heroPrompt, num_images: 1, output_format: "png", aspect_ratio: "1:1" });
    writeFileSync(`${OUT}/${h.key}-hero.png`, Buffer.from(await (await fetch(heroUrl)).arrayBuffer()));
    console.log(`${h.key}: hero ok`);
    // GEN 2: the strip as a REMIX of the hero (the flagship chain)
    const stripPrompt = `${STYLE}\n\nONE comic page divided into a clean even 2x2 grid of four panels with bold black borders, showing the EXACT SAME hero as the source image (same face, same hair, same costume, same colours) across four moments: confident pose, spotting danger, leaping into action, victory. The identical character in all four panels. Wholesome, kid-friendly.`;
    const stripUrl = await run("fal-ai/nano-banana-2/edit", { prompt: stripPrompt, image_urls: [heroUrl], num_images: 1, output_format: "png", aspect_ratio: "1:1" });
    writeFileSync(`${OUT}/${h.key}-strip.png`, Buffer.from(await (await fetch(stripUrl)).arrayBuffer()));
    console.log(`${h.key}: strip ok`);
  } catch (e) { console.error(`${h.key}: ERR`, e.message); }
}
console.log("drift test complete ->", OUT);
