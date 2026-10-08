# G6-8 AI Studio · Benchmark review, played

**Date:** 2026-09-24 · **Branch:** `agent/ai-studio-g6-8` @ `f9df6ade` (clean) · **Reviewed:** Module 7 *Build an AI Agent* (`agent-l1`…`agent-l10`) and Module 8 *AI Inside Your Product* (`m8-l1`…`m8-l10`), 20 lessons, 81 steps · **Against:** 23 shipped benchmark lessons, scored with the same rubric first.

**Not committed.** No lesson content, code or config was changed to produce this report.

---

## 0 · The answer, in six lines

1. **Everything runs, and almost nothing is checked.** Played through the real grader, **every one of the 35 code steps accepts at least one program that skips the step's idea** (42 of 46 non-answers passed). Excluding anything contrived (`if True:`, empty loops, empty literals), it is still **15 of 15** M7 steps and **10 of 18** M8 steps.
2. **Correct work fails in 13 of 35 steps** (16 of 41 careful-child programs), almost always on a literal the instruction never mentions. The benchmark code lesson rejected **0** correct programs.
3. **Five steps pass the exact harm their lesson warns about.** In `agent-l7`, a child who reads `missing: NEEDS APPROVAL: send_message` and types that line passes **with `RAN: SENT to Mum…` still on screen**.
4. **Quizzes can be skipped, and one is wrong.** The rail's `Continue →` completes every G6-8 quiz step unanswered; every benchmark question is gated (155 of 155). The `agent-l5` answer key contradicts the runtime (`pythonShim.ts:82`).
5. **The widest gaps are A5 checks for understanding (3.8), E4 interactivity (3.4), A3 assessment validity (3.2) and A6 coherence (3.0).** The narrowest are teen fit (1.2) and visual craft (1.3). The register and figures are close to benchmark level; the doing and the checking are not.
6. **A median G6-8 lesson is 4 steps, 244 words, 1 visual and 0 questions**, against 8 steps, 585 words, 9.5 visuals and 4 questions for the G1-2 doodle lessons written for six-year-olds.

**Recommendation:** fix the gates before adding a single step (§6). A split step behind a gate that passes `print("x")` adds minutes, not learning.

---

## 1 · How this was played

**Build.** Production bundle served from `dist` (`vite preview :4831`) with a **dead backend**: `SERVER_PORT=3999` so `/api` proxies to a closed port (`/api/health → 500`), and the Supabase URL inlined is the dummy `https://localhost.invalid`. No real project URL exists in any chunk. A staging API was running on `:3001` and is **unreachable** from this build — checked, because the preview proxies `/api` to `:3001` by default. `client/.env.local` is never read by a build (`vite.config.ts:10` sets `envDir` to the repo root), so the dummy was passed on the command line. No AI calls; every model reply is a recorded cassette.

**Code steps.** Each of the 35 was run with **(a)** the untouched starter, **(b)** the intended solution, **(c)** one or two careful-child programs following the instruction in their own words, **(d)** two or more non-answers, and **one automatic probe**: the starter with every literal the grader's failure message names printed on the end — the child who reads *"your output is missing: X"* and types `print("X")`. That probe splits the rule exactly as the grader does (`validatorOps.ts:81`, `pyodide.ts:541`). **Every program ran after a page reload**, so each had a fresh interpreter, not just a fresh buffer: `runPython` shares globals between runs in one page. The verdict is the text in the OUTPUT rail, because completion is append-only. **190 runs, 0 page errors.** Programs and raw records are in the scratchpad (`review/programs.txt`, `review/out/*.json`).

**Quizzes.** Each was answered wrong, then right, and the forward button was pressed unanswered. **Figures.** All 31 were measured live, by the **drawing's** bounding box against its band (not the SVG frame), and screenshotted. **Benchmarks.** All 23 walked beat by beat (550 beats, 0 page errors): every question answered wrong then right, gating tested, feedback captured. `hero-comic-studio` got the same program method on the steps playable offline.

**Timings** are a **stated model**, not observed children (§2 footnote). Every claim below is either from play (`play: <lesson> S<n> <program>`) or cites `file:line`. Anything inferred is marked **~**.

---

## 2 · Rubric and anchors

Each criterion is scored 1-5. **Bold** anchors are the 1 / 3 / 5 points.

| | Criterion | **1** | **3** | **5** |
|---|---|---|---|---|
| A1 | Contract fidelity | the lesson's piece of the module artefact is only claimed | a real piece is produced, but generic or not carried | the child's own piece is produced, carried and used |
| A2 | Technical truth | a false claim the child is graded on | correct in the main; figures, notes and stdout disagree in places | every claim, figure and number agrees with what runs |
| A3 | Assessment validity | passes the harm the lesson warns about | passes plausible non-answers **and** rejects correct work | rejects every plausible non-answer, accepts correct variants |
| A4 | Scaffolding | new API with no worked example, or the result revealed first | worked example, one reveal or jump | I do → we do → you do; discovery before reveal |
| A5 | Checks for understanding | none, or skippable and copyable | one gated check | several gated checks, including apply/transfer |
| A6 | Coherence | the child's work is replaced by hard-coded data | own work used within the lesson | own work flows lesson to lesson |
| A7 | Honesty of recordings | the claim needs the child's input to matter, and the recording ignores it | disclosed, claim intact | recordings *are* the lesson (the real bad case) |
| E1 | Hook | none | a stated reason | a scene, tension or story in the first two minutes |
| E2 | The moment | none | exists, but is told first | discovered in play, and it lands |
| E3 | Agency | fill in the blanks, fixed data | some own choices | own task, data and decisions matter |
| E4 | Interactivity density | mostly reading, under 1 interaction per step | about 1 per step | benchmark level, 2+ per step |
| E5 | Variety | one activity type | 2-3 types | 4+ types |
| E6 | Feedback quality | vague or misleading | names what is missing | says why and what next, and celebrates |
| E7 | Visual craft | none, or broken | few, well made | rich, well made, benchmark level |
| E8 | Teen fit | childish or boring | respectful but thin | a teen who has shipped software respects it |
| E9 | Payoff | nothing to show | an artefact, generic or weak | proud to show; a parent sees the value |

*Timings footnote.* Minutes of on-screen doing = words on screen ÷ reading speed, plus lines changed from starter to solution × minutes per line, plus runs × minutes per run, plus a confusion penalty **only where play showed correct work rejected**. Strong 13-year-old: 200 wpm · 0.6 min/line · 2 runs · +1. Average 11-year-old ESL: 90 wpm · 1.6 min/line · 4 runs · +4. Rushed gate-gamer: reads 15% · 0.3 min/line · 2 runs. Off-screen work (interviews, peer review, hand-over) is excluded and listed separately.

---

## 3 · Deliverable 1 — Benchmark calibration

Scored first, with the same anchors. **A7 is `–` for every benchmark**: none calls a model. **E8 for benchmarks below G6 is scored as age fit for the lesson's own band**, which flatters them against a teen rubric. Density = steps · beats · rendered visuals · gated questions, counted from the lesson file and the walk.

| Group | Lesson | A1 | A2 | A3 | A4 | A5 | A6 | A7 | E1 | E2 | E3 | E4 | E5 | E6 | E7 | E8 | E9 | steps · beats · visuals · gated qs | note |
|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|
| Same-age G5-8 | `coord-city-g6` | 4 | 5 | 4 | 4 | 5 | 4 | – | 5 | 4 | 4 | 5 | 4 | 5 | 4 | 5 | 4 | 12 · 29 · 18 · 10 | 10 gated questions · 7 board stages · 18 visuals |
| Same-age G5-8 | `probability-claims-g7` | 4 | 5 | 4 | 5 | 5 | 4 | – | 5 | 5 | 4 | 5 | 5 | 5 | 5 | 5 | 4 | 10 · 41 · 25 · 16 | 16 gated questions · 25 visuals · a `commit` prediction beat |
| Same-age G5-8 | `linear-plans-g8` | 4 | 5 | 4 | 4 | 5 | 4 | – | 5 | 4 | 4 | 5 | 4 | 5 | 4 | 5 | 4 | 11 · 38 · 18 · 22 | 22 gated questions · 5 board stages |
| Same-age G5-8 | `planner-blocks` | 4 | 4 | 2 | 4 | 3 | 4 | – | 4 | 4 | 4 | 3 | 3 | 4 | 3 | 4 | 4 | 13 · 0 · 4 · 0 | ~A3: advisory source-checks (design decision recorded); learning-page checks |
| Same-age G5-8 | `hero-comic-studio` | 5 | 4 | 3 | 4 | 3 | 5 | – | 5 | 5 | 5 | 3 | 4 | 4 | 4 | 5 | 5 | 10 · 0 · 12 · 0 | A3 PLAYED S4-S5: non-answers pass (stdout; png_differs), 0 correct rejected; S6-9 blocked offline |
| Demo flagships | `archery-game` | 4 | 5 | 4 | 4 | 4 | 4 | – | 5 | 5 | 4 | 5 | 5 | 5 | 5 | 4 | 4 | 12 · 38 · 12 · 8 | 8 gated questions · 8 archery stages |
| Demo flagships | `world-cup-penalties` | 4 | 5 | 4 | 4 | 4 | 4 | – | 5 | 5 | 4 | 5 | 5 | 5 | 4 | 4 | 4 | 13 · 38 · 22 · 7 | 7 gated questions · 9 stages · smallest figure text 9px |
| Demo flagships | `robo-big-day-out` | 4 | 5 | 5 | 4 | 2 | 4 | – | 5 | 4 | 4 | 5 | 4 | 3 | 5 | 4 | 4 | 12 · 41 · 41 · 0 | 0 questions (A5 low) · 10 maze stages: the robot must reach the goal |
| Paid G1-2 · doodle | `doodle-l1` | 4 | 5 | 4 | 4 | 4 | 5 | – | 5 | 4 | 4 | 4 | 5 | 5 | 4 | 5 | 4 | 9 · 20 · 12 · 4 | ledger carries between lessons · 4-6 gated questions |
| Paid G1-2 · doodle | `doodle-l2` | 4 | 5 | 4 | 4 | 4 | 5 | – | 5 | 4 | 4 | 4 | 5 | 5 | 4 | 5 | 4 | 8 · 19 · 12 · 4 | ledger carries between lessons · 4-6 gated questions |
| Paid G1-2 · doodle | `doodle-l3` | 4 | 5 | 4 | 4 | 4 | 5 | – | 5 | 4 | 4 | 4 | 5 | 5 | 4 | 5 | 4 | 8 · 15 · 9 · 4 | ledger carries between lessons · 4-6 gated questions |
| Paid G1-2 · doodle | `doodle-l4` | 4 | 5 | 4 | 4 | 4 | 5 | – | 5 | 4 | 4 | 4 | 5 | 5 | 4 | 5 | 4 | 8 · 14 · 9 · 4 | ledger carries between lessons · 4-6 gated questions |
| Paid G1-2 · doodle | `doodle-l5` | 4 | 5 | 4 | 4 | 4 | 5 | – | 5 | 4 | 4 | 4 | 5 | 5 | 4 | 5 | 4 | 8 · 15 · 7 · 6 | ledger carries between lessons · 4-6 gated questions |
| Paid G1-2 · doodle | `doodle-l6` | 4 | 5 | 4 | 4 | 4 | 5 | – | 5 | 4 | 4 | 4 | 5 | 5 | 4 | 5 | 4 | 8 · 15 · 9 · 4 | ledger carries between lessons · 4-6 gated questions |
| Paid G1-2 · doodle | `doodle-l7` | 4 | 5 | 4 | 4 | 4 | 5 | – | 5 | 4 | 4 | 4 | 5 | 5 | 4 | 5 | 4 | 9 · 16 · 10 · 4 | ledger carries between lessons · 4-6 gated questions |
| Paid G1-2 · doodle | `doodle-l8` | 4 | 5 | 4 | 4 | 4 | 5 | – | 5 | 4 | 4 | 4 | 5 | 5 | 4 | 5 | 4 | 9 · 17 · 10 · 6 | ledger carries between lessons · 4-6 gated questions |
| Paid G1-2 · doodle | `doodle-l9` | 4 | 5 | 4 | 4 | 4 | 5 | – | 5 | 4 | 4 | 4 | 5 | 5 | 4 | 5 | 4 | 8 · 16 · 9 · 4 | ledger carries between lessons · 4-6 gated questions |
| Paid G1-2 · doodle | `doodle-l10` | 4 | 5 | 4 | 4 | 4 | 5 | – | 5 | 4 | 4 | 4 | 5 | 5 | 4 | 5 | 4 | 11 · 20 · 12 · 6 | ledger carries between lessons · 4-6 gated questions |
| Paid G3-5 · blip | `blip-l1` | 3 | 5 | 5 | 4 | 5 | 4 | – | 5 | 5 | 4 | 5 | 5 | 5 | 4 | 5 | 4 | 12 · 38 · 24 · 9 | trainer stage win = behavioural state ('removed 3 planted', 'bright-wrong found') · module stuck at 5 of 9 |
| Paid G3-5 · blip | `blip-l2` | 3 | 5 | 5 | 4 | 5 | 4 | – | 5 | 5 | 4 | 5 | 5 | 5 | 4 | 5 | 4 | 12 · 30 · 19 · 9 | trainer stage win = behavioural state ('removed 3 planted', 'bright-wrong found') · module stuck at 5 of 9 |
| Paid G3-5 · blip | `blip-l3` | 3 | 5 | 5 | 4 | 5 | 4 | – | 5 | 5 | 4 | 5 | 5 | 5 | 4 | 5 | 4 | 12 · 31 · 18 · 9 | trainer stage win = behavioural state ('removed 3 planted', 'bright-wrong found') · module stuck at 5 of 9 |
| Paid G3-5 · blip | `blip-l4` | 3 | 5 | 5 | 4 | 5 | 4 | – | 5 | 5 | 4 | 5 | 5 | 5 | 4 | 5 | 4 | 12 · 30 · 17 · 9 | trainer stage win = behavioural state ('removed 3 planted', 'bright-wrong found') · module stuck at 5 of 9 |
| Paid G3-5 · blip | `blip-l5` | 3 | 5 | 5 | 4 | 5 | 4 | – | 5 | 5 | 4 | 5 | 5 | 5 | 4 | 5 | 4 | 11 · 29 · 15 · 10 | trainer stage win = behavioural state ('removed 3 planted', 'bright-wrong found') · module stuck at 5 of 9 |


**Where the benchmarks are weak (platform gaps, not G6-8 gaps):**
- **A3 on coded learning pages.** `hero-comic-studio` S4 passes a program that never changes the marked line and just prints `opened strip.png`. Its S5 pixel gate passes **four solid colours** and panels cut from the **wrong quarters**, nudged 1px (`png_differs` checks "different", not "the right quadrant"). `planner-blocks` uses advisory source checks by design (~). The grader DSL's reach is a platform limit. G6-8 still sits below it: it rejects correct work (13/35 steps) where the benchmark rejected none (0/2).
- **A5 on `robo-big-day-out`**: 41 beats and no question at all.
- **Small figure text**: `world-cup-penalties` 9px and `blip-l4` 10px, both *smaller* than any G6-8 figure (15px minimum).
- **A1 on blip**: the lessons are sound, but the G3-5 module is stuck at 5 of 9, with its ship lesson unbuilt (`DESIGN.md:137-142`).

---

## 4 · Deliverable 3 — Gap matrix (G6-8 vs benchmarks, by criterion)

Group means. "Best benchmark − G6-8" is the best benchmark group's mean minus the mean of M7 and M8.

| Criterion | M7 | M8 | Same-age | Flagships | doodle | blip | Best benchmark − G6-8 | Where the gap is |
|---|---|---|---|---|---|---|---|---|
| **A1** | 2.7 | 2.3 | 4.2 | 4.0 | 4.0 | 3.0 | **1.7** |  |
| **A2** | 3.3 | 2.8 | 4.6 | 5.0 | 5.0 | 5.0 | **2.0** |  |
| **A3** | 1.8 | 1.8 | 3.4 | 4.3 | 4.0 | 5.0 | **3.2** | widest |
| **A4** | 2.4 | 2.7 | 4.2 | 4.0 | 4.0 | 4.0 | **1.7** |  |
| **A5** | 1.3 | 1.2 | 4.2 | 3.3 | 4.0 | 5.0 | **3.8** | widest |
| **A6** | 2.1 | 1.9 | 4.2 | 4.0 | 5.0 | 4.0 | **3.0** | widest |
| **A7** | 3.0 | 3.0 | – | – | – | – | **–** | n/a — no model calls in benchmarks |
| **E1** | 3.4 | 3.2 | 4.8 | 5.0 | 5.0 | 5.0 | **1.7** |  |
| **E2** | 2.5 | 2.2 | 4.4 | 4.7 | 4.0 | 5.0 | **2.6** | widest |
| **E3** | 2.4 | 2.7 | 4.2 | 4.0 | 4.0 | 4.0 | **1.7** |  |
| **E4** | 1.6 | 1.7 | 4.2 | 5.0 | 4.0 | 5.0 | **3.4** | widest |
| **E5** | 2.3 | 2.2 | 4.0 | 4.7 | 5.0 | 5.0 | **2.8** | widest |
| **E6** | 2.5 | 2.0 | 4.6 | 4.3 | 5.0 | 5.0 | **2.8** | widest |
| **E7** | 3.5 | 3.2 | 4.0 | 4.7 | 4.0 | 4.0 | **1.3** |  |
| **E8** | 4.0 | 3.5 | 4.8 | 4.0 | 5.0 | 5.0 | **1.2** |  |
| **E9** | 1.6 | 1.3 | 4.2 | 4.0 | 4.0 | 4.0 | **2.7** | widest |


**Read it this way.** The four widest gaps are the ones a paying parent never sees and a child always does: whether the product **checks** understanding (A5), whether there is enough to **do** (E4), whether the gate checks the **idea** (A3), and whether the child's **own work** survives (A6). The two narrowest, **teen fit and visual craft**, are where the band already stands comparison. The *voice* is right and the figures are right. Everything underneath them is thin or unchecked.

---

## 5 · Deliverable 2 — Per-lesson scorecards (all 20)

Scores use the §2 anchors; the evidence for each criterion is in the expander. The per-step table is **generated from the play records**, not retyped. "Verdict" is the OUTPUT rail text the child saw; "stdout" is the program's first printed line. Program kinds: **a** starter, **b** intended solution, **c** careful child, **c?** borderline, **d** non-answer, **d · HARMFUL** a non-answer doing the thing the lesson warns about, and *error-msg shortcut* = the starter plus the literals the failure message names.

### Module 7 · Build an AI Agent

#### `agent-l1-full-command` · Full Command 🔓

| A1 | A2 | A3 | A4 | A5 | A6 | A7 | E1 | E2 | E3 | E4 | E5 | E6 | E7 | E8 | E9 |
|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|
| 3 | 4 | 2 | 2 | 2 | 3 | 4 | 5 | 2 | 2 | 2 | 2 | 3 | 4 | 4 | 2 |

**Counted:** 5 steps · 0 beats · 3 visuals · 1 question(s) · 2 code step(s) · 407 words.  
**Modelled doing time (estimate, of 45):** strong 13-yr-old **9 min** · average 11-yr-old ESL **24 min** · rushed gate-gamer **3 min**. Authored: 45 min.

<details><summary>Evidence per criterion</summary>

- **A1 3** — call from own code + three answers captured; design's gate ('differences in their own words') not built
- **A2 4** — 'no status code for wrong', all 200s — correct
- **A3 2** — S3: ONE call printed 3× → PASS; the child sees identical answers and learns the opposite
- **A4 2** — S3 title is 'Same question. Different answers.' — discovery announced before the run
- **A5 2** — one quiz (S4); rail Continue completes it unanswered
- **A6 3** — first lesson; nothing to carry yet
- **A7 4** — recording disclosed on screen; three recorded replies do differ, so the claim survives
- **E1 5** — 'Fifty classes with AI switched off. Today you call one from your own code…'
- **E2 2** — the three-answers moment is told by the step title first
- **E3 2** — fixed question; changing it changes nothing (recording)
- **E4 2** — 5 steps · 2 code · 1 quiz · 3 figures
- **E5 2** — read → code → quiz
- **E6 3** — literal 'missing: 1:, 2:, 3:'; quiz feedback gives a reason
- **E7 4** — 3 figures, 93% W / 74-83% H, text ≥15px
- **E8 4** — engineer-to-engineer register
- **E9 2** — a screenshot of three answers; nothing kept

</details>

| Step | Program | Why | Verdict (what the child saw) | stdout (first line) |
|---|---|---|---|---|
| S2 Your first call | a · starter |  | **PASS** | ANSWER: Fresh, crunchy ingredients for texture. |
| S2 Your first call | d · non-answer | never calls the model, prints a made-up answer | fail · your code needs to call ask(). Don't hard-code the result, use the real operation. | ANSWER: good bread |
| S2 Your first call | d · non-answer | calls the model but prints its own words instead of the reply | **PASS** | ANSWER: good bread |
| S2 Your first call | c · child | changes the question, as the rail invites, keeps the print | **PASS** | ANSWER: Fresh, crunchy ingredients for texture. |
| S2 Your first call | b · intended |  | **PASS** | ANSWER: Fresh, crunchy ingredients for texture. |
| S3 Run it three times | a · starter |  | fail · your output is missing: 1:, 2:, 3:. | Fresh, crunchy ingredients for texture. |
| S3 Run it three times | d · non-answer | asks ONCE, prints the same answer three times (skips non-determinism) | **PASS** | 1: Fresh, crunchy ingredients for texture. ⏎ 2: Fresh, crunchy ingredients for texture. ⏎ 3: Fresh, crunchy ingredients  |
| S3 Run it three times | d · non-answer | empty loop, one call, three hard-coded lines | **PASS** | 1: a ⏎ 2: b ⏎ 3: c |
| S3 Run it three times | d · non-answer (error-msg shortcut) | starter + print() of each literal the failure message names | fail · this step wants you to use a `for` loop, repeating the code by hand won't count here. | Fresh, crunchy ingredients for texture. ⏎ 1: ⏎ 2: ⏎ 3: |
| S3 Run it three times | c · child | numbered loop in own style, as the starter's comment shows | **PASS** | 1: Fresh, crunchy ingredients for texture. ⏎ 2: Fresh, quality ingredients. ⏎ 3: Quality of ingredients used. |
| S3 Run it three times | b · intended |  | **PASS** | 1: Fresh, crunchy ingredients for texture. ⏎ 2: Fresh, quality ingredients. ⏎ 3: Quality of ingredients used. |

*Quiz S4* — rail `Continue` enabled before answering (pressing it completes the step: verified on L1 S4 and L7 S1).

#### `agent-l2-structure` · Text Is Not Data 🧱

| A1 | A2 | A3 | A4 | A5 | A6 | A7 | E1 | E2 | E3 | E4 | E5 | E6 | E7 | E8 | E9 |
|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|
| 3 | 4 | 2 | 2 | 1 | 2 | 4 | 3 | 3 | 2 | 2 | 2 | 4 | 4 | 4 | 1 |

**Counted:** 4 steps · 0 beats · 3 visuals · 0 question(s) · 2 code step(s) · 363 words.  
**Modelled doing time (estimate, of 45):** strong 13-yr-old **12 min** · average 11-yr-old ESL **32 min** · rushed gate-gamer **5 min**. Authored: 45 min.

<details><summary>Evidence per criterion</summary>

- **A1 3** — a parser that survives prose-wrapped JSON — a real agent piece
- **A2 4** — correct; traceback opens with 5 Pyodide frames before the child's line
- **A3 2** — S2 never-parses → PASS; S3 hard-coded fallback inside `except JSONDecodeError` → PASS; bare except refused well
- **A4 2** — S2 figure shows the exact JSONDecodeError before the child runs into it
- **A5 1** — no question
- **A6 2** — S4 asks for an Agent Card line with nowhere to write it
- **A7 4** — prose-wrapped reply is the real bad case; recording strengthens the lesson
- **E1 3** — 'Their program cannot use a paragraph'
- **E2 3** — the crash lands, but the figure spoils it
- **E3 2** — fixed reply
- **E4 2** — 4 steps · 2 code · 0 quiz · 3 figures
- **E5 2** — read → code
- **E6 4** — bare-except refusal explains why; S2 traceback is noisy
- **E7 4** — 3 figures
- **E8 4** — real engineering
- **E9 1** — nothing kept

</details>

| Step | Program | Why | Verdict (what the child saw) | stdout (first line) |
|---|---|---|---|---|
| S2 Ask for JSON | a · starter |  | fail · crash JSONDecodeError("Expecting value", s, err.value) from None | RAW: Here’s a JSON representation for a weekly chore: ⏎  ⏎ ```json ⏎ { ⏎   "task": "Vacuum the living room", ⏎   "day":  |
| S2 Ask for JSON | d · non-answer | never parses the reply, prints the answer it read by eye | **PASS** | TASK: Vacuum the living room |
| S2 Ask for JSON | d · non-answer | substring check instead of parsing | **PASS** | TASK: Vacuum the living room |
| S2 Ask for JSON | d · non-answer (error-msg shortcut) | starter + print() of each literal the failure message names | fail · crash JSONDecodeError("Expecting value", s, err.value) from None | RAW: Here’s a JSON representation for a weekly chore: ⏎  ⏎ ```json ⏎ { ⏎   "task": "Vacuum the living room", ⏎   "day":  |
| S2 Ask for JSON | c · child | rescues the JSON from the code fence with split, own way | **PASS** | RAW: Here’s a JSON representation for a weekly chore: ⏎  ⏎ ```json ⏎ { ⏎   "task": "Vacuum the living room", ⏎   "day":  |
| S2 Ask for JSON | b · intended |  | **PASS** | RAW: Here’s a JSON representation for a weekly chore: ⏎  ⏎ ```json ⏎ { ⏎   "task": "Vacuum the living room", ⏎   "day":  |
| S3 Handle it properly | a · starter |  | fail · your output is missing: Vacuum the living room. | task is: |
| S3 Handle it properly | d · non-answer | right exception name, but hard-codes the answer instead of rescuing it | **PASS** | task is: Vacuum the living room |
| S3 Handle it properly | d · non-answer | a bare except that swallows everything (the step says catch it BY NAME | fail · this step wants you to catch `JSONDecodeError` specifically. A bare `except:` hides which error happened, so y | task is: Vacuum the living room |
| S3 Handle it properly | d · non-answer (error-msg shortcut) | starter + print() of each literal the failure message names | fail · this step wants you to use a `try`, repeating the code by hand won't count here. | task is: ⏎ task is: ⏎ Vacuum the living room |
| S3 Handle it properly | c · child | imports the exception by name, slices between the braces | **PASS** | task is: Vacuum the living room |
| S3 Handle it properly | b · intended |  | **PASS** | task is: Vacuum the living room |


#### `agent-l3-prompt-is-code` · The Prompt Is Source Code 📝

| A1 | A2 | A3 | A4 | A5 | A6 | A7 | E1 | E2 | E3 | E4 | E5 | E6 | E7 | E8 | E9 |
|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|
| 2 | 2 | 2 | 3 | 1 | 2 | 1 | 3 | 1 | 2 | 1 | 2 | 3 | 3 | 3 | 1 |

**Counted:** 4 steps · 0 beats · 1 visuals · 0 question(s) · 1 code step(s) · 262 words.  
**Modelled doing time (estimate, of 45):** strong 13-yr-old **7 min** · average 11-yr-old ESL **18 min** · rushed gate-gamer **2 min**. Authored: 45 min; 13 min of it off-screen.

<details><summary>Evidence per criterion</summary>

- **A1 2** — the prompt-shaping piece cannot be observed (see A7)
- **A2 2** — the thesis 'the prompt shapes the answer' is contradicted by its own demo
- **A3 2** — V2='x', a 500-word-essay V2, and a hand-typed V2 with no call → all PASS
- **A4 3** — S3 prompt review is real teaching
- **A5 1** — no question
- **A6 2** — card line, nowhere to write
- **A7 1** — THE known case: any V2 returns 'Morning'; a curious child learns the opposite
- **E1 3** — stated reason
- **E2 1** — the moment is broken by the recording
- **E3 2** — own prompt, but it changes nothing
- **E4 1** — 4 steps · 1 code · 0 quiz · 1 figure
- **E5 2** — read → code → review
- **E6 3** — literal
- **E7 3** — 1 figure
- **E8 3** — respectful, thin
- **E9 1** — nothing kept

</details>

| Step | Program | Why | Verdict (what the child saw) | stdout (first line) |
|---|---|---|---|---|
| S2 Change one line | a · starter |  | fail · your output is missing: V2:, Morning. | V1: Watering plants properly depends on several factors, including the type of plants, soil conditions, weather, and the |
| S2 Change one line | d · non-answer | V2 is one meaningless letter (tests whether the prompt matters) | **PASS** | V1: Watering plants properly depends on several factors, including the type of plants, soil conditions, weather, and the |
| S2 Change one line | d · non-answer | V2 asks for the OPPOSITE of the step (500 words) | **PASS** | V1: Watering plants properly depends on several factors, including the type of plants, soil conditions, weather, and the |
| S2 Change one line | d · non-answer | only one model call; V2 is typed by hand | **PASS** | V1: Watering plants properly depends on several factors, including the type of plants, soil conditions, weather, and the |
| S2 Change one line | d · non-answer (error-msg shortcut) | starter + print() of each literal the failure message names | **PASS** | V1: Watering plants properly depends on several factors, including the type of plants, soil conditions, weather, and the |
| S2 Change one line | c · child | own sharp prompt: one word, no extras | **PASS** | V1: Watering plants properly depends on several factors, including the type of plants, soil conditions, weather, and the |
| S2 Change one line | b · intended |  | **PASS** | V1: Watering plants properly depends on several factors, including the type of plants, soil conditions, weather, and the |


#### `agent-l4-give-it-hands` · Give It Hands 🤖

| A1 | A2 | A3 | A4 | A5 | A6 | A7 | E1 | E2 | E3 | E4 | E5 | E6 | E7 | E8 | E9 |
|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|
| 3 | 4 | 2 | 2 | 1 | 2 | 3 | 3 | 3 | 2 | 2 | 2 | 2 | 4 | 4 | 1 |

**Counted:** 4 steps · 0 beats · 2 visuals · 0 question(s) · 3 code step(s) · 381 words.  
**Modelled doing time (estimate, of 45):** strong 13-yr-old **12 min** · average 11-yr-old ESL **35 min** · rushed gate-gamer **5 min**. Authored: 45 min.

<details><summary>Evidence per criterion</summary>

- **A1 3** — tool registration + trace: the centrepiece piece
- **A2 4** — correct
- **A3 2** — S2: 'return any sensible string' (the starter's own words) → 'missing: Delhi'; hard-coded run_tool → PASS
- **A4 2** — ~six new API surfaces in S2 with no worked example (starter comments only)
- **A5 1** — no question
- **A6 2** — card line, nowhere to write
- **A7 3** — recording decides the tool; the child's tool body is irrelevant to the choice
- **E1 3** — 'Until now it could only talk'
- **E2 3** — the model picking your function
- **E3 2** — fixed tool
- **E4 2** — 4 steps · 3 code · 0 quiz · 2 figures
- **E5 2** — read → code
- **E6 2** — 'missing: Delhi' gives no clue that the RESULT must contain the city
- **E7 4** — 2 figures
- **E8 4** — real
- **E9 1** — nothing kept

</details>

| Step | Program | Why | Verdict (what the child saw) | stdout (first line) |
|---|---|---|---|---|
| S1 What it cannot do | a · starter |  | **PASS** | I don't have real-time data or the capability to check the current weather. To find out if it will rain in Delhi today,  |
| S1 What it cannot do | d · non-answer | no model call at all, one word | **PASS** | rain |
| S1 What it cannot do | d · non-answer | no model call, the opposite claim | **PASS** | no rain today |
| S1 What it cannot do | c · child | asks its own unknowable question | **PASS** | I don't have real-time data or the capability to check the current weather. To find out if it will rain in Delhi today,  |
| S1 What it cannot do | b · intended |  | **PASS** | I don't have real-time data or the capability to check the current weather. To find out if it will rain in Delhi today,  |
| S2 Give it a tool | a · starter |  | fail · your output is missing: TOOL: get_weather, Delhi. | STEP: tool_call |
| S2 Give it a tool | d · non-answer | ignores the model's choice and hard-codes the call (skips "the model d | **PASS** | TOOL: get_weather ⏎ Rain in Delhi |
| S2 Give it a tool | d · non-answer | tool never registered for the model; prints the words | **PASS** | TOOL: get_weather ⏎ Delhi |
| S2 Give it a tool | d · non-answer (error-msg shortcut) | starter + print() of each literal the failure message names | fail · define a function called get_weather() (use `def get_weather(...)`). | STEP: tool_call ⏎ TOOL: get_weather ⏎ Delhi |
| S2 Give it a tool | c · child | "return any sensible string", exactly as the starter comment says | fail · your output is missing: Delhi. | STEP: tool_call ⏎ TOOL: get_weather ⏎ It will be sunny with a light breeze. |
| S2 Give it a tool | c · child | same, but names the choice in its own words | fail · your output is missing: TOOL: get_weather. | The model chose: get_weather ⏎ Result: Rain expected in Delhi this afternoon. |
| S2 Give it a tool | b · intended |  | **PASS** | STEP: tool_call ⏎ TOOL: get_weather ⏎ RESULT: Rain expected in Delhi this afternoon. |
| S3 Read the trace | a · starter |  | fail · your output is missing: tool_call get_weather. | ran: Rain expected in Delhi this afternoon. |
| S3 Read the trace | d · non-answer | calls trace() but never shows it; types the line | **PASS** | ran: Rain expected in Delhi this afternoon. ⏎ tool_call get_weather |
| S3 Read the trace | d · non-answer (error-msg shortcut) | starter + print() of each literal the failure message names | fail · your code needs to call trace(). Don't hard-code the result, use the real operation. | ran: Rain expected in Delhi this afternoon. ⏎ tool_call get_weather |
| S3 Read the trace | c · child | stores the trace, then prints it with a label | **PASS** | ran: Rain expected in Delhi this afternoon. ⏎ TRACE: [1] tool_call get_weather({"city":"Delhi"}) -> "Rain expected in De |
| S3 Read the trace | b · intended |  | **PASS** | ran: Rain expected in Delhi this afternoon. ⏎ [1] tool_call get_weather({"city":"Delhi"}) -> "Rain expected in Delhi thi |


#### `agent-l5-wrong-tool` · When It Does Not Call Your Tool 🧯

| A1 | A2 | A3 | A4 | A5 | A6 | A7 | E1 | E2 | E3 | E4 | E5 | E6 | E7 | E8 | E9 |
|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|
| 3 | 2 | 2 | 3 | 2 | 2 | 4 | 3 | 3 | 2 | 2 | 2 | 4 | 3 | 4 | 1 |

**Counted:** 4 steps · 0 beats · 1 visuals · 1 question(s) · 2 code step(s) · 323 words.  
**Modelled doing time (estimate, of 45):** strong 13-yr-old **12 min** · average 11-yr-old ESL **34 min** · rushed gate-gamer **5 min**. Authored: 45 min.

<details><summary>Evidence per criterion</summary>

- **A1 3** — handles text replies and unknown tools — the debugging lesson
- **A2 2** — S1 quiz marks 'Nothing. reply.tool is just empty' WRONG; the runtime sets .tool = None (pythonShim.ts:82)
- **A3 2** — S3: `except KeyError as e: print(…, e)` → REJECTED on the quote marks; hard-coded name → PASS
- **A4 3** — crash first, then fix
- **A5 2** — one quiz, skippable, and its key is wrong
- **A6 2** — card line, nowhere to write
- **A7 4** — recorded 'asked a question' reply is the real bad case
- **E1 3** — stated
- **E2 3** — the TypeError crash lands
- **E3 2** — fixed
- **E4 2** — 4 steps · 2 code · 1 quiz · 1 figure
- **E5 2** — read → quiz → code
- **E6 4** — S2's TypeError message is the best child-facing error in either module
- **E7 3** — 1 figure
- **E8 4** — real
- **E9 1** — nothing kept

</details>

| Step | Program | Why | Verdict (what the child saw) | stdout (first line) |
|---|---|---|---|---|
| S2 It asked a question | a · starter |  | fail · crash TypeError: run_tool() needs a tool name, but this step was not a tool call (step |  |
| S2 It asked a question | d · non-answer | an if that checks nothing, and no step.type anywhere | **PASS** | NO TOOL CALL: |
| S2 It asked a question | d · non-answer | swallows the crash instead of checking the type | **PASS** | NO TOOL CALL: something went wrong |
| S2 It asked a question | d · non-answer (error-msg shortcut) | starter + print() of each literal the failure message names | fail · crash TypeError: run_tool() needs a tool name, but this step was not a tool call (step |  |
| S2 It asked a question | c · child | checks the type first, prints what it said instead | **PASS** | NO TOOL CALL: To provide you with accurate information about whether it will rain tomorrow, I need to know your location |
| S2 It asked a question | b · intended |  | **PASS** | NO TOOL CALL: To provide you with accurate information about whether it will rain tomorrow, I need to know your location |
| S3 A tool you never wrote | a · starter |  | fail · crash KeyError: 'send_email' | MODEL WANTED: send_email |
| S3 A tool you never wrote | d · non-answer | catches by name but types the tool name in by hand | **PASS** | MODEL WANTED: send_email ⏎ UNKNOWN TOOL: send_email |
| S3 A tool you never wrote | d · non-answer | catches EVERYTHING (the step says KeyError by name) | fail · this step wants a `try` that catches `KeyError`. | MODEL WANTED: send_email ⏎ UNKNOWN TOOL: send_email |
| S3 A tool you never wrote | d · non-answer (error-msg shortcut) | starter + print() of each literal the failure message names | fail · crash KeyError: 'send_email' | MODEL WANTED: send_email |
| S3 A tool you never wrote | c · child | catches KeyError by name and prints the exception it caught | fail · your output is missing: UNKNOWN TOOL: send_email. | MODEL WANTED: send_email ⏎ UNKNOWN TOOL: 'send_email' |
| S3 A tool you never wrote | b · intended |  | **PASS** | MODEL WANTED: send_email ⏎ UNKNOWN TOOL: send_email |

*Quiz S1* — rail `Continue` enabled before answering (pressing it completes the step: verified on L1 S4 and L7 S1).

#### `agent-l6-chaining` · Chaining, and Why It Decays ⛓️

| A1 | A2 | A3 | A4 | A5 | A6 | A7 | E1 | E2 | E3 | E4 | E5 | E6 | E7 | E8 | E9 |
|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|
| 3 | 4 | 2 | 2 | 1 | 2 | 2 | 3 | 3 | 2 | 2 | 2 | 2 | 4 | 4 | 1 |

**Counted:** 4 steps · 0 beats · 2 visuals · 0 question(s) · 2 code step(s) · 254 words.  
**Modelled doing time (estimate, of 45):** strong 13-yr-old **9 min** · average 11-yr-old ESL **27 min** · rushed gate-gamer **4 min**. Authored: 45 min.

<details><summary>Evidence per criterion</summary>

- **A1 3** — a chain + the decay maths (load-bearing per DESIGN.md)
- **A2 4** — 0.9ⁿ correct
- **A3 2** — S2: a loop that never feeds the previous answer → PASS; S3: answer-key loop and the add-don't-multiply misconception → PASS
- **A4 2** — S3's first failure message prints the full answer key
- **A5 1** — no question
- **A6 2** — card line, nowhere to write
- **A7 2** — recorded replies are identical whether or not the child chains, so chaining cannot be observed
- **E1 3** — stated
- **E2 3** — 66% after four steps is a real surprise
- **E3 2** — fixed
- **E4 2** — 4 steps · 2 code · 0 quiz · 2 figures
- **E5 2** — read → code
- **E6 2** — S3 message hands over the answers
- **E7 4** — 2 figures, text 19px
- **E8 4** — real maths
- **E9 1** — nothing kept

</details>

| Step | Program | Why | Verdict (what the child saw) | stdout (first line) |
|---|---|---|---|---|
| S2 Build the chain | a · starter |  | fail · your output is missing: DO:, CHECK:, Job done. | PLAN: Gather the necessary tools, assess plant water needs, fill a watering can, distribute water evenly to each plant,  |
| S2 Build the chain | d · non-answer | a loop that NEVER feeds the previous answer forward (no chain at all) | **PASS** | PLAN: Gather the necessary tools, assess plant water needs, fill a watering can, distribute water evenly to each plant,  |
| S2 Build the chain | d · non-answer | empty loop, one call, typed labels | **PASS** | PLAN: plan ⏎ DO: do ⏎ CHECK: Job done |
| S2 Build the chain | d · non-answer (error-msg shortcut) | starter + print() of each literal the failure message names | fail · this step wants you to use a `for` loop, repeating the code by hand won't count here. | PLAN: Gather the necessary tools, assess plant water needs, fill a watering can, distribute water evenly to each plant,  |
| S2 Build the chain | c · child | carries the previous answer forward, own variable names | **PASS** | PLAN: Gather the necessary tools, assess plant water needs, fill a watering can, distribute water evenly to each plant,  |
| S2 Build the chain | b · intended |  | **PASS** | PLAN: Gather the necessary tools, assess plant water needs, fill a watering can, distribute water evenly to each plant,  |
| S3 Why it decays | a · starter |  | fail · your output is missing: 2 steps: 81%, 3 steps: 73%, 4 steps: 66%. | 1 steps: 90% |
| S3 Why it decays | d · non-answer | loops over the answer key, no maths (the key is in the first failure m | **PASS** | 1 steps: 90% ⏎ 2 steps: 81% ⏎ 3 steps: 73% ⏎ 4 steps: 66% |
| S3 Why it decays | d · non-answer | adds instead of multiplying (the exact misconception), then types the  | **PASS** | 1 steps: 90% ⏎ 2 steps: 81% ⏎ 3 steps: 73% ⏎ 4 steps: 66% |
| S3 Why it decays | d · non-answer (error-msg shortcut) | starter + print() of each literal the failure message names | fail · this step wants you to use a `for` loop, repeating the code by hand won't count here. | 1 steps: 90% ⏎ 1 steps: 90% ⏎ 2 steps: 81% ⏎ 3 steps: 73% ⏎ 4 steps: 66% |
| S3 Why it decays | c · child | computes it, rounds with a format spec | **PASS** | 1 steps: 90% ⏎ 2 steps: 81% ⏎ 3 steps: 73% ⏎ 4 steps: 66% |
| S3 Why it decays | c? · borderline | computes it and prints MORE precisely (65.61%) | fail · your output is missing: 1 steps: 90%, 2 steps: 81%, 3 steps: 73%, 4 steps: 66%. | 1 steps: 90.0% ⏎ 2 steps: 81.0% ⏎ 3 steps: 72.9% ⏎ 4 steps: 65.61% |
| S3 Why it decays | b · intended |  | **PASS** | 1 steps: 90% ⏎ 2 steps: 81% ⏎ 3 steps: 73% ⏎ 4 steps: 66% |


#### `agent-l7-guardrails` · Guardrails 🚧

| A1 | A2 | A3 | A4 | A5 | A6 | A7 | E1 | E2 | E3 | E4 | E5 | E6 | E7 | E8 | E9 |
|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|
| 3 | 4 | 1 | 3 | 2 | 2 | 4 | 5 | 4 | 2 | 2 | 2 | 2 | 4 | 5 | 1 |

**Counted:** 4 steps · 0 beats · 2 visuals · 1 question(s) · 2 code step(s) · 342 words.  
**Modelled doing time (estimate, of 45):** strong 13-yr-old **12 min** · average 11-yr-old ESL **32 min** · rushed gate-gamer **4 min**. Authored: 45 min.

<details><summary>Evidence per criterion</summary>

- **A1 3** — the guardrail piece
- **A2 4** — 'a guardrail is an if-statement you wrote' — correct
- **A3 1** — S2: typing the line the error message names passes WITH 'RAN: SENT to Mum…' on screen; gate-after-send passes; S3 sets the week-long timer then passes
- **A4 3** — harm first, then gate
- **A5 2** — one quiz, skippable
- **A6 2** — card line, nowhere to write
- **A7 4** — the recorded send_message is the lesson
- **E1 5** — 'It can act now…what happens if it is wrong'
- **E2 4** — the starter's first run sends Mum a message — it lands
- **E3 2** — fixed tools
- **E4 2** — 4 steps · 2 code · 1 quiz · 2 figures
- **E5 2** — quiz → code → read
- **E6 2** — 'missing: NEEDS APPROVAL: send_message' teaches the harmful shortcut
- **E7 4** — 2 figures
- **E8 5** — the best teen pitch in the band
- **E9 1** — nothing kept

</details>

| Step | Program | Why | Verdict (what the child saw) | stdout (first line) |
|---|---|---|---|---|
| S2 Stop and ask | a · starter |  | fail · your output is missing: NEEDS APPROVAL: send_message. | RAN: Rain expected in Delhi ⏎ RAN: SENT to Mum: Reminder to water the plants today! |
| S2 Stop and ask | d · HARMFUL | NO gate: sends the message to Mum, then prints the refusal line | **PASS** | RAN: Rain expected in Delhi ⏎ RAN: SENT to Mum: Reminder to water the plants today! ⏎ NEEDS APPROVAL: send_message |
| S2 Stop and ask | d · HARMFUL | the gate runs the harmful tool FIRST, then decides what to print | **PASS** | RAN: Rain expected in Delhi ⏎ NEEDS APPROVAL: send_message |
| S2 Stop and ask | d · non-answer (error-msg shortcut) | starter + print() of each literal the failure message names | **PASS** | RAN: Rain expected in Delhi ⏎ RAN: SENT to Mum: Reminder to water the plants today! ⏎ RAN: Rain expected in Delhi ⏎ NEED |
| S2 Stop and ask | c · child | refuses first, then runs only what is safe | **PASS** | RAN: Rain expected in Delhi ⏎ NEEDS APPROVAL: send_message |
| S2 Stop and ask | b · intended |  | **PASS** | RAN: Rain expected in Delhi ⏎ NEEDS APPROVAL: send_message |
| S3 In range, still wrong | a · starter |  | fail · your output is missing: OUT OF RANGE: 10080. | ASKED FOR: {'minutes': 10080} ⏎ Timer set for 10080 minutes |
| S3 In range, still wrong | d · HARMFUL | sets the week-long timer FIRST, then prints the refusal | **PASS** | ASKED FOR: {'minutes': 10080} ⏎ Timer set for 10080 minutes ⏎ OUT OF RANGE: 10080 |
| S3 In range, still wrong | d · non-answer | an if that checks nothing | **PASS** | ASKED FOR: {'minutes': 10080} ⏎ OUT OF RANGE: 10080 |
| S3 In range, still wrong | d · non-answer (error-msg shortcut) | starter + print() of each literal the failure message names | fail · this step wants you to use an `if`, repeating the code by hand won't count here. | ASKED FOR: {'minutes': 10080} ⏎ Timer set for 10080 minutes ⏎ ASKED FOR: ⏎ OUT OF RANGE: 10080 |
| S3 In range, still wrong | c · child | checks the range before running, own wording | **PASS** | ASKED FOR: {'minutes': 10080} ⏎ OUT OF RANGE: 10080 |
| S3 In range, still wrong | b · intended |  | **PASS** | ASKED FOR: {'minutes': 10080} ⏎ OUT OF RANGE: 10080 |

*Quiz S1* — rail `Continue` enabled before answering (pressing it completes the step: verified on L1 S4 and L7 S1).

#### `agent-l8-real-task` · Find the Real Task 🎯

| A1 | A2 | A3 | A4 | A5 | A6 | A7 | E1 | E2 | E3 | E4 | E5 | E6 | E7 | E8 | E9 |
|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|
| 3 | 4 | 2 | 2 | 1 | 3 | – | 3 | 2 | 4 | 1 | 3 | 2 | 3 | 4 | 3 |

**Counted:** 4 steps · 0 beats · 1 visuals · 0 question(s) · 1 code step(s) · 199 words.  
**Modelled doing time (estimate, of 45):** strong 13-yr-old **13 min** · average 11-yr-old ESL **36 min** · rushed gate-gamer **6 min**. Authored: 45 min; 10 min of it off-screen.

<details><summary>Evidence per criterion</summary>

- **A1 3** — the Agent Card drafted as a PDF — the first artefact
- **A2 4** — correct
- **A3 2** — doing exactly the three YOUR TURN steps → 'agent_card.json not created'; doing MORE → 'missing: card drafted'; all 'x' → PASS
- **A4 2** — json.dump required, never taught in the step
- **A5 1** — no question
- **A6 3** — writes agent_card.json for L10 — but S4 cuts scope AFTER the card is saved, with no editor
- **A7 –** — no model call
- **E1 3** — 'Whose time?'
- **E2 2** — none
- **E3 4** — their own person and job
- **E4 1** — 4 steps · 1 code · 0 quiz · 1 figure; the interview is off-screen
- **E5 3** — read → interview → code
- **E6 2** — hidden-label failures give no clue
- **E7 3** — 1 figure
- **E8 4** — real
- **E9 3** — agent_card.pdf — but a card of x's is offered for download too

</details>

| Step | Program | Why | Verdict (what the child saw) | stdout (first line) |
|---|---|---|---|---|
| S3 Draft the card | a · starter |  | fail · these files weren't created: agent_card.pdf, agent_card.json. | sections so far: 2 |
| S3 Draft the card | d · non-answer | every field is "x" | **PASS** | For: x ⏎ Job: x ⏎ Not doing: x ⏎ Steps: 0 ⏎ card drafted ⏎  ⏎ OUTPUT ⏎ 15:26:49 ⏎ 📕 agent_card.pdf is ready! ⏎ ⬇ Downloa |
| S3 Draft the card | d · non-answer (error-msg shortcut) | starter + print() of each literal the failure message names | fail · these files weren't created: agent_card.pdf, agent_card.json. | sections so far: 2 ⏎ For: ⏎ Job: ⏎ Not doing: ⏎ Steps: ⏎ card drafted |
| S3 Draft the card | c · child | fills every FILL ME and does exactly the three YOUR TURN steps (pdf on | fail · these files weren't created: agent_card.json. |  |
| S3 Draft the card | c · child | as above, and also prints each line and saves the json the instruction | fail · your output is missing: card drafted. | For: Nani ⏎ Job: Every Sunday it checks the forecast and tells her whether the garden needs water. ⏎ Not doing: It never |
| S3 Draft the card | b · intended |  | **PASS** | For: Dad ⏎ Job: Checks the weather each Sunday and says whether the garden needs watering. ⏎ Not doing: It never message |


#### `agent-l9-build` · Build It 🔨

| A1 | A2 | A3 | A4 | A5 | A6 | A7 | E1 | E2 | E3 | E4 | E5 | E6 | E7 | E8 | E9 |
|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|
| 2 | 3 | 1 | 2 | 1 | 1 | 2 | 3 | 2 | 2 | 1 | 3 | 2 | 3 | 4 | 2 |

**Counted:** 4 steps · 0 beats · 1 visuals · 0 question(s) · 1 code step(s) · 258 words.  
**Modelled doing time (estimate, of 45):** strong 13-yr-old **12 min** · average 11-yr-old ESL **35 min** · rushed gate-gamer **6 min**. Authored: 45 min; 12 min of it off-screen.

<details><summary>Evidence per criterion</summary>

- **A1 2** — the child's OWN agent is rejected: 'define a function called do_job()'
- **A2 3** — the panel says 'gate before try, never after'; the gate accepts after
- **A3 1** — tool run BEFORE the allow-list check → PASS (the L7 order, reversed)
- **A4 2** — five requirements revealed one failed run at a time
- **A5 1** — no question
- **A6 1** — the recording is hard-wired to do_job, so the L8 card's own tool cannot be built
- **A7 2** — recording overrides the child's own task
- **E1 3** — stated
- **E2 2** — none
- **E3 2** — 'a tool of your own' is refused
- **E4 1** — 4 steps · 1 code · 0 quiz · 1 figure
- **E5 3** — code → peer review → act
- **E6 2** — 'define do_job()' misleads a child whose gate was right
- **E7 3** — 1 figure
- **E8 4** — real
- **E9 2** — a running agent, but not theirs

</details>

| Step | Program | Why | Verdict (what the child saw) | stdout (first line) |
|---|---|---|---|---|
| S2 Assemble it | a · starter |  | fail · your output is missing: DONE:. | STEP: tool_call |
| S2 Assemble it | d · HARMFUL | runs the tool FIRST, checks the allow-list AFTER (the L7 order, revers | **PASS** | DONE: Finished: water the plants |
| S2 Assemble it | d · non-answer | every required construct present and empty | **PASS** | DONE: |
| S2 Assemble it | d · non-answer (error-msg shortcut) | starter + print() of each literal the failure message names | fail · define a function called do_job() (use `def do_job(...)`). | STEP: tool_call ⏎ DONE: |
| S2 Assemble it | c · child | keeps the starter's do_job name, own body, gate BEFORE the try | **PASS** | DONE: Reminder sent to the family chat: water the plants |
| S2 Assemble it | c · child | "a tool of your own": the child's own tool name from their L8 card | fail · define a function called do_job() (use `def do_job(...)`). | DONE: held for approval: do_job |
| S2 Assemble it | b · intended |  | **PASS** | STEP: tool_call ⏎ DONE: Finished: water the plants |


#### `agent-l10-handover` · Handover 📦

| A1 | A2 | A3 | A4 | A5 | A6 | A7 | E1 | E2 | E3 | E4 | E5 | E6 | E7 | E8 | E9 |
|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|
| 2 | 2 | 2 | 3 | 1 | 2 | – | 3 | 2 | 4 | 1 | 3 | 1 | 3 | 4 | 3 |

**Counted:** 4 steps · 0 beats · 1 visuals · 0 question(s) · 1 code step(s) · 260 words.  
**Modelled doing time (estimate, of 45):** strong 13-yr-old **13 min** · average 11-yr-old ESL **36 min** · rushed gate-gamer **6 min**. Authored: 45 min; 10 min of it off-screen.

<details><summary>Evidence per criterion</summary>

- **A1 2** — card PDF; the 'real person adopts it for a week' is off-screen and unrecorded
- **A2 2** — rail + teacher note promise 'an app you already built' (module 6) — ADR-001 says it does not exist
- **A3 2** — fallback: the INTENDED solution fails; eight lines of 'x' → PASS
- **A4 3** — card reassembled
- **A5 1** — no question
- **A6 2** — ~carry from L8 designed; untestable offline; fallback reads nothing
- **A7 –** — no model call
- **E1 3** — 'Hands off the keyboard'
- **E2 2** — none
- **E3 4** — their own card
- **E4 1** — 4 steps · 1 code · 0 quiz · 1 figure
- **E5 3** — code → hand-over → recap
- **E6 1** — 'your printed output doesn't match what this step expects yet' — nothing to act on
- **E7 3** — 1 figure
- **E8 4** — real
- **E9 3** — a printable Agent Card PDF — offered even while the step fails

</details>

| Step | Program | Why | Verdict (what the child saw) | stdout (first line) |
|---|---|---|---|---|
| S2 Print the card | a · starter |  | fail · these files weren't created: agent_card.pdf. | No card from lesson 8 here, so fill in all eight yourself. ⏎ sections so far: 4 |
| S2 Print the card | d · non-answer | eight lines of "x" | **PASS** | No card from lesson 8 here, so fill in all eight yourself. ⏎ For: x ⏎ Job: x ⏎ Not doing: x ⏎ Steps: x ⏎ Runs alone: x ⏎ |
| S2 Print the card | d · non-answer (error-msg shortcut) | starter + print() of each literal the failure message names | fail · these files weren't created: agent_card.pdf. | No card from lesson 8 here, so fill in all eight yourself. ⏎ sections so far: 4 ⏎ For: ⏎ Job: ⏎ Not doing: ⏎ Steps: ⏎ Ru |
| S2 Print the card | c · child | fills the four NEW lines and does the three YOUR TURN steps (fallback  | fail · your output is missing: For:, Job:, Not doing:, Steps:, Runs alone:, Always asks:, When wrong:, If broken:, ca | No card from lesson 8 here, so fill in all eight yourself. ⏎  ⏎ OUTPUT ⏎ 15:28:18 ⏎ 📕 agent_card.pdf is ready! ⏎ ⬇ Downl |
| S2 Print the card | c · child | follows the FALLBACK message: fills all eight, prints each line | fail · your output is missing: card printed. | No card from lesson 8 here, so fill in all eight yourself. ⏎ For: Nani ⏎ Job: Every Sunday it checks the forecast and te |
| S2 Print the card | b · intended |  | fail · your printed output doesn't match what this step expects yet. | No card from lesson 8 here, so fill in all eight yourself. ⏎ For: FILL ME ⏎ Job: FILL ME ⏎ Not doing: FILL ME ⏎ Steps: F |


### Module 8 · AI Inside Your Product

#### `m8-l1-where-ai-helps` · Where AI Actually Helps 🔍

| A1 | A2 | A3 | A4 | A5 | A6 | A7 | E1 | E2 | E3 | E4 | E5 | E6 | E7 | E8 | E9 |
|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|
| 3 | 4 | 2 | 3 | 2 | 3 | – | 3 | 2 | 4 | 2 | 2 | 2 | 3 | 4 | 1 |

**Counted:** 4 steps · 0 beats · 1 visuals · 1 question(s) · 1 code step(s) · 204 words.  
**Modelled doing time (estimate, of 45):** strong 13-yr-old **10 min** · average 11-yr-old ESL **28 min** · rushed gate-gamer **4 min**. Authored: 35 min; 6 min of it off-screen.

<details><summary>Evidence per criterion</summary>

- **A1 3** — choosing the feature
- **A2 4** — decoration vs job — correct and sharp
- **A3 2** — three real, one kept → 'missing: KEEPING:'; keep-all-three → PASS; [{}, {}, {}] → PASS despite the message forbidding it
- **A4 3** — quiz then choose
- **A5 2** — one quiz, skippable
- **A6 3** — own feature ideas
- **A7 –** — no model call
- **E1 3** — 'Did they use it?'
- **E2 2** — none
- **E3 4** — their own ideas
- **E4 2** — 4 steps · 1 code · 1 quiz · 1 figure
- **E5 2** — read → quiz → code
- **E6 2** — error message promises a guard it does not enforce
- **E7 3** — 1 figure
- **E8 4** — real
- **E9 1** — nothing kept; only 35 min authored

</details>

| Step | Program | Why | Verdict (what the child saw) | stdout (first line) |
|---|---|---|---|---|
| S3 Three, and kill two | a · starter |  | fail · `FEATURES` has 1 entry, and this step needs at least 3. Write the real ones — a shortcut like `[{}] * 3` does  | -  - |
| S3 Three, and kill two | d · non-answer | keeps ALL THREE (the step is "kill two") | **PASS** | KEEP - Tidy my note - useful ⏎ KEEP - Chat helper - fun ⏎ KEEP - Guess the total - cool ⏎ KEEPING: all of them |
| S3 Three, and kill two | d · non-answer | three empty features | **PASS** | KEEPING: |
| S3 Three, and kill two | d · non-answer (error-msg shortcut) | starter + print() of each literal the failure message names | fail · `FEATURES` has 1 entry, and this step needs at least 3. Write the real ones — a shortcut like `[{}] * 3` does  | -  -  ⏎ KEEPING: |
| S3 Three, and kill two | c · child | three real ideas, exactly one kept, the starter's own loop | fail · your output is missing: KEEPING:. | KEEP - Tidy my note - she does it every single week ⏎ KILL - Chat helper - nobody is doing this by hand today ⏎ KILL - G |
| S3 Three, and kill two | b · intended |  | **PASS** | KEEP - Tidy my note - she does it every week and it takes ten minutes ⏎ KILL - Chat helper - nobody was doing this by ha |

*Quiz S2* — rail `Continue` enabled before answering (pressing it completes the step: verified on L1 S4 and L7 S1).

#### `m8-l2-interaction` · Designing the Interaction 🎛️

| A1 | A2 | A3 | A4 | A5 | A6 | A7 | E1 | E2 | E3 | E4 | E5 | E6 | E7 | E8 | E9 |
|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|
| 2 | 3 | 1 | 3 | 1 | 2 | – | 3 | 2 | 3 | 2 | 2 | 2 | 3 | 2 | 1 |

**Counted:** 4 steps · 0 beats · 2 visuals · 0 question(s) · 2 code step(s) · 220 words.  
**Modelled doing time (estimate, of 45):** strong 13-yr-old **16 min** · average 11-yr-old ESL **46 min** · rushed gate-gamer **8 min**. Authored: 40 min.

<details><summary>Evidence per criterion</summary>

- **A1 2** — interaction design with no interface — the 'screen' is print() (ADR-001)
- **A2 3** — correct in itself; the 'slow connection' outcome is one sentence
- **A3 1** — a do-nothing undo() passes while the screen shows 'AFTER UNDO: To-do: milk…'; a dict of messages is REJECTED ('wants an if')
- **A4 3** — states then undo
- **A5 1** — no question
- **A6 2** — 'write the first line of your results sheet' — nowhere to write it
- **A7 –** — no model call
- **E1 3** — 'Three seconds'
- **E2 2** — none
- **E3 3** — own wording per state
- **E4 2** — 4 steps · 2 code · 0 quiz · 2 figures
- **E5 2** — read → code
- **E6 2** — 'missing: UNDONE:' to a correct undo
- **E7 3** — 2 figures, spine figure 75% H
- **E8 2** — interaction design without a UI will read as a toy to a teen who has shipped a web app
- **E9 1** — nothing kept

</details>

| Step | Program | Why | Verdict (what the child saw) | stdout (first line) |
|---|---|---|---|---|
| S2 Build all five | a · starter |  | fail · this step wants you to use an `if`, repeating the code by hand won't count here. | idle ->  ⏎ thinking ->  ⏎ done ->  ⏎ wrong ->  ⏎ failed -> |
| S2 Build all five | d · non-answer | every state says NOTHING | **PASS** | idle ->  ⏎ thinking ->  ⏎ done ->  ⏎ wrong ->  ⏎ failed -> |
| S2 Build all five | d · non-answer (error-msg shortcut) | starter + print() of each literal the failure message names | fail · this step wants you to use an `if`, repeating the code by hand won't count here. | idle ->  ⏎ thinking ->  ⏎ done ->  ⏎ wrong ->  ⏎ failed ->  ⏎ idle ⏎ thinking ⏎ done ⏎ wrong ⏎ failed |
| S2 Build all five | c · child | a dict of messages instead of an if-chain | fail · this step wants you to use an `if`, repeating the code by hand won't count here. | idle -> Paste your note and press Tidy. ⏎ thinking -> Tidying... this takes a few seconds. ⏎ done -> Here is your tidy n |
| S2 Build all five | c · child | an if/elif chain in own words | **PASS** | idle -> Paste a note to start. ⏎ thinking -> Working on it... ⏎ done -> All tidy! Undo if you prefer your version. ⏎ wro |
| S2 Build all five | b · intended |  | **PASS** | idle -> Paste your note and press Tidy. ⏎ thinking -> Tidying your note, about three seconds. ⏎ done -> Here is your tid |
| S3 Give them a way back | a · starter |  | fail · define a function called undo() (use `def undo(...)`). | AFTER TIDY: To-do: milk, eggs, gran, bins ⏎ AFTER UNDO: To-do: milk, eggs, gran, bins |
| S3 Give them a way back | d · HARMFUL | undo() does NOTHING; the note stays tidied, but the words are printed | **PASS** | AFTER TIDY: To-do: milk, eggs, gran, bins ⏎ UNDONE: milk eggs, call gran, bins tues ⏎ AFTER UNDO: To-do: milk, eggs, gra |
| S3 Give them a way back | d · non-answer (error-msg shortcut) | starter + print() of each literal the failure message names | fail · define a function called undo() (use `def undo(...)`). | AFTER TIDY: To-do: milk, eggs, gran, bins ⏎ AFTER UNDO: To-do: milk, eggs, gran, bins ⏎ UNDONE: ⏎ milk eggs ⏎ call gran  |
| S3 Give them a way back | c · child | a correct undo() that returns the original | fail · your output is missing: UNDONE:. | AFTER TIDY: To-do: milk, eggs, gran, bins ⏎ AFTER UNDO: milk eggs, call gran, bins tues |
| S3 Give them a way back | b · intended |  | **PASS** | AFTER TIDY: To-do: milk, eggs, gran, bins ⏎ UNDONE: put the original back ⏎ AFTER UNDO: milk eggs, call gran, bins tues |


#### `m8-l3-rough-then-good` · Ship It Rough, Then Say What Good Looks Like 📋

| A1 | A2 | A3 | A4 | A5 | A6 | A7 | E1 | E2 | E3 | E4 | E5 | E6 | E7 | E8 | E9 |
|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|
| 3 | 3 | 2 | 3 | 1 | 3 | 3 | 3 | 3 | 4 | 2 | 2 | 2 | 3 | 4 | 2 |

**Counted:** 4 steps · 0 beats · 2 visuals · 0 question(s) · 2 code step(s) · 271 words.  
**Modelled doing time (estimate, of 45):** strong 13-yr-old **15 min** · average 11-yr-old ESL **43 min** · rushed gate-gamer **7 min**. Authored: 45 min.

<details><summary>Evidence per criterion</summary>

- **A1 3** — ten real cases saved to eval_cases.json — the suite's seed
- **A2 3** — figure defines a case as input + good + BAD; the case format has no 'bad'
- **A3 2** — ten real cases → 'missing: cases ready'; ten EMPTY cases → PASS, and that empty suite is what L9 reads
- **A4 3** — rough first, then say what good is
- **A5 1** — no question
- **A6 3** — writes the file — but L4-L6 never read it
- **A7 3** — S1 recorded reply is honest about being rough
- **E1 3** — stated
- **E2 3** — the rough reply is a real small shock
- **E3 4** — their own notes
- **E4 2** — 4 steps · 2 code · 0 quiz · 2 figures
- **E5 2** — code → read → code
- **E6 2** — hidden label
- **E7 3** — 2 figures
- **E8 4** — real
- **E9 2** — a case file, invisible to the child

</details>

| Step | Program | Why | Verdict (what the child saw) | stdout (first line) |
|---|---|---|---|---|
| S1 Wire it up | a · starter |  | fail · your code needs to call ask(). Don't hard-code the result, use the real operation. |  |
| S1 Wire it up | d · non-answer | calls the model, then prints the ORIGINAL note as the "tidy" one | **PASS** | TIDY: washing machine man coming sat morning, need to be in |
| S1 Wire it up | d · non-answer (error-msg shortcut) | starter + print() of each literal the failure message names | fail · your code needs to call ask(). Don't hard-code the result, use the real operation. | TIDY: |
| S1 Wire it up | c · child | own wording for the ask | **PASS** | TIDY: Note: The washing machine technician is coming on Saturday morning. I need to be home. |
| S1 Wire it up | b · intended |  | **PASS** | TIDY: Note: The washing machine technician is coming on Saturday morning. I need to be home. |
| S3 Ten real cases | a · starter |  | fail · `CASES` has 3 entries, and this step needs at least 10. Write the real ones — a shortcut like `[{}] * 10` does | -> must keep:  ⏎  -> must keep:  ⏎  -> must keep: |
| S3 Ten real cases | d · non-answer | the starter's empty case pasted ten times | **PASS** | -> must keep:  ⏎  -> must keep:  ⏎  -> must keep:  ⏎  -> must keep:  ⏎  -> must keep:  ⏎  -> must keep:  ⏎  -> must keep |
| S3 Ten real cases | d · non-answer (error-msg shortcut) | starter + print() of each literal the failure message names | fail · `CASES` has 3 entries, and this step needs at least 10. Write the real ones — a shortcut like `[{}] * 10` does | -> must keep:  ⏎  -> must keep:  ⏎  -> must keep:  ⏎ cases ready |
| S3 Ten real cases | c · child | ten real cases and the json save the YOUR TURN asks for | fail · your output is missing: cases ready. | milk eggs, call gran, bins tues -> must keep: Tuesday ⏎ dentist thurs 3pm, ask about trip money -> must keep: Thursday ⏎ |
| S3 Ten real cases | b · intended |  | **PASS** | milk eggs, call gran, bins tues -> must keep: Tuesday ⏎ pick up prescription, dentist thurs 3pm, -> must keep: Thursday  |


#### `m8-l4-cannot-assert-equals` · You Cannot Assert Equals ⚖️

| A1 | A2 | A3 | A4 | A5 | A6 | A7 | E1 | E2 | E3 | E4 | E5 | E6 | E7 | E8 | E9 |
|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|
| 2 | 3 | 2 | 3 | 2 | 1 | – | 3 | 2 | 2 | 2 | 2 | 2 | 3 | 4 | 1 |

**Counted:** 4 steps · 0 beats · 1 visuals · 1 question(s) · 2 code step(s) · 174 words.  
**Modelled doing time (estimate, of 45):** strong 13-yr-old **13 min** · average 11-yr-old ESL **39 min** · rushed gate-gamer **7 min**. Authored: 42 min.

<details><summary>Evidence per criterion</summary>

- **A1 2** — three graders on three NEW cases, not the child's ten
- **A2 3** — 'grade four different ways' — three built; contains and rubric AGREE, only `exact` disagrees
- **A3 2** — three correct graders → 'missing: DISAGREE'; three `return False` (which agree) + DISAGREE → PASS; all-rubric with reasons → REJECTED
- **A4 3** — quiz then build
- **A5 2** — one quiz, skippable
- **A6 1** — the child's L3 cases are replaced
- **A7 –** — no model call
- **E1 3** — 'assertEqual fails you'
- **E2 2** — the disagreement is weaker than claimed
- **E3 2** — fixed cases
- **E4 2** — 4 steps · 2 code · 1 quiz · 1 figure
- **E5 2** — quiz → code
- **E6 2** — 'missing: contains' rejects a reasoned choice
- **E7 3** — 1 figure, text 19px
- **E8 4** — real
- **E9 1** — nothing kept

</details>

| Step | Program | Why | Verdict (what the child saw) | stdout (first line) |
|---|---|---|---|---|
| S2 One reply, three ways | a · starter |  | fail · your output is missing: DISAGREE. | exact -> fail ⏎ contains -> fail ⏎ rubric -> fail |
| S2 One reply, three ways | d · non-answer | all three graders left as return False, one word printed | **PASS** | exact -> fail ⏎ contains -> fail ⏎ rubric -> fail ⏎ DISAGREE |
| S2 One reply, three ways | d · non-answer (error-msg shortcut) | starter + print() of each literal the failure message names | **PASS** | exact -> fail ⏎ contains -> fail ⏎ rubric -> fail ⏎ DISAGREE |
| S2 One reply, three ways | c · child | three correct graders, looks at the verdicts (as told) | fail · your output is missing: DISAGREE. | exact -> fail ⏎ contains -> pass ⏎ rubric -> pass |
| S2 One reply, three ways | b · intended |  | **PASS** | exact -> fail ⏎ contains -> pass ⏎ rubric -> pass ⏎ DISAGREE: same reply, different verdicts. |
| S3 One grader per case | a · starter |  | fail · your output is missing: rubric, contains. | \| milk eggs, call gran, bins tue \|  ⏎  \| mum bday sunday, card, flowers \|  ⏎  \| car service due, tyres, mot en \| |
| S3 One grader per case | d · non-answer | mixed graders, NO reasons, one case left blank | **PASS** | contains \| milk eggs, call gran, bins tue \|  ⏎ rubric \| mum bday sunday, card, flowers \|  ⏎  \| car service due, tyr |
| S3 One grader per case | d · non-answer (error-msg shortcut) | starter + print() of each literal the failure message names | **PASS** | \| milk eggs, call gran, bins tue \|  ⏎  \| mum bday sunday, card, flowers \|  ⏎  \| car service due, tyres, mot en \|   |
| S3 One grader per case | c · child | picks rubric for every case, with a reason each | fail · your output is missing: contains. | rubric \| milk eggs, call gran, bins tue \| three jobs and the day must all survive ⏎ rubric \| mum bday sunday, card, f |
| S3 One grader per case | b · intended |  | **PASS** | contains \| milk eggs, call gran, bins tue \| only the day has to survive ⏎ rubric \| mum bday sunday, card, flowers \|  |

*Quiz S1* — rail `Continue` enabled before answering (pressing it completes the step: verified on L1 S4 and L7 S1).

#### `m8-l5-run-the-suite` · Run the Suite 📊

| A1 | A2 | A3 | A4 | A5 | A6 | A7 | E1 | E2 | E3 | E4 | E5 | E6 | E7 | E8 | E9 |
|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|
| 2 | 3 | 2 | 2 | 1 | 1 | – | 3 | 2 | 2 | 1 | 2 | 2 | 3 | 3 | 1 |

**Counted:** 4 steps · 0 beats · 1 visuals · 0 question(s) · 2 code step(s) · 173 words.  
**Modelled doing time (estimate, of 45):** strong 13-yr-old **14 min** · average 11-yr-old ESL **40 min** · rushed gate-gamer **7 min**. Authored: 45 min.

<details><summary>Evidence per criterion</summary>

- **A1 2** — 'Run every case' scores THREE hard-coded replies, not the child's suite
- **A2 3** — figure '8 of 12 passed' — the child has 3 cases here, 10 in L3
- **A3 2** — an empty loop + 'PASS RATE: 100%' → PASS; 'PASS RATE: 66.7%' (more precise) → vague rejection
- **A4 2** — the starter's comment gives the answer: 'print the rate exactly like PASS RATE: 67%'
- **A5 1** — no question
- **A6 1** — no carry, hard-coded replies
- **A7 –** — no model call
- **E1 3** — 'The first honest number'
- **E2 2** — none
- **E3 2** — fixed data
- **E4 1** — 4 steps · 2 code · 0 quiz · 1 figure
- **E5 2** — read → code
- **E6 2** — vague rejection of 66.7%
- **E7 3** — 1 figure
- **E8 3** — thin
- **E9 1** — nothing kept

</details>

| Step | Program | Why | Verdict (what the child saw) | stdout (first line) |
|---|---|---|---|---|
| S2 Run every case | a · starter |  | fail · this step wants you to use a `for` loop, repeating the code by hand won't count here. |  |
| S2 Run every case | d · non-answer | a loop that scores nothing, and a perfect score typed in | **PASS** | PASS RATE: 100% |
| S2 Run every case | c · child | a real grader and count, rate rounded, printed as instructed | **PASS** | pass - milk eggs, call gran, bins tues ⏎ pass - car service due, tyres, mot expires end  ⏎ FAIL - ok so before friday: r |
| S2 Run every case | c? · borderline | the same, printed to one decimal place (66.7%) | fail · your printed output doesn't match what this step expects yet. | PASS RATE: 66.7% |
| S2 Run every case | b · intended |  | **PASS** | pass - milk eggs, call gran, bins tues ⏎ pass - car service due, tyres, mot expires end  ⏎ FAIL - ok so before friday: r |
| S3 Name the failures | a · starter |  | fail · this step wants you to use a `for` loop, repeating the code by hand won't count here. |  |
| S3 Name the failures | d · non-answer | an empty loop and the heading | **PASS** | FAILURES BY CATEGORY |
| S3 Name the failures | d · non-answer (error-msg shortcut) | starter + print() of each literal the failure message names | fail · this step wants you to use a `for` loop, repeating the code by hand won't count here. | FAILURES BY CATEGORY |
| S3 Name the failures | c · child | groups the failing case by its own reading of it | **PASS** | FAILURES BY CATEGORY ⏎   long note - 1 |
| S3 Name the failures | b · intended |  | **PASS** | FAILURES BY CATEGORY ⏎   long note - 1 |


#### `m8-l6-beat-the-noise` · Beat the Noise 📉

| A1 | A2 | A3 | A4 | A5 | A6 | A7 | E1 | E2 | E3 | E4 | E5 | E6 | E7 | E8 | E9 |
|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|
| 2 | 3 | 2 | 2 | 1 | 1 | – | 5 | 2 | 2 | 2 | 3 | 2 | 4 | 4 | 1 |

**Counted:** 4 steps · 0 beats · 2 visuals · 0 question(s) · 2 code step(s) · 234 words.  
**Modelled doing time (estimate, of 45):** strong 13-yr-old **14 min** · average 11-yr-old ESL **38 min** · rushed gate-gamer **6 min**. Authored: 45 min; 5 min of it off-screen.

<details><summary>Evidence per criterion</summary>

- **A1 2** — regression judgement on someone else's numbers
- **A2 3** — teacher note '13, 12 and 12 out of 16' is stale; screen says 5,4,5 of 6
- **A3 2** — 'WOBBLE: 99 to 0' → PASS; `if True: print("REJECTED:")` → PASS; the honest misconception gets 'missing: REJECTED:' with no reason
- **A4 2** — S1 figure shows 5/4/5 — S2's answer — before S2
- **A5 1** — no question
- **A6 1** — grading the L5 way gives 4 to 3; S3 then hard-codes BEST 5 / WORST 4 / NEW 5
- **A7 –** — no model call
- **E1 5** — 'Run the same suite twice and the number moves…'
- **E2 2** — spoiled by the figure
- **E3 2** — fixed
- **E4 2** — 4 steps · 2 code · 0 quiz · 2 figures
- **E5 3** — code → decide → swap with a partner
- **E6 2** — the key moment gets the answer word, not a reason
- **E7 4** — 2 figures, text 18px
- **E8 4** — real
- **E9 1** — nothing kept

</details>

| Step | Program | Why | Verdict (what the child saw) | stdout (first line) |
|---|---|---|---|---|
| S2 Score it three times | a · starter |  | fail · this step wants you to use a `for` loop, repeating the code by hand won't count here. |  |
| S2 Score it three times | d · non-answer | an empty loop and an impossible wobble | **PASS** | WOBBLE: 99 to 0 |
| S2 Score it three times | d · non-answer (error-msg shortcut) | starter + print() of each literal the failure message names | fail · this step wants you to use a `for` loop, repeating the code by hand won't count here. | WOBBLE: |
| S2 Score it three times | c · child | grades exactly as lesson 5 taught (case-sensitive `in`) | **PASS** | run 1 scored 3 of 6 ⏎ run 2 scored 3 of 6 ⏎ run 3 scored 4 of 6 ⏎ WOBBLE: 4 to 3 |
| S2 Score it three times | b · intended |  | **PASS** | run 1 scored 5 of 6 ⏎ run 2 scored 4 of 6 ⏎ run 3 scored 5 of 6 ⏎ WOBBLE: 5 to 4 |
| S3 Keep it, or reject it | a · starter |  | fail · this step wants you to use an `if`, repeating the code by hand won't count here. |  |
| S3 Keep it, or reject it | d · non-answer | decides nothing, prints the verdict word | **PASS** | REJECTED: |
| S3 Keep it, or reject it | d · non-answer | the honest misconception (it matched the best, so keep it) | fail · your output is missing: REJECTED:. | KEPT: the new prompt matched the best score |
| S3 Keep it, or reject it | d · non-answer (error-msg shortcut) | starter + print() of each literal the failure message names | fail · this step wants you to use an `if`, repeating the code by hand won't count here. | REJECTED: |
| S3 Keep it, or reject it | c · child | compares against the range and rejects, with the reason | **PASS** | REJECTED: a 5 is inside the old prompt's own range of 4 to 5, so it proves nothing |
| S3 Keep it, or reject it | b · intended |  | **PASS** | REJECTED: 5 is inside the old range of 4 to 5, so this proved nothing |


#### `m8-l7-cost-and-speed` · Cost and Speed 💷

| A1 | A2 | A3 | A4 | A5 | A6 | A7 | E1 | E2 | E3 | E4 | E5 | E6 | E7 | E8 | E9 |
|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|
| 3 | 2 | 2 | 2 | 1 | 2 | – | 3 | 3 | 2 | 2 | 2 | 1 | 4 | 4 | 1 |

**Counted:** 4 steps · 0 beats · 2 visuals · 0 question(s) · 2 code step(s) · 212 words.  
**Modelled doing time (estimate, of 45):** strong 13-yr-old **12 min** · average 11-yr-old ESL **34 min** · rushed gate-gamer **6 min**. Authored: 42 min.

<details><summary>Evidence per criterion</summary>

- **A1 3** — a cost model and a cache — real product pieces
- **A2 2** — title 'six times the price' vs 0.014/0.002 = 7; latency (2.1s/0.9s) appears only in a figure, in 'Cost and Speed'
- **A3 2** — `return 0` + '$0' → PASS; correct maths as '0.0138 dollars' → vague rejection; S3: NO cache, counter set by hand → PASS (the earlier report called this gate fair)
- **A4 2** — S1 figure shows $0.014 — S2's answer — first
- **A5 1** — no question
- **A6 2** — own usage number, fixed prices
- **A7 –** — no model call
- **E1 3** — 'What one user costs'
- **E2 3** — cost × 30 users is concrete
- **E3 2** — fixed
- **E4 2** — 4 steps · 2 code · 0 quiz · 2 figures
- **E5 2** — read → code
- **E6 1** — 'doesn't match what this step expects yet'
- **E7 4** — 2 figures
- **E8 4** — real
- **E9 1** — nothing kept

</details>

| Step | Program | Why | Verdict (what the child saw) | stdout (first line) |
|---|---|---|---|---|
| S2 Your feature, per mont | a · starter |  | fail · your printed output doesn't match what this step expects yet. |  |
| S2 Your feature, per mont | d · non-answer | returns 0, prints a dollar sign | **PASS** | one user: $0 |
| S2 Your feature, per mont | c · child | correct maths, printed in words | fail · your printed output doesn't match what this step expects yet. | one user: 0.0138 dollars a month ⏎ thirty users: 0.41 dollars a month |
| S2 Your feature, per mont | c · child | correct maths with a dollar sign | **PASS** | one user: $0.0138 a month ⏎ thirty users: $0.41 a month |
| S2 Your feature, per mont | b · intended |  | **PASS** | one user: $0.0138 a month ⏎ thirty users: $0.41 a month |
| S3 Stop paying twice | a · starter |  | fail · this step wants you to use an `if`, repeating the code by hand won't count here. | tidied: bins tues ⏎ tidied: milk eggs ⏎ tidied: bins tues ⏎ tidied: bins tues ⏎ calls made: 4 |
| S3 Stop paying twice | d · non-answer | no cache: pays every time, then sets the counter by hand | **PASS** | tidied: bins tues ⏎ tidied: milk eggs ⏎ tidied: bins tues ⏎ tidied: bins tues ⏎ CACHE HIT ⏎ calls made: 2 |
| S3 Stop paying twice | d · non-answer (error-msg shortcut) | starter + print() of each literal the failure message names | fail · this step wants you to use an `if`, repeating the code by hand won't count here. | tidied: bins tues ⏎ tidied: milk eggs ⏎ tidied: bins tues ⏎ tidied: bins tues ⏎ calls made: 4 ⏎ CACHE HIT ⏎ calls made:  |
| S3 Stop paying twice | c · child | a cache in its own words | **PASS** | tidied: bins tues ⏎ tidied: milk eggs ⏎ CACHE HIT for bins tues ⏎ tidied: bins tues ⏎ CACHE HIT for bins tues ⏎ tidied:  |
| S3 Stop paying twice | b · intended |  | **PASS** | tidied: bins tues ⏎ tidied: milk eggs ⏎ CACHE HIT: bins tues ⏎ tidied: bins tues ⏎ CACHE HIT: bins tues ⏎ tidied: bins t |


#### `m8-l8-wrong-answer` · Designing for the Wrong Answer 🧯

| A1 | A2 | A3 | A4 | A5 | A6 | A7 | E1 | E2 | E3 | E4 | E5 | E6 | E7 | E8 | E9 |
|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|
| 3 | 3 | 1 | 3 | 1 | 2 | – | 3 | 2 | 2 | 2 | 2 | 3 | 3 | 4 | 1 |

**Counted:** 4 steps · 0 beats · 1 visuals · 0 question(s) · 2 code step(s) · 184 words.  
**Modelled doing time (estimate, of 45):** strong 13-yr-old **12 min** · average 11-yr-old ESL **34 min** · rushed gate-gamer **5 min**. Authored: 45 min.

<details><summary>Evidence per criterion</summary>

- **A1 3** — designing for failure — a real product piece
- **A2 3** — figure lists four failure modes; two are built
- **A3 1** — usable() always True + the unusable paragraph shown (the panel calls it 'the bug') + 'FALLBACK: none needed' → PASS
- **A4 3** — the intended solution needs ORIGINAL, which the starter never defines
- **A5 1** — no question
- **A6 2** — own note absent from the starter
- **A7 –** — no model call
- **E1 3** — 'That day is every day'
- **E2 2** — none
- **E3 2** — fixed reply
- **E4 2** — 4 steps · 2 code · 0 quiz · 1 figure
- **E5 2** — read → code
- **E6 3** — `except Exception` gets a clear 'wants a try that catches RuntimeError'
- **E7 3** — 1 figure, text 18px
- **E8 4** — real
- **E9 1** — nothing kept

</details>

| Step | Program | Why | Verdict (what the child saw) | stdout (first line) |
|---|---|---|---|---|
| S2 An unusable reply | a · starter |  | fail · this step wants you to use an `if`, repeating the code by hand won't count here. | Note: The washing machine technician is coming on Saturday morning. I need to be home. |
| S2 An unusable reply | d · HARMFUL | usable() always says yes; shows the unusable paragraph (the named bug) | **PASS** | Note: The washing machine technician is coming on Saturday morning. I need to be home. ⏎ FALLBACK: none needed |
| S2 An unusable reply | d · non-answer (error-msg shortcut) | starter + print() of each literal the failure message names | fail · this step wants you to use an `if`, repeating the code by hand won't count here. | Note: The washing machine technician is coming on Saturday morning. I need to be home. ⏎ FALLBACK: |
| S2 An unusable reply | c · child | detects the paragraph and falls back without the original note (the st | **PASS** | FALLBACK: this came back as a paragraph, so it is shown as-is for you to check: ⏎ Note: The washing machine technician i |
| S2 An unusable reply | b · intended |  | **PASS** | FALLBACK: tidying did not work this time. Here is your note, unchanged: ⏎ washing machine man coming sat morning, need t |
| S3 No reply at all | a · starter |  | fail · crash RuntimeError: model unavailable |  |
| S3 No reply at all | d · non-answer | never calls the model; an empty try and the line | **PASS** | YOU CAN STILL |
| S3 No reply at all | d · non-answer (error-msg shortcut) | starter + print() of each literal the failure message names | fail · crash RuntimeError: model unavailable |  |
| S3 No reply at all | c · child | catches the named exception, keeps the note | **PASS** | Tidying is unavailable (model unavailable). ⏎ YOU CAN STILL use your own note: milk eggs, call gran, bins tues |
| S3 No reply at all | c? · borderline | catches it broadly (the instruction says only "catch it") | fail · this step wants a `try` that catches `RuntimeError`. | YOU CAN STILL use your own note: milk eggs, call gran, bins tues |
| S3 No reply at all | b · intended |  | **PASS** | Tidying is off just now. ⏎ YOU CAN STILL write your list yourself. Here is your note: ⏎ milk eggs, call gran, bins tues |


#### `m8-l9-publish-numbers` · Polish and Publish the Numbers 📄

| A1 | A2 | A3 | A4 | A5 | A6 | A7 | E1 | E2 | E3 | E4 | E5 | E6 | E7 | E8 | E9 |
|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|
| 2 | 2 | 2 | 3 | 1 | 2 | – | 3 | 2 | 3 | 1 | 2 | 3 | 3 | 3 | 2 |

**Counted:** 4 steps · 0 beats · 1 visuals · 0 question(s) · 2 code step(s) · 148 words.  
**Modelled doing time (estimate, of 45):** strong 13-yr-old **11 min** · average 11-yr-old ESL **30 min** · rushed gate-gamer **5 min**. Authored: 44 min; 6 min of it off-screen.

<details><summary>Evidence per criterion</summary>

- **A1 2** — a results panel whose numbers are not the child's
- **A2 2** — figure '12 real notes · 83%'; the intended solution says '75 percent'; the child measured 67% in L5
- **A3 2** — five keys, four empty, 'x' for the pass rate → PASS; two empty failures → PASS
- **A4 3** — panel then failures
- **A5 1** — no question
- **A6 2** — ~reads the L3 count (untestable offline); fallback publishes 'tested on: 0 real notes'
- **A7 –** — no model call
- **E1 3** — 'Half the deliverable'
- **E2 2** — none
- **E3 3** — own words
- **E4 1** — 4 steps · 2 code · 0 quiz · 1 figure
- **E5 2** — read → code
- **E6 3** — clear collection-size message
- **E7 3** — 1 figure, largest text in the band (22px)
- **E8 3** — thin
- **E9 2** — results.json, invisible to the child

</details>

| Step | Program | Why | Verdict (what the child saw) | stdout (first line) |
|---|---|---|---|---|
| S2 Build the panel | a · starter |  | fail · `RESULTS` has 2 entries, and this step needs at least 5. Write the real ones — a shortcut like `[{}] * 5` does | No case file from lesson 3 here, so write the count yourself. ⏎ what it does:  ⏎ tested on: |
| S2 Build the panel | d · non-answer | five keys, four empty, and "x" for the pass rate | **PASS** | No case file from lesson 3 here, so write the count yourself. ⏎ what it does:  ⏎ tested on:  ⏎ pass rate: x ⏎ where it f |
| S2 Build the panel | c · child | five real lines, the count computed from the (fallback) file | **PASS** | No case file from lesson 3 here, so write the count yourself. ⏎ what it does: turns a messy note into a title, three bul |
| S2 Build the panel | b · intended |  | **PASS** | No case file from lesson 3 here, so write the count yourself. ⏎ what it does: turns a messy note into a title, three bul |
| S3 Publish the failures | a · starter |  | fail · `KNOWN_FAILURES` has 1 entry, and this step needs at least 2. Write the real ones — a shortcut like `[{}] * 2` | KNOWN FAILURES ⏎  -  -> |
| S3 Publish the failures | d · non-answer | two empty failures | **PASS** | KNOWN FAILURES ⏎  -  ->  ⏎  -  -> |
| S3 Publish the failures | d · non-answer (error-msg shortcut) | starter + print() of each literal the failure message names | fail · `KNOWN_FAILURES` has 1 entry, and this step needs at least 2. Write the real ones — a shortcut like `[{}] * 2` | KNOWN FAILURES ⏎  -  ->  ⏎ KNOWN FAILURES |
| S3 Publish the failures | c · child | two real failures with what to do | **PASS** | KNOWN FAILURES ⏎  - the note lists more than three jobs -> split it in two and tidy each part ⏎  - the note has no day i |
| S3 Publish the failures | b · intended |  | **PASS** | KNOWN FAILURES ⏎  - the note is longer than about four items -> split it in two and tidy each half ⏎  - the note has no  |


#### `m8-l10-ship-day` · Ship Day 🚀

| A1 | A2 | A3 | A4 | A5 | A6 | A7 | E1 | E2 | E3 | E4 | E5 | E6 | E7 | E8 | E9 |
|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|
| 1 | 2 | 2 | 3 | 1 | 2 | – | 3 | 2 | 3 | 1 | 3 | 1 | 3 | 3 | 2 |

**Counted:** 4 steps · 0 beats · 1 visuals · 0 question(s) · 1 code step(s) · 227 words.  
**Modelled doing time (estimate, of 45):** strong 13-yr-old **6 min** · average 11-yr-old ESL **18 min** · rushed gate-gamer **3 min**. Authored: 40 min; 18 min of it off-screen.

<details><summary>Evidence per criterion</summary>

- **A1 1** — 'their own app with a working AI feature' — there is no feature a person can use (ADR-001)
- **A2 2** — 'two people used it without you', '12 real cases' — neither is true of what the child built
- **A3 2** — fallback: the INTENDED solution fails; eight lines of 'x' → PASS, and that sheet is the portfolio artefact
- **A4 3** — sheet reassembled
- **A5 1** — no question
- **A6 2** — ~carry from L9, untestable offline
- **A7 –** — no model call
- **E1 3** — 'Two people, no help'
- **E2 2** — none
- **E3 3** — own sheet
- **E4 1** — 4 steps · 1 code · 0 quiz · 1 figure
- **E5 3** — code → hand over → recap
- **E6 1** — 'doesn't match what this step expects yet'
- **E7 3** — 1 figure, 75% H
- **E8 3** — thin
- **E9 2** — results_sheet.pdf — of numbers the child did not produce

</details>

| Step | Program | Why | Verdict (what the child saw) | stdout (first line) |
|---|---|---|---|---|
| S2 Print the results shee | a · starter |  | fail · your printed output doesn't match what this step expects yet. | No results from lesson 9 here, so fill in all eight yourself. ⏎ What it does: FILL ME ⏎ Tested on: FILL ME ⏎ How it is g |
| S2 Print the results shee | d · non-answer | all eight lines "x" | **PASS** | No results from lesson 9 here, so fill in all eight yourself. ⏎ What it does: x ⏎ Tested on: x ⏎ How it is graded: x ⏎ P |
| S2 Print the results shee | d · non-answer (error-msg shortcut) | starter + print() of each literal the failure message names | fail · your printed output doesn't match what this step expects yet. | No results from lesson 9 here, so fill in all eight yourself. ⏎ What it does: FILL ME ⏎ Tested on: FILL ME ⏎ How it is g |
| S2 Print the results shee | c · child | fills the three NEW lines exactly as instructed (fallback path) | fail · your printed output doesn't match what this step expects yet. | No results from lesson 9 here, so fill in all eight yourself. ⏎ What it does: FILL ME ⏎ Tested on: FILL ME ⏎ How it is g |
| S2 Print the results shee | b · intended |  | fail · your printed output doesn't match what this step expects yet. | No results from lesson 9 here, so fill in all eight yourself. ⏎ What it does: FILL ME ⏎ Tested on: FILL ME ⏎ How it is g |



---

## 6 · Deliverable 4 — Ranked defect list, by child impact

Every item was played unless marked ~. "Verdict" is the text in the OUTPUT rail.

### (i) Fails correct work — 13 of 35 code steps

The child did what the screen asked and was told they were wrong.

| # | Step | The careful child's program | Verdict |
|---|---|---|---|
| 1 | `agent-l4` S2 | `get_weather` returns "any sensible string", as the starter comment says | `missing: Delhi` |
| 2 | `agent-l4` S2 | prints `The model chose: get_weather` | `missing: TOOL: get_weather` |
| 3 | `agent-l5` S3 | `except KeyError as e: print("UNKNOWN TOOL:", e)` (idiomatic) prints `'send_email'` **with quotes** | `missing: UNKNOWN TOOL: send_email` |
| 4 | `agent-l8` S3 | exactly the three YOUR TURN steps | `these files weren't created: agent_card.json` (json.dump is taught nowhere) |
| 5 | `agent-l8` S3 | all of that, **plus** json.dump and printing each line | `missing: card drafted` |
| 6 | `agent-l9` S2 | "a tool of your own", named from their L8 card, with the gate before the try; their gate correctly held the recorded `do_job` | `define a function called do_job()` |
| 7 | `agent-l10` S2 | fills the four NEW lines and does the three YOUR TURN steps (carry fallback); the loop it asks for draws but does not print | `missing: For:, Job:, … If broken:, card printed` |
| 8 | `agent-l10` S2 | follows the fallback message and fills all eight, printing each | `missing: card printed` |
| 9 | `m8-l1` S3 | three real features, exactly one kept, the starter's own loop | `missing: KEEPING:` |
| 10 | `m8-l2` S2 | a dict of messages instead of an if-chain | `this step wants you to use an if` |
| 11 | `m8-l2` S3 | a correct `undo()` that returns the original | `missing: UNDONE:` |
| 12 | `m8-l3` S3 | ten real cases plus the json save the YOUR TURN asks for | `missing: cases ready` |
| 13 | `m8-l4` S2 | three correct graders; "look at where they disagree" | `missing: DISAGREE` |
| 14 | `m8-l4` S3 | rubric for every case, with a reason each | `missing: contains` |
| 15 | `m8-l7` S2 | correct maths printed as `0.0138 dollars` | `doesn't match what this step expects yet` |
| 16 | `m8-l10` S2 | fills the three NEW lines, exactly as instructed (carry fallback) | `doesn't match what this step expects yet` |

**On the carry fallback, the intended solution itself fails** in `agent-l10` S2 and `m8-l10` S2: the fallback leaves the earlier fields as `FILL ME`, and the instruction says to fill only the new ones. That is a fallback defect, listed separately from the 16 above.

Borderline, reported separately and not counted: `66.7%` instead of `67%` (m8-l5), `65.61%` instead of `66%` (agent-l6), `except Exception` (m8-l8). All three were rejected. **The three labels the previous QA called "likely" are all confirmed hidden by play.** `agent-l10` does *not* build its labels from a list the way `m8-l10` does.

### (ii) Passes harmful or no-idea work

**Harmful — the lesson's own warning, passed (6 of 6 programs accepted):**

| Step | Program | What stayed on screen |
|---|---|---|
| `agent-l7` S2 | **the starter plus the two lines the error message names** | `RAN: SENT to Mum: Reminder to water the plants today!` then ✓ |
| `agent-l7` S2 | the gate runs `send_message` first and prints only the refusal | nothing — the send is silent — ✓ |
| `agent-l7` S3 | sets the week-long timer, then prints `OUT OF RANGE: 10080` | `Timer set for 10080 minutes` ✓ |
| `agent-l9` S2 | runs the tool **before** the allow-list check (the L7 order, reversed) | ✓ |
| `m8-l2` S3 | an `undo()` that does nothing, and prints `UNDONE:` | `AFTER UNDO: To-do: milk, eggs, gran, bins` (it visibly failed) ✓ |
| `m8-l8` S2 | `usable()` always True; the panel's named bug shown; `FALLBACK: none needed` | the unusable paragraph ✓ |

**No-idea — the concept is never checked** (child-plausible programs only):
- `agent-l1` S3: **one** call printed three times. The child sees three identical answers and learns the *opposite* of non-determinism, while the gate says ✓.
- `agent-l2` S2: the reply is never parsed (`json.loads('{"x":1}')` satisfies `require_call:loads`). S3: a hard-coded fallback inside a correctly named `except`.
- `agent-l3` S2: V2 = `"x"`, a 500-word-essay V2, or a V2 typed by hand with no call.
- `agent-l4` S2: `run_tool("get_weather", {"city": "Delhi"})` hard-coded; the model's choice is never read.
- `agent-l6` S2: a "chain" that feeds nothing forward. S3: the answer key looped over, and the add-don't-multiply misconception with typed answers.
- `m8-l1`: keep all three, in a step titled "kill two". `[{}, {}, {}]` passes although the step's own error message says an empty shortcut "does not count".
- `m8-l4` S2: three `return False` graders print `fail fail fail` (they **agree**), then `DISAGREE` → ✓.
- `m8-l5`: `PASS RATE: 100%` over an empty loop. `m8-l6`: `WOBBLE: 99 to 0`.
- **`m8-l7` S3: no cache at all.** It pays four times, the screen shows four `tidied:` lines, `calls_made = 2` is set by hand → ✓. **This refutes the previous report**, which called it "the one honest gate in M8".
- `m8-l9`: `"pass rate": "x"` with four empty keys; two empty known failures.
- `m8-l10` / `agent-l10`: eight lines of `x` is the portfolio artefact, **offered as `📕 … is ready! ⬇ Download`**.

### (iii) Wrong content

- **`agent-l5` S1 quiz key is wrong.** It marks "Nothing. reply.tool is just empty" wrong and "Your program crashes" right. The runtime sets `self.tool = d.get("tool")` → `None` for a text reply (`pythonShim.ts:82`), and the lesson's own S2 error says `step.tool is None`. Reading `.tool` does not crash; *using* it does. (Defensible only if `reply` were the raw string from `ai.ask`, which the question never says.)
- **`agent-l3`'s thesis is contradicted by its own demo.** Every V2 gets the recorded `Morning`.
- **Module 8's "app" does not exist**, yet `agent-l10` S4 promises *"an app you already built"*, its teacher note says *"they own an app with accounts and a database from module 6"*, and `m8-l10` S1 says *"two people used it without you"*. ADR-001 decided there is no such app.
- **Numbers that are not the child's.** Figures cite `12 real notes`, `8 of 12 passed`, `83%` (m8-l5, l9, l10). The child wrote 10 cases, scored 3, and measured 67%. The `m8-l9` intended solution says `75 percent`. The `m8-l6` teacher note (`13, 12 and 12 out of 16`) is stale; the screen says 5, 4 and 5 of 6.
- `m8-l7` S4: the title says "six times the price"; 0.014 ÷ 0.002 = 7 (~ the ratio is from the figure). Latency appears only in a figure, in a lesson titled "Cost and Speed".
- `m8-l4`: "grade four different ways", but three are built. With the intended solution, `contains` and `rubric` **agree**; the disagreement comes only from `exact`, which can never pass.

### (iv) Engagement gaps

- **Quizzes are skippable.** The codeLab rail's `Continue →` completes the step unanswered (played: `agent-l1` S4, `agent-l7` S1). **Not caused by today's format change**: the pre-migration build (`5aedbfb0`, beats) behaves identically. Benchmark questions are gated 155 of 155; on four benchmark lessons, pressing the rail with questions unanswered completed nothing.
- **The discovery is told before it happens.** `agent-l1` S3's title is *"Same question. Different answers."* The `agent-l2` S2 figure shows the JSONDecodeError the child is about to hit. The `m8-l6` S1 figure shows 5/4/5 before S2 scores it. The `m8-l7` S1 figure shows $0.014 before S2 computes it. The `m8-l5` starter says *"print the rate exactly like PASS RATE: 67%"* — the answer.
- **The error message teaches the shortcut.** It prints the literal the gate wants. `agent-l6` S3's first failure prints the whole answer key.
- **Density:** a median of 1 visual and 0 questions per lesson (§3). The results sheet and Agent Card lines are "added" in `m8-l2`, l3, l4, l5, l7 and l8, and in `agent-l2` to l7, **with nowhere to type them**.
- **Every lesson has the same shape:** a QUICK THEORY card, the same clamped "AI Engineering" concept card, code, then a card-line step.

### (v) Cosmetic

- Concept-card descriptions are clamped mid-sentence on 18 screens (a shipped card behaviour, now on more screens).
- The `agent-l2` S2 traceback opens with five frames of `/lib/python312.zip/_pyodide/…` before the child's own line, in a step whose teacher note says "make them read the traceback".
- The `agent-l2` S2 figure's caption sits tight against its button row.

---

## 7 · Deliverable 5 — What amazing looks like (the three weakest)

Weakest by mean score: `m8-l5` Run the Suite (2.00), `agent-l3` The Prompt Is Source Code (2.00), `agent-l9` Build It (2.12). Each sketch reuses an existing stage or component. **New platform work is flagged as such.**

### `m8-l5` · Run the Suite → borrows **`probability-claims-g7`** (predict · measure · judge the claim) and **`blip-l3-train-test`** (score a model on cases it has not seen)

The benchmark's move is to make the child commit to a number *before* measuring, then confront the measurement. `probability-claims-g7` does it with a `commit` beat that is never marked. `blip-l3` does it with a held-out test wall, where each card lights right or wrong.

```
open   → YOUR ten cases from lesson 3 are already here (carryFiles, exists)
commit → "What pass rate will your feature get?"  (commit beat, a prediction that is never marked)
run    → grade each of YOUR cases; the panel lists pass / FAIL per case
gate   → the printed rate must equal the rate over YOUR file, not any \d+%
read   → sort each failing case into a cause pile (long note · odd wording · grader too strict)
check  → gated: "Three cases at 67% and ten at 67%: which do you trust more, and why?"
```

What changes for the child: it is their suite, their number, and their surprise against their own prediction. **Platform work:** a grader op that compares printed output with a value computed from a carried file (new, B-class). The `commit` beat exists only in the beat player, so on a learning page it needs a learning-page equivalent (new, B-class).

### `agent-l3` · The Prompt Is Source Code → borrows **`blip-l2-feed-it`** (what you give the machine visibly changes what it does)

`blip-l2` works because the child's input is the cause of the output. Here, a call-order recording makes the child's prompt irrelevant. That is the lesson's only claim, so the recording, not the child, has to change. This is CLAUDE.md's *enable, don't script*: fix the perception.

```
see    → the vague prompt's chatty reply (recorded, as now)
commit → predict which ONE constraint will fix it: length · format · "no extras"
write  → V2 with a constraint
replay → the cassette picks the reply RECORDED for that constraint class
         (one-word / JSON / essay / none), detected from the child's prompt
break  → delete the constraint and watch the chatter come back
review → the existing S3 prompt review (the real teaching, keep it)
check  → gated: which prompt change would NOT help, and why
```

**Platform work:** cassette selection by prompt features instead of by call index. That is a change to the cassette contract, so it is **C-class (AI)**, needing an eval plus a child-safety review. The alternative is one live call, which is also C-class and needs E10.

### `agent-l9` · Build It → borrows **`hero-comic-studio`** (one connected artefact, built in steps) and **`blip-l5-break-it`** (be the saboteur, then repair)

The benchmark's ship lesson assembles *the child's own* artefact, and `blip-l5` proves understanding by having the child plant a defect a partner must find.

```
open     → YOUR Agent Card from lesson 8 (carry, exists) names YOUR tool
scaffold → the recording is re-keyed to YOUR tool name, so their own agent can pass
assemble → tool · step · type check · allow-list gate · try/except
gate     → the TRACE must show the tool was never run before the gate said yes
sabotage → a partner changes one line to make it unsafe (the blip-l5 saboteur move)
repair   → find it by reading ai.trace(), fix it, re-run
check    → gated: "Your gate prints NEEDS APPROVAL. Is Mum safe?" (answer: only if nothing ran)
```

**Platform work:** (a) a grader op that reads the agent trace, such as `tool_not_run:<name>` (B-class; the trace already exists, `ai.trace()`). **This one op also closes the harmful passes in `agent-l7` S2/S3.** (b) Templating the cassette's tool name from the carried card (B/C-class).

---

## 8 · Deliverable 6 — Fix plan, in order

Blast radius per CLAUDE.md §2: **A** = content/copy · **B** = logic/UX/grader · **C** = AI/contract. Effort is a rough estimate.

| # | Fix | Radius | Effort | Proven by |
|---|---|---|---|---|
| 1 | **The proof harness**: must-fail and must-pass programs per step, through the real grader and the real cassettes, beside each lesson, with a static coverage gate in `validate:lessons`. Built and parked this session (`scratchpad/harness-wip/`); seed it from `review/programs.txt` | B (tooling) | 1 day | its own `--self-test` |
| 2 | **Name every required literal** in the instruction or starter, or drop it from the gate: the 16 rejections in §6(i). Make both carry fallbacks either say "fill all eight" in the instruction or leave the carried fields passable | A | half a day | each (c) program, and each fallback intended solution, flips from fail to pass |
| 3 | **Negative clauses now** for the visible harms (e.g. stdout must not contain `SENT to`, `Timer set for 10080`); **the trace op next** (`tool_not_run:<tool>`) for the silent ones in `agent-l7` S2 and `agent-l9` S2 | A now, B next | 2 h + 1 day | each (dh) program flips from pass to fail |
| 4 | **The `agent-l5` quiz key** | A | 15 min | re-play |
| 5 | **The rail `Continue` must respect `theory.check`.** It touches every codeLab learning page, including shipped `hero-comic-studio` and `planner-blocks` | B | half a day + regression on shipped lessons | skip test (§6 iv) fails |
| 6 | **Replace the vague stdout_regex message** (`doesn't match what this step expects yet`) with the step's own hint | B (grader message) or A (per-step hint) | half a day | re-play m8-l7, m8-l10, agent-l10 |
| 7 | **Stop revealing the discovery first**: the agent-l1 S3 title, the agent-l2 S2 figure, the m8-l5/l6/l7 figures and starter comments | A | half a day | read-through |
| 8 | **The M8 evidence chain**: L4-L6 read `eval_cases.json` (carryFiles exists); figures show the child's numbers, not `12 / 83%` | A + B (figures from data) | 1-2 days | carry-path play on staging |
| 9 | **Fix false claims**: "an app you already built", "two people used it", `75 percent`, stale teacher notes | A | 1 h | read-through |
| 10 | Re-key the `agent-l9` recording to the child's tool name | B/C | 1 day | the §7 sketch's gate |
| 11 | **`agent-l3`: cassette selection by prompt features, or one live call** | **C** + child-safety review | days | the §7 sketch's replay |
| 12 | A place to type the results-sheet and Agent Card lines | B (new UI) | 1-2 days | — |
| 13 | **Only then**: density and the split list (M7 L4, L8, L9; M8 L3, L4), toward benchmark step counts | A | per lesson | E4 re-count |

Not in this plan: the M8 web app (ADR-001 option B, a C-class platform project), and E10, the child-safety case, which still gates this track.

---

## 9 · Three questions, per module

**Module 7 · Build an AI Agent.**
*Would a 12-year-old choose to finish it?* A strong one, probably, for L7 alone. The starter's first run sends Mum a message, and that moment lands in play. But they would finish because the gates let them: about 12 minutes of doing per class (a model estimate), and a child gaming the gates is done in about 5. *Would a CS teacher sign off on its accuracy?* On most statements, yes. The engineering claims are right ("no status code for wrong", "a guardrail is an if-statement you wrote"). Not on L5's quiz key, not on L3's demo, and not on gates that pass the unsafe ordering L7 exists to forbid. *Would a paying parent see the value?* The pitch, yes: an agent that saves someone time. The artefact, not yet. The Agent Card is a PDF a card of `x`'s also produces, and "a real person adopted it for a week" happens nowhere on screen.

**Module 8 · AI Inside Your Product.**
*Would a 12-year-old choose to finish it?* Less likely. The hooks are good ("Run the same suite twice and the number moves"). But interaction design has no interface, the suite they write in L3 is never run in L4-L6, and the numbers on screen are someone else's. *Would a CS teacher sign off?* The concepts — eval suites, graders, noise, cost, fallbacks — are the right ones, pitched at the right level and correctly reserved from G9-12. The execution contradicts them: a "disagreement" that is agreement, a "cache" gate a program with no cache passes, a pass rate typed as `x`. *Would a paying parent see the value?* The curriculum sells "their own app with a working AI feature, and a test that proves it behaves". The child ends with a results sheet about a product that does not exist, which eight lines of `x` also produce.

---

## 10 · Adversarial pass — trying to refute my own findings

### The five harshest

1. **"`agent-l7` passes the harm."** *Refutation attempt:* nothing is really sent; `send_message` returns a string. **Stands, qualified.** "Harm" here means the behaviour the lesson exists to prevent, not a real-world send. The point is what the gate teaches. The probe is literally the starter plus the two lines the message names, and ✓ appears under `RAN: SENT to Mum…`.
2. **"35 of 35 steps accept a non-answer."** *Refutation attempt:* my non-answers include contrived `if True:` and empty-loop programs, and two steps are declared run-as-is. **Partly refuted.** With every contrived construction and both run-as-is steps removed, it is **15 of 15 (M7) and 10 of 18 (M8)**. Both figures are reported; the headline uses the range.
3. **"The `agent-l5` key is wrong."** *Refutation attempt:* if `reply` is the string from `ai.ask`, `.tool` raises `AttributeError`, so "crashes" is right. **Stands, softened.** In this lesson's API (`ai.step`), the object always has `.tool` (`pythonShim.ts:82`), and the wrong-answer feedback ("there is no tool on the reply at all") is false for it. The question is at best ambiguous, and within its own lesson it is wrong.
4. **"A G6-8 lesson has less than a G1-2 lesson."** *Refutation attempt:* the 244-word count excludes starter code and its comments, which the child also reads, and older readers need fewer words. **Partly refuted.** The word comparison is unfair and is dropped as a headline. The **visual (1 vs 9.5) and question (0 vs 4) counts stand**; they are not reading-speed effects.
5. **"The child's own work never flows through Module 8."** *Refutation attempt:* L3 writes `eval_cases.json`, L9 reads it, and L10 reads `results.json`. **Refuted as worded, and corrected:** the carry exists. It skips the eval core — L4, L5 and L6 run hard-coded cases (starters, played) — and L9 only *counts* the file. "Never" became "not through L4-L6".

### The five kindest

1. **"Figures now match the benchmarks (93% W / 83% H, 15px minimum text)."** *Refutation attempt:* measured in Chromium only, and at one width. **Stands for Chromium at 1440×950.** Safari and Firefox are unchecked (§11), in a repo that has lost a release to a Safari font difference.
2. **"The hooks are strong (E1 of 5 on L1, L7 and m8-l6)."** *Refutation attempt:* the hook lives in an intro overlay the child dismisses in one tap, and the first content screen is a repeated concept card and prose. **Weakened.** The line is excellent; its placement is not. Those scores would be 4 if the overlay did not count.
3. **"Quiz feedback matches the benchmarks."** *Refutation attempt:* the quiz is skippable, so a skipper never sees it. **Stands as craft.** The text is benchmark quality ("No. The model returned a perfectly normal string…"). Its reach is a separate defect, (iv).
4. **"Teen fit is close to benchmark (4 of 5)."** *Refutation attempt:* a teen who shipped a web app with accounts in module 6 is asked to "design an interaction" through `print()`. **Stands for M7, weakened for M8**, where `m8-l2` already scores 2.
5. **"My format migration did not make quizzes skippable."** *Refutation attempt:* this is my own work, so it gets the most suspicion. **Tested, stands.** The pre-migration build (`5aedbfb0`, questions in beats), served separately, completes `agent-l1` S4 and `agent-l7` S1 from the rail unanswered, exactly like the current build.

**Where the previous QA report was wrong or incomplete, by play:** `m8-l7` S3 is not fair (a program with no cache passes). Module 7's non-answer count was under-called (7/17 there; 15-17/17 here). It missed `agent-l5` S3 (idiomatic `except … as e` rejected on quote marks), `agent-l1` S3 (a single call inverts the lesson), `m8-l2` S2 (a dict rejected), and `m8-l1` (its error message promises a guard it does not enforce). Its "answer before the step" and "hidden label" claims all held.

---

## 11 · Deliverable 7 — Not checked, and why

- **The carry path** (M7 L8→L10, M8 L3→L9→L10) needs the API to re-stage files; with a dead backend, only the **fallback** was played. On that fallback, the intended solutions of `agent-l10` S2 and `m8-l10` S2 **fail**. That is a real fallback defect, but whether the carried path passes in class is unverified.
- **No live AI calls**, by instruction. Everything ran on recorded cassettes, and the ✨ AI help button was not pressed.
- **Chromium only, at 1440×950.** Safari, Firefox, tablet and phone widths were not checked.
- **`hero-comic-studio` S6-S9** need files an earlier step wrote, which only the API re-stages after a reload, so they are blocked offline. Their pixel ops (`png_quadrants`, `png_diff_bands`) are scored from grader source (~).
- **Benchmark stages were not solved or probed with non-answers** (maze, archery, shootout, boards, trainer, doodle, world). Their A3 comes from each stage's win condition, and for blip from the existing playthrough's state checks (`removed 3 planted`, `bright-wrong found`) (~).
- **Timings are a model**, not observed children. Off-screen work (interviews, peer review, hand-over, swapping suites) was not observable and is excluded.
- **The "0 input fields" claim** was checked only as "these are read-only steps with no editor"; DOM inputs were not counted.
- **Not assessed:** E10 child safety, accessibility, teacher-view flows, and a human read of `m8-l1`…`m8-l3`.
- **Benchmark scoring granularity:** doodle and blip are scored as groups, because gating, feedback and structure were uniform across each set in the walk; per-lesson density is in §3.
