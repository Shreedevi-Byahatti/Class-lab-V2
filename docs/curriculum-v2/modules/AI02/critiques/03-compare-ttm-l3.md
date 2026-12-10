# AI02-N03 "Test with new drawings": Suneet's version vs this version

Date: 2026-12-10. Branch `agent/ai02-n03-app` (stacked on `agent/ai02-n02-app`).

## What was compared

| | Suneet's version | This version (Shreedevi) |
|---|---|---|
| File | `client/src/data/projects/doodle-l3-tester.json` ("Lesson 3 · Test It With New Drawings") | `client/src/data/projects/ai02-n03-test-new-drawings.json` + `Ai02N03Diagrams.tsx`, `Ai02N03Activities.tsx`, `lib/doodle/ai02n03.ts` |
| Module | Teach the Machine (live) | AI02 (`status: teacher-preview`) |
| Audience | Grades 1-2, Studio with Concy, largely self-paced | Grades 1-2, teacher-led live call |
| Length | 10 steps, 45 min | 12 steps, 50 min |
| Goal | Fresh vs seen drawings, a fair test plan, four fair tries in a notebook, a claim from results | AI02 MODULE-PLAN N03: S02 new-drawing test; S04 test four, mark, count; S13 predict and check, assessed here; three named wrong ideas; project piece: first score |

**Assumption.** No AI02-N03 by Suneet exists. His lesson 3 on the same topic is the Teach the Machine one above, so
that is "Suneet's version", as for N02. Completeness is judged against the AI02 N03 plan; his lesson predates it, so
a low completeness score is a fit gap, not a flaw in his lesson.

## Rubric (1-5), before the comparison pass

| # | Criterion | Suneet | Mine | Evidence | Verdict |
|---|---|---|---|---|---|
| 1 | Accuracy and depth | 4.5 | 4.5 | Both true to the engine. Suneet: careful keys ("a redrawn similar shape is not automatically a duplicate"), a claim step that says only what the tests show. Mine: every printed practice-AI answer is the engine's, pinned and re-run in `ai02n03.test.ts` (gaps 0.464 to 0.499, one at 0.076); the taught-drawing rule is shown on a real example. | Tie |
| 2 | Logical flow | 4 | 4.5 | Suneet: plan and repair a test before any test is run; the score is a claim sentence, not a count. Mine: idea, sort, paper, quiz, routine, own AI test, own score, debug, quiz: S02 before S04 as the plan asks. | Mine |
| 3 | Clarity | 3.5 | 4.5 | Suneet: notebook, record, trial, fair, fresh, seen: several words for one idea; "fair" is the word AI02 keeps for N10. Mine: "new drawing", "taught it", "right or wrong", "out of 4" everywhere. | Mine |
| 4 | Examples | 4 | 4.5 | Suneet: a visitor's fresh drawing, a practice plan to repair. Mine: the same drawing as an example (ringed in the tray) giving back its name; a pile A to D; four new drawings with one wrong answer; a real-world line in step 2's note. | Mine |
| 5 | Engagement | 4.5 | 4.5 | Suneet: partner draws a test you have not seen (strong). Mine: own AI, fingers and thumbs, "be the AI" for a partner, own first score. | Tie |
| 6 | Exercises | 4 | 4 | Suneet: reason-level final quiz (useful test, messy drawing). Mine: per-option feedback, 6 of 8 items apply or reason, no repeated question; but "it can be wrong" (S13's last part, assessed here) was checked once only, and the quick quiz's "a drawing with no name" feedback did not explain itself. | Tie |
| 7 | Consistency | 3.5 | 4 | Suneet: "Concy's quick quiz", "fair" and "fresh". Mine: slide words on every board, but the test board's button said "Guess!" where the slides say "press Test". | Mine |
| 8 | Completeness (AI02 N03 plan) | 3 | 4.5 | Suneet: no count out of four, no "testing teaches it" wrong idea; S02 is there as a plan. Mine: S02 (sort board + paper), S04 (test four + score board from the child's own record), S13 (predict on every test); all three wrong ideas; first score recorded. The portfolio page is not built (as N02). | Mine |
| 9 | Practical in class | 3.5 | 5 | Suneet: long notes, no minute cues. Mine: minutes on every step, two teacher points each, partner and solo plans, a catch-up path (draw 6 and Teach) for a child who missed N02. | Mine |
| 10 | Polish | 4.5 | 4 | Suneet's is live. Mine played offline end to end; found the "Guess!" label, a repeated text block on the true-or-not picture, and no mark on which example is "the same drawing". | Suneet |
| | **Total** | **39/50 (78)** | **44/50 (88)** | | **Mine** |

**Worth keeping from Suneet's version:** a partner draws the test you did not see (kept, as the paper task); "keep the
same AI during the tests" (kept: testing does not change it); "keep surprises too" (kept: the score board reads the
last four tries, wrong ones included); "Neither shape" for a messy drawing (the test board already has it).

## Recommendation

Use this version. It follows the plan Suneet approved, it tests and scores the child's own AI from N02, and every
answer it prints is proven against the engine. The trade-off: it drops Suneet's "choose a question for your test"
step, which belongs to N09 in the AI02 plan.

## Benchmark

Same as N02: every criterion 4.5 or more and 90/100 or more, plus every plan skill and wrong idea taught and checked,
per-option feedback, no repeated question, at least half the quiz items apply or reason, the boards use the slides'
words, all gates pass, played end to end.

## Iteration log

| Pass | Weakest criterion | Change | Why |
|---|---|---|---|
| 1 | 10 Polish (4), 7 Consistency (4) | Test board button reads "Test!" on AI02 (Teach the Machine keeps "Guess!"). Catch-up on the AI02 test board says "the practice AI", never Concy. Step 2 picture rings the example that is "the same drawing". The true-or-not picture's text no longer repeats its three lines. | Found while playing; the board now says what the slides say. |
| 2 | 6 Exercises (4) | Final Q4 is now "My AI got 4 out of 4. Can it be wrong on the next new drawing?" (reason). The score board's right-answer line says it can still be wrong next time; step 9's note asks it aloud. Quick-quiz distractor "Any drawing at all" with feedback that says why. | S13 is assessed in N03: "says that it can be wrong" is now checked on a board and in the quiz. |

| Criterion | Before | After pass 1 | After pass 2 |
|---|---|---|---|
| 1 Accuracy | 4.5 | 4.5 | 4.5 |
| 2 Flow | 4.5 | 4.5 | 4.5 |
| 3 Clarity | 4.5 | 4.5 | 4.5 |
| 4 Examples | 4.5 | 5 | 5 |
| 5 Engagement | 4.5 | 4.5 | 4.5 |
| 6 Exercises | 4 | 4 | 4.5 |
| 7 Consistency | 4 | 4.5 | 4.5 |
| 8 Completeness | 4.5 | 4.5 | 4.5 |
| 9 Practical | 5 | 5 | 5 |
| 10 Polish | 4 | 4.5 | 4.5 |
| **Total /100** | **88** | **91** | **92** |

## Final checklist

- [x] Every criterion 4.5 or more; 92/100.
- [x] S02 (sort board, paper, quick Q1, debug), S04 (test four on own AI, score board, slides), S13 (predict on all 4
  tests; right or wrong on each; "can be wrong": score board, final Q4, true-or-not line 3).
- [x] Wrong ideas: own examples prove it (slide check, quick Q2, final Q5, debug); testing teaches it (quick Q3,
  true-or-not 1); one right means all (mark slide, final Q3, true-or-not 2).
- [x] Per-option feedback on all 8 items; no repeated question; 6 of 8 apply or reason.
- [x] Minutes add to 50; teacher keys 12 words or fewer.
- [x] Lesson words, module placement, teacher view, typecheck, validate:lessons, test:client (538 pass, 6 new for
  N03), build: pass.
- [x] Played all 12 steps offline, wrong answers included: sort (a wrong tap), quiz (a wrong pick), 6 examples and
  Teach (catch-up path), 4 tests on the child's AI (a wrong mark is caught: "Look again"), score (a wrong count), debug
  (a wrong pick), final quiz, ending.

## Risks and open questions

1. **Portfolio page not built.** The plan's project piece is "new-drawing test results; my AI's first score". The
   score is recorded in the teacher view; the My Picture AI page is build item (h), as for N02.
2. **The child's AI reaches N03 on the same device only** (build item (a), carry from the server). Elsewhere the
   child draws 6 examples and presses Teach at step 7, so the lesson still works.
3. **The score board with no tries on record** counts the practice AI's four (3 out of 4) and says so. Covered by unit
   tests, not played in the browser.
4. **Pile drawing B looks very like a circle example** (examples critic P2): the notes and the board's hint cover it.
5. **Stacked on N02.** This branch includes N02's unmerged changes (draft PR loadingpeacefully/class-lab#192); merge
   N02 first.
6. **Not yet tried with children or a teacher.** The scores are a desk review against the files and one offline play.
