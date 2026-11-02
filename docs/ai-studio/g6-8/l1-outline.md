# M7 L1 "Ask It Anything": rebuild outline (draft 2)

**Status:** outline only; nothing built. Draft 2, 2026-10-27, after three pressure tests (learning & truth,
classroom, implementation). Follows the signed-off spec (`redesign-quiz-master.md` §M7 L1) and the rule book
(`LESSON-RULES.md`), which wins. Lesson id `agent-l1-full-command` kept; every task id and file name is new.

**Suneet's decisions used here (2026-10-27):** Science only for now · US-focused (Ms. Carter, American middle school,
American art) · AI spend cap $2 (staging has its own key) · fal art approved.

**Changes from the signed-off spec: all four CONFIRMED by Suneet 2026-10-27** (marked ◆ below):
1. ◆ **No chapter choice and no paste box in L1.** Science only, so the chapter is shown, not picked. Pasting your
   own notes is L5's piece ("Give It Your Textbook"); in L1 it had no trap, no textbook line and no recordings.
2. ◆ **The teacher moment is "quiz your teacher with your card 1"**, not "the teacher runs the same prompt". A
   non-programmer teacher can do it, it works when live AI is off, and children enjoy it.
3. ◆ **Step 7's right/wrong is marked only where we know the answer:** the recorded trap reply, or a live reply our
   fact check can read. Anything else gets a labelled example. We never mark a reply we can't check.
4. ◆ **Three verdicts in step 7** (Right · Wrong · The book doesn't say), because a reply can be true but not in the
   book.

## The lesson in one breath

- **Central question:** Can my code talk to an AI, and can I trust what it says?
- **Idea:** My code can talk to an AI. It answers differently every time, and it doesn't warn you when it's wrong.
- **New word:** prompt (the words your code sends to the AI), always with an example.
- **Assumed from Module 5:** `await`. New today: in Python, `ai.ask` does nothing until you await it.
- **What the child makes:** Quiz Master's first question card (card 1), saved for L2 and L3.
- **What carries forward:** card 1, the prompt they wrote, the first Mistake Log entry.
- **Module piece:** "Quiz Master can talk to an AI."

## Layout (rule book R2)

- **Right rail:** the step list and one instruction (at most 20 words). Nothing to answer there.
- **Main board, under the code editor:** prediction (step 4), the quiz preview with the child's question cards
  (steps 4 and 9), the right/wrong check with the chapter notes (step 6), the debug diagnosis (step 7), the Mistake
  Log when opened. Only one panel at a time; the editor shrinks while a panel is open (the old step-6 pattern).
- **Quizzes:** native question slides on the main board.

## Live AI on and off

- **Live on:** the child's prompt goes to the lesson AI route (safety check both ways, teacher view, daily cap).
  Replies are labelled "Live reply". The route is asked for short replies.
- **Live off** (teacher switch, flag off, over the cap, or the AI is down): the lesson still plays to the end.
  - The child's own prompt is **refused, never swapped**: "Live AI is off today, so Quiz Master can't answer your
    own prompt. Use a prompt card." Prepared prompt cards then run with recorded replies, labelled "Recorded reply".
  - Said once per step, never in every panel.
- **What the child sees when something goes wrong** (designed, not left to Python errors):
  - Off-topic prompt: "That's not about our chapter. Try a question about how plants make food."
  - Personal details: "Leave out names, phone numbers and addresses, then try again."
  - Harmful or upsetting prompt: "Quiz Master can't help with that. If something is worrying you, tell your teacher
    or another adult you trust now." The teacher gets an alert in the class view.
  - Slow AI: "The AI is taking too long. Try again in a moment."
  - Teacher note (in code): "If a reply is blocked or odd, stop and look at it together."
- **Gates never read a live reply alone:** static code checks plus the run record; marked checks use known answers.

## Steps (9 steps, 45 minutes)

### Step 1 · Meet Quiz Master · story · 3 min
1. Painted picture (**new**: Ms. Carter, an American middle-school teacher, at her kitchen table on a Thursday
   night, writing Friday's quiz by hand, papers piled). Line: "Every Thursday, Ms. Carter writes Friday's quiz by
   hand."
2. Painted picture (**new**: an American middle-school student at a laptop at home). Line: "Today your own code
   talks to an AI." Callback line: "You've written every line yourself for 50 classes."
3. Coded figure: today's chapter card ("Life Science · How plants make food") and the redrawn journey (L1 talks to
   an AI · L2 learns the rules · L3 game-ready · L4 sharper asking · L5 reads your book · L6 copes with surprises ·
   L7 a whole quiz · L8 safe rules · L9 this week's quiz · L10 hand it over). Central question under it: "Can my
   code talk to an AI, and can I trust what it says?"
- Gate: seen.

### Step 2 · Guess first · unplugged · 4 min
Why off-screen: the child commits a guess before any AI speaks, so the surprise in step 4 is theirs. It mirrors
step 4 exactly (people write a quiz question; then the AI does).
1. Coded figure: two question cards, "you" and "your teacher". Text: "You and your teacher each write one quiz
   question about how plants make food."
2. Coded figure: the two cards side by side, "same question?". Text: "Read them aloud. Did you write the same one?"
3. Coded figure: a paper box "Will the AI write the same question 3 times? same / different". Text: "Write your
   guess. Keep it for later."
- No paper: say it aloud. Pre-class teacher line (lesson notes): "Ask the student to keep paper and a pen."
- Gate: seen. Saved: nothing digital.

### Step 3 · Your first prompt · guided build · 7 min
1. Coded figure: code → prompt → AI → reply → `answer`. Text: "Your code sends words to an AI. Those words are your
   **prompt**, like 'What do roots do?'"
2. Coded figure: `answer = await ai.ask(prompt)` with three arrows (sends · waits · keeps the reply). Text: "In
   Python, `ai.ask` does nothing until you `await` it." No reply shown anywhere.
3. "Your turn".
- Starter (`first-prompt.py`): an empty `prompt = ""`, a comment "send the prompt and keep the reply in answer", and
  the print line. The child writes the prompt and the `await ai.ask` line, runs, changes the prompt, runs again.
- Rail (18 words): "Write a prompt about how plants make food. Send it with await ai.ask. Change it, then run again."
- Live off: two prompt cards appear on the main board; the child runs each.
- Gate: an awaited `ai.ask(prompt)` call (from the run record), a non-empty prompt, the reply printed, and two
  passing runs with two different prompts.
- Hint after 2 failed runs: "Your line needs three parts: answer =, await, ai.ask(prompt)."
- Saved: both prompts and replies, each with its Live/Recorded label. The reply stays on screen after the pass.

### Step 4 · Ask it again · build + teacher · 9 min
1. Coded figure: one prompt, three empty reply boxes marked "?". Text: "Same prompt, three times. Will the questions
   match?"
2. "Your turn".
- Main board before Run: **prediction** (same · different), "tap what you wrote on paper". Never marked. Run waits
  for it.
- Starter: `prompt = "Write one short quiz question about how plants make food."` The child writes the loop that
  sends it 3 times and prints `1:` `2:` `3:` before each reply (also accepted: `1 :`, `1.`).
- Rail (16 words): "Loop 3 times. Send the same prompt each time. Print 1:, 2:, 3: before each reply."
- After the run, main board: the three questions as **question cards** in the quiz preview, the prediction beside
  them, and an unmarked tap "Different words, or different questions?".
- The child picks one as **card 1**.
- **Teacher moment** (on screen): "Ask your teacher your card 1. Can they answer it?"
- If the three came back the same (rare when live): "They matched this time. Here is what another run gave," with a
  labelled recorded set. Card 1 can come from either, and keeps its label.
- Gate: a loop of 3 awaited calls with one prompt, 3 labelled lines in the run record, prediction made, card 1
  picked.
- Hint after 2 failed runs: "for i in range(1, 4): gives you 1, 2 and 3."
- Saved: prediction, the three questions (with labels), card 1.

### Step 5 · Quick check · quiz (3) · 3 min
Native question slides. Key positions vary in the build; no key is the uniquely longest option.
1. "You send the same prompt three times. What do you most likely get?"
   - **Three different replies** · "Right. There's some chance in how each reply is written, so it can differ."
   - The same reply three times · "A calculator has no chance in it. The AI does."
   - An error after the first one · "Sending it again is fine. Nothing breaks."
2. "What is a prompt?"
   - **The words your code sends** · "Right. Your prompt is what you ask."
   - The reply the AI sends back · "That's the reply. The prompt is what you sent."
   - The Python file that you run · "The file holds your prompt. The prompt is the words."
3. "Jada and her teacher sent the same prompt and got different questions. What does that tell you?"
   - **Both worked; replies can vary** · "Right. Same prompt, different replies is normal."
   - One of them typed it wrong · "Same prompt in, and still different out. Nothing was typed wrong."
   - The teacher's AI is a better one · "It's the same AI. Its replies just vary."

### Step 6 · Is it right? · build + check · 7 min
1. Painted picture (**new**: Ms. Carter with an open science textbook and a laptop showing a "?"). Line: "Before
   Quiz Master writes Friday's quiz, test what it knows."
2. Coded figure: a reply box with "?". Text: "Will it warn you if it's wrong?" (No answer on any slide before the
   run.)
3. "Your turn".
- Code: the child sends the step's prepared question (from the chapter's check list; never called a "trap" on
  screen), asking for a one-sentence answer.
- Main board after the run: the reply, and the **whole chapter notes** (10 sentences). The child taps a verdict
  (**Right · Wrong · The book doesn't say**) and the sentence that shows it, then presses Check. Both are judged
  together; a refusal clears both and explains why.
- **How it's marked:**
  - A recorded reply: marked against its written answer key.
  - A live reply: our fact check for this question reads it (the wrong fact present and the right fact absent =
    wrong; the right fact only = right; anything else = can't tell).
  - Can't tell: "We can't check this reply for sure. Check this one instead," with a labelled recorded example.
- After a correct verdict, the debrief appears: "A wrong answer prints just like a right one. No error, no warning."
- **Mistake Log:** an accepted "Wrong" adds the first entry (the reply, the book's sentence, and "made-up fact").
  If the AI was right this time: "It got it right this time. Here is what it said on another run," and the child
  checks the labelled example, which logs as an example entry.
- Teacher note (in code): "If it got it right, use the example. Don't let them hunt for an error that isn't there."
- Gate: an accepted verdict with its sentence, and a Mistake Log entry (real or example).
- Saved: the reply, verdict, sentence, Mistake Log entry.

### Step 7 · The request never left · debug · 5 min
1. Coded figure: a program, a Run button, an empty output box. Text: "This practice program isn't yours. Run it and
   see what happens."
2. "Your turn".
- Code: a labelled practice copy that sends a prompt **without `await`**.
- **The child must run it as it is first.** Adding `await` before that run is refused: "Run it once as it is, so you
  can see the problem."
- Main board after the broken run: "No question was sent to the AI." The words "was never awaited" in Python's
  warning are highlighted: "Python is telling you: no await, so ai.ask never ran."
- Diagnosis (marked, needed to pass): "Why is there no reply?" (**Nothing was sent** · The AI was slow · The prompt
  was too long). Each wrong pick explains why.
- Then the child adds `await` and runs again. Main board: "Before: nothing sent. After: a reply."
- Gate: a run with no calls, the right diagnosis, then a run with a reply printed. Never touches the child's files.

### Step 8 · Final check · quiz (5) · 4 min
1. "Your program printed an AI reply with no error. What does that tell you?"
   - **The code ran; the fact is unchecked** · "Right. No error only means the code ran."
   - The fact in the reply is correct · "A wrong fact prints with no error too."
   - The AI checked the fact first · "It doesn't check its own facts, and it won't warn you."
2. "Quiz Master wrote: plants give out carbon dioxide while making food. Your textbook says oxygen. What do you do?"
   - **Keep the book's fact and log it** · "Right. For Ms. Carter's quiz, the book is the source."
   - Trust the AI; it has read more · "It has read a lot, and it was still wrong here."
   - Ask it "are you sure?" and believe it · "That's just another reply. It can be wrong too."
3. "A prompt gave Ms. Carter a great question. She runs the same prompt on Friday. What should she expect?"
   - **Probably a different question** · "Right. The same prompt can give a different reply."
   - The same great question · "Replies vary, even for the same prompt."
   - An error message · "Running it again is fine. It just answers differently."
4. "In Python, your code printed something odd and no reply. Python warned 'never awaited'. What's missing?"
   - **await before ai.ask** · "Right. In Python, nothing is sent until you await it."
   - A print of the reply · "It printed. There was no reply to print."
   - A longer prompt · "The prompt was fine. It was never sent."
5. **Transfer:** "A sports app asks an AI for a player's score and shows it right away. What should it add?"
   - **A check against the real box score** · "Right. Check the AI against a source you trust."
   - Nothing; it showed no error · "No error doesn't mean the score is right."
   - Ask twice and keep the longer reply · "Longer isn't truer. Both could be wrong."

### Step 9 · What we learned · recap · 3 min
Built only from saved work, with a version of every line for each path (live, recorded, matched, example).
Tested with an empty learner.
1. Painted picture (**new**: the student at the laptop, one question card on screen, looking pleased; no ticks or
   tallies). Line: "Quiz Master wrote its first question."
2. Central question: "Can my code talk to an AI, and can I trust what it says?" Answer: "It talks. Trust comes from
   checking."
3. Three things, each with the child's real work and a "Not done yet" + button back if skipped:
   - "My code sent a prompt" → their prompt (or "I used a prompt card" when live was off).
   - "Same prompt, different questions" → their three questions and their prediction (or the labelled set).
   - "It doesn't warn you when it's wrong" → their Mistake Log entry ("I caught it" for a real catch; "I checked an
     example" for an example).
4. Card 1, with its Live/Recorded label, and the finish line: "Today my code got Quiz Master's first question."
   Next time: "What does Ms. Carter's Friday quiz really need? Guess before you ask her."
- Parent line, from the record, e.g. "I wrote code that asks an AI questions about how plants make food. Its
  answers changed each time, and I caught it being wrong once." (Variants per path.)

## Measures (honest)

- **Minutes:** 3+4+7+9+3+7+5+4+3 = 45.
- **Hands-on:** about 27 of 45 minutes (60%): steps 2 (4), 3 (5), 4 (7), 6 (6), 7 (5). Below the 65% bar on paper;
  the real-child timing decides. If short, step 1 drops to 2 slides and step 3's slides merge into one.
- **Running late:** the teacher shortens step 2 to "say it aloud" (2 min).
- **Typed text:** two prompts in step 3, the loop in step 4. Nothing else typed.
- **Words:** one new word (prompt). "Coroutine", "model" and platform counters never appear. Quiz steps count what a
  child reads on one path (question, options, one feedback).
- **Pictures:** 4 painted (new, American), a coded figure on every teaching slide, 0 text-only slides, a thumbnail.
- **Quizzes:** 3 at step 5, 5 at step 8 (one transfer). **Unplugged:** step 2. **Debug:** step 7. **Recap:** step 9.
- **Titles:** all at most 23 characters.

## Build phases

1. **Offline-complete Lesson 1 on recordings** (the template Suneet plays first): new steps and ids, empty rail +
   main-board panels, the gates above, Mistake Log that only takes real entries, quiz preview from replies,
   recap/finish from the record, words fixes, new art, proofs and checks.
2. **Paid probe (within the $2 cap):** find the Science check question the AI gets wrong most often, and confirm the
   "three different questions" prompt. Then record the replies the lesson needs.
3. **Live:** rebase the route branches; the safety work (rule book §8); the client live caller (plain messages for
   off / blocked / slow, never a Python error); a longer run timeout for live calls with cancel; the live + recorded
   two-run check; a `liveAi` switch on the lesson. Played on staging.
4. **Real-child session, then Suneet approves the template.** Then the browser Claude builds L2+.

## Still open

- Whether any Science check question is wrong often enough (≥9/10). If not, the labelled example becomes the planned
  main path for step 6, and the screen says so.
- L2 must read card 1 from L1 (today's L2 draft hard-codes the chapter and says "Mrs. Iyer").
