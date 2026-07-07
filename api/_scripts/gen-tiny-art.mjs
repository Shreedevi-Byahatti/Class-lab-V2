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
    "cat-shadow": [TINY + " " + PIB + " " + CAT, BATH, "Scene: THE REVEAL. In the near foreground tiny Tiny stands on the high marble edge of the washroom sink, turned to look back through an OPEN DOORWAY. Through the door lies the moonlit LIVING ROOM: a big ginger cat curled fast ASLEEP on a soft cushion, and just behind it a small bird-shaped lump, little Pib, hidden under the edge of a patterned rug with only a wing and one worried eye peeking out. Tiny has spotted his lost friend at last. Warm light from the living room spills through the doorway into the dark washroom, Tiny's golden tail-tip glowing. Deep shadows, the sleeping cat and the rug-lump softly lit. Mood: the big hopeful reveal, and a new challenge ahead."],
  },
  l4onb: {
    "onb-1": [TINY, BATH, "Wide establishing shot: little Tiny stands in the doorway of the big dim night bathroom, looking across at the huge sink counter with a dripping faucet far away. The adventure ahead. Mood: setting out, brave and curious."],
    "onb-2": [TINY, BATH, "Scene: Tiny on the counter looks up at fat water drips falling from the tall chrome faucet, splashing in a rhythm. Mood: noticing the challenge."],
    "onb-3": [TINY, BATH, "Close on Tiny crouched and alert on the counter, one paw raised, watching the drips, getting ready to hop at the right moment. Mood: watch, then move."],
    "onb-4": [TINY, BATH, "Scene: Tiny mid-leap between two falling drips, sailing across a gap on the counter, determined and joyful. Mood: let's go, the adventure begins."],
  },
  l5onb: {
    "onb-1": [TINY + " " + PIB, HOUSE, "Wide shot: back in the dim moonlit living room, tiny Tiny stands in the doorway and spots his friend at last, little Pib the blue-grey bird hidden under the edge of a patterned rug across the room, a wing peeking out. Mood: there is Pib, hope from afar."],
    "onb-2": [TINY + " " + PIB + " " + CAT, HOUSE, "Scene: a big ginger cat lies DOZING on its cushion in the dim living room, eyes half-lidded, and right behind it little Pib the blue-grey bird is hidden under the edge of a rug, a wing peeking out. Tiny peeks in from the doorway, wide-eyed. Mood: the sleeping guard and the hidden friend, quiet danger."],
    "onb-3": [TINY + " " + CAT, HOUSE, "Close on the dozing ginger cat, its half-lidded eyes fluttering open then shut on a lazy rhythm, tiny Tiny below watching and weighing the moment. Mood: watch the eyes, look then decide."],
    "onb-4": [TINY + " " + CAT, HOUSE, "Scene: Tiny tiptoes carefully across the floorboards past the big dozing ginger cat, one careful step, brave and focused, heading for the rug where Pib hides. Mood: sneak past, save the friend."],
  },
  l5: {
    "cat-guard": [TINY + " " + PIB + " " + CAT, HOUSE, "Scene: back in the moonlit living room. In the near foreground tiny Tiny creeps in low and tense from the doorway, a small brave figure. Across the room a HUGE ginger cat lies DOZING on its cushion, eyes half-lidded and fluttering, NOT hunting, just a light sleeper. Right BEHIND the dozing cat, little Pib the blue-grey bird is hidden under the edge of a patterned rug, only a wing and one worried eye poking out. Tiny must sneak past the dozing cat to reach Pib under the rug. Deep near-black shadows, the cat and the rug softly moonlit, Tiny's golden tail-tip the warmest point. Cinematic held-breath tension, quiet danger."],
    "cat-blink": [TINY + " " + CAT, HOUSE, "Scene: an intense close beat. The huge DOZING ginger cat's face fills much of the frame, its half-lidded eyes caught mid-flutter, one drowsy eye a little more open than the other, whiskers and fur dramatically rim-lit. Far below in the foreground tiny Tiny crouches on the floorboards, one paw lifted, ready to move the instant the eyes droop shut. Deep shadows, cold blue room, warm tail-tip flicker. Cinematic suspense, a held breath."],
    "free-pib": [TINY + " " + PIB + " " + CAT, HOUSE, "Scene: a warm triumphant beat after the tension. Tiny has slipped all the way past the dozing cat and lifts the edge of the patterned rug to free little Pib, the fluffy blue-grey bird, pulling him out into a joyful hug, both beaming, a soft golden glow wrapping the two friends. The big ginger cat sleeps on, blurred, behind them. Warm glow against the cold receding room. Cinematic, tender, the rescue payoff."],
    "cat-escape": [TINY + " " + PIB, HOUSE, "Scene: a cinematic cliffhanger. Tiny and Pib slip out a doorway together into a vast moonlit night garden, tiny against a huge soft moon and silhouetted flowers, fireflies drifting, a long path stretching ahead, the warm house glow behind them, Tiny's golden tail-tip lighting the way. Deep blue night, dramatic scale. Mood: relief and a daunting, hopeful new journey."],
    // Mid-lesson puzzle openers (match L1-L4: a storyline image before the puzzle).
    "creaky-boards": [TINY + " " + CAT, HOUSE, "Scene: little Tiny creeps up to a stretch of old, warped, WORN floorboards in the moonlit living room, several planks visibly cracked, split and springy-looking, the kind that squeak underfoot. He eyes them warily, one paw lifted, ears up, because a single squeak could wake the big ginger cat DOZING on its cushion just beyond in the shadows. The cracked boards catch a thin sliver of cold moonlight; his golden tail-tip is the warmest point. Mood: careful and tense, one wrong step and the cat wakes."],
    "cross-room": [TINY + " " + PIB + " " + CAT, HOUSE, "Scene: a wide establishing shot from Tiny's tiny scale. Little Tiny stands at the near edge of a VAST moonlit living-room floor he must cross, giant furniture and clutter TOWERING all around and leaving one narrow winding path through. Far across in the top corner little Pib the blue-grey bird peeks out from under a patterned rug, and the big ginger cat DOZES on its cushion out in the middle of the room. Tiny gauges the long sneak ahead, small and brave. Deep near-black shadows, cold blue moonlight, warm tail-glow. Mood: the whole room to cross, the friend in sight far away."],
    "caught": [TINY + " " + CAT, HOUSE, "Scene: an OOPS beat, dramatic but cartoonish and not scary. Tiny has crept forward at the wrong moment and the big ginger cat's big round eyes have SNAPPED WIDE OPEN, catching him mid-step out on the open moonlit floorboards, one huge soft paw beginning to lift. Little Tiny freezes wide-eyed and startled in the cat's glowing gaze, a bright surprised exclamation-mark shape flashing above his head. Deep shadows, the cat's open eyes catching the light, a warm flash of panic-glow. Mood: caught out by a backwards plan, uh oh, time to rethink the rule."],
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
