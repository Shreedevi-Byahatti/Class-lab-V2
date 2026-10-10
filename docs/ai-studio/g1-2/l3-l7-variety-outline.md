# L3 and L7: variety redesign outline (v1, 2026-10-10)

Status: **built** on `agent/ttm-l3-l7-variety` (2026-10-10), following Suneet's call to ship the best L1-L9 together. The notes marked *As built* record where the build differs from this outline.

Goal: children become **test designers** (L3) and **booth owners** (L7). These roles must change what children *do*, *decide* and *keep*, not just the lesson titles.

## What stays the same

- The lesson shell: story deck, LabConcepts teaches, Studio applies.
- One unplugged step, one debug step, a 3-question middle quiz, a 5-question final quiz, then the recap.
- Exactly 45 minutes per lesson, at most 5 beats per step.
- Concy lines of 7 words or fewer, captions of 10 or fewer, instructions of 15 or fewer.
- The child's own circle/triangle AI from L2.
- No new shape classes.
- Banned on screen: signal, event, program, evidence, audit, version, model, label, supported, trace, behaviour, conclusion, ≠.

## The test each lesson must pass

| | What children do differently | What they decide | What changes because of it | What they show afterwards |
|---|---|---|---|---|
| **L3** | Choose a test question. Draw 2 tests themselves. Then hand the pad over: a partner draws 2 the child has not seen, or the child uses Concy's guest drawings, clearly named. | Which question to test. Which sentence their own results allow. What to test next. | The test board asks for the chosen kind of drawing and refuses one that is clearly not that kind. The right sentence is worked out from *their* 4 results. | **My test notebook**: the question, 4 drawings each marked *me / my partner / Concy's guest*, the AI's answers, the sentence their results allow, and their next question. |
| **L7** | Run a mixed delivery of 6 pictures through their AI and send each one to a place in the booth. Then draw their own pictures and send those too. | For each picture: one of its taught shapes, not one of its shapes, or too unclear (ask the maker). For a taught shape: was the AI's answer right? | A wrong route is explained from the picture itself (corners, round, points), never from a forced AI failure. The child's routes fill the booth guide. | **My booth guide**: "Use it for these (and check every answer)" and "Ask us about these", built from the pictures they actually routed, with the AI's real answers. |

---

## Evidence behind the design

### Correction 1: which drawing differences survive preprocessing

**How the engine prepares a drawing** (`client/src/lib/trainer/engine.ts:104`):
1. Crop to the ink.
2. Stretch to fill a 32×32 grid, separately in width and height.
3. Apply a 3×3 blur.
4. Normalise.

So size, position and stretch are mostly erased before the AI sees anything.

**The probe** (`scratchpad/probe-investigations.mts`, read-only):
- 40 simulated children. Each has a taught AI of 4 circles and 4 triangles, drawn with the real child pen thickness (1.9).
- Each child gets 3 tests per cell.
- "Survives" means a variant is further from its plain shape than two ordinary drawings of that shape are from each other. The plain-vs-plain similarity is 0.92 for circles and 0.84 for triangles.

| Difference | Circle: survives? AI right | Triangle: survives? AI right |
|---|---|---|
| huge | no, 120/120 | no, 120/120 |
| tiny | **yes**, 73/120 | barely, 120/120 |
| stretched tall / squashed flat | barely, 120/120 | no, 120/120 |
| shaky line | barely, 120/120 | no, 120/120 |
| coloured in | **yes**, 100/120 | no (a thick pen already fills a small triangle), 120/120 |
| left open (a gap) | **yes**, 120/120 | **yes** (sim 0.48), 120/120 |
| face or flag added | barely | no |
| drawn twice | no | no |
| dotted line | no | **yes**, 120/120 |

**Decision.** L3 offers three test questions whose difference reaches the AI:
- **Small circles**
- **Coloured-in circles**
- **Triangles with a gap**

All three are kept, whatever their results. "Triangles with a gap" survives strongly yet matched 120/120 in the probe. **All-matching is a valid, honest outcome**, and the claim step and quiz Q4 teach exactly that. Failing is never the criterion.

Excluded, because the difference never reaches the AI (the test would not test what the child thinks it tests): huge, stretched, shaky, drawn twice, decorations. **Direction is excluded too**; it is L4's lesson.

Caveats:
- The probe is simulated hands. Real drawings vary more. It shows whether a difference *reaches* the AI, not how a child's AI will do.
- Before building, re-run the probe against the playtest's real L2 teaching states.

### Correction 6: saved work and rollback

Facts (file:line in the research note):
- The ledger envelope passes unknown keys through, but `sanitizeLedger` rebuilds it from known arrays only (`fold.ts:68-97`).
- Item schemas are `.strict()` (`schema.ts:20-109`). An unknown field or enum value drops that item.
- Every load sanitises (`merge.ts:19-20`, `store.ts:1878/1926/2108`), and every save writes the stripped copy back to localStorage and the server (`store.ts:2206`, `play.routes.ts:174-177`).

**So older code permanently deletes any record it does not know, the first time it loads and saves.** That is a defect, not compatibility.

**Design rule for this redesign: store every new fact in records and fields that both #158 and prod already accept.**

| New fact | Where it is stored | Survives rollback to #158? | To prod? |
|---|---|---|---|
| L3 test drawings and AI answers | Card (`source:"child"`, `drawnAs:"test"`) plus Trial (`taskId:"four-fair-tries"`), as today | yes | yes |
| L3 Concy's guest drawings | Card `source:"prepared"`, `pack:{id:"doodle-l3-guest-<question>"}`, plus `b64` so the picture still renders where the pack is unknown | yes | yes (picture kept through `b64`) |
| L3 the sentence their results allow, and their next question | **EvidenceCard** (`schema.ts:62-68`): `kind:"mismatch"` or `"no-mismatch-found"`, `trialIds` (the 4 tries), `noticed` (≤80 chars, the sentence), `nextTry` (the next question). Same schema in prod and #158. | yes | yes |
| L3 which test question was chosen | Kept in the session from step 3 to step 6. Recorded durably in step 7 as part of the EvidenceCard's `noticed` text ("Small circles: 3 of 4 matched"). If the session is lost before then, step 6 asks again (see the fallback). | yes | yes |
| L3 partner-drawn tries | *As built:* an EvidenceCard per partner try (`taskId:"four-fair-tries:partner"`, `trialIds:[that try]`, `noticed:"Drawn by my partner"`). The try itself stays the child-side Card + Trial. | yes | yes |
| L7 routes and AI answers | Card plus Trial with `taskId:"mixed-delivery"`. Taught shape → `matches`, or `not-what-i-drew` + `corrected`. Not its shapes → `neither` (card `drawnAs:"outside"`, `intendedClassId:null`). Ask the maker → `unclear`. Prepared delivery cards also carry `b64`. | yes | yes (kept; prod's L7 is a different lesson, so it isn't shown) |
| L7 booth guide | **Not stored.** It is derived from those trials every time it is shown. Nothing extra to lose. | yes | yes |

**Extra rules:**
- **Delivery trials do not go on the Tricky List.** Tricky owner comes from the model (`fold.ts:168-192`), so prepared cards would become `owner:"mine"` and appear in L5, L8 and L9.
- Only the child's own drawings in L7 step 7 use the Tricky decision, as today.
- Roles come from `roleForNewTrial`, never `practice`, because practice trials are evicted first (`ledger.ts:119-123`).
- **Evidence cap:** 24 per module (`ledger.ts:131`). L3 writes at most 3: one notebook card (a replay with the same tries adds none) and one per partner try.

### Correction 6: completion ids

How completion works:
- `completedTaskIds` / `wonTaskIds` / `xpAwardedTaskIds` are unioned and never removed. XP is never revoked (`store.ts:1290-1310`).
- A removed id is harmless.
- **A new id on a lesson a child already finished** shows that step unfinished, and strict order then locks the steps after it until the child does it.
- **A rewritten quiz under the same id is unsafe.** Answers are keyed `project::task::beatIndex` with the picked *index* (`quizProgress.ts:81`), so a returning child would see an old answer on a new question. Rewritten quizzes get new ids.

| Lesson | Kept ids (content may change) | New ids | Removed | A child who finished it under #158 |
|---|---|---|---|---|
| L3 | new-or-seen, paper-test-partners, fair-test-plan, repair-test-plan, concy-quick-quiz (questions unchanged), **four-fair-tries (still `tests:4`)**, what-happened, choose-next-test, tested | `final-check-v2` (rewritten final quiz) | read-a-test-record, quick-check | Every board still counts as done (4 tries already ≥ 4). They see one unfinished step: the 5-question final quiz. |
| L7 | two-answers-only, paper-two-names, neither-or-unsure, you-decide, mystery-drawings (`tests:2`, was 3), read-outside-results, share-your-boundary, you-are-the-boss | `mixed-delivery`, `booth-quiz` (rewritten middle quiz), `booth-final-check` (rewritten final quiz) | concy-quick-quiz, what-would-help, quick-check | They see three unfinished steps: the new delivery board (9 min) and the two rewritten quizzes. That is the new content; it isn't busywork. |

L3 keeps `four-fair-tries` as **one board of 4 tries** (2 by the child, then 2 handed over) instead of splitting it. This is exactly so that children who already finished L3 are not locked out.

---

## L3 · Test It With New Drawings

**"Be the test designer."** 10 steps, 45 minutes.

**Story deck:** keep it ("Guests draw new pictures." / "A new drawing is a real test." / "Write down what really happens.").

| # | id · type · min | Beats (≤5) | Studio: the child does | Gate |
|---|---|---|---|---|
| 1 | new-or-seen · Learn · 3 | Keep the 3 beats: a visitor brings unseen pictures; teaching card vs fresh test; Guess never adds to teaching | (beats only) | beats |
| 2 | paper-test-partners · Unplugged · 6 | Keep the 3 beats (find a partner; hide your drawing and swap; name it, then compare). Add a **4th beat: "Next, your partner will draw on your test pad. No peeking!"** It sets up step 6. | Paper swap off screen. **Solo route:** the teacher holds up a hidden drawing to the class. | beats |
| 3 | fair-test-plan · Guided · 4 | 1 "A good test starts with a question." 2 "Pick one question for your AI." 3 (choice) | **Pick a test question.** 3 picture cards: "Does it know **small circles**?" / "**coloured-in circles**?" / "**triangles with a gap**?" | One card chosen. It is kept for this session and recorded in step 7 (see storage). |
| 4 | repair-test-plan · Debug · 4 | 1 "Concy planned a test." Her plan uses a card from the teaching tray, of the child's chosen kind. 2 "Can it test something new?" 3 Repair: swap it for a fresh drawing. 4 **Check the repaired plan:** "What does a fresh one test?" | Taps: find the reused card → "Swap for a fresh drawing" → the repaired plan's check answer | All three correct (a full repair: spot, fix, check) |
| 5 | concy-quick-quiz · Quiz · 3 | **Unchanged** (same 3 questions, same id) | quiz | quiz |
| 6 | four-fair-tries · Practice · 10 | 1 "Your notebook opens." (image) 2 "Draw two, then hand it over." 3 "Check every answer." 4 "Keep surprises." | **Tries 1–2 (me):** draw the chosen kind → name it (⭕/🔺/Something else) → Guess → ✓ / Different / Neither / Not sure. **Hand-over screen:** "Who draws next?" **[My partner]** or **[Concy's guest drawings]**. **Tries 3–4:** the partner draws while the child looks away (the pad shows "No peeking!"), then the child names it, guesses and checks. With Concy's guest, 2 named prepared drawings are shown one at a time. | 4 judged tries, every mismatch decided (as today) |
| 7 | what-happened · Reflect · 4 | 1 "Read all four." 2 "Which sentence do your tries allow?" 3 (choice) | Shows the 4 notebook rows, each marked *me / partner / Concy's guest*. **Pick the sentence** from 3 options generated from *their* results. | The right sentence. It is saved as `noticed` on the EvidenceCard. |
| 8 | choose-next-test · Create · 3 | 1 "Good testers ask the next question." 2 (choice) | Pick a next question: the other two test questions, "**Triangles that point a new way**", or "More of the same kind". Saved as `nextTry`. | Any choice (a question, not a claim) |
| 9 | final-check-v2 · Quiz · 5 | 5 questions (below) | quiz | quiz |
| 10 | tested · Celebrate · 3 | 1 (image) "Your test notebook." 2 The **notebook page** with their real 4 rows, sentence and next question. 3 Recap: 3 skills with their work. 4 Teaser "Next: what if a triangle points down?" | — | beats |

Timings: 3 + 6 + 4 + 4 + 3 + 10 + 4 + 3 + 5 + 3 = **45**.

### The board refuses a drawing that is clearly not the chosen kind

This works like L4's direction check. It is measured from the strokes, never guessed, and an unclear drawing is never refused:

| Question | Refused when |
|---|---|
| Small circles | the ink box spans more than 30% of the pad (≤ 25% is small; in between is never refused) |
| Coloured in | ink fills less than about 55% of its box |
| Gap | the open ends are closer than about 15% of the drawing's size |

The thresholds are calibrated against the probe before building.

- **Refusal copy:** "Too big. Draw it as small as a coin." / "Colour it in, then check." / "Leave a gap, then check."
- *As built:* "small" means at most a quarter of the pad. A second probe showed a circle spanning 30% of the pad is 0.87 similar to its full-size self (two ordinary circles: 0.92), so anything bigger would not test what the child thinks it tests. "Tiny" was renamed "Small": Tiny is the mentor in the coding lessons, and the validator rejects the name.
- **Partner tries:** the same check runs. A partner may not know the question, so the board shows it to them: "Partner: draw a small circle, as small as a coin."

### Honest paths

- **No taught AI:** the existing catch-up button installs Concy's practice AI, and the notebook says "Concy's AI".
- **No partner:** the child taps Concy's guest drawings. The rows say "Concy's guest", never "partner".
- **All 4 matched:** the right sentence is "All 4 matched this time." A wrong option is "It will always know them." This is a valid notebook page.
- **None matched:** the right sentence is "None of these 4 matched."
- **Not sure:** an *unclear* try is shown in its row and left out of the count. The sentence counts clear tries: "3 checked: 2 matched. 1 was not sure."
- **A returning child with no saved question:** step 6 shows the 3 question cards first, one tap, then the board.
- **A finished child after this ships:** their 4 #158 tries are plain fresh drawings, with no question. The notebook says "Fresh drawings" instead of a question.

### How the 3 sentence options are generated

From m matched out of n clear tries:

| Result | Correct option | Two wrong options |
|---|---|---|
| m = n | "All n matched this time." | "It will always know them." / "It never makes mistakes." |
| 0 < m < n | "m of these n matched." | "It knows every one." / "It never knows them." |
| m = 0 | "None of these n matched." | "It can never learn them." / "All of them matched." |

All options are about the same length and use no emoji.

### L3 middle quiz (concy-quick-quiz, unchanged)

1. "Which drawing gives the AI a fresh test?" ✓ A fresh drawing · The exact card from its teaching tray · A new card after using it to teach
2. "During these four tests, what should stay the same?" ✓ The AI · Every drawing · (third as today)
3. "The AI names a triangle Circle. Which record is honest?" ✓ Keep Circle and mark the mismatch · (as today)

### L3 final quiz (final-check-v2, new id)

1. "You want to test small circles. What do you draw?" ✓ **New small circles** · A small circle from the tray · Some big circles
2. "Your partner draws a test you did not see. Why is that good?" ✓ **You could not plan it** · It teaches the AI more · It makes it answer faster
3. "Three of four small circles matched. What can you say?" ✓ **3 of these 4 matched** · It knows every small circle · It never knows small circles
4. "All four tests matched. Was the test useful?" ✓ **Yes, it shows what happened** · No, a test must find a mistake · No, we must have done it wrong
5. "One drawing is too messy to tell. What do you do?" ✓ **Mark it Not sure** · Count it as a match · Count it as a mistake

---

## L7 · Things It Never Learned

**"Be the booth's human checker."** 11 steps, 45 minutes.

**Story deck:** keep it ("A cloud?!" / "It has two answers. You have three." / "You can say: Neither!"). The three answers fit the three booth places.

**The booth's three places**, used everywhere in this lesson:
- 🟦 **One of its taught shapes**, then check its answer. Never "it can name it", because a taught shape can still get a wrong answer.
- 🚫 **Not one of its shapes**
- ❓ **Too unclear: ask the maker**

| # | id · type · min | Beats (≤5) | Studio: the child does | Gate |
|---|---|---|---|---|
| 1 | two-answers-only · Learn · 3 | Keep the 4 beats (a guest brings a cloud; the AI has two names; a guess doesn't change the picture; you can say Neither) | Keep the 4 taps (⭕, 🔺 pointing down, cloud, star) | all correct |
| 2 | paper-two-names · Unplugged · 5 | **New "Be the AI" game** (replaces the shared 4-slide scaffold). 1 "Make cards: ⭕, 🔺, Neither, Ask the maker." 2 "The machine may only say Circle or Triangle." 3 "Show a drawing. Machine answers fast!" 4 "The checker picks: use it, Neither, or ask." Include one half-hidden drawing. | Off screen. **Class route:** the teacher shows drawings, the class is the checker. | beats |
| 3 | neither-or-unsure · Learn · 3 | Keep the 3 beats; beat 2 becomes "Can't tell what it is? **Ask the maker.**" | Keep the 3 taps (star → Neither, hidden → Ask the maker, triangle → taught shape) | all correct |
| 4 | you-decide · Debug · 5 | 1 "Concy's booth sign: **Use it for every picture.**" 2 "What goes wrong?" 3 Fix the sign. 4 **Test your sign on 3 pictures.** | Taps: the problem ("It only knows ⭕ and 🔺") → build the sign (3 lines: "Use it for ⭕ 🔺" · "Check every answer" · "Ask us about other pictures") → **test the sign:** a triangle → "Use it, then check"; a zigzag → "Ask us"; a half-hidden shape → "Ask the maker" | All correct. The sign must route all 3 test pictures. |
| 5 | booth-quiz · Quiz · 3 | 3 questions (below) | quiz | quiz |
| 6 | mixed-delivery · Practice · 9 | 1 "A delivery for your booth!" (image) 2 "Where does each picture go?" 3 "Taught shape? Check its answer." | **The delivery:** 6 named prepared pictures, one at a time: ⭕ circle, 🔺 triangle, ☁️ cloud, ⭐ star, ♥ heart, and **half a shape** (an arc that could be a circle). For each: tap Guess (the AI's *real* answer shows) → send it to one of the 3 places → for a taught shape, check the answer (✅ right / ❌ wrong). | All 6 sent to a valid place, and both taught shapes checked |
| 7 | mystery-drawings · Practice · 5 | 1 "Now you draw for the booth." 2 "Draw one shape it knows, one it doesn't." | Draw → name it (⭕/🔺/Something else; **the child is the maker**, so no "ask the maker" here) → Guess → ✓ / ❌ / Neither → Tricky decision as today | 2 judged tries (`tests:2`) |
| 8 | read-outside-results · Create · 4 | 1 "Build your booth guide." 2 "Check it, then put it up." | **My booth guide**, derived from steps 6–7: **"Use it for these, and check every answer"** (taught-shape pictures, each with its real answer and ✅/❌) and **"Ask us about these"** (Neither and Ask-the-maker pictures). Tap "Put up my guide". | Guide confirmed |
| 9 | share-your-boundary · Learn · 2 | 1 "Show your guide to a partner." 2 "Say one thing it can't do." | Talk (partner or teacher) | beats |
| 10 | booth-final-check · Quiz · 4 | 5 questions (below) | quiz | quiz |
| 11 | you-are-the-boss · Celebrate · 2 | 1 (image) "Your booth guide is up." 2 Their guide. 3 Recap: 3 skills with their work. 4 Teaser "Next: make a world move." | — | beats |

Timings: 3 + 5 + 3 + 5 + 3 + 9 + 5 + 4 + 2 + 4 + 2 = **45**.

### Wrong routes (correction 4): explained from the picture, never from a forced failure

| The picture | Sent to | What the child sees | Then |
|---|---|---|---|
| ⭐ ☁️ ♥ (outsider) | Taught shapes | "Count its points: 5. Its shapes are ⭕ and 🔺." Then a clearly framed **"Pretend visitor"** card: "The AI would tell them: *Triangle*." The word shown is **the AI's real answer, which the child just saw**. An outsider can only ever get one of the two names, so this is never forced. | Send it again |
| ⭕ 🔺 (taught shape) | Not its shapes | "This is a ⭕. ⭕ is one of its taught shapes." | Send it again |
| ⭕ 🔺 | Ask the maker | "You can tell what this is. It's a 🔺." | Send it again |
| Half a shape | Taught shapes / Not its shapes | "Can you tell what it was meant to be? The maker can." | Send it again |

These prepared pictures have a known true place, so an invalid route is refused every time. This is the same rule as #158's known Tricky cards.

### The taught-shape check (correction 3)

After a ⭕ or 🔺 goes to its place, the child checks the AI's real answer: ✅ right or ❌ wrong. A wrong answer is recorded honestly (`not-what-i-drew`, `corrected`). The guide then shows that picture as "⭕: it said 🔺 ❌" in the "Use it for these" column. That is why the column's heading says "and check every answer".

### Honest paths

- **No taught AI:** Concy's practice AI, named as such in the guide.
- **The AI is right on both taught shapes:** the guide shows ✅ ✅, and its heading still says "check every answer".
- **The AI is wrong on a taught shape:** it is recorded and shown as ❌, still under "Use it for these".
- **The child sends everything correctly first time:** no explanation screens at all.
- **A child's own drawing they can't name:** they made it, so they name it ("Something else" if it fits neither shape).
- **A returning #158 child:** their 3 old mystery-drawing tries still count for step 7, and still feed L8 and L9 through the Tricky List. The guide includes them under "Ask us about these".

### L7 middle quiz (booth-quiz, new id)

1. "It knows Circle and Triangle. A moon arrives. What might it say?" ✓ **Circle or Triangle** · Moon · Nothing at all
2. "Who decides a picture is not one of its shapes?" ✓ **The person checking it** · The AI, all by itself · Whoever draws fastest
3. "Half of a shape is hidden. What is best?" ✓ **Ask the person who drew it** · Call it a circle · Call it a triangle

### L7 final quiz (booth-final-check, new id)

1. "A clear circle arrives. Where does it go?" ✓ **Taught shapes, then check** · Ask us about it · Not one of its shapes
2. "You send a circle. The AI says Triangle. What now?" ✓ **Mark the answer wrong** · Move it to Not its shapes · Believe the AI this time
3. "The sign says 'Use it for every picture'. What is wrong?" ✓ **It only knows two shapes** · The sign is too short · Nothing is wrong with it
4. "A visitor shows a fish. The AI says Circle. What do you say?" ✓ **It only knows two shapes** · Yes, that is a circle · Ask the AI again
5. "What does your booth guide tell visitors?" ✓ **What to use it for and ask** · Every answer it will give · How to teach it new shapes

---

## L4 connection

- If the child's L3 next question was "Triangles that point a new way", L4's opening card reads: **"You asked about turned triangles. Today you test them."**
- Any other question gets: **"Your question, coloured-in circles, is in your notebook. Today: turned triangles."** That acknowledges it separately, and L4 then introduces turning as its own question.
- The card reads the L3 EvidenceCard's `nextTry`. With no card, it shows nothing.

## Art: briefs for approval, nothing painted yet

| Scene | Where it goes | Brief | Est. |
|---|---|---|---|
| L3 hand-over | Step 6, beat 2 | A child slides the drawing tablet to a classmate who covers the screen with one hand, grinning. Concy peeks between them. Expo studio; the same style as the L3 deck. | ~$0.15 |
| L7 delivery | Step 6, beat 1 | Concy wheels a small crate into the booth. Paper drawings poke out: a circle, a triangle, a cloud, a star, a heart, and a torn half-shape. | ~$0.15 |
| L7 guide up | Step 11, beat 1 | A child pins a two-column poster to the booth. One column has a circle and a triangle; the other has a cloud and a question mark. Concy claps. | ~$0.15 |

- The "other hand" scene is skipped; that route isn't settled.
- Every other image stays as it is: each still shows its moment.
- If approved, all images go through the existing art pipeline and checks, and every image is viewed.

## Build and verify

1. Re-run the probe against real L2 teaching states and calibrate the three drawing checks.
2. Add packs `doodle-l3-guest-{tiny,coloured,gap}` (2 cards each) and `doodle-l7-delivery` (6 cards, built from existing vectors plus one arc), each with known truth.
3. Code changes:
   - test-board `question` and `handOver` options;
   - a computed-sentence option on `what-happened`;
   - a `route` mode on the trick board;
   - a guide view derived from trials;
   - the booth-sign sign-test activity.
4. Schema and validator updates, lesson JSON, then the contract check, `validate:lessons`, typecheck, build and client tests. New unit tests:
   - drawing-kind checks;
   - sentence generation, including m = n, 0 and unclear;
   - route validity;
   - the guide derived from trials;
   - **a rollback test:** ledgers written by the new code load and save through the #158 sanitiser and keep every trial, card and EvidenceCard.
5. Update the reference playtests for L3 and L7, then run the full L1→L9 suite at 1024, 1366 and 1180.
6. Play both lessons on staging with wrong answers first, the no-partner route, all-correct, and a returning #158 learner.
7. Run the 8-lens bug bash and re-score both lessons on the 12-point checklist.

## Decision D1 (partner tries): settled

Partner tries are tagged with an EvidenceCard note ("Drawn by my partner"), a record both #158 and prod already keep. So the label survives any rollback with no schema change. Not done: relabelling partners as `teacher-guest`, which would change their role, cap and count.

## As built (2026-10-10)

- **Commits on `agent/ttm-l3-l7-variety`:**
  - `6b2ef8dc` L3;
  - `663a7b72` L7;
  - `814b90c2` L4 link, unplugged titles, booth rules module.
- **New code:**
  - `lib/doodle/testQuestions.ts` (questions, drawing checks, sentences, who drew, L4 line);
  - `lib/doodle/booth.ts` (places and reasons);
  - `DoodleTestDesigner.tsx` (L3 boards);
  - `DoodleBoothBoards.tsx` (L7 boards);
  - packs `doodle-l3-guest-{tiny,coloured,gap}` and `doodle-l7-delivery`.
- **Tests:** `testQuestions.test.ts` (8) and `booth.test.ts` (4); client tests total 202/202.
- **L7:**
  - The game is called "Be the AI": the vocabulary check rejects "machine".
  - The sign is tested on a zigzag, not a moon (a moon has no reference picture).
  - The pretend-visitor card also appears when half a shape is sent to the taught shapes; it still shows only the AI's real answer.
- **L6, L8, L9:** their paper activities were already different; only the four shared slide titles changed, to say what happens.
- **No new art.** The three briefs above still need approval; those beats use coded diagrams meanwhile.
