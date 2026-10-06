# AI Studio · Grades 6-8 (Senior Champs) — final plan, modules 7-9

**Date:** 2026-09-22 · **Branch:** `agent/ai-studio-g6-8` off prod `72ea4dc8`

**Source of truth:** *BrightChamps CodeAI Studio — Positioning, Architecture &
Sales*, and *Curriculum · Grades 6-8 (Senior Champs)*. Read against the other
three band files so the spiral is honest in both directions.

**Scope, fixed by the curriculum:**

| # | Module | Classes | The tangible outcome the curriculum sells |
|---|---|---|---|
| **7** | **Build an AI Agent** | **66-75 (10)** | **an agent that automates a real task and saves somebody real time each week** |
| **8** | **AI Inside Your Product** | **76-85 (10)** | **their own app with a working AI feature, and a test that proves it behaves** |
| **9** | **Longer-Form Media** | **86-95 (10)** | **a produced explainer film, or a released EP with artwork, to a publishable standard** |

30 classes · 30 lessons · 3 shipped products. Band theme: **engineer with the
machine** — "the child moves from making things to building software other
people rely on."

Lesson-by-lesson: [`module-7-lessons.md`](./module-7-lessons.md) ·
[`module-8-lessons.md`](./module-8-lessons.md) ·
[`module-9-lessons.md`](./module-9-lessons.md).
Platform work: [`engineering-track.md`](./engineering-track.md).
Shipped-state ground truth: [`../STATE-2026-09-22.md`](../STATE-2026-09-22.md).

---

## 1. What class 66 knows — and why it changes everything

By class 66 this child has **shipped six products**:

| Module | Classes | What they now own |
|---|---|---|
| 1 · Algorithms and Efficiency | 1-8 | search, sort, **Big-O**, choosing an approach |
| 2 · Reading Code | 9-15 | tracing unfamiliar code, naming and structure, **judging AI output — reviewing generated code as if a stranger wrote it**, giving three useful notes, **taking a review without defending** |
| 3 · Python, Properly | 16-28 | lists/dicts/sets/tuples, functions, files, **errors and exceptions**, modules, **classes**, **testing**. Ships a CLI tool other people install |
| 4 · Frontend Engineering | 29-41 | semantic HTML, flexbox/grid, responsive, JS + DOM, forms, **accessibility**, **deployment** |
| 5 · Talking to the Internet | 42-53 | **APIs, JSON, requests/responses/status codes, async, handling failure, keys and limits** |
| 6 · Storing Things | 54-65 | data modelling, tables and relationships, **CRUD**, **users and accounts**, hashing |

> **"AI is restricted through the entire Languages track, modules 3 to 6. That
> is 50 classes where the child types the code and explains it. Full command
> from module 7."**

Five consequences. The first two are the entire design.

**1 · They already know how to call an API. Module 7's real subject is that
this one is different.** Everything module 5 taught half-breaks: the same
request returns a different response, there is no status code for *wrong*, and
the failure mode is a well-formed confident lie rather than a 500. **The spine
of module 7 is therefore: *you know how to call an API — this one lies to you
and never errors. Engineer around that.*** No other curriculum in the world can
open there, because no other curriculum's twelve-year-olds have shipped an API
app first. It is the single biggest asset this band hands us.

**2 · Do not teach them what AI is.** They have reviewed AI-generated code as
if a stranger wrote it since class 9. The Grades 3-5 band already owns
training, bias and hallucination as a *topic*
(`How AI Actually Works`, `Directing AI`). Where a mechanism is needed here,
name it in one line as an engineer would and move on. **Track 3's charter is
"understanding AI by building one, then *creating with it*." For Grades 6-8,
all 30 classes are the creating half.**

**3 · Full command starts exactly here, and that is a beat worth spending.**
Fifty classes of hands tied, then off. Module 7 lesson 1 should feel like that,
and the rule that replaces the ban is: *you may use it, and you are accountable
for what it does.*

**4 · Every maths and CS tool is in band.** Percentages, ratios, probability,
Big-O, compounding error, unit cost. Module 7 L6 computes `0.9⁴ = 0.66` and
that is load-bearing, not decoration.

**5 · Register: engineer to engineer.** Real terms at first use, no mascot, no
baby-talk (`docs/grade78-demo-analysis.md`).

### 1.1 Two AIs are in the room, and the child must never confuse them

| | **Junior** | **The model in their code** |
|---|---|---|
| What it is | the child's AI mentor inside the studio | a dependency their program calls |
| Its job | **Socratic. It will not write the code.** It asks the next question and reviews what the child wrote | does what it is told, badly, sometimes |
| Who is accountable | the studio | **the child** |

This distinction is not a naming detail — it is the module's ethic. Junior
refuses to do their work; the model in their code will do anything they ask,
including the wrong thing, and **they own the result**. Say it once, in module
7 lesson 1, and let the rest of the band demonstrate it.

*Platform note: ClassLab's live tutor persona is **Concy**. Junior vs Concy is
an unresolved naming conflict and is listed in §7.*

### 1.2 Where this sits in the twelve-year spiral

| Band | The AI Studio job | Ships |
|---|---|---|
| G1-2 | teach a machine, then talk to it | a drawing recogniser; a story machine with rules |
| G3-5 | understand the machine, then direct it | a trained model + a confusion report; a study buddy |
| **G6-8** | **engineer with it** | **an agent · a tested AI feature · a produced film or EP** |
| G9-12 | production and judgment | an AI feature **with an evaluation suite**, retrieval, agents, injection; a fine-tuned or rigorously evaluated model + technical report |

**The one to guard is Grades 9-12 module 6 (`Building with LLMs`, 13 classes),
which ships something that reads almost identically to our module 8.** The
difference must be real and deliberate:

- **G6-8 M8** — *one* AI feature in *their own* app, and *their own* eval set
  with a pass rate. Concepts stop at: interaction design, an eval suite, a
  grader, regression, unit cost, and designing for the wrong answer.
- **G9-12 M6** — **retrieval over their own data, multi-step agents safely
  bounded, prompt injection, drift, published eval results.** Those five are
  **reserved** and must not be taught in this band.

---

## 2. The thumb rule: a portfolio-worthy project by the end of every module

**This is the rule the band is built against, and it is why Grades 3-5 is
pending.** Every module exists to ship one thing the child can stand behind.
The outline's "tangible outcome" column is the contract, and the master doc
makes it a promise to the parent:

> "Every few weeks, something ships. On your phone, or on a link you can share.
> **If nothing ships, we have not done our job.**"

So a module is not a sequence of lessons that happens to end. **It is a project
decomposed backwards into lessons.**

**D1 · Design backwards from the ship.** Start at the portfolio project, work
out what the child must be able to do on build day, and only then decide what
the earlier lessons teach. A lesson that does not feed the ship is a lesson to
cut.

**D2 · Protect the last three classes.** Scope, build, hand over. They are not
a wrap-up and they cannot absorb overrun.

**D3 · Build the SHIP LESSON'S platform capability first of all.** The specific
fix for what happened next door: Grades 3-5's portfolio project was Drop Day
plus the Ghost Map, its two platform dependencies (`grid` mode, the printable
map) were scheduled **last**, lessons were authored front to back, the budget
ran out at lesson 5, and the thing the curriculum sells was never reached —
lessons 6-9 are still `"status": "placeholder"`. **A module that runs out of
time should be missing a middle lesson, never its project.**

**D4 · The artifact must outlive the class.** Today the portfolio is
undifferentiated — `PortfolioPage` lists completion states, so every finished
lesson lands there equally, and only the two comic lessons register a durable
artifact (`comic.pdf` + thumbnail, `schema.ts:2021-2026`). Neither shipped AI
module declares `outputs`; both end in an in-class demo. **Curriculum v2 will
make the portfolio project first-class with its own shareable link.** These
three modules are designed to plug into that — one durable exportable artifact
each, declared through `outputs` — and are **not blocked on it**. No lesson
copy promises a public link until sharing ships.

**D5 · Something visible every single week.** The risk register names weeks two
to four of every module as **the churn window** — "I will see nothing for six
weeks at a time" — and prescribes "something small and visible weekly: a line,
a screenshot, a 20-second clip." **Every lesson in §4-§6 therefore names what
leaves the room that day.** This is a hard authoring requirement, not a nicety.

**D6 · The parent is the first user.** The risk register calls this "the
cheapest retention lever available," and module 7's ship day already demands a
real person who adopts the agent and reports back after a week. **Default that
person to a family member**, and make module 8's first testers the same.

---

## 3. The three rules the engineering runs on

**R1 · Fixtures, not luck — the never-fake doctrine, adapted.** A model is
non-deterministic, costs money per run, and CI cannot call it, which breaks
both forcing-by-construction and headless proof. **Answer: every lesson ships a
cassette of *real recorded* model responses captured at authoring time —
including the malformed, the wrong-tool and the confidently-false ones — and
the child's code is graded against those, deterministically, offline, in CI.**
Live calls give the experience; the cassette gives the proof, and it guarantees
the child *meets* the bad case instead of hoping for it.

**R2 · The gate is on the child's engineering, never on the model's output.**
"Your parser survives a malformed response" is provable. "The model returns
valid JSON" is not something the child controls and not something we may grade.

**R3 · Studio practices are built into the arc, at zero extra classes.** The
master doc: "team projects, code review, demo day, debugging, tech world
sessions — inside every module. Costs zero extra classes because it changes how
modules are run." Concretely in this band: **a peer code review beat in each
module** (module 2 taught them how), **a debugging lesson in each module**, and
**demo day is the ship lesson**. Marked per lesson in §4-§6.

*Two things that are NOT ours: **Defend Your Build** runs at the end of every
**Genius** module in this band (12, 13, 14), not AI Studio — do not author one.
**Champ Hack** is quarterly and cross-cohort; one falls inside classes 66-95
and needs a slot in the calendar, not a lesson.*

---

## 4. Module 7 · Build an AI Agent — classes 66-75

> **Ships:** an agent that automates a real task and saves somebody real time
> each week. **Ship day: a real person adopts it and reports back after a week.**

Outline bullets: *calling a model from code · structure · tools · chaining ·
guardrails · ship day.*

**Portfolio project:** the running agent + **the Agent Card** (its handover
doc) + the week-later report from the person who adopted it. Built in classes
73-75.

**The spine:** you know how to call an API. This one lies and never errors.

| L | Class | Lesson | Covers |
|---|---|---|---|
| 1 | 66 | **Full Command** | calling a model from code |
| 2 | 67 | **Text Is Not Data** | structure |
| 3 | 68 | **The Prompt Is Source Code** | structure |
| 4 | 69 | **Give It Hands** | tools |
| 5 | 70 | **The Wrong Tool** | tools · *debugging* |
| 6 | 71 | **Chaining, and Why It Decays** | chaining |
| 7 | 72 | **Guardrails** | guardrails |
| 8 | 73 | **Find the Real Task** | ship day |
| 9 | 74 | **Build** | *peer code review* |
| 10 | 75 | **Handover** | ship day · *demo day* |

Detail: [`module-7-lessons.md`](./module-7-lessons.md).

---

## 5. Module 8 · AI Inside Your Product — classes 76-85

> **Ships:** their own app with a working AI feature, **and a test that proves
> it behaves.**

Outline bullets: *choosing the feature · designing the interaction ·
evaluating · cost and speed · when it fails · ship day.*

**The continuity that makes this module work:** in module 6 they shipped *a web
app with user accounts and saved data*. **Module 8 puts the AI feature into
that app** — not a new toy, their own product with their own users. This is
also the band's headline seller: the sales script says to pause after the app.

**Portfolio project:** the deployed app with the feature live, **plus the eval
suite and its published scores**. Built in classes 83-85.

| L | Class | Lesson | Covers |
|---|---|---|---|
| 1 | 76 | **Where AI Actually Helps** | choosing the feature |
| 2 | 77 | **Designing the Interaction** | designing the interaction |
| 3 | 78 | **Ship It Rough, Then Say What Good Looks Like** | evaluating |
| 4 | 79 | **You Cannot Assert Equals** | evaluating |
| 5 | 80 | **Run the Suite** | evaluating |
| 6 | 81 | **The Regression** | evaluating · *peer code review* |
| 7 | 82 | **Cost and Speed** | cost and speed |
| 8 | 83 | **Designing for the Wrong Answer** | when it fails · *debugging* |
| 9 | 84 | **Polish and Publish the Numbers** | ship day |
| 10 | 85 | **Ship Day** | ship day · *demo day* |

**Reserved for Grades 9-12 and not taught here:** retrieval over their own
data · multi-step agents · prompt injection · drift · published benchmark
results. Detail: [`module-8-lessons.md`](./module-8-lessons.md).

---

## 6. Module 9 · Longer-Form Media — classes 86-95

> **Ships:** a produced explainer film, **or** a released EP with artwork, to a
> publishable standard.

Outline bullets: *brief and audience · script and structure · production ·
sound and music · identity · ship day.*

**The commercial constraint that shapes this module.** The risk register is
blunt: *"Videos and songs are entertainment, not education"* splits the market
and loses academically-focused parents. Its prescribed fix — **"make the
outputs useful: an explainer for a school project, a science fair poster"** —
is a design instruction, not marketing.

**So the Film track's default subject is something real the child already
owns**: the agent from module 7, the app from module 8, or a school topic they
are being assessed on. An explainer *about their own engineering* is
simultaneously the media deliverable, a portfolio asset, and the technical
write-up habit that Grades 9-12 will demand. The EP track stays available as
the choice the risk register asks for ("a resisting child is the most common
reason a parent cancels") but is **not** the default.

The other constraint: **the hard part at this level is not generating an asset,
it is holding a long piece together** — consistency, direction and taste.

**Portfolio project:** the finished piece, exported and durable, with its brief
and style bible. Built in classes 92-95.

| L | Class | Lesson | Covers |
|---|---|---|---|
| 1 | 86 | **The Brief** | brief and audience |
| 2 | 87 | **Write It** | script and structure |
| 3 | 88 | **Identity** | identity |
| 4 | 89 | **Directing, Not Wishing** | production |
| 5 | 90 | **Consistency** | production |
| 6 | 91 | **Sound** | sound and music |
| 7 | 92 | **Assembly** | production |
| 8 | 93 | **Take the Notes** | *peer code review, applied to art* |
| 9 | 94 | **Finish** | ship day |
| 10 | 95 | **Release** | ship day · *demo day* |

**Standing rule, inherited:** never clone a real person's voice, never make a
photoreal fake of a real person. Family faces and voices only when the family
provides them knowingly. Detail: [`module-9-lessons.md`](./module-9-lessons.md).

---

## 7. The decisions and open items

1. **E10 — the written child-safety case — gates all three modules and is
   unwritten.** There is no non-generative escape in this band: module 7 lesson
   1 is a child's code calling a model. The master doc names the same gate from
   the business side: *"COPPA review for under-13 learners. Provider age limits
   on generative AI tools, which needs education agreements or a walled-garden
   layer."* Grades 6-8 spans 11 to 14, so part of the band is under 13. **This
   is the critical path.**
2. **Budget.** The student cap is **50¢ lifetime**, held in in-instance memory
   (`api/_utils/limits.ts:30-33`). Thirty classes of agent building, eval runs
   and film production is orders of magnitude above it. The per-child AI budget
   for this band is a business decision that caps every lesson design in §4-§6.
3. **Module 9 track.** Film and EP need substantially different platform work —
   a timeline assembler versus music generation and mixing, neither of which
   exists. Building both roughly doubles the phase. **Recommendation: build
   Film first** (the risk register's "make it useful" fix lands there, and it is
   one of the band's two headline sellers), keep EP as the elective.
4. **Junior vs Concy.** The master doc names the mentor **Junior**; the live
   platform persona is **Concy**. Resolve before any lesson copy is written —
   this is an ADR-001 id-freeze risk.
5. **Where the child's code runs.** Pyodide exists but **cannot call a model
   today**. Module 7 is unbuildable until it can (`engineering-track.md` G1).
6. **Curriculum v2's portfolio surface** — first-class project, own shareable
   link — is future work. Confirm its intended shape before module 7's artifact
   format freezes; changing it later means re-authoring.
7. **Re-entry and electives** are named in the risk register as missing
   platform-wide. Module 9's film/EP choice is the only elective in these 30
   classes; a child joining at class 76 has no path in. Not solved here.
8. **Sequencing against Grades 3-5**, whose module 7 is 5 of 9 and has never
   reached its portfolio project. Both tracks want the same weeks, and by the
   thumb rule that one is currently failing it.
