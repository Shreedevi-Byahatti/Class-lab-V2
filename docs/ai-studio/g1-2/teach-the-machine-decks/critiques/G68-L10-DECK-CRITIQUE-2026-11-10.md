# G6-8 critique: Teach the Machine Lesson 10 deck, "Ship day: can I explain my AI?"

**Date:** 10 November 2026. **Reviewer:** G6-8 session (review only; nothing edited).

## 1. What I read

- Deck: `/Users/suneetjagdev/class-lab-doodle-l1/docs/ai-studio/g1-2/teach-the-machine-decks/lesson-10/project/` (`deck.json`, all 19 `slides/*.html`, every `<aside>`), plus all 19 `shots/*.png` (viewed as contact sheets).
- Contract: `TEACH-THE-MACHINE-MODULE-OUTLINE.md:65` (L10 row), with rows L8 (`:63`) and L9 (`:64`).
- Deck brief: `teach-the-machine-decks/BRIEF.md`.
- Objectives doc: `TEACH-THE-MACHINE-LEARNING-OBJECTIVES.md`, decisions (`:22-28`), L10 row (`:52`), portfolio table (`:54-69`), build table (`:71-80`).
- Code, read only: `client/src/lib/trainer/engine.ts:161-190`; `client/src/lib/doodle/schema.ts:48-78, 95-108`; `client/src/lib/doodle/trickCards.test.ts:1-20`; `client/src/lib/blockly/stages/DoodleBench.tsx:383, 405-415, 523`; `client/src/lib/doodle/fold.ts:51, 159-162`.

**Could not check:**
- Whether any screen today lists a child's past tests so they can choose one (not checked).
- When exactly the bench's catch-up note appears (`DoodleBench.tsx:406` condition read; `benchOwner` not traced).
- Rendered reveal timing. Shots show reveals already open.
- No probes were needed. No new engine claim is made below.

## 2. Verdict

**PASS with fixes.** The deck is faithful to the outline row. It is honest about wrong results, never implies voice recording, and never prints an AI result as fact. No P0.

But the G1 Part 4 frame assumes something tricks the AI, and the fallback lives only in notes. Several notes also assume product that is not built (portfolio, any-device carry, stored Tricky reasons) with no paper route. Six P1s, all copy or notes fixes.

## 3. Findings

### P1

**P1-1. `still-tricks`, `your-turn` (and `today`, `learned` notes): the fallback frame is not on any slide.**
- Slide text is only "It still gets tricked by ___ because ___." The fallback is in notes only (`still-tricks.html:31`, `next-test.html:32`, `learned.html:22`), worded two ways ("I tried ___ and it still fit…" vs "It fit every drawing I tried…").
- `next-test.html:30` says the next-test sentence is "optional for Grade 1". `next-test.html:32` says it IS Part 4 for a child whose AI fit everything. Those contradict.
- **Why it matters:** decision 5 makes G1 sentences "chosen sentence frames" (objectives `:28`). A 6-year-old can only choose a frame they can see. A child whose list has only hard tries that fit is pushed to invent a trick. That breaks the lesson's own rule ("Never make one up", `one-result.html:30`).
- **Fix:** on `still-tricks` and `your-turn`, add a second frame card under Part 4: **"It fit every drawing I tried, so next I would test ___."** Use this exact wording in all four notes. Change `next-test.html:30` to "Optional for Grade 1, unless it is their Part 4."

**P1-2. `check-1` notes, line 3: "a cat is a kind we never taught" (`check-1.html:16`).**
- R1: "kind" is a way of drawing a taught name. A cat is an untaught NAME.
- **Why it matters:** L10 is where the module's words set. Mixing them blurs reason 1 ("no example like it, teach that kind") with reason 3 ("a name it was never taught") on `why-reasons`, the very slide where a child chooses their "because".
- **Fix:** "LINE 3, YES: Cat is a name we never taught. It still says one of our names. That is why a person decides."

**P1-3. `still-tricks` notes: "Pick one entry" (`still-tricks.html:25`) can pick a fixed entry.**
- Tricky entries carry status `tricky | fixed | outside` (`schema.ts:101`).
- **Why it matters:** "It still gets tricked by ___" is false about an entry the child fixed in L5 or L6. On a lesson about honest claims, the frame produces a wrong claim.
- **Fix:** add "Pick an entry that still tricks it, not one you fixed. A fixed one can be your before and after."

**P1-4. `portfolio`: the title and SAY promise a screen that may not exist.**
- Title: "It is saved as my project". `portfolio.html:30`: "You can open it again".
- `portfolio.html:40` says only "Check it exists before teaching this lesson live." That gives no fallback, which R6 requires. The portfolio is unbuilt and release class C (objectives `:78`).
- **Why it matters:** a child is told a fact that is false that day.
- **Fix:** add a notes line. "IF the project screen is not built yet: skip the save step. Say 'Your explanation goes on your ship day sheet.' Each child keeps a paper sheet with four parts: drawings of their examples, the circled sentence parts, the teacher's written words, and their Tricky List entry. Do not say 'you can open it again'."

**P1-5. `your-turn` and `one-result`: "Open your own work" (`your-turn.html:16`) assumes the any-device carry.**
- Work carries in the same browser only (objectives `:75`, R6).
- On another device the bench tests the prepared AI. Its only signal is a catch-up note: "You have not taught your own AI yet, so you are testing mine." (`DoodleBench.tsx:523`).
- **Why it matters:** a child could present the prepared AI's answer as "one real result" from their own AI. That is an invented result that no one meant to invent.
- **Fix:** add a notes line. "Before any test, check that Part 1 shows the child's own examples. If it says 'testing mine' or shows someone else's examples, do not test. Use the child's saved paper result from an earlier lesson instead."

**P1-6. `still-tricks` and `why-reasons`: the notes assume the product holds the reason.**
- `still-tricks.html:30` says "What reason does your list give?". `why-reasons` says "Point to the reason your Tricky List entry has."
- A Tricky entry stores the card, what it said and a status. It has no reason field and no "hard try that fit" (`schema.ts:104`, R6).
- **Why it matters:** a child looks at the screen, finds no reason, and the teacher supplies one. That removes the "you don't suggest the reason" help-taken-away.
- **Fix:** add "The reason is on the paper list from Lesson 8, not on the screen. Hard tries that fit are on paper too."

### P2

- **`check-1` notes, line 2 (`check-1.html:15`):** "Some other AIs, like Concy, can say they're not sure." R3: this depends on an unstarted Concy prompt change. Fix: drop "like Concy", or add "(DEPENDS on a Concy change not built yet; do not demo.)"
- **`honest` (`honest.html:10`) and `check-3` (`check-3.html:14`) notes:** "Every AI in this room still gets something wrong." This is true in principle (it must give a taught name to any untaught one, `engine.ts:182-183`). But it tells a child whose tries all fit that they missed something. Replace with "Every picture AI can be wrong, even where we haven't found it yet."
- **`check-3` notes, line 3 (`check-3.html:16`):** "or even make one worse". R4: there is no proven "got worse" case. Fix: "A new example can change some drawings and leave others wrong. We only know about the drawings we tried again." Keep "worse" only as a marked teacher line.
- **`watch-me` notes (`watch-me.html:35`):** the before-and-after candidate is from a different AI (`doodle-practice`, L5). It is not pinned (G6-8 probe only), and the slide has no slot for it. Delete it.
- **`watch-me`, Part 3:** no candidate is named. Suggest the tall thin triangle on `doodle-l1-teacher`, which comes back Triangle (pinned, `trickCards.test.ts:10, 16-18`). Part 4's candidate (upside-down gets Circle on the same AI) is pinned at `trickCards.test.ts:12-14`. Good.
- **`portfolio` notes:** "Before and after: only if you really tested…" relies on a child's memory. Name the proof instead: a before-and-after record in the product (`ChangeRecordSchema`, `schema.ts:70-78`) or the child's L5 same/changed sheet.
- **`your-turn` notes:** `:20` "A Grade 1 child picks the sentence parts" and `:21` "don't offer answer choices" read as contradictory. Fix: "The parts they pick from are their own: their drawing, their check, their list entry, the three reasons or 'not sure yet'. Never suggest which."
- **`check-1` lines 2-3 echo the slide just before.** `how-answers` card 3 says "It always says one of my names", and its ASK asks "Can it say I don't know?" (R5 echo). Fix: replace line 3 with the real misconception "…can say a name I never gave it." (answer: Stop).
- **`one-result` frame:** "…and we checked ___" filled with "does not fit" is clumsy to say aloud. Read it as "and we checked: it fits / it does not fit / not sure".
- **`next-test` notes, `:28`:** "a kind we never tested" can be heard as an untaught name. Use "a way of drawing we never tested (like turned)".
- **KEY lines run 30-31 words** on `check-1`, `one-result` and `still-tricks`. Trim each to about 20.
- **Layout:**
  - `today` leaves about the bottom 45% empty (shot 02).
  - `four-parts` and `learned` cards are half empty below their text (shots 05, 18).
  - `watch-me` shows 66 words at once with no reveals. Pop the four cards one by one, which also helps flag (c).

## 4. Rulings on the builder flags

**(a) Fallback frame.** It must be on the slide. Sentence frames exist for children, and decision 5 makes a G1 child choose a frame. A frame visible only to the teacher cannot be chosen, and the only visible frame presumes a trick. Put "It fit every drawing I tried, so next I would test ___." on `still-tricks` and `your-turn` (P1-1). Also add it to the outline's L10 G1 cell (`OUTLINE.md:65`) as an outline update.

**(b) Stale objectives row.** R7 applies. The objectives doc's L10 row (`:52`, `:54-69`) still says "Doodle Expo", "teaching cards" and "live test on a visitor's drawing", and uses a different frame. The deck correctly follows the outline. This is a doc-update item for G1-5. The one thing worth carrying from the old row into the outline is its fallback frame (see a).

**(c) Watch-me model.** Acceptable. Modelling the form on a different AI is a worked example, not help with the child's own answers. The outline's help-taken-away covers the child's turn, not a teacher demo. The deck already uses the prepared AI (`watch-me.html:31`).

Three things keep it from becoming a script:
- Reveal the cards one at a time. Then move to `your-turn`, which shows blank frames only, so the model's words are off screen.
- The child points to their own drawing or entry before speaking.
- If a child's sentence matches the model, ask "Show me that on your list."

This matters most for Part 4. The model's upside-down case is the case most children met in L4, so copying would look real.

**(d) Build dependencies.** All four are dependencies, not deck defects (R6). The notes must give a fallback for each:
- **Portfolio unbuilt:** a paper "ship day sheet". Do not say "saved" or "open it again" (P1-4).
- **Stored Tricky reasons and hard tries that fit:** these are on the L8/L9 paper list, not the screen (P1-6).
- **Any-device carry:** check Part 1 shows the child's own examples. If the screen says "testing mine", do not test. Use a paper result (P1-5).
- **Choosing which result to show:** trials store what it said and the check (`schema.ts:48-56`), but in this browser only. Whether a screen lists them is not checked. Fallback: the child picks from their paper three-part routine (L3). A live test today counts only after the carry check. The example the AI used is not stored (R6), so the notes rightly never ask for it (`how-answers` notes).

## 5. The seven questions

1. **Fidelity.** Good. All four outline parts are present (`four-parts`, `how-learned`, `how-answers`, `one-result`, `still-tricks`), along with the portfolio, both G1 sentences, the G2 next test and "starters only". It does not pre-teach Module 9: the bridge is teacher-only (`take-with-you`).
2. **G1 level.** Mostly yes. Slides carry 14-55 words, except `watch-me` at 66. Lines are short and every part has a picture. One gap: "because ___" needs `why-reasons` on screen during `your-turn`, so the child can point to a reason.
3. **Truth.** Engine claims match:
   - one most-alike example, always one of its names (`engine.ts:167-183`, k=1 at `DoodleBench.tsx:411`);
   - testing never teaches it (`DoodleBench.tsx:408-415`);
   - a taught drawing comes back with its given name.

   Never recording: confirmed (`your-turn.html:20`, `portfolio.html:39`; no slide implies it). Never inventing: stated on `one-result` and `check-2`. "Before/after only if real" is on the `portfolio` slide, but its proof source is not named (P2). Weak points: P1-2, the "worse" line, and the "every AI here" line.
4. **Checks.** All three use hand-sign acts with pinned reveals. Wrong options are real misconceptions ("learns when I test", "the name I hoped", "better at everything"). The one weakness is `check-1`'s echo of the slide before (P2).
5. **Notes in 8 seconds.** Every note starts with KEY. All are under 1,400 characters. Three KEY lines are too long (P2).
6. **G1/G2 evidence and help taken away.** Present on `today`, `one-result`, `still-tricks`, `next-test`, `your-turn` and `learned`. Help taken away is stated on `check-1`, `check-2`, `why-reasons`, `next-test` and `your-turn`. The G1 Part 4 route is broken for "nothing tricked it" (P1-1).
7. **Layout.** No overflow is visible. Placeholder footers are readable. Empty space on `today`, `four-parts` and `learned`; dense `watch-me` (P2).

## 6. What clears it

- Fix P1-1 to P1-6. These are copy and notes edits only. Then re-shoot `still-tricks` and `your-turn`.
- Apply the P2 wording fixes for R1, R3 and R4 (Concy, "worse", "every AI here").
- Doc items for G1-5, not this deck:
  - add the fallback frame to the outline's L10 G1 cell;
  - update the objectives L10 row (R7);
  - pin the L5 three-picture before and after (objectives `:79`) before any deck shows one.
