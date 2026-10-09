# AI Studio Lessons 1–5: reference handoff

2026-10-09 · `blip-l6-l9` · `agent/ttm-redesign` · local, uncommitted changes.

## Implementation

The five lessons now have complete local implementations. Lesson 1 remains the teaching/design reference. Lessons 2–5 extend it into a sequence with distinct outcomes:

| Lesson | Child's new capability | Evidence |
|---|---|---|
| 1 · Meet the Guessing Machine | Explain examples, guesses and checking | Checked drawings and an honest Tricky List |
| 2 · Teach Your Own AI | Draw, label, inspect and teach a collection | Eight labelled pictures, a model and two fresh tests |
| 3 · Be a Tester | Plan fair tests and record what actually happened | Four new tests against one model, and an evidence-based next question |
| 4 · Which Way Up? | Separate shape identity from a model's response to a changed drawing | Rotated-shape trials, human direction confirmation and a cautious explanation |
| 5 · Fix It! | Make one teaching change and compare before/after fairly | Frozen triangle challenge and circle control, model versions and actual outcomes |

L2–4 have eleven steps each; L5 has twelve. Each plan totals 45 minutes. Every lesson has bounded teaching beats, an unplugged activity, a dedicated debug step, a native three-question middle quiz, a native five-question final quiz, and an illustrated reflection ending. LabConcepts teaches and Studio applies. These are complete implementations, not the earlier opening-only slice.

## Corrections and reusable rules

1. The fixed strip owns the step title. Canvas headings ask a beat-specific question or give an instruction. Removed repeated titles in L2's paper activity, L3's partner activity and L4's drawing activity; audited rendered L1 headings too.
2. Full-canvas content sets the established ink colour explicitly; it no longer inherits pale diagram colours. Headings are bold, explanatory body text lighter.
3. Hypothesis activities reveal reasoning choices progressively, preventing crowded or clipped tablet layouts.
4. Studio confirms actual tray contents; removing a card after confirmation re-gates completion. Undo restores the card without inventing evidence.
5. Native quizzes retain the standard template and remain in LabConcepts. Replay preserves saved answers and XP.
6. Studio replay starts a fresh temporary attempt while preserving saved ledgers, model history and XP.
7. Drawing-direction checks explicitly ask the child to confirm. A rejected direction returns to drawing; there is no invented automatic orientation detector.
8. L4 feedback describes the current card and supports the all-matching outcome instead of assuming the AI was fooled.
9. L5 freezes the same two held-out card identities before and after the update. Test cards never become teaching examples.
10. Adding examples to a borrowed model preserves its existing teaching collection and labels. This is an explicit continuation option, not a global change to every Teach activity.
11. Missing-AI fallback asks before using Concy's practice AI. Empty Tricky Lists and all-correct results remain honest learning paths.
12. Story images are full-bleed with short copy; longer explanations follow on separate beats. Onboarding, intermediate story turns and illustrated endings all retain artwork.
13. Prepared “wobbly circle” artwork now depicts an irregular circle, not an ellipse labelled a circle.
14. Concy remains a short adjunct in the existing bottom band, with no new saved-work banner or replacement navigation system.

The canonical `authoring-guide.md` records these rules. Both the Codex and Claude lesson skills point to that guide; neither should become a competing transcript. `doodle-reference-scenes.json` and explicit activity configuration are the reusable implementation entry points.

## Artwork

Existing Concy scenes were inspected and reused where their actual content matched the lesson. No new image was generated in this implementation pass. Onboarding uses three scenes per lesson, with additional story images during the lesson and an illustrated ending. The repository Fal pipeline and character reference remain available for genuine new scene requirements; image generation was not removed or replaced with placeholders.

## Verification

- L1: three full passes at 1366×768, 1024×768 and 1180×820; **543 audit checks passed**. [Log](/Users/suneetjagdev/Documents/Codex/2026-10-08/swift-read-users-suneetjagdev-class-lab/outputs/lesson-authoring/verification/final/five-l1-final.log).
- L2–L5: fresh end-to-end progression at each size, **623 checks passed per run**. [Desktop](/Users/suneetjagdev/Documents/Codex/2026-10-08/swift-read-users-suneetjagdev-class-lab/outputs/lesson-authoring/verification/final/l2-l5-1366.log) · [Landscape 1024](/Users/suneetjagdev/Documents/Codex/2026-10-08/swift-read-users-suneetjagdev-class-lab/outputs/lesson-authoring/verification/final/l2-l5-1024.log) · [Landscape 1180](/Users/suneetjagdev/Documents/Codex/2026-10-08/swift-read-users-suneetjagdev-class-lab/outputs/lesson-authoring/verification/final/l2-l5-1180.log). These cover real drawing, wrong-answer recovery, tray edits/Undo, Studio handoffs, direction rejection/redraw, native quiz replay, Studio replay, completion, carry-forward and held-out comparisons.
- No remaining rendered duplicate step headings in the reference scenes. L1's 48 rendered beats were separately audited; custom renderer headings differ from placeholder terms in the source.
- L2–L5 onboarding: **36 story-slide captures** across the three sizes, decoded artwork verified. [Log](/Users/suneetjagdev/Documents/Codex/2026-10-08/swift-read-users-suneetjagdev-class-lab/outputs/lesson-authoring/verification/final/five-onboardings.log).
- Missing-AI, empty-Tricky-List, preserved borrowed examples, same held-out IDs and all-matched fallback: **7 focused checks passed**. [Log](/Users/suneetjagdev/Documents/Codex/2026-10-08/swift-read-users-suneetjagdev-class-lab/outputs/lesson-authoring/verification/final/five-edge.log).
- Standard client suite: **184 tests passed**, including the new comparison regression. [Log](/Users/suneetjagdev/Documents/Codex/2026-10-08/swift-read-users-suneetjagdev-class-lab/outputs/lesson-authoring/verification/final/five-client-final.log).
- All five lesson contracts, all four outline contracts and nine negative fixtures pass. [Log](/Users/suneetjagdev/Documents/Codex/2026-10-08/swift-read-users-suneetjagdev-class-lab/outputs/lesson-authoring/verification/final/five-contracts-final.log).
- Typecheck, build, all 63 project validations and `git diff --check` pass. The build retains its chunk-size warning. [Typecheck](/Users/suneetjagdev/Documents/Codex/2026-10-08/swift-read-users-suneetjagdev-class-lab/outputs/lesson-authoring/verification/final/five-typecheck-final.log) · [Build](/Users/suneetjagdev/Documents/Codex/2026-10-08/swift-read-users-suneetjagdev-class-lab/outputs/lesson-authoring/verification/final/five-build-final.log) · [Validation](/Users/suneetjagdev/Documents/Codex/2026-10-08/swift-read-users-suneetjagdev-class-lab/outputs/lesson-authoring/verification/final/five-validation-final.log).
- Full per-beat screenshots, Studio start/completion screenshots and isolated browser states are preserved in `verification/final/1366`, `1024` and `1180`. L1 evidence is in `verification/final/five-l1-final`.
- The user's visible tab was separately inspected on Lesson 2's corrected paper activity. Complete automated runs occurred in isolated browser contexts; they were not represented as mouse movement in the visible tab.

Representative final views: [Corrected title](/Users/suneetjagdev/Documents/Codex/2026-10-08/swift-read-users-suneetjagdev-class-lab/outputs/lesson-authoring/verification/final/1024/1024-doodle-l2-teach-it-2-beat-1.png) · [Three recap capabilities](/Users/suneetjagdev/Documents/Codex/2026-10-08/swift-read-users-suneetjagdev-class-lab/outputs/lesson-authoring/verification/final/1180/1180-doodle-l2-teach-it-11-beat-3.png) · [L3 evidence](/Users/suneetjagdev/Documents/Codex/2026-10-08/swift-read-users-suneetjagdev-class-lab/outputs/lesson-authoring/verification/final/1180/1180-doodle-l3-tester-9-studio-done.png) · [L4 instruction](/Users/suneetjagdev/Documents/Codex/2026-10-08/swift-read-users-suneetjagdev-class-lab/outputs/lesson-authoring/verification/final/1180/1180-doodle-l4-which-way-up-7-beat-2.png) · [L5 story](/Users/suneetjagdev/Documents/Codex/2026-10-08/swift-read-users-suneetjagdev-class-lab/outputs/lesson-authoring/verification/final/1180/1180-doodle-l5-mixed-up-tray-6-beat-1.png) · [L5 actual comparison](/Users/suneetjagdev/Documents/Codex/2026-10-08/swift-read-users-suneetjagdev-class-lab/outputs/lesson-authoring/verification/final/1180/1180-doodle-l5-mixed-up-tray-9-studio-done.png).

All browser evidence comes from localhost-only isolated profiles, except the separately described visible-tab checks. The user's profile was not reset. These checks are not physical iPad Safari testing or measured classroom engagement. The 45-minute plans still need timing with real children and a teacher.

## Continue authoring

Use the five lessons as a progression reference, not five interchangeable templates. Read the central question and child-created evidence before designing the next lesson. Preserve the story, the learning/application distinction, native assessment and honest model outcomes. Run the contract checks and three complete browser passes after meaningful changes. No commit, push, PR or deployment was performed.


## Subsequent eight-lens bug bash — 9 October 2026

The follow-up audit corrected 22 interaction/content/diagram findings. Final verification: L2–L5 667 assertions at each of three landscape/desktop sizes; L1 558 across three sizes; targeted interactions 39; edge cases 7; unit tests 184; typecheck/build and all 63 lesson validations pass. See bug-bash-2026-10-09.md in the repository, or outputs/bug-bash/findings.md in the review workspace, for scope and limits. This supersedes earlier verification counts.
