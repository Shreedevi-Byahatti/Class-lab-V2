# Lesson 1 reference for Claude — 2026-10-09

Worktree: `/Users/suneetjagdev/class-lab/.claude/worktrees/blip-l6-l9`, branch `agent/ttm-redesign`, base `2602c733`. Changes remain uncommitted. Preserve unrelated edits. Other lessons have not been migrated.

## What this lesson teaches

Concy is preparing a picture booth for the Doodle Expo. The child becomes its checker: understand labelled teaching pictures, explain what AI is, predict an answer, compare the actual answer with the drawing, spot a mistake, and retain evidence. Lesson 1 uses Concy's prepared recogniser. Drawing tests and repairing a practice label do not retrain it. The next lesson introduces choosing teaching pictures for the child's own AI.

## Non-negotiable lesson structure

- Keep the existing ClassLab shell, design tokens, tabs, rounded Concy avatar and bottom navigation.
- LabConcepts teaches one idea at a time through visual beats. Studio applies the idea. The final teaching beat opens its matching Studio activity through the existing “Let's try” control.
- Every step has at most five beats. Add logical steps rather than packing additional beats into one step.
- Every lesson includes a dedicated unplugged step and a dedicated debug step, placed where their prerequisites have been taught.
- Every lesson has two native LabConcepts quiz checkpoints: three questions around the middle and five immediately before What we learned. Use `stepType: checkpoint`, `stageType: teach`, native question beats, plausible distractors and explanatory feedback. No custom Studio quiz. No “Halfway check” title.
- Concy is an adjunct in the bottom band. Existing lines must stay within seven words, including wrong-answer feedback. Do not duplicate Concy's line on the activity canvas. Do not add filler to every definition.
- Bold headings, medium body text, selective emphasis on a complete learning term. Meaning must not depend on colour or a decorative emoji unique to the correct answer.
- Keep the centred instruction and progress separate from the activity. Use the available area below. Do not contain the entire canvas inside a new card or status strip.
- Tablet and desktop only. Check iPad in landscape only, plus desktop with an expanded sidebar. Short canvases may need two columns even when narrow; stacking solely by width can clip text.
- Use visible interaction cues that match the input. Picture labelling supports tap-picture then tap-name; do not imply unsupported dragging.

## Current sequence

| Step | Title | Minutes | Beats | Application |
|---|---|---:|---:|---|
| 1 | How Concy’s AI learned | 5 | 5 | Label four picture–name examples in Studio |
| 2 | Paper picture partners | 4 | 3 | Draw, swap/name, check with partner or adult |
| 3 | What is AI? | 3 | 5 | People build AI; pictures with names teach this AI |
| 4 | AI has a job | 2 | 3 | Match the tool to its job; understand its two-name limit |
| 5 | Predict before you try | 2 | 3 | Predict, reveal, then explicitly compare |
| 6 | Follow a real guess | 2 | 2 | Inspect teaching groups and follow the closest example |
| 7 | Concy’s quick quiz | 3 | 3 | Three native checkpoint questions |
| 8 | Find and fix a mistake | 3 | 4 | Reject a wrong guess; repair a practice label |
| 9 | Check three drawings | 4 | 1 | Predict and judge three prepared drawings |
| 10 | Draw for Concy's AI | 7 | 5 | Draw and check three new pictures; Neither taught first |
| 11 | The Tricky List | 3 | 5 | Keep the drawing and answer as evidence |
| 12 | Final check | 4 | 5 | Five native checkpoint questions |
| 13 | What we learned | 3 | 4 | Story payoff, main question, three outcomes, next lesson |

Total: 45 authored minutes. This is a plan, not measured classroom pacing.

## Story image rule

Use the native full-bleed image beat for story moments, with only one or two short lines. Longer explanations, learning cards and interactions belong in the following beat. Images carry the narrative, not a decorative layer beneath dense content. Keep Concy visible; do not wash out an entire scene. Set `activityLayout: true` on Lesson 1 image beats to fill the available canvas. The ending uses story payoff → reflection → recap → illustrated next-lesson preview.

## Ending pattern

Inspired by Tiny's Candy Shop and Tiny's wrap-up: celebrate the story's resolution, revisit the central question, show three illustrated capabilities, invite an explanation, and preview the next lesson. Lesson 1 outcomes are “Explain an example”, “Predict and check”, and “Keep evidence”. The ending stays in LabConcepts. Its last Finish control completes the project.

## State and feedback rules

Prediction alone is not graded. Revealing the AI answer does not complete the comparison activity; the child must identify whether the names match. Checking a guess means comparing with the drawing, not merely agreeing with the prediction.

The nearest-example highlight comes from the actual classifier result. Keep real trials and results; do not manufacture mistakes or perfect scores. A Tricky List fallback must say it is Concy's example when the child's list is empty.

Completed quizzes and investigations offer a small “Try again” action in the existing footer. Replay uses temporary component state and preserves saved answers, trials and rewards. Do not add “saved work”, “practice mode”, or “back to saved view” strips. Leaving/reloading discards temporary replay. Do not erase the child's saved history to enable testing.

Reward notifications sit above navigation and do not intercept taps. Completion celebrations use the current catalog task count, while retaining retired IDs in saved history.

## Implementation map

- `client/src/data/projects/doodle-l1-two-jobs.json`: sequence, native quizzes, teaching beats, Studio configurations and timing.
- `client/src/components/concepts/FirstTeachingStep.tsx`: four first-step beats, label decisions, single-location feedback and unplugged visuals.
- `DoodleLessonChapter.tsx`, `DoodlePictureLessons.tsx`, `DoodlePictureRegistry.tsx`: explanatory visuals, actual nearest-example highlight and recap board.
- `client/src/lib/blockly/stages/DoodleGuidedPractice.tsx`: identity, jobs, prediction/comparison, tracing and debug activities.
- `DoodleBench.tsx`: actual drawing/investigation ledger and isolated replay.
- `DoodlePlay.tsx`, `DoodleActivity.css`: shared prompt/progress, footer, responsive canvas and restrained replay action.
- `client/src/components/concepts/ConceptBeats.tsx`: native question player and isolated quiz replay.
- `client/src/components/profile/Toaster.tsx`: notification clearance and pointer passthrough.
- `ProjectCompletionCelebration.tsx`: current-task completion count.

## Verification and limits

Maintained full browser regression: `PORT=5187 node scripts/doodle-l1-reference-playtest.mjs`. It runs fresh isolated sessions at 1366×768, 1024×768 and 1180×820, tests wrong answers, Studio gates, native quiz retries/replay, drawing, evidence preservation after replay/reload, runtime dialogue limits, overflow and Finish. All requests outside localhost are blocked. Repository checks: `pnpm build`, `pnpm validate:lessons`, `git diff --check`.

The user's visible tab was also played through the opening, teaching, Studio, both quizzes, prepared drawing trials, three freehand drawings, evidence review and final Finish. Existing answers/trials were preserved through replay. The physical paper-and-partner activity was reviewed on screen, not performed. This is not a claim of zero possible bugs or validated child engagement; observe an actual Grade 1–2 class before treating the 45-minute pacing as proven.
