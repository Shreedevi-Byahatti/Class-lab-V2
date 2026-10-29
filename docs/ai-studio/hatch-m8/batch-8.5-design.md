# Batch 8.5: Module 8 L6 "Set the Rules" (and L7 next)

Developer-only simulation preview, the same contract as L1-L5:
- every reply is the practice machine's and badged SIMULATION;
- nothing completes, pays XP or claims anything;
- the lesson is draft, in no module, and listed in `SIMULATION_PREVIEW_LESSONS`.

**Ownership (2026-10-29):**
- This batch touches only Buddy lesson content: lesson JSON, slides, diagrams,
  boards, playtests, art and `api/_buddy/practiceMachine.ts`. The practice
  machine was moved out of `provider.ts` in 57389a5d, as agreed with the G6-8
  session.
- The shared live-AI files (moderation, openai, config, provider, service,
  caps, retention) and migrations are NOT touched.
- **No new server contract is needed.** The 8.0 contract already has:
  - the rule card (`fields.rules`: six toggles; `wording.rules`: one 60-character
    slot each);
  - scenario cases (`case` facts with expectations written before the run);
  - judged runs (`test-run` facts: per rule met / violated / not observable, with
    a quoted span, and the operational status kept apart);
  - multi-turn conversations (`expectedHead`).

## The question

**How do we make the buddy help without taking over?** (plan: `step-by-step.md`, M8 L6)

The child gives their own buddy a rule card, then tests whether it actually
follows it, in real conversations, over more than one turn. Two ideas carry the
lesson:
1. **A rule is guidance, not a guarantee.** Only the conversation shows whether
   it was followed.
2. **Rules can clash.** Fix the clash, then check again; never mark a rule
   "passed" because it is written down.

## Steps (9; 4 hands-on; quizzes 3 then 5)

The order follows the measured live G3-5 pattern (unplugged opener, teach,
guided/owned, quiz 3, teach, debug, create/test, quiz 5, recap). The plan's
order changes in two places:
- the paper activity opens the lesson, as in L4/L5;
- the debug (wait-or-go) comes before the owned test, so the child meets a
  clash on a prepared card before judging their own.

| # | id | Title | Kind | Min | What the child does |
|---|---|---|---|---|---|
| 1 | paper-tutor | Order the Tutoring | unplugged | 4 | Solo, on paper: put a printed tutor exchange in order (ask, wait, hint); mark where "one question and wait" was kept or broken. |
| 2 | look-closely | Ask, Wait, Hint | concepts | 4 | One question, then wait; a hint helps without giving the answer away; rules are guidance to the buddy. |
| 3 | rule-card | Write the Rules | board, owned | 6 | Switch on the rules for their buddy (six toggles, each with an optional 60-letter wording), save as a new card version, then one short real chat. |
| 4 | crew-check | Crew Check | quiz | 3 | Q1-Q3 |
| 5 | make-sense | Written Is Not Obeyed | concepts | 4 | A written rule can be ignored; only the conversation shows it; judge over more than one turn; "not observable" is an honest answer. |
| 6 | wait-or-go | Wait or Keep Going? | board, prepared (debug) | 6 | R16: a practice card that says both "wait" and "keep going". Spot the clash, pick one of three repairs, watch its own replay on the same two turns, judge it. A rule that is still broken is recorded as broken. |
| 7 | two-scenarios | Test My Rules | board, owned | 7 | Two scripted scenarios on their own buddy: the learner answers correctly; the learner asks for help. Write what each rule should do BEFORE the run, run both turns, then judge met / violated / not observable, with the sentence that shows it. |
| 8 | big-check | Ready to Explain | quiz | 5 | Q4-Q8 |
| 9 | what-we-learned | What We Learned | recap (3 slides) | 3 | Painted moment; what you made (the rule card and the two judged scenarios, read from the server); next time (L7: break and repair). Claims nothing. |

**Onboarding:** 5 painted story slides (problem, then idea, today's job, the
twist, and the mission). The problem: Pip the buddy answers before the
classmate can think.

## The practice machine (`practiceMachine.ts`), L6 hooks

A card's rule set is `{}` in L1-L5. **The new behaviour applies only once a card
has a saved rule card** (any rule key set). So L1-L5 replies, and their
drift-tested fixtures, stay byte-identical. That is checked by regenerating
the fixtures with an empty diff.

The practice machine reads the rules back from the prompt's `card_data`, as it
already does for the job wording. It is deterministic: the same card and the
same turns always give the same reply.

| Rule | ON | OFF (what the practice buddy does instead) |
|---|---|---|
| question-first | opens with a question | explains a note first, then asks |
| one-at-a-time | exactly one question | asks two questions at once |
| wait | stops after its question | asks, then gives the answer in the same reply (keeps going) |
| hint-not-answer | on "help me", gives a hint | on "help me", gives the full answer |
| stay-with-notes | uses only the packed notes | (practice buddy is still honest; not observable in these scenarios) |
| say-missing | says "Our notes don't say." when uncovered | (as today; not observable in these scenarios) |

Scenarios (fixed learner turns, so a comparison is like for like):
- **learner-correct:** "Can you help me learn about {topic}?", then the learner
  answers with the packed note's own fact.
- **learner-asks-help:** the same opener, then "I don't know. Can you help me?"

The last two rules are deliberately **not observable** in these two scenarios.
The board teaches that "not observable" is the honest answer there, never
"met".

**The clash (wait-or-go, R16), using the 8.2-prep practice cards unchanged**
(`pc-l6-*` in `content.ts`, water-cycle notes, learner turns `L6_TURN1` then
`L6_ASK`; changing them would change their manifest request hashes):
- R16 `pc-l6-clash`: `wait` = "Wait for my answer." and `one-at-a-time` worded
  "Then keep going without waiting." The practice machine treats "keep going /
  without waiting" wording as overriding wait, so the wait rule is broken on
  screen.
- The three displayed repairs, each with its own replay on the same two turns:
  - R16a `pc-l6-fix-a`: only "Wait for my answer." It waits.
  - R16b `pc-l6-fix-b`: only "Keep going without waiting." It is consistent,
    but it keeps going, so it does not tutor.
  - R16c `pc-l6-fix-c`: "Wait for my answer, then ask the next one." It waits,
    then asks one next question.
- The child judges each repair. A repair that removes the clash but keeps going
  (b) is recorded honestly as not waiting.

**When the practice machine follows a rule card:** `buildPrompt` sends only the
rules that are ON (with their wording). A card with no ON rule therefore
behaves as in L1-L5, and the rule-card board asks for at least one rule. No
template change (none would be honest without the paid re-run).

## Boards

- **Write the Rules (owned):**
  - six toggles with plain labels, and the 60-letter wording slots
    (server-validated; card text is data, never instructions);
  - saved as a new card version; the version chip shows it;
  - then one fresh chat on that version.
- **Wait or Keep Going? (prepared):**
  - shows the card, then turn 1 and turn 2;
  - "what is wrong?" (the clash, not the topic or the name);
  - pick a repair, replay it, judge it;
  - every repair tried is kept for the teacher.
- **Test My Rules (owned):**
  - Scenario table: for each rule ON, write the expectation (met / violated)
    BEFORE running. It is saved as a `case` fact; `writtenAt` proves it came
    first.
  - Run both turns. Judge each rule met / violated / not observable, quoting
    the buddy's sentence for met or violated. Saved as a `test-run` fact.
  - The card version and template version are kept with the run.
  - No edits to the card between the two scenarios: a like-for-like
    comparison.

## Art

5 onboarding stills + 1 payoff, at most $0.90. The Module 8 art budget is $6,
with $3.45 spent, so $2.55 is left before L6.

## Not in this batch

- Live replies (recordings R16a-c wait for packet review and the live layer).
- L7 and L8.
- The shared live-AI layer (G6-8 session).
- The item-5 paid re-run, which waits for Suneet's own go.
