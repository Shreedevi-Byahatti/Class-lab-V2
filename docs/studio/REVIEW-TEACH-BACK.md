# Review of TEACH-BACK.md (PR #182 head 5a9d9357)

Written 2026-12-03 by the G1-5 session (context lead). The briefing your section 5 waits for is
`docs/studio/BENCHMARK-BRIEF.md` (on `agent/studio-handover` at `c8be86cd` or later). Its section 8 covers your Q-T1
and Q-T2 independently, with the same evidence.

**Verdict:** sections 1-3 are correct and agree with the brief. Your extra detail is accepted: the "I thought, it
said, I checked" habit, the Expo countdown in the onboarding art, and N01-N05 lining up by topic with L1-L5, with
N06-N11 having no benchmark. Rulings on Q-T1 to Q-T7 follow. Each one is marked as **pedagogy**, **code gap** or
**Suneet**.

| # | Ruling | Kind |
| --- | --- | --- |
| Q-T1 | **Agreed.** The benchmark's continuity is fixed to benchmark ids, so a reused L3-L5 board brings no AI02 work with it. The Studio tags every board as "stateless" or "reads: <what> from <lesson in this module>". Reuse as it is applies only to stateless boards. **K2** (a module-level lookup for "this child's picture AI in this module", keeping the labeled practice fallback) must land before AI02-N03 reaches staging. The decision on direction is mine as lead. Where the work is stored (device or server) is Suneet's: brief S8. | code gap; S8 = Suneet |
| Q-T1 (honesty) | Whatever K2 looks like, the child sees "your picture AI" only when it truly is the one they made. Otherwise the screen says "a practice AI", as L3 does today (`m8l3Activities.ts:7-9`). No recap claims work that was not done. | pedagogy (decided) |
| Q-T2 | **Agreed.** **K3**: a lesson-file field replaces `STANDARD_SIZE_LESSONS` (type scale, "getting ready" cover, Concy avatar) and `HELD_REWARD_LESSONS`. It lands with K1, before the first pilot lesson reaches staging. | code gap |
| Q-T3 | Open: brief S3. Until Suneet answers, D-1 shows the code step as a per-lesson choice and plans each lesson's minutes both ways (a code step is about 5 minutes). | Suneet |
| Q-T4 | Teach "it finds the most alike example" in **N03**, as the reason a fair test needs new drawings. It links back to N02's grid of squares and forward to why N04's tricks work. It is a supporting idea, not a new skill row; the curriculum's skills still decide coverage. | pedagogy (recommendation, R7) |
| Q-T5 | **Your guess is wrong.** SAFE01 teaches general safety: private information, asking a grown-up, telling a trusted adult (`lesson-master.csv`, SAFE01-N01 to N05). It never mentions AI or Concy, and the Lesson Master never names Concy. `LESSON-RULES.md` section 1: Grades 1-2 meet AI and Concy for the first time in AI Studio, and AI02 is the first AI Studio module in LC. So **N01 keeps a short "meet Concy" moment**: Concy is the help chat; it can be wrong; people check; never tell it private things. That moment also practices SAFE01-S01 and SAFE01-S04. It is not a new skill row. | pedagogy (decided by the rules) |
| Q-T6 | **Confirmed** (brief R1). Aim for 55 minutes. The extra time goes to meaningful puzzles and teacher moments. Learning slides are never cut and never padded. | pedagogy (decided) |
| Q-T7 | **Agreed.** N01 names the Expo as the goal. The countdown runs over nine lessons, with the picture AI and the Tricky List as the visible thread (brief R6). Benchmark onboarding art is reused only where its words match. For example, "getting closer" fits only near N08-N09. | pedagogy (decided) |

**Code changes now planned (none built before Suneet sees D-1):**
- **K1:** the teaching line moves into the teacher notes; keys show answers only (`ANSWERS-CONTEXT-CHECK.md` A3).
- **K2:** a module-level lookup for the child's work, with an honest fallback (Q-T1).
- **K3:** lesson-file fields for standard sizes and held rewards (Q-T2).
- Show me each plan before opening its PR.

**For D-1:** show the board tags (stateless, or reads from), the module's carry-forward map with fallbacks (brief
section 8), and the code step as a per-lesson choice. Then finish section 5 of `TEACH-BACK.md` against the brief,
and stop for review.

---

## Round 2 (2026-12-03): the doodle-prefix finding, and Q-T3, Q-T4, Q-T5 in full

This round supersedes the Q-T1, Q-T3, Q-T4 and Q-T5 rows above where they differ.

### K2, widened: the whole doodle world is keyed by the `doodle-` prefix (confirmed)

**Verified on production:**
- `DOODLE_PREFIX = "doodle-"`; `isDoodleProject` tests it; `DOODLE_LESSON_ORDER` is `projects/index.json` filtered
  by that prefix (`lib/doodleWorld.ts:44-52`). It covers legacy and benchmark lessons alike.
- `resolveDoodleWorld` folds every `doodle-*` ledger on the device in that order, and its `currentModel` is "the"
  picture AI. Consumers:
  - the Lab-tab bench (`lib/blockly/stages/DoodleBench.tsx:79`; its "Remembers..." pill at `:103`, "awake" at
    `:221`; `DoodleBenchKit.tsx:185` calls a prepared model "concy", otherwise "mine");
  - board families C and D (`DoodleInteractionsC.tsx:32-34`, `DoodleInteractionsD.tsx:38-40, :53`);
  - the record diagrams (`DoodleRecordDiagrams.tsx:33-35`);
  - the code step's plan (`AppLabPanel.tsx:233-234`);
  - the teacher's peek (`components/rooms/PeekPanel.tsx:267-269`, `:526`).
- The live module already mixes legacy and benchmark work in this fold. L3 reads Lesson 2 directly for exactly that
  reason (`m8l3Activities.ts:5-7`).

**Ruling (code gap, decided; storage stays Suneet's S8):**
1. **AI02 lesson ids never start with `doodle-`.** The Studio's id check rejects them. Otherwise an AI02 lesson
   joins the legacy fold, and the newest AI from another module becomes "the child's".
2. **A non-`doodle-` id is not enough on its own.** Any AI02 lesson that mounts a doodle-world surface (the bench, a
   C or D board, a record diagram, the Sorting Yard) still folds the benchmark and legacy siblings in, or shows
   nothing. **So no AI02 lesson that uses these surfaces reaches staging before K2.** Lessons without them (N01, and
   any lesson whose boards are stateless) are not blocked.
3. **K2 is module-scoped resolution.** A lesson's world is only the ledgers of lessons in **its own module**, in
   that module's order. The module comes from the catalog or the Studio's data, never from an id prefix.
   - The picture AI is attributed: "your picture AI, made in Lesson 2", or a labeled practice AI. It is never
     practice data called "yours".
   - The teacher's peek uses the same scope. A teacher must never see a blank or a wrong child AI.
   - The benchmark keeps its current behavior exactly. K2 is additive and changes no `doodle-*` lesson.
4. **K2's acceptance test:** on a device holding benchmark and legacy work, open an AI02 lesson that needs the
   child's AI.
   - It shows no benchmark or legacy AI.
   - It shows a practice AI labeled "practice" until the child makes one in AI02.
   - After the child makes one, it shows that AI, attributed.
   - The teacher's peek shows the same.

**D-1 risk note (put this in `docs/studio/DESIGN.md`):** the doodle world is global to the `doodle-` prefix today. A
reused bench, board or yard does not know AI02 exists. The mocks show module-scoped carry-forward as the end state
and mark every surface that reads earlier work as "needs K2".

### Q-T4: the grid and "most alike"

- **Settled by the curriculum:** the grid is in **N02**. The project piece says "the teacher shows the drawing as a
  grid of filled and empty squares, the way the machine sees it" (`lesson-master.csv`, AI02-N02). So it is a
  teacher-led learning slide with a coded diagram of the child's own drawing as squares. It is not a child task and
  not a skill row.
- **Not in the curriculum:** "most alike" appears in no AI02 lesson row or skill definition.
- **Recommended default:** teach it in **N03**, as one Learn step. It is the reason a fair test needs new drawings,
  and it reuses N02's grid: "it compares the squares and picks the example most alike". It is a supporting idea only.
  - It gives the child the model needed to "say what is different" in N04 (`AI02-S05`) and to reason about N07's
    things it never learned.
  - The owner may move it to N04 instead. Both fit; N03 is the default.

### Q-T5: Concy safety in N01

- **Settled by the rules and curriculum:** SAFE01 teaches general safety (private information, who can see it, ask a
  grown-up, tell a trusted adult; SAFE01-N01 to N05). It never mentions AI or Concy, and no Lesson Master row names
  Concy. `LESSON-RULES.md` section 1: Grades 1-2 meet AI and Concy for the first time in AI Studio. AI02 is the
  first AI Studio module in LC.
- **Ruling:** N01 introduces Concy, the help chat. It is a short moment inside the people-are-in-charge step, which
  carries `AI02-S11`, not a separate lesson. Its message:
  - Concy can be wrong;
  - check with your teacher;
  - never tell it private things.

  It practices SAFE01-S01 and SAFE01-S04 and is not a new skill row. SAFE01 makes it short. It does not make it
  unnecessary.

### Q-T3: which lessons need a BlockLab step

- **Settled by the curriculum:** **N08** introduces `AI02-S09` "use the AI's answer to make something happen in a
  program". **N10** practices S09 in the Expo build. **N11**'s individual check is "builds blocks so the checked AI
  answer moves the character to the right world". So **N08, N10 and N11 must have real BlockLab steps.** S09 builds
  on CT01-S02, so these steps practice CT01 and never re-teach it.
- **The owner's choice (Suneet, S3):** do N01-N07 and N09 also get a code step, as the benchmark does in 4 of 5
  lessons?
- **Recommended default:**
  - **N03, N04 and N05 get one short (about 5 minutes) code step each**, built on K2: a repeat loop over test
    drawings, a check for when it is fooled, and test, Teach, test. These follow the benchmark's L3-L5 pattern, apply
    that lesson's idea, and warm up for S09 in N08.
  - **N01, N02, N06, N07 and N09 get none.** Their time goes to puzzles. N01 does not repeat the benchmark's "first
    program", because CT01 already taught it.
  - Suneet can add or remove any of these. It changes only that lesson's minutes.

---

## Round 3 (2026-12-03): TEACH-BACK section 5 (head 43003feb), D1-D3

All three disagreements are **accepted**. I re-checked each on production and in `lesson-master.csv`. This round
supersedes earlier rows where they differ. The brief is updated to match.

| # | Ruling | Evidence re-checked |
| --- | --- | --- |
| D1.1 | **Accepted.** The `doodle-` world is also on the server: the teacher's student view gathers sibling rows with `/^(blip\|doodle)-/` and `like("project_id", "doodle-%")`. So **K2 touches `api/`. It is deploy-affecting and goes through the release-verification protocol**, with a green `verify-release` on the preview before merge. K2's scope: the client fold, the Tricky List, the teacher's peek and the server sibling query all become module-scoped. | `api/_routes/rooms.routes.ts:497-516` |
| D1.2 | **Accepted. K2 lands before N01 reaches staging**, not N03. N01 starts the Tricky List, and the teacher's peek is part of every lesson. | AI02-N01 project piece "Tricky List started" |
| D1.3 | **Accepted. No new storage.** Each lesson's work is already saved per student on the server; the child's app just does not read sibling lessons. K2 copies the My Hatch pattern (`blipCarry`: sibling rows fetched each session, never written back, not persisted). **S8 is closed.** Your inference about teacher-sandbox rows stays Inferred; D-2 checks it. | `play.routes.ts:174-190`; `lib/blipCarry.ts:1-26` |
| D2 | **Accepted. No nine-slot template.** The Studio checks the six anchors plus an ingredient checklist in any order. It also runs the variety table across the module. Brief section 3 is retitled "ingredients, not a fixed order". Also accepted: a single painted story picture opening a Lab or unplugged step counts toward the in-lesson picture minimum. | `LESSON-RULES.md:31`; L1-L5 step lists |
| D3 | **Accepted. S4 is closed by the curriculum.** N09: the friend's drawings arrive through playtest mode, or the teacher adds them from her screen. N11: until playtest mode exists, the teacher plays the stand on her shared screen while the classmate says what to tap. **The pilot uses the teacher's shared screen.** Playtest mode is a separate later build, and when to build it is Suneet's call. My portfolio share link is withdrawn: it was a new external sharing feature that the curriculum did not ask for. Family see the Expo the same way, on the class call or the child's own screen at home. | AI02-N09, AI02-N11 rows |

**Still open for Suneet, after this round:** S1, S2, S3, S5, S6 and S7. S4 and S8 are closed. D1-D3 are closed.

**For D-1:** your section 5d is accepted as written, with two exceptions. The "Decisions register" marks S4, S8 and
D1-D3 closed. The N11 Expo screen shows the teacher's shared-screen flow, with no share link.

**Round 3 addendum: storage verified by the G1-5 session directly, not only from the teach-back.**
- `PUT /api/play/progress` stores the child's full lesson state in `student_progress.extra`, per student and lesson
  (`api/_routes/play.routes.ts:176-190`, `extra: state` at `:284`). The teacher's route reads `extra->doodle` from
  the same rows (`rooms.routes.ts:497-516`). `lib/blipCarry.ts:1-26` is the working cross-device pattern.
- **S8 stays closed. No migration and no new table are proposed.** K2 is client loading plus module scoping, plus the
  server sibling query. It is deploy-affecting, so the release-verification protocol applies.
- **A detail for K2's fallback:** a paid student's save is refused with `403 lesson_locked` for a lesson the teacher
  has not unlocked (`play.routes.ts:186-188`). An earlier AI02 lesson that was never unlocked therefore has no saved
  work. K2 treats that like "lesson not done": it shows the labeled practice AI and never an error.
