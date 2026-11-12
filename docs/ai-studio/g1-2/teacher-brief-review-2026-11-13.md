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
