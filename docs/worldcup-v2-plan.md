# World Cup Shootout v2 — feedback-driven revamp plan

**Project:** `world-cup-penalties` (Grade 3–4, 13 steps, LIVE).
**Source:** teacher classroom-implementation feedback (7 recommendations, prioritised).
**Goal:** resolve every feedback item and lift the lesson to "super awesome" (the archery-grade
treatment) — **plan-first, then phased PRs, production is sacred.**

Every claim below is grounded in a code read (5-agent research pass, cited `file:line`).

---

## What exists today (the parts the feedback touches)

- **Variables are custom blocks, not student-created.** `power`/`aim` are closure state inside
  `shootoutSim.ts` reachable ONLY through `rt.setPower` / `rt.setAim` RPCs
  (`shootoutSim.ts:223-224,350-358`); the kid picks a dropdown on `shootout_set_power` /
  `shootout_set_aim`. Naming/creating is never done by the child.
- **Two clashing event-block shapes (the L7 confusion).** `when green flag clicked` (standard hat)
  with `🏁 start the shootout` (`shootout_play`, a **stack block**) below it, vs `🔔 when the whistle
  blows` (a **C-wrap hat**, `whenHat` = `appendStatementInput("DO")`,
  `blocks-shootout-events.ts:34-47,52`). The "driver" is actually the kid's own `shootout_play`
  calling `rt.playShootout()`. Both blocks are used by **no other project** (grep-verified).
- **Striker look is already swappable, but author-controlled.** `stageConfig.strikerSheet`
  (`schema.ts:512`, enum `striker|strikerChampion|strikerGirl`) → `ShootoutStage.tsx:830`; three
  sliced sheets exist (`footballScene.tsx:15-26`). Keeper look is a name-string hack
  (`isMira = keeperName.includes("Mira")`, `ShootoutStage.tsx:494`), only 2 looks. Stadium is
  **hardcoded** (`stands.png` + a literal sky gradient, `:545,556`) — effectively one backdrop.
- **Per-student persistence already exists.** `store.ts:105-109` `characterSheet?: Record<string,string>`
  + `setCharacterField(projectId,key,value)` (`:977-986`), persisted via `partialize` + server jsonb —
  **no migration needed.**
- **Quiz figures render above options today** (`ConceptBeats.tsx:545-561,658`) — but only fraction
  figures; there's no "show code" kind yet. L9 questions describe scenarios in **words**.
- **Juice + sound are already at archery parity.** The gaps are a missing **mechanical wow-ladder**
  (no streak/combo) and a **silent, passive antagonist** (Rivals/Kova/Mira never taunt or get a
  distinct sound).
- **L4, L10, L11, L12 confirmed solvable + quality** → retain (feedback #7). `ageBand` reads `"3-5"`;
  feedback says Grade 3–4.

---

## The 7 recommendations → resolved approach

| # | Item (teacher priority) | Recommendation | Effort · Blast · Risk |
|---|---|---|---|
| 1 | **Learner ownership** (High) | **"Pick your player" pre-coding picker**, striker-first. New picker (reuse `OnboardingModal` grid) → `setCharacterField` → **project-scoped** `stageConfig` merge where **lesson-authored `strikerSheet` wins** (preserves the champion-kit reward + girl/Mira story beats). Stadium = fast-follow (needs new backdrop art). Keeper stays out (it's the opponent). | M · B · Low (striker is purely visual, outside the sim-recreate deps) |
| 2 | **Create variables** (High) | **Guided create → name → set → observe** teaching layer on the existing blocks, plus **one Learn beat that renders the REAL native `variables_set` block** via the working `explainer.blocks` field (archery precedent, zero new code). NOT native-variable mechanics — that's a worker-contract rewrite (blast-C) and "aim as a native value" is awkward for a 7-year-old. | M · A/B · Low |
| 3 | **L5/L6 difficulty order** (Medium) | **Keep L5→L6.** L6's easier *build* is offset by a new win mode + a live scoring rival + a losable match; reordering breaks the training→qualifier arc and invalidates L9 Q2's "back in the qualifier" reference. If needed, adjust difficulty **tags/hints**, don't reorder. | S · A · Low |
| 4 | **Standardize event blocks** (High) | **Collapse to the single wrapping `🔔 when the whistle blows` hat**; fold the round-driver into that hat's generator (`registerWhen(...) + await rt.playShootout()`). This removes the two-shape mismatch **and** dissolves #5 (no `start the shootout` left to rename). Confined to one lesson's JSON + one shootout-only generator + the shootout toolbox. | M · B · Low-Med (contained) |
| 5 | **Child-friendly terminology** (Medium) | **Dissolved by #4** — the `start the shootout` block ceases to exist, so there's nothing to rename and no "two whistle blocks" collision. (Fallback if we keep the driver: rename to `🏁 kick off the match`.) | — |
| 6 | **Quiz → code interpretation** (High) | **Add a small `blockSnippet` figure kind** rendered above the options (reuse the existing `QuestionFigure` path). Show the two-block code (`set power 5` outside / `set power 3` inside the whistle handler → what is power? **3**, last-write-wins). Lesson-local, reversible. (Real-Blockly-in-a-question deferred.) | S · A · Low |
| 7 | **Retain L4, L10–12** (Low) | **Confirmed** — all solvable + quality. Leave as-is. Also narrow `ageBand "3-5" → "3-4"`. | S · A · Low |

---

## The awesomeness spine (make it SUPER awesome)

Juice + sound are already there — so we spend effort on the two things the archery pass had that this
lesson lacks, ranked impact-to-effort:

1. **A read-streak wow-ladder** — perfect reads/goals escalate a visible payoff (a streak pill + a
   pitch-bending ding, à la `playArcheryHit`), so "read Mira 5×" lands as a rising climax, not flat.
   *Guard:* a streak-break flash must NOT fire on forgiving steps (`shake-the-marker` is 2-of-3).
2. **An active antagonist** — the Rivals/Kova/Mira currently never speak or get a distinct sound.
   Add mild football-banter taunts (archery's "Too slow." is the tone ceiling) + a distinct rival-kick
   sound (clone `playShadowArrow`). Turns a named-but-silent rival into a felt one.
3. **Real-block Learn beats** — show the actual block the kid will build (reuse `explainer.blocks`)
   instead of stylised diagrams, on the key concept steps. (Blast-B: edits shared `BlockBeat`.)

All three live in the lesson-dedicated `ShootoutStage.tsx` + `sfx.ts` (A/B) — fully revertible; C
touches the shared `ConceptBeats.BlockBeat` (adds shootout block-def imports).

---

## Phased delivery (small, reviewable, revertible — production is sacred)

Risk-ascending, value-delivering; each PR is preview → your attempt → merge, like archery.

- **PR1 — Quick wins:** L9 quiz `blockSnippet` (#6) · `ageBand→3-4` · confirm-retain L4/L10-12 (#7) ·
  optional L5/L6 difficulty-tag tweak (#3). *Smallest, lowest risk, a High-priority item shipped fast.*
- **PR2 — Event-block unification (#4/#5):** collapse to one whistle hat + fold in the driver + L7 JSON
  + toolbox + starter-blocks (no bare green flag). The concrete visual fix.
- **PR3 — Variable discovery (#2):** guided create→name→set→observe on L2/L3 + a real-`variables_set`
  Learn beat.
- **PR4 — Personalization (#1):** "pick your player" picker + `characterSheet` persistence +
  project-scoped `stageConfig` merge (authored wins). Striker-first; stadium fast-follow if art funded.
- **PR5 — Awesomeness spine:** read-streak wow-ladder + antagonist voice/sound (+ real-block beats if
  not already in PR3).

**Gates each PR:** `typecheck` · `build` · `validate:lessons` (14) · `check-assets` ·
`scripts/shootout-playtest.mjs` (re-prove forcing) · local :5173 walkthrough.

---

## Decisions I need from you (the real forks)

1. **Variables (#2):** guided create-experience on the rails *(recommended)* vs literal native Blockly
   variables (authentic CS, but blast-C worker rewrite + awkward "aim" value for a 7-year-old).
2. **Event blocks (#4):** collapse to one whistle hat *(recommended — hides the explicit "start" driver;
   the ref auto-runs once the whistle rule is written)* vs keep the driver but rename it `kick off the match`.
3. **Personalization (#1):** striker-only now + stadium as a fast-follow needing new backdrop art
   *(recommended)*; and do we fund **more striker character sheets** (today only 2 non-reward looks:
   blue boy + girl) so the choice feels real?
4. **L5/L6 (#3):** keep the order and (optionally) tweak difficulty tags/hints *(recommended)* vs a full
   reorder.

## Open questions folded into build (not blocking approval)

- Personalization merge must be keyed to `world-cup-penalties` / `stageType==="shootout"` so no other
  live lesson is affected; authored `strikerSheet` wins over kid choice.
- Event-hat collapse: ship per-step `starterBlocks` with an empty whistle hat (no bare green flag); N
  whistle hats → N `playShootout` calls (2nd+ are match-over no-ops — acceptable); check a mid-lesson
  child's saved workspace with an old `shootout_play` won't crash on load.
- Quiz snippet: nail the G3-4 framing of the last-write-wins answer + the distractor's misconception copy.
- Taunt copy passes child-safety + G3-4 reading level; streak-break suppressed on forgiving steps.
