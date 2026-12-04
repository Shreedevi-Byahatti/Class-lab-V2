# G6-8 critique: Teach the Machine, Lesson 4 deck, "Can I find where it goes wrong?"

Date: 10 Nov 2026. Reviewer: G6-8 session (review only, nothing edited, no Supabase, no network).

## What I read

- Deck: `/Users/suneetjagdev/class-lab-doodle-l1/docs/ai-studio/g1-2/teach-the-machine-decks/lesson-04/project/` (17 slides, all `<aside>` notes, via `decktext.py`) and all 17 PNGs in `lesson-04/shots/`.
- Contract: `TEACH-THE-MACHINE-MODULE-OUTLINE.md` rows L3 to L10 (lines 58-65).
- `teach-the-machine-decks/BRIEF.md` (truth rules, lines 50-70).
- `TEACH-THE-MACHINE-LEARNING-OBJECTIVES.md`, decision 3 (line 26), L4 row (line 46), L8/L9 rows (lines 50-51).
- Code: `client/src/lib/trainer/strokes.ts:17-47`, `trainer/engine.ts:100-128`, `trainer/inkBox.test.ts`, `trainer/packs.ts:1541-1570`, `lib/blockly/stages/DoodleBench.tsx:170-176, 366-415, 485, 570`, `lib/blockly/stages/DoodleL1Puzzles.tsx:491-538`.
- Probes I ran (my scratchpad, `l4-probe/small-probe.mts` and `small-circles.mts`): every upright triangle, circle and turned triangle in the packs, shrunk to an ink box of 0.15 to 0.55 of the pad, classified with k=1 on `doodle-l1-teacher` and `doodle-practice` (leave-one-out), with the app pen (`strokesToPixels`).

What I could not check:
- Which tool the redesigned L4 activity will use. The deck says "as the activity decides" (`design` notes). The current lesson `client/src/data/projects/doodle-l4-which-way-up.json` uses `stageType: "doodle"` (I did not trace that it mounts `DoodleBench`; inferred).
- The examples pass (placeholders on `only-kinds` and `most-alike-why`) does not exist yet, so those two slides are judged on their plan only.
- No browser playthrough of `index.html`; layout judged from the shots.

## Verdict: PASS with fixes

The spine is strong and honest: picture box, then "turning can fool it", then "most alike example" explains the name, then "fooled is not broken", with a child-designed test and "might" language throughout. Testing-doesn't-teach is drilled correctly. But the deck still teaches tiny as an L4 rule on four slides, against decision 3. Its two "small" demo drawings are below the pad's own size floor. And the not-fooled line in the notes states a false reason. No P0. Four P1s must be fixed before classroom use.

## Findings

### P1-1. Tiny is taught in L4 (slides `tiny`, `check-1`, `learned`, notes on `check-1`, `learned`, `design`)
- Quotes: `tiny.html:2` "A very tiny drawing can fool it too"; `check-1.html:12` "Draw it super tiny" revealed as "Might fool it"; `learned.html:11` "Turned or very tiny can fool it."; `check-1.html:26` and `learned.html:24` G2 expected answer "turning or very tiny might".
- Why: decision 3 (`LEARNING-OBJECTIVES.md:26`) says L4 uses a small triangle, never tiny; tiny is a G2 extension in L8/L9. Teaching tiny in L4 also gives a 6-year-old a wrong reason later. A tiny drawing fails because its detail is lost, not because "it never saw one like this", and L8 says not to blame a missing example for it (`LEARNING-OBJECTIVES.md:50`).
- Fix: see ruling (a) below for the exact replacements.

### P1-2. Both "small" demo drawings are engine-tiny
- `four-drawings.html:6`: the "Small" triangle is `points="96,146 120,98 144,146"`, 48 units across a 232-unit pad = **0.21** of the pad.
- `picture-box.html:5`: the corner triangle `points="34,92 60,40 86,92"` is 52/232 = **0.22**.
- Both are under `MIN_INK_BOX = 0.25` (`strokes.ts:28`), the size the app itself treats as too small to trust.
- That gate (`tooSmall`, `strokes.ts:43-47`) is called only in the Lesson 1 puzzles (`DoodleL1Puzzles.tsx:533,538`). The L2-L10 test pad refuses only a blank drawing (`DoodleBench.tsx:370`, `:409`). So in L4 the child is **not** refused. They can copy this drawing, and it runs. This was corrected by G6-8 and matches my own read.
- Why it matters: decision 3 says L4 shows a small drawing, never a tiny one. These two are tiny by the app's own measure, and nothing in L4 will catch a child who copies them. Triangles at this size still read Triangle in my probe (0.15-0.20: all T on both AIs). But circles at 0.15-0.20 sometimes read Triangle (probe on `doodle-l1-teacher`: 4 of 10 circles and ovals at 0.15, 2 of 10 at 0.20; on `doodle-practice`: 5 of 10 and 1 of 10). A child who copies the "small" demo with a circle could be fooled for a reason the lesson does not teach.
- Fix: redraw both at about 0.35-0.4 of the pad. For example, `four-drawings` Small: `points="76,166 120,78 164,166"` (88/232 = 0.38). `picture-box` corner: `points="28,118 72,30 116,118"` (0.38). Big and Moved are already fine (0.81, 0.38).

### P1-3. The not-fooled line states a false reason (`test-it`, `learned` notes)
- Quotes: `test-it.html:30` "Now we know it had an example like that."; `learned.html:23` the G1 child says "It had one like this".
- Why it is false: a turned drawing can come back right with no example like it. `doodle-practice` has only upright triangles (`packs.ts:1546`). Yet in my probe, `trick-pointing-left` at ink box 0.25-0.35 reads **Triangle** on it (similarity 0.52-0.60). `sam-sideways` reads Triangle at every size from 0.30 to 0.55 (0.55-0.61). `packs.ts:1553` records pointing-left fooling only 25-33 of 40 seeds. So "not fooled" means the most alike example happened to have the right name, not that it had one like this. A child would carry a wrong idea of what is inside the AI into L5.
- Fix:
  - `test-it` notes: "Great test! It was not fooled this time. Its most alike example had the right name. That's a real result too."
  - `learned` G1 exit: "If theirs didn't fool it, they say: 'It said the right name this time.'"

### P1-4. A child who invents a tiny drawing has no script, and the bench will run it (`design`, `test-it` notes)
- `DoodleBench.tsx:409-411`: guess blocks only a blank pad (`isBlank`, `BLANK_INK = 0.012`, `strokes.ts:20`). It does not call `tooSmall`; only `DoodleL1Puzzles.tsx:533,538` does. My probe found no drawing blank even at 0.15. So on the bench, a tiny drawing runs.
- A tiny circle reads **Triangle** on `doodle-l1-teacher` (guest-tiny-1, 0.677; also my probe: 4 of 10 circles at 0.15 read T). The children design freely, so some will draw tiny.
- Once the `tiny` slide is gone, the teacher needs one line. Without it, the class chants "It never saw one like this" over a drawing that failed for a different reason.
- Fix, add to `design` notes: "WATCH FOR a very tiny drawing: 'Let's draw it so we can see its shape. Very tiny is a puzzle for later.' If it was already tested and fooled it, don't say 'never saw one like this'. Say 'It was too tiny to see well.'"
- Note for G6-8: confirmed by the coordinator's correction. `tooSmall` runs only in `DoodleL1Puzzles.tsx:533,538`, and the L2-L10 pad (`DoodleBench.tsx:370`) refuses only a blank drawing. So a child CAN test a tiny drawing in L4. Nothing in this critique relies on the pad refusing tiny ink.

### P2-1. `check-2` right option echoes the deck's repeated key line (R5)
- `check-2.html:5` "…its most alike example had that name." repeats "It says / said the name of the most alike example" from `remember`, `most-alike-why` and `learned`. Children can match words, not ideas.
- It is also 1 Yes against 3 No, so "always No" scores 75%.
- Fix: replace line 2 with "…if I run it again, it says the same name." (Yes). Add a second Yes in place of line 4 or as line 5: "…a person found where it goes wrong." (Yes). Keep "it is broken" and "it will learn" as the two real mix-ups.

### P2-2. `check-1` tests an idea the class was never shown (tall and thin)
- `check-1.html:23` admits "This is the hard one... this is where they learn". Tall-thin appears only in the TEACHER-ONLY note of `picture-box`.
- A check should check, not teach. This is fixed by ruling (a): the tall-and-thin slide that replaces `tiny` teaches it first.

### P2-3. "What kinds did it learn?" invites a NAME answer (`design.html:9`, `design.html:24`)
- A 6-year-old answers "circles and triangles", which is the L7 sense R1 forbids.
- Fix, step 1: "How were its drawings drawn?" Stuck prompt: "What did its triangles look like?" then "What way did it never see?"

### P2-4. "lying on its side" (`check-1.html:21`)
- It means position, but "lying" is on the banned list.
- Fix: "Is there an example drawn on its side?"

### P2-5. Placeholders on screen (`only-kinds.html:21`, `most-alike-why.html:20`)
- Visible "Placeholder:" text at 24px, and blank "drawing / name" cells. These are not presentable.
- This is an examples-pass dependency, not a design fault. The pass must use pinned cases only (R4): upside-down → Circle on an upright-only AI (`trickCards.test.ts`). Do not use pointing-left on `doodle-practice` at small sizes (probe: Triangle).

### P2-6. `learned` cards are half empty
- In the shot `16-learned.png`, each card's lower half is blank. Shrink the card height or centre the content.

## Rulings on the builder flags

**(a) Tiny conflict.** Decision 3 wins (R2). Changes:
- **Delete the `tiny` slide.** Replace it with a **"Tall and thin looks the same in its box"** slide, placed after `four-drawings`:
  - a tall thin triangle on the pad, an arrow, the box showing an ordinary upright triangle, and the label "Same";
  - notes: "The box stretches it wide and tall. So tall and thin fills the box like any triangle." This is the objectives' own L4 trio (small, tall, upside-down, `LEARNING-OBJECTIVES.md:46`). It is backed by `trickCards.test.ts` (tall-thin → Triangle on both models; my probe 0.86 and 0.89).
- `check-1` line 5: "Draw it super tiny" becomes **"Draw it upside down" → Might fool it**. Notes: "The box never turns it back."
- `learned.html:11`: becomes "**Turning it can fool it.**"
- G2 expected answers (`check-1.html:26`, `learned.html:24`): becomes "bigger, moved or tall and thin won't; turning might."
- `four-drawings.html:47`: becomes "Bigger or moved looks the same in its box, so that doesn't fool it. Turned looks different. That one MIGHT fool it." This drops "smaller ... can't fool it", which R2 forbids.
- `design.html:24`: becomes "Don't name turning."
- Docs to reconcile:
  - Outline L4 row (line 59): replace "**A very tiny drawing can too**, because it loses its detail." with "A **small** drawing you can still see clearly looks the same in its box too."
  - Outline L8/L9 rows (lines 63-64): add the G2 tiny extension. They are currently silent, while the objectives rows 50-51 have it.
  - `teach-the-machine-decks/BRIEF.md:60`: drop "and a very tiny drawing can".

**(b) tooSmall and "small".** `MIN_INK_BOX = 0.25`: the ink's larger side as a share of the pad (`strokes.ts:22-28`). Ordinary drawings span 0.55-0.75. A "small" demo triangle should be about **0.33-0.45 of the pad** (a third to under a half): clearly smaller, and safely above the 0.25 floor. In L4 the floor is not enforced (only `DoodleL1Puzzles.tsx:533,538` calls `tooSmall`; `DoodleBench.tsx:370` refuses only a blank drawing), so 0.25 is a design line for "small, not tiny", not something the pad will police.

Probe: every upright triangle (tray, teacher, practice, tall-thin, Sam's) reads **Triangle** at 0.30, 0.35, 0.40 and 0.45 on both `doodle-l1-teacher` (0.81-0.92) and `doodle-practice` (0.79-0.96). Every true circle reads Circle at 0.30-0.45 on both. One caveat: the tray *oval* reads **Triangle** at 0.35 on `doodle-practice` (0.73). So "small never fools it" is untrue, and the deck must not say it (R2).

Two more facts:
- The gate is only wired in `DoodleL1Puzzles`. `DoodleBench` runs tiny drawings (P1-4).
- Small plus sideways can undo the trick: pointing-left reads Triangle at 0.25-0.35 on `doodle-practice`. That is a reason for "might", not "will".

**(c) "kind" vs L7 (R1).** Compliant. "Kind" always means a way of drawing a taught name:
- `only-kinds` notes: "A name it was never taught at all is Lesson 7";
- `design` notes send a cat or house to "a name it never learned... Lesson 7".

The only slip is the ambiguous question on `design` (P2-3). The outline's L7 G1 act (line 62, "Did we teach this kind?") must become "Did we teach it this name?". That is a doc item, not this deck's.

**(d) Not fooled.** Handled on a slide, not just in the notes: the pill "Not fooled? That's a real result too." on `test-it`, plus "Never pretend it was fooled". The class is guaranteed one real fooled case through the prepared upside-down run on `most-alike-why`. That is good enough, with two fixes:
- the reason given is false (P1-3);
- a not-fooled G1 child needs a route to the outline's G1 act. Add to the `test-it` notes: "If theirs wasn't fooled, they may try the same drawing on the prepared picture AI." That AI is upright-only, and upside-down is fooled 40 of 40 (`packs.ts:1552`). Then they say the sentence about a real result.

## The 7 questions

1. **Fidelity.** It follows outline row L4 (line 59) closely, including the tiny clause that decision 3 overrides (P1-1). It does not pre-teach L5: `next` and `not-broken` say "changed is not always better", told only. It does not pre-teach L7: the cat/house redirect.
2. **G1 level.** Mostly yes. Slides are 13-48 words, one idea each, and pictures carry the box idea. `only-kinds` (47 words) and `learned` (48) are the heaviest. Acceptable.
3. **Truth.** Engine claims check out:
   - crop and stretch per axis, never turn (`engine.ts:100-128`);
   - testing never adds an example (`DoodleBench.tsx:411` only classifies);
   - k=1 most-alike (`DoodleBench.tsx:411`).
   False or risky items: P1-2, P1-3, and "can't fool it" at `four-drawings.html:47`. No AI answer is typed by hand. The blanks are LIVE or prepared (R4 honoured).
4. **Checks.** `check-1` is a good act (finger sort) once tiny is swapped and tall-thin has been taught. `check-2` is A/B recall with an echo and a skewed key (P2-1). Its wrong options are real misconceptions, not straw men.
5. **Notes in 8 seconds.** Every slide opens with KEY, and the KEY lines are good. `check-1`, `design` and `test-it` run to 10 or more lines, but the KEY and DO lines are first. Pass.
6. **G1/G2 evidence and help taken away.**
   - G1 act: "makes a drawing that fools it and says the sentence". This sits on `test-it` and `learned`, and needs the not-fooled route in (d).
   - G2: one won't and one might, on `check-1` and `learned`.
   - Help taken away: the child designs, with no menu (`design` notes). The `check-1` reveal just before it is a near-menu. The notes accept this as applying the lesson. OK.
7. **Layout.** Titles on top. Minimum font is 32px except the placeholder lines (24px). Half-empty `learned` cards (P2-6). Placeholders on screen (P2-5). No overflow seen.

## What clears it

1. Apply ruling (a): delete `tiny`, add the tall-and-thin slide, and swap the `check-1` line 5, the `learned` card, the G2 answers, and the `four-drawings` and `design` note lines.
2. Redraw the two small triangles at about 0.38 of the pad (P1-2).
3. Replace the not-fooled reason in `test-it` and `learned` (P1-3), and add the prepared-AI route (d).
4. Add the tiny-drawing WATCH FOR to `design` (P1-4).
5. P2s at the builder's discretion. The examples pass must fill `only-kinds` and `most-alike-why` with pinned cases only.
6. Doc reconciliation (not this deck):
   - outline L4 row line 59;
   - L8/L9 rows lines 63-64;
   - L7 row line 62 ("this name");
   - deck `BRIEF.md:60`.
