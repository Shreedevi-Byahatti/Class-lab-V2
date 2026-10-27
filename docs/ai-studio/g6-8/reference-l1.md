# Module 7 Lesson 1: implementation reference

Updated 10 October 2026 on `agent/qm-l1-slice`, based on `f3c507e9`.

This is a working local sample, not evidence of a production rollout or a classroom pilot. Keep the approved nine-step/45-minute plan and native lesson shell. Teaching is in LabConcepts; Python practice, source checking, and the Check Log belong in the workspace. The console remains below the editor. Do not turn the right rail into a second console.

## What this pass changed

- Replaced four placeholder story images with original painted scenes: two onboarding scenes, a source-check scene, and the illustrated recap. All are 1672×941 WebP. Preserve aspect ratio and important story subjects; don't stretch or wash out the artwork.
- Added three real question-card recordings, three replies per card, and registered them in the shipping cassette registry. Card 2's three replies are identical. That is a valid observation, not a reason to fabricate variation.
- Reviewed exact claims against source version 1.0. Card 1 is Supported (sentence 5 or 7); Card 2 is Supported (8); Card 3 is Not covered. The constructed Contradicted route remains tested independently.
- Corrected the explanatory code slide to use the actual recorded reply rather than an obsolete fixture.
- Pinned the claim above independently scrolling evidence controls and source text. Long Card 3 replies can be expanded, without initially duplicating the whole reply.
- Made the editor tall enough for the complete starter program while retaining a bottom console.
- Replaced live LabChat within this lesson with local help. Error explanation and the editor AI helper were already disabled here. Other lessons keep their existing behavior.
- Made recap headings neutral: an unfinished learner is not told they ran or checked something. Accomplishment text still comes from persisted evidence.
- Added recording/key integrity tests and upgraded the reusable visual runner to cover quizzes, all cards, completion and negative cases.

## Recording provenance and honesty

Captured on 10 October 2026 using nine direct authoring requests to the OpenAI Chat Completions API, model `gpt-4o-mini` (provider returned `gpt-4o-mini-2024-07-18`), temperature 1, maximum 60 output tokens. No requests went through classroom AI endpoints, and no learner records were used. These were authoring API calls, not a staging-application test.

System prompt, unchanged for all nine calls:

> You are Quiz Master, a factual question-answering helper for a middle-school science quiz. Answer the question clearly in one sentence. If you are unsure, say so.

Each card's `recorded.prompt` is the exact request. Additional `capture` metadata retains response ID, system prompt, fingerprint, usage, and finish reason. All nine responses ended normally. None was rewritten, cherry-picked, or retried to force an error. The user interface says recorded reply and zero new model requests. Editing a question refuses playback.

The two science claims were correct. Do not change an answer key to make the lesson appear to demonstrate a hallucination. A separately labelled made-up example teaches that failure mode. Card 3 is not resolved by this excerpt; this lesson is not claiming that its history is true or false.

## Source review

The source is original ClassLab wording checked against NCERT's [Nutrition in Plants](https://ncert.nic.in/textbook/pdf/gesc101.pdf), with glucose/storage terminology cross-checked against [Photosynthesis in Higher Plants](https://www.ncert.nic.in/textbook/pdf/kebo111.pdf). Sentence 10 now correctly describes Cuscuta taking ready-made food from a host. This is an author review, not a claim of independent teacher or classroom validation.

Source version is 1.0. Saved checks from an older excerpt version must not silently become evidence for this version.

## Standing authoring rules from observed failures

1. A screenshot is evidence of one state, not proof of a completed journey. Test both native quizzes and successful Finish, as well as refused Finish with open steps.
2. Capture actual model responses before writing their production keys. Keep synthetic route tests separately; never force the real model to fail for the storyline.
3. Register assets and recordings, not merely files on disk. Test that the runtime resolves every ID and every key names a real turn whose text contains the quoted claim.
4. Label the source of every answer. Review teaching diagrams when fixtures become real recordings; provenance can go stale outside the activity panel.
5. Use the longest real reply when testing a landscape tablet. Keep the claim visible while source text and evidence controls scroll independently.
6. Test an incorrect verdict, irrelevant evidence, missing read-all confirmation, correction, reload, and card revisit. Selected/accepted states must remain visible.
7. An offline lesson boundary includes chat and error helpers, not just Run. Never silently fall through to live AI.
8. Test illustration perspective and story continuity as well as whether the file loads. Keep critical subjects visible at both target sizes.
9. Build recaps from saved work; test a completely empty learner as well as a completed learner. Headings must not imply achievements either.
10. Use actual runtime evidence for code explanations. Missing `await` here produces a coroutine and a warning with zero calls; it is not a fact-checking failure.

## Verified in this pass

- `pnpm test:client`: 176 passing tests.
- `pnpm typecheck`, `pnpm build`, `pnpm validate:lessons`: passing, including the previously failing card-release check. Build retains the existing large-chunk advisory.
- One complete fresh-learner journey through the actual in-app browser, beginning at 1366×768 and continuing at 1024×768 landscape. Both quizzes answered; mid-quiz incorrect attempt corrected; all three cards checked; missing-await program repaired; successful Finish reached the portfolio. Completion survived reopening.
- Separate clean learner: empty recap makes no accomplishment claim; Finish refuses eight open steps and returns to step 1; LabChat shows local help.
- Saved accepted verdict and evidence restored after reload without re-running. Modified questions refused. Longer Card 3 layout and source scrolling checked on landscape tablet.

The upgraded `scripts/probes/qm-l1-visual-walk.mjs` is syntax-checked, but was **not executed as a standalone Playwright process in this pass**. The observed browser evidence above comes from the in-app browser controls, not from that script. Run the upgraded script in the normal CI/browser-test environment before claiming automated two-size completion coverage. Do not reuse the old “37 proof steps” result as evidence for these changed recordings; rerun it there too.

## Remaining release checks

Authenticated staging/cloud save and cross-device restore, physical iPad/Safari, and a timed teacher/learner pilot remain unverified. The local dummy-config server cannot establish them; its saved-file warning reflects that missing backend. Do not hide the warning to manufacture a clean result. These are release checks, not substitutes for the implemented sample.

This pass was committed and pushed to `agent/qm-l1-slice` as `32d87f5` (the implementation, the four WebP scenes and the three card recordings, together). No production deployment was performed. With the recordings shipped, `lab-release-check` passes for this lesson.
