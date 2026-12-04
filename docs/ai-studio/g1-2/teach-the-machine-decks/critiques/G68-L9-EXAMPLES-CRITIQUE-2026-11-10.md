# G6-8 critique: Lesson 9 examples pass, "Does it work for other people?"

10 November 2026. Review only. Nothing edited, no Supabase, no network or AI calls.

**Read:**
- `teach-the-machine-decks/lesson-09/`: all 18 slides' text and notes (`decktext.py`), the HTML of `reason-fits`, `predict`, `check-predict`, `harder-test`, `remember-list`, `one-test` (sizes, strokes, `data-build-in`), and all 18 shots.
- `EXAMPLES-BRIEF.md`, `REVIEW-BRIEF.md`, the L1 and L10 examples critiques, and my `G68-L9-DECK-CRITIQUE-2026-11-10.md`.
- `client/src/lib/doodle/deckExamplesL9.test.ts`, `friendCards.test.ts`, `trainer/packs.ts` (doodle packs), `lib/blockly/stages/DoodleTestDesigner.tsx:139-168`, `lib/doodle/testQuestions.ts:40-55`, `data/projects/doodle-l3-tester.json:407`, `data/projects/doodle-l9-ready-for-guests.json:172-190,415-430`.

**Ran:** `node tsx --test deckExamplesL9.test.ts friendCards.test.ts trickCards.test.ts` in `class-lab-doodle-l1/client`:
```
ℹ tests 14  ℹ pass 14  ℹ fail 0
```
`deckExamplesL9.test.ts` is NOT in root `package.json` `test:client` (grep count 0; the file is untracked, as are L3-L8's).

**Probes** (my scratch: `scratchpad/l9ex/probe.mts`, `near.mts`; k=1; C/T = nearest Circle / Triangle example):
```
                     l1t                 prac              l1t+kind-down-1     l1t+both L5 kinds
trick-upside-down    Circle  .471/.326   Circle .576/.338  Triangle via kind-down-1 .471/.891
sam-sideways         Circle  .515/.449   Circle gap .038   Circle .515/.449 (gap .066)   Circle gap .036
sam-triangle         Triangle gap .499   gap .499          gap .499
sam-circle           Circle  gap .365    gap .329          gap .323
vis-circle-1         Circle  .791/.537   Circle gap .276   gap .254            gap .243
vis-triangle-1       Circle  .459/.437   Circle gap .076   Triangle gap .046   Triangle gap .058
vis-cloud-1          Triangle .560/.677  Triangle gap .148 gap .117
guest-gap-2          Triangle .426/.798  Triangle gap .424 gap .372
practice-triangle-4 rotated 270 (the L5 card G6-8 proposed): Circle gap .081 (l1t), .060 (prac), .081 (l1t+k1)
near copies: vis-cloud-1 ~ delivery-cloud (L7) 0.955; sam-triangle ~ l1n-guest-triangle (L1) 0.973
```
**Not checked:** how the L9 app's `mode: "trick"` picks which tray card a child tests; whether a new gap-triangle seed clears 0.05 (it is the builder's to probe).

## Verdict: PASS with fixes

The pass is careful:
- every drawing is a real pack card drawn from its strokes, 200 to 260px, stroke about 5.5px at 1920 (checked in the SVGs);
- every printed answer is real, pinned, and clears 0.05 on `doodle-l1-teacher`;
- answer chips are neutral; visitors are unnamed on slides; child slots stay empty;
- the AI choice (l1-teacher, because sam-sideways is a near tie on practice) is right and named in the notes.

My deck critique's P1-2, P1-3, P1-4 and P1-5 are fixed. P1-1 (prediction handed over) is half fixed: the drawings differ from the modelled set and none is turned, but a new hint path opened (P1-3 below).

No P0. Six P1s.

## P1

**P1-1 · `remember-list`, `reason-fits`: "No example like it" is not the module phrase.**
- 5 hits on `remember-list` (reason pill, yellow chip, DO, ASK, truth note), 2 on `reason-fits` (both cards). L8 and L10 already say "drawn this way" (grep).
- To a child, the upside-down triangle IS like the triangle examples (L1/L10 finding).
- **Fix:** "No example drawn this way" everywhere. Add to the truth notes:
  - upside-down: "Evidence: adding ONE upside-down example (`doodle-l5-kinds` kind-down-1) turns it to Triangle via kind-down-1 (0.891) on `doodle-l1-teacher`."
  - sam-sideways: "Evidence: teaching it fixes it, `friendCards.test.ts` 'Concy's Lesson 1 AI: with the sideways triangle taught…'."

**P1-2 · `predict` vs `update`/`reason-fits`: the teacher's model predicts past the list, then the deck calls the result "my list didn't say".**
- `predict` think-aloud: "It isn't upside down, but it is turned. Hmm, maybe." Then "Our list says number 2 might trick it."
- `update` notes, card 2: "It tricked it, but my list didn't say it would. (The next slide shows this one.)" `reason-fits` is titled "It tricked it in a new way".
- So the same result is "my list said" on slide 9 and "my list didn't say" on slide 13. The model also reasons from the category "turned", which `check-predict`'s own WATCH FOR forbids ("Show me where YOUR list says that") and `reason-fits` forbids ("never write turned triangles tricked it").
- **Fix (preferred):** use the L5 entry (see the ruling below). The list says "the sideways one still tricked it", number 2 is a direct match, the outcome is "It tricked it, like our list said. Add it.", and `reason-fits` is retitled to match.
- **Fallback (no L5 change):** the think-aloud says "Our list only says the upside-down one. None of these is upside down. My list doesn't say: a fist." The slide line becomes "Point to it, or show a fist." Then "in a new way" is true. This weakens the pointing model, which is why I prefer the L5 entry.

**P1-3 · `harder-test` → `check-predict`: the answer path for drawing 1 is primed (flag 4).**
- `harder-test` shows vis-circle-1 with "A visitor drew this circle their way: wobbly and squashed. It may not look like any of your examples… (It can say the wrong name.)". Its note says it "comes back on the next slides as drawing 1 for the children to predict".
- `check-predict` SAY first: "a wobbly circle, a triangle with a gap, and a cloud". The same slide's HELP WE TAKE AWAY bans "name what is odd about a drawing". "Wobbly" and "with a gap" are exactly that.
- **Fix:**
  - `harder-test` gets a distinct new visitor card (no answer is printed there, so it needs no pin): e.g. a new `doodle-visitor` squashed upright triangle. Not a circle, gap or turned drawing, so it primes nothing on `check-predict`. Delete the "comes back as drawing 1" note.
  - `check-predict` SAY: "A visitor drew these three: a circle, a triangle and a cloud."

**P1-4 · `check-predict` drawing 2 (guest-gap-2) is an L3 repeat, not a visitor drawing (flag 3).**
- In L3, a child who picks the gap question and "Concy's guest drawings" runs `doodle-l3-guest-gap` cards 1 and 2 on their own AI (`DoodleTestDesigner.tsx:152`, `testQuestions.ts:54`, `doodle-l3-tester.json:407`). The trial is saved as a prepared card labelled "Concy's guest" (`:168`, `testQuestions.ts:199`).
- So some children have this exact drawing on their record. It is not "a visitor's", and their "prediction" is a lookup.
- It also reads as an open corner: `withGap(…, 0.72)` drops about a whole side (shot 10).
- **Fix:** author one new `doodle-visitor` gap triangle (fresh seed, keep about 0.85 so it still reads as a triangle), probe it on `doodle-l1-teacher` (and l1t+kind-down-1 if you take the L5 route), require gap ≥ 0.05, and pin it in `deckExamplesL9.test.ts`. Feasibility not checked.

**P1-5 · `reason-fits`: the answer and the verdict arrive in one reveal.**
- No slide in the example set has `data-build-in` (grep). `reason-fits` shows sam-sideways' "Circle" chip, the title "It tricked it in a new way" and the new entry at once. The class never signs the teacher's modelled test, which breaks the routine the deck is teaching.
- **Fix:** two builds. First the "After" drawing with "It said **Circle**" and the title "We tested number 2". The class signs. Then the verdict title and the new entry sentence.

**P1-6 · Deck and app disagree on which visitor drawings the children test (R6 dependency).**
- The L9 app's test and teach steps use tray `doodle-l9-friend` (`doodle-l9-ready-for-guests.json:190,429`). That is Sam's set, the one the teacher already modelled on `predict`.
- `check-predict`'s three drawings are not in the app. So `test`'s "The drawing you picked goes into YOUR picture AI" can't happen in-app for them, and in-app children would test the modelled set.
- **Fix:** add a BUILD GAP line to `check-predict` and `test`: "The app's L9 tray is still Sam's set. Until it offers these three, test them [teacher fallback]." Either rebuild the tray to the `check-predict` set, or swap the model and `check-predict` sets. How `mode: "trick"` chooses cards was not checked.

## P2

| # | Where | Problem | Fix |
|---|---|---|---|
| P2-1 | `reason-fits`, `one-test` notes | "vis-triangle-1 is an in-between drawing on every prepared AI" is false: Circle gap .076 on practice, Triangle gap .058 on l1t+both L5 kinds. | "On THIS prepared AI it is an in-between drawing (Circle .459, Triangle .437)." That alone shows the next sideways one could go either way. |
| P2-2 | `packs.ts` comment, `friendCards.test.ts` name | "fools all of them, including one that already learned Lesson 5's upside-down kinds" pins the name, not the gap (.038 practice+L5, .036 l1t+L5). | Add a gap assert or reword. Not a deck edit. |
| P2-3 | `check-predict` notes | 3,125 characters; the visible core is buried under BUILD GAP and three WATCH FORs. | Core: KEY, HELP WE TAKE AWAY, the SAY, the 3-2-1 show, SHOWS IT BY. The rest under "if time", truth block last. |
| P2-4 | `check-predict` drawings 1 and 3 | Both read as spiky blobs at a glance (shot 10). | Fine once named (P1-3 SAY). |
| P2-5 | `remember-list` pills | The reason pills are coloured; "No example like it" is the same blue as the Fits sign (`reason-fits` expects Fits). | Neutral pills, like the answer chips. |
| P2-6 | `deckExamplesL9.test.ts` | Not in `test:client`, so CI never runs it. | Add L3-L9 deck tests to `test:client` when committing. |
| P2-7 | `check-predict` truth note | vis-cloud-1 is 0.955 to L7's delivery-cloud. | Good for list matching. Say so in the WHY THESE THREE note. |

## Rulings on the builder flags

1. **"Fools even after it learned upside-down" removed.**
   - Agree for practice+L5 (.038) and l1t+both kinds (.036): both are near ties.
   - On l1-teacher plus ONE upside-down example (kind-down-1, L5's ruled one-example state), sam-sideways stays Circle at .515/.449, gap .066. So the claim is true for that exact AI and may return only with it, pinned.
2. **vis-triangle-1 excluded.** Agree on `doodle-l1-teacher` (.022). The note's "every prepared AI" is wrong (P2-1).
3. **guest-gap-2.** A repeat for children who chose gap + Concy's guest in L3. Swap (P1-4).
4. **vis-circle-1 on both slides.** No answer is printed on `harder-test`, but it is framed there as the harder case and named "wobbly and squashed". Use a distinct card on `harder-test` (P1-3).
5. **A visitor "hard try that fit".** One exists: **vis-circle-1** → Circle via l1teach-circle-2, .791 vs .537 (gap .254), and Circle on every prepared AI I ran (gaps .243 to .276).
   - Other fits with gap ≥ .05 are not usable as unseen visitor drawings:
     - sam-circle (.365) doesn't look hard and is on `predict`;
     - guest-gap-2 (.372) is L3's;
     - trick-tall-thin (.375) is L4's;
     - l1n-debug-lumpy-circle (.305) is L1's;
     - guest-coloured-1 (.053) is marginal and L3's.
   - Keep vis-circle-1 on `check-predict`. It may also carry `update` card 3 as "our example" (after the children's test), pinned.

**Phrase:** "No example like it" must become "No example drawn this way" (P1-1).

**L5 entry (G6-8's question): yes, prefer it, with conditions.**
- With the L5 card (practice-triangle-4 turned 270°) on the L5 AI (l1-teacher + kind-down-1), the numbers hold:
  - the card itself: Circle .081;
  - sam-sideways: Circle .066;
  - sam-triangle .499 and sam-circle .323;
  - vis-circle-1 .254 and vis-cloud-1 .117;
  - upside-down shows as fixed (Triangle .891), which matches L5's story.
- Benefits:
  - `predict` becomes a direct list match, with no "turned" leap (fixes P1-2);
  - a child can no longer say "we fixed that in Lesson 5" to the upside-down entry.
- Conditions:
  - L5 authors and pins the card;
  - L8's "our example" list moves to the same AI state (today L8 uses trick-upside-down on plain l1-teacher);
  - L9 names the AI as "l1-teacher + kind-down-1" and never l1t+both kinds (sam-sideways .036).
- Otherwise use the P1-2 fallback.

## What clears it

- P1-1: the phrase and the evidence lines.
- P1-2: the L5 entry, or the fallback.
- P1-3 and P1-4: new `harder-test` and gap cards, probed and pinned; the neutral SAY.
- P1-5: the `reason-fits` builds.
- P1-6: the BUILD GAP line plus a tray decision.
- Then re-run `deckExamplesL9.test.ts` (with l1t+k1 asserts if you take the L5 route) and re-shoot `harder-test`, `predict`, `check-predict`, `reason-fits` and `remember-list`.
- P2s go to the follow-up list.
