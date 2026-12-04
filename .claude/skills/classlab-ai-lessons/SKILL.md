---
name: classlab-ai-lessons
description: Author or review ClassLab AI lessons using the Grade 1–2 Teach the Machine reference, or adapt its authoring approach to a specified higher-grade curriculum. Use for outlines, teaching beats, Studio activities, quizzes, story art, lesson QA and handoffs. Not for unrelated curricula or general infrastructure.
---

# ClassLab AI lesson authoring

> **Scope (2026-12-04):** this skill covers the old Module 8 Teach the Machine lessons (`doodle-*`). For Curriculum V2
> modules (AI02, PY01 and the rest), use the `lesson-studio` skill and its MCP tools instead.

## Load the shared memory first

Find the active ClassLab worktree from the task context and confirm its branch. Read `CLAUDE.md`, then `docs/ai-studio/g1-2/authoring-guide.md`. That project document is the canonical contract; do not maintain a competing copy in this skill. Read the relevant lesson outline and pressure-test report in the same directory. Read `lesson-1-reference-handoff.md` for the implementation reference.

If the guide is missing, locate another ClassLab checkout without modifying it. Ask for the intended project only when it cannot be determined. Never silently fall back to production or assume main holds the redesigned lessons.

## Adapt to higher grades

For a higher-grade module, first read `docs/ai-studio/higher-grade-transfer.md` and the actual target curriculum. Separate transferable product rules from Grade 1–2 choices before outlining. Do not automatically copy the Expo story, vocabulary limits, shape classifier or duration. Confirm the target module when unspecified; the reference module does not supply another grade’s objectives. Treat the workflow below as the G1–2 reference contract and adapt its grade-specific details explicitly.

## Follow the workflow

1. Identify the central learning question, prerequisites and child-created evidence. Carry the Expo story forward.
2. Outline exact steps and 1–5 beats per step. Include 45-minute pacing, unplugged, debug, native 3-question middle quiz, native 5-question final quiz and illustrated recap.
3. Pressure-test the outline three times: learning/truth, classroom experience, implementation/state. Record objections, revisions and unresolved release blockers. Outline clearance does not mean the lesson is implemented.
4. Implement coherent slices using existing engines. LabConcepts teaches; Studio applies. Preserve the existing shell, navigation and design language.
5. Use full-bleed story images with only one or two short lines. Put denser content in the next beat. Inspect actual artwork and rendered crops; never claim restoration from source alone.
6. Audit all Concy lines to seven words maximum, including errors and fallbacks. Avoid canvas/footer duplication. Give body explanations a lighter weight than headings.
7. Verify actual ledger evidence, honest all-correct/unclear/no-model paths, stable held-out comparisons, meaningful completion and saved-state-preserving replay.
8. Run the reference contract check, repo gates and three complete browser passes for each finished lesson. Test desktop and landscape iPad; report visible-tab work separately from isolated automation. Never infer classroom engagement from test success.

## Persist new learning

Update the canonical guide for durable user decisions. Put lesson-specific evidence and regressions in the lesson handoff. Strengthen an executable check where a meaningful invariant can be verified. Do not expand this skill into a transcript or duplicate all lesson content.

Do not commit, push, deploy, reset user progress or call production classroom services unless separately authorized. Existing user authorization for local lesson work remains valid; do not invent additional approval stages.


## Improve the authoring process while authoring

The user explicitly requires continuous improvement, not a one-time handoff. When a review or playthrough reveals a reusable gap, update the canonical guide during that work. Record the observed failure, the authoring decision it changes and how the correction was verified in the lesson handoff. Add a behavioural regression when the invariant is executable. Update this skill only when the workflow or reference routing changes; do not duplicate all rules here. Keep the Codex and project-local Claude entrypoints aligned.

Before clearing a lesson, apply the eight perspectives in `docs/ai-studio/g1-2/bug-bash-lenses.md`. Pay special attention to learner agency: a choice must affect the ensuing activity, or be explicitly framed as a prediction or focus within fixed tests. Test visible wrong, accepted and revised states, not just completion. Verify that simulations, prepared examples, memorised retests and genuinely new tests are named honestly. Do not turn an untested suspicion into a permanent rule.

Treat inherited content, including Lesson 1, as reviewable rather than authoritative. Apply the canonical guide’s “Learning purpose outranks inherited content” rule before reusing a sequence or engine.


For modules that mix drawing and Blockly stages, include a cross-stage transition check: the active world must stay visible, every known-picture judgment must remain valid on repeated attempts, and missing-model recovery must preserve prepared ownership. Read the canonical guide's Lessons 6–9 regressions before reusing these engines.

Include a narrow-desktop resize check alongside the landscape-tablet passes. Verify that story subjects survive changing canvas proportions; image-loaded and no-overflow checks alone do not catch destructive cropping.
