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
| E1 | `trainer` stage: StageRef impl + registry.tsx + `STAGE_TYPES`/strict config in schema.ts + AppLabPanel switch + 4 modes (train/sabotage/grid/game) | B | Branch from prod schema (commit/commitRecall + probability doctrine live there) |
| E2 | ~~TF.js loader per the Pyodide CDN pattern~~ **NOT BUILT, and deliberately.** The shipped engine is dependency-free pure-TypeScript k-NN (`lib/trainer/engine.ts`), because the same code then runs in the node proof harness and `eval-trainer` can assert the pedagogy in CI. A CDN-loaded model cannot be proven that way. `embed()` remains the seam if a stronger feature extractor is ever needed | — | see `DESIGN.md` §E, ML approach |
| E3 | Typed zod slice `student_progress.extra.aiStudio` + int8 embedding quantization (~1KB/example) | B/C | Prod-data shape; no new column for v1 |
| E4 | `POST /api/play/snapshot` — student canvas batch save to `students/{id}/{projectId}/dataset/` + `isStudentSession()` branch in the client API | **C** | Today's snapshot route is teacher-JWT only; release-verification applies |
| E5 | `scripts/eval-trainer.mjs` — headless REAL-engine proof harness for every authored pack (set-piece outcomes asserted before ship) | tooling | The maze forcing-proof law applied to data; gates A-class content |
| E6 | Curated-pack pipeline (real images + author-time embedding cache + checksum) + the L4 pack exchange (teacher-mediated swap; authored Crew Pack as the no-dependency fallback) | A/B | |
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
  locally (train, tray, sabotage, grid, game modes) with screenshots; the
  never-fake doctrine holds (no authored runtime numbers anywhere).
- E4/E7/E8: release-verification protocol against the Vercel preview before
  any merge; schema-diff empty; written rollback.
- Content: `pnpm validate:lessons`, `pnpm check:teacher-key`,
  `eval-lesson.mjs` and `eval-trainer.mjs` green on every authored lesson.
- Workflow: local → Suneet review on local port → staging → production, in
  that order, each gate explicit.
