# Suneet's feedback for the Studio

Every item must be reflected in the design (`DESIGN-FIRST.md`) or answered in the PR that handles it. Do not delete
items; mark them **Done in <PR>** or **Answered: <why>**.

| # | Date | Feedback | Status |
| --- | --- | --- | --- |
| 1 | 2026-12-03 | Design the finished Studio UI first, then work out the technical side backwards from it. Decide whether it lives inside ClassLab (for example next to settings) or as a separate platform. | Open (D-1) |
| 2 | 2026-12-03 | Creating or updating a single lesson must be possible outside the full pipeline. Show how: buttons in the Studio, a chat inside the Studio that proposes the change, or an MCP. | Open (D-1 item 6) |
| 3 | 2026-12-03 | The builder must know ClassLab completely: every Grades 1-5 lesson, the demo lessons, every kind of board, the right rail. | Open (readiness check) |
| 4 | 2026-12-03 | Every Curriculum V2 module is created from scratch; it may have a different number of lessons. Teach the Machine Lessons 1-5 are the benchmark; reuse their pictures and boards where they fit, otherwise design fresh. | Open (D-1) |
| 5 | 2026-12-03 | The teacher key shows answers only. Teaching guidance goes in the teacher notes, which every paid lesson gets, as in the benchmark lessons. | Open (teacher stage) |
| 6 | 2026-12-03 | Coding platform only: ignore every maths lesson and module. | Open |
| 7 | 2026-12-03 | A lesson is 50-60 minutes. | Open (lesson-plan stage) |
| 8 | 2026-12-03 | The first D-1 mocks are cluttered and not our style. The Studio must look like the rest of the app (sleek, minimal, the same layout) and show details only when they are needed. | Open (D-1 round 4) |
| 9 | 2026-12-03 | Not exactly like ClassLab either: it should work like a practical dashboard. Lists as tables (for example a module's lessons, and a lesson's detail). Think through every use case: how the code is opened, how a lesson is changed, and how each case is solved. | Open (D-1 round 4, `USE-CASES.md`) |
| 10 | 2026-12-03 | Think of a very minimal CMS. Do not put a lot up front; make sure the entry paths exist instead. Think as an expert, not as someone completing a task. | Open (D-1 round 4) |
| 11 | 2026-12-03 | Fit the real five Teach the Machine lessons into an interactive CMS, to show how the data flows: a new lesson in a module, the module story, editing, saving, updating, stopping halfway, one task or several, feedback slide by slide (AI makes the modules). Should generation live in the CMS or in an MCP that creates lessons and pushes them to staging? | Open (D-1 round 5, `MCP-FLOW.md`) |
| 12 | 2026-12-03 | Build the MCP first, not the CMS: lessons can be viewed locally. Let the user push to staging, at least for a new batch, or the lesson cannot be pushed at all. | Open (`MCP-FLOW.md` section 8) |
| 13 | 2026-12-04 | Play every coding demo lesson, every tiny lesson and the five paid Teach the Machine lessons (skip maths), to understand how capabilities are made. Work out what the platform needs: new stages, integrations, setups. The MCP must suggest the right path from the capabilities. Where rules conflict, ask Suneet. Fix the automated tests. Then send a set of questions. | Open (`STUDY.md`, `QUESTIONS.md`) |
| 14 | 2026-12-04 | Understand the slide pipeline Teach the Machine started from: the learning content, the assets made, what led to the lessons, and where the fact checker or subject expert works (on the slides). | Open (`STUDY.md` section 2) |
| 15 | 2026-12-04 | Time is no constraint. Every lesson must reach the benchmark. First finish Teach the Machine end to end, to test the pipeline. A coding teacher reviews lessons, builds them and works on the MCP. Lessons go to teachers first; their feedback makes version 2. | Open |
| 16 | 2026-12-04 | Check the real code to find what is the source of the demo and paid lessons: the builder or the JSON. | Done: `QUESTIONS.md` answers table (Q1) |
| 17 | 2026-12-04 | Bring the decks into the repo. Decks are a requirement: the learning is planned first (what is learned for each skill, and how it is taught). Without the learning, a lesson has no meaning. | Done: `docs/ai-studio/g1-2/teach-the-machine-decks/`, and `LESSON-RULES.md` design order |
| 18 | 2026-12-04 | Suneet is the critic. | Recorded: `LESSON-RULES.md` design order, `QUESTIONS.md` Q4 |
| 19 | 2026-12-04 | Don't confuse the current lessons with Curriculum V2. The current module is only the benchmark. Fact-check the V2 module first: reuse only if its storyline and skills are the same, otherwise start from scratch. Use only the v2 tabs. | Done: `AI02-FACT-CHECK.md` (same spine, different lessons: from scratch) |
| 20 | 2026-12-04 | The October lessons are sidelined. Suneet will share teachers' feedback on them. | Open: waiting for the feedback |
| 21 | 2026-12-04 | 60 minutes per lesson. | Recorded (`LESSON-RULES.md:22` already says 60) |
| 22 | 2026-12-04 | Full freedom to fix a module's skills: add an addendum, add new skill ids (with versions), keep a log, and rethink what is not working. Keep the number of lessons (AI02: 11). If the current Teach the Machine lessons work better, Curriculum V2 may change to match them. | Started: `docs/curriculum-v2/ADDENDUM.md` |
| 23 | 2026-12-04 | The MCP code lives wherever the builder recommends. | Decided: branch `agent/studio-mcp`, a PR to the production branch, Suneet merges |
| 24 | 2026-12-04 | Suneet publishes lessons to staging. A second person already has GitHub access and has started working. | Recorded: the MCP's publish tool answers only to Suneet |
| 25 | 2026-12-04 | Make staging match the latest production. | Waiting on one confirmation, because it removes staging-only work from staging (`QUESTIONS.md` round 2) |
| 26 | 2026-12-04 | Fix the automated browser tests. | Open: a tooling PR (shared launcher and a CI job) |
| 27 | 2026-12-04 | Keep a backup of all staging work before staging matches production. The portfolio interaction is needed, because every module has a portfolio project. | Done: `agent/staging-archive-2026-12-04` (staging as it was) and `agent/portfolio-card` (the portfolio card rebuilt on production; typecheck and 18/18 tests pass). Staging PR #183 |
| 28 | 2026-12-04 | AI02 does not introduce Concy in a lesson. The teacher explains Concy in class. | Recorded: AI02-N01 introduces AI only. This overrides `BENCHMARK-BRIEF.md` P6, which said N01 introduces both |
| 29 | 2026-12-04 | The new colleague has GitHub access but has not worked on anything yet. | Recorded: no work of hers to protect |
| 30 | 2026-12-04 | Standing rule: the builder may read everything and do whatever the work needs without asking. The one exception: Suneet approves (merges) every PR. | Recorded. The builder still never writes to the production database (`CLAUDE.md`). Changes to the sandbox's network show an approval card that the builder cannot turn off; they are kept rare |
| 31 | 2026-12-04 | Add the `invite_managers` table to the staging database. | Done: migration `020` applied to `class-lab-staging` only. Verified (table, RLS, 0 rows, index); staging release check 10/10. Production database untouched |
| 32 | 2026-12-04 | No legitimate way to use Higgsfield unlimited from Claude Code, so stay on fal. Which fal model is best for our pictures? | Answered: Nano Banana Pro, the benchmark's model, with a small bake-off first (`CRITIQUE.md` step 5) |
| 33 | 2026-12-04 | Use Nano Banana 2, the cheaper model, as recommended. No bake-off. | Recorded: `LESSON-RULES.md` section 6 (default Nano Banana 2 at 1K; Pro for hard shots) |
