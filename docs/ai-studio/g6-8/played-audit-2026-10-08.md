# Played audit: Grades 6-8 AI Studio (M7 + M8), 2026-10-08

The full-depth review asked for in `~/Downloads/ai-track-reviews-2026-10-08/REVIEW-PROMPT.md`, at the Grades 1-2
depth. It answers one question first: **is this right for an 11-14-year-old?** The owner's verdict going in was
"made for engineers, needs to be for kids"; this review checks that verdict against play.

- **Findings:** `played-audit-2026-10-08-findings.js` (92: 6 P0, 37 P1, 43 P2, 6 P3; 90 seen in play)
- **Teardown:** `teardown-2026-10-08.md`
- **Redesign:** `redesign-quiz-master.md`
- **Evidence:** 645 screenshots and the four batch reports in
  `~/Downloads/ai-track-reviews-2026-10-08/g6-8-played-2026-10-08/` (`m7a`, `m7b`, `m8a`, `m8b`).

## How it was played
- **Where:** the staging app, which serves the same content-hashed lesson files as production `d2d8cf73`. The
  reviewers played as paid Grade 7 students in a backend-created group with all 20 lessons mapped. About 20 test
  students were created, and all are archived and soft-deleted. Nothing touched production, and no AI provider was
  called.
- **Every step:** opened, screenshotted, and read in full (panel, instructions, starter).
- **Every code step:** run at least four ways in the real workspace: the untouched starter, the intended solution,
  what a 12-year-old writes by following the screen literally (2-9 versions each), and a cheap non-answer (from
  `proofs/*.json`).
- **Every model step:** the prompt was changed to a child's own question, to see whether the AI reacts.
- **Every quiz:** answered wrong, then right.
- **Carry:** M7 L8 → L10 and M8 L3 → L9 → L10 were played with the earlier lesson done, and again with it missed.
- **Measured per lesson:** minutes doing vs reading, words per step, unexplained terms, whose world, whether the AI
  reacts, whether the planned surprise happens, what the child makes, whether a missed lesson blocks the child, and
  mentor/story.

## Dropped by decision (Suneet, 2026-10-08)
- **Step-dot navigation that skips ahead** is allowed by design. Nine findings about skipping, and the "lesson
  shipped" praise after skipping, were removed.
- **The portfolio display and sharing** are a separate global product feature. Findings about the portfolio tile
  were removed, and M7 L10 / M8 L10 are specified as placeholders in the redesign.

## The verdict in one paragraph
The five ideas are right for this age:
1. it answers differently, and never says when it's wrong;
2. ask for a shape and check it;
3. tools, and rules it can't break;
4. test before you trust, more than once;
5. cost, speed and a plan B.

Everything around them is built for an engineer:
- an AI that cannot hear the child (17 kid prompts, 0 changed replies);
- an adult British household;
- about 30 professional terms;
- about a quarter of each class spent doing anything;
- 12+ "write a line" steps with nowhere to write;
- the same lesson skeleton nine times;
- paperwork instead of a working thing at the end of each module.

The redesign keeps the ideas and the best code moments, and rebuilds the rest as one frozen build every child can
care about: **Quiz Master**.

## Status of the earlier findings (two existing G6-8 reviews)
Each batch checked every earlier finding that touches its lessons. Some cross-cutting findings were checked by more
than one batch, so the rows do not sum to distinct findings.

| Batch | Fixed | Partly fixed | Still open | Wrong |
|---|---|---|---|---|
| M7 L1-L5 (m7a) | 4 | 2 | 15 | 1 |
| M7 L6-L10 (m7b) | 4 | 2 | 17 | 2 |
| M8 L1-L5 (m8a) | 11 | 2 | 26 | 1 |
| M8 L6-L10 (m8b) | 14 | 1 | 22 | 2 |

**What the "wrong" column means:**
- Three "wrong" verdicts are the 2026-10-08 curriculum review's "Quizzes skippable: Fixed". The step dots do skip
  the quiz. Skipping is now allowed by decision, so this is moot.
- The others:
  - the 09-24 audit's predicted hidden gates "card drafted", "card printed" and the L4 `TOOL:` gate do not exist;
  - L7's checks are not fair: the cache gate passes a fake cache, and the cost gate refuses the child's own usage.
- Several findings that were "Inferred" before are now **seen in play**:
  - an L1 rerun repeats the "random" answers exactly;
  - in M8 L2 an `undo()` that is never called passes;
  - in M8 L5 a typed "PASS RATE: 67%" passes;
  - the L10 PDF is offered while the step fails.

Per-batch tables with evidence: `verdicts.md` in each batch folder.

## What this review did not do
- **No live AI was exercised.** The current lessons have none, so whether the redesign's surprises happen live is
  unproven. That is Part C item 2, and it must pass before build.
- **Teacher-facing surfaces were not reviewed** (teacher notes, the room view).
- **Time-on-task figures are estimates** from what each step asks, not classroom observation.
