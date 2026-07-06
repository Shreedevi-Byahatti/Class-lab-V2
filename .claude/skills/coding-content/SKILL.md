---
name: coding-content
description: Author or review ClassLab's block-coding curriculum for real 6-8yo (Grade 1-2) learners — concept-forcing, a genuine teaching arc, and Grade-1 copy. Use when writing/reviewing a Tiny lesson's pedagogy, its concept design, quiz checkpoints, or the difficulty ramp. Pairs with author-lesson (the mechanics) and eval.
---

# coding-content — the pedagogy lens

ClassLab is a live, story-first coding product for children ages 6–8 in real classrooms. The
content bar is: a kid who finishes actually LEARNED the concept, not just clicked through.

## Hard rules (memory: tiny-lesson-authoring-principles, instruction-names-required-block)
1. **Learning ≠ storyline.** The story is the wrapper; the CONCEPT is the point. Every lesson
   teaches one real coding idea (order, efficiency, loops, events, conditionals, variables…).
2. **The concept must be FORCED.** Winning must REQUIRE the concept — brute-force / stacking /
   hardcoding either loses or earns only 2★ (3★ needs the concept). If a step requires a block
   to pass, **name that block in the instruction** (strict forcing). Real primitives:
   `crashOnWall` (order), `maxBlocks`/`requireBlockType` (loops/efficiency), `stealth.random`
   (conditionals), real-time tap (events).
3. **Arc, not puzzle-grind.** Hook → Unplugged (bodies) → I/We-Do (teacher-modeled demo) →
   3–4 escalating You-Do → Create (make something of their own) → Reflect. Not 12 reskinned mazes.
4. **A creative finish the child owns** (draw/build with the concept), not just "solve".
5. **Grade-1 copy.** Simple words a 6-yo reads, short sentences, **zero em-dashes**, story spine
   intact. Captions teach; they don't decorate.
6. **Interactive concept demo** ending in a `-your-turn` handover, then "Let's try!" → BlockLab.

## Reviewing a lesson
- **Prove the forcing:** simulate the naive solution — does brute-force/stacked/hardcoded LOSE
  or 2★? Does the concept program 3★? (Green `eval-lesson` is necessary NOT sufficient —
  forcing lives in AppLabPanel, not the harness.)
- **Checkpoints:** each quiz has valid answer keys; 10 XP/question (fixed). The correct answer
  must actually be correct (an off-by-one or wrong-key ships a lie to a kid).
- **Escalation:** each puzzle adds a real twist, not one shape reskinned at N sizes.
- **Count model consistency:** e.g. "count the STEPS to the goal" (not crumbs) — keep counting
  language identical across lessons.

## Gate
`validate:lessons` + `eval-lesson` 0-fail + all images resolve + typecheck/build. See the
`audit-l1-l5-findings` memory for the standing L1-L5 scorecard.
