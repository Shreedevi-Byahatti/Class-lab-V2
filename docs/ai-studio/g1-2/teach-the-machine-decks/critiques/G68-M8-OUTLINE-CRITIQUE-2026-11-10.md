# G6-8 critique: Teach the Machine module outline (learning only), draft 1

10 November 2026. This is a review only: no code, no edits, no staging.

**What I reviewed:** `class-lab-doodle-l1/docs/ai-studio/g1-2/TEACH-THE-MACHINE-MODULE-OUTLINE.md` (98 lines).

**What I checked it against:**
- the Grades 1-2 curriculum PDF (M8 topics, p.6);
- manuscript 19;
- my three critiques from today;
- the engine and packs in `~/class-lab-doodle-l1`;
- a new engine probe, `scratchpad/probe/tiny-probe.mts` (output quoted under P1-2).

## Verdict: PASS with fixes

The progression is sound:
- every idea is taught before it is used;
- the curriculum topics and the shipped outcome are all covered;
- the L1 core and the "how it picks" move to L3 are carried in faithfully.

There is no P0. Seven P1s need fixing before the examples pass:
- three are engine or forward truths that are false as worded (L3, L4, L7);
- one is a forward-table conflation that would teach "my words teach Concy";
- one is a repeat between L2 and L6;
- two are learning properties the earlier table had and this outline dropped: Grade 1 evidence and reducing help.

## P1

**P1-1 · L3: "a drawing it was taught always comes back right" is false, and it contradicts L6.**
- A taught drawing finds itself (k = 1, similarity 1.0), so it comes back with **the name it was given**.
- If that name is wrong (L6's whole lesson), it comes back **wrong**, every time.
- **Fix:** "A drawing it was taught always comes back with the name you gave it. That's why it isn't a real test."

**P1-2 · L4: "bigger, smaller or moving it doesn't fool it" is false for "smaller" on our own prepared AI.**
- Probe, today (`doodle-l3-guest-tiny` against both models):
  ```
  doodle-l1-teacher  guest-tiny-1 (tiny circle) → triangle via l1teach-triangle-1 (0.677)
  doodle-l1-teacher  guest-tiny-2 (tiny circle) → circle
  doodle-practice    guest-tiny-1, guest-tiny-2 → circle
  ```
- Crop-and-stretch removes size and position, but a very tiny drawing loses its details on the 32×32 grid before it is enlarged. This is manuscript 19 line 87.
- **Fix:** "Making a drawing bigger or moving it doesn't fool it. A very **tiny** drawing can, because it loses its details."
- Or, if Suneet confirms the tiny case stays a teacher note only (my P2-1 on the table), say "bigger, or moved" and drop "smaller". Either way, the outline must not promise "smaller".

**P1-3 · L7: "It can't say 'I don't know'" is true of the picture AI but false of AI in general. Scope it.**
- Concy is about to be told to say when it's unsure (Suneet's go-ahead today).
- M9's chat AI can say "I don't know".
- A child taught in L7 that "AI can't say I don't know" then meets Concy saying exactly that.
- **Fix:** "**This** picture AI must answer with one of its names. It has no 'I don't know'. Some AIs, like Concy, can say they're not sure, and they can still be wrong."
- That makes L7 a forward bridge instead of a contradiction.

**P1-4 · The forward table's "It answers from what it was given" conflates two different things.**
- **What it learned from** is the examples, changed only by Teach.
- **What you give it now** is the new drawing, or the words you type in M9.
- Mapping L3/L7 straight onto M9's "Adding detail: more context changes the answer" invites the misconception "typing more teaches Concy", which is exactly what L3 corrects ("testing doesn't teach it").
- **Fix:** split it into two rows.
  - "It learned from examples; only teaching changes that" (L2, L3) → M9: asking doesn't teach it either.
  - "Its answer depends on what you give it now (your drawing / your words)" (L3, L4) → M9 "Adding detail", M10 "Describing a picture in words".

**P1-5 · Evidence is sentences only, and the Grade 1/Grade 2 split and reducing help are both gone.**
- "The child can say" is again the only evidence column. I raised the same point as P1-5 on the L1 core.
- Saying a sentence is Grade 2 evidence; Grade 1 evidence is pointing and choosing.
- The 10 Nov objectives table had Grade 1/Grade 2 goals and a "help we take away" column. Both are learning properties: manuscript line 151 says "Later lessons must reduce scaffolding". They are not activity design.
- **Fix:** replace the column with "The child shows it by…" (a Grade 1 act, then a Grade 2 sentence), and restore "Help we take away".
- The fade from my table critique still fits L3-L10. L1 and L2 need new cells now that L1 is "What is AI?":
  - **L1:** teacher models everything.
  - **L2:** the child checks each example's name with the teacher.

**P1-6 · L2 and L6 teach the same sentence.**
- L2: "A wrong name teaches it wrong."
- L6: "An example with the wrong name teaches it wrong", with the child sentence "A wrong name teaches it wrong. Wobbly is fine."
- A child repeating L2's sentence in L6 has learned nothing new.
- **Fix:**
  - **L2** owns the positive habit: "Each example needs its right name. A person checks every name before Teach." That moves "a person checks the examples" from L6 to L2, where it is first needed.
  - **L6** owns what is new: wobbly vs wrong name, and that a wrong name **only fools drawings that look like that example**.
  - L6 child sentence: "A wrong name only fools drawings like that one. Wobbly is fine."

**P1-7 · The first time the child sees an AI answer is undecided, and that decides L2's size.**
- Ideas 3 and 4 of L1 ("can be wrong", "a person checks") are only *told* unless the child sees an AI answer and checks it.
- "Who is who" says "a prepared one first", but no lesson row says when.
- If that first answer isn't in L1, L2 carries four things for a first-timer, which is the jump G1-5 asked about:
  1. meeting the picture AI;
  2. making 8 examples;
  3. Teach;
  4. the first check.
- This is a learning-sequence decision, not an example choice.
- **Fix:** add to L1's row: "By the end, the child has seen a prepared picture AI answer a drawing and has checked it (fits / does not fit / not sure)." Which drawings stay with the examples pass.

## P2

| # | Where | Problem | Fix |
|---|---|---|---|
| P2-1 | L3 load | Five things: most alike; taught drawing returns its own name; fair test = new drawing; testing doesn't teach; three things apart. The chain from "most alike" to "fair test" is Grade 1-sized; the other two are add-ons. | Make "three things apart" (thought / said / checked) a routine practised from L3, not an idea. Keep "testing doesn't teach" as one line. |
| P2-2 | L3 "most alike" | Most alike *to the AI*, after crop-and-stretch, is not always most alike to our eyes (manuscript line 48). L4's turned triangle is exactly that case. | Teacher line only: "most alike the way the AI looks at it". L4 then pays it off. |
| P2-3 | L5 | It drops "or even get worse" (manuscript lines 95-97) and gives the child no before/after words. | Grade 2: "Changed can even be worse." Child words: "before Teach / after Teach" (no "version" needed for Grade 1). My probe shows a one-card fix leaves the pointing-left triangle wrong, so "stays wrong" has a real example ready. |
| P2-4 | L8 | It drops "a hard try that fit can go on the list too", which stops the list being read as a list of failures. | Restore it as one line. |
| P2-5 | L9 | "Their drawings are **the real test**" downgrades L3's fair test, the child's own new drawing. | "…are a **harder** test". |
| P2-6 | Curriculum column | L3 is tagged "Training it", but training is L2's Teach. L5 is "watching it get better". | L2: "Making examples; training it". L3: "Training it (how it answers)", or leave it untagged. |
| P2-7 | Forward table, last row | "Explain honestly what it can't do → M10 'Choosing, and saying why'" is a weak link: M10 picks the best image, it doesn't name limits. | Link it to M9 "Checking the answer" and M9 ship day ("tested by a friend") instead. |
| P2-8 | Words table | "example (a drawing + its name)" is M8-only. The decided word must carry across all four modules (M9 examples are words, not drawings). | "example: something people show an AI to learn from. For the picture AI: a drawing and its right name." |
| P2-9 | Not-decided list | There is no pointer to what the learning presupposes is built. L8's learning ("records **real** cases saved in L3-L7") is false if carry or saving fails (D5, D2). L7's checked-answer gate needs D1 if it is shown in-app. L10's "saved as portfolio" is unbuilt. | Add one line: "Built behaviour this learning depends on: see 'Build needed' in TEACH-THE-MACHINE-LEARNING-OBJECTIVES.md." |
| P2-10 | Names | M8's "the picture AI" vs M10's picture-making tool. Still open from critique 1. | Lock M10's tool name now. |

## Answers to the six questions

1. **Progression.** Each idea is taught before it is used:
   - examples → most alike → turned or missing kind → before/after → wrong name → untaught names → Tricky List → visitors → Expo.

   **Repeats:**
   - L6 vs L2 is a real repeat (P1-6).
   - L4/L5 vs L9 is not: L9 adds prediction from the child's own list and other people's styles.
   - L2 and L7 both state "only the names it was given". That is acceptable as a spiral: L2 states it, L7 tests it on an untaught square.

   **Thin lessons:** none on learning alone. L6 is the lightest, but it carries "only nearby drawings" plus the audit of the child's own examples. Real time can only be judged after activities.
2. **First-time child.** L2 is the real jump, and P1-7 fixes it. L3's two ideas are fine for Grade 1 because they are one causal chain: it picks the most alike → a taught drawing finds itself → test with a new one. Trim the add-ons (P2-1).
3. **Truth.**
   - **L2 "can only say names it was given":** true (k = 1 returns a taught name).
   - **L3 "always comes back right":** false (P1-1).
   - **L4 "smaller doesn't fool it":** false on the prepared L1 model (P1-2).
   - **L5 "the missing kind":** true and engine-checked. One upside-down example fixes upside-down; controls stay the same; sideways stays wrong.
   - **L7 "can't say I don't know":** true only for this AI (P1-3).
   - **The big idea "only as good as its examples":** fair for this AI.
4. **Curriculum coverage.** Every M8 topic is covered:
   - what is a machine that learns (L1);
   - making examples (L2);
   - training it (L2-L3);
   - watching it get better (L5);
   - trying to trick it (L4, L9);
   - why it got confused (L6-L8);
   - ship day (L10).

   The shipped outcome is covered too: the child's own AI from L2, and the list of what confuses it from L8.
5. **Forward fit.** Rows 1, 3 and 5 are right. Row 2 conflates two ideas (P1-4), row 4 is right, and row 6 is weak (P2-7).

   **Missing:** "asking or testing doesn't teach it", which is the most useful bridge to Concy and M9 (in P1-4), and "some AIs can say they're not sure" (P1-3).
6. **Dropped from earlier critiques.**
   - **Reducing help, and Grade 1/Grade 2 evidence:** dropped and should not be (P1-5).
   - **Build dependencies:** a pointer is enough at learning level (P2-9).
   - **Portfolio:** it is named in L10, which is enough for learning. Its parts are in the objectives table.
   - **Versions:** "before / after Teach" carries enough for Grades 1-2 (P2-3).

## What clears it

Seven P1 edits to the outline, then the examples pass can start. The examples pass must also:
- choose L1's first visible AI answer (P1-7);
- use clear drawings only for any predict-the-name moment. `l1n-namer-between` is a near-tie across names (0.703 vs 0.686).
