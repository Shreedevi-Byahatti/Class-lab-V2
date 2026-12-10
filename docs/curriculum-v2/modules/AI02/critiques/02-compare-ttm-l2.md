# AI02-N02 "Teach your own AI": Suneet's version vs this version

Date: 2026-12-10. Branch `agent/ai02-n02-app`, draft PR loadingpeacefully/class-lab#192.

## What was compared

| | Suneet's version | This version (Shreedevi) |
|---|---|---|
| File | `client/src/data/projects/doodle-l2-teach-it.json` + `doodle-l2-teach-it-slides.ts` | `client/src/data/projects/ai02-n02-teach-your-own-ai.json` + `Ai02N02Diagrams.tsx`, `Ai02N02Activities.tsx` |
| Author | Suneet Jagdev (git log: "Lesson 2 rewritten to the redesign (Teach Your Own AI)", 2026-10-08) | Shreedevi Byahatti, 2026-12-09/10 |
| Module | Teach the Machine (live, `status: published`) | AI02 (`status: teacher-preview`) |
| Audience | Grades 1-2, Studio with Concy, largely self-paced | Grades 1-2, teacher-led live call |
| Length | 11 steps, 45 min | 14 steps, 54 min |
| Goal | Outcomes in the file: make teaching cards, check them, teach and check first guesses | AI02 MODULE-PLAN N02: S01 right names before Teach; S03 Teach, add two, teach again, see whether an answer changes; S13 practiced; squares demonstration; four named wrong ideas |

**Assumption.** No AI02-N02 by Suneet exists on any branch (checked every remote branch for N02 files). His
lesson 2 on the same title and topic is the Teach the Machine one above, and AI02 is its V2, so that is "Suneet's
version". Both are judged on the same rubric. Completeness is judged against the AI02 N02 plan, since that is the
lesson being shipped; Suneet's lesson was written before that plan, so its low completeness score is a fit gap, not
a flaw in his lesson.

## Rubric (1-5), before any changes

| # | Criterion | Suneet | Mine | Evidence | Verdict |
|---|---|---|---|---|---|
| 1 | Accuracy and depth | 4 | 4 | Both true to the engine (Teach builds the collection; testing adds nothing). Suneet: keys use engine jargon ("dataset/model/trial", `repair-a-label` key); quick quiz Q2 about a wrong name is tagged `saving-vs-teaching`. Mine: adds the squares idea (real 32x32 grid), but squares were never assessed, the plan's demonstration line ("it keeps only the ones I teach it") was missing, and step 11's note said the board was worded for older lessons (no longer true). | Tie |
| 2 | Logical flow | 4 | 4 | Suneet: repair a wrong card (step 3) before the child has made any; test only at the end. Mine: concept, paper, make, quiz, Teach, test, add, retest, debug. But the slide check "2 new examples, no Teach: can they change an answer?" was repeated word for word as final quiz Q5. | Tie |
| 3 | Clarity | 3 | 4.5 | Suneet: "Explore the idea. Then try it in Studio." is the instruction on 7 steps; five names for one thing (card, tray, collection, booth, example). Mine: one routine (look, say it, tap), short lines, minutes in every note. | Mine |
| 4 | Examples | 4 | 4 | Suneet: real pack drawings, paper cards, a mislabeled card to repair. Mine: right vs wrong sticker on the same circle, A/B/C name check, the real grid. Neither ties the idea to a real AI. Mine tested only one new drawing (a triangle). | Tie |
| 5 | Engagement | 4 | 4 | Suneet: Concy, booth story, partner swap. Mine: own AI, fingers and thumbs, a real retest button. Concy is not allowed in AI02. | Tie |
| 6 | Exercises | 3.5 | 3.5 | Suneet: every quiz option has the same feedback, so a wrong pick is not explained; near-duplicate distractors ("Into both teaching trays" / "Into the teaching tray again"); strong points: a tray check before Teach and 2 tests. Mine: feedback written per option and reason-level items, but a duplicate question, squares untested, quick-quiz Q1 and final Q2 were recall. | Tie |
| 7 | Consistency | 3 | 4 | Suneet: "Concy's quick quiz", card/tray/collection/booth. Mine: "example", "my AI", "Teach" throughout, but the shared boards said "checked collection", "tap its tray". | Mine |
| 8 | Completeness (AI02 N02 plan) | 2.5 | 4 | Suneet's has no add-two/teach-again (half of S03), no squares, and includes the wrong-name repair that the plan keeps for N06. Mine covers S01, S03, S13 and all four wrong ideas, but the squares wrong idea was not checked and the project piece (My Picture AI page 2) is missing. | Mine |
| 9 | Practical in class | 3.5 | 4.5 | Suneet: long notes with jargon, no minute cues; a good solo fallback on paper. Mine: minutes, two teacher points per step, "call time at 5 minutes", finger signals for an online call. | Mine |
| 10 | Polish | 4.5 | 4 | Suneet's is live and playtested. Mine played offline end to end and is on staging, but had the stale note and the duplicate question. | Suneet |
| | **Total** | **36/50 (72)** | **40.5/50 (81)** | | **Mine** |

**Worth keeping from Suneet's version:** two fresh tests (one circle, one triangle); a partner and solo plan for the
paper task; a check before Teach; the "was it used to teach, or to test?" idea. The wrong-name repair is good
material, but the AI02 plan puts it in N06.

## Recommendation

Use this version as the base and bring in Suneet's strengths. It is built on the AI02 plan Suneet approved (G1), it
already runs on the live board with the child's own AI, and its structure (one routine, short teacher-led chunks) is
stronger. Suneet's lesson cannot be the base: it would need Concy removed, the N06 repair moved out, and add-two /
teach-again and the squares written in, which is most of a rewrite. The trade-off: this version gives up Suneet's
explicit tray check (the AI02 Teach board has no check mode without losing its Teach button).

## Benchmark

Every criterion at 4.5 or more, and 90/100 or more overall, plus:

- Every skill and wrong idea in the AI02 N02 plan is taught and checked at least once.
- Every activity uses the child's own AI, never a staged answer.
- Each idea has a concrete example a child can see or do. A link to real AI is given in teacher talk, kept true and
  simple ("real picture AIs learn from many pictures, each with its name").
- Exercises: per-option feedback, no question asked twice, at least half the quiz items apply or reason.
- AI02 word rules: no Concy, no grade, no em dash, no he or she, none of the banned words; teacher keys of 12 words
  or fewer; slide notes of 70 characters or fewer; minutes add up to the lesson length.
- The boards use the slides' words ("examples", "fits", "look, say it, tap its name").
- All gates pass: lesson words, module placement, teacher view, typecheck, validate:lessons, test:client, build;
  played end to end in the browser.

## Iteration log

| Pass | Weakest criterion | Change | Why |
|---|---|---|---|
| 1 | 6 Exercises (3.5) | Step 8: 2 tests, a new circle then a new triangle (from Suneet). Final Q5 (duplicate of the slide check) became "What does my AI keep from my drawing?" (little squares). Final Q2 became a choice of drawings: one of my examples vs a new one. Quick-quiz Q1 became "I drew a circle. What makes it an example?". Quick quiz 3 to 2 min, step 8 4 to 5 min: still 54. | Removes the repeat, checks the squares wrong idea, moves recall items to applying the idea. |
| 2 | 1 Accuracy (4), 8 Completeness (4) | Step 8 note now has the plan's demonstration in full, before the first test: "my AI turns every drawing into squares like these; it keeps only the ones I teach it". Step 11 note no longer says the board is for older lessons; it says what the board does. Step 7 says "Look at your 6 examples" (the board has no check tool). Final quiz key updated to its new questions. | The notes now match the plan and the real board. |
| 3 | 4 Examples (4), 5 Engagement (4) | Step 2 note: real picture AIs learn from many named pictures. Step 3: partners on the call and a solo option (from Suneet). Celebration says "and taught it again". | One true real-world link; the paper task works for pairs and singles. |
| 4 | 7 Consistency (4) | AI02 boards only: Teach board "Look at your examples. Then press Teach." / "Your AI learned your examples"; footer "Press Teach when your examples are ready."; drawing footer "Draw. Look. Say it. Tap its name."; same-drawing heading plural when there are 2 drawings. Teach the Machine boards unchanged. | The boards now say what the slides say. |

| Criterion | Before | After pass 1 | After pass 2 | After pass 3 | After pass 4 |
|---|---|---|---|---|---|
| 1 Accuracy | 4 | 4 | 4.5 | 4.5 | 4.5 |
| 2 Flow | 4 | 4.5 | 4.5 | 4.5 | 4.5 |
| 3 Clarity | 4.5 | 4.5 | 4.5 | 4.5 | 5 |
| 4 Examples | 4 | 4.5 | 4.5 | 4.5 | 4.5 |
| 5 Engagement | 4 | 4.5 | 4.5 | 4.5 | 4.5 |
| 6 Exercises | 3.5 | 4.5 | 4.5 | 4.5 | 4.5 |
| 7 Consistency | 4 | 4 | 4 | 4 | 4.5 |
| 8 Completeness | 4 | 4.5 | 4.5 | 4.5 | 4.5 |
| 9 Practical | 4.5 | 4.5 | 5 | 5 | 5 |
| 10 Polish | 4 | 4 | 4.5 | 4.5 | 4.5 |
| **Total /100** | **81** | **85** | **88** | **88** | **91** |

Pass 3 raised examples and engagement within their 4.5 band. Completeness stays at 4.5, not 5, because of the
project piece below.

## Final checklist

- [x] Every criterion 4.5 or more; 91/100.
- [x] S01, S03, S13 taught and shown; the squares demonstration in the notes; all four wrong ideas checked
  (testing teaches: slide, final Q1, debug; sees like me: final Q5; more examples change every answer: slide and
  final Q4; a name is part of the drawing: quick-quiz Q2).
- [x] No duplicate question; correct answers fall on A, B and C in play.
- [x] Minutes add to 54; teacher keys 12 words or fewer; slide notes 70 characters or fewer.
- [x] Lesson words, module placement, teacher view, typecheck, validate:lessons, test:client (all pass), build: pass.
- [x] Played all 14 steps offline in the browser with the changes: 6 examples, Teach, 2 tests (the child's own AI
  answered Circle and Triangle), add 2, Teach again (8), same drawings retested, debug, both quizzes, ending.
- [x] No placeholders, no broken diagram or image references (validate:lessons and the art check pass).

## Risks and open questions

1. **Project piece missing.** The plan gives N02 "page 2 of My Picture AI, How I taught it". That page is build item
   (h) and is not built, so the lesson does not claim it. Question for Suneet.
2. **The child's AI does not reach N03 on another device.** Build item (a) (carry from the server) blocks N02-N11 in
   the plan. On one device, N03 can now read N02's AI.
3. **No tray check before Teach.** Suneet's lesson had one; the AI02 Teach board would lose its Teach button in
   review mode. Children look at their examples instead.
4. **Shared board code.** The AI02 wording sits behind `ledger.lessonId.startsWith("ai02-")`; Teach the Machine
   boards are unchanged, and the client tests pass. It also reaches N01's boards.
5. **The real-world link is teacher talk only** (no slide), to keep the deck as approved by the critic pass.
6. **Not yet tried with children or a teacher.** The scores are a desk review against the files and one offline
   play.
