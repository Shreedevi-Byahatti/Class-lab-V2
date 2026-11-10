# G6-8 critique: Teach the Machine module teaching table (draft 2)

10 November 2026. This is a review only: no code, no edits, no staging.

**Reviewed:** `class-lab-doodle-l1/docs/ai-studio/g1-2/TEACH-THE-MACHINE-LEARNING-CONTENT.md` (draft 2, 88 lines).
**Against:**
- manuscript `19-DOODLE-CONTENT-FIRST-TEACHING-MANUSCRIPT.md` (163 lines);
- my readback `G68-DOODLE-MANUSCRIPT19-READBACK.md` (O1-O3, D1-D6);
- the gate record `20-CONTENT-FIRST-REVIEW-AND-GATES.md`;
- engine and packs in `~/class-lab-doodle-l1` (branch `agent/doodle-l1-rebuild`);
- two new engine probes I ran today: `scratchpad/probe/table-probe.mts` and `tie-probe.mts`. Their output is quoted below.

## Verdict: PASS with fixes

The table is a faithful condensation of manuscript 19, and it states nothing false about the classifier.

**Fidelity**
- O1 is applied: "fits / does not fit / not sure" is the child's judgment, and "matched card" is no longer a child word.
- O2 is applied: there is one name, "Tricky List", and "mismatch" is gone.

**What it lacks**
- It does not yet say how help is reduced from lesson to lesson. Manuscript line 151 makes that a gate.
- It shows "stays wrong" in L5's teaching column but never in L5's worked example.
- It dropped three build caveats the manuscript keeps.
- L7 is too much for Grade 1 as written.

**Blocking:** no P0. There are five P1s. They are copy-level changes to the table, and none of them reopens gate 1.

## Findings

### P1

**P1-1 · L5: "a drawing can stay wrong" is taught but never shown.**
- The row teaches "changed is not the same as improved: a drawing can stay wrong" (manuscript line 95).
- The worked example only ever shows one picture that changes and one that stays right, so a 6-year-old never sees "same, still wrong".
- The engine gives us that case for free. My probe added ONE upside-down card (`kind-down-1`) to an upright-only model:
  ```
  doodle-practice    upside-down    v1 circle → +1 card triangle (via kind-down-1 0.891)
                     pointing-left  v1 circle → +1 card circle   (unchanged, still wrong)
  doodle-l1-teacher  upside-down    v1 circle → +1 card triangle
                     pointing-left  v1 circle → +1 card circle
  every circle and upright triangle (left out of the model, tested against the rest): same answer before and after, both packs
  ```
- **Fix:** run three prepared pictures before and after: upside-down (changes), pointing-left (same, still wrong) and an upright one (same, right). The Grade 1 "same / changed" goal then has a real "same" that isn't a success.
- **Still open from my readback (D3):** the one-card repair and the upright-triangle control are true today but not pinned.
  - `fixKinds.test.ts` adds TWO cards and checks circles only.
  - Pin the exact three-picture set in a test before L5 is authored.

**P1-2 · Reducing help is stated as a principle, not specified per lesson** (line 70; manuscript line 151 "Later lessons must reduce scaffolding").
- L1, L3, L4, L5 and L7 all end in a two- or three-chip choice.
- **Fix:** add a column "Help we take away".
- Suggested fade:
  - **L1:** the teacher models; the child chooses a chip.
  - **L3:** the child fills the mat from their own prediction.
  - **L4:** the child designs the hard drawing (no chips for the design).
  - **L5:** the child picks which drawings to re-run.
  - **L6:** the child audits their own cards, and "none found" is allowed.
  - **L8:** the child chooses the cases and the reason.
  - **L9:** the child predicts from their own list, with no hint.
  - **L10:** sentence frames only.

**P1-3 · "Not built yet" lists only the portfolio. The manuscript and my readback name three more dependencies that the table now hides.**
- **D5:** carrying work from L3 to L10 across devices.
  - Manuscript lines 15 and 77 keep L3's "named recovery route" as a build requirement (O3).
  - The table's L3 row and "Carries to next lesson" column state the carry as if it works.
  - Today a new device silently falls back to the prepared model.
- **D2:** the 4-part Tricky List entry and its three reasons cannot be stored.
  - `schema.ts:101` is `TrickyStatusSchema = tricky | fixed | outside`.
  - `schema.ts:66` `noticed` is short text only.
  - There is no reason field and no "hard try that fit".
- **D1:** the L7 lamp and the "a person checked the guess" event do not exist. `ActionIdSchema` is at `schema.ts:15`.
- **Fix:** add a one-line "Build needed" note on rows L3, L7, L8 and L10.

**P1-4 · L7 is overloaded for Grade 1.**
- One class holds two binary questions, an untaught square, a scribble, and a BlockLab transfer with a newly taught event block.
- I argued for putting the gate in L7 on 4 November and still do. The fix is to shrink it, not to move it.
- **Fix:**
  - Grade 1 answers only "Did we teach this kind?". "Can we tell what was drawn?" (the scribble) becomes Grade 2, which manuscript line 113 already allows ("only if needed").
  - BlockLab is one prepared program. The child adds the single "a person checked the guess" block and sees the lamp stay off until the check.
- L5 and L8 are not overloaded; see Q4.

**P1-5 · Portfolio "How it guesses: L1 explanation, said by the child" has the wrong source and an unsaid storage choice.**
- L1 explains *Concy's* prepared model. The child's sentence about *their own* learner is the L10 rehearsal (manuscript line 135).
- "Said by the child" has to be saved somehow, and recording a 6-year-old's voice is a separate child-data decision.
- **Fix:**
  - Source: "L10 rehearsal (the L1 idea, applied to my learner)".
  - Saved as a chosen sentence frame, or a teacher-transcribed one. No audio recording unless Suneet decides otherwise.
  - Add the missing part manuscript line 135 requires: **the exact version shown on every result**.

### P2

| # | Row | Problem | Fix |
|---|---|---|---|
| P2-1 | Truth section, last line | "A very tiny drawing can flip; this is a teacher note, not a lesson idea." The manuscript does use it in lessons: L8 (line 119, "do not automatically diagnose it as a missing card") and L9 (line 127, the tiny-circle new challenge). This changes the manuscript without saying so. | Either mark it "changed from manuscript, Suneet to confirm", or restore it as a Grade 2 extension in L8/L9. Either way, L4's worked "small triangle" must be *small, not tiny* (the 32×32 grid). |
| P2-2 | L9 worked example | "A visitor draws a different upside-down triangle." The only prepared visitor pack is Sam's, and its hard case is a **sideways** triangle (`packs.ts:1653`). `friendCards.test.ts` proves it fools "even one that learned Lesson 5's upside-down kinds". | Use Sam's sideways triangle against the list entry "upside-down triangles were hard". It is a better lesson: the list's reason must widen to "turned triangles". Otherwise author and probe an upside-down visitor drawing. |
| P2-3 | L6 worked example | The "wobbly triangle named Triangle" card is not in `doodle-l6-sneaky` (`packs.ts:1585-1592`). Only the wrong-name card is proven, in `sneakyCard.test.ts`. | Author the wobbly-right card and probe that it does *not* mislead the same test drawing. |
| P2-4 | L7 | The square's real answer has no fixture, so a teacher diagram could script it. | Add a probe for the prepared square and scribble on the L7 model; the diagram shows the probed name. |
| P2-5 | Truth section | k = 1 is cited only at `l1Puzzles.ts:129`. The engine's own default is **k = 5** (`engine.ts:167`). With k = 5, "the card it used explains the name" and "a taught card finds itself" can both fail. Today every Doodle call passes 1: all 43 lesson configs say `"k": 1`, and `TrainerStage.tsx:398` defaults to 1. "Testing does not add cards" has no citation. | Cite the configs and TrainerStage. Add "every new board must pass k = 1". Cite `DoodleBench.tsx:411-415`: guess classifies and records a gate event, and adds no example. |
| P2-6 | Truth section, near-tie line | It is right that 0.916 vs 0.909 is `l1tray-circle-1`; I reproduced it. It misses the case that matters for *name* prediction: `l1n-namer-between` is a near tie **across names**, circle-2 0.703 vs triangle-1 0.686. | Add: "In-between drawings can flip names; never use one as a predict-the-name item unless the step is about close calls." |
| P2-7 | L1 "What we teach" | "A person names a drawing with a rule" overstates it. The manuscript says a person *can follow* an explicit rule (line 34). | "We can name it with a rule we can say out loud ('3 corners, so triangle')." |
| P2-8 | L2 | It drops two lines from manuscript line 71: 4+4 is "an activity scaffold, not a universal machine-learning requirement", and "a live first trial may succeed or fail". | Restore both lines. Without them, a teacher can tell children "it needs 4 to learn". |
| P2-9 | Portfolio | "My teaching cards: L2 (and L5)" omits name fixes from L6. The visitor drawing is another child's work stored in this child's portfolio. | "L2, L5 additions, L6 fixes". Label the visitor drawing "a classmate" or "a visitor", never by name. |

## 1. Fidelity to manuscript 19

Every row's question, teaching, worked example, Grade 1 and Grade 2 goals, misconception and carry match the manuscript's lesson sections (lines 59-137), except for the items above.

**Drops**
- L2 scaffold caveat (P2-8);
- L3 recovery requirement (P1-3);
- the tiny case (P2-1);
- the version on the exhibit (P1-5).

**Distortion:** L1's "a person names with a rule" (P2-7).

**Additions:** none of substance. The Truth section and the five-skills list are condensations of manuscript lines 9 and 151.

**O1-O3**
- **O1 applied:** child judgment "fits / does not fit / not sure" in L1 and L3; "matched" appears nowhere in a child's mouth. The 9 November rebuilt L1 JSON also uses "fits" ("A person looks and decides: fits, doesn't fit, or not sure").
- **O2 applied:** one name, "Tricky List"; the L10 frame says "It fit every picture I tried".
- **O3 dropped** from the table; see P1-3.

## 2. Truth: classifier claims, and which examples are engine-checked

All six claims hold:
- **k = 1:** holds module-wide, with the default caveat in P2-5.
- **crop + stretch:** `engine.ts:100-128`. There is also a light blur, which needs no child mention.
- **no rotation.**
- **always a taught name:** with k = 1 it is the nearest card's name, and there is no "neither".
- **testing doesn't teach.**
- **a taught card finds itself:** cosine 1.0.

| Lesson | Worked example | Engine-checked? |
|---|---|---|
| L1 | Prepared runs: circle → card 2, triangle → card 5, her drawing → Circle via card 2 | **Yes.** `l1NamerRun.test.ts` and `l1PaidFixtures.test.ts` |
| L4 | Upright-only model: upside-down → Circle, tall → Triangle | **Yes.** `trickCards.test.ts`, both packs. pointing-left → Circle also proven. The "small" triangle is not in the pack (P2-1). |
| L5 | +1 upside-down card: Circle → Triangle; control unchanged | **True by my probe today, not pinned.** `fixKinds.test.ts` uses 2 cards and circles only (P1-1). |
| L6 | Wrong-name card misleads nearby drawings; fixing it repairs them | **Yes.** `sneakyCard.test.ts`. The wobbly-right card is unprobed (P2-3). |
| L7 | Square → Circle or Triangle | **Needs a probe** (P2-4). True by construction, but the exact answer is not fixed. |
| L9 | Visitor's turned triangle | **The pack proves Sam's sideways, not an upside-down** (P2-2). |
| L2, L3, L8, L10 | Paper, record or child-model examples | Nothing to probe. L3's "finds itself" is a one-line test worth adding. |

## 3. Learning goals: are they observable and achievable at 6-7?

Every Grade 1 goal is an observable act: point, choose, place, finish a sentence aloud. None needs reading or typing. Every Grade 2 goal adds one spoken reason.

**Overload ranking:** L7 (real; P1-4) > L5 (manageable) > L8 (manageable).
- **L5 is manageable** if "control" stays a teacher word ("a picture it already got right"). Grade 1 does the prepared run plus ONE of their own pictures with the teacher.
- **L8 is a consolidation, not new teaching.** All three reasons were taught in L4/L5, L6 and L7. The 4-part strip can arrive pre-filled from the record, so Grade 1 only points to a reason or says "not sure yet". L8's real risk is data, not thinking: D2 and D5.

## 4. Progression

**Each idea is taught before it is used:**
- closest card: L1 → L4, L6;
- the box: L4, before any box explanation;
- version: L2 → L5, L9, L10;
- same drawings before and after: L5 → L9;
- three causes: L4/5, L6, L7 → L8;
- the fits judgment: L1 → L3.

I found no broken link.

The only gap is the reduction of help (P1-2). As written, a child could meet a near-identical two-to-three-chip ending in five lessons.

## 5. Portfolio (L10)

**Right:**
- it is assembled from real work, never a template;
- "before and after only if real";
- the teacher view is read-only;
- saving, reopening and the teacher view are honestly marked unbuilt.

**Fix:**
- the "How it guesses" source and its storage (P1-5);
- the missing version on each result (P1-5);
- L6 fixes and visitor labelling (P2-9);
- the unbuilt list must also name D2 (the Tricky List schema) and D5 (L3-L10 carry), because three of the seven parts come from them.

## 6. The five open questions

1. **The word for the machine.** Use **"the picture AI"** everywhere a child reads it: "Concy's picture AI" in L1, "my picture AI" from L2.
   - L1 was accepted on 9 November with this word.
   - The curriculum promises "an AI that recognises their own drawings".
   - The possessive carries the L1 → L2 handoff by itself.
   - Keep "picture learner" as a teacher word only. Manuscript line 46's teacher/child split allows that.
   - Rename the platform constant `LEARNER_TOOL_NAME = "My Picture Learner"` (D4).
   - This is Suneet's call; that is my recommendation.
2. **L1 prediction: name or kind of card?** At k = 1 the outcome is identical (the card's kind IS the name). The difference is what the child is looking at.
   - Keep the **name** wherever the live model runs (manuscript line 65).
   - Allow "a Circle card or a Triangle card?" only in the Learn worked example, where the mechanism is on screen. The manuscript allows card-pointing in a two-card paper example.
   - Never ask for the exact card. Five of the nine L1 fixtures have a runner-up card within 0.010 of the winner.
3. **L7 holds two ideas.** Yes, too much for Grade 1 as written. Keep both but shrink them (P1-4): Grade 1 asks one question, and BlockLab is one block in a prepared program.
4. **Grade 1 load in L5 and L8.** Both are within reach with the scoping in §3. L5 becomes clearer with the pointing-left picture (P1-1), because "same" then sometimes means "still wrong".
5. **L10 depends on an unbuilt portfolio.** Build it inside this module; don't hold L10.
   - Manuscript line 11: "The last class must save a child-owned portfolio project."
   - It writes children's work to the database across devices, so it is release class C: migration, review and rollback.
   - Its data contract (versions, case source, Tricky reasons) is the same contract D2 and D5 need. Design that contract next, before any L3+ lesson is authored against it.

## What clears it

- **P1-1 to P1-5:** five table edits. P1-1 also needs one pinned engine test, done when L5 is built.
- **P2-1:** needs Suneet's yes or no on demoting the tiny case.
- **The rest:** single-line edits.

With those, I would pass the table as the module's teaching contract.
