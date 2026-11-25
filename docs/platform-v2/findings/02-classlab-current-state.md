# 02 — ClassLab's content architecture today, and what breaks at 1,000 lessons

All numbers measured on `fix/planner-code-panel` @ `dbfd88c`, 2026-08-20.

## The current shape, measured

| Thing | Today | ×1,000 lessons (linear) |
|---|---|---|
| Lessons | **22** JSON files | 1,000 |
| Lesson JSON on disk | **934 KB**, avg **42.5 KB**, max 96.7 KB (`archery-game.json`) | **~41.5 MB** |
| Lines of lesson JSON | **24,087** (avg ~1,147/lesson) | ~1.15 M |
| Steps (`tasks[]`) | **237** (avg 10.8/lesson) | ~10,800 |
| Beats (`theory.beats[]`) | **526** across 192 beat-carrying steps | ~24,000 |
| Distinct step-level keys in use | **35** | more |
| Distinct project-level keys in use | **21** | more |
| Stage types | **13** (`registry.tsx:23`) | 40–80? |
| Zod schema | **1,223 lines**, one file | unmaintainable |
| Onboarding slide sets | separate **TS** files (`*-slides.ts`, 72 KB) | 1,000 TS files |

How content reaches a child today:

```
client/src/data/projects/<id>.json ──(static module import, Vite chunk)──► the app bundle
                                                                             │
       TopNav.tsx:51  import(`@/data/projects/${projectId}.json`) ───────────┘
       PeekPanel.tsx:114  same
```

There is **no lesson content in the database and no API route that serves it.**
`api/_routes/` has `ai, applab, auth, library, play, report, rooms, settings, state, tools,
whats-new` — none serve lessons. The `public.projects` table is a cosmetic FK registry.
**Content is part of the application binary.**

Layout today is a set of project-level booleans and enums, resolved in
`ProjectWorkspacePage.tsx` (2,215 L): `sidebarMode` (`stepFocus` ×16 / `codeLab` ×4),
`stage`, per-step `stageType`, `outputInRail`, `immersiveBeats`, `authoring:"tap"`,
`runtime:"python"|"web"`, `toolbox`, plus `status`.

Stage usage is extremely lopsided — `teach` 73 steps, `maze` 65, then `shootout` 8,
`archery` 8, `sink` 6, `pizza` 5, `sky` 4, `workshop` 2. **Two stage types carry 81% of all
staged steps.** That is important: the long tail of stages is expensive per lesson served,
and the head is where template leverage lives.

---

## The eight things that break

### 1. Content ships inside the app, so content velocity is capped by the deploy pipeline

> **CORRECTED 2026-08-21.** The deploy-coupling half of this section stands and is the programme's strongest
> argument. The *transfer* half was wrong: lesson JSON is already per-lesson code-split (8–14 KB gz each,
> measured on a real build), so the projected 41.5 MB is build output, never a child's download. See
> [09-role-debate.md](09-role-debate.md) §1 and [../plan/UNIFIED-APPROACH.md](../plan/UNIFIED-APPROACH.md) §C5.

At 1,000 lessons the client build carries ~41.5 MB of JSON, emits ~1,000 content chunks,
and every typo fix in a lesson is a **merge to the production branch that redeploys the whole
app to live classrooms** (`CLAUDE.md` §3: *deploy = merge*, ~30–60 s to real children).
There is no per-lesson rollback: reverting one lesson reverts the app.

At a paid catalogue's editing rate — say 1,000 lessons touched twice a year — that is
~5–6 production deploys a day *for content*. Every one of them re-risks the runtime.
This is the single strongest argument in this document.

### 2. Authoring cost does not divide

A lesson is ~1,147 lines of hand-written JSON with no inheritance, no presets and no
includes. Two lessons in the same series repeat their toolbox, character set, teacher-key
patterns, beat scaffolding and stage config verbatim. There is no way to say *"this lesson is
a Tiny coding lesson, grade 1, 6 steps, maze stage"* and have the shape appear.

1,000 × 1,147 lines of bespoke JSON is not a content plan; it is a wall.

### 3. The step type is already Adhyayan's fat-optional-sibling shape

`Task` in `schema.ts:954-1108` carries 35 optional keys in production use, of which
several are mutually exclusive by convention only:

- block arm: `stageType`, `stageConfig`, `starterBlocks`, `solutionBlocks`, `toolbox`
- text arm: `starterCode`, `language`, `validator`, `quiz`, `blockCanvas`
- teaching arm: `theory` (with its own ~15-field beat), `interaction`, `cta`
- metadata arm: `stepType`, `facets`, `difficulty`, `track`, `success`, `intendedSolution`,
  `commonError`, `paletteGate`, `teacherNote`, `teacherKey`, `conceptIds`,
  `introducesConcept`, `whatYoullLearn`, `hints`, `rescuesFriend`
- finale overrides: `finaleTitle`, `finaleBody`, `finaleKicker`, `finaleEmoji`

Nothing structurally prevents a step from carrying `starterCode` *and* `stageConfig` *and*
`quiz`. The schema even has a hand-maintained `KNOWN_TASK_KEYS` set
(`schema.ts:936-949`) whose comment says *"Keep in sync with the Task object below"* —
a hand-synced list is exactly the mechanism that put Adhyayan's docs 12 types behind.

`TheoryBeat` (`schema.ts:731+`) repeats the pattern one level down: `scene`, `image`,
`caption`, `say`, `options`, `figure`, `blocks`, `explainer`, `recipe`, `interaction`,
`concept`, `level`, `objective`, `teacherNote` — a beat is "whatever the union of every beat
we have ever shipped" rather than a typed kind.

**We are at Adhyayan's 2023, with better validation.**

### 4. Layout is a boolean product, and booleans multiply

`sidebarMode` × `outputInRail` × `immersiveBeats` × `authoring` × `runtime` × `stage`
is already a 6-dimensional space in which only a handful of points are legal, and the
legality lives in `ProjectWorkspacePage.tsx`'s branches rather than in the schema.
`outputInRail`'s own doc-comment explains it exists to move the console into the rail *for
one lesson family*. The next three layout asks — "planner-style single step", "canvas on the
right", "game area on the right", "full-bleed board" — each add another flag and another
branch in a 2,215-line file.

The user's own framing ("*right rail customised on basis of flag: canvas / stage / game
area*") is the right instinct pointed at the wrong mechanism: it should be **one typed
region descriptor**, not a fifth boolean.

### 5. Nothing is code-split, so every child downloads every stage

`client/vite.config.ts` has no `manualChunks`, `build.sourcemap: true`, and the stage
registry has **no `lazy()` / dynamic `import()`** — `registry.tsx` is a pure type/predicate
module and the stage components are imported eagerly at their five dispatch sites
(`AppLabPanel.tsx`, `SproutSidebar.tsx`, `LessonSidebar.tsx`, `ShellSidebar.tsx`,
`ProjectWorkspacePage.tsx`).

Today that is 10,843 lines of stage code (MazeStage alone 2,203) plus bundled Blockly plus
Pyodide-by-CDN, shipped to a child doing a maths fractions lesson that needs none of it.
At 40+ stages this becomes the dominant cost on a classroom tablet.

### 6. QA is bespoke per lesson, and does not generalise

The gates that exist are good and unusually strong for this stage:
`pnpm typecheck`, `pnpm build`, `pnpm validate:lessons` (concept index + catalog + Zod),
`check:teacher-key`. Beyond that, `scripts/` holds **per-lesson** proofs:
`maze-check.mjs`, `maze-playtest.mjs`, `nest-check.mjs`, `quiz-check.mjs`,
`archery-playtest.mjs`, `archery-duel-proof.mjs`, `shootout-playtest.mjs`,
`shootout-starter-qa.mjs`, `shootout-toolbox-check.mjs`, `shootout-vars-check.ts`,
`eval-lesson.mjs`, `check-assets.mjs`.

That is roughly one bespoke proof per shipped game. It is the right instinct — *prove the
puzzle forces the concept* — expressed at the wrong altitude. At 1,000 lessons nobody writes
1,000 proof scripts; the proof has to belong to the **template**, run for every lesson using
it, forever.

### 7. Every new lesson shape edits the same four files

`ConceptBeats.tsx` 3,435 · `ProjectWorkspacePage.tsx` 2,215 · `store.ts` 1,783 ·
`AppLabPanel.tsx` 1,575 · `LabConceptsPanel.tsx` 1,335 · `schema.ts` 1,223.
Adding a template today means touching the schema monolith, the workspace monolith and the
beats monolith. With one author that is friction; with a content team plus AI agents working
in parallel it is permanent merge contention, and it means the blast radius of "add a
template" is "the whole workspace".

### 8. Variants are forks

`robo-big-day-out` → `robo-junior` → (scrapped) `robo-lite` are separate 60 KB JSON files
that share most of their content. `hero-comic-studio` is a recast of `comic-origin`.
A grade-band variant, a language variant, or a "lite" variant currently means copy-paste,
after which the copies diverge silently. At 1,000 lessons × (2 grade bands + 2 languages)
the fork model produces 4,000 files nobody can keep consistent.

---

## What is genuinely good today and must survive

Do not let a refactor throw these away — several were paid for in incidents:

1. **Zod validation with a `validate:lessons` gate.** Adhyayan has nothing equivalent and it
   costs them blank tasks in class. Keep the gate; make it modular.
2. **Per-stage config schemas** (`STAGE_CONFIG_SCHEMAS`, `schema.ts:684`) with the
   `superRefine` that rejects `stageConfig` without `stageType` (`schema.ts:1103-1118`).
   That is exactly the discriminated-union instinct, already half-built.
3. **The concept registry** (`concepts/registry.json`, v2, 1,904 lines) plus
   `concept-facets.json` and `eval-lesson.mjs` coverage checks. This is the curriculum spine
   for a 1,000-lesson catalogue and almost nobody builds it this early.
4. **The imperative `StageRef` contract** (`handlers` / `reset` / `getResult?`) — a clean,
   already-registry-shaped boundary between content and engine.
5. **Headless forcing proofs** — proving a puzzle cannot be cheated *before* it ships.
6. **`status: published | teacher-preview | draft`** — the seed of a publish workflow.
7. **The hard-won gotchas** (no bundled emoji font; no blanket reduced-motion reset; CSS
   `zoom` breaks Blockly hit-testing; ESM imports need `.js`). Any v2 renderer inherits these
   constraints, and doc 05 keeps them.
