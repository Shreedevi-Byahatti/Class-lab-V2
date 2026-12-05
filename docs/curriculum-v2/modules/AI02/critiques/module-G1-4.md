# AI02 module, G1 (module learning plan), critique 4

- **Reviewer:** Studio builder, merging three independent critics (missing skills vs standards; learning design for ages 6-8; truth, app and project), claims re-checked
- **Date:** 2026-12-05
- **Verdict:** rework

Round 4, after round 3 passed. The skill sequence holds, but one P0 (S05.v2 claim false on the engine) and twelve P1s. Questions for Suneet are open; nothing is applied until he answers.

| Id | Severity | Type | Lesson | Finding | Fix |
| --- | --- | --- | --- | --- | --- |
| G1.4.1 | P0 | F8 | N04,N05,N08 | S05.v2 'upside down or on its side' is false: only point-at-the-bottom reliably fools it (upside down 9/9 clean; left 5/9, right 4/9, 1 clean each; tilted 1/9; 120 degrees 0). Tiny circles, a coloured-in circle and a gap triangle also fool it. | S05.v3: a triangle with its point at the bottom; apply the size floor in the AI02 stages; other foolers go on the Tricky List honestly |
| G1.4.2 | P1 | F9 | N01 | N01 overloaded: 3 new skills, ~13 terms, 3 sets of names, 5 response codes, deck 34 min | Move S11 to N07 (addendum); keep N01 to S12+S13 and a short 'is it alive?' check |
| G1.4.3 | P1 | F9 | all | Response codes fail on video: left/right pointing (mirrored self-view), arms out of frame | One code set for the module: thumbs up/down/sideways, 1 or 2 fingers; mastery from on-device taps |
| G1.4.4 | P1 | F5 | N07 | 'Not sure' is the wrong word for a drawing of neither kind (the child is sure it does not fit); the app separates wrong and neither, and booth.ts has three places | S08's act becomes 'Neither: it never learned this kind'; one word across bench, world stage and booth |
| G1.4.5 | P1 | F5 | N08 | N08 hides a new idea: the event block 'when a checked drawing is [name]' with two stacks; CT02-S01 later depends on it | Teach 'when this name is checked, these blocks run' on its own; move S13's check to N04 |
| G1.4.6 | P1 | F8 | N08 | The N08 truth gate fails: sideways after N05's fix rarely fools it, and WorldStage runs only the newest model | Assess S05 in N05's before phase (addendum) |
| G1.4.7 | P1 | F8 | N09 | S10 premise fails: another drawer's upright drawings are never named wrong (0/11 on 3 AIs) | The friend draws triangles point-down: 'all my examples came from me, and I draw points up' |
| G1.4.8 | P1 | F9 | N11 | The Expo as planned will not run: a 6-year-old cannot share a screen reliably; one stand at a time is 40 minutes of watching; no second drawer for S10 | Visitor = a family member at home on the child's device, all at once; teacher shows 2-3 stands; classmate as fallback |
| G1.4.9 | P1 | F5 | N03/N04 | Missing skill: how the AI sees and answers (a grid of squares; the one most alike example). AI04-S09 expects it | Add S14: seed the grid in N02, teach at N04 when the turned triangle fools it, assess N06 |
| G1.4.10 | P1 | F5 | N03,N05,N09 | Missing: counting right answers. S10's 'does worse' needs a count; AI04-S03 builds on AI02-S04 | S04.v2: says how many right out of four; use counts in N05 and N09 |
| G1.4.11 | P1 | F5 | N01 | Missing: AI is not alive, does not feel or know; people learn differently (E4-SOC-HU-18 half untaught; AI04-S09 assumes it) | Add to N01 (a check: is it a robot? is it sad when wrong?); fix 'got confused', 'sneaky' wording |
| G1.4.12 | P1 | other | N02-N11 | Lessons N02-N11 cannot run today: carry works only for doodle- ids and one device; the stages show Concy; the teacher peek is blank for AI02; server carry matches only blip/doodle | Build module-scoped server carry, Concy-free stage copy, teacher peek, before the pilot |
| G1.4.13 | P1 | other | N04-N11 | Two Tricky Lists: entries belong to the AI they fooled; N01's never reach the child's | N01 keeps a class list; my Tricky List starts at N04 |
| G1.4.14 | P2 | F9 | N02 | S03 mastery depends on luck (k=1: two added examples change an answer only by chance); S01 'same name' cannot fail (names are buttons; the bench refuses clashing names) | Probe-gate N02's set so an answer always changes; S01 becomes 'a name is a sticker that can go on wrong' |
| G1.4.15 | P2 | F2 | all | The 25/35 budget hides the six anchors; N08 leaves 0-5 minutes to build blocks | Deck at most 20 minutes, in chunks of 10 or less; one individual check per lesson |
| G1.4.16 | P2 | F9 | N03,N09 | 'Fair' has three meanings (fair test, fairness across drawers, decide what is fair) | S02 on slides: 'a new-drawing test'; keep 'fair' for S10 |
| G1.4.17 | P2 | F5 | N09,N11 | Missing: asking before using a friend's drawings; fairness to people, not only accuracy | Practise SAFE01-S05 in N09/N11; add 'fair to my friend' to S10 |
| G1.4.18 | P2 | F9 | N10 | N10 repeats six exercises | Build it around 'fix a broken stand' |
| G1.4.19 | P2 | other | all | Grade 1-2 validator checks skip non-doodle ids; reward holds are a fixed id list | Make the checks module-aware |
| G1.4.20 | P2 | other | studio | The probe cannot build a taught AI or use the child's pen size (1.9 vs 1.4), so the plan's gates cannot run | Add taught-examples and pen-size options to studio_probe_ai |
