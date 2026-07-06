// One-off: generate L5 "Past the Cat" story art via fal.ai nano-banana-2.
// Reads FAL_KEY from api/.env (never printed). Writes local PNGs only — NO Supabase.
// Usage: node _scripts/gen-l5-art.mjs <frameKey>   (from the api/ dir)
import { fal } from "@fal-ai/client";
import { readFileSync, writeFileSync, mkdirSync } from "node:fs";

// --- load FAL_KEY from api/.env without echoing it ---
const env = readFileSync(new URL("../.env", import.meta.url), "utf8");
const FAL_KEY = env.split("\n").find((l) => l.startsWith("FAL_KEY="))?.slice("FAL_KEY=".length).trim();
if (!FAL_KEY) { console.error("no FAL_KEY in api/.env"); process.exit(1); }
fal.config({ credentials: FAL_KEY });

const STYLE = "Soft 3D animated movie still, Pixar-style, ultra kid-friendly for ages 5-8, rounded toy-like shapes with no sharp edges, warm rim lighting, rich saturated colors, shallow depth of field, cinematic 16:9 composition. No text, no words, no letters, no logos, no watermark.";
const CHARS = "Tiny: a very small, adorable mouse child with soft grey fur, a big round head, huge glossy dark eyes, little round ears, a pink nose and rosy cheeks, a long thin tail with a faint warm glow at the tip, wearing a tiny explorer's satchel. Pib: Tiny's friend, a small fluffy round baby bird with pale blue-grey feathers, big curious eyes, a tiny orange beak and stubby wings. The cat: a big ginger tabby cat, cream belly, pointed ears, long tail, big round eyes that glow, menacing but still cartoonish and cute, never scary-realistic.";
const SAFE = "Keep the bottom 18% of the frame clear and simple (caption-safe), no faces or key detail there.";

const FRAMES = {
  "cat-guard": "Scene: At the top of the stairs Tiny freezes in the foreground, tiny and wide-eyed, because across the dim room the big ginger cat sits WIDE awake, eyes glowing, looming over little Pib the blue-grey baby bird who is backed into a corner behind a chair leg, trembling. Tiny has finally found Pib but the cat is right there between them. Tension in every shape. Light: dim room, deep blue shadows, the cat's glowing eyes and Tiny's faint golden tail-glow the only warm points, a sliver of moonlight from a high window. Mood: the stakes revealed, danger but Tiny is determined.",
  "cat-blink": "Scene: A closer, tense beat: the big ginger cat's face fills much of the frame, its glowing eyes caught mid-blink, one eye a little more open than the other suggesting an unpredictable rhythm. Down in the foreground tiny Tiny crouches on the floorboards, looking up at the cat, weighing his move, one paw lifted ready to tiptoe the instant the eyes shut. Pib waits small in the background. Light: dim, the cat's eyes glowing gold, a cold blue wash over the room, Tiny's tail-tip a warm flicker. Mood: suspense, watch then decide, a held breath.",
  "free-pib": "Scene: Tiny has made it all the way across past the cat and reaches Pib in the corner, a joyful reunion, Tiny throwing his little arms around the fluffy blue bird, both beaming. The cat is behind them, blurred and outwitted, dozing off again. A soft burst of relief and warmth after the tension. Light: a warm golden glow wrapping the two friends, the cold room receding behind, Tiny's tail-tip bright again. Mood: triumphant, tender, the rescue payoff.",
  "cat-escape": "Scene: Tiny and Pib slip out through a doorway together into the moonlit night garden, side by side, small against a vast garden of silhouetted flowers and a big soft moon, the house behind them. The way home stretches long ahead. Pib walks beside Tiny, both looking out at the journey. Hopeful, a little daunting. Light: cool moonlit blue night, the warm house glow behind them, fireflies drifting, Tiny's golden tail-tip lighting the path ahead. Mood: relief and a new beginning, free at last but home is far, a gentle cliffhanger.",
};

const key = process.argv[2];
const scene = FRAMES[key];
if (!scene) { console.error("unknown frame:", key, "have:", Object.keys(FRAMES).join(", ")); process.exit(1); }
const refUrl = process.argv[3]; // optional: a reference image URL for character consistency

const prompt = `${STYLE}\n\n${CHARS}\n\n${scene} ${SAFE}`;
const endpoint = refUrl ? "fal-ai/nano-banana-2/edit" : "fal-ai/nano-banana-2";
const input = { prompt, num_images: 1, output_format: "png", aspect_ratio: "16:9" };
if (refUrl) input.image_urls = [refUrl];

console.log(`[gen] ${key} via ${endpoint}${refUrl ? " (ref)" : ""} ...`);
const { request_id } = await fal.queue.submit(endpoint, { input });
let url;
for (let i = 0; i < 120; i++) {
  await new Promise((r) => setTimeout(r, 1000));
  const st = await fal.queue.status(endpoint, { requestId: request_id, logs: false });
  if (st.status === "COMPLETED") {
    const res = await fal.queue.result(endpoint, { requestId: request_id });
    url = res?.data?.images?.[0]?.url ?? res?.images?.[0]?.url;
    break;
  }
  if (st.status === "FAILED") { console.error("FAILED", request_id); process.exit(1); }
}
if (!url) { console.error("timeout, request_id", request_id); process.exit(1); }

const buf = Buffer.from(await (await fetch(url)).arrayBuffer());
mkdirSync(new URL("../../client/public/tiny/l5/", import.meta.url), { recursive: true });
const out = new URL(`../../client/public/tiny/l5/${key}.png`, import.meta.url);
writeFileSync(out, buf);
console.log(`[ok] ${key}.png  (${(buf.length / 1024).toFixed(0)} KB)  falUrl=${url}`);
