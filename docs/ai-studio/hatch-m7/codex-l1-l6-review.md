# Hatch Module 7, Lessons 1–6: independent review and fixes

Branch `agent/hatch-m7-slice`, starting commit `ffe4f35f`. Review date: 2026-10-12. This is an offline product and teaching review, not a classroom pilot. Another author was editing L7–L9 in the same worktree, so the browser runs used an isolated copy and only narrow L1–L6 fixes were applied back.

## Closure checklist

- [x] Play a new learner through all six lessons, story to completion, on 1366×768 desktop and 1180×820 landscape tablet.
- [x] Exercise all 48 native quiz questions wrong then right, plus wrong/recovery paths in Studio.
- [x] Revisit saved work at 1024×768, 1180×820 and 900×700; inspect selection, feedback, before/after evidence, clipping and horizontal drift.
- [x] Check touch drawing and choices, keyboard controls, long-board scrolling, carry-forward, reload and no-match recovery.
- [x] Review story and recap art against each lesson's actual content, including the payoff scenes.
- [x] Fix the confirmed L1–L6 defects and add browser regressions for the L1 saved repair and L3 completion scroll.
- [x] Finish the post-fix straight-through browser rerun and final repository gates.
- [x] Recheck the enlarged L1 saved repair at 900×700 with the compact step strip.

The first full offline browser run ended `ALL MY HATCH PLAYS PASS`: 523 passing assertions and 193 screenshots in `/private/tmp/hatch-l1-l6-final-dev`. It included wrong-answer recovery, saved-board replay at three additional sizes, the no-match route, keyboard/touch checks and a fresh straight-through completion at desktop and landscape-tablet sizes. The post-fix rerun passed 471 assertions with 139 screenshots in `/private/tmp/hatch-l1-l6-postfix`. A final 900×700 L1 forward walk also passed, including the enlarged repair evidence and compact step strip; its screenshots are in `/private/tmp/hatch-l1-narrow-final`. I visually inspected the key saved, wrong-answer, quiz, recap and narrow-window states; the screenshot manifests are not marked as exhaustive human inspection. Temporary bottom-right XP/reward toasts are expected behavior, not a defect.

On the active worktree, TypeScript passed; `test:client` passed 257/257; `validate:lessons` accepted all 63 projects; the trainer proofs passed; and Vite built into an isolated output directory. The validator caught an em dash I had introduced in child-facing copy; I corrected it before the passing rerun. `git diff --check` passed. The browser used dummy local Supabase settings; no paid or production service was called.

## Confirmed defects fixed

| Lesson | Finding and change | Verification |
| --- | --- | --- |
| L1 | `Fix the Name` saved state hid the wrong teaching card and the check/control drawings. It now keeps all three beside the before/after answers. | Saved screenshot inspected; new browser assertion checks the corrected card. |
| L2 | `Find the Copy` saved state collapsed the duplicate pair and its effect into a short sentence. It now retains the duplicate evidence and before/after result. | Desktop and narrow-window saved screenshots inspected. |
| L3 | The completed two-version report inherited the scroll position from a long activity and opened midway down. The activity scroller now resets to the first line on the transition to saved work. | New browser assertion checks `scrollTop === 0`; completed screenshot inspected. |
| L3 | An illustrated closing beat used `l8-mapmaker.jpg`, a calendar scene from another lesson. It now uses `l3-tested.jpg`, Hatch beside a testing log. | Both images opened and checked against the beat's meaning. |
| L4 | `Check the Claim` lost its source/crop and before/after rows on revisit. The saved view now shows the misleading score and independent replacement. | Saved screenshot inspected at desktop and tablet. |
| L4 | A wrong provenance selection inherited a green focus border, making it look approved. Selection is neutral purple until feedback marks it. | Wrong-pick screenshot inspected. |
| L5 | `Find the Junk` hid the junk card, repaired check and unchanged control after saving. The evidence now remains visible. | Saved screenshot inspected at 900×700 and desktop. |
| L6 | `Fix the Dashboard` lost the unequal denominators and equal-group recheck after saving. Both result sets now remain visible. | Saved screenshot inspected at desktop and narrow sizes. |
| L6 | The final quiz assumed the child's own Hatch missed boxy robots, regardless of the child's actual score. It now names a prepared practice case. | All five final questions played wrong then right. |
| L6 | The dashboard's weak style differed from the earlier prepared case without saying these were separate cases. Both the teaching beat and activity now say this is another prepared case. | Content and saved dashboard screenshot inspected. |
| L6 | A teaching claim implied scores prove who is served well generally. It now says these scores describe the tested drawings, not everyone. | Copy checked against the displayed examples. |
| L4–L6 | Diagnose–repair–recheck activities were labelled `practice` instead of `debug`. Step metadata now reflects their actual learning role. | Rail and metadata checked in the browser. |
| Test harness | A mounted hidden board could make a viewport replay pass while LabConcepts was still in front. The runner now verifies the Lab tab is active before accepting the screenshot. | Fresh replay completed at all three sizes. |
| Test harness | A 900×700 mouse window uses the compact icon strip, but a narrow-only QA script assumed a desktop rail button. The temporary QA runner was corrected to use the board's visible Next. The product navigation already worked. | Final narrow L1 walk passed. |

The underlying lesson design has a coherent progression: label and teach a first model; curate examples; separate teaching from a fair test; use independent artists; change one thing to locate a fault; then compare outcomes by style with honest denominators. Each lesson has an unplugged step, a real debug action, a 3-question middle quiz, a 5-question final quiz and an illustrated recap. The Lab work changes saved state that later lessons use. I found no remaining contradiction in the L1–L6 worked examples after the corrections above.

## For the next author

Keep the shared authoring guide as the rule source: `docs/ai-studio/g1-2/authoring-guide.md`. The new durable rules from this pass are to preserve visible before/after evidence on saved views, reset long activity scroll when completion swaps the content, and inspect the actual story/recap image rather than trusting its filename or successful load. The browser runner now asserts the first two where possible. Keep historical comparisons tied to their model version; do not turn a familiar retest into a claim of improvement. Limit fairness conclusions to the people and drawings actually tested.

Claude can continue L7–L9 from the current shared worktree. Preserve the L1–L6 fixes in `HatchStage.tsx`, its CSS, the lesson JSON and `hatch-playtest.mjs`; these files also contain your later-lesson work, so do not replace them wholesale from an older checkout. Before declaring the module ready, run the entire L1–L9 playtest and the same repository gates on a stable tree, then inspect the later lessons' saved, wrong-answer and recap screens at desktop and landscape-tablet sizes. L10 is outside this review.

## Limits

The run uses Chromium and emulated touch with dummy Supabase settings, no classroom AI or image service. It does not verify cloud saves, physical iPad/Safari behavior, 45-minute pacing with children or learning retention. Screenshots are local QA artifacts; the production branch has not been deployed here. No commit, push or PR was made for this review.
