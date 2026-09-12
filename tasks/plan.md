# Implementation Plan: AI Studio Module 7 teaching and Bench rebuild

## Overview

Rebuild Lessons 1–5 for a Grade 3–5 child who has never met machine learning,
training data, testing, accuracy, or a ClassLab Bench. Each lesson must explain
one new idea with a visible model, let the child make one meaningful choice,
then show the real consequence. The existing trainer engine remains the source
of every result; the rebuild changes the teaching sequence and presentation,
not the facts.

## Design decisions

- **No assumed vocabulary.** Introduce each word in a picture and child-friendly
  sentence before it appears as a task instruction or button.
- **One question per screen.** A Bench turn has one focal card, one visible
  choice, and one immediate result. Buckets, histories, and diagnostics become
  supporting evidence, not the first thing a child has to parse.
- **Illustrate the mechanism.** Use the actual drawn cards, arrows, memory
  cards, and tray cards to show “Hatch compares this card with these memories.”
  Never invent a score or outcome for an illustration.
- **Core flow stays on screen.** At a 969×752 full lesson workspace, the next
  learning action is reachable without scrolling through a dashboard. Scrolling
  is reserved for optional evidence and reflection.
- **Teach before test.** Every practice step has a linked explanatory beat:
  notice → name → guided try → independent try → reflect.

## Task list

### Phase 1: Shared teaching-board foundation

- [ ] **Task 1: Build a focused Bench shell.** Replace the dashboard-first
  entry state with a lesson-configured focal card, visible memory comparison,
  one primary action, and a compact evidence drawer. Preserve keyboard access
  and the real trainer engine.
  - Acceptance: the first action, its consequence, and the next action fit in
    the full lesson workspace at 969×752.
  - Acceptance: no result, score, or class label is authored outside the
    trainer engine and packs.
  - Verification: focused trainer proofs, typecheck, build, and full-workspace
    browser pass.
  - Likely files: `TrainerStage.tsx`, trainer config schema, trainer evaluator.

- [ ] **Task 2: Add a reusable visual teaching grammar.** Add data-backed
  illustration beats for “card → memory → Hatch’s choice → check” and use them
  before related Bench steps.
  - Acceptance: every new concept has a visual explanation and a one-sentence
    child definition before its first independent action.
  - Acceptance: illustrations show real card data or a clearly-labelled
    conceptual diagram, never a fake outcome.
  - Verification: lesson validation plus full lesson slide review.
  - Depends on: Task 1.

### Phase 2: Rebuild each lesson as a vertical slice

- [ ] **Task 3: Lesson 1 — “What does Hatch learn from?”** Teach examples,
  labels, nearest match, and a first honest check through a guided three-card
  story before independent sorting.
  - Acceptance: a beginner can explain that Hatch compares a new drawing with
    drawings it remembers.
  - Acceptance: the first tray score is visibly tied to the examples supplied.
  - Verification: L1 full walkthrough, lesson validation, trainer proofs.
  - Depends on: Tasks 1–2.

- [ ] **Task 4: Lesson 2 — “Names make the pile useful.”** Turn each bucket
  into a visual sorting lesson: notice the feature, choose the label, see the
  labelled memory join Hatch’s shelf, then test the incomplete collection.
  - Acceptance: the child can see why Rocket-only training yields a 3/9 tray
    before they fill Robots and Donuts.
  - Acceptance: no critical label, train, or test action requires hunting or
    scrolling through unrelated panels.
  - Verification: L2 full walkthrough from empty state and trainer proofs.
  - Depends on: Tasks 1–2.

- [ ] **Task 5: Lesson 3 — “A test is a new card.”** Teach train/test
  separation with an illustrated sealed tray, a first-score moment, and a
  before/after visual comparison rather than a text-only Test Log.
  - Acceptance: the child can point to why the tray is fair: Hatch did not see
    those cards while learning.
  - Acceptance: adding the wrong kind visibly leaves the score unchanged.
  - Verification: L3 thin-model, wrong-fix, and stuck-score full walkthroughs.
  - Depends on: Tasks 1–2.

- [ ] **Task 6: Lesson 4 — “New hands test a real learner.”** Make own-hand
  and crew-hand cards visually distinct from the first prediction through the
  drop, variety repair, and memoriser reveal.
  - Acceptance: a child can say both trays are new, but only the crew tray is
    drawn by unfamiliar hands.
  - Acceptance: the score drop and improvement are compared side by side with
    real tray results.
  - Verification: L4 own-tray, crew-tray, and memoriser full walkthroughs.
  - Depends on: Tasks 1–2.

- [ ] **Task 7: Lesson 5 — “Bad examples can hurt a good learner.”** Teach
  poisoned/mislabelled examples through a visible before → damage → diagnosis
  → repair sequence, with the cause card highlighted against the tray miss.
  - Acceptance: a child can trace a wrong answer back to the remembered card
    that caused it.
  - Acceptance: repair proves itself with a real restored score.
  - Verification: L5 poison, diagnosis, repair, and finale walkthroughs.
  - Depends on: Tasks 1–2.

### Checkpoints

- [ ] **Foundation review:** full lesson workspace review at 969×752, keyboard
  check, `pnpm typecheck`, `pnpm build`, and `pnpm validate:lessons`.
- [ ] **After L1–L3:** child-first walkthrough with no assumed terminology;
  trainer evaluator remains fully green.
- [ ] **After L4–L5:** complete Module 7 walkthrough, teacher-key review for
  touched answerable steps, and human content review before any PR.

## Risks and mitigations

| Risk | Mitigation |
| --- | --- |
| A prettier board still hides the learning mechanism | Test every screen with “what does Hatch see, choose, and prove?” before keeping it. |
| Visuals fabricate results | Derive card images, comparisons, and numbers from packs and engine output only. |
| A lesson becomes too long | One new idea per step, with progressive disclosure and optional evidence. |
| A desktop-only layout returns | Accept changes only after the complete workspace review, not the isolated stage preview. |

