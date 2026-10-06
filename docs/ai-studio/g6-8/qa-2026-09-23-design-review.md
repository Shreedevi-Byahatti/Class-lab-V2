# Design review · AI Studio Grades 6-8 (Modules 7 & 8)

**Date:** 2026-09-23 · **Branch:** `agent/ai-studio-g6-8` @ `ef8e8b1e` · **Scope:** 20 lessons,
81 steps, 873 authored minutes. No code changed.

> **To commit:** copy to `docs/ai-studio/g6-8/qa-2026-09-23-design-review.md` on
> `agent/ai-studio-g6-8`. Written from a different worktree, so it could not be placed directly.

An earlier pass reviewed correctness, gate strength and safety; its seven findings were fixed in
`196297e6` and independently re-verified (§8). **This document is the other half: how the lessons
are designed, illustrated, structured and connected** — the questions that pass did not ask.

Method: three parallel code reviews (diagrams, narrative/continuity, instructional design), plus a
hands-on pass driving the lessons on a production build as a student.

---

## The one-line verdict

**Modules 7 and 8 are a well-argued curriculum delivered as an anthology of twenty technical
essays. The arc is excellent. Everything inside the step — the worked example, the picture, the
hint, the check, the memory of last week — is missing.** Nothing here is a content problem; the
writing is the best in the repo. It is a *staging* problem, and almost all of it is fixable with
machinery this repo already owns and has already paid for.

---

## 1. The number that frames everything

A single **Grade 8 maths lesson** carries more teaching than **ten Grade 6-8 AI lessons combined**.

| | `linear-plans-g8` (1 lesson, G8) | `agent-l*` (10 lessons) | `m8-l*` (10 lessons) |
|---|---|---|---|
| theory beats | **38** | 20 | 16 |
| story beats | 6 | **0** | **0** |
| cliffhanger / recap / celebrate | 1 / 1 / 1 | **0 / 0 / 0** | **0 / 0 / 0** |

Against the G1-2 module that shipped to production:

| | doodle (G1-2) | agent (M7) | m8 (M8) |
|---|---|---|---|
| beats per step | **1.94** | 0.49 | 0.40 |
| figures per lesson | **9.9** | 1.7 | 1.4 |
| steps with **zero** teaching panel | **0%** | 61% | 65% |
| gradeable questions | **46** | 3 | 2 |
| hints authored | **80** | **0** | **0** |
| `stepType` rhythm | 7 types | **none** | **none** |

`hints: 0 across 81 steps` is not an approximation. It is the literal count.

---

## 2. Content design — what's wrong inside the step

**There is no "we do".** 0 of 81 steps contain a worked example followed by a parallel exercise.
The modal lesson is: read a panel -> you-do -> you-do -> read a panel. The only scaffold is
carry-forward (13 step-pairs where the next starter is the previous solution) — real and good, but
it helps at step *n+1*, never at step *n*, which is where every new idea lands.

**The load cliff is lesson 4 of 20.** `agent-l4/register-tool` asks for **six new API symbols** —
`@ai.tool`, `ai.step`, `step.type`, `step.tool`, `step.args`, `ai.run_tool` — a Python decorator and
a branch on a union-typed return, in 16 minutes, **with no example of `@ai.tool` anywhere the child
can see before they must write it.** Every lesson either side introduces 0-1 new symbols. That is
not a ramp; it is a cliff.

**Terms used before they are explained** (the rule `doodle-vocab-check.mjs` enforces for G1-2, and
which the band's own DESIGN.md restates as *"real terms at first use"*):

| term | where it first appears |
|---|---|
| **rubric** | inside `starterCode` as `def grade_rubric(...)`, then the child is asked to *choose* it — the word appears in no beat, body or instruction anywhere |
| **latency** | once, in a `whatYoullLearn` bullet; never defined |
| **blast radius** | as a step *title*; never unpacked |
| **guardrail** | in a lesson *titled* Guardrails, its only appearance in child copy is inside one correct answer's reveal text |
| **allow-list** | in parentheses, then required by a validator two lessons later |

And three terms the docs promise to teach are never said to the child at all: `schema`,
`temperature` (a tagged concept card the child unlocks — observed rendering — for a word that
appears zero times in twenty lessons), and `regression`.

**Timing drift:** Module 8 authors **423 minutes against 450 declared** — 27 minutes of
un-designed class time, in the weeks the risk register calls the churn window.

**Hands-on ratio**, computed the way `doodle-pacing-check.mjs` does: band mean **56%**
(M7 50.5%, M8 62.5%). **Six of twenty lessons fall under the repo's own 45% floor** — M7 L1, L3, L8,
L9, L10 and M8 L10. The worst is `agent-l3` at **31%**: 31 of 45 minutes with hands off the keyboard,
in the lesson titled *The Prompt Is Source Code*.

---

## 3. Illustration and diagrams

The figures that exist are competent and all 31 resolve — no dangling references, no placeholders,
consistent house style. Several are genuinely good: the L1 roadmap (the module on one page, future
boxes ghosted with their lesson number), the L7 guardrail decision flow (green *allowed / it runs*,
red *refused / and logged*), and the L1 "three answers, one false, all 200 OK" figure.

**Classified strictly** — *mechanism* (you learn from the picture; cover the caption and it still
teaches) vs *structure* (boxes restating the prose beside them) vs *data* vs *decoration*:

| | mechanism | structure | data | decoration |
|---|---|---|---|---|
| Module 7 (17 figures) | 5 | 10 | 1 | 1 |
| Module 8 (14 figures) | **2** | 8 | 4 | 0 |
| G1-2 doodle (52 figures) | **~32 (62%)** | ~18 | — | ~2 |

**Module 7 is not the weak one.** Its best figures — the parse trap (two strings with the *same*
highlight box landing on `"31"` in one and `" t"` in the other), the JSON-wrapped reply drawn as
literal bytes, the three answers each returning 200 OK with one marked false — are as good as
anything in the G1-2 set. The weakness is concentrated in **Module 8 (2 of 14 mechanism)** and in
**the spines**: 8 of the band's 31 figure keys are two components rendered eight times.

What the G1-2 work does that these don't:

- **Wrong case beside right case, same object, one attribute changed** — the identical triangle
  drawn twice, one wobbly and correctly labelled, one neat and wrongly labelled. Here the two sides
  are usually different words in different boxes.
- **The central noun drawn in its OFF state** — the learner rendered grey and "not taught". Neither
  module ever draws the model or agent as absent or stubbed; failure is a red rectangle with the
  word "crash" in it.
- **A noun kit with enforced identity across lessons** — *"lesson 7's circle is visibly the same
  circle as lesson 2's."* Here the kit is a rounded rectangle whose identity is the string inside it.
  There is nothing to recognise across ten lessons except a fill colour.
- **Before/after with the old state dimmed and the change ringed.** One such figure exists in the
  whole band.

**Two concrete defects, both verified:**

1. **Module 7's most important arrow points backwards.** `AgentDiagrams.tsx:299`, the step captioned
   *"it does not act. it ASKS"*: `<HArrow x1={336} x2={176} …>`. `HArrow` always draws its head at
   `x2` pointing right, so with `x2 < x1` the line travels leftward and the arrowhead points back
   the way it came. It is the only reversed `HArrow` in either file.
2. **The visuals gate inspects 17 of 31 figures.** `agent-visuals-check.mjs` globs both
   `agent-l*` and `m8-l*` (`:57`) but hardcodes `TSX` to `AgentDiagrams.tsx` (`:25`), so its
   caption-uniqueness rule silently no-ops for all 14 Module 8 figures while reporting "31 figures".

**Where they sit is as much the problem as what they are.** All 18 Module 8 code steps have zero
beats and zero figures — the moment the child opens the editor, teaching stops. Eight of twenty
lessons carry exactly **one** panel for the whole 45 minutes. And the most visual skill in the module
— twelve minutes on reading an execution trace — has no figure at all.

The `agent-spine-1/4/7/9` progressive reveal is genuine technique (future boxes ghosted at 0.28
opacity, labelled with the lesson that will fill them) and the best thing in the visual system. But
it appears in only 4 of 10 lessons, its boxes don't match the four pieces the build lesson names,
and its final caption — *"Every box on this picture is yours"* — is false on its own drawing, which
still contains the model box.

---

## 4. Connection between lessons — the sharpest finding

**The software has no memory of the child between two adjacent classes.** Across all 20 lessons the
complete set of carry-shaped keys is `['cassette', 'starterCode']`. No `seedAssets`, no `inputIds`,
no ledger, no shared filename. (`seedAssets` exists in the schema and is used by the comic lessons —
it simply isn't used here.)

The Agent Card is the intended spine. The design doc says it is *"created in L2 so it cannot be
cut"* and *"on screen for the rest of the module"*. In the shipped module it first appears in **L8
of 10**, there is no Agent Card component anywhere in the client, and lessons 2-7 only *instruct the
child to write a line on paper*.

Then, on ship day:

```python
# agent-l8 (class 8)                  # agent-l10 (class 10)
FOR_WHO   = "FILL ME"                 FOR_WHO    = "FILL ME"
THE_JOB   = "FILL ME"                 THE_JOB    = "FILL ME"
NOT_DOING = "FILL ME"                 NOT_DOING  = "FILL ME"
STEPS     = 0                         STEPS      = 0
                                      WHEN_WRONG = "FILL ME"   # (lesson 5)
```

**L10 does not load L8's card. Every field is reset**, with comments citing lessons 5, 6 and 7 whose
files the child no longer has. A child who missed a class, or is on a different classroom iPad, has
no recovery path. This is the exact failure `client/src/lib/blipCarry.ts` was written to fix for
Grades 3-5, whose header says it plainly: *"a classroom is shared iPads… so this is the common case,
not the edge."*

Module 8 connects to Module 7 through one spoken question (*"Did they use it? Did it save them any
time?"*) with no field, no storage and no reference to the child's own agent.

**This was specified and skipped, not overlooked.** `engineering-track.md` G6 names the fix —
*"one append-only ledger across all 30 classes, modelled on `client/src/lib/doodle/fold.ts`"* — and
puts it on the critical path *"before L2"*. Nine lessons shipped past that gate. G42 (a place for the
week-later report to land) and G41 (a surface that shows the weekly artefact to a parent) are also
unbuilt.

**Verdict: this is an anthology, not a series.** The curriculum order is real and well argued. The
product doesn't know it.

---

## 5. Is a storyline required, or possible?

**Possible, already solved in this repo for this exact age, and never actually ruled out.**

The platform ships story onboarding for **29 lessons — including Grade 7 and Grade 8**. So "too old
for story" is not the house position. What those files record is a *different shape* of narrative
for teenagers:

> *"There is no mascot and no villain here. G7 opens on a real problem and a real decision instead of
> a story… Step 1 then takes that decision and locks it, and the lesson hands it back at minute 44."*
> — `probability-claims-g7-slides.ts`

> *"The frame is a person, not a price sheet: Ria, the student's older cousin, just got her first
> phone and asks THEM to pick her plan."* — `linear-plans-g8-slides.ts`

Both note an **aged-up art register**: *"realistic teenage proportions, no oversized heads, a cooler
palette… chosen from rendered samples rather than from adjectives, because picking a register by
description is how a lesson ends up in the wrong voice."*

**Was story deliberately rejected for this band? No.** A complete G6-8 world was designed — the
Oracle (`_superseded/DESIGN-oracle-SUPERSEDED.md`), with an explicit argument about this age:
*"Grades 3-5 had SlopWorks because 8-year-olds need an external antagonist. At 11-14 the antagonist
is your own machine being believed, which is more interesting, more true, and needs no cartoon."*

It was superseded by a **curriculum scope** replan — correctly, because its content (an n-gram
predictor) was AI-literacy, not software engineering. Its *narrative architecture*, which was
independent of that content, was deleted in the same motion, unremarked. The entire recorded basis
that replaced it is two lines:

> *"**5 · Register: engineer to engineer.** Real terms at first use, no mascot, no baby-talk."*

That says **no mascot**, not no story. The two are different decisions, and the G7 file proves it —
it also says "no mascot and no villain", and still ships seven story beats.

**Recommendation: don't build a world. Build the spine already designed.** Module 7 already *has*
the person — L8 interviews a real human, L10 hands the agent to them. It just never opens with them.
Name them in lesson 1, keep them present on the card, hand over to them on ship day. That is the
G7/G8 pattern exactly, and adoption is one registry entry in `onboarding.ts` plus one slides file.

---

## 6. Avenues the first pass missed

1. **The prerequisite gap.** The lessons credit the child with *"fifty classes with AI switched
   off"* and *"you met `await` in module 5"*, and reference prior modules **23 times**. They demand
   real Python: `for` (14 steps), `if` (8), `try/except` with named exception types (6), function
   defs, dict access, `json.loads`. But `coding-g6-8-paid` ships **only these two AI modules** —
   Modules 1-6 of that band (Algorithms, Reading Code, Python Properly, Frontend, APIs, Storing
   Things) do not exist on ClassLab. **Whether this is a problem depends on a business answer: is AI
   Studio sold standalone, or as the back half of a 150-class band you intend to build?** Today the
   lessons assume the latter and the catalog delivers the former.
2. **Assessment.** 5 gradeable questions in 81 steps. **0 of 18 declared concepts is assessed by any
   question.** Zero checkpoints — against `docs/paid-experience/differentiation-and-checkpoints.md`,
   which specifies two per lesson (a mid-lesson Compass Check and an end Quick Check with reteach
   gates). Twenty lessons ship zero of forty. After 20 classes the product knows which validators
   passed; it does not know whether the child understood anything.
3. **Differentiation.** 0 hints, 0 stretch items, 0 extensions across 20 lessons. The fast child
   finishes the 18-minute build step at minute 8 with nothing to do. The slow child hits a
   five-clause conjunctive validator with no partial credit and no hint — their only route out is
   the teacher reading the whole answer aloud. The `MilestoneCelebration` mechanism (a mid-lesson
   "stop here or continue" card) is built, live, and used by exactly one project in the repo.
4. **The first-time teacher.** 81 teacher notes, mean 39 words. **1 of 81** carries a timing cue.
   **0 of 81** carry a stuck protocol. A non-programmer cannot run lesson 4 cold — nothing anywhere
   tells them what a decorator is, on the step where six of the module's seven new symbols land.
   (`teacherKey.teaches` is 81/81 and is the strongest teacher artefact here.)
5. **Module 9 compounds this.** Its plan explicitly depends on continuity — *"the Film track's
   default subject is something real the child already owns: the agent from module 7, the app from
   module 8"* — i.e. it assumes a spine that does not persist.
6. **Titles.** 16 of 81 step titles exceed the repo's 23-character rail limit (longest 34).
7. **Polish from the fix pass:** 3 of 15 steps now show the recorded-replay disclosure twice (once
   in `instructions`, once in `body`).

---

## 7. What I'd do, in order

| # | Move | Cost | Why |
|---|---|---|---|
| 0 | **Fix the reversed arrow** (`AgentDiagrams.tsx:299`) and **point the visuals gate at both diagram files** (`agent-visuals-check.mjs:25`) | Minutes | A figure currently teaches the opposite of the mechanism; a gate currently reports on figures it never read |
| 1 | **Build the ledger (G6)** — one append-only store on `lib/doodle/fold.ts`'s model; each lesson appends one card fact; L8/L10 *render* it instead of re-prompting `FILL ME` | Real build, already specified | Converts the anthology into a series. Fixes ship day, absence, and shared devices at once |
| 2 | **Rescope the four G1-2 quality gates to be engine-agnostic** (vocab, assessment, pacing, titles) | Small | The only fix that stops this recurring. All four are hardcoded to doodle ids, so these modules shipped outside every pedagogical gate the repo owns |
| 3 | **Add a worked example to the six highest-load steps**, starting with `agent-l4/register-tool` | Content | The load cliff is the most likely classroom stall |
| 4 | **Define `rubric`, `latency`, `blast radius`, `guardrail`, `allow-list` at first use**; drop or teach `temperature` | Hours | Breaks the band's own stated rule today |
| 5 | **Retype six existing forward-looking sentences as `cliffhanger` beats** and write ten look-back openers | A string change + 10 captions | Cheapest continuity win; the renderers already exist |
| 6 | **Name the person in lesson 1** (G7/G8 pattern) via one `onboarding.ts` entry | Small + art | Gives ten weeks a reason to care without inventing a world |
| 7 | **Add checkpoints and hints** per `differentiation-and-checkpoints.md` | Medium | Nothing currently tells a teacher who needs reteaching |
| 8 | **Decide the prerequisite question** (§6.1) | A decision, not a build | Changes what Module 7 lesson 1 may assume |

Items 1, 2 and 8 change the trajectory. The rest is content work that can follow.

---

## 8. Correctness pass — status

The seven findings from the earlier review were fixed in `196297e6` and re-verified independently:
the 4.3x cost error is gone everywhere (including a dependent figure the fix note didn't mention),
the `FILL ME` guard is on both Module 7 card steps, all 15 cassette steps now disclose the recorded
replay **in a surface that renders**, L6's three number systems are reconciled, both dead collection
clauses now bite, and the safety conclusion is corrected with E10 restored as gating this track.

Gates green: `typecheck` · `validate:lessons` **59 projects** · `test:client` **90/90** ·
cassettes 12 real · 31 figures · consistency.

**Two items remain open from that pass:** the concept cards `debugging` (4 lessons, still G1-2
voiced) and `prompt-engineering` (still image-generation voiced, on the prompts lesson — used by
only one lesson repo-wide, so rewording is free); and `agent_calls_min`, a deliberate B-class
decision rather than an oversight.

---

## Addendum · what was actioned on receipt (2026-09-23, added when this was filed)

This review is kept **verbatim** as the source of record. It was written from another
worktree and says "no code changed", which was true of the review. Two of its findings
were verified and fixed the moment it arrived, so this addendum records that rather than
editing the review to match:

| finding | verified how | status |
|---|---|---|
| §3 · the tool-loop arrow points backwards | `HArrow` drew its head as a polygon whose tip sits at `x2` with the base 10px to its **left**, so a right-to-left arrow carried a right-pointing head. Exactly **one** call site in the repo passes `x2 < x1` — and it is the "it does not act, it ASKS" reply, module 7's central mechanism. | **Fixed.** The primitive now points the way it travels; blast radius was that one arrow, so no shipped lesson changed. |
| §3 · the visuals gate reports 31 figures while reading 17 | `agent-visuals-check.mjs` read captions from `AgentDiagrams.tsx` only, so its "no slide repeats its figure" rule had never once run against module 8's 14 figures. | **Fixed**, and it immediately caught a real repeat the moment it could see: `m8-l8-wrong-answer/every-day` restated its figure's caption almost verbatim. Rewritten. |

Everything else in this review stands as written and is **not** actioned: the ledger, the
worked example ("we do"), the hands-on floor, the storyline decision, the engine-agnostic
rescope of the four G1-2 quality gates, and the prerequisite question about whether
`coding-g6-8-paid` ships standalone or as the back half of a 150-class band.

The last of those is the one the review asks for a decision on, and it is not an
engineering call.
