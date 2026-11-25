# Teach the Machine, Lessons 6–10: build plan (Phase 1, plan only)

Grades 1–2, ages 6–8, AI Studio. Written 16 Nov 2026. Nothing in the repo was edited for this plan.

**What it builds on:**
- Shipped L1–L5, read on branch `agent/ttm-l1-l5-update` (head `f0ef6449`), worktree `.claude/worktrees/ttm-board-notes`.
- Suneet's locked decisions: `DECK-UPDATE-2026-11-16.md`, rounds 2–6. A later round wins.
- The deck contract: `teach-the-machine-decks/lesson-06..10`.
- The approved rail: `rail-world/index.html`, "the Sorting Yard".

The L6 screens are in `l6-screens.html` (PNGs in `shots/`).

Paths in this plan are relative to the worktree unless they start with `/`. "Deck" means `/Users/suneetjagdev/class-lab-doodle-l1/docs/ai-studio/g1-2/teach-the-machine-decks`.

---

## 0. The shape every lesson keeps

**Taken from the shipped builders.** Read in `scripts/m8l4-build.py`:
- helpers: `puzzle` :25, `studio` :30, `story` :37, `slide` :41, `question` :50, `task` :56;
- the brief: `TEACHER_BRIEF` :288;
- the one-note-per-slide assert: :413.

`m8l1..5-build.py` list 10–11 steps each, 44–48 min.

**Every L6–L10 lesson:**
- **Its own builder**, `scripts/m8l6-build.py` … `m8l10-build.py`. It is a copy of `m8l5-build.py`'s helpers, with code steps carried IN the builder, so a rebuild can't wipe them (round 3 #4).
- **The six anchors, in this order:**
  - intro: story, "Remember Lesson N", "Today we will learn";
  - teach steps, each with a closing board where it earns one;
  - quiz of 3;
  - unplugged;
  - practice boards;
  - a code step;
  - debug;
  - quiz of 5;
  - the 3-slide "You did it!": celebrate, big ideas, cliffhanger.
- **9–12 steps, about 45 min, at least 4 hands-on steps.**
- **Lesson flags:** `railTeacherBrief`, `strictOrder`, `quizLook: "play"`, `status: "published"`, `focusMode`, `railCollapsible`, plus a 4–5 slide onboarding.
  - The onboarding is `doodle-lN-…-slides.ts`, registered in `client/src/data/projects/onboarding.ts`; the shipped ones are at :19–23 and :527+.
- **The rail-brief rules from `client/src/components/workspace/railTeacher.test.ts`, which every new lesson must pass:**
  - teacher points are at most 70 characters, with no em dash (:57);
  - each slide has one `teacherNote` of at most 70 characters (:71);
  - `teacherKey.teaches` is at most 12 words (:75).
- **`HELD_REWARD_LESSONS`** (`client/src/lib/doodleWorld.ts:24`) gets the five new ids.
- **Quiz signs:** fingers 1/2/3 for quizzes. Thumbs only for fits / does not fit; a flat hand = "Not sure" (module decision 1; round 3).
- **The AI's names:** "Practice picture AI" and "My picture AI". Never "Concy's AI"; Concy is LabChat only.
- **The payoff card differs every lesson** and shows the child's own work (round 3).
- **The "My AI notebook" page:** each lesson's "What we learned" step writes one page from real work, plus one tapped reflection (round 4 A5). The page format is in §6.

**The code steps all follow round 5:**
- **🔧 Lab tab:** make and check. A 400 px pad and 64–84 px buttons.
- **BlockLab:** code, with one ▶.
- **Rail:** the Sorting Yard, watch only, with no controls.
- **Programs run over drawings already made in the Lab.** No block pauses for a chore.
- **A teacher-only ⏭ step control** (round 5 #5) comes from the shared kit.

### 0.1 What L6–L10 need from the shared rail kit (built next by the main session, not here)

| Need | Used by | Exists today? |
|---|---|---|
| A second centre tab, so 🔧 Lab and BlockLab live side by side | every code step | **No.** `EditorTabs.tsx:117` has a single `PSEUDO_TAB.applab` slot. The Quiz Master pattern (`qmLabOn`, `ProjectWorkspacePage.tsx:2347`, label "🔧 Lab" at :3514) puts the board in that slot and the code in a FILE tab, which won't do for Blockly. |
| The Sorting Yard rail stage: tray, TV, two rows, and fixed places for the lap counter, "!" pocket, Teach counter, scoreboard, gate, Tricky List, mailbox and graph | every code step | **No.** Its parts are drawn only on `rail-world/index.html`. |
| A running-block glow (`highlightBlock`) plus the rail narration | every code step | **No.** 0 hits for `highlightBlock` in `client/src` (grep, this run). |
| One hint under the blocks, readable on a shared screen | every bug | The not-yet pill is 12 px and `truncate` (`AppLabPanel.tsx:1281`). It needs 16–18 px and should wrap. |
| Blocks: `🟢 when green flag clicked` (`blocks.ts`), `🔁 repeat N` (robo), `🧪 test the next drawing` (L3 follow-up), `😮 when it's fooled` (L4 follow-up), `📚 Teach` (L5 follow-up) | L6, L8–L10 | `when green flag` and `repeat` exist (robo). The other three come with the L1–L5 coding follow-up. |
| ⏭ teacher step | all | **No.** It must NOT reuse the key-content gate (`teacherKeyAllowed`, `ProjectWorkspacePage.tsx:2008`) or it vanishes on steps without a key. |

**L6–L10 add five things of their own:**
- the `📊 tally it ✓ or ✗` block and the scoreboard, in L6;
- `🧺 put it in the ⭕ row` and the gate, in L7;
- `➕ add to my Tricky List` and the pocket → Tricky List, in L8;
- the mailbox source and the scoreboard → picture graph, in L9;
- the replay mode, in L10.

---

## 1. Lesson 6: "Can an example mislead it?" (`doodle-l6-wrong-name`)

**What it teaches:**
- Wobbly is OK. A wrong name is not.
- It can't spot a wrong name. I can.
- A wrong name fools only SOME drawings: the ones whose most alike example is the wrong one.

Coding: a tally the child watches tick (round 4 C). Two new words: "wobbly" and "tally".

**The data the whole lesson runs on: one prepared pack, proven by a test.**
- **Wanted pack, `doodle-l6-wrong-name`:**
  - the practice picture AI's examples, plus ONE triangle drawing named Circle;
  - three new triangles, where **exactly one** flips to Circle before the fix and **none** flip after the fix and Teach.
  - The deck's tally is "right: 2 of 3 → 3 of 3" (`lesson-06 code-tally`).
- **The shipped `doodle-l6-sneaky` pack is the wrong one to reuse.** `client/src/lib/trainer/packs.ts:1586` flips ALL three drawings, so it teaches the opposite of "only some". That is pinned in `lib/doodle/sneakyCard.test.ts`, per the comment at packs.ts:1580.
- **The pin:** a new `lib/doodle/m8l6Activities.test.ts` searches seeds and pins one set where 1 of 3 flips. It also pins that the flipped one's `nearestId` is the wrong example, and the others' is not.
- **Base AI choice:** `doodle-l1-teacher` (6 examples, :1524, the "practice picture AI" of shipped L3/L4) or `doodle-practice` (4 + 4, :1542). This is open question Q3.
- **Every child does the same act on the practice picture AI** (deck `cover` note). "Check your own examples" stays a spoken 1-minute aside. Shipped L2 and L5 refuse clearly wrong names, so "none found" is the honest answer.

### Steps (11 steps, 46 min)

| # | id · type · min | Beats (slides) | Board / stage | Teaches (≤12 words) |
|---|---|---|---|---|
| 1 | `mislead` · intro · 4 | story ("Can an example mislead it?"; reuses L5's cliffhanger name-tag picture until new art) · Remember L5 ("Same drawings. Only its examples changed.") · Today we will learn (3 ideas, deck wording) | none | none |
| 2 | `wobbly-or-wrong` · teach · 4 | Remember L2 (the dog named "cat", one line) · New word: wobbly (3 circles, one is the real `practice-circle-1`) · puzzle | **NEW `m8l6-which-wrong`**: A wobbly circle "Circle" vs B neat triangle "Circle"; tap the one that teaches it wrong. Built on the ActivityChoice picture tiles of `m8l2-wrong-name` (`DoodleM8L2Activities.tsx`). | Check the name, not the neatness. |
| 3 | `cant-spot` · teach · 3 | "It can't spot a wrong name. I can." · puzzle | **NEW `m8l6-find-it`**: the wrong-name practice AI's examples in a row; tap the one whose drawing and name don't agree; thumbs-down sign. The look of `m8l4-why` (examples row with name chips, `DoodleM8L4Activities.tsx`). | A person finds a wrong name. The AI never does. |
| 4 | `which-flip` · practice · 6 | Remember L3 (most alike, one line) · Studio board | **NEW `m8l6-predict-flip`** in 🔧 Lab: lock a guess (tap the triangles you think flip, or "None"), then ▶ in the board band runs all three on the practice AI; each lands with its real answer; "You guessed 2. 1 flipped." The rail shows the TV only (RailAiBox, `RailTv.tsx:71`), with no button in it. The drawings become step 7's data. | A wrong name flips some drawings, not all. |
| 5 | `be-the-ai` · unplugged · 4 | How to play · "It flips when the wrong example is its most alike one." (deck `reach`, after the run, not chanted) | On the call: the teacher holds up 3 example cards (one triangle named Circle) and a new drawing; children point at the most alike and say its name. Paper only. | It flips when the wrong example is most alike. |
| 6 | `checkpoint-1` · checkpoint · 3 | Quiz time + 3 questions (deck `check-1`, as is) | quiz | Wobbly is fine; a person finds the wrong name. |
| 7 | `count-it` · code · 6 | The tally slide (deck `code-tally`, blocks drawn as in BlockLab) | **Code, §1.1.** Tally over the 3 Lab drawings on the wrong-name AI. Before: ✓2 ✗1. | A tally counts right and wrong for us. |
| 8 | `fix-it` · practice · 6 | "Find it. Fix the name. Teach again." (deck `find-fix`, said AFTER doing it) | **NEW `m8l6-fix-name`** in 🔧 Lab (round 2 #15): the wrong example big; tap 🔺 Triangle to rename it (the drawing stays); then 📚 Teach again; the band says "Count again in BlockLab →"; ▶ the SAME program → ✓3 ✗0. The logic comes from `SneakyBoard` (`DoodleCheckTrays.tsx:37`: relabel in memory, Teach, run again), re-skinned to "name" words. **No tray words.** | Fix the name, keep the drawing, Teach again. |
| 9 | `still-flips` · debug · 4 | story ("Oh no, it still says Circle!") · puzzle | **NEW `m8l6-what-went-wrong`**: a classmate's fix. They redrew the triangle neater and kept the name Circle. Tap what is still wrong: the name / the drawing / Teach. One wrong-case per screen. | Neat drawing, same wrong name: still fooled. |
| 10 | `final-check` · checkpoint · 4 | Quiz time + 5 questions (deck `check-2` + `check-2b`) | quiz. Q5 is an act: read the tally picture and tap how many are wrong. | One wrong name reaches only drawings most alike to it. |
| 11 | `you-did-it` · celebrate · 3 | celebrate (payoff = **the child's own tally, before ✓2 ✗1 → after ✓3 ✗0**) · big ideas · cliffhanger ("What about things it was never taught?", the star) | none | none |

### 1.1 The code steps (7 `count-it` and 8 `fix-it`)

**Program (child builds it, from blocks in the palette):**
```
🟢 when green flag clicked
🔁 repeat 3 times
    🧪 test the next drawing
    📊 tally it ✓ or ✗
```
- The palette has four categories: ⚡ Start, 🔁 Loops, 🧪 Test, 📊 Tally.
- The step starts with the hat on the canvas, as robo does.
- **Fallback if the L3 repeat step has not shipped:** `🧪 test drawing 1/2/3` + `📊` ×3. The deck's `code-tally` already draws it this way. This is open question Q2.

**The data:** the tray holds the 3 triangles from step 4's Lab board, in that order.

**What the yard shows:**
- the tray with 3 cards;
- the TV labelled PRACTICE PICTURE AI;
- the lap pill (L3), scoreboard ✓ / ✗ (**NEW**), and Teach counter 📚 (L5);
- the "!" pocket (L4) faded, since it is not used today.
- Each lap: a card flies tray → TV; the TV draws its answer as a big shape (⭕ blue / 🔺 orange); the card drops into that row with ✓ or ✗; the scoreboard ticks.
- ✓ / ✗ compares the AI's answer with the drawing's TRUE name. All three are triangles, known from the pack.

**The win check.** The stage sees real runs; random clicks can't pass. `count-it` wins only when ONE ▶ run, not Check My Code:
1. tested all 3 drawings, each exactly once, in order;
2. called 📊 once per test, after that test;
3. left the scoreboard equal to the engine's real answers for that model (✓2 ✗1, pinned).

`fix-it` wins only when:
- the ledger shows the wrong example renamed to triangle with its drawing unchanged;
- a Teach happened after the rename (a new model version);
- AFTER that Teach, a full ▶ run of the same program over the same 3 drawings gave ✓3 ✗0.
- The win line on the canvas: "Right: 3 of 3. Before the fix: 2 of 3."

**Bugs the stage names** (one hint under the blocks; a red ring in the yard where it shows):

| Bug | What the yard shows | Hint |
|---|---|---|
| 📊 below the repeat, not inside | 3 cards land, the scoreboard ticks once (ring on the scoreboard) | "3 drawings, 1 tally. Put 📊 tally inside 🔁 repeat." |
| `repeat 2` | 1 card left in the tray (ringed) | "One drawing is still in the tray. Make 🔁 repeat 3." |
| 📊 above 🧪 | the first tally comes before any answer (scoreboard ringed) | "It has not answered yet. Put 📊 under 🧪 test." |
| In `fix-it`, ▶ before Teach | the same ✓2 ✗1 (📚 ringed) | "Not taught yet. Press 📚 Teach again in 🔧 Lab." |

**Records** go to the L6 ledger:
- the trials, as source `practice`;
- an `AuditRecord`-style "fix" record.

They feed the notebook page "My tally before and after the fix".

---

## 2. Lesson 7: "What about things it was never taught?" (`doodle-l7-never-taught`)

**What it teaches:**
- It still says one of its names, even for one it was never taught.
- Only a checked answer makes it happen.
- Ask: "Was it taught this name?"

The coding is the existing checked-event hat (round 3 #2). Never-taught drawing = the **star** (round 2 #5): `delivery-star` in `doodle-l7-delivery` (`packs.ts:1643`), already proven to say Triangle. Re-pin it on the L7 practice AI.

| # | id · type · min | Beats | Board / stage |
|---|---|---|---|
| 1 | `never-taught` · intro · 4 | story · Remember L6 ("Find it. Fix the name. Teach again.") · Today | none |
| 2 | `predict-star` · teach · 5 | Remember: "It can only say the names in its examples" · puzzle · "New today: it still says one of its names" | **NEW `m8l7-predict-star`**: fingers 1 Circle / 2 Triangle / 3 "I don't know" → it runs → "It says Triangle". The rail TV answers, with no button in the rail. |
| 3 | `why-a-name` · teach · 3 | Why? (it compares with every example; there is always a most alike one) · be the picture AI (point) | puzzle `m8l7-be-the-ai` (tap Circle / Triangle / its real name / "I don't know"; only the first two are its answers) |
| 4 | `checkpoint-1` · 3 | 3 questions (fish) | quiz |
| 5 | `ask-the-question` · unplugged · 5 | Teacher asks first (drawing 1) · your turn: drawings 2–4 with hand signs | on the call, no screen |
| 6 | `person-decides` · teach · 3 | People are in charge: a person decides (L1: say the right name → today: use it or not) · Concy can be wrong too; never type your name, phone or address (privacy recall, round 3) | none |
| 7 | `only-checked` · code · 8 | The when-block slide (deck `checked-only`) | **Code, §2.1** |
| 8 | `voice-speaker` · teach · 2 | Where else is AI? A voice speaker (round 4 A4) | none |
| 9 | `wrong-use` · debug · 4 | story · puzzle | **NEW `m8l7-sam-used-it`**: a classmate sorted the star into the 🔺 row "because it said Triangle". Tap the one they should not have used → "Was it taught this name? No. Ask a person." |
| 10 | `final-check` · 4 | 5 true / not true (deck `check-2`) | quiz |
| 11 | `you-did-it` · 3 | payoff = **their own gate: which drawings went through, which waited** · big ideas · cliffhanger ("What confuses it, and why?") | none |

### 2.1 Code step `only-checked`

**Program:**
```
✅ when a checked drawing is [⭕ circle]
    🧺 put it in the ⭕ row
```
- **Reused:** the hat `doodle_when_checked` (`blocks-world.ts:35`; generator :50 = `registerWhen("checked:<id>")` + `rt.awaitChecks()`).
- **Reused:** the runtime driver `awaitChecks` (`worker-runtime.ts:181`).
- **Reused:** the event bus `doodle:checked` (dispatched `WorldStage.tsx:233`, heard `AppLabPanel.tsx:884`).
- **New:** `🧺 put it in the ⭕ row` replaces `world_open` / `world_play` in this lesson's palette.
- The worlds stay in the code (they are KEEP items) but aren't offered here. Open question Q5: do we want the Ocean payoff?

**The data, in the Lab tray, prepared and pinned:**
- a circle → Circle;
- a triangle → Triangle;
- the star → Triangle;
- a circle-ish drawing it gets wrong, for a ❌ case.

**Flow** (round 5 #3):
1. ▶ → the program **listens**. The BlockLab status reads "👂 Listening… now check a drawing in 🔧 Lab"; a dot shows on the Lab tab.
2. In the Lab the child picks a drawing; the AI answers (shown in the Lab and on the rail TV).
3. The child taps one of three big buttons:
   - **👍 It fits**;
   - **👎 It does not fit**;
   - **🚫 Not one of its names**.
4. Only 👍 on a ⭕ sends `checked:circle`. The yard's gate opens and the card drops into the ⭕ row. 👎 / 🚫 send nothing: the card waits at the shut gate.

**Wins only when all three hold:**
- at least one 👍-checked circle went through **from a ▶ run**;
- the star was checked 🚫 (or 👎) and did NOT go through;
- every check matches the drawing's known truth.
  - A 👍 on the star gets "Look again. Is it a triangle?". That is the existing look-again pattern of shipped boards, and it does not count.

**Bugs:**

| Bug | What happens | Hint |
|---|---|---|
| Hat set to 🔺 | the circle check opens nothing | "Your blocks wait for 🔺. Change it to ⭕." |
| Empty hat | the gate opens and nothing drops | "Your ✅ block is empty. Put 🧺 inside." |

**The yard:** the gate is NEW. The scoreboard, lap pill and pocket are faded.

---

## 3. Lesson 8: "What confuses it, and why?" (`doodle-l8-tricky-list`)

**What it teaches:**
- The Tricky List keeps real cases.
- Every case gets a why: three reasons, three fixes.
- "Not sure yet" is honest.

Coding: one action block, `➕ add to my Tricky List`, under the L4 event (round 4 C).

**The class entry** is the triangle **on its side** (`practice-triangle-4`, rotated; `m8l5Activities.ts:42` `sidewaysDrawing`). It still fools the AI after L5 (round 4 fixes).

| # | id · type · min | Beats | Board / stage |
|---|---|---|---|
| 1 | `tricky` · intro · 4 | story · Remember L7 · Today | none |
| 2 | `the-list` · teach · 4 | The Tricky List: 4 parts · only real cases (own AI: L3 tests, L4 tricks, L5 runs; practice AI: "nothing saved there", cases we tried together) | puzzle `m8l8-goes-on` (yes / no per card, tap) |
| 3 | `three-reasons` · teach · 5 | L1 link ("It only has the examples people gave it. Today: three ways that goes wrong.") · reason 1 · reason 2 · reason 3 (each with its fix) | none |
| 4 | `checkpoint-1` · 3 | 3 questions | quiz |
| 5 | `sort-reasons` · unplugged · 5 | three prepared cases; fingers 1/2/3, flat hand = not sure yet | on the call |
| 6 | `look-first` · practice · 5 | "Which reason? Look first." | **NEW `m8l8-which-reason`** in 🔧 Lab. One question per screen: What is it really? → Was it taught this name? → Do its most alike example's drawing and name agree? → reason 1 / 2 / 3 / 🤚 not sure yet. Four big buttons. |
| 7 | `my-list` · code · 8 | "Not sure yet is honest" · the add-block slide | **Code, §3.1** |
| 8 | `wrong-reason` · debug · 4 | puzzle | **NEW `m8l8-check-the-why`**: a classmate gave the class entry reason 2 (wrong name). Look at its most alike example: drawing and name agree → reason 1. |
| 9 | `final-check` · 4 | 5 true / not true | quiz |
| 10 | `you-did-it` · 3 | payoff = **their own list with its reasons** · big ideas · cliffhanger (visitors) | none |

### 3.1 Code step `my-list`

**Program:**
```
🟢 when green flag clicked
🔁 repeat 3 times
    🧪 test the next drawing
😮 when it's fooled
    ➕ add to my Tricky List
```

**The data:** the child's saved cases, or the practice set if there are none.
- **Own picture AI on this device:** L4's saved tricks, read with the same helper L5 uses, `myTricks` (`m8l5Activities.ts:49`). If there are fewer than 3, it tops up from the class cases.
- **Practice picture AI:** the triangle on its side, the star, and the L6 wrong-name triangle.
- **"when it's fooled" fires on the child's own name ≠ its answer**, never on the AI alone (from the coding-screens README "Event truth").

**Then, in the Lab:** each new list entry shows as a card. The child taps reason 1 / 2 / 3 / 🤚, and that writes the `reason` event (§7).

**The yard:** the "!" pocket becomes **TRICKY LIST** (round 6). Each card carries its reason number, or 🤚.

**Wins only when:**
- one ▶ run tested all 3;
- **exactly** the fooled ones are on the list;
- every new entry has a reason or "not sure yet".

**Bug:** ➕ placed straight under the loop. A right one lands on the list, ringed red. Hint: "A right one went on the list. Put ➕ under 😮 when it's fooled."

**The deck must change.** Deck 8 `code-add` and deck 10 `code-whole` put ➕ under the flag. This plan follows rail-world (➕ under 😮). See Q6.

**Reused:**
- `addTricky` (`ledger.ts:252`);
- `trickyView` (`fold.ts:209`);
- `TrickyListModal` / `TrickyDecision` (`DoodleTrickyList.tsx:42`, `:91`), reworded for the new lessons. No "Concy" owner label.

---

## 4. Lesson 9: "Does it work for other people?" (`doodle-l9-other-people`)

**What it teaches:**
- Other people draw differently, so their drawings are a harder test.
- My Tricky List helps me predict.
- "Does it work for everyone?" Data. Check before you say yes.

Coding: repeat 3 over the visitor drawings; the scoreboard becomes a picture graph; the mailbox replaces the tray (round 6).

**The visitor pack (round 2 #18): NEW `doodle-l9-visitors`.**
- About 6 drawings "by another class", none of them `sam-sideways` (deck 9 fix).
- At least one is drawn like the class entry (on its side), so prediction from the list can come true.
- Results are pinned in a test.
- `doodle-visitor` (`packs.ts:1666`: wobbly circle, sideways triangle, cloud) is a starting point, but the cloud is an L7 "never taught" case. Keep it out of the graph, or show it as 🚫.

| # | id · type · min | Beats | Board / stage |
|---|---|---|---|
| 1 | `visitors` · intro · 4 | story · Remember L8 (the list, the class entry) · Today | none |
| 2 | `draw-differently` · teach · 4 | three houses · harder test | puzzle `m8l9-how-many-ways` (count, tap) |
| 3 | `checkpoint-1` · 3 | 3 questions | quiz |
| 4 | `predict-test-update` · teach · 3 | Predict. Test. Update. (the three moves) | none |
| 5 | `predict` · practice · 5 | watch me first (teacher, one entry) | **NEW `m8l9-predict`** in 🔧 Lab: the mailbox's 3 visitor drawings + the child's own list. Tap the drawing that might trick it, then the entry that told you. No hints. |
| 6 | `test-visitors` · code · 8 | the repeat-over-visitors slide | **Code, §4.1** |
| 7 | `update` · practice · 4 | "The list changes. The picture AI does not." | **NEW `m8l9-update`**: per result, one of: add to that entry / new entry / fit (round 4 dropped "a hard try that fit" from L8 sorting; see Q8). It writes `add` + `reason` events. |
| 8 | `data` · teach · 5 | "Data: the things we collected. Here, our results." · predict the next from the graph (thumbs) · "Does it work for everyone?" + a voice helper | puzzle `m8l9-next-from-graph` |
| 9 | `everyone` · unplugged · 4 | "It works for my drawings, not yours": two children draw the same name on paper and hold them up; the class predicts which is the harder test | paper |
| 10 | `who-said-everyone` · debug · 4 | puzzle | **NEW `m8l9-says-everyone`**: "My drawings all fit, so it works for everyone!" Tap what is missing: other people's results (the graph). |
| 11 | `final-check` · 4 | 5 true / not true (deck `check-2`; line E = act on the graph) | quiz |
| 12 | `you-did-it` · 3 | payoff = **their picture graph** · big ideas · cliffhanger (ship day) | none |

**Lesson 9 is 12 steps.** To get to 11, fold step 9 into step 8; that is open question Q9.

### 4.1 Code step `test-visitors`

**Program:**
```
🟢 when green flag clicked
🔁 repeat 3 times
    🧪 test the next visitor drawing
    📊 tally it ✓ or ✗
```

**How it runs:** the TV answers each one. The ✓ / ✗ comes from the child's check in the Lab: big 👍 / 👎 buttons, one drawing per screen. Each check adds one square to the yard's picture graph. The squares are the "data".

**Wins only when:**
- one ▶ run tested 3;
- the child checked all 3;
- the checks match the known truth.
  - A mismatch gets "Look again".
  - A flat-hand "Not sure" counts as an honest answer, but adds no square.

**Bug:** `repeat 2` leaves one letter in the mailbox, ringed. Hint: "One visitor drawing is still in the mailbox. Make 🔁 repeat 3."

---

## 5. Lesson 10: "Ship day: can I explain my AI?" (`doodle-l10-ship-day`)

**What it teaches:**
- How it learned and answers.
- One real result, checked.
- What still tricks it, and why.

Coding: the whole program, replayed one scene at a time (round 5 #4). The step ends in the **portfolio project** (§8).

| # | id · type · min | Beats | Board / stage |
|---|---|---|---|
| 1 | `ship-day` · intro · 4 | story · Remember L9 · "An honest explanation says what still tricks it." | none |
| 2 | `four-parts` · teach · 5 | 4 parts · how it learned (never assumes the child taught in L5 / L6) · how it answers | none |
| 3 | `checkpoint-1` · 3 | 3 questions (B = thumbs act on a drawing) | quiz |
| 4 | `watch-me` · teach · 4 | the teacher explains the practice picture AI, one build at a time | none |
| 5 | `my-result` · practice · 5 | sentence starter | **NEW `m8l10-pick-result`** in 🔧 Lab: picks from the child's notebook (real trials, L3–L9). Shows I thought / It said / I checked. On the practice AI it is marked "tested on the practice picture AI" (round 2 #2). |
| 6 | `still-tricks` · practice · 5 | pick your "because" | **NEW `m8l10-pick-tricky`**: one Tricky List entry + its reason. If none, the next-test card ("It fit every drawing I tried, so next I would test ___"). |
| 7 | `say-it` · unplugged · 5 | each child says their 4 parts on the call, using sentence starters | on the call |
| 8 | `whole-program` · code · 6 | "My whole program" | **Code, §5.1** |
| 9 | `fix-the-explanation` · debug · 4 | puzzle | **NEW `m8l10-honest`**: a classmate's explanation hides the wrong result / says "it sees circles like me". Tap the part that is not honest. |
| 10 | `final-check` · 4 | 5 questions (deck `check-2` + `check-2b`) | quiz |
| 11 | `ship-it` · celebrate · 4 | payoff = **the portfolio card being saved** · "What would you teach an AI to sort, to help people?" (round 4 A4) · take-with-you (3 ideas) | portfolio save |

### 5.1 Code step `whole-program`

**The program is carried forward** from L6 + L8 + L9 (`seed.carry`-style, like `WorldConfig.seed`, `schema.ts:1353+`), plus the L7 stack. Every yard part is used.

**How it runs:**
- ▶ runs it once on ONE new visitor drawing.
- The rail replays one scene at a time: test → tally → fooled? → list → gate.
- The teacher ⏭ steps a scene at a time.

**Wins** on one full ▶ run with every stack firing at least once, on real answers.

**There is no new block.** The deck slide `code-whole` must lose "Lesson 9: repeat" (repeat is L3; see Q6).

---

## 6. "My AI notebook" (round 4 A5): what each lesson saves

**Where it lives:** one `notebook` page per lesson, derived from that lesson's ledger. It is a fold, with **no new stored type**, plus one tapped reflection.
- The reflection is stored as an `artifactEvents` item, with kind `notebook-reflection`.
- That kind needs to be added to `ArtifactEventSchema`. It follows the same expand-first rule as §7.

| Lesson | Its page (from real work) |
|---|---|
| L6 | my tally before → after the fix (✓2 ✗1 → ✓3 ✗0), the example I fixed |
| L7 | my gate: what went through, what waited (the star) |
| L8 | my Tricky List with reasons |
| L9 | my picture graph of visitor results |
| L10 | picks from all of them (§8) |

---

## 7. The L8 Tricky List "reason": data contract (class C)

**Today's facts** (each read in this run):
- **The Tricky List is already event-sourced.** In `client/src/lib/doodle/types.ts:173-180`, `TrickyEvent` = `add` / `dismiss` / `status` / `star` / `remove`. It lives in each lesson's ledger, `DoodleLedger.tricky`, at :197.
- **Item schemas are `.strict()`.** In `client/src/lib/doodle/schema.ts:103-108`, `TrickyEventSchema` is a discriminated union, and each variant is `.strict()`.
- **Validation is per item.** `sanitizeLedger` (`fold.ts:62-100`) validates **item by item**: an unknown or extra-field item is rejected ("one bad item costs one item").
- **Merge validates both sides.** `mergeDoodleLedger` (`merge.ts:17-44`) sanitizes BOTH the server and the local copy before the union. It runs on hydrate (`store.ts:1995`, `:2049`, `:2238`), and the result is what autosave writes back.
- **The server treats the blob as opaque JSON.** Teachers go through `project_states` via `PUT /api/state/:projectId` (`state.routes.ts:102`, `state: z.record(z.any())`). Students go through `student_progress.extra` (`play.routes.ts:286`). There is no SQL column.

**The risk in one line.** A client that does not know the new shape will drop the item on read, and its next autosave writes the ledger back **without it**. So a stale tab erases reasons. That is real data loss, even with no SQL migration.

**Design: a new event kind.** Not a new field on `add`.
```ts
// types.ts
export type TrickyReason = "no-example" | "wrong-name" | "never-taught" | "not-sure";
| (TrickyBase & { kind: "reason"; entryId: string; reason: TrickyReason; taskId?: string })
// schema.ts
z.object({ ...trickyBase, kind: z.literal("reason"), entryId: id,
  reason: z.enum(["no-example","wrong-name","never-taught","not-sure"]), taskId: z.string().max(64).optional() }).strict()
// fold.ts: trickyView → entry.reason = the latest-`at` reason event for that entry (undefined = "no reason yet")
```

**Why a new kind:**
- An extra field on `add` makes OLD clients reject the whole `add`, because of `.strict()`. Then the **entry itself** vanishes, and so does what it points at.
- A new kind loses at most the reason, never the entry.
- A re-tap is a new event. The latest one wins, which keeps the union-by-id merge trivially correct.
- The values are stable ids, not words. The words "No example drawn this way" / "An example with the wrong name" / "A name it was never taught" / "Not sure yet" live in the UI only.

**Expand / contract:**
1. **EXPAND (ship first, with no writer).** This is best done in the L1–L5 coding follow-up release, which reaches production before L6–L10.
   - Add the schema + fold reader for `kind: "reason"`.
   - Harden `sanitizeLedger` so an **unknown tricky `kind` is kept raw**, not dropped. Unknown items pass through untouched, and the fold ignores them. Then the NEXT new kind can't be erased by a stale client either.
   - Tests:
     - an old-shape ledger round-trips unchanged;
     - a ledger with `reason` events survives `mergeDoodleLedger` both ways;
     - a ledger with an unknown kind survives a sanitize → merge → serialize cycle.
2. **WRITE.** L6–L10 release, L8 onward: the Lab reason buttons write `reason` events. The teacher panel's carry rows (`rooms.routes.ts:508-528`) already include every doodle ledger. The peek shows "why" next to each entry.
3. **CONTRACT.** Nothing to remove. Never delete or rename a `TrickyReason` value. A new reason = a new value, shipped expand-first.

**Other rules:**
- **Caps:** `CAPS.trickyPerModule` = 40 live entries (`types.ts:221`). Add a per-entry cap on reason events, for example to keep the last 5. This stops an endless re-tapper growing the blob, since autosave runs every 500 ms (`state.routes.ts:99`).
- **Rollback:** a code revert does NOT undo stored events. After step 2 has written reasons, **do not revert step 1**: a reverted client erases them on its next save. The rollback for a bad L8 release is to revert the L6–L10 merge only. The expand code stays. Put that sentence in the PR.
- **Release class C checklist:**
  - this ADR in `docs/` before coding;
  - tests above;
  - a critic pass against the real files;
  - a staging rehearsal: an old tab + a new tab on the same student, tap a reason in the new tab, then confirm the old tab doesn't erase it;
  - human review.
  - There is no SQL migration, so no schema-diff, but say so explicitly in the PR.

**Not verified:** whether a Tricky entry's `cardId` resolves when the card lives in ANOTHER lesson's ledger (L3 / L4 / L5 cases listed from L8). Read `fold.ts` `trickyView` / card lookup before building L8.

---

## 8. The L10 portfolio

**Today:**
- `portfolioLesson` exists in the catalog (`client/src/data/catalog/modules.json:174` for `agent-l10-handover`; reader `client/src/lib/catalog.ts:79-80`). The `teach-the-machine` module (:148-168) has none.
- `PortfolioPage.tsx:137-200`: a portfolio card gets a Portfolio chip and, once done, an "Open project" icon. That icon opens `/projects/<id>`, **the lesson itself**, in a new tab. The comment at :188-190 says this is a stand-in "until the shareable project page exists".
- Students can read any of their own lesson rows: `GET /api/play/progress?projectId=` (`play.routes.ts:159-171`) and `/progress/all` (:149). Teachers can read theirs: `GET /api/state/:projectId` (`state.routes.ts:70`).

**Option A: an in-app project page (signed-in, read-only).**
- A new route, for example `/portfolio/:projectId`, inside the AuthGate.
- It renders the child's explanation from **one** `PortfolioSnapshot` (§8.1), built at "Ship it" in L10:
  - the 4 parts in the child's chosen cards;
  - the program, as a static block picture + the yard replay;
  - the notebook pages.
- The snapshot is saved in the L10 row (`extra`). The page fetches only that row, so it works on any device the child is signed in on.
- No new table, no public data. The Open icon points here.
- **Size: M.** Release class B, plus A for the card change.

**Option B: a public share link.**
- A new table (`shared_projects`: token, owner, frozen snapshot, revoked_at), an API to create / revoke, and a public route `/s/:token` beside `/u/:handle/a/:slug` (`App.tsx:106`).
- **Size: L.** Release class C: migration, auth, public exposure of child work.
- It needs child-safety review: drawings are fine, but free-text sentence starters can hold names. It also needs a parent / teacher consent rule.

**Recommendation: A now, built so B is one additive step later.**
- It meets round 2 #1: "lives in the app's Portfolio page… Sharing comes later, as a link".
- It keeps every child-data question out of this release.
- B can later freeze the same `PortfolioSnapshot` behind a token without changing the page.

**Also:**
- Set `portfolioLesson: "doodle-l10-ship-day"` on the module (`gen-catalog.mjs:107` checks that it is one of the lessonIds).
- A practice-AI child's snapshot carries `practice: true`, and the page says "tested on the practice picture AI" (round 2 #2).

### 8.1 `PortfolioSnapshot` (sketch)
```ts
{ v: 1, lessonId: "doodle-l10-ship-day", at, ai: "mine" | "practice",
  parts: { learned: {exampleCardIds}, answers: {}, result: {trialRef, thought, said, checked},
           tricky: {entryRef, reason} | {nextTest: string} },
  program: { blocklyXml, yardReplay: TraceStep[] }, notebook: NotebookPageRef[] }
```
- It holds refs, plus a frozen copy of the few drawings it shows (b64 ≤ 1368 chars each; `DoodleCard`, `types.ts:42`), so the page never needs the other lessons' rows.
- The b64 copy keeps it at about 15–30 KB. That is under the API body cap. This matters: the codelab 413 incident came from oversized base64.

---

## 9. Removing the old storyline lessons

Searcher inventory, this run. The counts are grep counts.

**Delete:**
- **Lessons:** `doodle-l1-two-jobs`, `doodle-l2-teach-it`, `doodle-l3-tester`, `doodle-l4-which-way-up`, `doodle-l5-mixed-up-tray`, `doodle-l6-mystery`, `doodle-l7-make-it-do`, `doodle-l8-studio-swap`, `doodle-l9-ready-for-guests`, `doodle-l10-expo`. That is the JSON, plus `doodle-l1-two-jobs-slides.ts`, `doodle-l2-teach-it-slides.ts` and `doodle-l3-l6-slides.ts`.
- **Their ids in:**
  - `projects/index.json` (:42, :48–56);
  - `catalog/modules.json` (:158–167);
  - `catalog.generated.json`;
  - `concept-index.generated.json`;
  - `data/modules/teach-the-machine.json`;
  - `projects/onboarding.ts` (:18, :24–25, :514–541);
  - `DoodleRecordDiagrams.tsx` (:42–58);
  - `DoodleInteractionsE.tsx`;
  - `ProjectWorkspacePage.tsx` (:203, :206);
  - `devSeed.ts`;
  - `preview-doodle.tsx`;
  - scripts.
- **The lock file:** drop the ids from `catalog-ids.lock.json`, with a written exception in ADR-001 "Exceptions". This is the comic-origin recipe: **no alias, no DB deletes**. PortfolioPage already skips cards whose lesson is gone.
- **Old-only boards, after checking that no new lesson reaches them:** `DoodleTrickCards`, `DoodleTrayReview`, `DoodleFixBoard`, `DoodleFriendBoards`, `DoodleBoothBoards`, `DoodleTestDesigner`. Delete any old-only DoodleBench modes (check, sneaky, trick, fix, learn, guide, route, star, teachone, claim, nexttest, question, demo, list, sort, live) **only** where unreferenced.
- **Labels:** "Concy's practice AI" (`packs.ts:1543`, `ledger.ts:225`, `DoodleBench.tsx:393`, …) and "Concy's trays" (`packs.ts:1587`, `schema.ts:1300`), per round 2 #19. Rename the pack titles to "Practice picture AI" where a pack is KEPT.
- **Tests that pin old ids:** `peekNeverBlank.test.ts`, `catalog.test.ts`, `ledger.test.ts`, `stepTries.test.ts`, `trays.test.ts`. The deck-examples tests MOVE to the new lessons (round 2 #19); they are not deleted.

**KEEP**, required by round 3:
- `WorldStage.tsx` (imported by `AppLabPanel.tsx:26`, `SproutSidebar.tsx:47`);
- `blocks-world.ts` (`doodle_when_checked`, `world_open`, `world_play`);
- `TOOLBOX_WORLD` (`toolbox.ts:1075`, name `world-l7` at :1085);
- `DoodleCheckTrays.tsx` (SneakyBoard :37, CheckTrays :162).

**Also keep** what the new lessons use:
- `DoodleBench`, `DoodleStudioTask`, `DoodleTrickyList`, `DoodleReference*`, `DoodleExampleWorkshop`, `DoodleInteractionsE`, `DoodleStoryDiagrams`, `DoodlePictureLessons`;
- the packs `doodle-l1-teacher`, `doodle-practice`, `doodle-l4-tricks`, `doodle-l5-kinds`, `doodle-l7-delivery` (the star), `doodle-visitor`, `doodle-l1-name-check`, `doodle-l3-guest-*`.

**Packs that become unused:** `doodle-l6-sneaky`, `doodle-l6-silly`, `doodle-l9-friend`. Keep them while their tests document the engine facts, or delete them with their tests together.

**Art:**
- `client/public/tiny/doodle/m8l1..m8l5` (1.7–3.1 MB each) is used by the new lessons.
- Folders used only by the old lessons need a per-file check before deleting. About 13 MB sits at the top level; `beats/` is 17 MB. The per-file split was not checked.

**Keep the `DOODLE_LESSON_ORDER` trap in mind.** The fold sorts ledgers by `index.json` order (`doodleWorld.ts:52`). `m8l3Activities.ts:1-13` already works around old lessons sitting after L2 in index order. Removing them makes the order clean. The new L6–L10 must be appended in order after `doodle-l5-make-better`.

---

## 10. Order of work, sizes, risks

**Order:** L6 → L7 → L8 → L9 → L10, strictly, since each reads what the one before saved. The 0.1 kit must exist first.

| # | Work | Size | Class | Depends on |
|---|---|---|---|---|
| 0 | Kit from the main session (§0.1) + L1–L5 coding follow-up | (theirs) | B | none |
| 1 | **Expand** release for `reason` + `notebook-reflection` + unknown-kind passthrough (§7). Ride the L1–L5 follow-up release if possible. | S | C | none |
| 2 | L6 pack search + pin test (`doodle-l6-wrong-name`) | S | A | none |
| 3 | L6: 4 boards, tally block + scoreboard part, builder, onboarding, art | L (≈4–5 d) | B | 0, 2 |
| 4 | L7: put-in-row block, gate part, 3 boards, Lab check buttons wired to `doodle:checked` | M (≈3 d) | B | 0, 3 |
| 5 | L8: reason buttons, add block, pocket → list, 2 boards, cross-ledger cases | L (≈4 d) | **C** (writes `reason`) | 1, 4 |
| 6 | L9: visitor pack + pin, mailbox + graph parts, 3 boards | M–L (≈4 d) | B | 5 |
| 7 | L10: snapshot, project page (Option A), replay mode, 3 boards | L (≈5 d) | B | 6 |
| 8 | Remove old lessons (§9) + test moves | M (≈2 d) | B | 3–7 (same release) |
| 9 | Release: one PR from production, staging play of all 5, demo pixel sweep, fresh-child walk, G6-8 critique, `verify-release` on preview and prod | M | B/C | all |

**Rough total:** 4–5 weeks of build after the kit lands, before review rounds.

**Risks:**
1. **The kit slips, or its contract changes.** Every code step depends on it. Mitigation: build boards and packs (rows 2–3 boards) in parallel. Wire the code steps last.
2. **The two-centre-tab change touches `EditorTabs` / `ProjectWorkspacePage`.** Those are heavy files. The change could break the "Files panel only for file lessons" rule (CLAUDE.md §7) or other lessons' tabs. Test BlockLab drag in the new tab (§7 CSS zoom note).
3. **Engine facts.** "Only some flip" (L6), "the star says Triangle" (L7) and the visitor results (L9) must be **pinned by tests on the exact AI** each child can meet: the practice AI, AND a typical own AI. An own AI can make L6's flip differ. L6 therefore uses the practice AI only, which is the deck's decision.
4. **Same-device own AI.** L8–L10 lean on saved cases. They exist only where the earlier rows are loaded. See Found #3: fetch them through the existing endpoints.
5. **Stale-client erasure** of new ledger items (§7). Expand first.
6. **Shared-screen legibility.** The yard at 389 px is watched at about 0.7× on a child's tablet. Keep card drawings ≥ 46 px and the TV answer ≥ 90 px. No words in the yard except one label.
7. **Removal blast radius.** Over 60 references across tests, catalog and scripts. Do it in the same release, so the module never lists old and new L6–L10 together.

**Confidence:**
- **Verified, this run, with file:line above:**
  - the tricky schema is strict and validated per item;
  - merge sanitizes both sides;
  - there is no `highlightBlock`;
  - EditorTabs has a single app-lab slot;
  - the not-yet pill is 12 px truncate;
  - the existing hat / generator / driver / event bus;
  - SneakyBoard's relabel-and-Teach flow;
  - `doodle-l6-sneaky` flips all three (from the pack comment);
  - the portfolio card opens the lesson;
  - students can GET any of their rows;
  - the teacher brief limits.
- **Inferred:**
  - that a stale tab's autosave writes the sanitized ledger back (store.ts hydrate → autosave; I read the merge call sites, not the save path);
  - that the L3 / L4 / L5 follow-up will name its blocks as drawn here.
- **Guessing (needs an OK):**
  - the size estimates;
  - that a 1-of-3-flip seed set exists for the chosen practice AI (the pack search proves it or not).

---

## 11. Open questions for Suneet (all together)

1. **Portfolio:** OK to build Option A (an in-app project page, signed-in) now, and the public share link (Option B) later? (§8)
2. **Repeat in L6:** L6's program uses `🔁 repeat 3` (rail-world), which assumes the L3 repeat step ships first in the L1–L5 follow-up. If it doesn't, L6 uses three test blocks (the deck's `code-tally`). Which?
3. **The L6 practice AI:** build the wrong-name pack on the **6-example** practice AI that shipped L3 / L4 show (`doodle-l1-teacher`), or on the 4 + 4 `doodle-practice` (L5's sideways triangle comes from it)? I recommend the 6-example one, so the examples row children see is the same one they already know.
4. **The block's words:** the real hat says "🟢 when green flag clicked" (`blocks.ts:75`). Round 4 lists "when ▶ clicked" as the coding word. Keep the block's real words on decks and boards?
5. **L7's payoff:** the existing `world_open` / `world_play` (Ocean, fish swims) is on deck 7 `checked-only`, but the Sorting Yard has a gate and rows instead. Drop the worlds from L7's palette (they stay in code), or keep one world as the reward behind the gate?
6. **Deck code-slide fixes needed before L8 / L10:**
   - deck 8 `code-add` and deck 10 `code-whole` put ➕ straight under the flag, so every drawing would be added. This plan puts it under 😮 when it's fooled.
   - deck 10 `code-whole` says "Lesson 9: repeat" (repeat is L3).
   - deck 9 `code-repeat` says "New: repeat".

   Update the decks to match?
7. **Expand-first timing:** may the `reason` schema expansion (no writer) ride the L1–L5 coding follow-up release, so it reaches production before L8 can write?
8. **"A hard try that fit":** round 4 dropped it from L8's sorting, but deck 9 `update` still offers "Add it: a hard try that fit". Keep it in L9's update board as an entry WITHOUT a reason, or drop it from L9 too?
9. **L9 length:** 12 steps. Fold the paper "works for everyone" game into the data step (11 steps), or keep 12?
10. **The tab name:** code lessons get "🔧 Lab". Shipped L1–L5 boards say "Studio" (`ProjectWorkspacePage.tsx:3529`). Rename L1–L5's tab to Lab in the follow-up, so children never see two names?
11. **The Teach counter (📚):** count examples (stays at 7 in L6, where a rename adds none), or count Teaches (goes 1 → 2)? A rename-and-Teach that leaves 📚 unchanged may confuse children.
12. **L6 story art:** the screens reuse L5's cliffhanger picture (`m8l5/name-tag.jpg`) as a stand-in. Make new L6 art (4–5 onboarding + 4–5 in-lesson images, per the image minimums) before the build, as for L1–L5?
