# AI02 Teach the Machine: module plan (learning pass)

Written 2026-12-04 by the Studio builder, for Suneet's review with the AI02-N01 deck. This is the learning plan only:
skills, how a child shows them, the wrong ideas to expect, what carries forward, and what the product cannot do yet.
Examples, story, boards and art come in later passes.

**Where the child is.** Module 3 of Grades 1-2, after `SAFE01` (online safety, their own character) and `CT01` (Think
Like a Computer: a grid course, moves and turns, "say it exactly", predict the path, bug hunt). They have never met AI.
AI02 builds on `CT01`: a program does exactly the steps someone wrote. It does not re-teach that (fact check F4).

**The thread across the module.** One picture AI the child owns ("my picture AI", from N02), its two names (Circle and
Triangle), and **the Tricky List**: every drawing that fooled it, written down, from N01 to the Expo.

**The routine (same frame, one new thing).** Every lesson: predict, then check (thumbs up fits, thumbs down does not
fit, the not-sure hand). One new idea per lesson on top.

**Truth rules that shape every lesson** (engine: `client/src/lib/trainer/engine.ts`)
- It answers with the name of the one most alike example (k = 1). It always answers with one of its names; it cannot
  say "not sure" (`engine.ts:182-189`). "Not sure" is always the child's choice.
- Only Teach changes it. Testing never teaches it.
- It crops and stretches every drawing to fill its box (`engine.ts:98-101`), so bigger, moved, squashed and wobbly
  drawings do not fool it. Turned drawings can (`AI02-S05.v2`). Tiny is unproven: probe before claiming it.
- Never "more examples always make it better". Changed is not better.

## Lesson by lesson

### N01 Meet the guessing machine
- **Skills, in a child's words**
  - S12: "One machine follows a rule a person wrote. The other learned from examples."
  - S13: "I guess what the AI will say, then I check. It can be wrong."
  - S11: "Computers are fast at doing the same thing again and again. People know when something is wrong, care, and
    decide. People check the AI."
- **How the child shows it**
  - S12: the examples change (the Go tray and the Stop tray swap); the child points to the machine whose answer
    changed, and says the learned one decides from its examples. Grade 2: "from patterns in its examples".
  - S13: predicts the name for a new drawing with a hand shape, checks it with a hand sign, and says "it can be wrong"
    when it is.
  - S11: sorts activity cards into "people do this well" / "computers do this well" by pointing, and says people check
    the AI.
- **Wrong ideas to expect**
  - "Both machines are the same: someone told them everything." (The learned one got examples, not a rule.)
  - "The AI follows a rule like 'round means circle'." (Nobody wrote that rule.)
  - "It sounded sure, so it is right." / "It never makes mistakes, it is a computer."
  - "Computers are better than people at everything", or the opposite, "computers cannot do anything".
- **Carries from before:** `CT01` "say it exactly" (a rule machine is like their course code) and `CT01-S04`
  predict the path (now: predict the AI).
- **Starts the Tricky List** with the first drawing that fools the picture AI.
- **Product gap:** no rule-machine board (two machines side by side). The deck teaches it with a diagram.

### N02 Teach your own AI
- **Skills:** S01 "Every circle gets the name Circle, every time." S03 "When I press Teach, it learns from my examples.
  I add examples and watch an answer change."
- **Shows it:** draws and names examples the same way every time; teaches; adds two examples and shows one answer that
  changed (before / after).
- **Wrong ideas:** "It learns when I test it"; "a different name for the same shape is fine"; "it sees my drawing like
  I do". The grid of filled and empty squares answers the last one.
- **Carries:** N01 "learned from examples" becomes "I give the examples".
- **Product gap:** no grid diagram (the real grid is 32 x 32; a coarser one on a slide says "like this").

### N03 Test with new drawings
- **Skills:** S02 "A fair test uses new drawings it never learned from." S04 "I test with new drawings, including
  tricky ones, and mark each answer right or wrong."
- **Shows it:** picks fair test drawings (not its examples), tests, marks results.
- **Wrong ideas:** "Testing with its own examples proves it works" (a taught drawing comes back with the name you gave
  it); "testing teaches it".
- **Open (P2):** teach "how it answers" (it says the name of the most alike example) here. Without it, a child in N04
  has no reason to give for "why did it say Circle?". The N03 deck may include it; Suneet decides.

### N04 Trick it
- **Skill:** S05.v2 "I make a turned drawing that fools it, and say what is different: it is turned."
- **Wrong ideas:** "Any messy drawing fools it" (squashed and wobbly do not: addendum entry 1); "it got it wrong on
  purpose".
- **Carries:** the Tricky List gets the child's own tricks.

### N05 Fix it
- **Skill:** S06 "It never saw that kind. I name the missing kind, teach it, and test again."
- **Wrong ideas:** "More examples always fix it"; "now it is perfect". Changed is not better: retest.

### N06 The sneaky wrong card
- **Skill:** S07 "One example has the wrong name. I find it and fix it."
- **Wrong ideas:** "A wrong name only breaks that one drawing" (it fools drawings like that example, not everything).

### N07 Things it never learned
- **Skill:** S08 "If a drawing is neither kind, I choose 'not sure' instead of trusting its answer." S12 practised.
- **Truth:** the AI never says "not sure" itself (fact check F2). The booth guide says what the child does.

### N08 Make it do something
- **Skill:** S09 "My code uses its answer, after a person checks it, to send my character to a world." S13 assessed.
- **Product gap:** the `SAFE01` character does not carry across modules yet. Default offered to Suneet: a labelled
  stand-in character.

### N09 A friend's turn
- **Skill:** S10 "It does worse on my friend's drawings because all its examples came from me. I add theirs and teach
  again."
- **Product gap:** playtest mode is not built; the teacher plays the friend's drawings on her shared screen.

### N10 Expo build (practice) and N11 Expo day (ship)
- Practice only: retest on fresh drawings, check trays, keep "not sure" as the child's choice, rebuild the world action.
- N11: a classmate visitor draws, including things of neither kind. Playtest mode is not built (teacher's screen).

## What the product cannot do yet (a build list, not a mark against the module)
| Lesson | Needs | Today |
| --- | --- | --- |
| N01 | Two machines side by side: a rule card machine and a learned machine whose trays can be changed | No board; the deck uses a diagram |
| N02 | A drawing shown as a grid of squares | No diagram |
| N08 | The child's `SAFE01` character inside AI02 | No character carries across modules |
| N09, N11 | Playtest mode | Not built |
| N01-N11 | A Tricky List from N01 | The list exists (`client/src/lib/doodle/`); its use from N01 is not designed |
| Studio tool | `studio_probe_ai` cannot rename an AI's names (needed to check N01's Go / Stop machine) | Checked with a scratch run of the same `classify()`; see the N01 notes |
