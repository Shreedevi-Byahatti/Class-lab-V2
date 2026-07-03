# Lessons 1 & 4 — story-slide image prompts (missing images)

Missing story art across L1–L4: **one in L1** (a corrected hook slide — the old
`slide-2.png` showed Pib at a doorway, which contradicts the "Pib answers from
inside" story) and **four in L4**. (L2 art exists; L3 uses CSS scenes.) Drop the
generated PNGs at the paths below. Target size **512×286 (16:9 landscape)** to
match every other story slide; the app crops with `object-cover`, so a little
extra margin is fine.

| File | Beat | On-screen caption |
|---|---|---|
| `client/public/tiny/l1/hook-follow-light.png` | L1 · Night in the garden · 2 | "One light to follow 🏠" |
| `client/public/tiny/l4/sink-arrive.png` | The Dripping Sink · 1 | "The dripping sound! 💧" |
| `client/public/tiny/l4/sink-splash.png` | The Dripping Sink · 2 | "Splash! 💦" |
| `client/public/tiny/l4/sink-crossed.png` | You did it! · 1 | "Across the sink! 🎉" |
| `client/public/tiny/l4/cat-shadow.png` | You did it! · 2 (cliffhanger) | "A shadow…" |

---

## Style bible (already true of the existing slides — keep it identical)

> Polished **3D animated storybook illustration**, in the style of a Pixar /
> Illumination short film. Soft cinematic global illumination, **shallow depth
> of field** with a gently blurred background, subsurface scattering on fur,
> rounded friendly shapes, rich saturated-but-cozy color, a magical
> bedtime-story mood. Everything seen from a **tiny mouse's low point of view**,
> so ordinary house objects look **enormous**. Night-time interior of a human
> home. **16:9 landscape. No text, no words, no watermark, no UI.**

## Character bible (paste the relevant ones into each prompt)

- **Tiny (hero):** a small, adorable **grey house-mouse** standing upright on two
  feet; big round glossy **dark eyes** with bright catchlights; oversized rounded
  ears with soft **pink** insides; tiny pink nose; gentle **rosy-blush cheeks**; a
  small **brown leather satchel** on a strap across his chest; a long thin
  **curling tail whose very tip glows soft warm golden-yellow** (his magic signal
  light). Brave, curious, expressive.
- **The cat (villain, cat-shadow only):** a large **ginger tabby cat**, cream
  belly, pointed ears, long curling tail, big round eyes that **glow** in the
  dark — menacing but still cartoonish and cute, never gory or scary-realistic.

---

## 1 · `sink-arrive.png` — "The dripping sound! 💧"

*Story: at the top of the stairs is a giant sink — THAT was the dripping sound. A
cracked pipe leaks across the wet counter; the water washed Pib's crumb trail
away, but there's a door on the far side, the only way on.*

> Polished 3D animated storybook illustration, Pixar/Illumination style, soft
> cinematic lighting, shallow depth of field, cozy magical night mood, seen from
> a tiny mouse's low point of view so objects look enormous. 16:9.
>
> **Scene:** A tiny grey house-mouse — Tiny (big dark eyes, pink-inner ears, rosy
> cheeks, little brown satchel, a curling tail with a soft glowing golden tip) —
> stands small in the lower-left foreground at the near edge of an **enormous
> white porcelain bathroom sink counter** at night, having just climbed up. Across
> and above looms a **giant chrome faucet with a cracked pipe**, a fat water
> **droplet caught mid-fall**, glinting. The **wet counter** stretches away into
> the distance toward a small **doorway on the far right glowing with warm
> light** — the only way on. Shallow puddles reflect moonlight. Tiny gazes up at
> the dripping faucet, worried but determined, his golden tail-glow shimmering on
> the wet surface.
>
> **Light & palette:** cool deep-blue night, a soft shaft of moonlight from a
> window, bright specular glints on chrome and water, one warm golden pool from
> Tiny's tail and the distant door. **Mood:** adventurous, a little tense,
> wondrous. No text, no watermark.

## 2 · `sink-splash.png` — "Splash! 💦"

*Story: step under a falling drip and — SPLASH! Tiny has to cross the slippery
counter and dodge every drip.*

> Polished 3D animated storybook illustration, Pixar/Illumination style, dynamic
> action, soft cinematic lighting, shallow depth of field, cozy playful-peril
> mood, tiny-mouse low point of view. 16:9.
>
> **Scene:** On the wet porcelain sink counter at night, a **big fat water
> droplet crashes down and EXPLODES into a splash** right in front of Tiny — a
> small grey house-mouse (big dark eyes, pink-inner ears, rosy cheeks, brown
> satchel, curling tail with a glowing golden tip). A **crown of water and flying
> droplets** freezes mid-air, ripples spreading. Tiny **flinches back wide-eyed**,
> one paw up, dodging the splash, cute and startled (playful, not frightened).
> The giant cracked faucet drips in the softly blurred background.
>
> **Light & palette:** cool blue night with a bright highlight catching the
> splash, water sparkling, a warm accent from Tiny's tail-glow. **Mood:**
> startled, energetic, cute peril. No text, no watermark.

## 3 · `sink-crossed.png` — "Across the sink! 🎉"

*Story: not one splash! Tiny's rules — when the flag walk, when tapped hop —
dodged every drip all the way to the door.*

> Polished 3D animated storybook illustration, Pixar/Illumination style, warm
> triumphant mood, soft cinematic lighting, shallow depth of field, tiny-mouse
> low point of view. 16:9.
>
> **Scene:** Tiny — a small grey house-mouse (big dark eyes, pink-inner ears,
> rosy cheeks, brown satchel, curling tail with a glowing golden tip) — has
> reached the **far side of the sink counter and the little doorway**, completely
> **dry and joyful**: a happy mid-air little **hop, arms up, beaming relieved
> smile**. Behind him, softly blurred, the crossed wet counter and the cracked
> faucet still drip harmlessly. The **doorway ahead glows warm and inviting**; a
> few tiny celebratory sparkles float around him.
>
> **Light & palette:** warm golden glow from the doorway wrapping Tiny, cooler
> blue night receding behind, hopeful and cozy. **Mood:** triumphant, warm,
> relief. No text, no watermark.

## 4 · `cat-shadow.png` — "A shadow…" (cliffhanger → Lesson 5)

*Story: through the door… but a big shadow slinks across the wall. The cat is
awake, and watching.*

> Polished 3D animated storybook illustration, Pixar/Illumination style,
> suspenseful cliffhanger mood, dramatic low-key lighting, shallow depth of field,
> tiny-mouse low point of view. 16:9.
>
> **Scene:** Tiny — a small grey house-mouse (big dark eyes, pink-inner ears,
> rosy cheeks, brown satchel, curling tail whose golden glow has **dimmed to a
> nervous flicker**) — has just stepped through a doorway into a **dim new room**
> and **freezes in the lower foreground**, looking up in fear. Sprawled huge
> across the far wall and floor ahead of him is the **ominous silhouette shadow of
> a big cat** — pointed ears, whiskers, arched back — and within the darkness two
> **glowing round eyes** stare straight at him. The cat itself stays mostly a dark
> silhouette off to the side; the **menacing shadow and glowing eyes** dominate.
>
> **Light & palette:** very dark, deep blue-black shadows, a single sliver of
> cold light casting the giant cat shadow; the only warm points are the cat's
> glowing eyes and Tiny's faint flickering tail-glow. **Mood:** suspense,
> foreboding, a storybook cliffhanger — tense but still cute, never horror or
> gore. No text, no watermark.

---

## L1 · `hook-follow-light.png` — "One light to follow 🏠" (Step 1, beat 2)

*Story: far across the dark garden, one light glows in the giant house — the only
light in the dark, so Tiny will follow it to search for the lost Pib.*

> Polished 3D animated storybook illustration, Pixar/Illumination style, soft
> cinematic night lighting, shallow depth of field, cozy magical mood, tiny-mouse
> low point of view so everything looks giant. 16:9. **Match the palette and
> render of `slide-1.png`** (the existing night-garden hook).
>
> **Scene:** Tiny — a small adorable grey house-mouse (big dark eyes, pink-inner
> ears, rosy cheeks, a little brown satchel, and a curling tail with a soft
> glowing golden tip) — stands small in the foreground of a vast dark garden at
> night, seen three-quarter from behind, gazing across the garden. Far in the
> distance rises the silhouette of a **GIANT house**, and in it a **single warm
> golden window glows** — the only light in the darkness. Tiny looks toward that
> one light, brave and determined, about to set off. Silhouetted oversized flowers
> and blades of grass frame the foreground, fireflies drift as glowing specks, a
> big soft moon and scattered stars hang above.
>
> **Light & palette:** deep purple-blue night, the one warm golden window as the
> focal glow far across the garden, cool moonlight rim-lighting the grass, Tiny's
> warm golden tail-tip. **Mood:** hopeful, adventurous, the very start of a
> journey. No text, no watermark.

---

### Tips for consistency
- Generate all four in **one session / same seed family** so Tiny looks
  identical across them.
- If the tool drifts Tiny's design, feed it `slide-1.png` (or any existing L1/L2
  slide) as a **style/character reference image**.
- Keep the **glowing golden tail-tip** in every frame — it's Tiny's signature and
  a through-line from Lessons 1–3.
- Leave a little quieter space toward the bottom-center; the app overlays the
  caption there.
