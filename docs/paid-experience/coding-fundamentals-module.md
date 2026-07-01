# Coding Fundamentals — Module Spec (LOCKED v1)

*Status: world + companion + 10-beat arc locked (story-world research run + reconciled
against the real BrightChamps ladder). Built on **local only** for this module; evaluated
before any prod replacement. Supersedes the ideation draft `coding-fundamentals-10project-module.md`.*

Placement: `Curriculum: coding` → `Course: Coding · Grades 1–2 (cod-g1-2)` → **`Module: Coding
Fundamentals (cf)`** → 10 lessons. See `content-architecture.md` for the generic model.

---

## The world — "Skyforge Academy" (working titles; easy to rename)
A floating academy in the clouds where young cadets build and power-up a flying companion by
learning **"the Code"** that makes things fly. Sky/flight is globally legible, gender-neutral,
evergreen, and gives a natural *vertical* level-up metaphor (you climb the sky).

- **Hero = the child** (a new cadet) + a **buildable companion, the "Sparkwing"** — a
  creature-craft hybrid the kid names, colors, and equips, that gains one part/wing per trial.
- **Crew (mixed-gender, non-stereotyped):** *Captain Vale* (she/her, calm flight-captain),
  *Bolt* (they/them, excitable mechanic), *Professor Ada* (inventor). Text + optional TTS.
- **Foil = "the Static"** — a non-scary *force of chaos* that scrambles code (a **debugging
  foil**, modeled on codeSpark's Glitch), never a threatening villain.

**Delivery & resilience (from `content-architecture.md`, locked):** light platform-embedded
narration (authored data + simple motion/emoji/illustration + optional TTS), **teacher-
amplified** — not broadcast animation. **Episodic-but-accreting**: each trial is self-
contained; only the Wing Board + Sparkwing parts carry across weeks, so missed weeks /
replays / late joiners are safe. The world never implies a *plot* order on top of the
*concept* order.

**Why this world (grounded):** 6–8s are aging out of preschool narrative into collection/
mastery play; "you mastered LOOPS = you earned the Loop Wing" is a 1:1 concept↔beat map that
mirrors the codeSpark-stars / Kodable-properties-wheel / Khan-collectibles pattern and the
SDT competence/mastery motivator. Academy/earn-your-wings scored highest on the double-
weighted **cohort-resilience** criterion. (Full research + citations: handed off separately.)

---

## The locked 10-beat arc (Skyforge world × **real BrightChamps concept ladder**)

> Deliberately **faithful to BrightChamps' actual lesson identities & concept order** (a
> spiral, not a strict ladder) so we reuse every source deck/note/project — NOT the research's
> idealized re-ordering. **Functions are not in this G1–2 module** (it tops out at variables +
> conditionals + nested/draw loops).

| L | BrightChamps source | Concept | Skyforge trial | Earns | In-class artifact | Likely stage/engine |
|---|---|---|---|---|---|---|
| 1 | Geometric Shapes | **Commands** | *First Flight* | Command Wing | a drawn flight-trail (initial) | **artist/draw** (net-new canvas) |
| 2 | Hungry Robot | **Sequence & algorithm** | *Flight Plan* | Sequence Wing | a sequenced takeoff | maze/scavenge ✅ |
| 3 | Photo Frame | **Debugging** | *Static in the Lines* | Repair **Badge** | a fixed frame/trail | artist/draw + **fix-it mode** (net-new) |
| 4 | Steve & Alex | **Events** | *Signal Lights* | Event Wing | a two-actor signal scene | **sprite/play-lab** (wire tap/events) |
| 5 | Birthday Dance Party | **Events + Loops** | *Sky Dance* | Loop Wing | a looping sky-dance | **dance/loop** (net-new or sprite+repeat) |
| 6 | Flappy Bird | **Variables (score)** | *Star Counter* | Star Wing | a star-run w/ live score | **variables + on-screen counter** (net-new) |
| 7 | Car Game | **Conditionals** | *Fork in the Sky* | Choice Wing | a navigated obstacle run | maze (if-path) ✅ + conditionals |
| 8 | Wizard Game | **Synthesis (all so far)** | *The Grand Trial* | Ace **Badge** | a multi-mechanic mini-game | sprite (reuse 4–7) |
| 9 | Wonders of World | **Nested loops** | *Spiral Climb* | Spiral Wing | a built cloud-tower scene | maze/sprite + **nested-loop** affordance |
| 10 | Sunrise & Sunset | **Draw loop + conditionals (capstone)** | *The Sky Show* | **Pilot Wings** 🎓 | a shareable flight show | **draw-loop** canvas (net-new) |

**Wings vs Badges (honoring the spiral):** new **Wings** at L1,2,4,5,6,7,9; **mastery Badges**
at L3 (Repair) & L8 (Ace); L10 = graduation Pilot Wings. New concept = a Wing; combine/apply =
a Badge.

**Order quirk (open, recommend keep):** BrightChamps puts **Variables (L6) before
Conditionals (L7)** — slightly unusual but works (score → choice) and keeps source-asset
mapping intact. Default: keep faithful. Easy to swap L6/L7 if we want the textbook order.

---

## The companion — "Sparkwing" (locked: yes, buildable avatar — NOT a care-pet)
- **Form:** a customizable **creature-craft hybrid** (wings + a friendly creature face) — not a
  vehicle (reads boy), not a princess/cute-mammal (skews girl), not a fixed-gender human
  (triggers same-gender exclusion). Kid names + colors + equips it.
- **Mechanic:** earns **one part/wing per trial**; the collection only *accretes* (nothing
  decays) — so it's cohort-resilient (a needy Tamagotchi would "starve" between weekly classes
  and punish the missed-week kid). Ownership + creativity + accomplishment, no guilt loop.
- **Why:** at 6–8, personalization aids *learning* (not just engagement), same-gender/self-
  similar attachment is strong, and persistence/collection is the documented return-hook
  (codeSpark Create-A-Foo, Kodable Fuzz Builder, Prodigy pets). Single highest-leverage
  retention feature; modest production (a parts/skins system in lesson JSON).

## The Wing Board (the parent-facing "leveled up" signal)
A sky/board that fills one Wing/Badge per lesson — the visible accreting collection on the
cohort **Course Map**. Each week the parent gets: (1) "This week your cadet mastered ___ and
earned the ___ Wing," (2) the shareable artifact, (3) a more-complete Wing Board.

---

## Engine implications (what this module needs the engine to grow)
Reused as-is: maze/scavenge (L2,7,9), sprite (L4,8). **Net-new, in concept order (build
just-in-time):**
1. **Artist/draw canvas** (L1,3,10) — directional draw + set-pattern + draw-loop; the single
   biggest new surface (3 lessons + the capstone depend on it).
2. **Fix-it / debug mode** (L3) — load a broken starter program for the kid to repair.
3. **Events/tap wiring** (L4,5,8) — the parked sprite tap-event blocks, lit up.
4. **Variables + on-screen counter** (L6,8) — a `score` block + visible counter (unlocks many
   future game projects).
5. **Nested-loop affordance** (L9) — loop-inside-loop.
6. **Sparkwing avatar system** — parts/skins, persisted across lessons.

Each is bounded + reusable; each lesson's JSON is authorable against `schema.ts` today, with
the net-new engine bits built in order so each lesson ships fully playable.

---

## Open decisions
1. **L6/L7 order** — keep faithful (Variables before Conditionals) or swap to textbook order? *(recommend keep)*
2. **Names** — Skyforge / Sparkwing / Vale / Bolt / Ada / the Static are working titles. Lock or rename?
3. **Build start** — author **Lesson 1 (First Flight)** end-to-end next (steps + story beat +
   post-class) against a grown `schema.ts`, then headless-playtest and repeat?
