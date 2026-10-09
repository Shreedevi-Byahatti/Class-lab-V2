# Lessons 6–9: implementation and verification

9 October 2026. Local worktree `blip-l6-l9`, branch `agent/ttm-redesign`. Uncommitted work; nothing pushed or deployed. Lesson 10 is unchanged and out of scope.

## Outcome

Lessons 6–9 are implemented to the redesigned module contract and complete end to end in three isolated browser runs. Every lesson has a 45-minute authored plan, at most five beats per step, dedicated unplugged/debug steps, a native three-question middle quiz and five-question final quiz immediately before an illustrated recap. Existing Concy story artwork appears in onboarding, narrative beats and endings. No image-generation service was needed for these scenes.

| Lesson | New capability | Applied work |
|---|---|---|
| 6 — The Sneaky Wrong Card | Check teaching names and distinguish an untidy drawing from a wrong label | Repair a clearly labelled practice collection, inspect the real collection, save its audit and try fresh drawings |
| 7 — You Are the Boss | Distinguish an out-of-group picture from uncertainty and judge a forced two-group answer | Check cloud, zigzag and star drawings; preserve real results and explain the human decision |
| 8 — Make It Do Something | Distinguish an AI guess, a human check and a program event | Choose two world/action responses, build the real Blockly rules, test code, then draw/check/run or stop the event |
| 9 — A Friend’s Turn | Use guest evidence, repair from a clue and separate familiar rechecks from fresh tests | Check Sam’s drawings, teach from an actual saved problem if present, test fresh drawings and select a real discovery |

## Important corrections

- Shared guest-card UI now derives Circle/Triangle names from each actual card; triangle-only labels no longer leak into a mixed guest pack.
- The sneaky-card repair is phased: inspect, move, teach and retest. Moving a card alone does not count as reteaching.
- Collection checks retain answer feedback and use an explicit Next picture action. Their recap reports actual checked/moved/excluded counts; no change is a valid result.
- Teaching after an audit/guest repair preserves the active dataset and its labels instead of dropping prepared baseline examples.
- The world-plan activity saves the child’s actual choices and uses an isolated ledger when replayed.
- A focus-mode step list no longer replaces the live world stage during Blockly activities.
- Known-card wrong judgments are rejected repeatedly. A second tap cannot bypass the warning; known correct cards cannot be counted as caught mistakes or Neither.
- The live world offers explicit practice-AI recovery when no model exists and identifies prepared ownership in answer feedback.
- Guest repair results describe a familiar-picture recheck. A separate step performs fresh tests; no universal improvement is claimed.
- No-repair and empty-discovery paths require an honest explanation rather than invented errors or a perfect-score claim.
- Deselecting a discovery clears the local completion control. Selection remains visibly highlighted.
- Recaps use actual audit, world-plan and selected-discovery evidence rather than stock success claims.

## Verification

| Check | Result |
|---|---|
| L6 → L9, desktop 1366×768 | 625 assertions passed |
| L6 → L9, landscape tablet 1024×768 | 625 assertions passed |
| L6 → L9, landscape tablet 1180×820 | 625 assertions passed |
| L2 → L5 shared-component regression, 1024×768 | 667 assertions passed |
| L1 regression, all three sizes | 558 assertions passed |
| L9 no-repair and empty-discovery branches | 6 assertions passed |
| L8 no-model recovery | 3 assertions passed |
| Unit suite, including repeated known-picture checks | 186 tests passed |
| Typecheck and production build | Passed; Vite reports bundle-size warnings |
| Full content validation | All 63 projects valid |
| Authoring contract | L1–9 passed; nine deliberately broken self-test fixtures rejected |
| Whitespace/diff check | Passed |

Browser runs exercised onboarding, every teaching beat, native quizzes with wrong/correct responses, Studio completion, relevant replay preservation, real mouse drawing and real pointer connections between Blockly blocks. Requests outside the local preview origin were blocked. No actual user profile was reset.

Screenshots were captured throughout. Selected teaching, story, repair, audit, world and recap screenshots were visually inspected. Rapid automation can stack transient XP notifications in screenshots; those are click-through and expire after the last notification. Do not mistake assertion coverage for a manual inspection of every pixel in every captured image.

The visible in-app tab was used for a shorter Lesson 6 story/teaching walkthrough. The three complete passes above ran in isolated browser profiles, **not** in that visible tab.

## Retrospective review of L1–5

Rechecked the existing distinction between prediction and control, teaching and test examples, actual results and practice records, and illustrated story versus teaching content. The L4 engine’s reuse with L9 supplied a concrete semantic regression: card labels had to derive from the real input. The shared fix was followed by the L2–5 and L1 regressions above. Existing lessons were treated as reviewable references; no additional wholesale rewrite was justified by this pass.

## Limits and remaining scope

The user subsequently identified excessive story-image cropping while resizing the desktop window. This was a real gap in the original three-size review; the framing correction and expanded checks below address it. No unresolved blocker remains in the documented flows. This is not a guarantee of zero bugs. Physical iPad use, real classroom timing, teacher delivery and student learning outcomes were not tested; 45 minutes is an authored pacing hypothesis. L10/capstone, production deployment and higher-grade implementation remain outside this completion record.

The Claude understanding trial is separate: revision 2 passed at 18/20, with two small corrections and engine assumptions to carry into a bounded higher-grade implementation slice. That trial does not certify a built higher-grade lesson.

## Reusable handoff

Updated the canonical authoring guide, both authoring-skill entrypoints and the portable Claude kit. Preserve these distinctions when extending the module: independent test versus familiar repair, chosen action versus prediction, code-event test versus AI test, and a human guest’s own drawing versus copying a teaching example.


## Additional image-framing correction

The shared story renderer used `object-fit: cover`, which cropped different parts of the image as the active canvas changed shape. Production would have inherited that behaviour. Activity-layout story beats now preserve the complete, undistorted artwork with `contain`; a blurred, scene-coloured decorative backdrop fills unmatched proportions. The foreground art stays sharp. The fix applies through the shared renderer across the redesigned lessons, not only the pictured Lesson 6 beat. Traditional non-activity slides retain their existing rendering.

Verified 740×820 and 920×820 narrow desktop windows, 1024×768 and 1180×820 landscape tablets, 1366×768 and 1920×1080 desktop sizes, each with initial and toggled navigation: 48 geometry checks passed. Visually inspected narrow, desktop and tablet screenshots and the user's visible tab. A slide-out navigation overlay intentionally obscures part of the canvas while open; it does not recrop the artwork. Captured onboarding at each size too; its separate fixed-proportion frame was unchanged.

This check followed the complete lesson passes above. It tests framing rather than replaying all learning interactions again. Typecheck and build were rerun after the renderer change. Local only; not deployed to production.
