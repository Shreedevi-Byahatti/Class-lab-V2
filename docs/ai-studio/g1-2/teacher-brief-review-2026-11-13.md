# Teacher brief review: Teach the Machine Lessons 1-5 (2026-11-13)

**What this is.** A step-by-step read of what a teacher sees in the lesson rail's new teacher brief, and of the
teacher notes behind it, asking one question at every step: *will this help an average teacher deliver a good
lesson, live, at a glance?* Written so the notes can be improved before the brief goes to other lessons.

**How it was checked (and what was not).**
- Played all 53 steps of Lessons 1-5 as a teacher in the real lesson page (local, offline teacher mode, the same
  build that is on staging). At every step: the open brief, the slide beside it, and the full `teacherNote` read
  against what the step actually shows.
- Played two steps of Lesson 1 on staging as a student (Stage Engine Kid): no brief, no minutes, hovering does
  nothing.
- **Not checked:** a real teacher using it in a real class. Every judgement below is a reviewer's read of what an
  average teacher needs, not classroom evidence. The 45-minute split per step is a pacing plan, not timed.

## Done (same day, after the review): the five improvements, Lessons 1-5

Each lesson was read again slide by slide as the teacher ("what should I be doing with THIS slide?") before
anything was written. Everything comes from the lesson's own notes; nothing new is taught.
1. **Short "teaches" lines.** Every one is now 12 words or fewer (most 9-11; the longest was 24).
2. **Notes readable live.** Each slide has its own one-line `teacherNote` (at most 70 characters, never a repeat of
   the slide's "say"). On the step the class is on, the brief shows it as **NOW** and changes as the teacher clicks
   Next; one **WATCH** line covers the whole step. The full step note stays as prep.
3. **Before class.** Each lesson has one `teacherBeforeClass` line at the top of the rail (materials, same device).
4. **Exit checks.** The end step's two points are the Grade 1 and Grade 2 exit checks (Lessons 2-5; Lesson 1's note
   has none, so its end step keeps its points).
5. **The two notes.** Concy's live prompt (`api/_generation/aiAssist.ts`) never says it is an AI that can be
   wrong, so the update has not shipped: Lesson 1's slide line now says "Say it yourself: Concy is an AI and can be
   wrong." Lesson 5's internal id is not used; the slide line names what the class sees.

Also: the board's 🎓 tips chip is gone on these five lessons only (its content is in the brief; the quiz slides keep
their answer key). A test (`railTeacher.test.ts`) holds every rule above for every opted-in lesson.

## What the brief shows (as built)

Teacher or admin only (the server's teacher check; a `/play` student never gets it). Opt-in per lesson
(`railTeacherBrief`), today only Lessons 1-5.
- On every card: the step's type and **time** ("Puzzle · 5 min").
- The step the class is on stays open; any other step opens on hover. Open shows:
  1. **What it teaches**: the 🗝️ key's one line (`teacherKey.teaches`).
  2. **Two points** (`teacherPoints`): what to do now, and what to watch for. Each is from that step's own note,
     at most 70 characters.

## Findings across all five lessons

1. **The notes are rich but not readable live.** They run 24 to 186 words (Lesson 4's "Fool my picture AI" is
   186). The content is good: the real mix-ups, what never to say, what to ask. But a teacher mid-class cannot
   read a paragraph. **The most useful line is often near the end** (the mix-up to watch, or "never say …").
2. **Picking the note's first sentences did not work.** First tried: the brief showed the note's first two
   sentences. On many steps those were setup, not guidance. "Its picture box" showed "draw a small triangle…" and
   "it cuts away the empty paper"; the key moves (predict first; moving slides, turning spins) were lost. Quizzes
   showed "Read each question aloud; a tap answers it" ten times while the named mix-up was cut. **Fixed:** each
   step now carries two authored `teacherPoints`, written from its note.
3. **Many "teaches" lines are too long to scan.** 24 of 53 are over 16 words (the teacher-key rule is about 8-16).
   Longest: Lesson 3 "It finds itself" (24 words) and Lesson 5 "The missing kind" (23). In the open card they
   wrap to three bold lines and crowd the two points. **Improve:** cut each to one idea, about 12 words.
4. **The quiz steps' real value is the named mix-up.** Every quiz note says which wrong answer is the real
   misconception and what to re-teach. That is exactly what a teacher needs; the points now lead with it.
5. **"Before class" needs are in the intro step only.** Paper and crayons (Lessons 1-4), and "open this lesson on
   the device where they made their picture AI" (Lessons 3-5), only show on step 1. A teacher who reads the rail
   late has missed them. **Improve:** a lesson-level "before class" line shown before the lesson starts.
6. **Slide numbers in notes are fragile.** "Slide 2", "Slide 4", "Page 3" break the moment a slide is added. The
   points avoid them where they can (two still use them: Lesson 1 step 2, Lesson 2 step 5). **Improve:** name the
   slide by its title.
7. **Grade 1 vs Grade 2 exit checks live only in the end-step notes.** Each "You did it!" note has a separate
   Grade 1 and Grade 2 exit check; the brief has room for neither. **Improve:** decide if the end step's points
   should be the exit check for the class's grade.
8. **Two notes need a decision (not changed):**
   - Lesson 1 "People are in charge": "Slide 2 needs the Concy update … until it ships, show it on your own
     screen." If that has shipped, the sentence should go; if not, it is a real gap the teacher must cover.
   - Lesson 5 "Is it fixed?": names an internal id ("kind-down-1"), which means nothing to a teacher.
9. **Times.** Every lesson is now exactly 45 minutes, each note's opening time matches its step, and a test
   keeps them in step. The split is a plan; the first real classes should be timed.
10. **Fit.** The open card is about 150-245px tall. At 1470×695 the current step's card was cut off at the rail's
    bottom (Lesson 2 "Check every name", point 2 hidden). **Fixed:** the current card now scrolls fully into view
    once open; replayed, 0 of 53 cut off.

## Step by step

Columns: **The class should leave with** = what an average teacher would take as this step's goal from the slide
and the "teaches" line. **Brief** = the two points shown. **Does the note help?** = does the full note add what a
teacher needs (Yes / Partly / No), and what to improve.

### Lesson 1 · What Is AI?

| # | Step | The class should leave with | Brief (do · watch) | Does the note help? |
|---|---|---|---|---|
| 1 | Something new | A computer does each step you tell it; this new thing is called AI | Paper and crayon before class (step 6) · Act it out: a child is the computer | Yes. The act-it-out is the best moment of the step; keep it first. |
| 2 | AI learns from examples | People gave the AI examples (picture + right name) | Ask first on slide 1, then reveal · Children say "example" | Yes. "No brand names" is also worth a point if space allows. Slide numbers are fragile. |
| 3 | Checkpoint 1 | Same as above, checked | Read each question aloud · "A person wrote every step" means go back | Yes: names the real mix-up and the fix. |
| 4 | Meet a picture AI | A picture AI names drawings from its examples; a person checks | Hand signs are taught before use · Class shows thumbs before pressing | Yes. "Don't explain how it picks (Lesson 3)" matters too; it did not fit. |
| 5 | AI can be wrong | AI can be wrong even when it sounds sure | Hand sign before the reveal · Say "it only has its examples", never "silly" | Yes. The note's last idea ("it could be wrong about ANY drawing") is important and buried. |
| 6 | Be the checker | A person checks every answer | You name it, sometimes wrong on purpose · Round 2: switch jobs | Yes. Clear and short. |
| 7 | Find the wrong answer | Check every answer, even when most are right | Hand sign before each press · "Did you check the other two?" | Yes. "Deciding is not fixing the AI" is subtle; consider it for a teacher who gets asked. |
| 8 | People are in charge | People give examples, check and decide; Concy can be wrong | Concy is an "AI helper", not a friend · Practice the rules, don't lecture | Partly. The note opens with the Concy-update workaround (see finding 8). |
| 9 | Checkpoint 2 | AI can be wrong; people decide; private things stay private | Read aloud · Wrong on Q2 or Q3: re-teach | Yes. Q2 is a safety rule: re-teaching it is not optional. |
| 10 | You did it! | The three big ideas | Cheer, class says each idea back · Next: their own examples | Yes. |

### Lesson 2 · What Do Examples Teach It?

| # | Step | The class should leave with | Brief (do · watch) | Does the note help? |
|---|---|---|---|---|
| 1 | My own picture AI | Today we make the examples ourselves | Paper and crayon (step 6) · Who gave its examples? Today, YOU | Yes. |
| 2 | What is an example? | An example = drawing + its RIGHT name; it learns only from them | Chorus "a drawing and its right name" · Don't explain picking yet | Yes. "The sort: fish and house are the traps" is useful and did not fit. |
| 3 | Same name, right name | Different drawings can share a name; a wrong name teaches it wrong | Class guesses before each ask · Never "more drawings make it better" | Yes. Long (102 words); the board demo description could move to the board itself. |
| 4 | Checkpoint 1 | Same, checked | Read aloud · Q2: "if I draw it, it will say it" is wrong | Yes. |
| 5 | Check every name | Point to drawing, point to name, does it fit? | Show the move once, slowly · "Nice drawing"? Ask about the name | Yes. The "teaches" line is 21 words: shorten. |
| 6 | Paper examples | Fix the name, keep the drawing | You are the partner on the call · Cross out the name, never the drawing | Yes. |
| 7 | Make my examples | Four checked examples, two per name | One at a time: draw, name, check · Never "it needs 2 to learn" | Yes. The "never say" is the most important line; it is in. |
| 8 | Ready for Teach? | Check every example, not just the first ones | Wrong name is in slot 3 · "Did you check the others too?" | Yes. |
| 9 | Teach my picture AI | Teach makes my picture AI from my checked examples | Check all four before Teach · "It learned", never "it knows" | Yes. "Don't try it yet" is also worth keeping in mind. |
| 10 | Checkpoint 2 | All of the above | Read aloud · Wrong on Q4: re-check ready-for-Teach | Yes. |
| 11 | You did it! | The big ideas | Cheer, ideas back · Don't promise it will be right | Partly: the Grade 1 / Grade 2 exit checks do not show (finding 7). |

### Lesson 3 · How Does It Answer?

| # | Step | The class should leave with | Brief (do · watch) | Does the note help? |
|---|---|---|---|---|
| 1 | My picture AI | What does it DO with a new drawing? | Open on the same device · "Practice"? Say so out loud | Yes, and the device point is critical; it should be a lesson-level "before class" line (finding 5). |
| 2 | How it answers | It compares with every example, says the most alike one's name | Sweep a finger over every example · Don't ask "which would you pick?" | Yes. |
| 3 | It finds itself | A taught drawing gives back the name it was taught; testing doesn't teach | Count its examples after: still four · Never redraw their example | Yes. "Teaches" line is 24 words: the longest; shorten. |
| 4 | Checkpoint 1 | Same, checked | Read aloud · Q1: "it sees what the drawing really is" | Yes. |
| 5 | A fair test | A fair test is a new drawing | Point before the reveal · Drawing B looks alike but is new | Yes. |
| 6 | Our testing habit | I thought · it said · I checked, kept apart | Thought first, 3-2-1 show · A different thought is fine | Yes. |
| 7 | Be the picture AI | A person can do what it does | Pairs make four examples first · The AI partner only says the name | Yes. 102 words of game rules: fine for prep, too long live. |
| 8 | Is it really perfect? | Only new drawings count as tests | Two tests were its own examples · "What would you do to really know?" | Yes. |
| 9 | Test my picture AI | A fair test of my own picture AI | Their thought comes first and stays · Don't explain the wrong one yet | Yes. |
| 10 | Checkpoint 2 | All of the above | Read aloud · Wrong on Q4: re-look at it-finds-itself | Yes. |
| 11 | You did it! | The big ideas | Cheer, ideas back · Don't hint what tricks it | Partly (finding 7). |

### Lesson 4 · Can I Find Where It Goes Wrong?

| # | Step | The class should leave with | Brief (do · watch) | Does the note help? |
|---|---|---|---|---|
| 1 | AI detectives | Today we find out why it was fooled | Paper and crayon (step 5) · "Tricking it is mean"? It shows where it goes wrong | Yes. |
| 2 | The kinds it was shown | It only learned the kinds its examples showed | Which way do its triangles point? · "It knows triangles"? No | Yes. |
| 3 | Its picture box | Big or moved looks alike in its box; turned does not | Predict thumbs before each · Moving slides, turning spins | Yes, but 128 words: the hardest idea in the module; the board does the showing. |
| 4 | Checkpoint 1 | Same, checked | Read aloud · Many miss: redraw the box | Yes. |
| 5 | Be the picture box | Stretch to fill, never turn | You are partner B · Which way does it point now? | Yes. |
| 6 | Why did it say Circle? | It never saw one drawn this way | Fingers: same or new? · Chant "It never saw one drawn this way" | Yes. |
| 7 | Fool my picture AI | The child designs a drawing it never saw | Child designs it, don't suggest · Not fooled is honest | Partly: 186 words. It holds the module's best guidance (a small circle CAN fool it; run 3-4 drawings for the class) but nobody reads 186 words live. Split into "prep" and "live". |
| 8 | Is it broken? | Fooled is not broken; same drawings, same answers | Fingers: same or new? · "It's dumb"? It only has its examples | Yes. |
| 9 | Checkpoint 2 | All of the above | Read aloud · Many miss Q4: run the same drawing again | Yes. |
| 10 | You did it! | The big ideas | Cheer, ideas back · Keep one tricky drawing for Lesson 5 | Yes; the keep-a-drawing line is critical for Lesson 5. |

### Lesson 5 · Can I Make It Better?

| # | Step | The class should leave with | Brief (do · watch) | Does the note help? |
|---|---|---|---|---|
| 1 | Can we make it better? | Help it with an example of the missing kind | Same device as Lesson 4 · "Before"/"after", never "a new AI" | Yes. The two mix-ups to watch all lesson are named here; they deserve to stay visible. |
| 2 | The missing kind | Add a NEW example of the kind it never had | A NEW one, never the one that fooled it · The kind helps, not how many | Yes. "Teaches" is 23 words: shorten. |
| 3 | Before and after | Run the very same drawings before and after | Chant "Same drawings…" · Redrawn neater is a different drawing | Yes. |
| 4 | Checkpoint 1 | Same, checked | Read aloud · Q2: a neater copy is a new drawing | Yes. |
| 5 | Paper: before and after | One new example can change the answer | Same turned drawing before and after · Also run a circle | Yes. |
| 6 | Before: test them | The child picks what to watch, incl. one it got right | Child picks, no list · The circle is the one to watch | Yes. |
| 7 | Teach the missing kind | One new example, right name, then Teach | NEW drawing, never the saved one · Check the name; don't promise a fix | Yes. |
| 8 | After: test them again | Changed is not always better | Hands first, then right or wrong · "Changed, so fixed"? No | Yes. "Got worse is real" is important and did not fit. |
| 9 | Is it fixed? | One drawing stayed wrong; we only know what we tried | Sort each drawing · We only know what we tried | Partly: internal id "kind-down-1" (finding 8). |
| 10 | Checkpoint 2 | All of the above | Read aloud · Many miss Q3: the kind helps, not how many | Yes. |
| 11 | You did it! | The big ideas | Cheer, ideas back · Don't answer the Lesson 6 question | Partly (finding 7). |

## Suggested next improvements (in order)

1. Shorten the 24 long "teaches" lines to about 12 words each.
2. Add a lesson-level "before class" line (materials, same device), shown before the lesson starts.
3. Split long notes into a short "live" part (what the brief shows) and a "prep" part (read before class).
4. Decide the end-step points: Grade 1 / Grade 2 exit checks, or the next-lesson bridge.
5. Settle the two notes in finding 8.
6. Time the first real classes and correct the per-step minutes.
7. Only then, generate the same two points for other lessons, with the same rules (from the note, ≤ 70
   characters, do + watch), and opt them in one lesson at a time.

## Second pass: a teacher plays Lessons 1-5 end to end (independent review, same day)

A separate skeptical reviewer played every step and slide as an average teacher, from the lesson data and the
teacher-play screenshots, and checked every quiz line against the option marked correct, every "question N" and
"step N", and every board fact against the board's own data. Findings were verified in code before anything changed.
Result: **1 P0, 9 P1, 36 P2.** What checked out: every lesson is 45 minutes; every quiz NOW line matches the right
answer; every "question N" and "step N" points at the right place; no line over 70 characters; no teaches over 12 words.

### Fixed

| # | Sev | Lesson · step | What was wrong (verified) | Now |
|---|---|---|---|---|
| L2-1 | **P0** | L2 · Ready for Teach? | "The wrong name is in slot 3". The board has **three** cards and the wrong one is the middle, **Example 2** (`READY_CHECK`, `lib/doodle/m8l2Activities.ts:38`; cut from four on 2026-11-11). A teacher saying "look at number 3" points at a correct circle. The long note said it too. | "The wrong one is Example 2 of 3. Let them find it." · long note fixed |
| X1 | P1 | L2-L5 · You did it! | On the live step the rail showed only the WATCH point, so the **Grade 1 exit check never showed**. | The end step shows both exit checks (rail rule + test) |
| X2 | P1 | L2 paper · L4 be-the-box · L3 paper | The teacher's own role on the call was hidden (it was point 1, not shown live) or missing. | In the NOW line: "On the call you're the partner…" / "On the call you are B…"; L3 before-class: bring your own 2 circles + 2 triangles |
| L1-1 | P1 | L1 · sort board | "Pictures with names are AI": the examples are not the AI. | The board's own words: "Steps tell a computer what to do. Examples teach an AI." |
| L1-2 | P1 | L1 · Meet Concy | On "Wave hello to Concy!" nothing said Concy is not a person (hidden point). Child-safety framing. | "Say: Concy is an AI helper, not a person. It can be wrong." |
| L2-2 | P1 | L2 · Swap and check | "Thumbs down first…" gave away the answer read aloud. | "Everyone signs first. Reveal. Cross out the name, never the drawing." |
| L3-1 | P1 | L3 · Our testing habit | "Hand shapes" for the thought were defined only in the next step's note; a class showing thumbs merges "thought" with "checked". | "Thought first: arms round = Circle, finger triangle = Triangle." |
| L4-1 | P1 | L4 · Fool my picture AI | A tiny circle CAN fool it (fat line), which the slides seem to deny; a teacher would say "small can't fool it". | "A tiny circle CAN fool it (fat line): a real find. Show 3-4 to all." |
| L4-2 | P1 | L4 · You did it! | "Hold up / keep the tricky drawing" treats it as paper; it is drawn and saved on the device. | "point to the tricky drawing" · "Next time use the same device…" |
| L5-1 | P1 | L5 · Is it fixed? | "The turned one / on its side" do not match the board's labels. | "Lesson 1's drawing got better. "Another turned one" stayed wrong." |
| X3 | P2 | L2/L3/L5 · Checkpoint 1 | "WATCH Watch question N…" | "Question N: …" |
| + 28 | P2 | all | Wording: vague or jargon lines ("chorus", "the board" meaning two things, "kind" undefined), lines that repeated the slide or another line, lines that blurted the answer before the class thought (L3 "Is it really perfect?"), drag vs tap, the AI's own example count. | Rewritten, each ≤ 70 characters, from the lesson's own notes |

### Still open (needs a decision or more evidence)

- **L2 Ready for Teach? board order:** slide 1's story is "I checked the first two", but the board's wrong card is in the middle. Moving it to the last place would make the board teach slide 1's point. That changes the board, not the notes: a decision.
- **X4 hand signals change meaning:** thumbs = fits (L1-L3), arms/fingers = the thought (L3), thumbs = alike in its box (L4), fingers = same/new (L4), palms = same/changed (L5). The boards label L4-L5; a one-line "signs today" on each lesson's first step could help.
- **L2 Make my examples:** the board refuses a name that clearly contradicts the drawing; no live line says so, so a teacher will not know why a child is stuck.
- **Timing:** L3 step 7 and L5 step 5 (paper, five minutes including drawing four examples) look tight. Reusing L3's paper examples in L5 would save time.
- **Not verified:** whether the quiz shows "Question N" counting from the first question (the review assumed so); the Lesson 3 "Drawing B looks a lot like an example" (code comments disagree: `m8l3Activities.ts:76-81`).

## Third pass: teacher play on staging, the decided format (2026-11-13, evening)

**What changed first (Suneet):** "I didn't want the now / watch format, the one we decided is the one I want." The
rail is back to the format from commit `7749616d`: the open card shows **what the step teaches** and **two numbered
points**, on the step the class is on and on hover. The per-slide NOW line and the WATCH label are gone (staging
`35910b3d`). The "Before class" line and the reviewed points stay. The per-slide notes still live in the lesson data,
but the rail no longer shows them.

**Then (Suneet):** "Grade 1 exit or something.. don't write random things on notes." The end step's two points
(Lessons 2-5) said "Grade 1 exit: …" / "Grade 2 exit: …". That is our jargon, not a teacher's. Rewritten as what to
do: "Check each child: …" and "Grade 2 should also say: …" (same checks, plain words).

**How it was played:** the staging build, the teacher view, every step of every lesson clicked on the rail, the
open card read as an average teacher would at that moment: does it tell me what to do now, and what to watch for,
without making me read a paragraph? 53 steps, 0 NOW/WATCH labels, Before class on all five.

### Step by step: what the teacher reads, and what a teacher thinks

**Lesson 1 · What Is AI?** · Before class: paper and a crayon for every child (step 6). Useful: it names the step.
1. Something new: "Act it out: a child is the computer, three exact steps." / "Nothing is graded." → Good: the act-out is slide 2 of this step; the second line sets the room's tone.
2. AI learns from examples: "Children say 'example' with you." / "No brand names…" → Good, both are things a teacher would otherwise get wrong live.
3. Checkpoint 1: "Read each question aloud." / "'A person wrote every step' is the real mix-up." → Good: names the wrong answer worth discussing.
4. Meet a picture AI: "Teach the three hand signs before the board." / "Don't explain how it picks yet." → Good, sequencing is clear.
5. AI can be wrong: "A hand sign from everyone before each reveal." / "Never 'silly' or 'confused'…" → Good.
6. Be the checker: "You give the names, sometimes wrong on purpose." / "After each sign, ask 'why?'" → Good: tells the teacher their role.
7. Find the wrong answer: "Picking the right name is a person deciding. It doesn't fix the AI." / "Found it fast? Ask…" → Good.
8. People are in charge: "Concy is an 'AI helper', not a person or a friend." / "Tell them yourself: Concy can be wrong too." → Good, child-safety framing is the teacher's job here.
9. Checkpoint 2: "Read each question aloud." / "Anyone misses the phone question? Re-teach it now." → Good: privacy is the one to re-teach.
10. You did it!: "Cheer first, then the class says each big idea back." / "Next time they make examples…" → OK. Lesson 1 has no end check per child, unlike Lessons 2-5: a decision, not a bug.

**Lesson 2 · What Do Examples Teach It?** · Before class: paper and a crayon for every child (step 6).
1. My own picture AI: "Ask who gave the last picture AI its examples. Today, YOU do." → Good bridge from Lesson 1.
2. What is an example?: "Chorus 'a drawing and its right name' twice." → "Chorus" is teacher-jargon-ish but clear in context.
3. Same name, right name: "The class guesses out loud before each ask." / "Never say 'more different drawings make it better'." → Good: a real wrong idea to avoid.
4. Checkpoint 1: "Question 2: saying a word doesn't teach it. Examples do." → Good.
5. Check every name: "Show the checking move once, slowly." / "'Nice drawing'? Ask: 'Point to the name. Does it fit?'" → Good, both are live moves.
6. Paper examples: "Paper only. On the call, you are the partner." → **Finding:** "On the call" assumes an online class; in a room it reads oddly. Suggest "Online: you are the partner."
7. Make my examples: "One example at a time: draw, name, then check it together." / "Two each is our routine." → Good. **Finding (label, not notes):** this hands-on board's card says "Learn it", the other boards say "Puzzle".
8. Ready for Teach?: "Three cards, one wrong name. Each child finds it alone." → Good (the P0 from the second pass stays fixed).
9. Teach my picture AI: "Each child checks all four examples before Teach." / "Say 'it learned from my examples', never 'it knows'." → Good.
10. Checkpoint 2: "Wrong on question 4? Go back to step 8, Ready for Teach?" → Good: a concrete recovery.
11. You did it!: now "Check each child: point to a drawing, then its name. Does it fit?" / "Grade 2 should also say: 'A wrong name teaches it the wrong name.'"

**Lesson 3 · How Does It Answer?** · Before class: paper, crayons, your own 2 circles + 2 triangles (step 7). Same device. Good: the teacher's own prep is named.
1. My picture AI: "Shows 'practice'? Say: 'Today you test a practice one.'" → Good contingency; a teacher would otherwise be surprised.
2. How it answers: "Sweep your finger over every example." / "Don't ask 'which would you pick?': two can be close." → Good.
3. It finds itself: "After the test, count its examples: the same number." / "Never redraw their example." → Good.
4. Checkpoint 1: "Question 1: it doesn't 'see' the drawing." → Good.
5. A fair test: "Children point to a side before you reveal." → Good.
6. Our testing habit: "Thought first, with hand shapes: 3, 2, 1, show!" / "A thought different from its answer is fine." → Good.
7. Be the picture AI: "Paper only. Pairs make four quick examples first." / "The picture AI partner points and says the name." → Good.
8. Is it really perfect?: "Two of the three tests were its own examples." / "Ask: 'What would you do to really know?'" → Good: gives the teacher the answer and the question.
9. Test my picture AI: "Their thought comes first and stays." / "Don't explain why it got one wrong (Lesson 4)." → Good.
10. Checkpoint 2: "Wrong on question 4? Go back to step 3." → Good.
11. You did it!: now "Check each child: taught or new? Then: I thought, it said, I checked." / "Grade 2 should also say why a new drawing: it finds the most alike."

**Lesson 4 · Can I Find Where It Goes Wrong?** · Before class: paper and crayons (step 5); open on the device with their picture AI. Good.
1. AI detectives: "'Tricking it is mean'? No: it shows where it goes wrong." → Good: answers the objection a child will raise.
2. The kinds it was shown: "Ask: which way do its triangles point? Any down?" → Good.
3. Its picture box: "Children predict thumbs up or down before each one." / "The box never fixes spin." → Good.
4. Checkpoint 1: "Many miss these? Redraw the picture box on the board." → Good.
5. Be the picture box: "Paper only. On the call, you are partner B." → **Same finding as L2 step 6** ("On the call").
6. Why did it say Circle?: "Fingers first: same as Lesson 1, or new?" / "Chant twice: 'It never saw one drawn this way.'" → Good.
7. Fool my picture AI: "The child designs the drawing. Don't suggest a trick." / "Not fooled is an honest result." → Good.
8. Is it broken?: "Fingers first: the same answers as before, or new?" / "'It's dumb'? It isn't." → Good.
9. Checkpoint 2: "Many miss question 4? After the quiz, rerun it in step 8." → Good.
10. You did it!: now "Check each child: point to the tricky drawing: 'It never saw one.'" / "Grade 2 should also say: 'Big or moved won't fool it. Turning might.'"

**Lesson 5 · Can I Make It Better?** · Before class: paper and crayons (step 5); open on the device with their Lesson 4 drawing. Good.
1. Can we make it better?: "Say 'before' and 'after', never 'a new AI'." / "Don't correct 'more is better' yet." → Good.
2. The missing kind: "Draw a NEW one like it, never the one that fooled it." / "It's the kind that helps, not how many." → Good.
3. Before and after: "Chant: 'Same drawings. Only its examples changed.'" / "Redrawn neater is a different drawing." → Good.
4. Checkpoint 1: "Question 2: a neater copy is a new drawing to it." → Good.
5. Paper: before and after: "The same turned drawing, before and after." / "Also run one circle before and after." → Good (timing still looks tight, see the second pass).
6. Before: test them: "The child picks the drawings." / "The circle it got right is the one to watch." → Good.
7. Teach the missing kind, 8. After, 9. Is it fixed?, 10. Checkpoint 2: unchanged from the second pass (read in the lesson file; the staging read stopped at step 6 when the pane resized).
11. You did it!: now "Check each child: for each drawing, same or changed? Right or wrong?" / "Grade 2 should also say: 'It changed. We haven't tried every drawing.'"

### New findings from this pass

- **"On the call"** (L2 step 6, L4 step 5): assumes an online class. Proposal: "Online: you are the partner." (needs Suneet's word: are these classes online, in a room, or both?)
- **"Learn it" label on L2 "Make my examples"**: a hands-on board whose card type reads "Learn it", the other boards say "Puzzle". A step-type label, not a note.
- **Lesson 1 has no per-child end check**, Lessons 2-5 do. Decide whether Lesson 1 should too.
- "Read each question aloud." is point 1 on all ten quizzes: a steady routine, fine; the second point is where each quiz is specific.

### Same evening: no grade-specific lines (Suneet)

"Why does it still say 'Grade 2 should also say'? These lessons are for the whole K-2 band. Don't write these
specific things." No line in these five lessons names a grade any more, shown or stored. The end step's two points
are now one check for every child, then the reason to listen for:
- L2: "Check each child: point to a drawing, then its name. Does it fit?" / "Ask why. Listen for: “A wrong name teaches it the wrong name.”"
- L3: "Check each child: taught or new? Then: I thought, it said, I checked." / "Ask why a new drawing. Listen for: “It finds the most alike.”"
- L4: "Check each child: point to the tricky drawing: “It never saw one.”" / "Ask what fools it. Listen for: “Big or moved won’t. Turning might.”"
- L5: "Check each child: for each drawing, same or changed? Right or wrong?" / "Ask what we know. Listen for: “We haven’t tried every drawing.”"
The stored notes behind them (L2-L5 end steps, L3 "A fair test", L5 "Is it fixed?") lost their "Grade 1 / Grade 2" splits the same way.
The lines quoted earlier in this pass with "Grade 2 should also say" are superseded by these.

## Fourth pass: every note to A grade (Suneet: "fix all the notes … should be awesome")

All 53 steps' two points rewritten as a teacher would need them live: what to DO now (hand signs spelled out where
used, the teacher's own role in paper games), and the answer or the mix-up to catch. Then three independent reviews,
each verified in code before any change was made:

- **Round 1 (all 53 steps):** 1 P0, 8 P1, P2s. The P0 was mine: "Stuck on “Look again”? Tap Does not fit" can loop a
  child, because "Look again" also appears when Does not fit is the wrong tap (DoodleM8L2Activities.tsx:356 vs :363).
  Also: L3 "Drawing B looks alike" was stale (B and C were redrawn to look clearly new, m8l3Activities.ts:80; the
  stored note and a code comment said it too, all fixed), L1 sign order, L4 answers instead of jargon, slide repeats.
- **Round 2 (fresh, graded A/B/C):** 0 false lines; 41 A, 12 B. Fixed every B: "each child taps" (every child is on
  their own device), the phone answer, "Will B fix it? We test" (never promise a fix), the teacher's role in the L3 and
  L5 paper games (online: no pairs), question 2 named in L4 Checkpoint 1, L5 "the board wants 3"
  (DoodleM8L5Activities.tsx:137-141). Children-facing fix: L2 "Make my examples" said "Drag its name"; the board is
  tap-only, so "Tap its name".
- **Round 3 (fresh, new lines only):** 4 ambiguous lines fixed ("fit pick", "a different answer later", "theirs is on
  another device" (can be false), "a tiny circle CAN fool it" right after "don't suggest a trick").

Also: L2 "Make my examples" is labelled Puzzle like the other boards (was "Learn it").

### Still open (outside the notes: needs Suneet's call)
- The L3 and L5 paper slides tell the child "you are the picture AI", while on the call the teacher plays it.
- L5 "Before": if a child's own picture AI gets none of the three candidate circles right, no circle is offered and
  the board waits forever on "What else should you check?" (m8l5Activities.ts:83-84; read in code, not reproduced).
- L2 "Ready for Teach?" board order (the wrong card in the middle vs slide 1's "checked the first two").
