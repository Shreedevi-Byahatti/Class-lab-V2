# Test plan: the play stage engine and Teach the Machine Lessons 1-5

Written 2026-11-12, at Suneet's request: "so we are sure that we're testing everything properly so nothing breaks
our production, and the lesson 1-5 we just made."

## Where things stand

- **Production** (`claude/relaxed-galileo-vspgn`, tip `db3eebd0`) has none of this work.
  - Teach the Machine Lessons 1-5 (`doodle-l1-meet-ai` … `doodle-l5-make-better`) are not on production.
  - This branch (`agent/ttm-studio-frame-mock`) is 524 commits ahead, on the staging line.
- **Staging** has everything up to `cce4bd95`: the quiz play look, the template library, the 12 boards re-pointed
  to tap templates, the board type scale and the strip fixes.
- **This change** is local only, and builds in two steps:
  - **Step 1, the stage engine** (`components/concepts/stage.ts`): one number, `k`, from the panel's width and
    height. Pictures, tiles and boxes multiply by it. Text never does. The old scale-everything transform is off
    for play-look lessons.
  - **Step 2, Teach the Machine L1-L5:** slides and boards use it.

**What production can break from:** only a future release PR. Nothing reaches classrooms before Suneet merges. The
plan therefore protects (a) staging now and (b) that release.

## What could break, and the test that catches it

| # | Risk | Who it hits | The test that catches it | Pass when |
|---|---|---|---|---|
| R1 | Shared player code changes another lesson (`ConceptBeats`, `ActivityFrame`, `index.css`) | every live lesson | `stg-quiz-regression.mjs`: old build vs new, one quiz per lesson, first view and after a wrong tap (55 lessons). `stg-all-lessons-walk.mjs`: every step of all 76 lessons, old vs new, words and new page errors | classic lessons SAME; only the 5 play-look lessons CHANGED; 0 new errors |
| R2 | A Lesson 1-5 board or slide stops working (logic) | TTM L1-L5 | the 5 offline lesson walks (both paths: my picture AI and the practice AI); the lib unit tests (`m8l1`-`m8l5` activities, ledger, trays) | all 5 walks finish, 0 page errors; `pnpm test:client` all pass |
| R3 | Layout: scroll, cut-off, text off the scale, text touching a side, something under the strip | TTM L1-L5 | `stg-template-states.mjs` (every template, every state, 3 panels); `stg-quiz-states.mjs` (141 quiz screens); `stg-fit-scale-audit.mjs` (every slide, on-screen sizes incl. transforms, 3 screens); NEW `stg-stage-audit.mjs` (below) | 0 to check everywhere |
| R4 | The engine itself: k wrong, pictures too big for a panel, text inside a scaling transform | TTM L1-L5 | NEW `stg-stage-audit.mjs`: every slide and board at 1470x695, 1194x834, 1920x907: the k each frame gets, no transform scale around any text, on-screen text sizes, no scroll, picture vs panel fit | k = 1 / 1.29 / 1.44; 0 text inside a scale; 0 scroll |
| R5 | Saved work: examples, Teach, quiz answers, progress | TTM students | staging play as a FRESH student with the API log; reload mid-lesson; a second device (the work restores) | every /api call 2xx; nothing lost on reload or on the second device |
| R6 | Studio boards and the teacher's view | TTM classes | Studio boards inside the walks; on staging, the teacher's room view and peek of that student | boards play; peek shows the work, never blank |
| R7 | Another browser (Safari / WebKit: container queries, `calc(var())`) | iPad / Mac Safari classrooms | `stg-template-states.mjs` and one lesson walk on Playwright WebKit | same results as Chromium |
| R8 | A resize loop or a heavy re-render (the engine measures with ResizeObserver) | everyone on that page | console errors in every walk ("ResizeObserver loop"); the walk timings vs before | no new console errors; no slower walk |
| R9 | The deployed build differs from the source | staging / production | the staging deploy marker check (served chunks contain the new code); before production, `verify-release.mjs` against the PR's Vercel preview | markers found; RELEASE OK |

**Found while testing, not in scope:**
- The step list's "Next step" lets a student move past a Learn step whose board is not done. The arrow is
  enabled before the board's turn is finished.
- This existed before today's work and is logged here to decide separately.

## The gates, in order (nothing skips a gate)

**G0, every change:**
- `pnpm typecheck`
- `pnpm test:client`
- `pnpm validate:lessons`
- `node scripts/gen-catalog.mjs --check`
- `pnpm build`

**G1, local, before any staging push:**
1. `stg-template-states` and `stg-quiz-states`: 0 to check.
2. `stg-fit-scale-audit` (slides, on-screen) and `stg-stage-audit` (the engine): 0 to check at all 3 screens.
3. The 5 offline Lesson 1-5 walks: all finish, 0 errors, 0 overflow.
4. **The classic guard:**
   - the quiz regression: classic SAME;
   - the all-lessons walk: classic SAME, 0 new errors.
5. Screenshots of every Lesson 1-5 slide and board at 1470x695 and 1920x907, for Suneet to review.

**G2, staging (Suneet says push):**
1. Fast-forward push; wait for the `class-lab-staging` deploy; the marker check.
2. Play Lessons 1-5 as a fresh student in Suneet's Chrome, with the API log:
   - one pass at 1470x695 and one at full screen;
   - reload once mid-lesson;
   - open the student's work on a second device.
3. The teacher view: the room and peek of that student.
4. Suneet reviews. Nothing goes toward production without his yes.

**G3, the production release (only when Suneet says ship):**
1. A **clean release branch off production**, not a merge of the 524-commit staging line.
   - It carries only what Lessons 1-5 need: the lessons, their stages, the play look, the templates and this engine.
   - It lists every commit and why.
2. The schema and server check:
   - the release is client-only;
   - no migration (the projects table FK is cosmetic, see `supabase-projects-table`);
   - this is confirmed against the diff, not assumed.
3. On the PR's Vercel preview:
   - `verify-release.mjs` reports RELEASE OK;
   - the quiz regression against the preview: classic SAME;
   - play Lesson 1 on the preview.
4. The G6-8 session agrees the release is safe (two-session rule).
5. Suneet merges. Then:
   - `verify-release.mjs` against production;
   - play the changed steps on production.
6. **Rollback:** revert the merge commit (Vercel redeploys) or promote the previous deployment. It is
   client-only, so there is no migration to undo.

## What "done" means for Step 1 + Lessons 1-5

- **G0 and G1 all green**, with the outputs pasted in the report.
- **G2 played on staging**, with screenshots.
- **The open items listed honestly:**
  - the rest of the platform moves module by module, each through the same gates;
  - the skip-a-board arrow is to be decided.
