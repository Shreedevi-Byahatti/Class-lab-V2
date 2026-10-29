# Three outline pressure tests · Lessons 2–5

2026-10-09. These are three sequential author reviews against the written outlines and actual source, not independent reviewers or child classroom trials. Scope: outline clearance. Full implementation is a separate gate.

## Pass 1 — Learning progression and truth

| Objection | Resolution in the outlines |
|---|---|
| L2 risks being L1’s labelling exercise again. | L2 creates eight child-owned cards, checks the real collection and creates a real model. L1 only used Concy’s prepared model. |
| Eight cards could sound like a scientific requirement. | Call it today’s small collection; no claim that every AI needs four of each kind. |
| L2 could end with celebration but no evidence of understanding. | A dedicated explanation distinguishes a saved teaching card from an actual test record. |
| L3 could be four extra drawings without a new lesson. | Teach unseen inputs, fixed model, honest record and limited conclusions before the four-trial experiment. |
| “A card from the tray is not a test” is too absolute. | Explain the narrower purpose: it does not answer our question about new drawings. |
| L4 could confuse wrong machine output with the shape’s true name. | Physical rotation and naming precede prediction and machine testing. |
| “It never saw an upside-down triangle” may be false for a child’s collection. | Inspect actual examples; missing coverage is a hypothesis, not a universal diagnosis. |
| L5 could teach that more examples always fix AI. | Compare actual results, allow no improvement and regression, retain still-tricky outcomes. |
| Before/after could be invalid if test cards are taught or replaced. | Freeze held-out identities, teach distinct examples, retest the same cards. |

Result: each lesson has a distinct mechanism and an observable output. No lesson requires a fabricated model mistake to make sense.

## Pass 2 — Classroom, story and child experience

| Objection | Resolution |
|---|---|
| A title and a quiz are not a lesson. | Exact teaching beats include concrete examples, explanations, modelling and transfer. |
| Unplugged activities could be filler. | Each rehearses the coming mechanism: picture–name pairs, checking someone else’s answer, rotation invariance, held-out examples. |
| Debug could become another multiple-choice quiz. | Each repairs an object/procedure/claim and checks evidence: label, test plan, notebook claim, missing Teach. |
| Eight drawings may take longer for a slow writer. | Two cards now start in the five-minute opening, with seven minutes for the remaining collection; review includes redraw without going back. Teacher can use the eight-card work across the full practice block. No speed reward. Classroom timing remains unproven. |
| Prepared L5 examples could erase child ownership. | Offer free drawing or labelled prepared cards; preserve actual source in saved records. |
| Children could be overwhelmed by instructions and beautiful images together. | Story images get short captions; instructional diagrams and actions follow on separate beats. |
| Children who get everything right may feel punished. | All-correct path celebrates checking, keeps a next question and permits an explicit coverage experiment. |
| Artwork may be merely decorative. | Scene map establishes invitation, workshop, visitor challenge, evidence, payoff and next question. |
| Quizzes could leak answers through emoji. | Equal visual treatment, plausible misconception choices, rotating answer positions; picture questions render all choices as pictures. |
| Teacher or parent may not see value. | Ending calls on actual artefacts and an oral explanation of the central question, not a badge alone. |

Result: all four outlines have 45 planned minutes, dedicated unplugged/debug, 3+5 questions, illustrated endings and ≤5 beats per step. Timing is a hypothesis; optional deeper discussion serves fast finishers without adding prerequisite content.

## Pass 3 — Source feasibility and release blockers

The existing graph index lacks the current Doodle symbols; direct current source was used after a vocabulary-expanded graph query. Relevant files:

- `DoodleBench.tsx`: LearnMode, TestMode, model creation, step-scoped trials.
- `DoodleTrayReview.tsx`: actual saved card inspection, correction and Undo.
- `DoodleTrickCards.tsx`: prepared challenges and feedback.
- `DoodleFixBoard.tsx`: baseline/after records, catch-up and retries.
- `ConceptBeats.tsx`: native quizzes and L1-specific replay.
- `schema.ts`: lesson and activity contracts.
- `generate-doodle-lesson-art.ts`: local artwork pipeline, Concy reference and existing scenes.

| Implementation issue found | Required resolution before lesson release |
|---|---|
| New outline tasks are absent from the old JSON. | Preserve stable existing IDs where semantics match, add new IDs; verify saved completion counts and carry-forward. |
| L1’s quiz/test replay is hardcoded to one project. | Introduce explicit reference-family opt-in or generic compatible detection, with evidence/XP preservation tests. |
| TestMode’s new layout assumes three progress marks. | Derive progress total from configured trials: L2=2, L3=4, L4=2. |
| Prediction token is shown even if prediction is disabled. | Only render prediction UI for a prediction-enabled step. L3’s test loop should teach testing rather than repeat L1’s prediction routine. |
| Existing L4 accepts an upright drawing in its downward slot. | Add explicit direction confirmation and redraw; be honest that this is a human check. |
| Existing L4 feedback can be stale between cards. | Derive feedback from the current card/result and clear it on advance. |
| Existing FixBoard only collects tricky entries. | Add held-out control support; freeze the before set, report regression, and avoid calling an unchanged match a fix. |
| Existing FixBoard assumes the before run is still wrong. | Derive wording from the actual before results. Never assert failure from list membership alone. |
| Empty Tricky List can bypass the learning purpose. | Provide an explicitly labelled practice/coverage experiment with meaningful before/after evidence, without modifying prior history. |
| Existing Learn/Review/Fix views predate L1’s layout. | Reuse the prompt/footer, upgrade activity workspace and touch targets, and inspect screenshots at both landscape sizes. |
| Exact teaching/held-out separation is essential. | Verify distinct card IDs and model versions, including retry paths. |
| Existing Concy copy exceeds seven words. | Audit static and dynamic lines, including fallbacks, wrong answers and completion. |
| Existing art filenames reflect older lesson assignments. | Inspect actual full images, not names or old contact sheets; validate crop and asset twins in the new beat. |
| Art generator has no staging flag. | Do not invoke blindly. Reuse inspected assets or use built-in generation for documented gaps; no production classroom service calls. |

Result: outlines are **cleared to begin implementation** because missing capabilities have explicit resolutions and tests. The issues above remain **implementation/release blockers**, not claimed fixes. Do not mark L2–5 ready based on this review document.

## Acceptance run matrix

1. Desktop fresh learner: prerequisites/carry from the previous lesson, every teaching beat and real Studio action, both quizzes, final Finish.
2. Landscape iPad 1024×768: wrong labels/answers, redraw, Undo, unknown/unclear judgments, all-match and mixed-result branches, navigation and touch targets.
3. Landscape iPad 1180×820: reload/resume, replay, no duplicate XP, saved evidence unchanged, model/cross-lesson carry and all final outcomes.

For L5 specifically add deterministic fixtures for all improved, partially improved, unchanged and regressed controls. These fixtures test state logic; do not display invented fixture results as a user’s work.

### First-slice refinement

L2 now opens with two real saved cards, rather than another simulated sort. Rechecked all three lenses: this makes child ownership concrete, gives drawing practice immediately, and uses the existing save-without-Teach ledger path. Opening becomes five minutes and the later drawing block seven; the full outline still totals 45. The first slice alone does not migrate the remainder of the live lesson to this outline.

### Rail-title check

Applying the actual sidebar’s 23-character limit to the outlines caught nine overlong working titles. They were shortened without changing the learning goals. This constraint is now part of the executable outline check, so implementation does not discover it one lesson at a time.
