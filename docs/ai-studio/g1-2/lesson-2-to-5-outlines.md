# Lessons 2–5: authoring outlines

Status: outline specification; implementation and browser verification are tracked separately. 2026-10-09.

All lessons are planned for 45 minutes, not yet classroom-timed. Every step has at most five beats. The eight quiz questions use the native LabConcepts player. “Studio” below always means the existing workspace tab, not an embedded activity masquerading as a teaching beat.

## Shared story arc

The Doodle Expo grows from Concy’s demonstration booth (L1) to a child-taught booth (L2), visitor testing (L3), an unfamiliar triangle (L4), and an evidence-based repair workshop (L5). Children gain responsibility: checker → teacher → tester → investigator → improver. The machine stays a tool; Concy remains a separate mentor.

## Lesson 2 · Teach Your Own AI

**Main question:** How can I teach my AI to name my drawings?

**Earned outcome:** The child opens their own picture booth: eight labelled drawings, a model taught from those drawings, and two checked first guesses.

| Step | Type | Minutes | Beats |
|---|---|---:|---:|
| 1. Your teaching cards | teach | 5 | 4 |
| 2. Paper teaching partners | unplugged | 4 | 3 |
| 3. Fix the teaching card | debug | 3 | 3 |
| 4. Make teaching cards | guided | 7 | 4 |
| 5. Check before you teach | practice | 4 | 3 |
| 6. Concy’s quick quiz | checkpoint | 3 | 3 |
| 7. Teach your AI | practice | 4 | 4 |
| 8. Try two new drawings | practice | 5 | 3 |
| 9. Show what you made | reflect | 3 | 2 |
| 10. Final check | checkpoint | 4 | 5 |
| 11. What we learned | celebrate | 3 | 4 |

### 1. Your teaching cards · 5 minutes

Stable task ID: `picture-and-name`

1. STORY: Concy invites you to open your own picture booth. “Today, you are the teacher.”
2. RECALL: Show a drawing and its name joined together. A teaching example needs both.
3. EXPLAIN: Show two empty trays with the names Circle and Triangle. People choose the names; the AI does not label its own teaching cards.
4. MODEL: Draw a circle, inspect it, then put it beside Circle. Introduce the sequence: draw → name → check.

**Application:** Studio: draw and name one circle and one triangle. These real saved cards count toward the later collection; saving does not train a model.

**Evidence of learning:** Two child-authored picture–name pairs persist without creating a model; child explains both parts.

### 2. Paper teaching partners · 4 minutes

Stable task ID: `paper-teaching-cards`

1. Draw one circle and one triangle on separate pieces of paper.
2. Partner or adult supplies the matching name cards; place the pairs together.
3. Swap jobs. Check the picture and its name together.

**Application:** Paper, pencil, two name cards. Solo fallback: turn name cards face down, match, then check with teacher.

**Evidence of learning:** Child makes and checks two physical picture–name pairs; no pretend digital completion of the physical work.

### 3. Fix the teaching card · 3 minutes

Stable task ID: `repair-a-label`

1. SHOW: A triangle has accidentally been put beside Circle. This is Concy’s practice card.
2. EXPLAIN: The computer uses the name we give it. A wrong name teaches the wrong pair.
3. MODEL: Keep the drawing; change its name. Checking the pair finds this mistake.

**Application:** Studio: repair the deliberately mislabelled practice card and identify the feature that supports Triangle. Do not corrupt the child’s saved tray.

**Evidence of learning:** Must select the correct name and point to three corners; guessing a name alone is not the entire task.

### 4. Make teaching cards · 7 minutes

Stable task ID: `draw-teaching-cards`

1. STORY: The booth’s teaching trays are waiting for your drawings.
2. TEACH: Today we will make four circles and four triangles. This is our small starter collection, not a rule for every AI. One shape per card; wobbly is welcome.
3. MODEL: Draw → choose its named tray → see the saved card. Show the real interaction, not a fake drag cue.
4. TRANSFER: Make your own eight examples in Studio. The AI will learn after we check them.

**Application:** Studio: real draw pad and named trays. Four child drawings in each tray; blank drawings blocked, Undo and clear available. Work is saved after each card.

**Evidence of learning:** Eight saved picture–name pairs; preserve child authorship and show counts per tray.

### 5. Check before you teach · 4 minutes

Stable task ID: `look-at-your-trays`

1. EXPLAIN: A full tray can still contain a wrong name. Count and correctness are different.
2. MODEL: Inspect one practice card, move it if needed, or leave it if correct.
3. TRANSFER: Inspect your actual two trays. Confirm each after checking every picture.

**Application:** Studio: actual saved cards at readable size, move/remove/Undo, redraw any missing card here. Confirmations reset when the tray changes.

**Evidence of learning:** Both current trays explicitly confirmed and each still has at least four cards. Never inject a mistake into the child’s work.

### 6. Concy’s quick quiz · 3 minutes

Stable task ID: `concy-quick-quiz`

1. Three native LabConcepts question beats; see the question bank below.

**Application:** Native quiz; no Studio activity.

**Evidence of learning:** Three answers with explanatory feedback.

### 7. Teach your AI · 4 minutes

Stable task ID: `teach-it`

1. STORY: Concy and the child are ready at the machine.
2. EXPLAIN: Your cards are ready. Press Teach so this AI uses these examples.
3. MODEL: Picture–name pairs travel from the checked trays into the AI’s example collection.
4. TRANSFER: In Studio, press Teach. Then inspect which drawings it learned.

**Application:** Studio: existing Teach animation and real dataset/model snapshot. Keep drawing tools secondary on this step; the main action is Teach.

**Evidence of learning:** New child model refers to the saved, checked card IDs. Merely saving cards cannot complete this step.

### 8. Try two new drawings · 5 minutes

Stable task ID: `first-guesses`

1. EXPLAIN: A teaching card shows the AI an example; a test drawing asks it a question.
2. MODEL: Fresh drawing → AI answer → child compares answer with drawing.
3. TRANSFER: Make a new circle and a new triangle. Check each answer; matching is not guaranteed.

**Application:** Studio: two fresh tests on the child model. Record intended shape, show actual answer, require child judgment. No requirement to repeat prediction on every later lesson.

**Evidence of learning:** Two judged trials tied to the child model, not two forced correct answers. Test pad does not add teaching cards.

### 9. Show what you made · 3 minutes

Stable task ID: `my-first-evidence`

1. SHOW: Your teaching collection and the two actual test results are different records.
2. EXPLAIN: “I taught it with… Then I tested…” Use one real drawing to finish the explanation.

**Application:** Studio: select one real test card and compare it with a teaching card; tell a partner what each was for. Keep any mismatch as evidence.

**Evidence of learning:** Can distinguish a teaching card from a test; no invented score or compulsory mistake.

### 10. Final check · 4 minutes

Stable task ID: `quick-check`

1. Five native LabConcepts question beats; see the question bank below.

**Application:** Native quiz immediately before the ending.

**Evidence of learning:** Five answers; balanced answer positions and picture support.

### 11. What we learned · 3 minutes

Stable task ID: `my-first-ai`

1. STORY: Your booth has an AI you taught. Celebrate the work, not a claim that every guess is right.
2. REFLECT: Return to “How did you teach it?” Child explains draw, name, check, Teach.
3. RECAP: Three illustrated capabilities: make examples; check labels; teach and test. Include actual collection and results when available.
4. STORY: Visitors are bringing new drawings. Next time, become the tester.

**Application:** LabConcepts ending, Finish only on final beat.

**Evidence of learning:** Child can show a parent what they made and explain the next question.

### Concy’s quick quiz — 3 questions

1. **What does a teaching example need?**
   Options: Only a name / A picture and its name / Only a picture
   Answer: A picture and its name. Feedback: This AI learns from pictures paired with names.

2. **A triangle is beside Circle. What should we fix?**
   Options: Its name / The screen brightness / The size of the card
   Answer: Its name. Feedback: Keep the triangle drawing and give it the name Triangle.

3. **Both trays are full. What should you do before Teach?**
   Options: Guess that every card is right / Add the same card again / Check every picture and name
   Answer: Check every picture and name. Feedback: A full tray can still contain a wrong name.


### Final check — 5 questions

1. **You saved eight cards. How do you make this AI use them?**
   Options: Press Teach / Press Clear / Draw on the test pad
   Answer: Press Teach. Feedback: Teach builds the AI’s example collection from the cards.

2. **Which picture belongs beside Triangle?**
   Options: A circle picture / A triangle picture / A blank card
   Answer: A triangle picture. Feedback: A triangle picture and the name Triangle make a matching pair. Render pictures, not these placeholder descriptions.

3. **Where should a new drawing go when you want to check a guess?**
   Options: Into both teaching trays / Into the teaching tray again / On the test pad
   Answer: On the test pad. Feedback: The test pad asks this AI for an answer without teaching that drawing.

4. **Your AI says Circle for your triangle. What should you do?**
   Options: Check the drawing and record the mismatch / Rename all triangles Circle / Say the AI must be right
   Answer: Check the drawing and record the mismatch. Feedback: People still check the AI’s answers. A wrong guess is useful evidence.

5. **What did you make today?**
   Options: An AI that never makes mistakes / An AI taught with your labelled drawings / An AI that knows every shape
   Answer: An AI taught with your labelled drawings. Feedback: You taught a picture AI with your examples. It can still make mistakes.

### Honest branches

- Fresh child: no current child model until Teach. Returning child: show existing cards without claiming an empty start.
- One wrong card: repair and replenish inside review; all correct: verify without inventing a bug.
- First guesses may both match, both differ, or be unclear. All outcomes lead to an honest explanation.
- Replay must not remint models, overwrite saved trials, or award duplicate XP.

### Story artwork

Candidate existing assets under `client/public/tiny/doodle/beats/`; inspect each full-resolution scene and its rendered crop before approving it. File names are historical, not reliable lesson labels.

- l2-your-examples.jpg — opening invitation
- l2-draw-two-and-two.jpg — drawing workshop; caption must say eight, not four
- l2-four-and-four-teach.jpg — Teach moment
- l2-first-model.jpg — earned ending
- l3-become-the-tester.jpg — next-lesson invitation

## Lesson 3 · Be a Fair Tester

**Main question:** How can I find out what my AI can do with new drawings?

**Earned outcome:** A four-drawing test record and a truthful account of what happened, with teaching examples kept separate.

| Step | Type | Minutes | Beats |
|---|---|---:|---:|
| 1. New pictures arrive | teach | 3 | 3 |
| 2. Secret drawing swap | unplugged | 4 | 3 |
| 3. Make a fair test plan | guided | 4 | 4 |
| 4. Debug the test plan | debug | 3 | 3 |
| 5. Keep a test record | teach | 4 | 4 |
| 6. Concy’s quick quiz | checkpoint | 3 | 3 |
| 7. Run four fair tests | practice | 9 | 3 |
| 8. Read your results | reflect | 4 | 3 |
| 9. Choose your next test | create | 4 | 3 |
| 10. Final check | checkpoint | 4 | 5 |
| 11. What we learned | celebrate | 3 | 4 |

### 1. New pictures arrive · 3 minutes

Stable task ID: `new-or-seen`

1. STORY: The Expo visitors bring drawings your booth has not seen.
2. RECALL: Your teaching collection helped build the AI. Testing asks what it does with another drawing.
3. COMPARE: Show an exact teaching card beside a fresh drawing. Reusing a memorised card does not answer our question about new pictures.

**Application:** Teacher shows a visible side-by-side example; children explain which drawing answers the visitors question.

**Evidence of learning:** Child distinguishes teaching from testing without claiming that a redrawn similar shape is automatically a duplicate.

### 2. Secret drawing swap · 4 minutes

Stable task ID: `paper-test-partners`

1. Draw a new circle or triangle without showing your partner.
2. Swap papers. Partner names the shape; artist checks that answer.
3. Keep the paper and the answer together. You are practising the checking routine, not pretending a person thinks like this AI.

**Application:** Paper exchange with partner/adult. Teacher models solo fallback. Keep one matching or differing answer as a record.

**Evidence of learning:** The checker consults the drawing rather than copying the speaker’s answer.

### 3. Make a fair test plan · 4 minutes

Stable task ID: `fair-test-plan`

1. TEACH: Keep the AI the same while you run this set of tests.
2. MODEL: Two circle drawings and two triangle drawings give us more than one kind to check.
3. MODEL: Draw fresh examples; do not press Teach between trials.
4. TRANSFER: Build the four-slot test plan in Studio.

**Application:** Studio: arrange circle, triangle, circle, triangle test slots; choose new test pad rather than teaching tray. No automatic image-similarity novelty claims.

**Evidence of learning:** Plan covers both groups and keeps model fixed.

### 4. Debug the test plan · 3 minutes

Stable task ID: `repair-test-plan`

1. SHOW: Concy’s practice plan takes a teaching card straight out of the tray and calls it a new drawing.
2. EXPLAIN: That card was already used to teach. The plan does not answer our new-drawing question.
3. TRANSFER: Replace that test slot with a fresh drawing, keeping the same AI.

**Application:** Studio: change the flawed plan, then identify which part stayed the same. Clearly labelled practice example.

**Evidence of learning:** Corrects the procedure instead of merely choosing an AI vocabulary answer.

### 5. Keep a test record · 4 minutes

Stable task ID: `read-a-test-record`

1. MODEL: A drawing has three corners. The AI says Circle.
2. CHECK: Compare the AI name with the picture. Do not compare it only with your prediction.
3. RECORD: Keep drawing, AI answer and your check together.
4. EXPLAIN: A result can match, differ or need another look. Do not force a sure answer from an unclear drawing.

**Application:** Teacher-guided worked example, then one short Studio record-completion activity.

**Evidence of learning:** Child can supply the missing judgment from the evidence.

### 6. Concy’s quick quiz · 3 minutes

Stable task ID: `concy-quick-quiz`

1. Three native question beats.

**Application:** Native LabConcepts quiz.

**Evidence of learning:** Three checked answers.

### 7. Run four fair tests · 9 minutes

Stable task ID: `four-fair-tries`

1. STORY: The testing table is open. Your job is to find out, not to make the score look good.
2. REMIND: Draw → ask → compare → keep the result.
3. TRANSFER: Test four new drawings on the same model. Try both circles and triangles.

**Application:** Studio: four real trials with declared intent and explicit judgment. Keep fixed model ID. No retraining or compulsory prediction between trials.

**Evidence of learning:** Four records. Counts derive from actual judgments; unclear remains separate. Never silently discard the least successful trial.

### 8. Read your results · 4 minutes

Stable task ID: `what-happened`

1. SHOW: The actual four drawings and their recorded checks.
2. MODEL: Count matching answers, different answers and any needing another look.
3. TRANSFER: Choose the sentence that matches your own row, then point to its evidence.

**Application:** Studio: actual ledger-driven results interpretation, including 0/4 and 4/4. Require checking all four before conclusion.

**Evidence of learning:** Correct sentence derived from current records, not a prewritten two-right-two-wrong result.

### 9. Choose your next test · 4 minutes

Stable task ID: `choose-next-test`

1. EXPLAIN: Four tries give us clues. They do not prove every future answer will match.
2. SHOW: A visitor holds an unfamiliar drawing; leave the AI answer unrevealed.
3. TRANSFER: Choose a new drawing to investigate next and explain what makes it worth checking.

**Application:** Studio: choose a candidate unlike the four tested examples; explain using a visible property. Keep this as a question, not a made-up result.

**Evidence of learning:** Names a sensible next check. Do not grade a speculative prediction as fact.

### 10. Final check · 4 minutes

Stable task ID: `quick-check`

1. Five native question beats.

**Application:** Native LabConcepts quiz.

**Evidence of learning:** Five checked answers.

### 11. What we learned · 3 minutes

Stable task ID: `tested`

1. STORY: Concy adds your honest testing notebook to the booth.
2. REFLECT: How did we find out what this AI did?
3. RECAP: New drawings; compare every answer; report what happened. Include actual results.
4. STORY: A visitor turns a triangle upside down. What will the AI do?

**Application:** LabConcepts ending.

**Evidence of learning:** Child explains one test without claiming the AI is now trained on it.

### Concy’s quick quiz — 3 questions

1. **Which drawing checks what the AI does with a new picture?**
   Options: A fresh drawing / The exact card from its teaching tray / The same saved teaching card again
   Answer: A fresh drawing. Feedback: Use a fresh drawing to investigate what happens beyond the teaching cards.

2. **During these four tests, what should stay the same?**
   Options: Every drawing / The AI model / Every answer
   Answer: The AI model. Feedback: Keeping the model the same makes this a record of one AI’s behaviour.

3. **The AI names a triangle Circle. Which record is honest?**
   Options: Hide the drawing / Write Triangle as the AI answer / Keep Circle and mark the mismatch
   Answer: Keep Circle and mark the mismatch. Feedback: Record what the AI actually said, then add your check.


### Final check — 5 questions

1. **Does drawing on the test pad teach this AI that picture?**
   Options: No; Teach uses the teaching collection / Yes; every test teaches it / Only when it guesses wrong
   Answer: No; Teach uses the teaching collection. Feedback: Testing asks for an answer. Teaching is a different action.

2. **A sample row shows match, match, mismatch, match. What happened?**
   Options: All four matched / Three matched; one did not / Only one matched
   Answer: Three matched; one did not. Feedback: Count each record once. Render this question with four visible cards.

3. **All four tests matched. What do we know?**
   Options: Every drawing will match forever / No one needs to check again / These four answers matched
   Answer: These four answers matched. Feedback: Four successful tests are evidence about those four drawings.

4. **What should you keep after a wrong answer?**
   Options: The drawing, AI answer and your check / Only the successful drawings / A different answer that looks better
   Answer: The drawing, AI answer and your check. Feedback: The full record helps you investigate the mistake later.

5. **Which is a useful next test?**
   Options: The exact same saved card again / A new drawing worth investigating / No more tests because four is enough
   Answer: A new drawing worth investigating. Feedback: New examples help explore what the AI can and cannot do.

### Honest branches

- Missing earlier model: explicitly offer Concy’s practice AI; never label it the child’s AI. Preserve source in records.
- No near-copy detector: normalized raster similarity cannot reliably prove a fresh human drawing.
- All matching is a valid finding; keep a next-test question rather than manufacturing a Tricky List item.
- Ambiguous drawing: allow another look, retain record and do not count unclear as a definite model mistake.

### Story artwork

Candidate existing assets under `client/public/tiny/doodle/beats/`; inspect each full-resolution scene and its rendered crop before approving it. File names are historical, not reliable lesson labels.

- l3-become-the-tester.jpg — visitors and testing mission
- l3-four-fair-tries.jpg — test table
- l3-notebook-truth.jpg — honest notebook payoff
- l4-the-guest-draws-differently.jpg — next mystery

## Lesson 4 · Trick It!

**Main question:** Can a triangle look different and still have the same name?

**Earned outcome:** The child separates a shape’s name from the AI’s answer, investigates turned triangles, and keeps evidence for the next lesson.

| Step | Type | Minutes | Beats |
|---|---|---:|---:|
| 1. The visitor’s triangle | teach | 3 | 3 |
| 2. Turn it. Keep its name. | unplugged | 4 | 3 |
| 3. Turned triangles | guided | 4 | 4 |
| 4. Choose a tricky test | practice | 4 | 4 |
| 5. Concy’s quick quiz | checkpoint | 3 | 3 |
| 6. Try the visitor’s cards | practice | 8 | 3 |
| 7. Make your own challenge | create | 5 | 3 |
| 8. Debug a big claim | debug | 4 | 4 |
| 9. Keep a clue | reflect | 3 | 3 |
| 10. Final check | checkpoint | 4 | 5 |
| 11. What we learned | celebrate | 3 | 4 |

### 1. The visitor’s triangle · 3 minutes

Stable task ID: `same-shape-new-way`

1. STORY: A visitor brings a triangle pointing down. “Same shape. A new direction.”
2. NOTICE: Rotate a triangle without replacing it. Its three corners remain.
3. EXPLAIN: The shape is still a triangle. We have not yet found out what this AI will call it.

**Application:** Teacher shows rotation. Never narrate a wrong AI answer before it actually happens.

**Evidence of learning:** Child separates mathematical identity from an untested prediction.

### 2. Turn it. Keep its name. · 4 minutes

Stable task ID: `paper-turning-shapes`

1. Draw a triangle on paper. Point to its three corners.
2. Turn the same paper sideways and upside down. Count the corners again.
3. Partner names it each way. Explain what changed and what stayed.

**Application:** Use one physical paper or cut-out; no new drawing is required for each rotation.

**Evidence of learning:** Says direction changed; three sides/corners and Triangle remained.

### 3. Turned triangles · 4 minutes

Stable task ID: `spot-the-triangles`

1. TEACH: Upright, sideways and upside down are directions, not new shape names.
2. COMPARE: Show rotated triangles mixed with clear circles.
3. MODEL: Use corners, not the direction of the point, to name the shape.
4. TRANSFER: Group the rotated triangles in Studio.

**Application:** Studio: select triangles among varied directions; feedback explains the visible feature. No reward for merely choosing every card.

**Evidence of learning:** Classifies each depicted shape correctly; wrong choices remain revisable.

### 4. Choose a tricky test · 4 minutes

Stable task ID: `make-a-trick-plan`

1. EXPLAIN: We can try a drawing that looks different from the teaching examples.
2. SHOW: Inspect the actual teaching collection for directions already represented.
3. MODEL: Choose a turned triangle and predict what might happen. A prediction is not yet evidence.
4. TRANSFER: Pick a test and tell someone why it is worth trying.

**Application:** Studio: view actual teaching examples, choose prepared challenge, make an ungraded prediction.

**Evidence of learning:** Hypothesis references observed examples; no universal claim that the model never saw a downward triangle.

### 5. Concy’s quick quiz · 3 minutes

Stable task ID: `concy-quick-quiz`

1. Three native question beats.

**Application:** Native LabConcepts quiz.

**Evidence of learning:** Three checked answers.

### 6. Try the visitor’s cards · 8 minutes

Stable task ID: `trick-cards`

1. STORY: The visitor sets out three challenge cards.
2. TEACH: A surprising answer is useful evidence. A correct answer is useful too.
3. TRANSFER: Test all three. Compare the answer with each actual shape.

**Application:** Studio: existing prepared trio, actual classifier answers, card-specific feedback, and saved trials. Do not award success only for fooling the model.

**Evidence of learning:** Three completed checks. Clear old feedback when moving to the next card.

### 7. Make your own challenge · 5 minutes

Stable task ID: `draw-tricks`

1. MODEL: Start with a triangle pointing down; draw its three sides.
2. CHECK: Confirm the drawing’s direction using matching orientation pictures.
3. TRANSFER: Test that drawing and one triangle pointing another way.

**Application:** Studio: two fresh trials. Before Guess, child explicitly confirms requested orientation with picture choices; redraw is available. This is a human check, not automatic geometry recognition.

**Evidence of learning:** Requested direction is explicitly checked. An upright triangle cannot advance the downward slot simply by choosing Triangle as its class.

### 8. Debug a big claim · 4 minutes

Stable task ID: `repair-the-notebook`

1. SHOW: Concy’s clearly labelled practice notebook says “Every triangle fails.” The visible sample has both matching and differing answers.
2. EXPLAIN: One result cannot stand for every possible drawing.
3. MODEL: Change the claim to describe only the tested cards.
4. TRANSFER: Repair the notebook and point to the card that disproves the original claim.

**Application:** Studio: edit the claim by selecting a supported replacement and its evidence card. This practice row is separate from personal results.

**Evidence of learning:** Requires both corrected claim and counterexample; no fabricated child failure.

### 9. Keep a clue · 3 minutes

Stable task ID: `why-fooled`

1. SHOW: Your actual test results beside relevant teaching examples.
2. EXPLAIN: A missing kind of example may be a clue. The tray alone does not prove the only cause.
3. TRANSFER: Keep a mismatch to investigate, or record which challenges matched and which direction to try next.

**Application:** Studio: ledger-backed evidence selection and cautious explanation. Empty Tricky List is allowed.

**Evidence of learning:** Evidence says what happened, plus a hypothesis to investigate in L5.

### 10. Final check · 4 minutes

Stable task ID: `quick-check`

1. Five native question beats.

**Application:** Native LabConcepts quiz.

**Evidence of learning:** Five checked answers.

### 11. What we learned · 3 minutes

Stable task ID: `tricky`

1. STORY: Concy and the visitor add their investigation to the booth.
2. REFLECT: Can the shape’s name and the AI’s answer differ?
3. RECAP: Turn a shape; check its real name; keep a clue. Show actual outcomes, including all matched.
4. STORY: Tomorrow, use an example with a purpose. Can teaching help?

**Application:** LabConcepts ending; celebrate investigation, not a forced failure count.

**Evidence of learning:** Child explains that the AI can disagree with a correct human shape label.

### Concy’s quick quiz — 3 questions

1. **A clear triangle points down. What is its name?**
   Options: Circle / Triangle / Neither
   Answer: Triangle. Feedback: Turning it does not remove its three corners.

2. **Before testing a turned triangle, what do we know?**
   Options: Its shape is Triangle / The AI will certainly say Circle / The AI will certainly be wrong
   Answer: Its shape is Triangle. Feedback: We can identify the shape. We must test to find the AI’s answer.

3. **Where can you look for a clue about an unfamiliar drawing?**
   Options: The volume control / Only the reward badge / The teaching examples
   Answer: The teaching examples. Feedback: The examples can show which kinds of drawings the AI learned from.


### Final check — 5 questions

1. **Which picture is still a triangle?**
   Options: A clear upside-down triangle / A circle / An open curve
   Answer: A clear upside-down triangle. Feedback: Render all three as equally sized pictures. Direction does not change a triangle’s name.

2. **The AI says Circle for a triangle. Which should you trust when naming the shape?**
   Options: The AI answer without checking / The drawing and its three corners / The last reward animation
   Answer: The drawing and its three corners. Feedback: An AI guess does not change the shape.

3. **One turned triangle matched. What can you say?**
   Options: All triangles always match / All triangles fail / This tested triangle matched
   Answer: This tested triangle matched. Feedback: Describe the evidence you actually have.

4. **You need an upside-down triangle but drew one pointing up. What now?**
   Options: Redraw or turn it to match the task / Call it Circle / Hide the drawing
   Answer: Redraw or turn it to match the task. Feedback: Check the requested direction before testing.

5. **A kind is missing from the teaching tray. What is a useful next investigation?**
   Options: Assume the AI is tired / Try teaching that kind and retest / Pretend the wrong answer matched
   Answer: Try teaching that kind and retest. Feedback: A new kind of example is a hypothesis to test, not a guaranteed cure.

### Honest branches

- All challenge answers may match. Celebrate careful checking and carry an unanswered question into L5.
- Directions already in child data: acknowledge them; do not say the AI never saw one.
- L4 orientation self-check must be explicit and accessible; do not imply reliable automated orientation recognition.
- Debug uses a labelled practice record so its mixed outcomes never masquerade as the child’s data.

### Story artwork

Candidate existing assets under `client/public/tiny/doodle/beats/`; inspect each full-resolution scene and its rendered crop before approving it. File names are historical, not reliable lesson labels.

- l4-the-guest-draws-differently.jpg — opening visitor
- l4-before-test.jpg — challenge table
- l3-notebook-truth.jpg — evidence ending
- l4-add-with-a-purpose.jpg — L5 invitation

## Lesson 5 · Fix It!

**Main question:** Did our teaching change help on the same test drawings?

**Earned outcome:** A before/after evidence board, a purposeful addition to the teaching collection, and an honest explanation of improvement or a remaining problem.

| Step | Type | Minutes | Beats |
|---|---|---:|---:|
| 1. Keep the before picture | practice | 3 | 3 |
| 2. What might help? | teach | 4 | 4 |
| 3. Find the missing kind | unplugged | 4 | 3 |
| 4. Make a repair plan | guided | 4 | 4 |
| 5. Concy’s quick quiz | checkpoint | 3 | 3 |
| 6. Add a useful new kind | practice | 6 | 4 |
| 7. Debug the missing step | debug | 3 | 3 |
| 8. Teach the new examples | practice | 3 | 3 |
| 9. Test the same drawings | practice | 5 | 3 |
| 10. Tell the repair story | reflect | 3 | 3 |
| 11. Final check | checkpoint | 4 | 5 |
| 12. What we learned | celebrate | 3 | 4 |

### 1. Keep the before picture · 3 minutes

Stable task ID: `before`

1. STORY: Concy opens the investigation notebook. “Let’s try a useful change.”
2. TEACH: First record what the current AI does. We need this before row for comparison.
3. TRANSFER: Run the saved challenge drawings now; keep their identities unchanged.

**Application:** Studio: record a baseline on selected held-out cards. Include a circle control as well as triangle challenge cards.

**Evidence of learning:** Fixed test card IDs and actual before-model ID; no retrospectively invented baseline.

### 2. What might help? · 4 minutes

Stable task ID: `inspect-the-clue`

1. SHOW: One actual challenge beside relevant teaching cards.
2. EXPLAIN: If a direction is missing or underrepresented, adding that kind may help.
3. COMPARE: More copies of an upright triangle versus a new downward example.
4. DECIDE: State a reason for the proposed change. If no mistake exists, call it a coverage experiment.

**Application:** Teacher-guided evidence discussion; child points to the proposed addition and relevant challenge.

**Evidence of learning:** Hypothesis tied to evidence, not “more is always better”.

### 3. Find the missing kind · 4 minutes

Stable task ID: `paper-example-detectives`

1. Lay out paper triangles mostly pointing up.
2. Partner draws one pointing down. Identify what this example adds.
3. Set one different downward triangle aside as a test card. Do not put that held-out card into the teaching pile.

**Application:** Paper piles clearly marked Teaching and Testing. Teacher supplies cards for a solo learner.

**Evidence of learning:** Child keeps teaching additions distinct from the card reserved for checking.

### 4. Make a repair plan · 4 minutes

Stable task ID: `plan-one-change`

1. MODEL: Choose a useful new example, give it the correct name, then Teach.
2. MODEL: After teaching, run the same saved tests. Do not redraw easier replacements.
3. EXPLAIN: The examples change; the comparison drawings stay the same.
4. TRANSFER: Put the repair plan in order in Studio.

**Application:** Studio: sequence add labelled examples → Teach → rerun same tests → compare. Feedback describes why order matters.

**Evidence of learning:** Correct sequence plus identification of what remains unchanged.

### 5. Concy’s quick quiz · 3 minutes

Stable task ID: `concy-quick-quiz`

1. Three native question beats.

**Application:** Native LabConcepts quiz.

**Evidence of learning:** Three checked answers.

### 6. Add a useful new kind · 6 minutes

Stable task ID: `teach-a-new-kind`

1. STORY: Concy brings a new kind of teaching picture to the workshop.
2. TEACH: Add two downward triangles with the name Triangle. These must be different cards from the held-out tests.
3. MODEL: Confirm the direction and name before saving.
4. TRANSFER: Draw your own or use the two clearly labelled prepared teaching examples.

**Application:** Studio: existing kinds pack or child drawing with orientation confirmation. Track source honestly, require two additions this lesson, preserve circle examples.

**Evidence of learning:** Two new training card IDs; none equals a held-out test card ID.

### 7. Debug the missing step · 3 minutes

Stable task ID: `repair-the-missing-teach`

1. SHOW: A practice repair plan adds cards, then tests immediately. Teach is missing.
2. EXPLAIN: The current model still uses its earlier example collection.
3. TRANSFER: Insert Teach between adding examples and testing.

**Application:** Studio: repair the sequence; confirm the model must use the changed collection. Practice action does not secretly retrain the real model.

**Evidence of learning:** Corrects a workflow mistake; actual retraining happens in the next dedicated step.

### 8. Teach the new examples · 3 minutes

Stable task ID: `teach-again`

1. REMIND: Check the added examples and their names.
2. MODEL: Old example collection → Teach → updated collection. The test drawings stay outside it.
3. TRANSFER: Press Teach in Studio and inspect the updated count.

**Application:** Studio: existing real Teach action, dataset snapshot and new model ID.

**Evidence of learning:** New model contains the additions; no Teach-button animation without actual model creation.

### 9. Test the same drawings · 5 minutes

Stable task ID: `after`

1. TEACH: Same drawings, updated AI. Now the two rows can be compared.
2. MODEL: Read each column’s before and after, including the circle control.
3. TRANSFER: Run the saved tests and mark only changes supported by the results.

**Application:** Studio: actual after row. Mismatch→match can receive “Matched this time”; unchanged success is not “fixed”. Still wrong stays visible. Allow a bounded further attempt, not endless retries.

**Evidence of learning:** Before/after retain same card IDs and different model versions. Record improvements and any regressions.

### 10. Tell the repair story · 3 minutes

Stable task ID: `explain-the-change`

1. SHOW: Actual before/after board and the examples added.
2. EXPLAIN: “We changed… We tested… The results show…”
3. LIMIT: A successful repair on these drawings does not promise every future answer.

**Application:** Studio: choose an evidence column, describe the change and its observed result. If still tricky, propose a next check.

**Evidence of learning:** Child can explain both intervention and evidence; no fixed-forever claim.

### 11. Final check · 4 minutes

Stable task ID: `quick-check`

1. Five native question beats.

**Application:** Native LabConcepts quiz.

**Evidence of learning:** Five checked answers.

### 12. What we learned · 3 minutes

Stable task ID: `you-fixed-it`

1. STORY: The workshop celebrates careful improvement and honest checking, whatever the result.
2. REFLECT: How can we tell whether our change helped?
3. RECAP: Choose a useful example; teach the change; compare the same tests. Include the actual comparison.
4. STORY: Another booth has a puzzling collection. Next time, investigate its examples.

**Application:** LabConcepts ending, conditional success wording.

**Evidence of learning:** Parent-visible evidence of a repair process and its limits.

### Concy’s quick quiz — 3 questions

1. **What do we record before changing the AI?**
   Options: What the current AI does on our saved tests / A made-up perfect score / Only the badge count
   Answer: What the current AI does on our saved tests. Feedback: A real before row gives us something to compare.

2. **Which addition addresses missing downward triangles?**
   Options: More copies of the same upright card / A new downward triangle labelled Triangle / A downward triangle labelled Circle
   Answer: A new downward triangle labelled Triangle. Feedback: The new kind needs the correct name too.

3. **Which drawings should we compare after teaching?**
   Options: Easier drawings instead / Only brand-new replacements / The same saved test drawings
   Answer: The same saved test drawings. Feedback: Keeping the test drawings the same makes the comparison meaningful.


### Final check — 5 questions

1. **You added teaching examples. What must happen before testing the updated AI?**
   Options: Press Teach / Only close the tray / Change the test names
   Answer: Press Teach. Feedback: Teach creates the updated model from the changed examples.

2. **Why keep test cards out of the teaching collection?**
   Options: They would use too much colour / To check drawings not used to teach / Because test cards have no shape
   Answer: To check drawings not used to teach. Feedback: Keep a separate check on the teaching change.

3. **Before: Circle for a triangle. After: Triangle for that same drawing. What does it show?**
   Options: Every future answer is right / Nothing changed / This drawing matched after the change
   Answer: This drawing matched after the change. Feedback: The evidence supports improvement on this drawing.

4. **One test still differs after teaching. What should you do?**
   Options: Keep that result and investigate it / Stamp every card fixed / Erase the before row
   Answer: Keep that result and investigate it. Feedback: An honest remaining problem tells us what still needs work.

5. **Why also retest a circle that matched before?**
   Options: To earn the same reward twice / To check whether the change harmed another result / To teach it by testing
   Answer: To check whether the change harmed another result. Feedback: A helpful change for one kind should also be checked against previous successes.

### Honest branches

- Empty Tricky List/all prior tests matched: use an explicitly labelled Concy practice experiment or a coverage experiment; never rewrite the child’s history to create failure.
- Only some improve: stamp only actual mismatch→match columns. Keep other columns unchanged.
- A former match becomes a mismatch: show regression openly. No overall fixed label conceals it.
- Still tricky after bounded retries: let the child finish with an honest investigation, a remaining question, and original evidence intact.

### Story artwork

Candidate existing assets under `client/public/tiny/doodle/beats/`; inspect each full-resolution scene and its rendered crop before approving it. File names are historical, not reliable lesson labels.

- l5-inspect-before-repair.jpg — opening investigation
- l4-add-with-a-purpose.jpg — purposeful examples
- l2-four-and-four-teach.jpg — familiar Teach ritual
- l5-checked-collection.jpg — evidence-based ending
- l5-audit-my-tray.jpg — next mystery


## Prerequisites and pacing support

- Lesson 2: L1: examples have names; people check AI answers. Prior model is not required.
- Lesson 3: L2: teaching collection and a taught model; otherwise clearly labelled Concy practice route.
- Lesson 4: L3: distinguish prediction, actual answer and judgment; circle/triangle naming.
- Lesson 5: L4: rotation keeps shape identity, evidence and teaching/test separation; explicit practice experiment if prior data is absent.

For slower learners: teacher reads aloud, models one action and uses the reserved practice time; preserve the child’s own decisions and checking. For faster learners: explain one result to a partner and propose another test. This extension must not change the fixed model during an experiment or add a prerequisite for the next lesson. Record observed timing during the classroom pilot.
