# Build Requirements — Coding Fundamentals (Skyforge) · first slice

*Branch: `agent/coding-fundamentals-module`. Local-only, static (no DB / prod / AI / billing).
Plan-before-code: this defines requirements + acceptance before we touch `schema.ts`.
Specs it builds on: `content-architecture.md` (structure), `coding-fundamentals-module.md`
(the locked Skyforge arc).*

---

## 0. Guardrails
- **New branch, local-only.** Only static ops (`typecheck`, `build`, `validate:lessons`,
  file edits, headless block runs). No Supabase, no AI providers, no deploy.
- **Robo is discardable but must not break.** `validate:lessons` still passes on it; we don't
  migrate it — new lessons use the new format alongside it.
- **No engine net-new in this slice.** First lesson authored runs on an existing stage.

---

## 1. The learning context — *what & where kids actually learn* (design from here, not from fields)

### Who
**6–8yo, US Grade 1–2.** Early/emerging readers → **minimal on-screen text**, lean on
voice (TTS) + visuals + the **live teacher** to carry meaning. Short attention (~16–24 min
sustained). **Mixed pace** in every cohort (slow / medium / fast finish the same lesson).
Peers present (it's a group class, not solo).

### When
**Weekly ~45-min live session** + a **between-class Mission** at home. The module is a
**~10-week** arc. A kid **will** miss weeks, replay, or join late → episodic-but-accreting is
mandatory, not optional.

### Where — the four surfaces a lesson must serve
| # | Surface | Who's there | What happens | Built today? |
|---|---|---|---|---|
| 1 | **In-class student play view** | kid + teacher (live, screen-shared/co-piloted) | story beat → concept taught → guided puzzle(s) → build the artifact → **earn the Wing** | ✅ engine + workspace exist; **lesson *flow* (typed steps) does not** |
| 2 | **Teacher view** | teacher | runs the flow, **paces slow/med/fast**, sees roster/progress, gates the session | ⚠️ partial (rooms/teacher progress exist; pacing UI thin) |
| 3 | **Home / post-class** | kid + parent nearby | the **Mission** — no teacher, creative, lower-stakes, maybe a different device/time | ❌ none |
| 4 | **Parent view** | parent (the payer) | the **"leveled up" signal** — Wing Board, concept card, shareable artifact | ❌ none |

**This slice builds for surface #1 only** (the in-class lesson flow), but the *data model* must
not foreclose #2–#4 — the lesson JSON carries the pace variants (#2), the `postClass` Mission
(#3), and the artifact + concept-card copy (#4) even though their UIs come later.

### What (per lesson) — three things fused into one beat
A lesson teaches **a concept**, produces **an artifact**, and advances **a story beat** — and
per the locked spec these are the *same* event ("you ordered the takeoff = you earned the
Sequence Wing = Sparkwing gets its engine"). The data model must let one step carry all three.

### The 45-minute session anatomy (typed steps → real time)
Maps the `content-architecture.md` step types onto a real session, so authoring targets a
real clock, not an abstract list:
```
warmup     (~3m)  recap last Wing, reconnect the story        [light]
story      (~3m)  Skyforge beat opens the trial               [cutscene]
concept    (~5m)  teacher names the concept (TTS + visual)    [theory]
puzzle×N   (~15m) guided challenges, pace-tiered              [engine]
unplugged  (~5m)  optional, only if the concept needs it      [off-screen]
build      (~8m)  open creative artifact                      [engine]
checkpoint (~3m)  predict/debug — not a quiz                  [engine]
celebrate  (~3m)  earn the Wing, publish artifact, parent card[engine]
                  → postClass Mission handed off for home
```
**Mixed pace is a first-class requirement, not a footnote:** every `puzzle`/`build` step needs
a **floor** (slow kids finish), a **headline** (the target), and a **ceiling** (fast kids keep
going) — mirroring BrightChamps' Slow/Med/Fast sets.

---

## 2. First slice — scope (Path A: prove the pipeline before the engine)

**Build:** grow `schema.ts` to the typed-step model → author **Lesson 2 "Flight Plan"
(Sequence)** → `validate:lessons` green → (stretch) headless playtest.

**Why Lesson 2, not Lesson 1:** Flight Plan = sequence, which runs on the **existing maze
stage** — zero engine net-new. It de-risks the whole new authoring machinery (step schema →
validate → playtest → pace tiers → story beat → post-class) with one unknown instead of two.
Lesson 1 (First Flight) needs the not-yet-built Artist/draw canvas; it comes right after.
Episodic-accreting means we can build lessons in any order.

**In scope:** schema growth; the module/course/curriculum container JSON; Lesson 2 authored
end-to-end as data; validation. **Out of scope:** any net-new stage/engine; the Sparkwing
avatar *renderer* (we define its data, don't build the UI); teacher/parent/post-class *UIs*;
any DB/migration/billing; the other 9 lessons.

---

## 3. Functional requirements

### 3.1 Schema (`client/src/data/projects/schema.ts`)
- **R1 · Typed steps.** A `Lesson` carries ordered `steps[]`; each step has a `type` from
  `{warmup, story, unplugged, concept, puzzle, build, checkpoint, celebrate}` with a
  type-specific, **strict** payload (unknown keys = error, per the existing design).
- **R2 · Puzzle/build steps carry config-as-data.** `stageType` + `stageConfig` (reuse
  existing per-stage schemas) **plus** `toolbox` / `paletteUnlock` / `seed` — lifting today's
  hardcoded Robo logic into the lesson. (De-hardcode; unblocks every future lesson.)
- **R3 · Pace tiers.** Puzzle/build steps express **floor / headline / ceiling** (e.g.
  required vs optional sub-levels, or a `pace` block) so one lesson serves slow+fast.
- **R4 · Lesson metadata.** `storyBeat {opens, earns, changesWorld}`, `objectives`,
  `vocabulary`, `conceptsIntroduced` / `conceptsReinforced`, `artifact`, `postClass` (1, or 2
  if warranted), `earnsWing` (the collectible id).
- **R5 · Containers.** Lightweight schemas for **Module** (`world/hero/arc/wings/sparkwing`,
  ordered `lessonIds`), **Course** (gradeBand, ordered `moduleIds`), **Curriculum** — a
  registry above today's `index.json`.
- **R6 · Backward-compat.** Robo's current `tasks[]` format still validates; new lessons use
  the step format. Decide: a discriminated lesson schema (`tasks[]` *or* `steps[]`) vs two
  registries. (Lean: support both shapes; don't migrate Robo.)
- **R7 · Validator updates.** `validate:lessons` validates new lessons + containers, prints
  precise error paths, and still passes Robo.

### 3.2 Content authored
- **R8 · Module container** for `cf` (Skyforge world/hero/arc/wings + the Sparkwing parts
  model as data) + the course/curriculum registry entries (`coding`, `cod-g1-2`).
- **R9 · Lesson 2 "Flight Plan"** authored fully as data: the typed-step sequence (warmup →
  story → concept "sequence" → maze puzzles, pace-tiered → optional unplugged "command a
  family member" → build a sequenced takeoff → checkpoint → celebrate earns Sequence Wing) +
  `postClass` Mission + `storyBeat`, all on the **existing maze stage**.

### 3.3 Verification
- **R10 · `validate:lessons` green** on Lesson 2 + module + Robo.
- **R11 · (Stretch) headless playtest** — run the maze puzzle with a known-good program,
  assert `getResult()==="win"`. If it slips, it's the very next slice (it's the foundation of
  confident authoring).

---

## 4. Non-functional / constraints
- **Static-only & green gates:** `pnpm typecheck` + `pnpm build` + `pnpm validate:lessons`
  all pass on touched work. (Note: prefix pnpm with `COREPACK_ENABLE_STRICT=0` — version-pin
  quirk.)
- **6–8yo UX baked into the data:** minimal text fields, TTS-ready copy, visual-first.
- **Cohort-resilient:** nothing in a lesson may depend on having done the previous lesson's
  *story* (only the Wing collection accretes).
- **Light production:** narrative is authorable data + emoji/simple-illustration, not assets
  we have to produce per lesson.

---

## 5. Acceptance criteria (how we know the slice works)
1. `schema.ts` validates Lesson 2 (typed steps) **and** still validates Robo (old format).
2. A deliberate typo in a step payload (e.g. `gridSize.col`) → `validate:lessons` **fails with
   the exact path**, not a vague error.
3. Lesson 2 is **conceptually complete**: every step type exercised at least once, pace tiers
   present, story beat + post-class present, runs on the maze stage with no engine change.
4. `typecheck` + `build` clean.
5. (Stretch) the headless playtest wins Lesson 2's first puzzle.

---

## 6. Open decisions (need your call before coding)
1. **Pace model shape** — floor/headline/ceiling as *optional extra sub-levels* on a puzzle
   step, or a separate `pace: {slow, medium, fast}` block? *(Lean: optional sub-levels — closest
   to BrightChamps and simplest.)*
2. **Backward-compat** — discriminated single lesson schema (`tasks[] | steps[]`) or keep Robo
   in a legacy lane? *(Lean: discriminated single schema.)*
3. **How much container now** — full Module+Course+Curriculum JSON this slice, or just the
   Module + a stub registry? *(Lean: Module fully, Course/Curriculum as thin stubs.)*
4. **Playtest in this slice or next?** *(Lean: next slice — keep this one to schema + author +
   validate so it lands clean.)*
5. Carry-overs from the spec: **L6/L7 order** (keep faithful?) and **names** lock.

---

## 7. Beyond this slice (the sequence)
1. *(this slice)* schema + Lesson 2 + validate.
2. headless playtest harness.
3. **Artist/draw canvas** (net-new engine) → **Lesson 1 "First Flight"**.
4. remaining net-new engines in concept order (fix-it mode, events/tap, variables+counter,
   nested loops, draw-loop) → lessons 3–10 as each lands.
5. Sparkwing avatar renderer + Wing Board UI.
6. delivery layer (course/schedule/subscription + `classes.type`) — needs staging DB; only
   after the module proves out on local.
