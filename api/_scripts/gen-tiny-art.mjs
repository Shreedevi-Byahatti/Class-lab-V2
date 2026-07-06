// Generate consistent Tiny story + onboarding art via fal.ai nano-banana-2.
// Reads FAL_KEY from api/.env (never printed). Writes local PNGs only — NO Supabase.
// Usage: node _scripts/gen-tiny-art.mjs <group> <frameKey> [refUrl]   (from api/ dir)
//   group: l4 | l5 | l4onb | l5onb   (onb → same lesson dir, onb-* filenames)
import { fal } from "@fal-ai/client";
import { readFileSync, writeFileSync, mkdirSync } from "node:fs";

const env = readFileSync(new URL("../.env", import.meta.url), "utf8");
const FAL_KEY = env.split("\n").find((l) => l.startsWith("FAL_KEY="))?.slice("FAL_KEY=".length).trim();
if (!FAL_KEY) { console.error("no FAL_KEY"); process.exit(1); }
fal.config({ credentials: FAL_KEY });

const STYLE = "Soft 3D animated movie still, Pixar-style, ultra kid-friendly for ages 5-8, rounded toy-like shapes with no sharp edges, warm rim lighting, rich saturated colors, shallow depth of field, cinematic 16:9 composition. No text, no words, no letters, no logos, no watermark.";
const TINY = "Tiny: a very small, adorable mouse child with soft grey fur, a big round head, huge glossy dark eyes, little round ears, a pink nose and rosy cheeks, a long thin tail with a faint warm glow at the tip, wearing a tiny explorer's satchel. He is mouse-sized so household objects tower over him.";
const PIB = "Pib: Tiny's friend, a small fluffy round baby bird with pale blue-grey feathers, big curious eyes, a tiny orange beak and stubby wings.";
const CAT = "The cat: a big ginger tabby cat, cream belly, pointed ears, long tail, big round glowing eyes, menacing but still cartoonish and cute, never scary-realistic. Always GINGER.";
const SAFE = "Keep the bottom 18% of the frame clear and simple (caption-safe), no faces or key detail there.";
const BATH = "Setting: a cozy dim night-time bathroom, a huge white marble sink counter, a tall shiny chrome faucet, soft blue moonlight from a small high window plus a warm nightlight glow.";
const HOUSE = "Setting: the dim moonlit top floor of a house, a cozy living room / landing with floorboards, a chair and sofa, a high window letting in a sliver of moonlight.";

const F = {
  l4: {
    "sink-crossed": [TINY, BATH, "Scene: Tiny has made it all the way across the vast marble sink counter to the far edge, standing triumphant, little arms up in a small cheer, the dripping faucet and clutter behind him. Mood: victory, made it across. Light: dim night bathroom, a warm glow of success, bright tail-tip."],
    "cat-shadow": [TINY + " " + CAT, BATH, "Scene: As Tiny finishes crossing, a big GINGER tabby cat peeks in from a doorway with softly glowing eyes, and its large shadow falls across the wall ahead. Little Tiny freezes, looking up at the looming cat, a cliffhanger into the next adventure. Mood: uh oh, a new danger appears. Light: dim, the cat's eyes glowing gold, deep blue shadows, Tiny's tail-tip a nervous flicker."],
  },
  l4onb: {
    "onb-1": [TINY, BATH, "Wide establishing shot: little Tiny stands in the doorway of the big dim night bathroom, looking across at the huge sink counter with a dripping faucet far away. The adventure ahead. Mood: setting out, brave and curious."],
    "onb-2": [TINY, BATH, "Scene: Tiny on the counter looks up at fat water drips falling from the tall chrome faucet, splashing in a rhythm. Mood: noticing the challenge."],
    "onb-3": [TINY, BATH, "Close on Tiny crouched and alert on the counter, one paw raised, watching the drips, getting ready to hop at the right moment. Mood: watch, then move."],
    "onb-4": [TINY, BATH, "Scene: Tiny mid-leap between two falling drips, sailing across a gap on the counter, determined and joyful. Mood: let's go, the adventure begins."],
  },
  l5onb: {
    "onb-1": [TINY, HOUSE, "Wide shot: little Tiny climbs up the last step to the top of the house, the dim moonlit living room ahead. Only Tiny is visible. Mood: reaching the final floor, anticipation."],
    "onb-2": [TINY + " " + PIB + " " + CAT, HOUSE, "Scene: the big ginger cat sits wide awake in the dim room with glowing eyes, little Pib the blue-grey bird cornered nearby, and tiny Tiny peeks in, wide-eyed. Mood: the guardian revealed."],
    "onb-3": [TINY + " " + CAT, HOUSE, "Close on the ginger cat's big glowing eyes mid-blink, tiny Tiny below looking up and weighing the moment. Mood: watch the eyes, look then decide."],
    "onb-4": [TINY + " " + CAT, HOUSE, "Scene: Tiny tiptoes carefully across the floorboards past the big ginger cat, one careful step, brave and focused. Mood: sneak past to rescue Pib."],
  },
};

const group = process.argv[2], key = process.argv[3], refUrl = process.argv[4];
const spec = F[group]?.[key];
if (!spec) { console.error("unknown", group, key); process.exit(1); }
const [chars, envBlk, scene] = spec;
const dir = group.replace("onb", "");

const prompt = `${STYLE}\n\n${chars}\n\n${envBlk}\n\n${scene} ${SAFE}`;
const endpoint = refUrl ? "fal-ai/nano-banana-2/edit" : "fal-ai/nano-banana-2";
const input = { prompt, num_images: 1, output_format: "png", aspect_ratio: "16:9" };
if (refUrl) input.image_urls = [refUrl];

console.log(`[gen] ${dir}/${key} via ${endpoint}${refUrl ? " (ref)" : ""} ...`);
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
mkdirSync(new URL(`../../client/public/tiny/${dir}/`, import.meta.url), { recursive: true });
writeFileSync(new URL(`../../client/public/tiny/${dir}/${key}.png`, import.meta.url), buf);
console.log(`[ok] ${dir}/${key}.png (${(buf.length/1024).toFixed(0)} KB) url=${url}`);
