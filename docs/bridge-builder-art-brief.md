# Bridge-Builder — Game Canvas Art Brief

**For:** Art Director / illustrator + motion designer
**Product:** ClassLab — Grade-4 fractions lesson ("Bridge-Builder")
**Goal of this brief:** the interactive canvas today is a functional placeholder (flat SVG planks).
We want it redesigned into a delightful, characterful game world — every state and screen — while the
**math stays geometrically exact**. This document specifies each screen, its states, the cast, the
style, and the non-negotiable constraints.

---

## 0. The prime directive (read first)
**The planks ARE the fractions. Their lengths are the lesson, not decoration.**
- A `1/8` plank must be *exactly* 1/8 the length of the whole. A `1/2` and a `2/4` plank must render
  at *identical* lengths. `5/16` must be *visibly shorter* than `5/8`.
- Equal parts must *look* equal — no perspective, foreshortening, or "artistic" spacing that distorts
  proportion. The number-line/bar geometry is sacred; art dresses it, never fakes it.
- If a design choice fights the math (e.g. a dramatic 3/4 camera angle that skews plank lengths), the
  math wins. Style lives in the *materials, characters, lighting, and motion* — not the proportions.

Everything below is in service of making the *correct* fractions feel *awesome*.

---

## 1. Who it's for
- **Kids ~9–10 (US Grade 4).** Many are ESL — so **no text baked into art**; all words are live UI
  (localizable). Read on a classroom projector *and* a tablet.
- **Context:** a 1-on-1 conversion demo and live classrooms. The "wow" screens (a bridge completing;
  a wrong bridge falling short) are what a parent remembers.

## 2. The world & tone
- **Story:** a Bridge Crew rebuilds a rope-and-plank bridge across a gorge after a storm, using planks
  cut to *fraction lengths*. Cut → match → span every gap before nightfall.
- **Style:** warm, cheerful **storybook 3D render (soft Pixar-ish)** — must sit consistently beside our
  other math worlds (Tiny's Candy Shop, Maya's Tower Crew, Fraction Pizzeria). Golden-hour warmth.
- **Anchor reference:** the lesson hero image already generated — a kid builder in a yellow hard hat +
  orange vest on a wooden plank bridge over a rocky gorge at sunset, with a small helper animal. Match
  that character design + palette. (File: `client/public/tiny/bridge/bridge-hero.jpg`.)
- **Palette:** warm timber/wood browns, rope tan, canyon terracotta, sky gradients that shift
  **day → dusk → night** across the lesson. Fraction pieces may carry a subtle accent tint so parts
  read apart, but wood should still feel like wood.

## 3. Canvas format & layout constraints
- The scene is a **fixed 520 × 280 stage scaled to fit** its container (≈ 1.86 : 1). Design to that
  aspect; assume it can be shown from ~360px wide up to a projector.
- **Top strip = the "work board"** (a wooden signboard) holding the live instruction/prompt text
  (live UI text, not art).
- **Interactive zone = lower two-thirds** (planks, gorge, gap, buttons).
- Fraction labels (e.g. "1/8", "5/8") must stay **legible at small sizes and at projector distance**.
- Provide art as **layered, exportable assets** (backgrounds, characters, props, FX separate) so we can
  animate and re-compose in code.

---

## 4. The four screens (game modes) + every state to design

### A. CUT — "cut a plank into equal parts"
*The child taps a whole plank to divide it into N equal pieces; each becomes 1/N.*
- **A0 · Idle:** one uncut whole plank centered on the work table; a tappable saw/hand affordance;
  board reads "Tap to cut into N equal parts."
- **A1 · Cutting (progressive):** each tap adds one cut line; the plank re-divides into 2, 3, … N
  *equal* segments; each segment gets a "1/N" chip. Want a satisfying **saw/snap** motion + a little
  sawdust puff per cut.
- **A2 · Solved:** N equal parts, each labeled 1/N, a warm success flourish (sparkle + checkmark + the
  builder's thumbs-up).
- *Assets:* whole plank (wood grain), cut-line/saw FX, per-part label chip, success FX.

### B. COMPARE / MATCH — "which plank is longer? (or Same?)"
*Two planks shown at their true fractional lengths; tap the longer, or "Same length" when equivalent.*
- **B0 · Idle:** two planks stacked, each drawn at its exact fraction of the full span (e.g. 2/3 vs 2/5,
  or 1/2 vs 2/4), fraction labels at left; a "Same length" button; board asks the question.
- **B1 · Wrong pick:** the tapped plank gives a gentle shake + dims; a soft hint appears. **Never a
  punishing red X.**
- **B2 · Correct — longer:** the correct plank glows/lifts; success cue.
- **B3 · Correct — equal (the equivalence "aha"):** the two planks **slide and overlay to reveal they
  are the exact same length** — this is the money moment for 1/2 = 2/4. Make the overlay delightful
  (they click together, a sparkle, "Equal!").
- *Assets:* two proportion-accurate planks, the "Same" control, the overlay/click-together animation,
  glow/dim states.

### C. SPAN — "lay 1/den planks to reach num/den across the gorge" (the heart of the game)
*Add like fractions physically: lay unit planks end-to-end to span a gap of exactly num/den; the walker
crosses. Too few (or wrong size) falls short.*
- **C0 · Idle:** a **gorge** (two cliff faces, a drop with depth/parallax), a **gap** to bridge whose
  width = num/den of the crossing, a faint **1/den tick scale**, a **dashed target outline** at the far
  edge, a **walker** waiting on the near cliff, a "+ lay 1/den" button, a running total ("laid: x/den").
- **C1 · Laying (progressive):** each tap drops one 1/den plank into the next slot with a **satisfying
  thunk + slight bounce + dust**; the total ticks up; rope lines tighten.
- **C2 · FALLS SHORT — the parent-WOW / misconception moment:** the child (or a rival crew) laid the
  wrong amount / wrong-size pieces (e.g. thinks 3/8 + 2/8 = 5/16) → **the bridge visibly does not reach
  the far cliff.** The **walker steps up, peers over the edge at the gap, and can't cross** — a beat of
  suspense, gentle "not yet" tone (no failure shaming). This screen must read instantly as "too short."
  **Design this as a hero moment** — it's the thing a parent remembers.
- **C3 · Overshoot:** an extra plank won't fit — it wobbles/hangs over the far edge and is refused.
- **C4 · SUCCESS — spanned exactly:** the last plank clicks in, the deck connects to the far cliff, the
  **walker crosses**, and the town/crew celebrates (confetti, cheer, sun-glint). This is the payoff of
  every span; make it feel earned and joyful.
- *Assets:* the gorge/canyon environment (with depth), cliff edges, the gap + target outline, the tick
  scale, plank-laying animation, and the **walker with a full pose set** (see §5), success celebration
  FX, the "falls short" staging.

### D. AMBIENT — the living story rail
*Shown in the side rail while the child reads a story/teach beat; it never gates, it just keeps the
world alive.*
- **D0 · Calm gorge:** a partly-built bridge across the gorge, the builder present, soft ambient life
  (birds, clouds drifting, rope sway, a rolling tumbleweed).
- **D1 · Time-of-day progression:** the sky shifts **dawn → day → dusk → night** across the 12 steps so
  the lesson feels like one day (mirror how our Pizza world does day→night).
- **D2 · Cheer:** when the child solves a step, a brief celebratory beat (the builder waves, a plank
  slots in, the bridge grows one section).

---

## 5. Cast / character sheets needed
- **The Builder (hero, the kid):** hard hat + orange vest, matching the hero image. Poses: *idle,
  cutting/sawing, laying a plank, cheering, thinking.*
- **Inspector Sam (the checker):** makes claims the child must verify ("2/5 is longer than 2/3 — right?").
  Poses: *pointing at a plank, unsure/scratching head, thumbs-up (correct), surprised (caught out).*
- **The Walker (a townsperson/animal who crosses):** the emotional stakes of SPAN. Poses: *waiting,
  walking across happily, peering nervously over the edge (falls-short), celebrating on the far side.*
- **Optional — the Rival Crew:** appears for the "wrong bridge fell short" moment (a cold/careless
  builder whose 5/16 bridge is too short). Keep them a lovable antagonist, not scary.
- Reuse the **helper animal** from the hero image as a recurring mascot.

## 6. Feedback & FX language
- **Success:** warm — sparkle, checkmark, a soft chime, the builder/crew reacting. Escalate a bit for a
  completed span vs a single cut.
- **Not-yet / wrong:** gentle and encouraging — a shake, a dim, a hint bubble, a "let's try again" beat.
  **No red X, no buzzer, no shame.** A wrong guess is treated as thinking, not failure.
- **Progress:** a small **bridge-progress motif** (how many gaps spanned so far) that visibly grows as
  the lesson advances toward the finished bridge at the celebrate step.

## 7. Hard constraints (please design within these)
1. **Proportional accuracy** of every plank / gap / number line (see §0). Equal parts look equal;
   equivalent fractions render identical; falls-short is geometrically honest.
2. **No text baked into sprites** — all labels/prompts are live UI (ESL + localization). Emoji, if any,
   must be **OS-native** (do not supply a bundled emoji font — it renders blank on Safari).
3. **Motion is the lesson** — the plank laying, the reach, the overlay-to-equal are *teaching*
   animations; keep them. Offer a calmer variant for reduced-motion, but never freeze the educational
   moment.
4. **Both light and dark** friendly, and legible on a **projector** and a **tablet**.
5. **Layered, exportable assets** (bg / characters / props / FX on separate layers) for code assembly +
   animation. Vector-friendly where possible for crisp scaling.

## 8. Deliverables requested
- **Style frames** for each screen's key states: CUT (idle → cutting → solved), COMPARE (idle → equal-
  overlay → longer-correct), SPAN (**idle → laying → falls-short → success**), AMBIENT (day + dusk).
- **Character sheets** for Builder, Inspector Sam, Walker (+ optional Rival) with the pose sets in §5.
- **Environment:** the gorge/canyon (with depth), the work table, day/dusk/night skies.
- **Prop + FX kit:** planks (whole + unit sizes), saw/cut FX, plank-thunk + dust, sparkle/confetti,
  hint bubble, the target/tick overlay treatment.
- **The two hero moments in full:** a **completed span (walker crosses)** and a **falls-short bridge**.

## 9. References
- Anchor character + palette: `client/public/tiny/bridge/bridge-hero.jpg` (already generated).
- Style consistency: our shipped math worlds — Tiny's Candy Shop, Maya's Tower Crew, Fraction Pizzeria
  (warm storybook, living side-rail world, day→night).
- Current functional prototype (what we're replacing): the flat-SVG cut / compare / span scenes in
  `client/src/lib/blockly/stages/BridgeStage.tsx` — see the preview at `client/preview-bridge.html`.
- The lesson these screens serve: `client/src/data/projects/bridge-builder.json` (12 steps; equivalence
  → adding like fractions; the misconception "catch the mistake" beat is where SPAN's *falls-short*
  lands hardest).

---

*Questions on the math constraints or the state list → the ClassLab content team. Anything that would
compromise proportional accuracy, flag before designing — we'll find a way to keep it exact and still
gorgeous.*
