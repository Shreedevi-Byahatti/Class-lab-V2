# Handover: building the Codebr{AI}ns Studio (the lesson pipeline)

Written 2026-12-03 by the G1-5 AI Studio session (Claude Code on Suneet's Mac) for the Claude Code session that will
build the Studio. Read this file top to bottom first, then the files it points to. If anything here conflicts with
`CLAUDE.md` at the repo root, `CLAUDE.md` wins.

## 0. Before you do anything

1. **Switch branch.** GitHub opens this repo on `main`, which is old and not deployed. Work from this branch
   (`agent/studio-handover`, cut from production) or from `claude/relaxed-galileo-vspgn` (production).
2. **Read, in this order:** `CLAUDE.md` (how work is done here; non-negotiable), `ONBOARDING.md` (setup and the three
   rules), `docs/LESSON-RULES.md` (what a lesson must look like), `docs/platform-foundations/STATUS.md` (what has
   shipped), then `docs/studio/PLAN.md` and `docs/curriculum-v2/README.md`.
3. **Your first output is a reply, not code:** see section 6, task T1.

## 1. Who does what

| Who | Role |
| --- | --- |
| **Suneet** | Decides direction, approves every stage, is the only person who merges. |
| **You** (this session) | The builder. You build the Studio in small pull requests and later draft lesson content inside it. |
| **G1-5 AI Studio session** (Claude Code on Suneet's Mac) | PM and QA. Writes briefs and acceptance checks, reviews your PRs against the rules, plays what you build as a child and as a teacher, keeps the findings list. It also owns the Teach the Machine lessons (see section 5). |

Messages between you and the G1-5 session travel through Suneet and through GitHub: PR descriptions, PR review
comments and the files in `docs/studio/`.

## 2. What ClassLab is (two-minute version)

- **The product.** Codebr{AI}ns (called ClassLab in the code) teaches coding and AI to children in Grades 1-8 in live
  online classes. A teacher leads every class over a video call; children use laptops, and iPads for the youngest.
  Real classrooms use it every week, so **production is sacred**.
- **Deploy = merge.** Merging a PR into `claude/relaxed-galileo-vspgn` ships to live classrooms in about a minute.
  The PR review is the only gate. A separate **staging** app deploys from the `staging` branch with its own database;
  "let me see it" means staging, not a production PR.
- **Lessons are data, not code.** Each lesson is a JSON file in `client/src/data/projects/<id>.json`, registered in
  `client/src/data/projects/index.json`, validated by the Zod schema in `client/src/data/projects/schema.ts`.
  Modules, courses and curricula live in `client/src/data/catalog/` (`modules.json`, `courses.json`,
  `curricula.json`). Onboarding slides are `<id>-slides.ts` files next to the lessons.
- **The engine.** React 18 + Vite client (`client/`), one Express function on Vercel (`api/`), Supabase for data and
  auth. Blockly blocks run in a Web Worker that drives a "stage" on screen; read the `StageType` union in
  `client/src/lib/blockly/stages/registry.tsx` before building any new stage.
- **The gate for content.** `pnpm validate:lessons` runs about fifteen checks (teacher key, vocabulary, assessment,
  pacing, format, step titles, catalog, schema and more). `pnpm typecheck` and `pnpm build` must pass too.
- **Database changes are applied by hand** by Suneet, to staging first. The newest migration on production is
  `api/migrations/021_student_credits.sql`; check the `staging` branch for higher numbers before you add one.

## 3. The curriculum you will feed into the Studio (Curriculum V2)

Finished and checked on 2026-12-03. Full detail and the files: `docs/curriculum-v2/README.md`.

- Three bands: **LC** Grades 1-2, **JC** Grades 3-5, **SC** Grades 6-8. Each band has **150 lessons in 16 modules**;
  one lesson is one 60-minute class. **10 bridge modules** (76 lessons) re-teach earlier skills for children who join
  a band late; they are not counted in the 150.
- Every module ends in its own project that the child shows to a real person. **472 skills**, each with an ID like
  `CT01-S02` (the module that first teaches it, then a number) and mastery evidence. Lesson IDs look like
  `CT01-N03` (Grades 1-2) or `PY01-L03` (Grades 3-8).
- AI access per module: **Off** (Coding Foundation and the first module), **AI as subject** (the child trains, tests
  or catches an AI), **Helper on** (the AI coding helper is available).
- The source of truth is Suneet's Google Sheet "Codebr{AI}ns Modules & Projects", tabs ending in `v2`. The CSVs in
  `docs/curriculum-v2/` are an exact export of those tabs on 2026-12-03 (read back from the live sheet: 0 differences).
  Use the CSVs; you probably have no access to the sheet, and you need none.

## 4. What you are building: the Studio

Plan: `docs/studio/PLAN.md` (read it fully). In one line: a login-protected **Studio** inside ClassLab where a module
goes from "a row in the curriculum" to "a lesson live for children", one approved stage at a time, with every draft,
approval, picture, finding and change recorded in one place instead of in chat.

**Decisions Suneet made (2026-12-03):**

| # | Decision |
| --- | --- |
| D1 | Lessons stay as files in the code. The Studio generates lesson files and **opens a pull request**; the PR stays the safety gate. |
| D2 | The Studio runs on **staging** with the staging database. It must be inert on production (gate it on the environment, server side). |
| D3 | Real login checked on the server: ClassLab's teacher sign-in plus a `studio_members` table with roles Admin, Editor, Reviewer. |
| D4 | AI drafts, people approve. No stage moves forward without a human approval. |
| Pilot | **AI02 Teach the Machine** (Grades 1-2, 11 lessons), **authored from scratch** from Curriculum V2. See section 5. |
| Scope | **Coding only.** ClassLab is treated as a coding platform; ignore every maths lesson and module. |
| Length | A lesson is planned for **50-60 minutes** of a 60-minute class. |
| Teacher key | The 🗝️ key shows **answers only**. Teaching guidance lives in the teacher notes on the right rail, which every paid lesson gets. |
| Order | **Foundations first, then the Studio shell** (PLAN.md phases P0 then P1). |

## 5. The pilot module (AI02 Teach the Machine): new lessons, with a benchmark

**Updated 2026-12-03 (Suneet):** every Curriculum V2 module is authored **from scratch** through the Studio. The
lesson count, titles and content come from the curriculum, and may change while authoring. Nothing already built is
tracked or mapped.

- **The benchmark.** The current Teach the Machine Lessons 1-5 (`doodle-l1-meet-ai`, `doodle-l2-make-examples`,
  `doodle-l3-how-it-answers`, `doodle-l4-find-where`, `doodle-l5-make-better`) are Suneet's quality bar: learning
  slides, boards, pictures, the rail teacher notes. New lessons must be at least as good. Study them closely.
- **Reuse** their pictures, boards and stages wherever they fit the new lesson; otherwise design fresh.
- **Do not edit** any existing `doodle-*` file, slides, art or tests: they stay live for teachers until the new module
  replaces them, and the G1-5 session owns them.
- Ignore the older storyline set (`doodle-l1-two-jobs` ... `doodle-l10-expo`) except to know it exists.

## 6. Your first tasks

> **Updated 2026-12-03:** after T1, follow `docs/studio/DESIGN-FIRST.md` instead of T2-T4 below. Suneet wants the
> finished Studio designed first and the technical parts worked out backwards from it. T2-T4 are kept for reference;
> they come back later as steps D-2 and D-3. Answers to the T1 questions: `docs/studio/ANSWERS-T1.md`.
> **Readiness gate passed 2026-12-03:** answers to `CONTEXT-CHECK.md` and the next step (D-1) are in
> `docs/studio/ANSWERS-CONTEXT-CHECK.md`.
> **Lesson brief (read before D-1 lesson screens and any AI02 authoring):** `docs/studio/BENCHMARK-BRIEF.md`:
> benchmark vs legacy vs new AI02, the benchmark's flow and slips, and every open pedagogical choice.

Work on branches named `agent/studio-<topic>`. One small PR per task, opened against **`staging`**. Each PR says:
blast radius, how it was verified (paste real command output), what is not covered.

| # | Task | Done when |
| --- | --- | --- |
| T1 | **Kickoff reply.** Read everything above. Open a draft PR `agent/studio-kickoff` adding `docs/studio/KICKOFF.md`: your understanding of the Studio in under 20 lines, what you found in the repo that changes the plan, and your questions. No code. | Suneet and the G1-5 session have answered your questions. |
| T2 | **P0, lesson-shape check.** `docs/LESSON-RULES.md` is already on production. Compare it with the checks inside `pnpm validate:lessons` and list which rules have no automated check (anchors, beat caps, picture counts, ...). Add the missing ones as one script wired into `validate:lessons`. | The check passes on every published lesson, or each exemption is listed with a reason; `validate:lessons`, `typecheck` and `build` green. |
| T3 | **P0, curriculum import.** A script that reads `docs/curriculum-v2/*.csv` into typed JSON (modules, lessons, skills, bridges) and validates it: IDs unique, every skill and lesson reference resolves, 150 lessons per band, lessons per module match. No database. | Runs on the committed CSVs with zero errors; a deliberate bad row fails it. |
| T4 | **P1 design.** `docs/studio/P1-DESIGN.md`: tables (members, items in the content tree, stage status, approvals, comments, history), routes, the staging-only gate, and the screens from PLAN.md section 6. Include a migration file draft; Suneet applies it to staging by hand. | Approved by Suneet before any P1 code. |

Then P1 itself (the Studio shell on staging) in small PRs, as `PLAN.md` section 8 describes.

## 7. Hard rules (from `CLAUDE.md` and Suneet; breaking one is a stop-the-line event)

- Never push to `claude/relaxed-galileo-vspgn` or `main`. Only Suneet merges.
- Never commit secrets or `.env*` files. You have no keys and need none for T1-T4. Never use production keys; if a
  task needs a running app, ask Suneet for **staging** access.
- View before claim: cite `file:line` or paste real command output. "It should work" is not a result.
- Push before you stop: commit and push your branch at the end of every session, even unfinished.
- Writing: US English, plain words, no em dashes, no "ClassLab" in anything children, parents or the public see (the
  public name is Codebr{AI}ns). Children are 6-14: judge every screen from the child's side first.
- Every review or play-through you report ends with a **"Found this run"** list: concrete improvements, each with where
  it is and a proposed fix.

## 8. Where things are

| What | Where |
| --- | --- |
| How work is done here | `CLAUDE.md`, `ONBOARDING.md` |
| Lesson rules | `docs/LESSON-RULES.md` |
| Status of the platform | `docs/platform-foundations/STATUS.md`, `docs/NORTH-STAR.md` |
| Studio plan and this handover | `docs/studio/` |
| Curriculum V2 (CSV + guide) | `docs/curriculum-v2/` |
| Lesson files and schema | `client/src/data/projects/`, `client/src/data/projects/schema.ts` |
| Catalog | `client/src/data/catalog/` |
| Content checks | root `package.json` script `validate:lessons` |
