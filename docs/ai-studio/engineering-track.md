# AI Studio — engineering track (platform work, separate from lesson authoring)

Companion to [`DESIGN.md`](./DESIGN.md). Phased so each module's platform
dependencies land with (or before) its lessons. Blast-radius classes per
CLAUDE.md §2; every `api/` touch runs the release-verification protocol;
every C item gets the adversarial critic pass + a written rollback; every AI
item gets quality + child-safety + cost evals.

**Current focus: Phase 0 only (Module 7).** Phases 1–3 are recorded so the
sequence is designed, not started.

## Phase 0 — with Module 7 authoring
Module 7 has NO generative AI and no child data leaving the device at
inference: it does not trip the NORTH-STAR H5 gate.

| # | Item | Class | Notes |
|---|---|---|---|
| E1 | `trainer` stage: StageRef impl + registry.tsx + `STAGE_TYPES`/strict config in schema.ts + AppLabPanel switch + ~~4 modes (train/sabotage/grid/game)~~ **2 modes shipped: `train` + `game`** | B | Branch from prod schema (commit/commitRecall + probability doctrine live there). `sabotage` and `grid` were not built — see E1a |
| **E1a** | **The knobs L6-L9 block on.** The `stageConfig` surface L6-L9 were specced against does not exist; `TrainerConfig` is `.strict()` (`schema.ts:930-1020`), so every fictional knob is a validation error. Schedule these as platform work, per lesson: **L6** — a census surface (two panels: *how many* AND *which kinds*) + a coverage/style gate on the fix; **L7** — a Ghost Journal + its gate, and a something-else class gate; **L8** — `grid` mode + a **per-ROW** coverage gate + a report-lines gate; **L9** — nothing new, provided the encore stays re-specced (audience draws into the existing classes). Raising the 4-class cap (`schema.ts:938`) is NOT in scope unless L9's live fifth class is revived | B | Each lands **before** its lesson is authored, or the lesson is authored against fiction. `balanceRatio`, `requireCycles`, `accuracy{}`, `dualTray`, `varietyMinDistance`, `ghostJournalMin`, `gridCellMin`, `reportLines`, `breakBelow`, `packs[]`, `capture{}`, `engine{}`, `ui{}`, `game{}` are all fictional today |
| **E1b** | **Give the teacher layer a surface on trainer steps.** `lesson.stage === "trainer"` is inside `isMathStage` (`ProjectWorkspacePage.tsx:1737-1738`), so the 💡 Tips strip never renders (`:1747-1748`, `:2205-2213`), `AppLabPanel` never mounts (`:1891-1892`), and the teaching-screen 🗝️ key only materialises on steps that have question beats (`:1605`). Result: measured 51 authored `teacherKey` lines, 15 openable, 36 dead — plus every `say`, task note and `intendedSolution` with no surface at all. The pieces exist and are gated off, not missing | B | **Blocks L6-L9 authoring**, per `module-7-lessons.md` §5: four more lessons of notes into a panel that does not render is four more lessons of invisible work. Also: `check:teacher-key` skips every blip lesson because `status` is `"teacher-preview"` (`scripts/teacher-key-check.mjs:80`) — extend it, or fix the keys before the flip to `"published"` |
| E2 | ~~TF.js loader per the Pyodide CDN pattern~~ **NOT BUILT, and deliberately.** The shipped engine is dependency-free pure-TypeScript k-NN (`lib/trainer/engine.ts`), because the same code then runs in the node proof harness and `eval-trainer` can assert the pedagogy in CI. A CDN-loaded model cannot be proven that way. `embed()` remains the seam if a stronger feature extractor is ever needed | — | see `DESIGN.md` §E, ML approach |
| E3 | ~~Typed zod slice `student_progress.extra.aiStudio` + int8 embedding quantization~~ **Built simpler:** `aiStudioDrawings` (plain base64, last 24) on the ordinary per-project state slot (`store.ts:118`, `:1051`), plus **`client/src/lib/blipCarry.ts`** — the cross-lesson gather that makes one Hatch survive nine `projectId`s and a shared classroom iPad, over `GET /api/play/progress/all` (`play.routes.ts:127-132`). Gated by `pnpm check:blipcarry` | B | No new column, no new route, nothing to release-verify. **Still NOT BUILT:** model manifests v1-v4, `accuracyHistory`, `ghostJournal`, `ghostMap` — L7 and L8 depend on the last two (E1a) |
| ~~E4~~ | ~~`POST /api/play/snapshot` — student canvas batch save~~ **NOT BUILT and not needed:** drawings ride the existing progress state (E3). If a future lesson does need a real upload path, this row comes back and release-verification applies | — | Today's snapshot route is still teacher-JWT only |
| E5 | `scripts/eval-trainer.ts` — headless REAL-engine proof harness for every authored pack **AND every trainer step**: gate reachability, finale failability, belt uniqueness and belt-vs-bucket leakage are all asserted today ("step gates are reachable (30 trainer steps audited) — no unreachable gate"; "every finale can be failed by a careless inspector — all 5 belts carry a card the Blip misreads"; "every lesson's belt is its own — 5 distinct belts"; "no belt card is already in a bucket — all 30 belt cards are fresh") | tooling | The maze forcing-proof law applied to data; gates A-class content. **This is the single biggest reason L6-L9 will be cheaper than L1-L5 were** — four L1-L5 steps once shipped that no input could complete, through typecheck, validate and the old pack-only harness all green |
| E5a | `scripts/module-7-playthrough.mjs` (`pnpm playtest:module7`) — opens EVERY trainer step in a real browser and finishes it | tooling | Reasoning about a gate is not pressing the button. Needs a vite on 5174 |
| E5b | `check:blipcarry` (the child's Hatch survives a change of device) · `check:blipart` (all 33 diagrams draw, no beat falls through to the placeholder) · `check:hatchgame` (the Be-Hatch unplugged game is playable end to end) | tooling | Plus `validate:lessons` rules for one-name, the 45-word `say` cap, dangling diagram keys and bare beats |
| E6 | Curated-pack pipeline (real images + author-time embedding cache + checksum) + the L4 pack exchange (teacher-mediated swap; authored Crew Pack as the no-dependency fallback) | A/B | |
| ~~E6a~~ | ~~Webcam / upload capture in the Capture Bay~~ **STRUCK from v1, deliberately.** Not built (`grep -rn webcam` over `stages/TrainerStage.tsx` and `lib/trainer/` → nothing; the whole capture surface is `allowDraw` + `inkThreshold`, `schema.ts:951-956`), and L7's encore and L9's demo are re-specced for the drawing pad instead (`module-7-lessons.md` §L7, §L9). Reviving it is **not** a UI task: a camera pointed at a classroom of 8-11-year-olds is a different child-safety case from a drawing pad even when no frame leaves the device, so it needs its own written note (frames stay on device, nothing persisted, nothing uploaded) **and** an amendment to the H5 scope note in `DESIGN.md` §F.1 | — | see `DESIGN.md` §E, Capture Bay |
| E7 | `ai_studio_train/test/ghost` student_events types + include `misconception` in the `quiz_answer` payload | **C** | API contract change; the misconception fix is one line of high leverage |
| E8 | Catalog wiring: curriculum `coding-g3-5-paid` + module `how-ai-works` + **courses.json listing** (avoid the math-g5/g6 orphan bug) + gen-catalog tombstones + entitlements (P6) | **C** | Second paid program ever; ids freeze at first publish |
| E9 | Ghost Map printable (client print-CSS) + portfolio surface + PeekPanel/room-detail reads of `ai_studio_*` | B | |

## Phase 1 — hard gate BEFORE any Module 8 generative lesson

| # | Item | Class |
|---|---|---|
| E10 | The WRITTEN child-safety case + evals (chat, image, video, music scope; also regularizes the already-live student Concy chat + image routes) + the NORTH-STAR H5 amendment | doc gate for E11–E14 |
| E11 | Input/output moderation + blocklist + `policy.ai_*` events via policySink (audit_events) | **C + AI** |
| E12 | Age-band parameterisation of the aiAssist personas (chat/code/explain currently hardcode grades 9–12) | **AI** |
| E13 | Rule-card composer: child rules compiled SERVER-SIDE into the system prompt (child text is never raw injection) + the ask-don't-answer response-shape verifier | **C + AI** |
| E14 | Per-lesson chat scenario config (pinned prompts for set-piece transcripts) + teacher transcript visibility | B/C |

## Phase 2 — with Module 9

| # | Item | Class |
|---|---|---|
| E15 | Iteration board (compare grid + written-reasons capture) | B |
| E16 | Game-asset insertion (saved posters → the child's own game project assets) | B |
| E17 | Image budget re-tune: per-module allowance + teacher top-up (the 50¢ LIFETIME student cap collides with a 9-lesson image module) | **C** (money) |

## Phase 3 — with Module 10

| # | Item | Class |
|---|---|---|
| E18 | Student video route + per-student clip budgets + moderation (~6 clips × 30–80¢/child — pricing decision) | **C + AI** |
| E19 | Music-gen provider (evaluate fal audio endpoints first, else dedicated vendor) + audio storage | **C + AI** |
| E20 | Mic capture for the child's OWN narration voice (voice.ts no-op stub revisit; no TTS voice cloning ever, per the Hatch Law) | B/C |
| E21 | Timeline/assembler stage (clips + audio + titles on a simple track view) — the biggest new UI of the track | B |
| E22 | Premiere kit (in-room playback surface; no share links) | B |

## Verification expectations (Phase 0)
- Stage + loader: typecheck/build green; drive the trainer in a browser
  locally (train and game modes — `sabotage` and `grid` are not built) with
  screenshots; the never-fake doctrine holds (no authored runtime numbers
  anywhere).

### The L6-L9 proofs, each due BEFORE its lesson is authored

Naming them here is what stops L6-L9 repeating the gate defects that shipped
in L1-L5. Each is an assertion in `scripts/eval-trainer.ts`, written against
the real engine, before any JSON exists.

| Lesson | The proof that must pass first |
|---|---|
| **L6** | The skew **measurably changes the boundary tray on this engine**. A count skew is not a proof — at `k: 1` there is no vote (`engine.ts:56-63`), so the effect must live in coverage/style: the one-kind pack misreads the boundary card, the varied pack does not, and adding *varied* examples (and only varied ones) moves the tray |
| **L7** | The ghost card reads **"very close" and is wrong**, and the Something-Else class **reduces but does not zero** the bait count — a boundary card must still ghost, or the lesson ends with "we fixed it" |
| **L8** | A 24-card tray fills **every true-class ROW** to the gate (≥4), and the worst-pair repair is measurable (the cell lightens after targeted examples). Off-diagonal cells may legitimately be zero |
| **L9** | The encore path is **deterministic**: whatever the audience draws, the outcome is explainable from the Ghost Map, and no gate depends on a live roll going the lucky way |
- E4/E7/E8: release-verification protocol against the Vercel preview before
  any merge; schema-diff empty; written rollback.
- Content: `pnpm validate:lessons`, `pnpm check:teacher-key`,
  `eval-lesson.mjs` and `eval-trainer.ts` green on every authored lesson.
- Workflow: local → Suneet review on local port → staging → production, in
  that order, each gate explicit.
