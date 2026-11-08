# ClassLab · Grade 1–2 AI lesson authoring guide

Version 1 · 2026-10-09 · source of truth for the Lesson 1 reference family.

## Purpose and scope

Create a sequence of 45-minute, teacher-facilitated lessons in which children build an AI that recognises their drawings and keep evidence of what confuses it. The source curriculum is Module 8, Teach the Machine, in Grades 1–2 (Little Champs). The goal is not AI vocabulary memorisation or a pretty click-through. A child should be able to show something they made, explain one mechanism, and support one claim with a result.

Read this guide before authoring or reviewing Lessons 1–10. Use `lesson-2-to-5-outlines.md` for the current L2–5 plan. Existing lesson JSON is implementation, not proof of a good learning design. The redesigned L1 is the visual/interaction reference; avoid copying its incidental hardcoded IDs.

## Lesson design contract

1. One central question, one new capability, one tangible outcome. State prior knowledge and the next lesson’s question. No collection of unrelated mini-games.
2. Plan 45 minutes including explaining, thinking, drawing, discussion, unplugged work and assessment. Treat this as a pacing hypothesis until tested in a classroom. Slow-drawer and fast-finisher paths are required; extra work cannot be necessary to understand the next lesson.
3. Keep step titles within the existing 23-character rail limit. Each step has 1–5 beats. A beat presents one meaningful idea or decision. Split logical steps when more are needed; do not hide ten pages inside one beat or interaction.
4. LabConcepts teaches: concrete example → explanation → worked example → invitation to try. Studio applies: draw, label, inspect, predict, test, repair, compare, make or explain evidence. The last teaching beat opens the corresponding Studio activity with the existing “Let’s try” control. Pure story, unplugged, quiz and recap steps do not need artificial Studio tasks.
5. Every lesson has one dedicated unplugged step and one dedicated debug step, in a useful place. Paid lessons are one teacher and one student on a video call: unplugged needs materials, actions that work over camera or a shared board, and a teacher debrief. Never assume a classmate or physical paper swap; offer a camera fallback when the drawing is hard to see. Debug needs an observable mistake, diagnosis, correction and a check—not just “choose the right definition”. A practice bug must be labelled practice and cannot secretly alter saved work.
6. Exactly two native LabConcepts quiz touchpoints: three questions around the middle; five immediately before What we learned. No Studio quiz and no “halfway check” title. Quiz beats count toward the five-beat limit.
7. Assess only ideas already taught. Use equally styled choices, plausible misconceptions, varied answer positions and helpful explanation after mistakes. An emoji or answer length must not identify the correct answer. Picture questions need pictures, not prose descriptions of pictures.
8. The ending follows an earned story payoff → central-question reflection → three illustrated capabilities with evidence → illustrated next question. Finish only at the end. Every ending includes real story artwork.

## Teaching and copy

- Child language names what the child can see and do. Introduce a term with a concrete example. No history dump, unexplained jargon or empty encouragement instead of teaching.
- Headers bold; explanations medium; selected meaningful terms emphasised. Keep body text readable at landscape iPad size with sidebar expanded. More depth means more well-sequenced beats, not more simultaneous text.
- Concy is an adjunct mentor, separate from the AI machine. All current and new Concy lines are at most seven words—including error, completion and fallback states. Keep them in the existing bottom band. Do not repeat that sentence on the canvas. Do not invent a line for every beat.
- Explain this implementation honestly: labelled drawings teach this picture classifier; test-pad guesses do not retrain it; Teach creates an updated model from the teaching collection. Avoid “it is tired”, “it knows everything”, “it is alive”, or success guaranteed by more examples.
- Counts such as four cards per class are this activity’s scaffold, not universal training requirements.
- Prediction is a hypothesis, not a correct/incorrect fact before a trial. The child’s judgment compares the returned name with the drawing, not merely with their prediction.
- Evidence language is bounded: “these four matched”, “matched this time”, “this may help”. Do not generalise a sample into “always”, “never” or “fixed forever”.

## Story and artwork

The Expo is the narrative spine. Each story moment changes the situation: an invitation, a visitor’s challenge, an investigation, an earned payoff, a new question. Artwork must communicate that change. Concy is a coral/rose sprite; the pale wooden picture machine is a separate, faceless tool. Consult `scripts/art-refs/concy.jpg` and `scripts/lib/doodle-art-sheets.ts`.

Use native full-bleed image beats with only one or two short lines. Set the established full-canvas layout option. If explanation needs diagrams, several sentences, cards or decisions, use the next beat on the clean learning canvas. Never wash a beautiful scene into a barely visible background beneath dense content. Do not use unrelated historical asset names as evidence of scene meaning: open the actual image.

Inspect existing artwork first. Use image generation for genuine gaps, not a mass replacement of good artwork. One asset brief records: narrative purpose, characters, composition/crop, character reference, file destination, any text to avoid, and acceptance checks. Inspect the generated image before using it. Native HTML/SVG is preferable for precise instructional diagrams; do not generate a bitmap of quiz text.

The repo Fal pipeline is `scripts/generate-doodle-lesson-art.ts` with Concy reference and `fal-ai/nano-banana-pro/edit`. Its comment’s approximate price is historical, not a current quote. It has no staging switch at this writing, so do not run it blindly against production env files. Built-in image generation is available. Provider calls and local artwork are separate from classroom AI endpoints and production data; never launch the app against production to make lesson assets.

## Layout and interaction

Preserve ClassLab’s shell, tokens, tabs, rounded Concy avatar and bottom navigation. No new saved-work/practice strips, whole-canvas cards or separate design system. Prompt and progress are centred together at the top; the activity uses the space beneath. Buttons must explain actions. Empty states, wrong answers and completed states belong to the same composition.

### Lesson 1 visible-run correction — 2026-11-05

Teach the mechanism before an application. A Learn beat needs a worked visual and a sentence explaining what changes; a child should be able to say why the following puzzle exists. Do not make every Learn beat a Studio task or repeatedly ask the same name-and-fit question with different drawings. A later puzzle needs a different thinking move, such as comparing two actual results or repairing a mistaken check.

Within a puzzle, keep one stable reading order: question, short instruction if needed, dominant drawing, consistent choice cards, then the action in the fixed bottom tray. Show progress dots below the question for a multi-round puzzle. Put feedback in the existing narrow feedback strip, never beside the choices or below the viewport. Use the same choice shape for predictions and human checks, while making clear that only native Quiz grades answers. Test all substates, not only the first card.

For story art, inspect full-size frames at the real board ratio. Keep the complete characters and objects in view; use a sharp contained scene over a decorative extension if a full-cover crop would cut them off. The first story image needs an actual visible introduction, and an unplugged scene can carry its short action sequence as an overlay. Place the subtitle before the teaching image and any reveal after it. A full browser run, including teacher facilitation, decides whether the screen teaches; passing JSON and code checks alone does not.

Use a demonstrated interaction cue matching the actual input. If children tap a picture and then a tray, show that. Do not animate drag-and-drop unless dragging works. Support touch, visible keyboard focus and adequate target sizes. Motion should teach or signal; respect reduced motion without freezing required learning behaviour.

Target desktop and **iPad landscape only**: 1366×768, 1024×768, 1180×820. Include expanded and collapsed lesson sidebar. Size against the active canvas, not the whole browser width. Inspect real screenshots for cramped graphics, dead space, heavy text, missing hierarchy, clipped choices and navigation overlap.

### Title and contrast checks (2026-10-09)

The fixed title/navigation strip owns the step title. A canvas heading must introduce the current beat's question, instruction or idea; do not repeat the strip title. Audit the rendered heading, because custom diagrams may supply their own heading independently of the lesson JSON. Apply this rule across all reference lessons, not just the reported screenshot.

Full-canvas diagrams must set their foreground colour explicitly using the established ink token. Inherited diagram colours can turn otherwise correct headings and labels pale. Verify readable contrast and the real screenshot at both landscape tablet sizes. Keep explanatory text lighter in weight than headings.

## Evidence and state

- Use real ledger card/model/trial IDs for personal results. Never show a fictional row as the child’s work.
- When a lesson adds teaching examples to an existing or explicitly borrowed model, preserve that model’s teaching collection and labels in the updated dataset; exclude held-out tests. Opt into this continuation behaviour explicitly, rather than changing every Teach activity.
- Teaching and test examples must remain distinct. Do not teach a held-out comparison card to manufacture improvement.
- Do not claim automated novelty or orientation detection when the implementation only asks the child to confirm. Label that human check honestly.
- Before/after comparisons preserve the same test card identities and record model versions. Include a previously successful control. Report partial improvement, no change and regression.
- A fallback uses Concy’s clearly named practice AI or example. Never call it the child’s AI or silently create a failure. All-matching and empty-Tricky-List paths must still offer meaningful learning.
- Completion means the child did the intended thinking/action, not merely opened a screen. Inspect correct, wrong, incomplete and repeated paths.
- Saved work remains saved. Replay uses temporary state, does not overwrite evidence, retrain the saved model or award XP again. Do not delete localStorage to test the user’s actual profile.
- Stable task IDs, old completed IDs and carried models require migration/replay checks. Catalog counts refer to current tasks, not every retained ID.

## Workflow and release gate

1. Inspect current source and user decisions. Confirm branch/worktree and safe local server. Read repository instructions.
2. Write an outline per lesson: central question, prerequisites, exact step times and beats, Studio actions, observable evidence, eight actual questions, story image purposes, branch behaviour and implementation map.
3. Pressure-test each outline three times, recording concrete objections and revisions:
   - learning: prerequisites, accuracy, distinct new capability, supported conclusions;
   - classroom: 6–8-year-old comprehension, teacher facilitation, touch interaction, time, errors, different paces;
   - engineering: existing engines, missing capabilities, durable state, safety, failure branches, executable verification.
4. Clear the **outline** only when objections have a concrete resolution. This is permission to implement, not proof that the lesson works. Open engine work remains a release blocker.
5. Implement one coherent vertical slice, inspect it, then expand. Reuse engines and schema-driven content. Do not paste lesson-specific conditions into large components where explicit configuration would work.
6. Play each finished lesson end-to-end three times in fresh isolated profiles: normal path, errors/recovery, replay/carry-forward. Use desktop and both landscape sizes, visual evidence per beat and activity, runtime errors and network checks. When the user asks to watch, use their actual visible tab and describe independent automation separately.
7. Run `pnpm typecheck`, `pnpm build`, `pnpm validate:lessons`, relevant behavioural tests and the new reference-contract checker. Do not weaken a failing gate just to get green.
8. Record passed checks, screenshot locations, bugs fixed and unresolved limits. Do not say “no bugs” or “amazing for kids” based on viewport automation alone. Classroom engagement and physical iPad Safari remain separate evidence.

## Keep this guide alive

Record an explicit user decision as a rule here, with date and rationale if it changes the contract. Put incident-specific examples and old verification logs in the handoff/review documents. Keep the skill short and point it here. A skill is a workflow entry point; this guide and executable checks are the durable memory.


## Eight-lens review and response-state contract

Use `bug-bash-lenses.md` for the child, teacher, learning designer, subject reviewer, visual designer, storyteller, parent and sceptical tester perspectives. Review each teaching → action → response → evidence chain. A working completion gate is insufficient.

- Use the shared ActivityChoice for comparable choices. Keep the selected answer visible after acceptance, including disabled state; distinguish pending, wrong and correct with text/icon as well as colour. Test keyboard and touch.
- Changing the record, hypothesis or question must clear stale reasoning, answer feedback and the current completion gate. Do not remove saved learning evidence or award XP twice.
- Put a picture inside its hit target when the instruction says to tap the picture. Alt text describes the actual drawing, even when a deliberately incorrect name is part of the puzzle.
- Feedback explains the chosen misconception. After a repair, update both the diagram and its accompanying explanation.
- A completed or reopened activity must still show the evidence the child inspected: the changed drawing, before/after results, and an honest claim. Do not replace a working board with a lone success sentence and an empty canvas. Selected-row emphasis is neutral until the choice is checked; a wrong choice must never gain a green success border.
- When a newer model makes an earlier journal or report historical, keep its original drawings, run, version, reasoning and limits inspectable while inviting a new check. A historical score alone is not the saved artefact. Attribute a quote to a visitor or partner only if their words were actually captured; otherwise state the observed test result and its source without inventing speech. A capstone observation should name a specific checked case when one exists, rather than repeat only the total score.
- A fixed quiz or recap may describe a prepared case, but must not assert that the child's own model had that case's result. State-dependent claims come from the saved run. Mark genuine diagnose → repair → recheck steps as Debug in lesson metadata so the visible step map matches the learning design.
- Inspect the examples used by the active model, not merely the currently editable trays. Keep uncertainty separate from mismatch and neither. Allow unchanged/all-correct comparisons.
- A choice must affect the ensuing activity or be explicitly described as a prediction/focus. Do not imply the child designed a test when they will run a fixed pack.
- Check every diagram against its text: count, orientation, width, labels and outcome. Four actions require four depicted actions.
- Preserve story images and illustrated recaps. Keep timing claims separate from fast automated traversal; physical-device and classroom validation must be reported independently.
- Capture initial, wrong, corrected and completed states. State which passes used an isolated browser and which used the user's visible tab. Never declare bug-free solely because assertions passed.

Evidence and closed examples: `bug-bash-2026-10-09.md`.


## Learning purpose outranks inherited content — 2026-10-09

The user explicitly authorizes replacing inherited Claude-authored content when a better learning sequence requires it. Apply this to the whole module, including the Lesson 1 reference: existing code is a reusable mechanism, not proof of a sound lesson. Preserve saved evidence and interfaces where necessary, not an activity with no defensible teaching purpose.

During each lesson pass, state what children should understand before an action and what their action demonstrates. Check four distinctions explicitly: prediction versus control; familiar repair check versus fresh test; AI classification versus code-event test; independent guest drawing versus copying a teaching example. Do not promise a failure, fix or perfect result merely because the story needs one.

A shared component must derive shape names, roles and feedback from its actual input. A triangle-only activity reused with a circle-containing guest pack is a concrete regression case. A functional test must check semantic content as well as buttons and completion.

Record each newly demonstrated gap in the lesson handoff and update this guide during the work. Update the skill entrypoints when the workflow changes; keep both entrypoints aligned and add executable regression coverage where meaningful.


## Mixed-stage and evidence regressions — Lessons 6–9, 2026-10-09

- Focus mode can collapse a navigation list, never the interactive world needed to run the current activity. Verify the real stage at a teaching-to-Blockly transition, including landscape tablet.
- Validate known-picture judgments on every attempt. A warning must not become permission to accept a known wrong answer on the second tap. A correct known answer cannot count as a caught mistake, and a known in-group picture cannot count as Neither. Unknown freehand drawings still depend on human judgment; do not invent ground truth for them.
- A missing model needs an explicit, named practice-model recovery. Persist prepared ownership and name it in feedback; never silently call Concy’s model the child’s own.
- A repaired familiar picture is a repair check, not a fresh generalisation test. Retain that distinction in the actual activity result and the recap. An empty repair/discovery list has a meaningful honest path, not invented mistakes or automatic perfect-score claims.
- Completion tests must wait for the visible state change and debounced saved record. World-event tests wait for listening and the full busy-to-idle cycle, not a fixed short delay. Do not “fix” correct product behaviour to satisfy a test that reads too early.
- A fresh file/card ID alone is not proof of novel content. Check source identity or pixel identity where the engine provides it. Equal before/after totals can hide changed individual outcomes; inspect per-item evidence.

Verification and limitations: `lesson-6-to-9-completion-2026-10-09.md`.


## Story framing must follow the active canvas

A loaded image and a non-overflowing image element do not prove that the scene is visible: `cover` can crop a critical card or character. In activity-layout story beats preserve the complete sharp image; when proportions differ, use a decorative scene-colour extension rather than stretching the image or zooming into it. Dense teaching remains on a separate beat. Verify narrow desktop windows as well as landscape iPad and large desktop, with navigation open and closed. Inspect the actual visible subjects, not only element bounds. A modal navigation overlay covering the canvas is different from destructive image cropping. Do not assume production fixes local CSS. This rule came from the user's Lesson 6 resize screenshots; the subsequent six-size framing check passed 48 assertions.


## Revised work must gate every forward control

Keep historical credit separate from current activity validity. After a child deselects required evidence, changes a confirmed collection, or revises an answer, the activity CTA and sidebar CTA must agree about whether the current work is complete. Propagate live validity through the stage wrapper; a persisted win or a cached imperative result is insufficient. Preserve earned XP and saved history. Test the expanded desktop sidebar explicitly: a collapsed tablet rail can hide this defect. In the fresh audit, Lesson 9 deselection correctly removed the local CTA but retained the sidebar Next; the desktop regression exposed it.

For visual evidence, wait for onboarding overlays to close before capturing the first teaching beat. A screenshot of the closing story modal is not evidence of the teaching canvas underneath it.


## Final audit refinements — 2026-10-09

- Recaps must preserve the learner’s recorded judgment. Display the AI answer separately from Matched, Did not match, Neither, Not sure or No answer. Do not replace completed human checks with a generic “check again.” Inspect both matching and non-matching recap records at tablet and desktop widths.
- Quiz questions must be narrow enough to have one defensible answer. Repeating a saved test can be useful, so ask which test explores a *new drawing*, rather than implying every retest is useless.
- A new drawing tests the updated model on another picture. Claim improvement only when the same picture was compared fairly before and after; a fresh result alone does not supply that baseline.
- Treat the user-approved temporary bottom-right reward notifications as expected behavior. Capture settled screens as well as transient states, but do not redesign rewards because rapid automation stacks them.
- Screenshot tests must wait for image decoding and the relevant entry/exit transition. A passing geometry assertion behind an onboarding overlay does not provide a usable visual review artifact. Inspect the resulting image.
- Audit closure must reconcile the visible checklist with actual evidence. Separate isolated automated traversal, screenshots visually inspected, live-tab interaction and untested physical/classroom conditions. Never claim that isolated execution moved the user’s tab.

The fresh final audit closed four product/content findings: stale sidebar validity, lost recap judgments, an overbroad test question and an unsupported improvement implication. See the final audit report and logs for local verification; these are not production or classroom certification.

### Cross-lesson revisits and comparison evidence (2026-10-12)

Observed in the Grades 3–5 Hatch review: teaching the full owned collection while validating a lesson-filtered subset deadlocked revisited earlier lessons. Keep historical credit separate from current work; the Teach snapshot and validity check must describe the same collection, including later cards already present when revisiting. Test L1 → L2 → edit/Teach in L1 and retain all later drawings.

Comparison completion must reference the assessed model, frozen test set and exact comparison runs. Retraining cannot reuse an old control judgment or fresh-check result as evidence for the new version. Preserve those results as history; a reused test after tuning is a repair check. Provide an honest path when no item matched in both runs, without inventing a successful control.

Persistent navigation must occupy layout space outside the activity scroller. Check the bottommost action after scrolling and keyboard focus at landscape-tablet height; do not infer visibility from an element existing in the DOM.

When a long activity turns into a saved result, reset its own scroll area to the top so the learner sees the start of the evidence, not a clipped continuation. Verify this after finishing from the bottom of the activity; a direct visit to an already saved result will not catch the transition bug.

Audit every story and recap image by looking at the image itself, not just checking that the file loads. Confirm its characters, place and implied outcome match that lesson's beat. A future lesson's attractive image can still be the wrong scene; decorative tallies must not pretend to be the learner's exact result.

### A reused diagram must agree with its beat (2026-10-13)

The Grades 3–5 Hatch release review found about 70 teaching beats whose coded diagram was a stock picture reused from another beat: "a round robot was named Rocket" over a rocket named Rocket; "boxy 2 of 4, round 4 of 4" over a 4-of-6 row; "add an Other tray" over three bins; "a fridge" drawn as an ice cube. Each slide validated, rendered and read well alone. The contradiction only showed when the words and the picture were compared.

- A diagram may be reused only when it agrees with THIS beat's specific claim: the input, the examples and their names, every count, the labels, the result, and the number of bins or trays. A generic picture under a specific sentence teaches the generic picture.
- Prefer one parametric picture (input, stored examples, closest, answer, caption) over a gallery of stock ones, so each beat states its own case. In the Hatch kit see `NearestCase`, `VersionTable` and `StyleScores` in `components/concepts/HatchDiagrams.tsx`.
- Review words and picture side by side for every beat, at desktop and landscape-tablet card widths: the beat's term, text, points and `say` next to the rendered card (`/preview-beats.html?lesson=…` renders every beat in the production frame). A beat with both `image` and `explainer.diagram` shows only the image; do not count its diagram as reviewed.
- SVG text does not wrap. Wrap saved, child-chosen text to the card and let the picture grow; never truncate evidence with "…". The forward playtest now fails any picture text outside its viewBox.
- Recap and parent lines read saved FIELDS (who tested, which version, which run), never the wording of another saved sentence. "Starts with Solo" misread "In solo practice…" as a partner's test.
- A prepared practice tray is never "fresh", whatever the step calls it. Use one label for the board title, the run caption, the saved report, the recap and the parent line. A rerun of drawings that guided a change stays a repair check in every record that mentions it.
- A quiz may only assess what the lesson has already taught at that point. Check the question against the beats before it, not against the whole lesson.
- Rewriting a shipped question (its text, options or key) under the same step id needs a new step `revision` (a later dated string) and a matching `teacherKey`. Saved picks are stored by question position, so without one a returning child's old pick is replayed onto the new options. On L8 the old key, option 3, showed as a wrong answer under "3 correct". Retest with a learner who answered the old version, not only a fresh one.
