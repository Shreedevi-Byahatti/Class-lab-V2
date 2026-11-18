# Teach the Machine: coding steps and the Sorting Yard rail (Release B)

Decided by Suneet on 16 Nov 2026. The full record is in `class-lab-doodle-l1/docs/ai-studio/g1-2/teach-the-machine-decks/DECK-UPDATE-2026-11-16.md`, rounds 3–6. The approved rail design is `teach-the-machine-decks/rail-world/index.html`.

This note is the build contract for adding real BlockLab coding to the live Lessons 1, 3, 4 and 5. Lessons 6–10 reuse the same kit later.

## Why
Teach the Machine is part of a coding curriculum, but its 53 live steps have no code step. The demo lessons are mostly BlockLab. Each lesson now gets one code step: a program that USES the child's picture AI. It grows one coding idea per lesson, in K-2 shapes (CSTA 1A covers sequences and simple loops):

| Lesson | Coding idea | Program |
|---|---|---|
| L1 | sequence | 🟢 flag · 🤖 ask · 🧺 put · 🤖 ask · 🧺 put · 🤖 ask · 🧺 put |
| L3 | repeat | 🟢 flag · 🔁 repeat 3 { 🤖 ask · 🧺 put } |
| L4 | event | the L3 program + 😮 when it's fooled { ❗ put it in the ! pocket } |
| L5 | order | 🟢 flag · 🧪 test my drawings · 📚 Teach · 🧪 test my drawings again |

## The model (round 5): three places, one job each
- **Lab tab** (the shipped Studio boards): MAKE and CHECK. Unchanged. The child's drawings come from there.
- **BlockLab**: CODE. It has ONE ▶, plus the existing ↺ 💡 🎓.
- **Right rail**: WATCH. Live program output only, with **no controls, ever**.

A program runs over drawings the child ALREADY made: they are its data. No block pauses for the child.

## The Sorting Yard (new stage `yard`)
One fixed board, scaled whole, in the right rail like every BlockLab stage. Layout from top to bottom:
1. **The tray**: the drawings this program will use (up to 3).
2. **The big TV**: the shipped `AiBox` art (DoodleM8L2Diagrams.tsx). Its answer is drawn LARGE as a shape (⭕ or 🔺), never as a word.
3. **Two horizontal rows**, ⭕ and 🔺: each drawing lands in the row the AI said.

**Parts by lesson.** Each part has a fixed place from L1, so nothing ever moves. `stageConfig.parts` lists the parts a lesson shows:
- `laps` (L3+): a lap pill beside the tray.
- `pocket` (L4 only): the "!" pocket beside the rows. Lesson 5 lists it too but does not draw it: its rail is a BEFORE yard above an AFTER yard (17 Nov), and an empty "fooled" column beside ✗ drawings looked broken.
- `teach` (L5+): a 📚 n pill under the TV.

Parts the program doesn't use are drawn faded.

**Motion:**
1. The next drawing lifts out of the tray and flies into the TV.
2. The answer shape draws itself on the screen.
3. The drawing drops into its row.

Animate only transform and opacity, about 1.2 s per drawing. Sounds come from `lib/sfx.ts`, with no buzzer (sfx.ts:239 rule).

**Truth.** Every answer is the real engine:
- `askAI(ai, pixels)` on the child's own picture AI;
- fallback: `lessonAI` / `practicePictureAI` when it isn't on this device.

The TV carries a "PRACTICE" tag on the practice AI, as the shipped boards do.

**One voice:**
- one instruction line, which is the step's own rail header;
- a bug shows as a red ring on the card where it went wrong;
- ONE hint, the BlockLab not-yet pill, says what to change;
- → stays dim until the win.

No narration box and no text bars in the rail.

## Blocks (`lib/blockly/blocks-yard.ts`, each compiling to `await rt.yardX()`)
| Block | Shape | What it does on the stage |
|---|---|---|
| `event_when_flag_clicked` | hat (existing) | starts the program |
| `yard_ask` "🤖 ask the picture AI" | statement | takes the next drawing from the tray into the TV; the real answer shows |
| `yard_put` "🧺 put it in its row" | statement | drops the drawing in the TV into the row of its answer |
| `controls_repeat_ext` | loop (existing) | L3+ |
| `yard_when_fooled` "😮 when it's fooled" | event hat (L4) | fires after a `yard_ask` whose answer ≠ the child's own name for that drawing |
| `yard_keep` "❗ put it in the ! pocket" | statement (L4) | moves the drawing in the TV into the pocket instead of a row |
| `yard_test_all` "🧪 test my drawings" | statement (L5) | asks and puts every tray drawing; the first call is the BEFORE row, the second the AFTER row |
| `yard_teach` "📚 Teach" | statement (L5) | adds the child's L5 missing-kind example (`teachMissingKind`), or the practice one; 📚 4 → 5 |

Toolboxes are named per lesson: `yard-l1`, `yard-l3`, `yard-l4`, `yard-l5`. Each holds only that lesson's blocks.

## Data: what's in the tray (`stageConfig.source`)
- **`l1-three`**: L1's three practice drawings, the ones the L1 ask board uses (m8l1Activities). Practice picture AI.
- **`l3-my-tests`**: the child's L3 fair-test drawings (`myLesson3Tests`, m8l4Activities.ts:93) on their own picture AI. Fallback: the practice AI with L3's compare drawings.
- **`l4-my-tricks`**: the child's L4 tricky drawings and what they drew (`myTricks`, m8l5Activities.ts:49). Fallback: L1's turned triangle plus two upright ones on the practice AI.
- **`l5-before-after`**: the L5 drawings (`lessonSetup`, m8l5Activities.ts:60) and the missing-kind example.

## Winning: the stage sees real runs, so random clicks can't pass
| Lesson | Win | Bugs the stage names, as the pill text |
|---|---|---|
| L1 | all 3 drawings sorted; each `put` came after its `ask` | put before ask: "Ask first, then put it in its row." · drawings left: "2 drawings are still in the tray. Add more blocks." (or "One drawing…") |
| L3 | all 3 sorted, with `requireBlockType: ["controls_repeat_ext"]` (existing forcing, schema.ts:104) | repeat 2: "One drawing is still in the tray. Change repeat to 3." · all sorted with no loop: "All 3 sorted! Now do it with one 🔁 repeat 3." (the yard says it; not a win, no winning record) · repeat already 3 with extra asks: "The tray is empty. Take away the extra blocks." · blocks not under the flag: "Snap your blocks under the green flag." |
| L4 | every fooled drawing in the pocket, and no right one | keep under the flag: "A right one went in the pocket. Put ❗ under 😮 when it's fooled." |
| L5 | test → Teach → test, with both rows shown | Teach first: "Test first, so you can see what changed." · one test only: "Test them again after Teach." |

## BlockLab fixes (benefit every lesson; demo lessons must stay pixel-identical)
1. **The running block lights up.** Each runtime call carries its block id, and the panel calls `workspace.highlightBlock`. Turn it on ONLY for `yard` stages, behind a stage flag, so demo lessons don't change.
2. **The not-yet pill** (AppLabPanel.tsx ~1281, 12px, truncates): for `yard` stages, show it at 16–18px and let it wrap. Demo lessons stay unchanged.

## Lesson steps (the builders `scripts/m8l1/3/4/5-build.py` carry them; never hand-edit the JSON)
- **Placement:** each code step comes right after the Lab board that makes its data (L1: after the check-answers board; L3: after test-mine; L4: after fool-it; L5: after the teach board).
- **Teaching slide:** a LabConcepts slide teaches the blocks, using the deck's coding slide (decks 1/3/4/5 `first-program` / `repeat-block` / `when-fooled` / `order-blocks`), then "Let's try!" → BlockLab.
- **Every code step has:**
  - a teacher key (solutionBlocks);
  - a rail teacher brief (≤70-character notes, short `teaches`);
  - board records for the teacher's live view (add `yard` to `BLOCK_STAGES` in PeekWorkViews).
- **Time:** about 5 minutes per code step. Each lesson trims about 5 minutes elsewhere, chosen with Suneet.

## Tests
- A pure, headless yard run engine (`lib/doodle/yard.ts`): it simulates a program's calls and gives the result and bug. It is unit-tested for every win and bug above, on the real engine.
- Lesson validation, teacher-key check, railTeacher rules, peekNeverBlank.
- A demo-lesson pixel A/B (real builds) proving the BlockLab changes leave demo lessons identical.

## Order
1. The `yard` kit + L3: show Suneet running locally.
2. L1.
3. L4.
4. L5.

Then staging, a played walk as a child and as the teacher, then a production PR.
