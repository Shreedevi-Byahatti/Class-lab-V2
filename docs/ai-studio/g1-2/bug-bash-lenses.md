# Lessons 1–9: critical bug-bash lenses

2026-10-09. Local `agent/ttm-redesign` only. These perspectives come from the user's Lesson 1 revisions, not a generic cosmetic checklist.

## Review unit

Review every step as teaching → child action → visible response → learning evidence. Record the state and viewport. A working Next button is not proof of understandable feedback or meaningful learning. Preserve the established shell, storyline and lesson structure while correcting defects.

| Perspective | Critical questions | Acceptance evidence |
|---|---|---|
| First-time Grade 1–2 child | What should I notice? What can I do? What did my tap change? Can I recover? | One clear instruction, visible selection, understandable outcome, clear next action. Touch and keyboard checks. |
| Teacher leading 45 minutes | What is the teaching point? What do I model or ask? Where does discussion happen? | Introduce, explain, model, practise and reflect form a coherent sequence. Unplugged/debug steps include actions and debrief. Timing remains a classroom hypothesis. |
| Learning designer | Does the activity exercise the taught idea? Can I pass without understanding? | Prerequisites precede assessment; Studio applies LabConcepts; distractors are plausible; feedback responds to the mistake; no answer giveaways. |
| AI and subject-matter reviewer | Is the mechanism accurate? Are names, shapes and records correct? | Teaching/test separation, honest prediction and uncertainty, evidence-bounded conclusions, real IDs and model comparisons. |
| Visual and interaction designer | Does attention go to the right place? Are interaction states distinguishable? | Correct hierarchy, readable contrast, canvas-relative layout, consistent selected/wrong/correct/completed states at desktop and landscape tablet sizes. |
| Storyteller and art director | Does the scene change the situation? Does the picture match the words? | Inspected artwork and rendered crops, consistent Concy/machine roles, short full-bleed story beats, earned illustrated ending. |
| Parent seeking learning value | What can my child make, explain or demonstrate afterwards? | Tangible outcome, meaningful recap and real work supporting a clear capability. Rewards alone are not evidence. |
| Sceptical tester and future author | What breaks on wrong answers, changed choices, revisits, refresh or edge cases? What prevents recurrence? | Reproducible failures, recovery checks, no stale success, saved-state/XP preservation, honest fallback, reusable authoring rules and regression assertions. |

## Audit passes

1. Read all nine lesson sequences, diagrams and activity logic against the eight lenses. Reproduce findings before calling their cause verified.
2. Exercise answer selection, incorrect choices, corrected choices, submission, edited evidence and completion. Inspect visible feedback, not only gating.
3. Review the entire sequence for conceptual accuracy, child language, story/art fit and an observable learning outcome.
4. Run fresh complete desktop and two landscape-tablet passes after fixes. Inspect screenshots, especially errors and completed states. Revisit persistent state separately.
5. Close each finding with its code change and observed result. Report remaining evidence limits; do not equate automated success with physical iPad or classroom validation.

## Confirmed findings before implementation

- B01: Single-choice reference activities never populate selected state; the accepted answer looks identical to other disabled choices. User screenshot and live Lesson 2 step 3 confirm it.
- B02: L1 guided identity/job activities also omit selected state, creating the same ambiguity.
- B03: Reference count, evidence, reasoning and comparison choices similarly lack retained answer highlighting.
- B04: Changing an inspected record retains solved state and stale reasoning while clearing only the feedback string.
- B05: Every multi-part reference activity uses “Check the repair” even when building a test plan or completing a record.
- B06: L2's repair action leaves the displayed practice card labelled Circle after accepting Change to Triangle.
- B07: L4 triangle selection separates non-clickable diagrams from Picture 1–4 buttons although the instruction says to tap the triangles.
- B08: Generic feedback does not explain specific practice misconceptions.
- B09: Unclear evidence without an intended class is described as “outside these groups,” conflating uncertainty and neither.
- B10: Comparison reasoning treats uncertainty as a definite mismatch, unlike the existing comparison helper.
- B11: L3 unplugged directions ask children to retain “both answers” without establishing whose answers they are.
- B12: L4 “one triangle differed” describes the shape changing rather than an AI answer failing to match; “counterexample” is introduced without need.

B01–B12 are now corrected. See findings.md for the closed findings, additional discoveries and verification evidence.
