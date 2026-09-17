# Grade 3-5 "Express" demo for late joiners: findings and platform flow

**Status:** PLAN, no lesson code written yet. Date: 2026-09-17.
**Branch:** `agent/grade8-demo` (cut fresh from `claude/relaxed-galileo-vspgn` at `4aa607f`; the
old branch tip `0324d62` was already merged into production, so nothing was lost).
**Problem:** in Grade 3-5 demo classes many children join late. The full demo cannot finish in
the time left, so the late child never reaches the finale and never feels the product.
**Reference material read:** the BrightCHAMPS deck "Multiplication Table, Demo Grade 5-6"
(41 slides, EduBlocks Python, 55 minutes) and the `world-cup-penalties` lesson on production.

Every claim below is grounded in a file read on this branch. Where it is not, it is tagged.

---

## 1. The uncomfortable findings first

1. **The full G3-5 demo is already over budget for a child who arrives on time.**
   `world-cup-penalties.json` advertises `estimatedMinutes: 45` (the number the landing card
   prints, `LandingPage.tsx:1013`), but its 13 per-step `estimatedMinutes` sum to **65**.
   Late joiners are the loudest symptom of a lesson that does not fit its own slot.
2. **A lesson is bound to the room, not the child.** A student's lesson id is
   `classes.project_id`, read through the play token (`api/_utils/playAuth.ts:50,87`,
   `play.routes.ts:75`). Two children in one room cannot be on different lessons today.
3. **The teacher cannot move a child to a later step.** Teacher-driven navigation exists only
   as briefs (`docs/teacher-driven-navigation-brief.md`, `-implementation.md`); no
   `roomDrive`/follower code is on production (grep empty), and `setCurrentTask` is a plain
   setter (`store.ts:1079-1083`). A child navigates freely and alone.
4. **There is no "short path" inside a lesson.** The schema has `track: "core" | "bonus"`
   (`schema.ts:1778`), but zero lessons use `"bonus"` and no UI reads `task.track` (grep of
   `client/src/components` and `client/src/pages` returns only unrelated SVG props).
5. **An EduBlocks-style Python demo is the wrong tool for this band.** The attached deck is a
   Grade 5-6 competitor demo, 55 minutes, teacher-narrated slides, `int(input(...))` typed by
   the child. This repo has **no Blockly-to-Python generator** (grep for `pythonGenerator` /
   `generatePython` is empty); the EduBlocks-style host that exists is `WebBlockLab.tsx`
   (blocks to HTML/CSS/JS with a "See the code" panel, `:17-27`), used only by
   `planner-blocks` (ageBand 5-7, 60 minutes, 13 steps). Building a Python block host is an
   engine project, not a demo.

So the question is not "which setup". It is: **what is the shortest complete arc that reaches
a real finale on the stage we already have, and how does a late child get into it.**

---

## 2. What exists (the candidates, measured)

| Lesson | Stage | Band | Authored min | Per-step sum | Steps | Notes |
|---|---|---|---|---|---|---|
| `world-cup-penalties` | `shootout` | 3-5 | 45 | 65 | 13 | Live G3-5 demo. Variables, loops, events, if/else. Pick-your-player, champion kit, 5-lives final, gold cup. Harness-proven configs (`scripts/shootout-playtest.mjs`, run in CI `ci.yml:55`). |
| `archery-game` | `archery` | 5-6 | 45 | 58 | 12 | Live G5-6 demo. Same "super awesome" treatment. |
| `planner-blocks` | web `blockCanvas` | 5-7 | 60 | n/a | 13 | The EduBlocks-like builder. Wrong band, longest. |
| `comic-origin` | Python IDE | 7-8 | n/a | n/a | n/a | Text coding. Out of band. |

Stage registry truth: 17 `StageType`s (`registry.tsx:17`), not the 13 CLAUDE.md quotes.
Catalog: the G3-5 demo curriculum is `coding-g3-5-demo` › module `game-makers` › one lesson
(`catalog/curricula.json`, `modules.json`). A module may hold several lessons
(`robo-adventures` holds two), so a second G3-5 demo lesson is a data change, not a schema
change.

What the deck does that ClassLab already does better: its "teach" is ten minutes of slides read
aloud; ClassLab's teach lives inside steps as beats (`kickoff` has 5 beats: story, pick-player,
build-club, journey map, variables explainer). Its "checkpoint" is a teacher-scored 8-mark quiz
with slow/medium/fast branching; ClassLab has `stepType: "checkpoint"` question beats
(`group-check`, `knockout-check`). What the deck does that we should copy: a fixed
**warm-up (5) / build / wrap-up** frame the teacher can run from one page.

---

## 3. Recommendation: "World Cup Express"

A second lesson JSON on the **same shootout stage**, reusing proven configs and existing art,
cut to one arc of about 20 minutes. It feels as awesome because it *is* the same game: the
same striker pick, the same keeper, the same gold cup. It is shorter because it drops the
three things that cost the most minutes and the most confusion.

**Kept (the spine):** variables → loops → if/else, ending in the final against Mira.
**Dropped:** the events act (the whistle hat is the confirmed confusion point,
`docs/worldcup-v2-plan.md` item #4), the debug semi-final, the AI champion-kit step, one of
the two checkpoints, and the build-your-club beat.

### 3.1 Proposed arc (target 20-23 min on the clock, 25 with the trailer)

| # | id (new) | stepType | min | Concept | Source config | Proof status |
|---|---|---|---|---|---|---|
| 1 | `kickoff-express` | story | 2 | Frame + **pick your player** (`interaction: shootout-pick-player`) | `kickoff` beats 1-2 + journey map trimmed to 3 stops | existing beats, [Certain] |
| 2 | `first-kick` | practice | 3 | 📦 variable `power` | `first-firm-shot` stageConfig verbatim (`L1` in harness `:106`) | proven, [Certain] |
| 3 | `past-the-keeper` | practice | 4 | 📦 two variables `aim`, `power` | `past-the-keeper` stageConfig verbatim (`L2`/`L2V` in harness `:257,319`) | proven, [Certain] |
| 4 | `qualifier` | practice | 6 | 🔁 repeat 5 | `qualify` stageConfig verbatim (`L4` in harness `:108-113`) | proven, [Certain] |
| 5 | `the-final` | practice | 6 | 🧩 if/else, read Mira | `the-decider` stageConfig verbatim **plus `starterBlocks` that pre-place the whistle hat** so the child writes only the if/else | see open question A |
| 6 | `champions` | celebrate | 2 | recap (one derived question) | `world-champions` | existing, [Certain] |

Per-step sum: 23. Authored `estimatedMinutes: 25`. The number on the landing card must be the
honest sum this time.

### 3.2 Why not the alternatives

- **Trim the live lesson in place.** Rejected: it is live in classrooms, it has a v2 plan of its
  own (`docs/worldcup-v2-plan.md`), and a 65-minute lesson is a separate problem to fix.
- **Core/bonus tracks inside one lesson.** The right long-term shape, but it needs the rail to
  honor `track` (a B-class platform change in `SproutSidebar.tsx`) before any content can use
  it. Phase 3 below.
- **Builder app / EduBlocks Python.** Wrong band and no Python block host (§1.5).
- **Archery Express.** Same idea, right treatment, wrong band (5-6). Do it second if Express
  proves out.

---

## 4. Platform-level flow for the demo

### 4.1 How a late child gets in (decision needed)

Because the lesson is per room (§1.2), there are exactly two ways to hand a late child the
Express lesson:

- **(a) Two rooms per demo slot: "World Cup" and "World Cup Express".** The teacher creates
  both before class (NewRoomDialog, one lesson each) and sends late arrivals the Express link.
  Zero platform change. Cost: one extra room per session and a teacher habit.
  **Recommended for v1.**
- **(b) Per-student lesson override.** A `students.project_id` (nullable, falls back to the
  class) plus `resolveStudentToken` reading it, plus a teacher control in the roster. Class C
  (migration + auth path + prod-data write). Only worth it once (a) shows the Express lesson
  actually works in rooms.

Not an option today: the teacher jumping a late child to step N of the full lesson. That is
the teacher-driven navigation build (§1.3), and even when built it would land the child at
"the qualifier" with no variables taught.

### 4.2 The end-to-end flow (v1, option a)

1. **Teacher, before class:** Rooms → New room → picks "⚽ World Cup Shootout" (full) and a
   second room "⚽ World Cup Express (20 min)". Both entries in `NewRoomDialog.tsx:17-28`
   (the hardcoded list CLAUDE.md §6 flags; one line added, not a refactor).
2. **Late child opens `/play/<token>`** → `/api/play/hello` → landing shows ONE demo card with
   the honest minutes (`LandingPage.tsx:313-317, 410, 1013`) → **onboarding trailer**
   (3 slides, not 5; "Skip story" already exists, `RoboOnboardingOverlay.tsx:348-355`).
3. **Steps 1-6** as in §3.1. Mid-lesson wins use `quietWin: true` so the full-screen splash is
   saved for the final (`schema.ts:1776`).
4. **Finale** → the celebrate step → the existing report path (`api/_routes/report.routes.ts:11`)
   unchanged.
5. **Teacher** watches the avatar strip / PeekPanel as today. Nothing new to learn.

### 4.3 The teacher's one page (the deck's warm-up / wrap-up, made ours)

A single `teacherNote` per step already exists. Add a short runbook in the lesson's `kickoff`
teacherNote and the celebrate step: a 2-minute warm-up script ("do you know what coding is?"
from deck slide 3, in our voice), and a 1-minute wrap-up recap. No new UI.

---

## 5. Build plan (phased, each PR small and revertible)

**PR 1 (content, blast A + one B line):**
- `client/src/data/projects/world-cup-express.json` (6 steps, §3.1), id added to `index.json`.
- `catalog/modules.json`: `game-makers.lessonIds` gains `world-cup-express`; regenerate
  `catalog.generated.json` + lock (`node scripts/gen-catalog.mjs`).
- `world-cup-express-slides.ts` (3 slides from the existing football art in
  `client/public/tiny/football/`) + an `onboarding.ts` entry.
- `thumbnail` reuses `/tiny/football/the-decider.webp`; run `pnpm gen:tiles`.
- `NewRoomDialog.tsx` gains one `ProjectOption` line.
- Teacher keys on the four coding steps (`.claude/skills/teacher-key`).
- `scripts/shootout-playtest.mjs`: any config not already byte-identical to a lockstep
  entry gets its own entry and is proven solvable and uncheatable. The final's
  `starterBlocks` variant is checked by `shootout-starter-qa.mjs`.
- Gates: `pnpm typecheck` · `pnpm build` · `pnpm validate:lessons` · `node
  scripts/shootout-playtest.mjs` · `node scripts/shootout-toolbox-check.mjs` ·
  `pnpm playtest:screens:any` · a preview click-through of all 6 steps.

**PR 2 (teacher flow, blast A):** room-name suggestion "Express" in the dialog, the runbook
notes, and the landing card's minutes verified against the per-step sum by a small check in
`validate-lessons.ts` (authored `estimatedMinutes` must be ≥ the sum, for every lesson; this
would flag `world-cup-penalties` 45 vs 65 and `archery-game` 45 vs 58 as known debt).

**Phase 3 (platform, later, only if the Express lesson earns it):**
- Rail honors `track: "bonus"` (one lesson, two paths) — blast B.
- Teacher-driven navigation per the existing implementation brief — blast B/C.
- Per-student lesson override (§4.1 b) — blast C.

---

## 6. Open questions (answer before PR 1)

- **A. Can the final run without the child touching events?** `the-decider` uses
  `worldDriven: true` + `event_when_whistle`, and `keeper.cover: "telegraph"` commits its lane
  at the whistle. Plan: keep the config verbatim and pre-place the whistle hat via
  `starterBlocks` so the child only writes the if/else inside it. Whether a telegraph keeper
  can be read inside a plain `repeat` without `worldDriven` is **[Guessing]** and must be
  answered by the harness, not by reading. If neither works, the express final becomes a
  5-lives shootout vs Kova (loops + variables) and if/else is dropped from Express.
- **B. Room model:** confirm option (a), two rooms per slot, for v1.
- **C. Does Express replace or sit beside the full lesson on the landing page?** Both are
  student-visible demo lessons in the same module; the landing "quick projects" grid shows
  every visible demo lesson to teachers (`LandingPage.tsx:471-483`). A demo child sees only
  their room's lesson, so this only affects the teacher view.
- **D. Fix the 45-vs-65 number on the live lesson now?** A one-line content change with a
  revert ready; it changes what a teacher plans around.

---

## 7. What was checked and how

- Branch state: `git log`, `git merge-base` (old `agent/grade8-demo` tip = merged into prod).
- Deck: unzipped `ppt/slides/slide1..41.xml`, text extracted; structure summarised in §2.
- Lessons: `node -e` dumps of `world-cup-penalties`, `archery-game`, `planner-blocks` task
  fields, step types, per-step minutes, beats, and `stageConfig`.
- Platform: `registry.tsx`, `schema.ts` (Task, `ShootoutConfig`, `ProjectSchema`),
  `catalog/*.json`, `gen-catalog.mjs` guards, `NewRoomDialog.tsx`, `LandingPage.tsx`,
  `playAuth.ts`, `play.routes.ts`, `rooms.routes.ts`, `roomPresence.ts`, `store.ts`,
  `RoboOnboardingOverlay.tsx`, `WebBlockLab.tsx`, `shootout-playtest.mjs`, `ci.yml`.
- Not run: no app, no DB, no AI (this is a docs-only change; CLAUDE.md §4).
