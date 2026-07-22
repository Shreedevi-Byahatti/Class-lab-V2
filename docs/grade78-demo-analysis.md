# Grade 7-8 AI-Integrated Text-Coding Demo — Grounded Analysis and Design

Status: Proposed (analysis/QA pass; no code written). Date: 2026-07-21.
Branch: agent/grade78-coding-demo, worktree /Users/suneetjagdev/class-lab-g78 (off prod).

## 1. Executive summary

Build a "Sticker Pack / Reaction-GIF Factory": a ~40-minute Python project where a US grade 7-8 student generates a mascot with AI, then writes real Python (a caption `list`, a `make_sticker(img, top, bottom)` function, a `for` loop, `ImageOps.expand` borders) to batch-produce an animated `pack.gif` plus a `stickers.png` contact sheet. It wins because it is the shortest, lowest-risk delta from the one shipped text-coding pipeline (superhero-comic swaps a PDF export for a GIF export), every step maps onto a proof the validator can check, and memes are the cohort's native medium. The text-execution half is genuinely demo-ready and runs fully offline in-browser (Pyodide + Pillow, no api/DB). The AI + persistence half is teacher-only, unmoderated, and coupled to production Supabase. Cheapest compliant path: run in a teacher session, bundle the mascot as a static asset, add an OpenAI moderations call + an age-band-parameterized prompt retune, and stand up staging Supabase. Three things must be built regardless: a real grader (the current validator is two gameable string ops), a run timeout on the Pyodide main-thread path, and a Zod schema arm so text-coding fields stop being silently stripped.

## 2. What already exists (the foundation)

The text-coding IDE is real and runs Python today, offline. Pyodide v0.26.4 from CDN (`client/src/lib/pyodide.ts:12`), `loadPyodide` `:34`, `loadPackage(["Pillow"])` `:35` — interpreter + Pillow run entirely in-browser, no api/Supabase to execute code.
- Editor + run loop: CodeMirror multi-tab (`EditorTabs.tsx`), one Python file per task. `run()` `ProjectWorkspacePage.tsx:298-410` reads the buffer, fetches assets into `inputFiles[]` (`:331-342`), calls `runPython(code, inputFiles)` (`:344`). `runPython` (`pyodide.ts:72-127`) writes inputs, snapshots the FS, runs, captures stdout/stderr, diffs the dir to emit `newFiles[]`.
- Console renders stdout/stderr/traceback/image/pdf/info (`ConsolePanel.tsx:4-10`); new images inline (`:89-100`); a traceback gets a one-click "Explain this error" (`:119-129`).
- Files panel: Assets / Code / Output buckets (`FilesPanel.tsx:42-43`).
- AI wiring: one backend module `api/_generation/aiAssist.ts`, four text fns on OpenAI gpt-4o-mini (`:4`): tutor `chat()` (`:139`), NL-to-code `generateCode()` (`:49`), `explainError()` (`:105`), `expandImagePrompt()` (`:17`). Image via fal.ai. Chat is task/code-aware (`ChatPanel.tsx:89-116` -> `aiAssist.ts:152-181`). Right-click Explain/Debug/Simplify/Comment exists (`EditorTabs.tsx:126-143`).
- Reference project: `superhero-comic.json` ageBand "9-12" (`:5`), starterCode-driven, no stageType. Crop -> border -> text -> loop -> function -> assemble ladder is directly transplantable. Currently PARKED (not in index.json).

Reuse verdict: editor, run loop, console (inline image + explain-error), files panel, tutor chat, right-click help, image gen, quiz modal all reusable as-is.

## 3. Recommended demo concept — Sticker Pack / Reaction-GIF Factory

Artifact: a personalized animated `pack.gif` + a `stickers.png` contact sheet of a meme/sticker pack starring the student's own AI-generated mascot.
Python they write: a `list` of captions (variables/lists, CSTA 2-AP-11); `make_sticker(img, top, bottom)` using ImageDraw (procedures with parameters, 2-AP-14, the centerpiece); a `for` loop batching the pack (loops, 2-AP-12); `ImageOps.expand` borders (reuse comic `:236-242`); `Image.save('pack.gif', save_all=True, append_images=frames)` (multi-frame, like the comic's PDF `:315`, GIF instead).
Why it wows: memes are grade 7-8's native language; a looping GIF of their own character is novel + shareable-feeling; and it is the lowest-build-risk concept (every step yields a `files_exist`/`stdout_contains_all` proof).
AI woven in: mascot via nano-banana-2; prompt-expansion assist; Concy brainstorms captions + delivers the cost/batching lesson; optional edit for expression variants.
Shareable output (honest): public share route is a hard 404 (`applab.routes.ts:20`) -> "shareable" = download + Portfolio thumbnail, not a public link.

Alternatives: #2 Album Drop (list[dict] tracklist aggregation -> PDF; strongest Data & Analysis; a hair more code). #3 My Wrapped (personal-data infographic; best standards breadth but wants matplotlib, NOT loaded `pyodide.ts:35`; highest build risk).

## 4. Pedagogy

CSTA Level 2 (grades 6-8): the concept hits 2-AP-11 (variables), 2-AP-12 (loops), 2-AP-14 (procedures w/ parameters), 2-AP-13 (decompose), 2-AP-17 (test/debug). AI literacy maps to AI4K12 Five Big Ideas (middle school is the canonical target): prompt-as-Natural-Interaction, the cost/consistency tradeoff (already modeled in the comic quiz `:92-114`), "AI output is a probabilistic roll, not a fact." Age can do: variables/types, list/dict, f-strings, for/while+range, conditionals/boolean, functions w/ params + return, aggregation, string ops, file I/O, Pillow. Out of reach in 40 min: classes/OOP, recursion, async, nontrivial algorithms. Set `ageBand "7-8"` (a free string, `schema.ts:673`; nothing sits in the middle-school slot yet). Name real concepts ("this is a function; engineers call this DRY"), drop the baby-talk.

## 5. AI integration

Works today (needs only a prompt retune): Concy tutor chat (task/code-aware, has a student route `play.routes.ts:397`); right-click Explain/Debug/Simplify/Comment (routes through chat -> has a student path); AI image gen (capped fal student route `play.routes.ts:304`).
80% built but blocked: NL-to-code (`apiAiCode`) + explain-error (`apiAiExplain`) are hardcoded to teacher-only `/api/ai/*` with no `isStudentSession()` branch (`lib/api.ts:167,176`); `play.routes.ts` has no `/ai/code` or `/ai/explain`. So the two most demo-worthy assists 401 for a real `/play` student. Fix: add the two student routes mirroring the chat route's caps, or run the demo in a teacher session.
Net-new but tiny: an AI code-review/feedback assist ("does my make_sticker look right?") + AI-generated challenge variations — cheap on gpt-4o-mini.
Child-safety (currently absent, must add): ZERO content moderation anywhere (grep empty; only a soft prose line `aiAssist.ts:180-181`). Student chat + image prompts reach OpenAI/fal unmoderated both ways. Add OpenAI free `moderations` on student input + model output in the two student AI routes, block + log. The grade-9-12 prompt corpus is pervasive (`aiAssist.ts:26,75,112,159,163`) and must be re-authored; parameterize ageBand from project JSON into the prompt; triggers the AI gate (quality + child-safety + cost) needing Suneet's sign-off; include an output-safety clause.

## 6. Technical build on the platform

Authoring format (de-facto, from the runtime + validator, not an enforced schema; ground truth superhero-comic.json): a code task carries `starterCode` (Python), `language:"python"`, `validator` (string DSL), `cta.action:"open-editor"`, `hints[]`, `theory{}`, `conceptIds[]`. File id = task id, filename = `${task.id}.py` (`ProjectWorkspacePage.tsx:231-236`); starterCode seeded once (`:280-287`). No declared `files[]`. AI-image tasks: `cta.action:"image"` + `suggestedTools[]`. Quiz: `cta.action:"quiz"` + `quiz{}`.
Grading + the gap: completion at `ProjectWorkspacePage.tsx:387-404`: ok+validator -> validate; ok+no-validator -> auto-complete on any error-free run. `validate()` (`:1351-1366`) supports only `stdout_contains_all` (substring) and `files_exist` (filename membership); any unknown/typo'd op falls through to `return true` (`:1365`). Trust-based + gameable (print the words; name a file pack.gif; hard-code 4 stickers instead of looping — all pass); no structural/AST forcing (no text analog of `requireBlockType`); a validator FAIL shows nothing (unlike Blockly's "not yet").
Build a lightweight grader: extend validate() with `stdout_regex`, a file-content/size/frame-count assertion, and a minimal AST/structural check in the same Pyodide substrate (`ast.parse` -> `require_def: make_sticker`, `require_construct: for`) — the text analog of forcing; add a failure nudge; add a run timeout / Stop on the Pyodide main-thread `await` (`pyodide.ts:102`) so `while True` cannot freeze the tab.
Schema: `ProjectSchema` (`schema.ts:669-722`, what validate:lessons enforces) is block/stage-only; the Zod Task is a plain `z.object()` (not `.strict()`), so it silently strips every text-coding key -> validate:lessons parses a text project GREEN while checking 0% of it (a `validator` typo ships broken). Add a `.strict()` Zod arm making starterCode/language/validator/quiz first-class.
Wiring a new project: drop the JSON, add the id to index.json (drives visibility + validation + concept catalog), ensure every conceptId resolves in registry.json. No stage/module registration needed for text coding (the IDE mounts off starterCode presence). Extra packages: the recommended concept needs only Pillow + stdlib -> no engine change (only alt #3 needs matplotlib).

## 7. Gaps, risks, compliance (each with a mitigation)

- A1 NL-to-code + explain-error 401 for real students — HIGH — teacher session, or add `/api/play/ai/code|explain`.
- A2 Students cannot save state/files (all requireAuth) — HIGH — teacher session, or student-scoped output/state endpoints.
- B1 Zero content moderation — HIGH/compliance — OpenAI moderations on student input + model output; block + log.
- B2 COPPA in scope (grade 7 includes 12-yos, under-13) — stop persisting minor prompt text; confirm OpenAI/fal zero-retention/no-training tiers; document school-consent posture — flag to Suneet.
- C1 Runtime depends on public CDN (Pyodide+Pillow) — HIGH for live demo — pre-warm on the demo network; long-term self-host.
- C2 AI inputs pull fal + storage + spend; in-memory ~$6/day cap can be exceeded multi-instance — bundle the mascot as a static asset for the demo; explicit env caps; one controlled AI wow beat.
- C3 No staging DB; local points at prod; pnpm dev spends real money — stand up staging Supabase before rehearsal.
- A3 Public share player 404 — finale = download + Portfolio, not a public link.
- A4 AI prompts hardcode grades 9-12 — parameterize ageBand; run the AI gate.
- Grader gameable + no timeout + unvalidated schema — HIGH (rigor) — build grader ops + AST, timeout, `.strict()` schema arm.

## 8. Phased build plan

Phase 0 — decisions + rehearsal env (needs Suneet): lock concept; stand up staging Supabase; set demo spend caps; AI-prompt-retune sign-off.
Phase 1 — smallest impressive vertical slice (offline, teacher session, zero AI spend): author `sticker-factory.json` (4-5 tasks: open mascot -> make_sticker -> loop -> borders -> GIF) with a bundled static mascot; add to index.json; conceptIds resolve. Add the run timeout first. Fully offline, near-zero-cost, already demo-worthy. Blast A-B.
Phase 2 — real grading + schema safety: `.strict()` Zod arm; extend validate() with content/frame + `ast.parse` structural checks; failure nudge. Blast B.
Phase 3 — deep AI safely (needs Suneet: AI gate + spend): parameterize age band + output-safety clause into the four prompts; moderations on student AI routes; add `/api/play/ai/code|explain` (+ client branches) if running as a real student; add the code-review assist. Blast AI + contained backend.

## 9. Open questions for Suneet

1. Concept: lock Sticker/GIF Factory (recommended), or Album Drop (stronger Data & Analysis), or My Wrapped (needs matplotlib)?
2. Session model: teacher session (fastest, sidesteps A1/A2) or invest in `/api/play/ai/*` student routes?
3. AI scope for v1: ready-today surfaces (tutor + right-click + image) only, or also the net-new code-review + NL-to-code?
4. Auto-grading depth: ship on the two-op validator (fast, gameable) or block on the real grader + AST + `.strict()` schema?
5. Inputs: bundle a static mascot (offline, zero-spend, moderation-free) or make live AI generation the headline (needs moderation + caps + CDN)?
6. COPPA posture: documented school-consent / data-retention model for under-13s; OpenAI/fal confirmed zero-retention/no-training before any real US classroom?
