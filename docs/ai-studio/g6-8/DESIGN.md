# AI Studio · Grades 6-8 (Senior Champs) — modules 7, 8, 9

**Date:** 2026-09-22 · **Status:** plan · **Branch:** `agent/ai-studio-g6-8`
off prod `72ea4dc8` · Source of truth for scope: *CodeAI Studio · Grades 6-8
(Senior Champs)*, 150 classes / 14 modules / 5 tracks.

**Scope, fixed by the curriculum, not by me:**

| # | Module | Classes | The tangible outcome the curriculum sells |
|---|---|---|---|
| **7** | **Build an AI Agent** | **66-75 (10)** | **an agent that automates a real task and saves somebody real time each week** |
| **8** | **AI Inside Your Product** | **76-85 (10)** | **their own app with a working AI feature, and a test that proves it behaves** |
| **9** | **Longer-Form Media** | **86-95 (10)** | **a produced explainer film, or a released EP with artwork, to a publishable standard** |

30 classes, 30 lessons, 1:1. Band theme: **engineer with the machine** — "the
child moves from making things to building software other people rely on."

Platform work: [`engineering-track.md`](./engineering-track.md). Ground truth
on the two shipped AI modules: [`../STATE-2026-09-22.md`](../STATE-2026-09-22.md).
The earlier "Oracle" plan in `_superseded/` was written before this outline was
available and is wrong for this band.

---

## 1. What class 66 knows — and why it changes everything

This is not an AI-literacy cohort. By class 66, per the outline, the child has
**shipped six products**:

| Module | Classes | What they now own |
|---|---|---|
| 1 · Algorithms and Efficiency | 1-8 | search, sort, **Big-O**, choosing an approach |
| 2 · Reading Code | 9-15 | tracing unfamiliar code, naming and structure, **judging AI output — reviewing generated code as if a stranger wrote it**, giving and taking a review |
| 3 · Python, Properly | 16-28 | lists/dicts/sets/tuples, functions, files, **errors and exceptions**, modules, **classes**, **testing**. Ships a CLI tool other people install |
| 4 · Frontend Engineering | 29-41 | semantic HTML, flexbox/grid, responsive, JS + DOM, forms, accessibility, **deployment** |
| 5 · Talking to the Internet | 42-53 | **APIs, JSON, requests/responses/status codes, async, handling failure, keys and limits** |
| 6 · Storing Things | 54-65 | data modelling, tables and relationships, **CRUD**, **users and accounts**, hashing |

> **"AI is restricted through the entire Languages track, modules 3 to 6. That
> is 50 classes where the child types the code and explains it. Full command
> from module 7."**

Five consequences, and the first two are the whole design:

**1. They already know how to call an API. Module 7's real subject is that
this one is different.** Everything they learned in module 5 half-breaks: the
same request returns a different response; there is no status code for *wrong*;
the failure mode is a confident, well-formed lie, not a 500. **The spine of
Module 7 is therefore: *you know how to call an API — this one lies to you and
never errors. Engineer around that.*** That framing is available to us and to
nobody else, because no other curriculum's students have shipped an API app
first.

**2. Do not teach them what AI is.** They have already reviewed AI-generated
code as if a stranger wrote it (module 2) and been kept off AI for 50 classes.
The Grades 3-5 module (`blip-*`) exists to explain training, bias and
hallucination; **none of that is Module 7's job**. Where a mechanism is needed,
name it in one line as an engineer would and move on.

**3. Full command starts here, and that is a dramatic beat worth spending.**
Fifty classes of typing it by hand, then the handcuffs come off. Lesson 1 of
Module 7 should feel like that, and the rule it replaces the ban with is:
*you may use it, and you are accountable for what it does.*

**4. Every maths and CS tool is in band.** Percentages, ratios, probability,
Big-O, compounding error, cost per unit. Module 7 L6 computes
`0.9⁴ = 0.66` and that is an in-band, load-bearing calculation.

**5. Register: engineer to engineer.** Real terms at first use, no
mascot, no baby-talk. `docs/grade78-demo-analysis.md` already set this bar:
*"Name real concepts ('this is a function; engineers call this DRY'), drop the
baby-talk."*

---

## 2. The thumb rule: a portfolio-worthy project by the end of every module

**This is the rule the whole band is built against, and it is the reason
Grades 3-5 is pending.** Every module in this curriculum exists to ship one
thing the child can put in a portfolio and stand behind. The outline states it
per module in the "tangible outcome" column; that column is the contract.

So a module is not a sequence of lessons that happens to end. **It is a
project, decomposed backwards into lessons.**

### What that means for how these three modules are built

**D1 · Design backwards from the ship.** Start at the portfolio project, work
out what the child must be able to do on the day they build it, and only then
decide what the earlier lessons teach. Any lesson that does not feed the ship
is a lesson to cut.

**D2 · Protect the ship lessons.** The last two or three classes of each module
are the build and the handover. They are not a wrap-up and they cannot absorb
overrun from earlier lessons.

**D3 · Build the SHIP LESSON'S capability first of all.** This is the specific
fix for what happened in Grades 3-5. That module's portfolio project was Drop
Day plus the Ghost Map, and its two platform dependencies — `grid` mode and the
printable map — were scheduled **last** in the engineering track. Lessons were
authored front to back, the budget ran out at lesson 5, and the thing the
curriculum actually sells was never reached. Lessons 6-9 are still
`"status": "placeholder"`. **A module that runs out of time should be missing
a middle lesson, never its project.**

**D4 · The project needs somewhere to live — and that surface is future
work, not this plan's blocker.** Today the portfolio is undifferentiated:
`PortfolioPage` lists project *completion states* (`apiListStates`), so every
finished lesson lands there equally, and only the two comic lessons register a
durable artifact at all (`comic-origin` and `hero-comic-studio`, each a
`comic.pdf` with a `portfolioThumbnail` — `schema.ts:2021-2026`). Neither
shipped AI module declares `outputs`; both end in an in-class demo.

**Curriculum v2 (Suneet, future release) makes the portfolio project a
first-class thing with its own shareable link.** These three modules should be
designed so they plug straight into that when it lands:

- each module's project produces **one durable, exportable artifact** — a file
  or a deployed thing that outlives the class, not a demo that only existed in
  the room;
- that artifact is declared through `outputs` rather than living in lesson
  state, so a later portfolio surface can find it without re-authoring;
- **do not block a module on portfolio v2**, and do not write lesson copy that
  promises a public link until sharing actually ships — sharing is disabled
  product-wide today.

### The three portfolio projects, which the outline already fixes

| Module | The portfolio project | Built in | The artifact that has to persist |
|---|---|---|---|
| **7** | An agent that automates a real task, **adopted by a named real person**, with a report back after a week | classes 73-75 | the running agent + the Agent Card (handover doc) + the week-later report |
| **8** | An AI feature live inside their own module-6 app, **with the eval results published beside it** | classes 83-85 | the deployed app + the eval suite and its scores |
| **9** | A produced explainer film, or a released EP with artwork | classes 92-95 | the finished piece, exported and durable |

Everything in §4-§6 is the decomposition of those three.

### What Grades 1-2 is worth copying for anyway

It is the only AI module that reached its last lesson, and four of its
engineering decisions are worth taking regardless of the portfolio question:

1. **One outline class, one lesson, exactly** — 10 classes, 10 lesson files.
2. **An append-only evidence ledger** (`client/src/lib/doodle/`, `fold.ts`):
   every lesson appends facts, one fold produces the read model, nothing is
   rewritten, and **no claim about the child is stored, only evidence**.
   That is the right substrate for a project that accretes across ten classes.
3. **Bespoke validators for the band's real failure modes**, each written
   against a defect that actually shipped: vocabulary defined before use ·
   assessment that can measure (≥3 options, a reason on every reveal, every
   concept assessed) · hands-on minutes ≥45% · rail titles that fit, one name
   per step. All four are engine-agnostic.
4. **Put the model inside something the child built** rather than ending at the
   model — its lessons 7-10 move onto a `world` stage where a checked guess
   fires an event. For this band that is not a nice-to-have: module 8's whole
   premise is the AI feature living inside their own app.

---

## 3. The other two rules this track runs on

**R2 · Fixtures, not luck (the never-fake doctrine, adapted).** A model is
non-deterministic, so no gate may depend on what it says. Instead: **every
lesson ships recorded real model responses — including the bad ones — and the
child's code is graded against those, deterministically, in CI.** Live calls
give the experience; recorded fixtures give the proof. This is how
forcing-by-construction survives contact with an LLM. Details in
`engineering-track.md` §2.

**R3 · The gate is on the child's engineering, never on the model's output.**
"Your parser survives a malformed response" is provable. "The model returns
valid JSON" is not a thing the child controls and not a thing we may grade.

---

## 4. Module 7 · Build an AI Agent — classes 66-75

> **Ships:** an agent that automates a real task and saves somebody real time
> each week. **Ship day: a real person adopts it and reports back after a week.**

Outline bullets: *calling a model from code · structure · tools · chaining ·
guardrails · ship day.*

| # | Class | Lesson | The engineering idea | Covers |
|---|---|---|---|---|
| L1 | 66 | **Full Command** | Fifty classes of AI off, ending now. First call to a model **from their own code**. Then: run the identical call three times, get three different answers. The API contract they have relied on since module 5 does not hold here | *calling a model from code* |
| L2 | 67 | **Text Is Not Data** | Free prose cannot be used by a program. Ask for JSON, get JSON *plus an apology paragraph*. Define a schema, validate, retry, fail loudly. Their module-3 exception handling against a caller that is wrong without erroring. **★ The Agent Card is created here** | *structure* |
| L3 | 68 | **The Prompt Is Source Code** | The system prompt is an artifact: versioned, diffed, reviewed. They already review code (module 2) — now they review a prompt. Change one line, measure what moved | *structure* |
| L4 | 69 | **Give It Hands** | They write a Python function. They describe it to the model. **The model decides to call it.** The module's centrepiece | *tools* |
| L5 | 70 | **The Wrong Tool** | It calls the wrong tool, passes garbage arguments, or invents a tool that does not exist. Validate every argument at the boundary. **Treat the model as an untrusted caller** — which is the real lesson and a genuine security habit | *tools* |
| L6 | 71 | **Chaining, and Why It Decays** | Plan → act → check, across steps. Then the arithmetic: four steps at 90% is **66%**. Reliability is multiplicative, and that is why agents fail | *chaining* |
| L7 | 72 | **Guardrails** | Allow-lists, argument bounds, a spend ceiling, a kill switch, and the **approval gate**: which actions must stop and ask a human? Blast radius as a design input. Their "keys and limits" habit from module 5, with teeth | *guardrails* |
| L8 | 73 | **Find the Real Task** | Interview a real person about something that wastes their time every week. Scope it to what can ship in two classes. **The curriculum's outcome is a person saved real time — so a real person has to be chosen here, by name** | *ship day* |
| L9 | 74 | **Build** | Their agent, their task, their tools, their guardrails. The teacher is a reviewer, not a driver | — |
| L10 | 75 | **Handover** | The real person runs it, unaided. The child ships the **Agent Card** as the handover doc: what it does, what it will not do, what it costs, what to do when it breaks. Then the week-later report-back | *ship day* |

**Three lessons the outline does not name (L3, L8, L9) and why they are
required:** L8 and L9 exist because "a real person adopts it and reports back
after a week" is unachievable if task-selection and building are squeezed into
ship day — this is the difference between the outcome being real and being a
claim. L3 exists because a prompt that is never versioned cannot be reviewed,
and review is this band's established habit.

**The week-later report-back is an operational requirement, not a lesson
beat.** It needs a place to live outside the 45 minutes — teacher-prompted at
the start of module 8, L1. Named here so it is not discovered later.

---

## 5. Module 8 · AI Inside Your Product — classes 76-85

> **Ships:** their own app with a working AI feature, **and a test that proves
> it behaves.**

Outline bullets: *choosing the feature · designing the interaction ·
evaluating · cost and speed · when it fails · ship day.*

**The continuity that makes this module work:** in module 6 (classes 54-65)
they shipped *a web app with user accounts and saved data*. **Module 8 puts
the AI feature into that app.** Not a new toy — their own product, with their
own users.

| # | Class | Lesson | The engineering idea | Covers |
|---|---|---|---|---|
| L1 | 76 | **Where AI Actually Helps** | Audit their own module-6 app. Propose three AI features, then **kill two**. The test: does it remove work a user is doing by hand, or is it decoration? Opens with the module-7 report-back | *choosing the feature* |
| L2 | 77 | **Designing the Interaction** | What the user sees while it thinks, what they control, what they can undo, and what happens on a slow network. Latency is a design problem before it is a cost problem | *designing the interaction* |
| L3 | 78 | **Build It, Then Write Down What Good Looks Like** | v1 of the feature ships rough. **★ The Eval Suite is created here:** 10-20 real cases with a known-good outcome, written by the child, before the tuning starts | *evaluating* |
| L4 | 79 | **You Cannot Assert Equals** | They have written tests since module 3 — and `assertEqual` is useless here. So what *can* you assert? Exact match · contains · a rubric · a model as judge, each with its honest failure mode | *evaluating* |
| L5 | 80 | **Run the Suite** | Score the feature. A real pass rate on real cases. The number is the product's first honest fact about itself | *evaluating* |
| L6 | 81 | **The Regression** | Change the prompt. Re-run. Watch the score move — sometimes down. **Ship only if the suite holds.** This converts prompting from vibes into engineering, and it is the single most professional habit in the whole band | *evaluating* |
| L7 | 82 | **Cost and Speed** | Cost per call, per user, per month, at their real usage. Latency budget. Caching. Then: swap to a cheaper model, re-run the suite, and **measure exactly what you gave up** | *cost and speed* |
| L8 | 83 | **Designing for the Wrong Answer** | Fallbacks, confidence thresholds, "report this", human-in-the-loop, graceful degradation. The feature must be usable on the day the model is wrong, because that day is every day | *when it fails* |
| L9 | 84 | **Polish** | Accessibility, empty states, error copy — their module-4 habits applied to an AI surface | — |
| L10 | 85 | **Ship Day** | The feature live in their own app, **and the eval results published alongside it.** The curriculum sells "a test that proves it behaves"; the test result is half the deliverable and is presented as such | *ship day* |

**Why this is ahead of the field:** writing tests for a non-deterministic
system is a skill most professional teams do badly. Teaching it at twelve,
with a real pass rate on their own product, is UNESCO's *Create* level and the
direct answer to what the 2026 K-12 reviews say is missing — rigorous
assessment (`_superseded/DESIGN-oracle-SUPERSEDED.md` §B kept the citations).

---

## 6. Module 9 · Longer-Form Media — classes 86-95

> **Ships:** a produced explainer film, **or** a released EP with artwork, to a
> publishable standard.

Outline bullets: *brief and audience · script and structure · production ·
sound and music · identity · ship day.*

**The hard part at this level is not generating an asset — it is holding a
long piece together.** Consistency, direction and taste. Two tracks, chosen at
L1 and not mixed: **Film** or **EP**.

| # | Class | Lesson | The production idea | Covers |
|---|---|---|---|---|
| L1 | 86 | **The Brief** | Who is it for, what should they feel, what is the one idea. Track chosen. **★ The Brief is the artifact that governs every later decision** | *brief and audience* |
| L2 | 87 | **Write It** | Script or lyrics, **by the student**. Structure, beats, timing. Nothing is generated this class | *script and structure* |
| L3 | 88 | **Identity** | The style bible: palette, reference, rules, the sound. Written down, because a rule you cannot hand to someone else will not survive ten minutes of material | *identity* |
| L4 | 89 | **Production I — Directing** | Generating **to a brief**, not to a whim. The iteration log: what I asked, what I got, why I rejected it. Selection is the skill | *production* |
| L5 | 90 | **Consistency** | The real problem: the same character, style or voice across many shots. Seeds, references, style locks, and what to do when it drifts | *production* |
| L6 | 91 | **Sound** | Original composition and mixing. Sound against picture. **Never a real person's voice** — the rule carries from Grades 1-2 | *sound and music* |
| L7 | 92 | **Assembly** | The timeline. Pacing. What to cut — and cutting your own good work is the lesson | *production* |
| L8 | 93 | **Take the Notes** | Show it to someone. Take three notes without defending — the skill from module 2, on their own art, which is much harder | *ship day* |
| L9 | 94 | **Finish** | To a publishable standard. Titles, credits, levels, export | — |
| L10 | 95 | **Release** | Published to a real audience, with real feedback collected | *ship day* |

**Two constraints that shape this module more than the pedagogy does:**
sharing is disabled product-wide (so "published" means in-room plus a
durable file the family holds), and **audio/music generation does not exist on
the platform at all**. §6 of `engineering-track.md` treats M9 as the most
platform-expensive of the three by a wide margin.

---

## 7. The cumulative artifact — one ledger, 30 classes

Copying Grades 1-2's best architectural decision (`lib/doodle`, append-only,
folded, evidence-only), the band keeps **one engineering logbook** across all
three modules:

- **M7** appends: the Agent Card, the tool registry, the guardrail list, the
  handover note, the week-later report.
- **M8** appends: the eval suite, every run's score, the cost model, the
  regression history.
- **M9** appends: the brief, the style bible, the iteration log, the release.

What the child leaves module 9 with is a **portfolio of engineering evidence**
— a spec, a test suite with results, a cost model and a production log — which
is exactly the portfolio the outline's modules 13 and 14 will ask them to
stand behind. Nothing in it is a claim about the child; all of it is evidence.

---

## 8. The decisions this plan needs from Suneet

1. **E10, the written child-safety case, gates all three modules and is
   unwritten.** Unlike the superseded plan, **there is no non-generative
   escape here** — module 7 lesson 1 is a child calling a model from code.
   This is the critical path. See `engineering-track.md` §1.
2. **Budget.** The student cap is **50¢ lifetime**, in-instance memory
   (`api/_utils/limits.ts:30-33`). Thirty classes of agent building, eval runs
   and film production is orders of magnitude above that. A per-module
   allowance and durable accounting are required before L1, and the *price per
   child for this band* is a business decision, not an engineering one.
3. **Module 9 track.** Film and EP need substantially different platform work
   (video assembly vs music generation + mixing). Building both doubles §6's
   cost. Ship one first?
4. **Where the child's code runs.** Pyodide exists (main thread, Pillow) but
   **cannot call a model today**. Module 7 is unbuildable until it can —
   `engineering-track.md` G1.
5. **Sequencing against Grades 3-5.** That band's module 7 is 5 of 9 and has
   never reached its portfolio project. Both tracks want the same weeks, and
   by the thumb rule that module is the one currently failing it.
6. **Curriculum v2's portfolio surface** — a first-class portfolio project with
   its own shareable link — is future work. These modules are designed to plug
   into it (D4) and are not blocked on it. Worth confirming the intended shape
   before M7's artifact format is frozen, since changing it later means
   re-authoring.
