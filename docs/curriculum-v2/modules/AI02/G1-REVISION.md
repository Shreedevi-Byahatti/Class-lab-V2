# AI02 G1 revision: decisions after critique round 4 (2026-12-05)

Suneet's instruction: get the basics right ("skills are not examples"), decide the rest. These are the Studio
builder's decisions under that instruction. Apply them to `MODULE-PLAN.md`, `ADDENDUM.md` and `addendum.json`, then
critique again (round 5) before the PR goes back to him. Background: `critiques/module-G1-4.md`.

## 1. The rule this revision applies

From `docs/curriculum-v2/MODULE-BRIEF.md`, "Skills are not examples":
- a skill names a competence;
- its definition is general;
- its mastery evidence can be shown whatever the AI answers.

Which drawings fool this AI is a **truth rule** (section 4 below), and which drawings a lesson uses is the **examples
pass**. Neither belongs in a skill.

## 2. The skills, rewritten

Ids keep their number; a changed skill gets a version (addendum rules). One new skill, S14.

| Skill | Name | Definition | Mastery evidence | T / P / A |
| --- | --- | --- | --- | --- |
| S12.v2 | Rules versus learned AI | Tell a program that follows rules someone wrote from an AI that learned from examples, and say one way a person learns differently | Shown a rule machine and a machine that learned from examples, after the examples change: says which machine changed its answer, says the learned one decides from the examples it was given, and says one way a person learns differently | T N01 · P N07 · A later (SCI01-N08) |
| S13 | Predict and check an AI | (unchanged) | Predicts the AI's answer for a new drawing, checks it, says whether the AI was right, and says the AI can be wrong | T N01 · P N02 · **A N03** (was N08) |
| S11 | What people and computers do well | (unchanged) | (unchanged) | **T N07** (was N01) · P N08, N11 · A later (CAP01-N04) |
| S01.v2 | **Naming examples correctly** (was "Consistent example labeling") | Give every example its right name, and fix an example with the wrong name before teaching | Names six new examples correctly, and finds and fixes one example given the wrong name before teaching | T N02 · P N05, N09 · A N06 |
| S03.v2 | Training a picture AI | Teach their own picture AI with their own drawings, and see whether its answers change when the examples change | Teaches their AI, adds two new examples, teaches again, and shows **whether** an answer changed | T N02 · P N05 · A N09 (in S06's check) |
| S02 | Fair test set for an AI | (unchanged) | (unchanged) | T N03 · P N09 · A N10 |
| S04.v2 | Testing an AI with new examples | Test their AI with new drawings, mark each answer right or wrong, and **count how many it got right** | Tests their AI on four new drawings, marks each answer right or wrong, and says how many it got right out of four | T N03 · P N04, N05 · A N07 |
| **S14** (new) | **How a picture AI decides** | Say that a picture AI compares a new drawing with its examples and gives the name of the one most alike, and use that to explain one of its answers | For a test drawing, points to the example the app shows as most alike, and says the AI gave that example's name | Demo N02 · **T N04** · P N05, N06 · **A N08** |
| S05.v3 | Tricky examples that fool an AI | Make a drawing that may fool the AI, test it, and say how it differs from the AI's examples | Makes a new drawing meant to fool the AI, predicts, tests it, and says how it differs from the AI's examples, **whether or not it fooled it** | T N04 · **A N05** (before the fix; was N08) · P N11 |
| S06.v2 | Fixing an AI with missing examples | Give one likely reason the AI was wrong (it had no example of that kind), teach the missing kind, then test whether the fix worked | For a new mistake, names a likely missing kind, teaches it, and retests, counting right answers before and after | T N05 · P N06, N10 · A N09 |
| S07 | Finding mislabeled training data | (unchanged) | (unchanged) | T N06 · P N09 · A N10 |
| S08.v2 | Spotting out-of-scope inputs | Spot a drawing of a kind the AI never learned, and answer **"neither"** instead of trusting its answer | Given a new drawing of neither kind, chooses "neither" and says the AI never learned that kind | T N07 · P N10, N11 · A later (DATA01-N04) |
| S09.v2 | Using an AI answer in code | Use the AI's checked answer to make something happen in a program, with blocks that run **when** an answer is checked | For a new drawing, builds blocks so that when the answer is checked, the matching action runs | T N08 · P N10 · A N11 |
| S10.v2 | Fairness across different drawers | Test the AI on drawings by someone who draws differently, count how it does, say why it does worse when all its examples came from one person, and fix it with their drawings, used with their permission | Tests the AI on another person's drawings and on their own, says why it does worse on theirs (its examples came from one person) and why that is unfair to them, asks before using their drawings, and adds them to fix it | T N09 · P N10, N11 · A later (DATA01-N04) |

**Why each change** (evidence in `critiques/module-G1-4.md`):
- **S12.v2:** "patterns" is not what this AI does (k = 1), and to a 6-year-old it means red, blue, red, blue. The
  human-learning half of standard E4-SOC-HU-18 was untaught. AI04-S09 later expects "unlike a person, it does not
  know".
- **S13:** the check moves to N03, so that N08 carries one check.
- **S11:** moved from N01 (which had too much for one lesson) to N07, where "people notice an answer that makes no
  sense" is the lesson's own moment.
- **S01.v2:** names are buttons in the app, and it refuses a clashing name, so "the same way" cannot fail. The real
  mistake is a wrong name.
- **S03.v2 and S05.v3:** the old evidence needed the AI to change its answer or be fooled, which is luck.
- **S04.v2:** counting is needed by S06 and S10, and later by AI04-S03.
- **S14:** gives the reason behind every mistake in N04-N06. AI04-S09 builds on it, and it restores "patterns in
  data" (E1-ALG-ML-02) honestly, as "it finds the most alike example".
- **S06.v2:** "got confused" is a mind-word.
- **S08.v2:** a child is sure a cat does not fit, so "not sure" asked for a feeling they do not have. The app already
  separates neither (🚫) from wrong (❌).
- **S09.v2:** the event idea ("when … then") is new after CT01, and CT02-S01 later depends on it.
- **S10.v2:** fairness to people, consent, and counting.
- **Ripples outside AI02:** SCI01-N08's check text (S12); AI03-S01 and SAFE02-N04 use "patterns" and are flagged
  for their own G1. The addendum records each one.

## 3. The lessons

New skills: no lesson has more than 2. Individual checks: at most one per lesson (one act may evidence two skills).

| Lesson | New | Practised | Check |
| --- | --- | --- | --- |
| N01 | S12.v2, S13 | none | none |
| N02 | S01.v2, S03.v2 (grid demo seeds S14) | S13 | none |
| N03 | S02, S04.v2 | S13 (predict-then-check on every test) | S13 |
| N04 | S05.v3, S14 | S04 | none |
| N05 | S06.v2 | S04, S05, S01, S03, S14 | S05 (before the fix) |
| N06 | S07 | S06, S14 | S01 |
| N07 | S08.v2, S11 | S12 | S04 |
| N08 | S09.v2 | S11, S05 | S14 |
| N09 | S10.v2 | S02, S01, S07 | S06 (the same act shows S03) |
| N10 | none: "fix a broken stand" | S08, S10, S06, S09 | S02 and S07 in one act |
| N11 | none: Expo day | S11, S05, S08, S10 | S09 |

## 4. Truth rules (engine facts: never in a skill)

From the probes in critique round 4:
- **Fools it reliably:** a triangle with its point at the bottom (upside down: 9 of 9, all clean).
- **Sometimes:** on its side (5 of 9 left, 4 of 9 right; 1 clean each).
- **Never:** a slight tilt (1 of 9, none clean), a turned circle (0 of 36), squashed, wobbly, mirrored.
- **Tiny drawings** can fool it. The size floor (app work, section 6) refuses them, so they are not tricks.
- After N05's fix, side-turned drawings rarely fool it. That is why S05 is checked in N05, before the fix.
- **Another drawer's upright drawings** are named right (0 of 11 wrong). N09's friend is therefore someone who draws
  triangles point-down, a real habit that the examples pass probes and pins.
- **"Not sure" and "neither" are the child's answers;** the AI always gives one of its names.

## 5. Decisions for every lesson

- **Teacher talk:** at most 20 minutes, in chunks of 10 or less with doing in between.
- **One set of response signs for the module:**
  - thumbs up (fits), thumbs down (does not fit), hand side to side (not sure);
  - 1 or 2 fingers by the face for a choice;
  - no left or right pointing, no arms up;
  - checks come from taps on the child's device where possible.
- **Words:**
  - "neither" (it never learned that kind) and "not sure" (I can't tell) are different answers;
  - on slides, S02 is "a new-drawing test", and "fair" is kept for S10;
  - no mind-words for the AI (thinks, knows, feels, confused, on purpose).
- **N01 adds a short check:** "Is it a robot? Is it sad when it is wrong?" (No: it is a program that finds the most
  alike example.)
- **Tricky List:** N01's list is the class's (on the prepared AI); "my Tricky List" starts in N04.
- **N02's starting drawings** are chosen by probe, so that adding two examples changes an answer.
- **N10** is "fix a broken stand": a prepared AI with one wrong card, one missing kind and a test pile with taught
  drawings mixed in.
- **N11 Expo:**
  - the visitor is a family member at home, on the child's device, with all children at once for about 15 minutes;
  - then the teacher shows 2 or 3 stands;
  - a classmate visitor is the fallback;
  - families are told ahead.
- **Stand-ins:**
  - N08: a labelled "your character";
  - N09: a prepared friend's set (point-down habit), introduced as "drawings by someone else";
  - N10-N11: the family visitor.
- **Shapes:** circles and triangles only for now. Children choosing their own pair is revisited after the pilot.

## 6. App work, a separate track (production pull requests; Suneet merges)

AI02 gets proper module support. It does not borrow the old `doodle-` lesson names, which would mix the new lessons'
saved work with the old lessons'. Before the pilot, in this order:
- (a) the child's AI and Tricky List carry between AI02 lessons, read from the server;
- (b) no Concy in AI02's drawing boards;
- (c) the teacher's live view of AI02 drawing steps;
- (d) the Grade 1-2 checks for AI02 lessons;
- (e) the size floor in the AI02 stages;
- (f) an Expo page and a family view;
- the Studio probe gets a taught AI and the child's pen size.

The plan's section 9 lists these as the build list, with no stand-in for (a)-(c): they block lessons N02-N11.
