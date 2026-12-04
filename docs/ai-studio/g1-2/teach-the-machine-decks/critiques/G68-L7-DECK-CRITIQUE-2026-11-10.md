# G6-8 critique: Teach the Machine Lesson 7 deck, "What about things it was never taught?"

10 November 2026. Review only. No deck, doc or code was edited. No staging, no AI calls, no Supabase.

## What I read

- Deck: `/Users/suneetjagdev/class-lab-doodle-l1/docs/ai-studio/g1-2/teach-the-machine-decks/lesson-07/project/deck.json` and all 16 `project/slides/*.html` (text dumped with `decktext.py`; notes length, KEY length and em dashes measured by script).
- All 16 screenshots in `lesson-07/shots/` (as contact sheets, plus `11-the-question.png` full size).
- Contract: `TEACH-THE-MACHINE-MODULE-OUTLINE.md:62` (L7 row), with rows 56-65 for neighbours.
- `teach-the-machine-decks/BRIEF.md`; `TEACH-THE-MACHINE-LEARNING-OBJECTIVES.md` (decisions section and L7 row).
- Engine and app: `client/src/lib/trainer/engine.ts:167-190`, `lib/trainer/strokes.ts:28,43-47` (called only by `DoodleL1Puzzles.tsx:533,538`; the L2-L10 bench checks blank only, `DoodleBench.tsx:371`), `lib/trainer/packs.ts:185-188,313`, `lib/blockly/stages/DoodleBench.tsx:408-416,433,584-587`, `DoodleBenchKit.tsx:191-214`, `lib/doodle/schema.ts:15,37`.
- Concy: `api/_liveai/concy.ts:5,159` (concyChat uses `chat` from aiAssist) and the prompt at `api/_generation/aiAssist.ts:192-216`.
- Probe (mine, probe only, not pinned): `/private/tmp/claude-501/-Users-suneetjagdev-class-lab--claude-worktrees-ai-studio-grade-6-8-f0910a/a810541d-1662-4851-a4d5-78c63f3fd105/scratchpad/l7/l7-probe.mts`.

**Could not check:**
- what a square or scribble gives on a child's OWN picture AI (each child's examples differ);
- whether any lesson lets a child's AI hold a third name such as Square (`schema.ts:37` allows 2-4 names) (not checked);
- how the live Concy actually replies today (no network);
- classroom timing.

## Verdict: PASS with fixes

The shape is right:
- predict, then run live;
- the "always a most alike one" reason;
- a teacher-first worked example, then the child asks;
- the second question and the scribble are held to Grade 2;
- blocks are deferred;
- no AI result is printed anywhere.

Three things block it. The lesson's question uses "kind" for an untaught name (R1), and that makes the No row's "Its names can't be right" false for a turned drawing. Four slides drop the check between "Did we teach…?" and "Use it" (R8). Concy saying "I'm not sure" is taught as a fact with no dependency flag (R3). All three are word fixes.

## Findings

### P0

None. Nothing false about the engine would lead a child into an unsafe act. The R1 error fails on the safe side ("ask a person"), so it is a P1.

### P1

**P1-1. "Kind" is used for an untaught NAME on 14 of 16 slides (R1).**
- Where: `the-question.html:3` "Did we teach this kind?" (96px, the lesson's routine). Also:
  - `predict.html:3` "We never taught this kind";
  - `no-dont-know.html:5` "Even for a kind we never taught";
  - `check-1.html:5` "another kind we never taught";
  - `last-time.html:26` "Today: a kind of drawing we never taught";
  - `grade-2.html:7,11` "We taught this kind / We never taught this kind";
  - `teacher-first.html:15`, `learned.html:17`;
  - the notes on every slide except `today` and `next` (grep: 59 hits).
- Why it matters:
  - In L4, L5 and L8, "kind" means a way of drawing a taught name: "the missing kind", a turned triangle (outline:59-60).
  - A child who learned that will answer "Did we teach this kind?" with "No" for an upside-down triangle.
  - The No row then tells them `the-question.html` "Its names can't be right". That is false: Triangle IS one of its names and can be right.
  - It also merges exactly the two reasons L8 must keep apart ("no example like it" vs "a name it was never taught").
  - The deck's own `next.html` already says it correctly: "A name it was never taught". The teacher note at `the-question.html:35` defines "this kind" as "one of the names we taught", so the slide words contradict the deck's own definition.
- Fix: say "name" everywhere.
  - `the-question` h2: **"Did we teach it this name?"**. No row: **"No → None of its names is right → Ask a person"**.
  - `predict` h2: "We never taught it this name. What will it say?". Box: "a name we never taught".
  - `no-dont-know`: "Even for a name we never taught."
  - `check-1` box: "another name we never taught".
  - `last-time` footer line: "Today: a drawing whose name we never taught."
  - `grade-2` labels: "We taught this name" / "We never taught this name".
  - `teacher-first` step 1, `your-turn` notes, and `learned` card 3: "Did we teach it this name?"
  - `concy-not-sure.html:23` "a different kind of AI": change to "a different AI".
  - `the-question.html:35` TEACHER-ONLY: "A turned drawing of a name we DID teach is a yes. Then check it carefully: it can still be wrong (Lesson 4)."

**P1-2. The check step is dropped between the question and "Use it" (R8).**
- Where:
  - `teacher-first.html:15-28` shows "1 Did we teach this kind? 2 Then choose one: Use it / Ask a person";
  - `your-turn.html:23-27` offers only Use it / Ask a person, and its notes line 38 says "G1 SHOWS IT BY: answering … and choosing use it or ask a person";
  - `learned.html:17` "Did we teach this kind? Use it, or ask a person.";
  - `today.html:20` exit sentence "Did we teach this kind? If not, ask a person.";
  - `learned.html:23,25` exit check.
- Why it matters:
  - The deck's own rule (`person-decides`) is "Only a checked answer makes something happen". The routine slides show Yes → Use it with no check.
  - A G1 child copies the picture, not the notes. They will thumbs-up a taught name the AI got wrong (e.g. a turned triangle called Circle).
  - Only `the-question.html:10` has the check, and only as a 32px sub-line (see P2-4).
- Fix:
  - `teacher-first` steps become: "1 Did we teach it this name? · 2 Yes? Check it. Does it fit? · 3 Use it, or ask a person". In the think-aloud, add the check line for the Yes case.
  - `your-turn`: add the three check signs (fits / does not fit / not sure) above the two choices. Label the left choice "Use it (only if it fits)".
  - `learned` card 3: "Did we teach it this name? Check it. Use it, or ask a person."
  - Exit sentence (`today`, `learned`): "Did we teach it this name? If yes, check it. If not, ask a person."

**P1-3. Concy saying "I'm not sure" is taught as a fact, with no dependency flag (R3).**
- Where:
  - `concy-not-sure.html:16` "Concy · Can say 'I'm not sure'." with Concy's picture;
  - KEY line 22 "Concy can say it's not sure";
  - `learned.html:11` "Concy can say 'not sure'.";
  - `check-2` line 3 "Concy says 'I'm not sure'. Should I check?".
- Why it matters: Concy's prompt (`aiAssist.ts:192-216`, reached via `concy.ts:5,159`) has no instruction to say it is not sure. G6-8's prompt change is drafted, not started, and waits on Suneet. A deck must not promise children a behaviour Concy has not been built to show.
- Fix until the change lands (exact wording):
  - `concy-not-sure` right card: drop Concy's picture. The card reads **"Some AIs that talk · Can say 'I'm not sure'. · Can still be wrong."**
  - Bottom line: "Both are AIs. A person checks both."
  - Notes, second line: **"DEPENDENCY (R3): Concy saying 'I'm not sure' needs a Concy change that is not made yet. Until G6-8 says it is live, say 'some AIs', never 'Concy can'. Say only: 'Concy is an AI too, so Concy can be wrong. Check, and ask a grown-up.'"**
  - `learned` card 2: "Some AIs can say 'not sure'. Any AI can still be wrong."
  - `check-2` line 3: "An AI says 'I'm not sure'. Should I check?"
  - Line 2 ("Concy sounds very sure. Can I skip checking?") is fine as it is: it needs no change to Concy.
  - Once the change ships, "like Concy" may come back, as told, never demoed.

### P2

**P2-1. `check-1`'s right answer was given away by the slide just before it (R5).**
- `no-dont-know` chants "It always says one of its names". `check-1` then asks the child to pick between "name / name / 'I don't know'".
- Fix: add the misconception a 6-year-old really holds, that it says what the drawing really is.
  - Make the options **Circle / Triangle / Square / "I don't know"**, filled in at the examples pass, with Square as the drawing's real name.
  - LOOK note: "Pointing at Square means you think it says what the drawing really is. It can only say names we taught."

**P2-2. `the-question.html:35` "A turned or tiny drawing … (Lesson 4)".**
- Lesson 4 never uses tiny (decision 3, R2).
- Fix: drop "or tiny" (wording in P1-1).

**P2-3. `learned.html` card 1 is unscoped: "It always says one of its names. It can't say 'I don't know'."**
- It sits beside a card about other AIs.
- Fix: "My picture AI always says one of its names."

**P2-4. Layout of `the-question` (`11-the-question.png`).**
- The Yes row's arrow runs straight from "Check it. Does it fit?" to "Use it".
- The not-fit branch is a 32px grey sub-line (`the-question.html:10`), so from the back of a room the picture reads "Yes → Use it".
- Fix:
  - Split it into two short rows: "Fits → Use it" and "Does not fit, or not sure → Ask a person".
  - Or put a small "fits" label on the arrow into "Use it".

**P2-5. The scribble is unstable (probe below). `grade-2.html` notes already say to show no result and not to predict. That is right.**
- Add: "Its name can flip with a tiny change to the scribble. Never ask which name it will say."

**P2-6. The app uses different words.**
- The app's check row for an untaught drawing offers "🚫 Neither group" (`DoodleBench.tsx:584-587`). Its hint already says "can only say ⭕ or 🔺" (`DoodleBench.tsx:433`).
- The deck's "ask a person" has no button in the app. For the activities pass: map "ask a person" to the app's Neither, or rename the button.
- The checked-answer action does not exist yet (`schema.ts:15`, no lamp action). The deck already handles this correctly as told-only ("no blocks today", `person-decides` notes). Keep that as the R6 fallback.

## Rulings on the builder flags

**a) "Kind" has two meanings.** Apply R1 everywhere. The question is **"Did we teach it this name?"**. Every slide but `today` and `next` needs the swap; `next.html` already uses the right phrase. Under the current wording, the No row is false for a turned drawing. Full list and wording in P1-1.

**b) "Use it" vs "only a checked answer".** `the-question` gets the order right (Yes → check → fits → Use it), but `teacher-first`, `your-turn`, `learned` and both exit sentences skip the check (P1-2). The outline's G1 act (`MODULE-OUTLINE.md:62`) should read:

> **G1:** answers "Did we teach it this name?"; if yes, checks the answer (fits / does not fit / not sure); chooses *use it* only when it fits, otherwise *ask a person*.

This keeps G1 to ONE new question. The check is the familiar L1 routine, not a second question. The deck already holds G1 to one question:
- the scribble and "Can we tell what was drawn?" are G2 only (`grade-2.html` notes, "GRADE 1: skip this slide");
- blocks are deferred (`person-decides` notes).

**c) Concy "I'm not sure".** This depends on G6-8's unstarted Concy prompt change. Today's prompt has no such rule (`aiAssist.ts:192-216`). Until it lands, the slides say "Some AIs that talk can say 'I'm not sure'", Concy appears only as "an AI too, so it can be wrong", and the notes carry the DEPENDENCY line in P1-3.

**d) Square and scribble (PROBE ONLY, not pinned in any test).** k=1, run with `l7-probe.mts`:

| Drawing | `doodle-l1-teacher` | `doodle-practice` |
|---|---|---|
| square, clean | Circle (best circle 0.652 vs best triangle 0.438) | Circle (0.660 vs 0.437) |
| square, smaller and moved | Circle (0.815 vs 0.532) | Circle (0.829 vs 0.562) |
| 3 hand-drawn squares (`vary` seeds 7001-7003) | Circle ×3 (margin ≥ 0.22) | Circle ×3 (margin ≥ 0.25) |
| diamond (turned square) | Circle (0.670 vs 0.387) | Circle (0.763 vs 0.443) |
| `SCRIBBLE` from `packs.ts:185` | **Triangle, 0.513 vs 0.513 (a tie)** | Triangle (0.509 vs 0.601) |
| scribble, hand-varied | Circle (0.533 vs 0.515) | Triangle (0.533 vs 0.601) |
| zigzag scribble | Circle (0.546 vs 0.534) | Triangle (0.519 vs 0.610) |
| loopy scribble | Circle (0.644 vs 0.543) | Circle (0.693 vs 0.603) |

Size is not a gate here. `tooSmall` (`strokes.ts:43-47`) is called only by the Lesson 1 puzzles (`DoodleL1Puzzles.tsx:533,538`). The L2-L10 test pad refuses only a blank drawing (`DoodleBench.tsx:371`, `guess` at `:409`). So a child CAN test a tiny square or scribble in L7. That is one more reason the examples pass must show a prepared square at a normal size and keep tiny out of L7 (R2).

What this means for the examples pass:
- The square is a strong predict candidate on both prepared AIs: Circle every time, with a wide gap.
- The scribble flips between names and between packs, and once sits on an exact tie. It must never be a predict item. Run it live only, as the deck already says.
- None of this is pinned. The examples pass must pin the chosen square in a test before any note names "Circle".

## Answers to the 7 questions

1. **Fidelity.**
   - Covered: all three "learns" items in outline row 7, the G1 act, the G2 sentence (`grade-2`, `why-a-name`), and the help taken away (`teacher-first` then `your-turn`, plus "mouth only 'Did…'" in `your-turn` notes).
   - Builds on: L1 (`person-decides` recall) and L3 (`why-a-name` recall).
   - Sets up: L8 (`next`).
   - The gaps are the outline's own G1 wording (flag b) and "kind" (flag a).
2. **G1 level.**
   - Mostly yes: short lines, acts, one new question.
   - The `check-1` role-play is good.
   - The G1 risk is the hidden check step (P1-2), not load.
3. **Truth.**
   - "Always one of its names" holds: `classify` returns the top class and is null only with zero examples (`engine.ts:168,183`).
   - The child's "Not sure" and "Neither" in the app are the CHILD's buttons, not the AI's (`DoodleBenchKit.tsx:191-200`).
   - No AI result is printed.
   - The false bits: "Its names can't be right" under the module's meaning of kind (P1-1), and Concy as fact (P1-3).
4. **Checks.**
   - `check-2` line 1 is the real misconception.
   - `check-1` echoes the chant (P2-1).
   - `your-turn` is a true act, but it skips the check (P1-2).
5. **Notes in 8 seconds.**
   - Pass. Every note starts with KEY. KEYs are 8-32 words and notes are 397-1391 characters (`why-a-name` is the longest KEY, at 32 words).
   - There are no em dashes.
   - WATCH FOR lines give exact words.
6. **G1/G2 evidence and help taken away.**
   - Both are in the notes (`your-turn` 38, `grade-2`, `learned` exit).
   - Help is taken away correctly.
   - G1 evidence must include the check (flag b).
7. **Layout.**
   - Clean, filled, 24px minimum.
   - The one problem is `the-question`'s visual Yes → Use it (P2-4).
   - Concy's picture should come off `concy-not-sure` until R3 lands.

## What clears it

1. Swap "kind" for "name" across the deck, as in P1-1.
2. Put the check between the question and "Use it" on `teacher-first`, `your-turn`, `learned` and both exit sentences. Fix the outline's G1 act to match.
3. Reword Concy as in P1-3 and add the DEPENDENCY note.
4. Optional: P2-1 to P2-6.

No new review round is needed for the P2s once 1-3 are done. A quick word check of the 16 slides is enough.
