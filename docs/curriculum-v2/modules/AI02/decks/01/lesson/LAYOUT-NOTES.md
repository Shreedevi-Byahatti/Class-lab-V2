# AI02 N01 against Teach the Machine lessons 1 to 5: what to improve next

A review session compared N01 (app branch `agent/ai02-n01-app`) with the live Teach the Machine lessons 1 to 5, at
1366×768 and 1024×768, offline, on 2026-12-08. Its comparison pictures are in `layout-notes/` (A to I). Two of its
findings were checked on screen and fixed the same day (marked **Fixed**); the rest are open, for whoever improves N01
next. Suneet's rule: **use what lessons 1 to 5 use.** These patterns apply to every new AI02 lesson too.

Not checked by the review: iPad touch, Safari, a real teacher login, a real class; the code steps, 5-question quizzes
and summaries of lessons 1, 3, 4 and 5.

## How the live boards work (copy these)

1. **One drawing, one decision per screen.** One question line, 2 or 3 big answers. Live boards show 19 to 34 words and
   1 to 3 drawings (the busiest, lesson 4 "We run it again", 49 words and 7 drawings).
2. **The six layers always in the same place** (`ActivityFrame.tsx:78-110`): title and "N of M" in the title row, the
   how-to chip above a one-line instruction, the display centred, the answers in their own row, the feedback strip
   above the bottom band. The answer row ends at y=644 at 1366×768; nothing scrolls.
3. **The machine lives in the rail** (`RailAiBox`, `RailTv.tsx:76-83`); its Ask or Run button sits under the TV. The
   board keeps only the input and the answers.
4. **Progress inside a part is a light trail**, earlier answers folded away: lesson 3 "✓ Think ✓ Ask 3 Check" with a
   pinned "I THOUGHT Circle" (`DoodleM8L3Activities.tsx:305-322`); lesson 5 "BEFORE TEACH | AFTER TEACH" in the same
   type on one row (`DoodleM8L5Activities.tsx:420-433`). The "N of M" count never changes once a board starts.
5. **Things only to look at are flat** (no border, no shadow); boxes are only on things to tap
   (`ActivityFrame.tsx:146-149`).
6. **The rail on a board step:** title, 🎓, Learn and the instruction; hovering 🎓 shows the minutes, a bold "teaches"
   line and two numbered points (`railParts.tsx:143-172`, `railTeacher.tsx:42-56`; picture F).

## How the live rail notes are written (copy these)

| | Lessons 1 to 5 | N01 now |
|---|---|---|
| `instructions` | 6 to 8 words, a command to the child | same ✓ |
| `teacherKey.teaches` | the step's **idea**, 12 words at most | gives the **answer** on steps 2, 5 and 10; missing on steps 7 and 8 |
| `teacherPoints` | 2 lines of about 60 characters: the move or answer now; the trap or "never say" | some are shorthand or pacing |
| step `teacherNote` | 70 to 105 words, opens with the minutes | ✓, but says "Slide N" 13 times |
| slide notes that repeat the read-aloud line | 0 to 4 per lesson | 8 of 27 |

Live examples: lesson 1 step 7 teaches "Check every answer, even when most are right.", points "One of three is wrong:
the sideways triangle it calls Circle." and "Naming it right is a person deciding. It doesn't fix the AI." Lesson 3
step 9 teaches "Test my AI fairly: thought first, then its answer, then check.", points "Two new drawings each. Their
thought comes first and stays." and "Don't explain why it got one wrong (Lesson 4)."

N01 fixes: step 10 teaches "Check every answer, even when most are right." (now it repeats the answer); step 5 teaches
"The learned machine changes only with an example like the drawing."; step 9's points become watch-fors ("Fingers
before the tap: their guess stays, whatever it says."); give steps 7 and 8 a teaches line; name slides by title, not
"Slide N"; rewrite slide notes that repeat the read-aloud line (`LESSON-RULES.md` section 8).

## N01: open problems, most important first

1. **Step 5 "Add one example" shows too much** (pictures A, I): two machines with card and tray, a person and a 🤷,
   two labels, two grey "Before:" lines, three answers (46 to 50 words, 15 drawings). "Which one changed?" makes the
   child compare a grey 14px "Before" with the screen. Fix (`Ai02N01Activities.tsx`): in the pick part show only the
   learned machine's tray and the two example tiles; in "which changed" show a Before | Now pair per machine in the
   same type, like lesson 5; the rule card once, small; "nobody tells it" in words instead of 🤷 "…".
2. **"1" and "2" mean two things on one screen** (picture B): machines 1 and 2, and examples 1 and 2, under "Pick 1 or
   2". Across the lesson, 1 or 2 fingers means a machine, an example or a shape. Fix: call the examples "standing up"
   and "on its side" (or A and B); drop the numbers from the machine labels (board and the step 5 slide).
3. **Step 5's logic shows through:** the counter jumps from "4 of 4" to "5 of 6"; the guess has no "Neither" although
   Neither is right for every child who picks example 1; the added example lights up only after Ask. Fix: a fixed
   trail (Pick · Guess · Ask · Check) with "add example 2" as a retry in the last part; add Neither to the guess;
   light the new example from the pick on.
4. **Fixed (commit `eaa38347`):** the step 2 puzzle's answers sat under the feedback strip and the board scrolled
   (picture C). The rule machine there is now 140 wide: answers end at 644, no scroll at 1366×768, 1024×768, 1180×820.
5. **Fixed (commit `eaa38347`):** on "It does exactly what the card says" the middle caption was hidden behind the
   machine (picture E). The cells are 230 high with a 150-wide machine.
6. **Crowded slides:** step 4 "Same drawing, two machines" after the reveal is the wordiest slide in all six lessons
   (77 words; live maximum 64 to 70) and its reveal repeats both captions (picture D); "Why did it change?" adds
   coloured arrows and a grey 14px footnote (picture G). Fix: one line per side, a one-sentence reveal, the footnote
   into the teacher note.
7. **Look-only things drawn as boxes:** the bordered speech pill, the shadowed rule card and the ringed "most alike"
   thumbnail look tappable. Make them flat, like `NameTag`.
8. **The Tricky List has no screen** (picture H): the step 8 poster's empty "?" places never fill, while step 9 says
   "Tell your teacher for our Tricky List". Make it a spoken or paper list without empty places, or build a real one.
   Needs Suneet.
9. **Step 9 naming:** the board says "Draw, guess, check", the step "Your turn: draw"; its "1 of 3" counts two optional
   rounds.

10. **Step 9's teacher record is worded for Lesson 3** (seen in a playthrough, 2026-12-08): it is titled "Test my
   picture AI" and says "Testing the practice picture AI (no picture AI of their own on this device)", which reads like
   something is missing. N01 always uses the prepared picture AI by design. Fix: give `N01_TEST_MINE` its own note
   title ("Draw, guess, check") and owner line (`DoodleM8L3Activities.tsx` TestMine `record`, `m8l3Notes.ts`). The
   other four boards' teacher records read correctly (picks, wrong tries, results).

Taste, not defects: machines inside the board (live boards put them in the rail; with two machines it is defensible);
the step 12 recap is 76 words (lesson 1's is 45); step 10's wrong drawing is the left-pointing triangle the class has
seen about five times, so a child can spot it by memory.

## In the live lessons themselves (do not copy)

- `LESSON-RULES.md` section 4 says the main action goes in the board, but lessons 2 to 5 put Ask, Run, Test and Teach
  under the rail TV. Settle which is right before copying either.
- On board steps without a rail TV (lesson 2 step 7, lesson 3 step 8, lesson 4 step 7, lesson 5 step 7) the 🎓 does not
  show.
- Notes still say "Slide N" (lesson 1: 7 times, lesson 2: 5). Lesson 5 step 6's teaches line describes the activity,
  not an idea.
- Lesson 4 "We run it again" has a 2-line, 3-sentence instruction.
