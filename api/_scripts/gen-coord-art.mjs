// Generate consistent coordinate-lesson story + onboarding art via fal.ai nano-banana-2.
// Guide character: Nia, a kid city courier. Warm golden-hour cinematic 3D storybook.
// Reads FAL_KEY from api/.env (never printed). Writes local PNGs only, NO Supabase.
// Usage (from api/):
//   node _scripts/gen-coord-art.mjs ref                 -> character reference (no ref image)
//   node _scripts/gen-coord-art.mjs <key> <refUrl>      -> one scene, on-model from the ref
//   node _scripts/gen-coord-art.mjs all <refUrl>        -> every scene, using the ref
import { fal } from "@fal-ai/client";
import { readFileSync, writeFileSync, mkdirSync } from "node:fs";

const env = readFileSync(new URL("../.env", import.meta.url), "utf8");
const FAL_KEY = env.split("\n").find((l) => l.startsWith("FAL_KEY="))?.slice("FAL_KEY=".length).trim();
if (!FAL_KEY) { console.error("no FAL_KEY"); process.exit(1); }
fal.config({ credentials: FAL_KEY });

const STYLE = "Warm, cheerful 3D animated film still, like a sunny daytime Pixar / DreamWorks short. Soft golden-hour sunlight, warm amber and honey tones with gentle teal shadows, soft volumetric light, filmic bloom, shallow depth of field. Rounded, adorable, kid-friendly characters for ages 8-11 in a richly detailed but TIDY, friendly, sunlit toy-like city. Warm palette: cream, terracotta, teal, mustard-gold, dusty plum. 16:9 cinematic composition, the image FILLS the whole frame edge to edge, full-bleed, NO black bars, NO letterbox. No text, no words, no letters, no numbers, no signs, no logos, no watermark.";

const NIA = "Nia: a cheerful 10-year-old city courier girl with warm brown skin, a round friendly face, big bright dark eyes and a wide happy smile, short dark hair tucked under a BRIGHT TEAL messenger cap; she wears a mustard-yellow t-shirt, a TEAL crossbody satchel bag, and rolled sleeves. She usually holds a folded paper CITY MAP and rides a small mustard-yellow SCOOTER. Adorable rounded kid proportions, expressive and determined. She is EXACTLY the same girl in every frame — same teal cap, same mustard tee, same teal satchel.";

const CITY = "Setting: a sunny, tidy, toy-like town seen slightly from above, laid out on a clear GRID of straight streets and square blocks like a neat game board: rows of cute rounded houses and little shops in cream, terracotta, teal and plum, small green pocket PARKS with round leafy trees, tiny street lamps, a few parked scooters, warm morning light and long soft shadows. The streets form a clean grid you could count along. Cheerful, warm, uncluttered.";

const CENTRE = "Setting: the sunny CENTRE of the same tidy grid town, where two wide main streets CROSS at a round central plaza with a little fountain — the heart of town. From this crossing, clean grid streets run away in ALL FOUR directions into four small neighborhoods, each a slightly different warm colour (terracotta, teal, plum, leafy green). Warm golden light, long soft shadows, a clear countable grid of streets. Cheerful and open.";

const SAFE = "Keep the bottom 18% of the frame calm and simple (caption-safe): no faces or key detail there.";

// key -> [characters, setting, scene]
const S = {
  // --- shared character reference (generated first, no ref image) ---
  ref: [NIA, "Setting: a simple, softly-lit warm cream studio background, no clutter.", "Character reference hero pose: Nia stands full-body, three-quarter view, smiling and confident, holding her folded paper city map in one hand with her mustard scooter beside her. Clear, even golden light showing her teal cap, teal satchel and mustard tee. Clean and iconic, a friendly hero portrait."],

  // ===== G5 "Meet Me Here" — first-quadrant city =====
  "g5-onb-1": [NIA, CITY, "Close warm shot: Nia stands by her mustard scooter holding a small brown PARCEL and her folded city map, reading a little note on the parcel with eyebrows raised, curious and keen. The sunny grid town rises behind her. Mood: a delivery to figure out."],
  "g5-onb-2": [NIA, CITY, "Wide establishing shot from above: little Nia on her scooter at the corner of the sunny toy town, the whole neat GRID of colourful streets and blocks stretching out ahead of her in the morning light. Mood: the whole city is a grid, every corner has a place."],
  "g5-onb-3": [NIA, CITY, "Nia at a bright street corner points ALONG the street to one side (across) with one arm, glancing toward a second move UP the cross-street, tracing a clear two-step path toward one specific little house, her map in the other hand. A soft glowing path along the grid. Mood: first go across, then go up."],
  "g5-onb-4": [NIA, CITY, "A gentle OOPS beat, cartoonish and not scary: Nia stands puzzled at the WRONG little house, parcel in hand, scratching her head as a friendly neighbour peeks out confused; the CORRECT house glows softly one block over. Mood: mix up the two numbers and you knock on the wrong door."],
  "g5-onb-5": [NIA, CITY, "Sunny hero shot: Nia zips off on her mustard scooter into the bright grid town, parcel safe in her satchel, map in hand, beaming and ready. Warm golden light, sense of motion, joyful. Mood: you can reach any address — let's go."],
  "g5-finding-a-place": [NIA, CITY, "Warm shot: Nia stands with a parcel and a single slip of instructions, looking up a sunny street of similar-looking houses, working out exactly which door is the one. Her scooter beside her, map tucked under her arm. Mood: one line of instructions, one right door to find."],
  "g5-getting-it-wrong": [NIA, CITY, "A cartoonish OOPS: Nia has knocked at a door and a surprised friendly neighbour answers — clearly the wrong house, the parcel not theirs — Nia wide-eyed and a little sheepish, hand on her cap; the right house glows a block away. Mood: she swapped the two numbers and got the wrong door."],
  "g5-catch-the-mistake": [NIA, CITY, "Nia crouches over her city map at a sunny corner, one finger tracing across and then up, double-checking the two numbers before she moves, focused and clever, her scooter waiting. Mood: catch the mix-up before you knock."],
  "g5-celebrate": [NIA, CITY, "Joyful golden sunset celebration: Nia stands on a little rise looking over the whole grid town, arms thrown up in triumph, every street and corner glowing warm, her satchel empty, all parcels delivered. Mood: every corner in this city has a name now."],
  "g5-hero": [NIA, CITY, "Character hero PORTRAIT, warm morning: a close, friendly front-on portrait of Nia filling the frame with her mustard scooter, folded map and teal satchel, beaming; one cheerful grid street with a single little house glowing softly behind her, bright warm golden daylight. A character poster — she is the subject, big and central. Mood: Meet Me Here."],

  // ===== G6 "Every Direction" — four-quadrant city =====
  "g6-onb-1": [NIA, CENTRE, "Nia stands at the very CENTRE of the town where the two big main streets cross at the round fountain plaza — the heart of town. Warm golden light pools around her. Mood: this crossing is the centre of everything, zero."],
  "g6-onb-2": [NIA, CENTRE, "Nia at the central crossing points BOTH ways along one street with both arms — one way toward a bright neighborhood, the other way toward another — showing the street runs in two opposite directions from the centre. Mood: streets run both ways from zero."],
  "g6-onb-3": [NIA, CENTRE, "Wide from above: the town centre with four distinct colourful NEIGHBORHOODS spreading out in the four directions — terracotta, teal, plum and leafy green — clean grid streets between them, tiny Nia at the central crossing. Mood: four neighborhoods around the centre."],
  "g6-onb-4": [NIA, CENTRE, "Nia looks along a wide main street at two matching houses that sit on OPPOSITE sides of it, mirror images of each other the same distance from the centre line, a soft reflection shimmer down the middle of the street. Mood: mirror streets across the line."],
  "g6-onb-5": [NIA, CENTRE, "Triumphant sunny shot: Nia on her scooter at the glowing town centre with streets radiating to all four colourful neighborhoods around her, ready to head any direction. Warm golden light. Mood: the whole city, every direction."],
  "g6-going-the-other-way": [NIA, CENTRE, "Nia rides her scooter PAST the central fountain and keeps going the OTHER way, out into a neighborhood on the far side of the centre, glancing back over her shoulder at the crossing behind her. Mood: numbers run both ways from zero."],
  "g6-mirror-streets": [NIA, CENTRE, "Nia stands on a little footbridge over a canal that runs down the middle of a street, the rows of houses on each bank mirrored perfectly in the water and across the road, matching homes on opposite sides. Mood: change one sign and you jump to the mirror house."],
  "g6-celebrate": [NIA, CENTRE, "Grand golden sunset: Nia stands high on a rooftop over the WHOLE four-neighborhood town glowing warm in all directions from the bright centre, arms wide in triumph, every quarter lit, all deliveries done. Mood: the whole city, mastered."],
  "g6-hero": ["", "", "A bird's-eye MAP poster of a whole toy city at golden-blue DUSK, looking straight DOWN from high above: two big main streets CROSS at a lit round fountain plaza in the exact centre, and FOUR clearly different-coloured neighborhoods fill the four corners around it — terracotta east, teal north, dusty-plum west, leafy-green south — each a tidy grid of little rounded rooftops with tiny warm-glowing windows. Cooler blue-purple twilight sky, long soft evening shadows, string-lights and lamplight. Aerial, map-like, NO large character. Warm ClassLab palette but a COOL dusk tone, richly detailed 3D, 16:9 full-bleed. No text, no words, no numbers, no watermark. Mood: Every Direction — the whole city, four ways."],
};

const arg = process.argv[2], refUrl = process.argv[3];
const keys = arg === "all" ? Object.keys(S).filter((k) => k !== "ref") : [arg];
if (!keys.every((k) => S[k])) { console.error("unknown key(s):", keys.filter((k) => !S[k])); process.exit(1); }

async function gen(key) {
  const [chars, envBlk, scene] = S[key];
  const useRef = key !== "ref" && refUrl;
  const prompt = `${STYLE}\n\n${chars}\n\n${envBlk}\n\n${scene} ${SAFE}`;
  const endpoint = useRef ? "fal-ai/nano-banana-2/edit" : "fal-ai/nano-banana-2";
  const input = { prompt, num_images: 1, output_format: "png", aspect_ratio: "16:9" };
  if (useRef) input.image_urls = [refUrl];
  console.log(`[gen] ${key} via ${endpoint}${useRef ? " (ref)" : ""} ...`);
  const { request_id } = await fal.queue.submit(endpoint, { input });
  let url;
  for (let i = 0; i < 180; i++) {
    await new Promise((r) => setTimeout(r, 1000));
    const st = await fal.queue.status(endpoint, { requestId: request_id, logs: false });
    if (st.status === "COMPLETED") { const res = await fal.queue.result(endpoint, { requestId: request_id }); url = res?.data?.images?.[0]?.url ?? res?.images?.[0]?.url; break; }
    if (st.status === "FAILED") { console.error("FAILED", key, request_id); return; }
  }
  if (!url) { console.error("timeout", key, request_id); return; }
  const buf = Buffer.from(await (await fetch(url)).arrayBuffer());
  mkdirSync(new URL("../../client/public/coord/", import.meta.url), { recursive: true });
  writeFileSync(new URL(`../../client/public/coord/${key}.png`, import.meta.url), buf);
  console.log(`[ok] ${key}.png (${(buf.length / 1024).toFixed(0)} KB)  url=${url}`);
}

for (const k of keys) { await gen(k); }
console.log("done:", keys.length, "image(s)");
