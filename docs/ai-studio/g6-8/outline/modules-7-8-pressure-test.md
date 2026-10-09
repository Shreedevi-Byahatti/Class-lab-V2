# Modules 7–8 · Pressure tests (v2)

2026-10-09. These are the author's own reviews against the documents and the code; they are not independent. v1 ran three passes. v2 adds a fourth after the Codex review, plus a per-lesson quiz review.

**Evidence status:**
- **Done:** runtime probes only (`runtime-probes-2026-10-09.md`).
- **Not done:** browser play, child testing and classroom testing.

**Lenses:**
- **L** — learner;
- **T** — teacher;
- **D** — learning designer;
- **S** — subject expert;
- **I** — interaction designer;
- **A** — story and art;
- **P** — parent;
- **X** — sceptical tester.

## Passes 1–3 (v1, summarised; their changes stand unless superseded below)

**Pass 1 · Coverage, progression and accuracy:**
- Python `await` is a prerequisite gap; it is now taught in M7 L1.
- Prompts now come before structure.
- Tools are split across L5 and L6.
- The M8 L3/L8 duplication is resolved.
- Test versions are separated.
- A fresh launch set was added.
- The AI judge is framed as "another opinion".

**Pass 2 · Teaching, story and load:**
- The quiz structure costs about 18 minutes per lesson; folds were made.
- Starter files and scaffolds were added.
- The stakes now vary across characters.
- Mission cards are coded.
- Every lesson has a recap with a parent line.

**Pass 3 · Interactions and evidence:**
- Mode labels.
- The card contract.
- Attempts and first-try recorded on judgments.
- Gates tied to versions.
- Replay isolation.
- CON labels.
- Length lint.

## Pass 4 · After the Codex review: what I had missed, by lens

| # | Lens | What I had missed (Codex #) | Change in v2 |
|---|---|---|---|
| 4.1 | S | Claimed that a code check *prevents* answer leakage (01) | Exact vs semantic is taught; the leak check is a literal check plus a hold for review; counterexamples added; quizzes and parent lines fixed |
| 4.2 | S, X | Retry simulation: wrong example numbers; "same seed" taken as pairing (02) | A precise model; expected 0.8019; a pre-generated paired table; extra calls 3.1; gate = matches the reference |
| 4.3 | S, D | Overlapping ranges used as an answer key (03) | Gate removed; per-case, regressions, severity; "observed in these runs" |
| 4.4 | S | Fresh set reused after the fix but still called independent (04) | Independent result tied to its version; reruns labelled regression; the note states that no independent post-fix evaluation was done |
| 4.5 | S, D | Learner marks treated as the reference (05) | Rubric with source; "uncertain" allowed; reviewed reference v1; "agreement" wording |
| 4.6 | I, D | The not-covered verdict required a sentence (06) | A separate route: missing words plus "read every sentence"; worked examples |
| 4.7 | D, P | Feature assumed to beat a non-AI alternative (07) | Reviewed-explanation baseline; three cases; a real explain policy |
| 4.8 | X, L | Recordings implied as answering learner-authored inputs (08) | An agency row for every AI activity; "planned, pending live"; prepared ladder and pairs labelled; pre-call check only in REC |
| 4.9 | P, X | Recorded completion read as meeting the curriculum outcome (09) | Three completion levels; live and adoption milestones on the plan |
| 4.10 | L, X | Paths that require a failure (10) | Own defect or a labelled planted practice fault; "no issue" is valid; recaps say which |
| 4.11 | X | Score without coverage (11) | Planned / run / unavailable everywhere |
| 4.12 | X, S | Cache keyed by id (12) | A request fingerprint plus per-mode namespaces; edit-same-id test |
| 4.13 | I, X | Late replies (13) | Request ids; a policy for the 5 late cases; offer, don't replace; Hide is final |
| 4.14 | T | No teacher workflow (14) | Submitted → reviewed; a teacher-only room view; shared-screen fallback for the slice |
| 4.15 | S | Runtime claims unproved (15) | Probes run; copy corrected; L6 step 6 blocked until the API exists |
| 4.16 | D, L | Joke distractors and ambiguous keys (16) | All 154 reread; §5 lists the changes |
| 4.17 | A | Story only at the ends (17) | A story turn inside every lesson (15 new, 5 reused scenes); a 3-image sample first |
| 4.18 | P | Parent claims contradicted valid paths (18) | Composed from evidence |
| 4.19 | T | Pacing assumed from the totals (19) | Provided vs writes marked on every step; busiest steps reduced; teacher rehearsal before pilots |
| 4.20 | P, T | First use counted as adoption (20) | Product user / player / classroom substitute; pending plus a follow-up |

**Why I missed these in v1.** I checked structure (totals, beats, lint) and the explicit rules, but did not test my own claims against the edge cases they create:
- the same seed;
- the same id;
- a late reply;
- a "not covered" verdict with no sentence to cite;
- a run where nothing fails.

**The authoring lesson,** proposed as guide items 4–14: for every claim a step makes, ask "what input makes this claim false?"

## Pass 4 continued · Spot-checks on v2 itself

| Check | Result |
|---|---|
| Minutes per lesson | 45 in 19 lessons (script); M7 L1 summed by hand from the spec (its table format isn't parsed) |
| Beats per step | ≤5 everywhere (script) |
| Length giveaways | None above 35% (script; a warning only) |
| Joke-distractor search (regex list) | None found after the last fixes |
| M7 L1 spec times | 3+8+6+5+3+8+5+4+3 = 45, after fixing a 44-minute slip found by the script |
| Every story turn has an image plan row | Assets §2 covers all 20 |
| Every learner-authored experiment has a live/pending rule | M7 L1–L3, L5, L7, L9; M8 L1–L2, L4, L6 rows checked |

## 5. Quiz review record (154 questions)

Every question was reread for:
- a plausible misconception in each distractor;
- one defensible key;
- stated constraints;
- feedback that teaches.

**Changes (beyond the length rebalancing):**

| Lesson | Q | Problem | Change |
|---|---|---|---|
| M7 L1 | F3 | Example claim was neutral | Now a plausibly true but uncovered claim (night CO₂) |
| M7 L1 | F5 | "A check" was unqualified | Feedback names who checks (a person or code, against the source) |
| M7 L2 | M2 | "Prompts can't contain numbers" (joke) | "Prompts are hidden from your code" |
| M7 L2 | F4 | "Your guesses were all useless" (straw man) | "Guessing first was a waste of time" |
| M7 L2 | F5 | "Python needs a comment" (joke) | "The reason stops the code running it" |
| M7 L3 | M3 | Ambiguous: the rule might never have been sent | Stem states the rule was printed |
| M7 L3 | F3 | "The AI was tired" | "The AI ignores long prompts completely" |
| M7 L3 | F5 | Key claimed code "enforces" no-answer | Key: "Hold hints containing the exact word"; feedback names the limits |
| M7 L4 | F3 | "Only on Tuesdays" | "When the reply is very long" |
| M7 L5 | M3 | "Your recipe database password" | "Access to every recipe online" |
| M7 L5 | F1 | Attributed the change to the notes from one run | Key: "Supported this time, with the notes"; feedback mentions variation |
| M7 L6 | F1 | "The AI disliked the notes" | "The tool ran before the AI asked" |
| M7 L7 | F2 | 729 → 891 example; seed-only pairing | Rewritten around the paired table |
| M7 L7 | F4 | (new) | The cost of a retry (0.1 calls per trial) |
| M7 L8 | M3 | Unlock-door key was arguable | Delivery-locker scenario with the need stated; feedback covers not offering the tool |
| M7 L8 | F4 | "The AI will get upset" | "The safe set will get too long" |
| M7 L9 | F4 | Overclaimed the scorecard check | Asks what an exact name check guarantees |
| M7 L10 | M1–M3 | (new) | User types, self-report, pending adoption |
| M7 L10 | F5 | Prompt-rule key | A literal check plus a person |
| M8 L1 | F1–F2 | Predetermined winner | Baseline questions (a reviewed explanation per option; new weekly questions) |
| M8 L2 | F1 | `[object Promise]` feedback was wrong for JS | "The request ran but wasn't awaited" (J1) |
| M8 L2 | F2 | "Kindness can't be written down" | "The voice setting was lost" |
| M8 L2 | F5 | Emoji / long-reply straw men | "Repeat the question back" / "Praise first" |
| M8 L3 | F4 | Generic state question | Hide followed by a late reply |
| M8 L3 | F5 | "Force a re-ask forever" | "Re-ask automatically until it's better" |
| M8 L4 | F4 | Score without coverage | A coverage-record question |
| M8 L5 | M2, F1, F2 | Learner treated as the reference | Rubric and source review |
| M8 L6 | F1 | Overlap rule as the key | "Higher here, but not shown better" |
| M8 L6 | F4 | (new) | Severity of a regression |
| M8 L7 | F1, F4 | Id-only cache key | Fingerprint questions |
| M8 L8 | M2 | "Hide all errors forever" | "Stop the AI making mistakes" |
| M8 L8 | M3 | "A spinning wheel forever" | "Keep retrying until it connects" |
| M8 L8 | F3–F4 | Late reply replaced content | Offer it; ignore stale replies |
| M8 L9 | M1 | "The range shows what players can expect" | "The best run hides the variation seen" |
| M8 L10 | M1–M3, F3 | Fresh set treated as still independent | The independent-vs-regression questions |

**Still recommended:** an independent human review of all quizzes before build. The author's rereading is not certification.

## What remains uncertain

- **Pacing** with real children.
- **Live surprise rates** (D13).
- **The worker runtime's stderr and request count** (D14).
- **The web bridge** (D5): it gets a go/no-go at Phase 1c.
- **How the art renders** on the real canvas.
- **Teachers running unplugged steps** 1:1.
- **Whether a teacher-run adoption mode is feasible** (D15).

## Decisions that need your input

1. **Excerpt v0.1:** who is the subject reviewer?
2. **Recording batch 1:** approve it (5 calls, limit 7, about US$0.001), and say how the key is provided.
3. **Art sample:** approve the three briefs and how they are generated.
4. **Class cadence:** this decides whether M7 L10 can include a week of adoption, or schedules a follow-up.
5. **Pilots:** who arranges them, and when (after Phase 3).
6. **Capstone quiz exception:** standard by default; approve or reject the variant.
7. **Teacher-run mode for adoption (D15):** do you want a teacher to be able to run a learner's agent to make a real quiz? This is new product scope.
8. **Applying the guide updates:** in Codex's checkout once it is settled, or should Codex apply them?

## Recommendation

**Build M7 L1 first** (spec ready), and **prove the M8 web bridge in a small spike in parallel** (Phase 1c), before relying on it anywhere.

**Why M7 L1:** it exercises most of the new contracts once:
- recorded vs live honesty;
- three evidence routes;
- the Check Log;
- composed recaps;
- the teacher view;
- runtime-dependent debugging;
- story turns;
- and it needs no live AI to be honest.

**Why the bridge spike:** it is the largest unproven dependency, and every M8 lesson rests on it.
