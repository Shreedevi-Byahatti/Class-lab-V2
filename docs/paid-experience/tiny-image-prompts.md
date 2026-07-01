# Tiny — Story-Image Prompts (Lessons 1 & 2)

Generation prompts for every story image in the **Tiny** module: onboarding
storyboards + per-puzzle story slides. Written to one consistent art style so
L1 and L2 look like the same world.

**Technical specs (all images)**
- Aspect **16:9 landscape**, render ≥ **1920×1080** (down-scales clean).
- Format **PNG**. Drop into the exact path in the "File" column.
- **Leave the lower-center third visually calm** — a caption bar is overlaid there at runtime. No text baked into the image.
- L1 puzzle art → `client/public/tiny/`  ·  L2 puzzle art → `client/public/tiny/l2/`

**Status legend:** ✅ shipped (file exists) · 🆕 missing (needs generation)

---

## Shared style blocks (paste as a prefix on every prompt)

**`[HERO]`** — Tiny (identical in every frame):
> Tiny, an adorable small fluffy grey mouse with big shiny brown eyes, round pink-tipped ears, a tiny pink nose, little paws and a long thin tail, wearing a small brown leather explorer's satchel. Brave-but-curious expression. Pixar / Disney-quality 3D animated character.

**`[STYLE]`** — render style (every frame):
> Cinematic 3D animated storybook illustration, ultra-cute, soft global illumination, warm rim light, shallow depth of field, volumetric moonlight, drifting sparkle/dust motes, rich detail. **Mouse's-eye view: camera very low to the ground so every object towers and the world feels giant.** 16:9. Lower-center kept calm for a caption. No text, no watermark, no humans.

**`[GARDEN]`** — L1 world:
> Setting: a magical moonlit night garden. Oversized bioluminescent flowers (violet, blue, teal), a huge full moon, glowing red-capped mushrooms, dewy grass blades taller than Tiny, drifting fireflies. Deep indigo-and-purple palette with warm golden glints. Tiny leaves a trail of glowing golden footprints of light.

**`[KITCHEN]`** — L2 world:
> Setting: a giant cosy night-time kitchen seen from the floor at mouse scale — every object enormous. Moonlight through a tall window; warm amber glow from under the cabinets. A vast tiled/wooden floor stretching into the distance, scattered crumbs, and far away in the baseboard a small **warm-glowing arched mouse-hole doorway = "home."** Deep-blue night shadows with warm amber highlights. Tiny leaves a trail of glowing golden footprints of light.

> Each prompt below = `[HERO] + [STYLE] + [GARDEN|KITCHEN] +` the **Scene** text in the table.

---

## 1 · L1 "Tiny's Signal" — Onboarding storyboard ✅ (exists, prompts for reference/regen)

| # | File | Beat | Scene (append to [HERO]+[STYLE]+[GARDEN]) |
|---|------|------|-------------------------------------------|
| 1 | `tiny/slide-1.png` | Meet Tiny, alone in a giant garden | Wide establishing shot. Tiny stands small and alone at the edge of the enormous moonlit garden, looking up and around in wonder, a little nervous. Giant flowers and grass loom; the moon dominates the sky. Lonely, awe-struck mood. |
| 2 | `tiny/slide-2.png` | Tiny's friend Pib is lost | Tiny on a small rise, peering into the far distance where a tiny glowing bird (Pib) is barely visible across the dark garden, separated by a sea of giant plants. Tiny lifts a paw, worried. |
| 3 | `tiny/slide-3.png` | Tiny sets out to find Pib | Determined Tiny mid-stride, setting off down a faint glowing path, golden footprints starting behind. Chin up, brave. A spyglass/telescope glint optional. |
| 4 | `tiny/slide-4.png` | Giant things block the way | Tiny dwarfed at the foot of obstacles: a towering hedge, a huge mossy rock, a fallen twig like a log across the path. Daunting but adventurous. |
| 5 | `tiny/slide-5.png` | Light a signal to help Tiny | Hero moment: Tiny draws a glowing golden line of light in the air/ground; warm gold breaks into the cool palette, a beacon to guide Pib home. Hopeful, magical. |

## 2 · L1 "Tiny's Signal" — Puzzle story slides ✅ (exist, prompts for reference/regen)

| Step | File | Caption (runtime) | Scene (append to [HERO]+[STYLE]+[GARDEN]) |
|------|------|-------------------|-------------------------------------------|
| 2 | `tiny/step2-1.png` | A glowing mushroom, 2 steps away! | Tiny tiptoes into the dark garden; just ahead, a single glowing red-capped mushroom radiates warm light, only a couple of paw-steps away. Cosy, inviting. |
| 2 | `tiny/step2-2.png` | Take 2 steps to reach the 🍄! | Tiny mid-stride walking toward the same glowing mushroom, two clear golden footprints behind, almost there. Motion, cheerful. |
| 3 | `tiny/step3-1.png` | A long walk to the far 🍄! | Long perspective: a winding path of glowing footprints stretching far across the giant garden to a small glowing mushroom in the distance. Sense of a long journey. |
| 5 | `tiny/step5-1.png` | Go down, then across to 🍄! | Two big mossy rocks block the path to the right; the clear route goes DOWN first then across to a glowing mushroom. Compose so "down then across" reads visually. |
| 7 | `tiny/step7-1.png` | Jump the wall, reach the 🍄! | Tiny crouched to leap, a tall rocky wall directly ahead, a glowing mushroom waiting on the far side. Action, anticipation of a jump. |
| 11 | `tiny/step11-1.png` | Draw a glowing L of light! | Tiny tracing a bright golden **L-shape** of light — down then across — the glowing line vivid against the night garden. Creative, magical. |

---

## 3 · L2 "The Cluttered Kitchen" — Onboarding storyboard 🆕 (NEW — story authored below)

*Proposed 5-slide arc. Not wired yet (`getOnboarding` returns null for `tiny-l2-kitchen`). Captions + narration drafted so the slides file can be created alongside the art.*

| # | File | Caption | Narration (read-aloud) | Scene (append to [HERO]+[STYLE]+[KITCHEN]) |
|---|------|---------|------------------------|---------------------------------------------|
| 1 | `tiny/l2/slide-1.png` | Tiny is far from home. | "Tiny stayed out too late. Now Tiny is far from home, in a great big kitchen, all alone." | Tiny tiny in the huge dark kitchen doorway/floor, looking up at the cavernous moonlit room, ears back, a little lost. Establishing the scale. |
| 2 | `tiny/l2/slide-2.png` | The floor is a giant maze! | "The kitchen floor is a giant, cluttered maze. Spilled food and big things everywhere!" | Wide shot of the cluttered floor: giant fork, mug, cookies, bread loaves scattered like boulders and walls into the distance. Daunting maze feeling. |
| 3 | `tiny/l2/slide-3.png` | Home is far away. | "Far across the kitchen, Tiny can see it — a warm little doorway. That's home." | Over-Tiny's-shoulder: the small warm-glowing mouse-hole doorway glowing invitingly in the far baseboard, a long cluttered floor between. Hopeful. |
| 4 | `tiny/l2/slide-4.png` | Giant food blocks the way! | "But giant food blocks every path. Tiny will have to plan a clever way around it all." | Tiny dwarfed between a towering fork standing like a fence and a mug like a boulder, paw on chin, thinking. Problem-to-solve mood. |
| 5 | `tiny/l2/slide-5.png` | Make a plan — let's go home! | "So Tiny makes a plan, step by step. You're the coder. Ready to get Tiny home? Let's go!" | Determined Tiny setting off, first golden footprints glowing on the tile, the warm doorway distant ahead. Brave, ready. |

## 4 · L2 "The Cluttered Kitchen" — Puzzle story slides 🆕 (NEW — all missing)

> One coherent obstacle per frame, at true mouse scale (a single giant object = a wall/fence/boulder — **not** a "pile"). The warm doorway = home sits in the distance where relevant.

| Step | File | Caption (runtime) | Scene (append to [HERO]+[STYLE]+[KITCHEN]) |
|------|------|-------------------|---------------------------------------------|
| 2 · Around the fork | `tiny/l2/step2-1.png` | Tiny is in the big kitchen! Oh no, a giant fork! | One enormous shiny metal fork lying across the floor like a long fence/gate, blocking Tiny's path. Tiny stands before it looking up at the huge tines; the warm doorway visible beyond. Clear "walk around it" read. |
| 3 · Around the mug | `tiny/l2/step3-1.png` | Watch out! A giant mug blocks the path. | A single giant ceramic mug standing on the floor like a huge round boulder/tower, casting a long shadow across Tiny's route. Tiny pauses, planning a way around it. |
| 5 · Past the cookies | `tiny/l2/step5-1.png` | Yum, cookies! But they are too tall to climb. | A wall of giant stacked chocolate-chip cookies, far too tall to climb, stretching across the path like a cookie barricade. Tiny gazes up, tempted but blocked. Warm, yummy lighting. |
| 6 · The long floor | `tiny/l2/step6-1.png` | Wow, it is a long way across! Look at all that bread. | Long deep-perspective shot: many giant bread loaves lined along a very long stretch of floor, the warm doorway tiny in the far distance. Conveys a long journey ahead. |
| 10 · The missing step | `tiny/l2/step8-1.png` | Uh oh! Tiny's steps stopped too soon. | Tiny stopped **one step short** of the warm glowing doorway, a trail of golden footprints ending just before the threshold; Tiny looks back, puzzled. The gap between last footprint and door is the visual point. |
| 11 · Jump the noodles | `tiny/l2/step9-1.png` | Splat! Slippery noodles! | A long puddle of spilled glistening noodles sprawled across the floor like a slippery swamp; Tiny crouched at the edge, ready to leap over them. Doorway beyond. |
| 12 · The whole kitchen | `tiny/l2/step10-1.png` | Home is so close! But the kitchen is so big. | Grand wide establishing shot of the whole giant kitchen at night, the warm doorway glowing far across a vast cluttered floor. Tiny small in the foreground facing the long path home. Epic scale. |
| 13 · Plan your own path | `tiny/l2/step11-1.png` | Almost home! Watch out for the tomatoes! | Several giant round red tomatoes rolled across the floor like boulders scattered on the route; Tiny weaving a path between them toward the near, warm doorway. Almost-there excitement. |

---

## Negative prompt (append to all)
> no text, no captions, no watermark, no logos, no humans, no other animals unless specified, not flat, not 2D cartoon, no harsh flat lighting, no clutter in the lower-center third, no extra mice.

## After generating
1. Save with the exact filenames above into `client/public/tiny/` and `client/public/tiny/l2/`.
2. L2 puzzle slides render immediately (already referenced in `tiny-l2-kitchen.json`).
3. L2 **onboarding** also needs wiring: create `tiny-l2-kitchen-slides.ts` (mirror `tiny-l1-signal-slides.ts`) with the captions/narration above, then add a `tiny-l2-kitchen` branch to `getOnboarding()` in `onboarding.ts`.

---

# Lesson 3 — "Up to the Landing" (Loops)

Same world, same `[HERO]`+`[STYLE]`. New world block + Pib hero. All art →
`client/public/tiny/l3/`. **Story (v2 canon):** Tiny is inside the house now;
**Pib is one floor up, trapped at a window, can't fly down, signalling for help.**
Tiny crosses the dark living-room floor and climbs the giant staircase to reach
Pib, while the **cat sleeps** below. Concept = loops.

**`[PIB]`** — Pib (identical in every frame he appears):
> Pib, a tiny round fluffy baby bird, soft pale-yellow downy feathers, oversized round dark eyes, a small orange beak, stubby wings too little to fly yet, perched and anxious. Pixar-quality 3D, ultra-cute.

**`[LIVINGROOM]`** — L3 world:
> Setting: a giant cosy night-time living room at mouse scale — every object enormous. Cool moonlight pours through a tall window; a vast warm parquet-wood floor with a faint rug, towering chair and table legs, a huge sofa in shadow. Far off, a **grand wooden staircase rises into the dark toward a high windowsill where a tiny warm light glows (Pib).** In the deep shadows at the foot of the stairs, a **huge sleeping cat** (soft, non-scary, gently breathing). Deep indigo-blue night shadows, warm amber pools of light. Tiny leaves a trail of glowing golden footprints of light.

> Each prompt = `[HERO] + [STYLE] + [LIVINGROOM] (+ [PIB] where noted) +` the Scene text.

**`[BOOKSHELF]`** — the finale world (steps 8–10, reaching Pib):
> Setting: a giant wooden BOOKCASE at mouse scale, seen face-on — packed with enormous colourful books whose stacked spines form a STAIRCASE of shelves climbing up into the dark. Warm wood, cool moonlight from the side, a light "climbing gap" up the front. Cosy, towering.

> **FINAL image set — activity is locked.** Three kinds: **onboarding storyboard** (5), **step beats** (6, left panel), **stage backdrop** (1). The loops reveal, the pattern, and "a loop inside a loop" are taught by ANIMATED scenes — NOT art. **Pib is revealed in STAGES:** a distant glow → reached on the top shelf → reunion.

### A · Onboarding storyboard → `l3/slide-1.png` … `slide-5.png`
Each = `[HERO] + [STYLE] + [LIVINGROOM] (+ [PIB] where noted) +` the Scene below. Written as shot directions — keep the **lower-center third calm** for the caption, and the **emotion arc**: awe → worry → dread → resolve → urgency.

**`l3/slide-1.png` — into the living room** *(awe, hush)*
> Wide establishing shot, **extreme low mouse's-eye angle**. Tiny squeezes through the thin gap beneath a colossal kitchen door — paw, nose and whiskers emerging first — into a cathedral-sized night living room that yawns open before him. Long diagonal shafts of **cool blue moonlight** fall from a tall far window across a vast parquet floor, dust motes drifting in the beams. Towering furniture looms in silhouette: a sofa like a cliff, table-legs like tree-trunks, a grand staircase faint in the deep background. Tiny is **small in the lower-left third**, mid-step, head tilted up in wide-eyed awe with a flicker of nerves, his little satchel catching a warm rim-light. **Shallow depth of field** — Tiny crisp, the giant room melting into soft bokeh. Deep indigo shadows, a warm amber spill from under a cabinet. Reverent, hushed.

**`l3/slide-2.png` — Pib, far up *(+[PIB], faint)*** *(worry, longing)*
> Low **over-the-shoulder** shot from just behind Tiny — the back of his head, ears and a raised paw sit as a soft-focus silhouette in the lower-left foreground — looking UP and across the dark room toward a single tiny **warm glow far away**: a high windowsill where **Pib** is the faintest, smallest hopeful speck, stubby wings half-lifted, haloed by a pinprick of golden light. The huge shadowed void between them — looming furniture, the staircase climbing into gloom — sells the **distance and height**. One thin moonbeam isolates the distant window. Everything cool blue except that single warm accent. **Keep Pib indistinct — a glow, not a readable bird.** The feeling: so far, so high, but there he is.

**`l3/slide-3.png` — the sleeping cat** *(dread, held breath)*
> Tense **low three-quarter** shot. Curled at the foot of the grand staircase in the mid-ground, an **ENORMOUS sleeping cat fills a third of the frame** — soft moonlit fur, a slow relaxed curl that implies gentle breathing, one ear, long whiskers; cosy yet **immense and dangerous purely by scale** (never scary-faced). Tiny is frozen **mid-step in the lower-left foreground**, weight on his back paw, one tiny paw pressed to his mouth — *shh!* — eyes huge, whiskers stiff, a bead of sweat. A creaky floorboard catches a highlight under him. The cat is lit cool with the faintest warm nose; Tiny holds a sliver of moonlight. Negative space and the cat's sheer mass create the suspense. A suspended, breath-held moment.

**`l3/slide-4.png` — the way up** *(resolve, daunting scale)*
> **Epic vertical hero shot**, camera tilted sharply UP from the floor at the base of the climb. A **grand wooden staircase and a towering bookshelf rise together into shadow** — step over step, shelf over shelf — vanishing toward a distant warm pinprick at the very top: Pib's window. Moonlight rakes across the stair edges so they glow, the heights fading into blue-black gloom. **Strong vertical leading lines** pull the eye all the way up. Tiny stands small but resolute at the **bottom centre-left**, chin lifted, sizing up the climb, his golden footprint-glow pooling at his feet. Awe tipping into courage — the mountain to climb.

**`l3/slide-5.png` — before sunrise** *(urgency, bravery)*
> **Dynamic forward-motion** shot, low side angle. Tiny strides off into the room caught **mid-step**, a determined little hero, leaving a curving trail of glowing **golden light-footprints** streaking behind him across the parquet (a touch of motion-blur on the trail, Tiny crisp). In the far background the tall window shows the night sky **just beginning to pale** — the faintest cool dawn-grey bleeding up into the indigo, one early hint of warmth at the horizon. The staircase looms ahead. The cool palette warms almost imperceptibly toward dawn. A **race against the light** — the clock is ticking.

### B · Step story images → `client/public/tiny/l3/`
| # | File | Step | Scene |
|---|------|------|------|
| 1 | `l3/long-floorboard.png` | 1 · sneak past the cat | Low wide shot across the moonlit parquet floor toward the staircase. Tiny mid-tiptoe, paw raised, glancing at the **huge sleeping cat** curled near the foot of the stairs. Quiet tension. |
| 2 | `l3/first-landing.png` | 4 · first landing (Pib a speck) | Tiny at the foot of the enormous staircase looking up; the first **landing** is the near goal. FAR up, a tiny window glows with an indistinct shape (Pib, a hopeful speck). *Is that…?* Don't show Pib clearly. |
| 3 | `l3/broken-step.png` | 5 · jump a broken step | Mid-climb: one step is **cracked and broken**, a dark gap. Tiny crouches at its edge, ready to leap. |
| 4 | `l3/bookshelf.png` | 6–7 · climb the bookshelf (+[BOOKSHELF]) | Tiny at the foot of a giant **bookcase**, its colourful stacked books forming a staircase of shelves up into the dark; Tiny looks up, ready to climb. High above, a faint warm glow (Pib). |
| 5 | `l3/pib-shelf.png` | 8 · reach Pib (+[BOOKSHELF] +[PIB]) | Top of the bookshelf: **Pib** on the highest shelf, clearly now — wings flapping, overjoyed — as Tiny climbs up the last books toward him. The payoff. |
| 6 | `l3/reunion.png` | 10 · reunion (+[PIB]) | Warm close-up: Tiny and **Pib** together at last, Tiny hugging the little bird; first faint dawn light in the window behind. Tender, glowing, relieved. |

### C · Stage backdrop (the climb renders the mouse ON this) → `l3/staircase-bg.png`
**Geometry MUST match the engine.** A side-view staircase of **~11 visible steps ascending in a straight diagonal from lower-LEFT to upper-RIGHT**: step centres run from **(24% from left, 12% up from bottom)** to **(74% from left, ~84% up)** — each step ≈ **+5% right, +7% up** from the last. **Top-right step:** a **warm-glowing window with Pib 🐦**. **Foot (lower-left):** the **sleeping cat**. Warm wood treads, cool moonlight, deep indigo shadows (match the `livingroom` palette). **No mouse** (engine draws it). Bottom ~10% calm. No text.
> Share it once generated — I tune `SX0/SDX/SY0/SDY` in `SkyStage.tsx` to land the mouse exactly on your steps.

> **Negative (all L3):** no text/watermark/logos, no humans, no extra mice, cat soft/sleeping/non-scary, not flat/2D, no harsh lighting. **Onboarding 1–4 + step beats 1–4: keep Pib hidden or a distant speck.**

## Wiring status
- **Step beats (B):** the 6 PNGs render the moment they land in `client/public/tiny/l3/` — already referenced in `tiny-l3-loops.json`. ✅
- **Stage backdrop (C):** referenced by every climb step's `bgImage`; until it exists the climb **falls back to the CSS staircase** (no breakage). Needs the one geometry tune after it lands.
- **Onboarding (A):** art only — the L3 onboarding still needs wiring (`tiny-l3-loops-slides.ts` + a `getOnboarding()` branch, mirroring L1/L2). Say the word and I'll wire it.
