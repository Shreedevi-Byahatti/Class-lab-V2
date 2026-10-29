# Adapting the ClassLab authoring approach to higher grades

This is a transfer guide, not a higher-grade curriculum. The Grade 1–2 Teach the Machine work supplied the observed failures and reference implementation. Do not infer higher-grade learning goals from those lesson titles.

## Start with the target curriculum

Read the actual target grade/module curriculum, prerequisite modules and existing lesson source. State the intended age/grade, class duration, central question, new capability and the artefact or explanation that will demonstrate it. Identify missing inputs explicitly. Existing Claude-authored content and the G1–2 reference can both be changed when the learning purpose requires it.

## Preserve these product and quality decisions

- LabConcepts teaches; Studio applies. Explain the concept, model it, then ask the learner to use it. A successful click sequence alone is not a learning outcome.
- Keep the established shell, navigation, typography and interaction language. The fixed title strip owns the step title; canvas headings express the current idea or instruction.
- Maximum five beats per step. Create another logical step for more teaching rather than compressing or hiding it.
- A dedicated unplugged activity and a dedicated debug step in every lesson. Each has a purpose, actions and debrief. Debug means diagnose, repair and check an observable fault.
- Two native LabConcepts quiz touchpoints: three questions near the middle and five immediately before the final recap. Plausible misconceptions, equal visual treatment, helpful feedback and no answer giveaways.
- Mandatory illustrated onboarding and meaningful story integration. Use a full-bleed scene with one or two short lines; put dense teaching on the following clean beat. Inspect the actual picture and rendered crop. Do not fade out the story to accommodate excessive text.
- Brief adjunct mentor dialogue, at most seven words. Do not repeat it on the canvas. Headers bold, explanations lighter, important phrases selectively emphasised.
- Centre the current prompt/progress, leave the lower canvas for the work. Tablet checks use landscape; preserve desktop clarity. Use the target project's actual supported viewport contract.
- Retain visible selected, incorrect and accepted states. Picture instructions point to actual picture hit targets. Touch, keyboard, retry and changed-evidence states need testing.
- Keep results honest. Real evidence must come from actual learner work. Clearly identify prepared examples and simulations. Never force an error, fabricate improvement or imply that a tested example proves universal success.
- A choice changes the ensuing activity or is explicitly a prediction/reflection/focus. Do not present fake control.
- Preserve saved work, stable identifiers and rewards on revisits/replay. Never clear a real user's progress to simplify testing.

## Adapt these to the grade and subject

- Reading level, vocabulary, abstraction, worked-example depth and independent work. Older learners can handle more sophisticated reasoning; that does not justify more simultaneous clutter.
- Class duration and the time needed to create meaningful work. Forty-five minutes is the current G1–2 plan, not evidence that every target module requires it.
- Story characters and setting. The Expo and Concy belong to the reference module; use the target module's narrative and established art direction.
- Subject-specific truth checks and engines. Nearest-example classification, Circle/Triangle groups, model versions and held-out drawing IDs are AI-module details, not rules for every subject.
- Assessment complexity. Increase transfer, explanation, investigation and independence; do not merely lengthen questions or substitute older vocabulary.
- The actual target curriculum. Confirm intended outcomes before adding advanced topics, new tools or a different module scope.

## Use the eight review lenses

Read `g1-2/bug-bash-lenses.md`. For each step inspect:

1. Learner: what is my job, what changed, and what can I do after an error?
2. Teacher: what do I explain/model/ask, and what evidence should I notice?
3. Learning designer: is the prerequisite taught and does the action practise the intended idea?
4. Subject reviewer: are claims, examples, diagrams and assessment keys correct?
5. Visual/interaction designer: does hierarchy work at the active canvas size, including completed and wrong states?
6. Story/art director: does the scene move the story, and does it match the teaching?
7. Parent: what can the learner now show or explain beyond earning a reward?
8. Sceptical tester/future author: what breaks on retries, changed inputs, revisits, fallback or carry-forward?

## Author and verify

1. Write the target lesson outline: central question, prerequisites, exact steps/beats, time allocation, Studio application, observable outcome, every quiz question and story asset purpose.
2. Pressure-test three times: subject/learning truth, classroom experience, implementation/state. Record objections and revisions; do not just stamp three passes.
3. Implement a coherent slice and inspect it visually. Reuse engines when they fit; replace inherited content when they do not.
4. Play complete normal, wrong/recovery and replay/carry paths at supported sizes. Distinguish visible-tab work from isolated automated browsers. Inspect screenshots and semantic correctness, not merely DOM presence or completion gates.
5. Run the repository's typecheck, build, content validation and relevant behavioural tests. The G1–2 contract checker is a useful reference, but it hardcodes that module's duration and structure; adapt scope honestly rather than claiming it certifies another curriculum.
6. Record exactly what passed, what changed, current blockers and evidence limits. Browser success is not physical-device or classroom validation.

## Improve the kit while using it

For a newly demonstrated gap, record: observed failure → reusable rule → implementation correction → verification. Add it to the appropriate canonical guide. Update the skill only for workflow/routing changes, and add a behavioural regression when meaningful. Do not turn an untested suspicion into a universal rule. Keep Grade 1–2 exceptions out of higher-grade requirements unless the user explicitly makes them product-wide.

## Reference status

Lessons 1–5 passed the recorded eight-lens bug bash before this expansion; see `g1-2/bug-bash-2026-10-09.md`. This is a tested reference, not an untouchable design. Lessons 6–9 are now implemented and completed three isolated browser passes at desktop and landscape-tablet sizes; see `g1-2/lesson-6-to-9-completion-2026-10-09.md` for exact checks and limits. This is not physical-device or classroom validation. Lesson 10/capstone remains out of scope.
