# Lesson 1 — "Tiny's Signal" — complete slide deck (Commands)

*Each STEP = one slide. No beats yet — that's the next pass. This is the full set of slides
needed to teach the lesson end to end (≈45 min). Concept: **Commands.** Mechanics mixed:
🚶 MOVE · 🖊 DRAW · ✨ CREATE. Story: night falls in the giant garden, Pib is lost, Tiny acts
only when you command it — to move to safety AND to draw a glowing signal so Pib finds it.*

**Learning targets:** LT1 a command is one exact instruction · LT2 commands run in order ·
LT3 a pen-up (lift) command controls what you draw.

> **The storyline is the ONBOARDING, not tasks.** Like Robo (`RoboOnboardingOverlay` +
> `ROBO_SLIDES`), every lesson opens with an intro card + a narrated storyboard *before* task 1.
> So the old "S1 Story / S2 Story" tasks are **removed** — that story lives in the onboarding.
> Tasks begin at the teaching.

---

## ONBOARDING (overlay — plays before Task 1, not a task)
*Intro card → narrated storyboard → "Let's help Tiny!" Mirrors Robo's two-phase overlay.*

- **Intro card:** "Lesson 1 · Tiny's Signal" · subtitle · 🎯 *What you'll learn:* **Commands**
  (chips) · Grade 1–2 · ~45 min · N steps · **[▶ Begin the story]** / Skip.
- **Storyboard (~5 narrated slides):**
  1. Night falls on the giant garden. *(the world)*
  2. Pib floated away — lost, searching from above. *(the friend + stakes)*
  3. Brave little Tiny sets out… but the garden is huge and dark. *(the hero)*
  4. Tiny moves only when YOU command it. *(how you help — the hook to commands)*
  5. …and Tiny can draw a glowing signal so Pib finds it. **[Let's help Tiny! ✨]** *(the mission)*

---

## ACT 1 — What a command is  (teach)

**T1 · Teach — "What is a command?"**
A command is ONE exact instruction (real-life: "clap once" → one clap). One command → Tiny
does one thing, exactly. *LT1.*

**T2 · Teach — "Commands run in order"**
Stack commands and Tiny does them top-to-bottom, in order — change the order, change where
Tiny ends up. *LT2.*

## ACT 2 — MOVE practice  (skill 🚶)

**T3 · Move puzzle — "To the glowing mushroom"**
Give step commands to walk Tiny to the mushroom 🍄 for cover. (straight line, 2–3 commands) *LT1/LT2 applied.*

**T4 · Move puzzle — "The path that bends"**
A rock blocks the early turn — go across, THEN up. (order matters, ~5 commands) *LT2 consolidated.*

**T5 · Check — "Did it stick?"**
Inline MCQ: *what is a command?* · *Tiny went the wrong way — what do you change?* *Checks LT1+LT2.*

## ACT 3 — DRAW  (teach 🖊 + skill 🖊)

**T6 · Teach — "Tiny's glow-trail"**
Tiny has a glowing tail — now its commands also DRAW: every step leaves a line of light. A
drawn signal is how Pib will spot Tiny. *Introduces DRAW; motivates it in-story.*

**T7 · Draw puzzle — "A line of light"**
Command Tiny to draw a straight glowing line to make the first mark. (3–4 commands) *LT2 → draw.*

**T8 · Draw puzzle — "Turn the light"**
Change direction mid-draw to make a corner / an L-shape. (order builds shape, 4–6 commands) *LT2 → draw.*

**T9 · Teach — "Lift the glow"**
A **lift (jump)** command moves Tiny WITHOUT drawing — so you can start a new, separate stroke.
*LT3: pen-up control.*

**T10 · Draw puzzle — "A shape with a gap"**
Use lift + steps to draw a shape that isn't one continuous line (e.g., a square / a star
signal). (~8 commands incl. a lift) *LT3 applied.*

**T11 · Check — "Glow check"**
Inline MCQ: *which command draws?* · *which command moves without drawing?* *Checks LT3.*

## ACT 4 — Make it yours + close

**T12 · Create — "Your signal for Pib"**
Free-draw: the child draws their own glowing mark — their initial / a star / anything — then it's
**saved & shareable**. *The personal artifact (the BrightChamps "draw your name" beat).*

**T13 · Reflect — "You did it!"**
Recap: *I commanded Tiny to move AND to draw — with commands, in order.* Pib spots the signal
and swoops toward Tiny. Hook to Lesson 2. *Consolidate + cliffhanger.*

---

## Shape & pacing (≈45 min)
| Part | Slides | Type | ~min |
|---|---|---|---|
| Onboarding | overlay | intro + storyboard | 4 |
| Act 1 · what a command is | T1–T2 | teach | 6 |
| Act 2 · MOVE practice | T3–T5 | skill + check | 12 |
| Act 3 · DRAW | T6–T11 | teach + skill + check | 16 |
| Act 4 · create + close | T12–T13 | create + reflect | 7 |

**Onboarding (story) + 13 tasks**, one concept (*Commands*), reinforced across **move + draw**,
**2 checks**, a **personal saved artifact**.

## What this still needs (the "then we think" list)
1. **Onboarding is Robo-hardcoded** (`isRoboProject` gate in ProjectWorkspacePage + `ROBO_SLIDES`).
   To give Tiny its onboarding we must **generalize it** — lift the storyboard slides + concept
   chips into per-lesson data and un-gate the overlay. (This is the CLAUDE.md "lift onboarding
   into per-project config" task.)
2. **Build dependency:** T6–T12 need the **Artist/draw stage** (move = draw a line, lift = pen-up,
   free-draw/save). T3–T4 reuse the existing maze.
3. **Slide rendering:** how each task slide *looks* — teach as text+graphic, skill as the stage,
   check as the inline MCQ. (the beat/scene pass)
4. **Open:** 13 tasks ≈ right, or more move/draw puzzles per act for mastery/time?
