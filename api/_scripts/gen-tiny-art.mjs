// Generate consistent Tiny story art via fal.ai nano-banana-2.
// Reads FAL_KEY from api/.env (never printed). Writes local PNGs only — NO Supabase.
// Usage: node _scripts/gen-tiny-art.mjs <l4|l5> <frameKey> [refUrl]   (from api/ dir)
import { fal } from "@fal-ai/client";
import { readFileSync, writeFileSync, mkdirSync } from "node:fs";

const env = readFileSync(new URL("../.env", import.meta.url), "utf8");
const FAL_KEY = env.split("\n").find((l) => l.startsWith("FAL_KEY="))?.slice("FAL_KEY=".length).trim();
if (!FAL_KEY) { console.error("no FAL_KEY"); process.exit(1); }
fal.config({ credentials: FAL_KEY });

const STYLE = "Soft 3D animated movie still, Pixar-style, ultra kid-friendly for ages 5-8, rounded toy-like shapes with no sharp edges, warm rim lighting, rich saturated colors, shallow depth of field, cinematic 16:9 composition. No text, no words, no letters, no logos, no watermark.";
const TINY = "Tiny: a very small, adorable mouse child with soft grey fur, a big round head, huge glossy dark eyes, little round ears, a pink nose and rosy cheeks, a long thin tail with a faint warm glow at the tip, wearing a tiny explorer's satchel. He is mouse-sized so household objects tower over him.";
const SAFE = "Keep the bottom 18% of the frame clear and simple (caption-safe), no faces or key detail there.";
const L4_ENV = "Setting: a cozy dim night-time bathroom, a huge white marble sink counter, a tall shiny chrome faucet, soft blue moonlight from a small high window plus a warm nightlight glow.";

const FRAMES = {
  l4: {
    "sink-arrive": "Scene: Tiny stands tiny at the foot of the huge bathroom sink counter, looking up at the towering marble counter and the big chrome faucet dripping a single bead of water. Everything towers over him. Mood: the adventure begins, a little daunting, brave. Light: cool night blues with a warm nightlight glow and Tiny's golden tail-tip.",
    "sink-splash": "Scene: Up on the vast marble sink counter, Tiny faces a path across it blocked by clutter, a fallen toothbrush, a bar of soap, a toothpaste tube, while water drips fall from the tall chrome faucet ahead. Tiny sizes up the obstacle course between him and the far side. Light: dim bathroom night, chrome highlights, water sparkle, warm tail-tip. Mood: a puzzle to cross.",
    "leak-starts": "Scene: A close dynamic beat on the big chrome faucet as fat water drips begin to fall in a rhythm onto the marble counter, splashing. Little Tiny watches from the counter, timing the drips, one paw raised, ready to dash between them. Light: dim cool blues, each drip catching a glint of moonlight, Tiny's tail-tip glowing warm. Mood: watch the rhythm, get ready.",
    "pipe-cracks": "Scene: Tiny mid-way across the marble sink counter, weaving past BOTH falling water drips AND scattered clutter (soap, toothbrush), a busy obstacle path. Tiny leans and dodges, focused and determined. Light: dim bathroom night, chrome and water highlights, warm tail-tip. Mood: the full challenge, dodging two things at once.",
    "stuck": "Scene: Tiny got caught by a falling water drip and stands in a little splash of water on the marble counter, blinking, a big soft glowing question-mark shape floating over his head, wondering what went wrong. A bit soggy but cute, never sad. Light: dim night bathroom, the splash catching light, warm tail-tip. Mood: a gentle oops, time to rethink the rule.",
  },
  l5: {}, // L5 climax already generated (cat-guard/cat-blink/free-pib/cat-escape)
};

const CHARS = { l4: TINY, l5: TINY };
const ENV = { l4: L4_ENV, l5: "" };

const lesson = process.argv[2];
const key = process.argv[3];
const refUrl = process.argv[4];
const scene = FRAMES[lesson]?.[key];
if (!scene) { console.error("unknown", lesson, key); process.exit(1); }

const prompt = `${STYLE}\n\n${CHARS[lesson]}\n\n${ENV[lesson]}\n\n${scene} ${SAFE}`;
const endpoint = refUrl ? "fal-ai/nano-banana-2/edit" : "fal-ai/nano-banana-2";
const input = { prompt, num_images: 1, output_format: "png", aspect_ratio: "16:9" };
if (refUrl) input.image_urls = [refUrl];

console.log(`[gen] ${lesson}/${key} via ${endpoint}${refUrl ? " (ref)" : ""} ...`);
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
mkdirSync(new URL(`../../client/public/tiny/${lesson}/`, import.meta.url), { recursive: true });
writeFileSync(new URL(`../../client/public/tiny/${lesson}/${key}.png`, import.meta.url), buf);
console.log(`[ok] ${lesson}/${key}.png (${(buf.length/1024).toFixed(0)} KB) url=${url}`);
