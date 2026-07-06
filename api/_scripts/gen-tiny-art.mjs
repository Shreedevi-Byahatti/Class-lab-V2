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

const STYLE = "Cinematic 3D animated film still, moody and atmospheric, like a dramatic night-time Pixar / DreamWorks short. Rich CHIAROSCURO lighting: deep near-black teal shadows with warm glowing pools of candlelight and nightlight, high contrast, soft volumetric light rays, filmic bloom. The character is adorable and rounded and kid-friendly for ages 5-8, but the world is richly detailed, textured and lived-in, and the shot is EXCITING and dramatic, never plain, flat or safe. Dramatic scale (a mouse's-eye view of a giant world), shallow depth of field, wet reflective surfaces catching glints of light. 16:9 cinematic composition. No text, no words, no letters, no logos, no watermark.";
const TINY = "Tiny: a very small, adorable mouse child with soft grey fur, a big round head, huge glossy dark eyes, little round ears, a pink nose and rosy cheeks, a long thin tail with a faint warm glow at the tip, wearing a tiny explorer's satchel. He is mouse-sized so household objects tower over him.";
const PIB = "Pib: Tiny's friend, a small fluffy round baby bird with pale blue-grey feathers, big curious eyes, a tiny orange beak and stubby wings.";
const CAT = "The cat: a big ginger tabby cat, cream belly, pointed ears, long tail, big round glowing eyes, menacing but still cartoonish and cute, never scary-realistic. Always GINGER.";
const SAFE = "Keep the bottom 18% of the frame clear and simple (caption-safe), no faces or key detail there.";
const BATH = "Setting: a big, richly detailed night-time bathroom FULL of atmosphere and clutter, seen from a mouse's tiny scale so everything TOWERS: a huge marble sink counter and vanity, a tall chrome faucet glinting, a cup crammed with giant toothbrushes, a fat bar of soap, a fallen toothpaste tube, patterned tiles, a shadowy claw-foot bathtub deep in the background, a small warm candle or nightlight glow on one side, cold blue moonlight slanting from a high window, and wet reflective marble catching the light. Deep shadows, dramatic contrast.";
const HOUSE = "Setting: the dim moonlit top floor of an old house at night, richly detailed and atmospheric, seen from a mouse's tiny scale so everything TOWERS: worn wooden floorboards, a huge armchair and sofa, a tall bookshelf lost in shadow, a patterned rug, a potted plant, a high window spilling a shaft of cold blue moonlight, and a small warm lamp or nightlight glow. Deep near-black shadows, dramatic contrast, polished wood catching glints of light.";

const F = {
  l4: {
    "sink-arrive": [TINY, BATH, "Scene: a dramatic wide establishing shot. Tiny is a tiny brave figure lit only by his own golden tail-glow, far down on the vast shadowy bathroom floor, utterly DWARFED by the enormous vanity and sink looming above him in the gloom. High overhead a single fat water bead trembles on the tall chrome faucet, catching a glint of moonlight. He tilts his head all the way up, small and determined. One warm candle glow off to the side, cold moonlight from the window, deep near-black shadows. Mood: an epic adventure begins in a giant, moody, mysterious world."],
    "sink-splash": [TINY, BATH, "Scene: up on the towering marble counter Tiny pushes on past a giant fallen toothbrush and a tipped cup as a burst of water SPLASHES dramatically around him, droplets flying and catching warm candlelight against the cold blue dark. Water frozen mid-splash, dynamic and cinematic. Mood: fighting through the obstacle course, thrilling."],
    "leak-starts": [TINY, BATH, "Scene: a dramatic low angle. A single fat water drip falls in slow motion from the towering chrome faucet toward the wet reflective marble far below, glistening, a shadowy claw-foot bathtub lurking deep in the background. Little Tiny watches from the counter edge, timing it, tail-tip glowing. Deep shadows, one warm glow, reflections everywhere. Mood: watch the rhythm, tense and cinematic."],
    "pipe-cracks": [TINY, BATH, "Scene: Tiny weaves through a treacherous obstacle course on the vast dark counter, dodging BOTH falling water drips AND giant clutter (a fallen cup, a soap bar, a toothbrush) that tower over him, warm candlelight glinting off wet marble, deep shadows all around. Dynamic, dramatic, busy. Mood: the full gauntlet, exciting danger."],
    "stuck": [TINY, BATH, "Scene: Tiny has been caught by a falling drip and stands in a dramatic little splash-crown of water on the wet marble, blinking up, a big soft glowing question-mark shape floating and casting warm light over the scene against deep blue shadow. Cinematic, moody. Mood: a gripping oops, time to rethink the rule."],
    "sink-crossed": [TINY, BATH, "Scene: Tiny has crossed the whole sink and reaches the far edge, silhouetted against a warm glowing doorway ahead, little arms lifting in a small triumphant cheer, the moody dark bathroom and dripping faucet behind him, a cinematic beam of warm light spilling over him. Mood: hard-won victory, heading toward the light."],
    "cat-shadow": [TINY + " " + CAT, BATH, "Scene: a chilling cliffhanger. A HUGE menacing cat looms as a dark silhouette filling the doorway, only its big round eyes glowing in the black and its enormous shadow thrown across the wall and floor. Down in the corner tiny Tiny freezes, a small brave speck, tail-tip a nervous flicker. Deep near-black shadows, the glowing eyes and tail-tip the only light. Scary-but-cute, cinematic dread. Mood: a terrifying new danger revealed."],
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
  l5: {
    "cat-guard": [TINY + " " + PIB + " " + CAT, HOUSE, "Scene: a dramatic wide shot. In the near foreground, tiny Tiny stands ALONE at the top of the stairs, a small brave silhouette, having just arrived and frozen in fear. ACROSS the vast dim room, far from Tiny, the HUGE ginger cat looms wide awake with glowing eyes, and right beside the cat little Pib the blue-grey bird is trapped, backed trembling into the shadowy corner, tiny under the cat. Tiny and Pib are on OPPOSITE sides of the room with the cat between them. The cat is enormous. Deep near-black shadows, the cat's glowing eyes and Tiny's golden tail-tip the only warm points, a shaft of moonlight. Cinematic tension, the danger revealed."],
    "cat-blink": [TINY + " " + CAT, HOUSE, "Scene: an intense close beat. The huge ginger cat's face fills much of the frame, its glowing eyes caught mid-blink, one eye a little more open than the other, whiskers and fur dramatically rim-lit. Far below in the foreground tiny Tiny crouches on the floorboards, one paw lifted, ready to move the instant the eyes shut. Deep shadows, glowing gold eyes, cold blue room, warm tail-tip flicker. Cinematic suspense, a held breath."],
    "free-pib": [TINY + " " + PIB + " " + CAT, HOUSE, "Scene: a warm triumphant beat after the tension. Tiny has slipped all the way across past the towering cat and reaches Pib in the shadowy corner, throwing his little arms around the fluffy blue bird, both beaming, a soft golden glow wrapping the two friends. The big ginger cat dozes off, blurred, behind them. Warm glow against the cold receding room. Cinematic, tender, the rescue payoff."],
    "cat-escape": [TINY + " " + PIB, HOUSE, "Scene: a cinematic cliffhanger. Tiny and Pib slip out a doorway together into a vast moonlit night garden, tiny against a huge soft moon and silhouetted flowers, fireflies drifting, a long path stretching ahead, the warm house glow behind them, Tiny's golden tail-tip lighting the way. Deep blue night, dramatic scale. Mood: relief and a daunting, hopeful new journey."],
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
