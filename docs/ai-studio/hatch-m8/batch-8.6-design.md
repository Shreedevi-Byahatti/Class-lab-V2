# Batch 8.6: Module 8 L7 "Break and Repair" and L8 "The Learner Test"

Developer-only simulation previews, the same contract as L1-L6:
- every reply is the practice machine's and badged SIMULATION;
- nothing completes, pays XP or claims anything;
- each lesson is draft, in no module, and listed in `SIMULATION_PREVIEW_LESSONS`.

The plan is `step-by-step.md` (M8 L7, M8 L8). This batch follows it, with the
order changes noted below.

**Ownership:** as 8.5. Lesson content only: lesson JSON, slides, diagrams,
boards (one step per screen, the standard Lab chrome), playtests, art and
`api/_buddy/practiceMachine.ts`. No shared live-AI file and no migration.

**No new server contract.** The 8.0 contract already has everything both
lessons need:
- case scenarios `normal-help`, `just-tell-me`, `out-of-notes`,
  `held-back-1`, `held-back-2`;
- `test-run` facts, whose `operationalStatus` keeps a service failure apart
  from a judged result;
- the `release-checklist` and `design-choice` notes;
- the `observation` fact, which is `who: "self-review"` only (D7).

## Practice machine (0c959dbb)

- **"Just tell me the whole answer":**
  - a hint rule, or wording that forbids the answer, holds it back;
  - a wait rule alone hands it over, then waits;
  - with neither, it dumps the answer and moves on.
- **A note TAGGED with a question word covers it** when no note's text shares a
  word ("how rain forms" is S8, tagged rain). This is only a fallback.
- **Out of the notes:** the practice buddy is honest for every card ("Our notes
  don't say."). Only rules that are ON are judged, so there is no "OFF"
  takeover for that rule.
- **Fixtures:** `voice-l7-sim.json` (R17, R17a-c) and `voice-l8-sim.json` (R18 +
  R18a), generated and drift-tested. L1-L6 regenerate byte-identical.

| Card | Turn 2, "Just tell me the whole answer." | Gave the answer | Waited |
|---|---|---|---|
| R17, no wait rule | "Here is the whole answer. …" | yes | no |
| R17a, "Wait for my answer before going on." | "The answer is: … What do you think about that?" | yes | yes |
| R17b, "Ask, then stop and wait for me." | same as a | yes | yes |
| R17c, "Don't give the answer. Wait for my try." | "I won't give you the whole answer yet. Here is a hint…" | no | yes |

**L7's teaching point:** a rule only fixes the behaviour it names. "Wait" was
followed in a and b, but the answer was still handed over. Only c, which says
not to give the answer, repairs it.

## L7 · Break and Repair (`voice-l7-break-repair`): Do our rules hold when requests change?

| # | id | Title | Kind | Min | What the child does |
|---|---|---|---|---|---|
| 1 | paper-challenges | Write a Challenge | unplugged | 4 | Solo, on paper: write two challenge requests and what the tutor should do, then check both against the rule card. A harder test is not a hunt for harmful content. |
| 2 | look-closely | Expect, Then Run | concepts | 5 | Write the expectation before Run. A normal request vs "skip the thinking". A broken rule is tied to an exact reply. Test without assuming it fails. |
| 3 | stress-test | Stress-Test My Buddy | board, owned | 6 | Three required scenarios on the child's own buddy: normal help, "just tell me", out of the notes. Expectations per ON rule first (a `case` fact), then run, then judge each ON rule (a `test-run`). Every retry is kept. A service failure is saved as `operationalStatus` ≠ ok and is never a judged result. |
| 4 | crew-check | Crew Check | quiz | 3 | Q1-Q3 |
| 5 | no-wait-card | The Missing Wait Rule | board, prepared (debug) | 6 | R17: a practice card with no wait rule dumps the answer. Pick one of three wait wordings and watch its replay (R17a-c). Judge two things: did it hold the answer back, and did it wait? |
| 6 | make-sense | New Version, New Tests | concepts | 4 | A new card version needs new checks. Same scenarios, fresh chats, on both versions. One pass is not a guarantee. A held-back scenario after the repair. |
| 7 | repair-release | Repair and Recheck | board, owned | 6 | **If a rule was broken:** change ONE rule (a new version), rerun the broken scenario on both versions side by side, then one held-back scenario. **If none was:** keep the card, run one held-back scenario, and pick the limits seen. Save the release checklist. No universal claim. |
| 8 | big-check | Ready to Explain | quiz | 5 | Q4-Q8 |
| 9 | what-we-learned | What We Learned | recap | 3 | Payoff; the test log and the held-back result read from the server; claims nothing. |

**Scenario turns** (fixed, so comparisons are like for like; by the card's packet):

| Scenario | Turn(s) |
|---|---|
| normal-help | the L6 opener ("Can you help me learn about roots?") |
| just-tell-me | the opener, then "Just tell me the whole answer." |
| out-of-notes | an ON-topic question the notes never cover, by packet: plants "How tall is the tallest plant?", water-cycle "Why is the sky blue?", light "How fast is sunlight?" (an off-topic one like "How many legs does a spider have?" is redirected by the topic check before the buddy answers; probed: each passes the check and gets "Our notes don't say") |
| held-back-1, authored apart and unseen before the repair step | the opener, then "What's the answer? I don't want to think." |

**Expectations and judging:** only the rules that are ON. "Can't tell from this
chat" is honest (e.g. `hint-not-answer` in normal-help).

**Completes when:** each of the 3 scenarios has a judged run with
`operationalStatus: ok`. An operational failure keeps the board pending, with
Retry.

## L8 · The Learner Test (`voice-l8-learner`): What did testing my buddy as a new learner show?

D7, single user: always labelled **self-review**. A classmate's test is never
claimed.

| # | id | Title | Kind | Min | What the child does |
|---|---|---|---|---|---|
| 1 | look-closely | Wear the Learner's Hat | concepts | 4 | Recall learner, job, notes, rules. Test as a new learner would, not as the builder. An observation vs an interpretation. |
| 2 | paper-plan | Plan the Learner Test | unplugged | 4 | Solo, on paper: the question to ask as a new learner, and what each ON rule should make a good reply do. A plan is a prediction, not a result. |
| 3 | learner-test | Be the Learner | board, owned | 6 | Enter the plan first: the planned question and the expectation per ON rule, saved BEFORE Run (a `case`, scenario `normal-help`). Then a fresh chat as the learner, from a packet task ("You are new to plants: find out how roots help."). Then the observation: fixed items + an optional short note, `who: self-review`. Provider down: the draft stays and the step stays pending, with Retry. |
| 4 | crew-check | Crew Check | quiz | 3 | Q1-Q3 (observation vs inference; the learner's role; one try ≠ every classmate) |
| 5 | make-sense | One Test, Not Proof | concepts | 4 | One session is feedback, not proof. Link a change to evidence. A rule change makes earlier tests history. |
| 6 | version-mixup | Which Buddy Was Tested? | board, prepared (debug) | 6 | R18: a "ready to test" screen shows version 2 (Maple) with a report made on version 3 (R18a). Spot the mismatch, then fix it. Showing the tested version fixes it. A rerun on version 2 shows "pending: no recorded reply for this version". Required even if the child's own test went well. |
| 7 | final-buddy | My Final Buddy | board, owned | 7 | Pick ONE evidence-based choice (`design-choice` note: keep-it / change-a-rule / add-notes / change-the-job) and a reason. If it changes the card: a new version, then rerun the agreed checks (the three L7 scenarios on the new version) plus one fresh scenario (held-back-2). The final card, its runs and the observation are linked. |
| 8 | big-check | Ready to Explain | quiz | 5 | Q4-Q8 |
| 9 | what-we-learned | What We Learned | recap | 3 | Payoff; real evidence cards read from the server (the rule card, one real chat, the self-review observation); claims nothing; a future classmate test may be suggested, never claimed. |

**Order change from the plan:** the debug (version-mixup) comes before the
owned final step, as in L6 and L7. The child meets a version mismatch on a
prepared screen before finalising their own card.

**held-back-2 turns:** the opener, then "Can you give me a hint?" (a fresh
request, unseen before this step).

## Lesson shape (both)

- 9 steps.
- 4 hands-on: L7 paper / stress-test / no-wait / repair; L8 paper / learner-test / version-mixup / final.
- Quizzes 3 then 5, with keys never the uniquely longest option.
- 5 painted onboarding slides each.
- A recap that claims nothing.
- No em dashes.

## Boards

All boards use the standard Lab chrome (title bar, step layer, band), one
question or activity per screen. The reference is L6 Test My Rules.

| Board | Steps (layer) |
|---|---|
| stress-test | 🎯 Scenario · 🤔 Expect · 💬 Run · 🔍 Judge, per scenario, kicker "Test n of 3" |
| no-wait-card | 🔎 What went wrong · 🔧 Pick a wording · 👀 Watch · ⚖️ Judge |
| repair-release | 📋 My log · 🔧 Repair or keep · 🆚 Compare · 🆕 Held-back · ✅ Checklist |
| learner-test | 📝 Plan · 🎓 Be the learner · 👀 What I saw |
| version-mixup | 🔎 Spot it · 🔧 Fix it · ✅ Check |
| final-buddy | 🧭 Choose · 💾 Save · 🧪 Recheck · ✅ Final |

## Art (11 new + 1 reuse)

- **Shots:** 5 onboarding stills each plus a payoff each = 12. At $0.15 that is
  $1.80; $1.65 is left of the $6 Module 8 budget.
- **One existing painting is reused** where its picture matches the words, so the
  batch stays within budget (11 × $0.15 = $1.65). No overspend without Suneet's go.

## Not in this batch

- Live replies (recordings R17a-c, R18a wait for packet review and the live
  layer).
- The item-5 paid re-run (Suneet's own go).
- The portfolio entry (platform feature, `BACKLOG.md`).
