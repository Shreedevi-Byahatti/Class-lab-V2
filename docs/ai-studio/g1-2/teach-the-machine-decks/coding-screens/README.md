# My Picture AI: the code steps, full screen (round 5 model)

Teach the Machine, Grades 1–2. These are the code steps for Lessons 1 and 3–10, drawn as full 1440 × 900 screens of the real workspace. Lesson 2 has no code step; it uses the training bench only.

This replaces the rail-only storyboard (`../rail-design/`). That storyboard became a cramped pile by Lesson 8, and Suneet rejected its input buttons under the rail ("the bottom interaction sucks"). The model drawn here is DECK-UPDATE-2026-11-16 **round 5**, which Suneet approved.

## What is in this folder
- `screens.html`: every screen, each with a caption: what the child does, what moves, why it teaches, and the sounds.
- `shots/NN-<section>.png`: one picture per section. `01-model`, then `02-l1` to `10-l10`.
- `shots/screens/<id>.png`: each 1440 × 900 screen alone. There are 47: `m-1`, `m-2`, then `l1-a` … `l10-e`.
- `tools/shoot.mjs`: re-renders every picture with Playwright. It reports four kinds of problem: page errors, anything that sticks out of the rail stage, the Lab body or the canvas, text cut off inside its box, and a storyboard mark with no target. Last run: "no overflow, no cut text".
- `tools/ref-look.mjs`, `tools/ref-studio.mjs`: read-only captures of the real app on `localhost:5248`. Every non-GET request was aborted, so 12 `PUT /api/state/...` calls were blocked and nothing was saved. Nothing was signed in or created.
- `ref/`: those captures.
  - `doodle-l3-how-it-answers` (a slide, the Studio board, the rail with steps);
  - `doodle-l2-make-examples` (the empty Studio);
  - `robo-big-day-out` and `tiny-l1-signal` (BlockLab).
- `tools/fix2.py`, `tools/fix3.py`: one-off edit scripts I used while fixing the screens. They are not needed to re-render.

The chrome is copied from those captures and from the code:
- top bar, and tabs drawn as line icons with text (`EditorTabs.tsx:114-128`);
- the Lab chrome: 5 px strip, 48 px title bar, body, 64 px band (`LabBoardChrome.tsx:1-14`);
- the BlockLab toolbar: ▶ / ↺ / 💡 / 🎓 (`AppLabPanel.tsx:1166-1225`);
- the not-yet pill (`AppLabPanel.tsx:1281`);
- the rail: 389 px wide, with step header, task block, stage and ← lock → nav;
- tokens from `index.css:115-170`.

The real rail stage at 1440 × 900 is **389 × 629 px**, measured on screen. It is not 373 px.

---

## 1. The model
| Place | Its one job | What is on it | Never on it |
|---|---|---|---|
| **🔧 Lab** tab (centre, full height) | MAKE and CHECK | pick, draw (400 px pad), name, predict, fits / doesn't fit, a reason, Teach again. Buttons 64–84 px. | code |
| **BlockLab** tab (centre) | CODE, and the one ▶ | the real BlockLab: category rail, continuous flyout, dark canvas, ▶ / ↺ / 💡 (+ 🎓 and ⏭ for a teacher) | answers to check |
| **Right rail** (389 px) | WATCH | the same wooden TV + today's ONE part, a block tag (the running block, in its colour), one narration line | any control. No buttons in the stage, ever. |

**The rules the screens follow:**
1. **The program runs over what the child already made.** The Lab's drawings are its data. They fly into the rail the moment they are made (a waiting stack beside the TV), so the child sees the data go in before any code exists. No block ever pauses for a child: there is no "draw a new drawing" block and no "I check its answer" block.
2. **One big thing per lesson.** The rail is the same TV plus today's part, never a growing machine.
   - L1: numbered places · L3: a loop track · L4: the Keep box · L5: BEFORE / AFTER · L6: the tally board · L7: the world window · L8: the Tricky List · L9: the picture graph · L10: one scene at a time, then the portfolio card.
   - Its examples (the shelf) rise onto the table **only while it answers**, with ⭐ on the real `nearestId` and a dotted beam to the screen. Then they get out of the way.
3. **The running block glows** on the canvas (Blockly's yellow highlight), and the rail's block tag names it. This does not exist today: `highlightBlock` appears nowhere in `client/src` (grep: 0 files).
4. **A bug stops the run where it happens.**
   - A sticky note lands on the spot in the rail.
   - The not-yet pill names the block to move (`whyNot`).
   - The block(s) to move get a dashed amber ring.
   - No buzzer.
5. **Checks happen in the Lab; the rail reacts at once.** A stamp lands on the card, a picture stacks into the graph, a world opens.
6. **"Box = clickable"** (board rule, 2026-11-13). In the Lab, only things to tap have a border or a white card. Things to look at are a flat tint. Answers sit in their own answer area, never on the picture's row.

## 2. How the child moves between tabs
| From | Button | To | Notes |
|---|---|---|---|
| LabConcepts (the lesson's one coding slide) | the shipped green **✏️ Let's try! →** | 🔧 Lab (MAKE) | as today (`buildStep` / `onBuild`, `ProjectWorkspacePage.tsx:2123`) |
| 🔧 Lab, when the drawings are made | band button **Next: code it in BlockLab →** (pink, right of the band) | BlockLab | the band's ONE forward thing (LabBoardChrome) |
| BlockLab | **▶** (the only run control) | (stays) | the rail plays the run |
| BlockLab, after a run that left answers to check (L1, L3, L9) | a green **Check its answers in 🔧 Lab →** button on the canvas (`m-1`), and a pink count dot on the Lab tab | 🔧 Lab (CHECK) | it is a BlockLab button, never in the rail |
| BlockLab in L7 (after ▶ it **listens**) | a status line, "👂 Listening… Now check a drawing in 🔧 Lab.", and a "!" dot on the Lab tab | 🔧 Lab (CHECK) | ▶ stays ⏹ while it listens |
| 🔧 Lab after the last check | band **Next →** | the rail's step Next unlocks | the usual LevelComplete card follows the rail's ~1.2 s win |

The tab labels are **"Lab"** with a wrench icon (the `🔧 Lab` appLabTab of the trainer and Quiz Master, `ProjectWorkspacePage.tsx:3514`, `:3538`) and **"BlockLab"** (never "Blocks"). The shipped Teach the Machine boards show **"Studio"** today (`:3529`). Code lessons would say Lab.

## 3. The teacher step control (`m-2`, `l10-b`)
- **⏭ Step** sits beside ▶ in the BlockLab toolbar. It has a purple ring and a "step · teacher" label.
- **Who sees it:** teachers only. It uses the same who-am-I gate as 🎓 (`teacherKeyAllowed`, `ProjectWorkspacePage.tsx:2001-2012`).
  - That gate today also needs key content on the lesson (`:2008`). The step control should check the teacher alone, not key content.
- **What one press does:** it runs ONE block, glows it, plays its rail moment, then holds. A chip at the bottom of the canvas says, for example, "Teacher step · block 3 of 4 · 🧪 test the next drawing". The rail narration says "Paused after this block."
- **▶** resumes at full speed. Children see only ▶ / ↺ / 💡.
- **In L7** a step is one handler block after a check arrives.
- **In L10** a step is one scene.
- **Why:** classes are remote, and everyone watches the teacher's shared screen. The teacher sets the pace, and there is no control in the rail.

---

## 4. Per lesson

Block colours: events `#FFAB19` (the real hat, `blocks.ts:75`, and `doodle_when_checked`, `blocks-world.ts:35`) · ask/test `#4EA1FF` · show/play `#9966FF` · loops `#5BA55B` (the robo repeat block) · keep `#D19A00` · Teach `#7C3AED` · tally `#FF8C1A` · list `#FF661A`.

The block words follow the deck code slides where they exist (`🧪 test …`, `📊 tally the right ones`, `➕ add to my Tricky List`).

### L1 · when ▶ clicked, then steps in order (6 screens)
- **Program:** `🟢 when green flag clicked` · `🤖 ask the picture AI` · `📺 show its answer` ×3 (six blocks; L3's repeat makes them two).
- **Data:** 3 drawings the child taps in the Lab. They are numbered in the order tapped, and the order is the lesson.
- **Lab board:**
  - MAKE uses the tap-to-put-it-in pattern of `m8l1-ask` (`DoodleM8L1Activities.tsx:129`).
  - CHECK uses `m8l1-check-answers` (`:213`), fed by the program's real answers.
  - L1 has no draw pad, so the child picks rather than draws.
- **Rail:** "Picture AI" (the 6-example practice AI) + three numbered places.
- **Bug:** show before ask → "It has not answered yet. Put 🤖 ask before 📺 show."
- **Win:** their three checks; the caught one glows gold.

### L3 · repeat (5 screens)
- **Program:** `🟢` · `🔁 repeat {3} times` { `🧪 test the next drawing` }
- **Data:** 3 NEW drawings + the child's thought for each ("thought ⭕"), made in the Lab.
- **Lab board:**
  - `m8l3-test-mine` (`DoodleM8L3Activities.tsx:488`), with the pad grown from `sized(167)` (`:592`) to 400 px;
  - the thought-first tap of `m8l3-habit` (`:323`);
  - the same board's check phase.
- **Rail:** MY picture AI (4 examples) + a green loop track around the three places + a lap badge ("2 of 3").
- **Bug:** `repeat 2` → drawing 3 is never tested: "Drawing 3 was never tested. Make 🔁 repeat 3 times."
- **Win:** the ring closes; 3 fair tests, stamped.

### L4 · when it's fooled, an event (4 screens)
- **Program:** `🟢` · `🔁 repeat {3}` { `🧪 test the next drawing` }, and `😮 when it's fooled` · `⭐ keep it for Lesson 5`.
- **Data:** 3 tricky drawings, each NAMED by the child ("I drew a 🔺"). The event fires on the child's name ≠ its answer, never on the AI alone.
- **Lab board:** `m8l4-fool-it` (`DoodleM8L4Activities.tsx:178`; pad `:269` grown to 400 px).
- **Rail:** MY picture AI + the Keep box. The TV's lamp flashes "!" (the same lamp as ▶).
- **Bug:** keep inside the loop keeps a right answer: "It got that one right. Put ⭐ keep under 😮 when it's fooled."
- **Win:** the lid closes on their find. With 0 found: "Not fooled this time. You tested fair."

### L5 · order: test, Teach, the same test again (5 screens)
- **Program:** `🟢` · `🧪 test my tricky one` · `📚 Teach my new example` · `🧪 test my tricky one`
- **Data:** the drawing kept in L4 + one new example the child draws and names in the Lab.
- **Lab board:**
  - `m8l5-teach` (`DoodleM8L5Activities.tsx:260`);
  - the BEFORE / AFTER look of `m8l5-before` / `m8l5-after` (`:150`, `:351`).
  - The parked L5 step is reworked so the child PLACES both tests.
- **Rail:** BEFORE · 📚 · AFTER, and the shelf grows 4 → 5 (NEW ringed green). ⭐ landing ON the new example is the reason it changed.
- **Honest result:** if the ⭐ stays on an old example, AFTER says "Still Circle". That is still a win.
- **Bug:** Teach after both tests → "same as before": "You tested again before you taught it. Put 📚 Teach before the second 🧪 test."

### L6 · a tally you watch tick, reach by doing (6 screens)
- **Program:** `🟢` · `🔁 repeat {3}` { `🧪 test the next drawing` · `📊 tally the right ones` }
- **Data:** 3 practice test drawings with real names. The practice picture AI has one wrong name. Nothing enters the child's record.
- **Lab board:**
  - PREDICT (tap 🤔 on the ones it will trick) and FIX (tap the red name, ⚡ Teach it again) both use `SneakyBoard` (`lib/blockly/stages/DoodleCheckTrays.tsx:37`).
  - `CheckTrays` (`:162`) stays the next step (the round 3 tray fix).
- **Rail:** a chalk tally board, "📊 The right ones": ✔ / ✘ per drawing, marks, "right: 2 of 3". After the fix: 3 of 3, with "last time: 2 of 3".
- **Bug:** tally outside the loop → 3 results, 1 mark: "Only the last test was counted. Put 📊 tally inside 🔁 repeat."

### L7 · when a checked drawing is ⭕ (5 screens)
- **Program:** the shipped blocks.
  - `✅ when a checked drawing is [⭕ circle]` · `🌍 open world [🌊 Ocean]` · `🎬 play [🐟 fish swim]`;
  - the same for 🔺 → 🚀 Space · rocket launch.
- **Flow:** ▶ starts the program **listening**. The child goes to the Lab and checks drawings with big buttons. The rail's world opens only when a 👍 on a ⭕ arrives. The never-taught star is answered anyway; 👎 → strike-through and nothing else.
- **Lab board:** the "drawing → its answer → you check" layout of `m8l1-check-answers` (`:213`). Each check goes through `reduceGate` (`lib/doodle/checkGate.ts:59`). This replaces WorldStage's label-only buttons (`WorldStage.tsx:339`), which never involve the AI.
- **Rail:** the world window is the big thing. A small TV and the checked card sit on the table, with a wire from the card to the window's lamp.
- **Bug:** blocks under the wrong hat. The pill reuses WorldStage's own words ("Your ⭕ blocks are empty…", `:237`).

### L8 · add to my Tricky List (5 screens)
- **Program:** `🟢` · `🔁 repeat {3}` { `🧪 test the next drawing` }, and `😮 when it's fooled` · `➕ add to my Tricky List`.
- **Data:** 3 tricky drawings, named in the Lab: ⭕ / 🔺 / **✳️ Something else**. "Something else" is reason 3, a name it was never taught.
- **Lab board:**
  - MAKE: `m8l4-fool-it` + a third name.
  - WHY: `TrickyDecision` (`lib/blockly/stages/DoodleTrickyList.tsx:91`) with four big reasons, from deck 8 `three-reasons`: **1 No example like it · 2 An example has a wrong name · 3 A name it was never taught · 🤚 Not sure yet**.
- **Rail:** MY picture AI (5) + the clipboard list. Row 1 is the class find (the triangle on its side, still wrong after L5). The reason the child taps is written on its row.
- **Bug:** add inside the loop adds a right one: "That one was right. Put ➕ add under 😮 when it's fooled."

### L9 · repeat 3 over the visitor drawings, then a picture graph (4 screens)
- **Program:** `🟢` · `🔁 repeat {3}` { `🧪 test the next visitor drawing` }
- **Data:** 3 visitor drawings from a visitor pack (`getPack`, as `WorldStage.tsx:386` loads them). This is the one lesson whose data the child did not make, and that is the question.
- **Lab board:** CHECK and PREDICT on the `m8l1-check-answers` layout.
- **Rail:**
  - A mailbox counts down 3 → 0, one envelope a lap.
  - Each check in the Lab stacks into "📊 Our results": 👍 fits / 👎 doesn't fit.
  - "data" pulses once, and the word is taught here.
  - A dashed "?" sits on the column they predict.
- **Bug:** test outside the loop → 2 envelopes stay in the box.

### L10 · the whole program, a replay one scene at a time (5 screens)
- **Program** (deck `code-whole`, with the L4/L8 event):
  - `🟢` · `🔁 repeat {3}` { `🧪 test` · `📊 tally` }
  - `😮 when it's fooled` · `➕ add`
  - `✅ when a checked drawing is [⭕]` · `🌍 open world` · `🎬 play`
- **Rail:** 4 scenes, ONE at a time, each the part from its own lesson. A scene chip and four dots show where you are.
  1. test + ⭐;
  2. tally;
  3. fooled → list;
  4. checked → world.
- **The end:** the portfolio card. It is the same card as `PortfolioPage.tsx:134` (peach border, PORTFOLIO chip), made from saved work only.

---

## 5. Reused vs new
**Reused, as is or nearly:**
- **The machine and its room:** `AiBox` (`DoodleM8L2Diagrams.tsx:37`) and the wall and birch table of `RailScene` (`RailTv.tsx:22`).
- **Hosting the rail:** the rail claim (`lib/railLive.ts:28`, `useRailClaim`).
- **The engine:** `askAI` → `nearestId` (`m8l3Activities.ts:55`), `useLessonAI` (`DoodleM8L3Activities.tsx:58`), and the sweep timing of `useSweep` (`:79`).
- **Lab boards:** the shipped boards cited per lesson above, inside LabBoardChrome; `DrawPad` / `DrawPadControls` (`components/draw/DrawPad.tsx:36`, `:116`); `SneakyBoard` and `CheckTrays`; `TrickyDecision`.
- **L7:** WorldStage's handlers (`openWorld` / `playAction` / `awaitChecks`), `WORLDS` / `ACTIONS` (`stages/worlds.ts:37`), `reduceGate`, the `doodle_when_checked` hat and `TOOLBOX_WORLD`.
- **BlockLab itself:**
  - the toolbar, the pill, whyNot and the win → LevelCompleteSplash path (`AppLabPanel.tsx:769-798`);
  - the standard hat and `controls_repeat_ext`.
- **Sounds** (`lib/sfx.ts`): `playRailTick`, `playDing`, `playRightChime`, `playPlaceTopping`, `playServedSfx`, `playTideSwell`, `playAllDone`, `playSettleJingle`.

**New:**
- **Two centre tabs at once (Lab + BlockLab).**
  - `EditorTabs` has ONE app-lab pseudo-tab slot (`PSEUDO_TAB.applab`, `EditorTabs.tsx:117`). The Lab board and BlockLab both live in that slot today.
  - This needs a second pseudo-tab, or the Quiz Master pattern: the Lab in the applab slot, and code in its own tab.
- **Running-block feedback:** the generator emits `await rt.step(id)`; AppLabPanel calls `workspace.highlightBlock(id)`; the stage shows the block tag. Scope it to these stage types first (class B: the shared worker path).
- **Teacher ⏭ Step** (worker pause and resume per `rt.step`) and its chip.
- **Hand-offs:** the green "Check its answers in 🔧 Lab →" button on the canvas, the "listening" status line, and a count dot on a tab.
- **The not-yet pill at 18 px, wrapping, never truncated.** Today it is 12 px with `truncate` (`AppLabPanel.tsx:1284`), and the block named in it gets a dashed ring.
- **One rail stage kit:** room + TV + block tag + shelf-on-answer + card/stamp + note + narration line, plus one part per lesson:
  - numbered places
  - loop track + lap badge
  - Keep box
  - BEFORE / AFTER
  - tally board
  - world window + wire (WorldStage live mode)
  - Tricky List clipboard
  - mailbox + picture graph
  - scene player + portfolio card
- **Blocks:**
  - `ask` / `show` (L1);
  - `test the next drawing` / `test my tricky one` / `Teach my new example` / `test the next visitor drawing`;
  - the `😮 when it's fooled` hat (an event, held the way `awaitChecks` holds `doodle_when_checked`);
  - `keep it for Lesson 5`, `tally the right ones`, `add to my Tricky List`.
- **Data:** a `reason` on Tricky List entries (round 3: class C, ledger contract); L9 results if they must persist.
- **Sounds:** `playLampOn` (event lamp) and `playBugTock` (a soft wood tock instead of the parked sawtooth `playBugBuzz`).

## 6. Risks
- **Two tabs, one slot.** The biggest build item, and it touches `EditorTabs` / `ProjectWorkspacePage` for every lesson. Keep the second tab behind the lesson type, and test that the "Files panel only for file lessons" rule (CLAUDE.md §7) still holds.
- **The Studio → Lab rename.** Lessons 1–5 boards say "Studio" today. If code lessons say "Lab", decide whether the bench lessons change too, or children see two names for one place.
- **Highlight + step touch the shared worker.** Use a per-stage opt-in so the maze and robo lessons are unchanged. Do NOT add root CSS zoom to enlarge the rail (it breaks Blockly drag, CLAUDE.md §7).
- **Shared-screen size.** Read at about 0.7× on a child's tablet, the TV answer is about 22 px and the narration about 13 px. The shelf names (12 px) and card labels (15 px) fall to 8–10 px. That is fine for "look at the ⭐", too small to read a name from. L6's red wrong name is the one place a shelf name matters; it is also shown large in the Lab.
- **Run length.** Sweeps at 380 ms × 4–6 examples × 3 laps make a slow run. Use the full sweep on the first ask only and 120 ms after. The ⭐ always holds 900 ms.
- **"My picture AI only on this device."** On another device every stage falls back to the practice AI (`useLessonAI`). L8–L10 rows and the portfolio card then say so.
- **Not resolved:**
  - Does the Tricky List follow the child across devices? `DoodleTrickyList.tsx:10-12` says it syncs.
  - L8–L10's data contract (`reason`) is class C and needs its own review.
- **Event truth.** "when it's fooled" must fire from the CHILD's name (L4, L8) or a person's 👎, never from the AI alone, or the lamp claims a fact nobody checked.
- **L1 data.** L1 has no draw pad, so the child picks 3 drawings. If drawing is wanted in L1, the pad from L3 drops in, but L1 then also teaches drawing.

---

## 7. Found this run
1. **The BlockLab not-yet pill is too small for a shared screen, and it cuts off.**
   - Where: `AppLabPanel.tsx:1281-1295`: 12 px, `truncate`, `max-w-[80%]`.
   - At 12 px the pill fits about 75 characters in 80% of a 666 px canvas. The pills that name a block here run 50–90 (L5's "You tested again before you taught it. Put 📚 Teach before the second 🧪 test." is 79), so the longest would be cut, and the end is the part that names the block. Even uncut, 12 px is about 8 px on a child's tablet watching a shared screen.
   - Fix: 16–18 px, wrap to 2 lines, no truncate (drawn in every bug screen here).
2. **Nothing shows which block is running, in any BlockLab lesson.** `highlightBlock` appears in 0 files under `client/src`. Fix: `rt.step(id)` + `highlightBlock`, opt-in per stage.
3. **Only one app-lab tab exists, but round 5 needs Lab and BlockLab side by side.**
   - Where: `EditorTabs.tsx:117`. Every Teach the Machine board uses the same slot BlockLab would use.
   - This is the first build decision, not a detail.
4. **The teacher gate depends on key content.**
   - Where: `teacherKeyAllowed` (`ProjectWorkspacePage.tsx:2008`) is false for a lesson whose tasks have no `intendedSolution`, `teacherNote`, `solutionBlocks` or `teacherKey`.
   - A teacher-only ⏭ Step must not inherit that, or it silently vanishes on a step without a key.
5. **The shipped Studio rail has a control in it.**
   - Where: on `doodle-l3-how-it-answers` step 9, the rail shows "▶ Ask my picture AI" (`RailCta`, `RailTv.tsx:54`). See `ref/doodle-l3-how-it-answers--test-my-ai--studio.png`.
   - Fine for the bench boards; the code steps must not copy it (round 5: no controls in the rail).
6. **The Lab pad is small for a 6-year-old on a shared screen.**
   - Where: the shipped L3 and L4 boards use `sized(167)` (`DoodleM8L3Activities.tsx:592`, `DoodleM8L4Activities.tsx:269`). It renders about 205 px on a 1051 px board (screenshot). The DrawPad default is `min(190px, 46%)` (`DrawPad.tsx:36`).
   - Fix: 400 px in the Lab tab, which now has the whole centre.
7. **The deck code slides disagree with round 4 in two places.**
   - Deck 9 `code-repeat` says "New: repeat", but round 4 C teaches repeat in L3. Deck 9 should say "repeat, over other people's drawings".
   - Decks 8 `code-add` and 10 `code-whole` put `➕ add` straight under the flag, so every tested drawing would be added. These screens put it under `😮 when it's fooled` (the L4 event), so only the fooled ones join.
   - Pick one and update the other before the L8 build.
8. **The L8 deck asks for fingers on a slide that is a tap step in the app.** Deck 8 `sort-reason` says "1, 2 or 3 fingers, or a flat hand". In the Lab the child taps one of four big buttons numbered 1 / 2 / 3 / 🤚, so the finger cue only makes sense on the deck slide.

Fixed in this design run (my own screens, after looking at every PNG):
- confetti covered the child's cards;
- BEFORE/AFTER tags hid the drawing;
- the picture graph's prediction cell ran into its title;
- an L8 reason button cut off "wrong name";
- the L6 bug frame showed 2 marks for "Only 1 mark";
- long narration lines wrapped;
- the selected 👍 / 👎 lost its green or red fill;
- storyboard numbers sat on the text they pointed at (they are now anchored to their element).
