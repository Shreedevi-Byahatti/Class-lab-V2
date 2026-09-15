# Two Plans, One Choice: response to the content team's review (2026-09)

Source: `Two_Plans__One_Choice_Review.docx` (50 findings: 12 Major, 34 Minor,
4 no-issue). This ledger maps every finding to what changed, what was done
differently, and what was declined, with the reason. Screen numbers follow the
review's order.

**Read this first.** The review's most repeated Major finding, "the graph is
not square-scaled", was half right. The four interactive boards already used
one pixel-per-unit scale on both axes (`linearEngine.ts`, `TRIANGLE_WINDOW` and
`CONTROL_WINDOW` have `xScale === yScale`). What made them READ as
rectangles was the grid: it drew a line every 1 month across and every 4 to 5
dollars up, so every cell looked like a tall box. The rate board was the one
genuinely unequal window. Both are fixed: every window is now equal-axis and
the grid draws unit cells on both axes, so a month and a dollar are visibly
the same length on every board and every equal-axis slide figure.

## What changed, by review screen

| # | Screen | Severity | Outcome |
|---|---|---|---|
| 1 | Learning objectives | Minor | **Done.** The six objectives use the review's wording (lesson `outcomes.skills`, onboarding chips, report card), with two readability additions: "the y-intercept" and "over time". |
| 2 | "not the maths person" | Minor | **Done.** "She needs help with the maths. You can figure it out." |
| 3 | "starts dear" | Minor | **Done.** "cheaper and grows faster / more expensive and grows slower". |
| 4 | "In a minute you will" | Minor | **Done.** "In a minute, you will choose. Your choice is locked in, but it is never marked right or wrong. Remember it." |
| 5 | "what a line really says" | Minor | **Done.** "A rate of change. An initial value. A linear equation..." |
| 6 | Ria waiting | No issue | **Done** (the optional tweak): "By then, you justify your choice with mathematics." |
| 7 | Repeated Ria/first-phone story | Minor | **Done.** Beat removed; the lesson opens on the two-plan table. |
| 8 | Two-plan table | No issue | Kept. |
| 9 | The choice | No issue | Kept. The saved choice is still recalled at the end (its beat index moved from 2 to 1 and the recall figure follows). |
| 10 | Repeated objectives screen | Minor–Moderate | **Done.** Removed. |
| 11 | Month-0 point | No issue | Kept. |
| 12 | Rate board | Major | **Done.** Square grid. The table fills through month 6 in step with the taps. A month-6 prediction is asked after three taps. The child must NAME the rate (+$2 per month, with a diagnostic nudge on a miss) before the board says it; the table hides the rate line until then. The fee phase reads "Remove the $10 starting fee. What changes?", the answers are Slope / The y-intercept / Both, the conclusion is "Changing the starting fee changes the y-intercept, not the slope" with y = 2x + 0 → y = 2x + 10 shown, and both equations are labelled on the plot. Before the rate is named, the coach never says "$2" (it reports each month's cost and "the change was the same size again"). **Different:** month 12 reads "?" until the rate is named, then the table stays on the board through the fee phase, follows the toggle, and shows "month 12, predicted by the model: $34"; it is a labelled model prediction, not an assessed step (the board already carries two prediction gates and the rate gate inside its 4-minute slot). |
| 13 | "Slope, in your hands" kinked drawing | Minor | **Done differently.** The AI desk image is replaced by a coded figure: a straight Plan A line with one rise/run triangle on a square grid. Regenerating the art would spend fal.ai credits and go through the AI gate for a decorative slide; the coded figure is exact. "yours to explore" adopted. |
| 14 | Slope explainer | Minor | **Done** for wording and units ("the slope is 2 dollars per month"), and the concept drawer's Slope entry now opens with the same conditional sentence. **Partial:** the deck renders text, not typeset fractions, so m = (change in y) ÷ (change in x) stays in words. |
| 15 | Triangle board | Major | **Done.** Square grid. Every released triangle stays on the graph as a faint outline with its ratio (2/1, 4/2, 8/4...), the numeric ratio rides next to the live triangle, "The rise ÷ run ratio stays constant at every size", the compare verdict shows "Line A: rise 1 ÷ run 1 = 1, so it rises $1 per month. Line B: rise 3 ÷ run 1 = 3, so it rises $3 per month. Since 3 > 1, Line B has the greater slope", and the win line after the comparison names Line A's and Line B's slopes (never Plan A's $2). "Line B wins" and "Height is where a line IS" are gone. The prediction gate before resizing is kept. **Different:** the triangle is free-drag (any run from 1 to 11 counts, three sizes required) rather than the fixed 2/1, 6/3, 12/6 triples; the invariance is the same and the child chooses the sizes. |
| 16 | Q: rate from the table | Minor | **Done.** Misconception-specific feedback per option. (The platform appends "One more try 💪" to every wrong answer itself, so the review's closing phrase is not authored twice.) |
| 17 | Q: why the slope stays the same | Major | **Done.** The figure was already equal-axis; it now draws unit cells. Question reworded, every option has its feedback, the reveal states "Any two points on the same line give the same slope". |
| 18 | Q: greater slope | Minor | **Done.** |
| 19 | Q: 3 months | Minor | **Done**, including the reworded question. |
| 20 | Q: gift card | Minor–Moderate | **Done.** "Do any of the weekly balances fall below $0?", the graph runs to week 10 with the (10, $0) point marked, and each option has its feedback. |
| 21 | "Watch me: when does it reach $0?" | Minor | **Done.** Converted from a narration slide into a prediction question (5 / 8 / 10 / 12 weeks) with the worked division in the reveal. |
| 22 | Where does it start? | Minor–Moderate | **Done.** Replaced by an interaction: four points sit on Plan A's line and the child taps the y-intercept; a wrong tap names that point's x. **Declined:** equal-axis cells on this panel (its subject is a single point, not a slope) and the 0–12 month range (the panel is 420 px wide; 0–6 keeps the point legible). |
| 23 | Build-the-rule success | Minor | **Done.** Precise wording plus the verification: "when x = 3, y = 2(3) + 10 = 16. That matches the table." |
| 24 | y = mx + b naming slide | Minor | **Done.** "A linear relationship can be written as y = mx + b", four bullets, verification against the table. The broad "every straight line" claim is removed from the slide and reworded in the concept drawer's Linear Relationships entry; the slide does not restate that the graph is a straight line (the bullet was cut for length). |
| 25 | Handles board (four challenges) | Major | **Done except one item.** Square grid. The handles are named "▲ m · slope" and "● b · y-intercept"; a live "m = 3 · slope / b = 10 · y-intercept" chip row sits above the table; every coach and grader line uses slope / y-intercept / shifted vertically; challenge chips read Steeper / Shift / Decreasing / Flat; the win line is "m controls the slope, the rate of change. b controls the y-intercept, the initial value. Changing one never changes the other." Challenge 3's negative value is labelled "month 12, by the model: -$8 (a negative cost is not a real bill)". Prediction before each challenge is kept. The live table on this board stops at month 3, because the line can be dragged to y = 4x + 2 and Plan B's month 4 ($18) is the protected crossing value. **Not done: replacing the handles with separate m and b sliders**, see "Open decision" below, and **not done: locking the irrelevant handle during a challenge**. Both handles stay live on purpose: the challenge opens with the child predicting which parameter does the job, and a locked handle would answer that question for them; a wrong choice is named by the grader and the ghost line shows before and after. The challenge sentences themselves ("without changing where it starts") are the storyboard's own wording and were kept. |
| 26 | "Ria texts" transition | Minor | **Done.** "First, use m and b to read a new linear relationship." |
| 27 | Read an equation cold | Minor | **Done.** Conditioned on y = mx + b form, "always" removed, variables named, plus a new quick check ("For y = 3x + 7, what are m and b?"). |
| 28 | Q: m and the table | Minor | **Done.** |
| 29 | Q: b and the parallel lines | Major | **Done** for the question, options and feedback; both lines carry their equations ("y = 2x + 10 (before)", "y = 2x + 16 (after)"). **Declined:** equal-axis cells on this figure. Parallel lines have identical slope under any linear scaling, and an equal-axis 0–32 by 0–8 window renders about 40 px wide inside a question card. |
| 30 | Q: $4 and $12 | Minor | **Done.** |
| 31 | Q: gym equation | Minor | **Done**, including the reworded question and the post-answer check. |
| 32 | Four representations intro | Minor | **Done.** |
| 33 | Matcher | Major | **Done.** The reported line was the round-1 → round-2 transition ("Proof accepted: rate $3, start $4") shown beside Ben's board; it now reads "Ana's set is proved: rate $3 per week, initial value $4. Story 2 is Ben..." A second, latent bug was found and fixed: the generic win line overwrote the round-2 numbers, so Ben's win now reads "Ben: rate of change $5 per week, initial value $2..." Graph cards now have tick labels on both axes, a grid and the unit name, all on one shared window. Clue feedback and the final takeaway use the review's wording. **Declined:** 1:1 cells on the thumbnails (a 150 × 84 px card with a 0–3 by 0–19 window would give a 15 px wide plot); consistency across cards is what the comparison needs, and every card shares the same window. |
| 34 | Two-point plot | Major | **Done.** Points are (1, 4) and (4, 10), window x 0–6 and y 0–12, equal-axis unit cells, axes labelled Months and Dollars saved on all three figures of the sequence. |
| 35 | Q: rate from two points | Major | **Done.** New question, the four misconception options, feedback per option. |
| 36 | Q: initial value | Minor | **Done.** |
| 37 | Q: write the equation | Major | **Done.** y = 2x + 2 with the three misconception distractors. |
| 38 | One line through both points | Major | **Done.** Same relationship, both points and (0, 2) marked, the verification in the caption. |
| 39 | Build intro | Minor | **Done** ("● b sets the y-intercept", "▲ m sets the slope", target equation shown). Slider wording not adopted, see 25. |
| 40 | Build board | Major | **Done except sliders.** Square grid; the target equation "Plan B is y = 4x + 2" is visible in the instruction before the match; chips read "▲ m · rate: now $2, target $4 per month" and "● b · initial value: now $10, target $2"; the match reads "Plan B matches: y = 4x + 2. Send it to Ria"; the win line reads "That is Plan B exactly: y = 4x + 2. Check: at 12 months, 4(12) + 2 = $50" (the review's "Correct. y = 4x + 2 matches Plan B" in Ria's voice). |
| 41 | Q: Plan B equation | Minor | **Done.** |
| 42 | Q: cheaper / faster | Minor | **Done.** |
| 43 | Q: 1 month / 10 months | Minor | **Done.** The two "wins both times" distractors read "is cheaper both times" (the review's own draft used "wins"; the maths audit asked for the neutral verb). |
| 44 | Q: how both are true | Minor | **Done.** The correct option is "B starts lower but grows faster, so it later costs more" (the review's 84-character option does not fit the 60-character option box the lesson eval enforces). |
| 45 | Q: what to tell Ria | Minor | **Done.** "It depends on the months: B is cheaper at first, A later" (same length limit). |
| 46 | Look back | Minor | **Done.** "At the start you chose:", the reworded question and options. **Not possible today:** a typed justification; question beats have no free-text entry. The spoken prompt is in the `say` line. |
| 47 | Final message | Minor | **Done.** "At 1 month Plan B is cheaper ($6 vs $12). At 10 months Plan A is cheaper ($30 vs $42). B starts lower (b = 2) but grows faster (m = 4)." The bridge to the next lesson lives on the cliffhanger beat. |
| 48 | Report card | Minor | **Done differently.** The report card reuses the six objectives from screen 1 with "I can" in front, so the opening promise and the closing card are the same six lines; the review's slightly different six-line list was not adopted. Framing reworded. **Deferred:** evidence-based ticks. The card ticks every skill on arrival; tying each tick to the child's quiz record is a platform feature (backlog). |
| 49 | Fast finisher | Major | **Done differently.** "y = 3x + 7 fits ALL three. Pick one: why is 3 the rate and 7 the initial value?" The caption itself states that every option fits, so the "Locked in 🔒" chip records a pick rather than marking an answer (commit questions have no right/wrong state and the chip is the platform's, not this lesson's). |
| 50 | Cliffhanger | Minor | **Done.** "Find when the two linear relationships are equal", "Find the month when Plan A cost = Plan B cost". (4, $18) is still never shown. |

## Decision: the handles stay (Suneet, 2026-09-15)

The review asks (screens 25, 39, 40) to replace the two graph handles with two
sliders, one for m and one for b. Not done, by decision.

The handles already ARE one control per parameter: ● changes only b, ▲ changes
only m, and the challenge grader locks on exactly that. What the review was
really pointing at was the language ("tilt", "start") and the missing live
values, and both are fixed: the handles are labelled m and b, the chips show
their values live, and every line of feedback is in slope / y-intercept words.

Sliders would move the child's hands off the graph. The review itself notes
that "dragging a graph handle can shift attention toward manipulating the line
rather than reasoning about m and b"; sliders shift it toward a number box
instead. The storyboard's stated goal (screen 14, "m control, b control") is met
either way. Suneet reviewed the renamed handles and decided to keep them. If the content
team later wants sliders, it is a contained change to `LinearStage.tsx` (the
drag math already lives in one place).

## Verification

- `pnpm typecheck` · `pnpm build` · `pnpm validate:lessons` (29/29) ·
  `node scripts/eval-lesson.mjs linear-plans-g8` (pass; the length limits
  forced the shortenings noted in 44, 45, 49).
- `node scripts/linear-playtest.mjs` (new): plays all five boards to their wins
  headless through the real `LinearStage`, asserting the contracts above (the
  rate is hidden until named, the fee answer is "The y-intercept", the compare
  verdict names 1 and 3, the round-2 coach line names Ana, the build win
  verifies 4(12) + 2 = 50), with a screenshot of every phase.
- `node scripts/linear-workspace-playthrough.mjs` (new): plays the WHOLE lesson,
  all 11 steps, in the real workspace page (`/projects/linear-plans-g8`):
  onboarding, every slide, every question, both hands-on panels, every board
  to its win inside the Line Lab tab, and the rail advancing each time, through
  to "Finish". Zero non-API page errors.
- Every changed slide was paged through in `preview-g8.html` and screenshotted.
- Multi-agent QA before the PR: an adversarial coverage audit of all 50 review
  entries against the shipped strings, an adversarial diff review, a
  mathematics and register audit, and a regression sweep of other lessons
  (typecheck, validate, teacher-key, eval, blip art/game/first-train checks, a
  Module 7 lesson playthrough, runtime smoke of two other lessons and the
  concept drawers). Every confirmed finding was fixed and is in this branch.

## Production compatibility (students already in the lesson)

Saved quiz answers are keyed `project::task::beatIndex` and store the picked
option's ORIGINAL index (`client/src/lib/quizProgress.ts`), and a revisited
question re-seeds from that record. So beat positions and correct-option
positions were kept identical to the shipped lesson wherever a student could
already hold an answer:

- `use-it`: the new "For y = 3x + 7, what are m and b?" check is the LAST beat
  (index 6), not the third, so the four shipped questions keep indices 2 to 5.
- `the-transfer`: the correct equation stays in option slot 3; the rate and
  initial-value questions keep their correct slots (1 and 2).
- `slope-check`: the new zero-balance question sits at index 5, which was a
  narration slide, so no student holds an answer there.
- Every other question keeps its index and its correct-option slot (audited
  against the shipped JSON, all "ok").

One unavoidable shift: `the-choice` lost its duplicate opening beat, so the
opening commit moved from index 2 to index 1. A student who committed BEFORE
this deploys will not see that choice quoted back at the end (the recall figure
renders nothing when no record exists, its existing behaviour for this lesson);
they can re-commit on the step itself, and nothing is marked. Students who
start after the deploy are unaffected. Task completion is keyed by task id and
is untouched.
