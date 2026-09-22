# AI Studio · Grades 6-8 — track design record ("The Oracle")

**Date:** 2026-09-22 · **Status:** design record, nothing ships code by itself ·
**Branch:** `agent/ai-studio-g6-8` off prod `72ea4dc8`

Third paid program (`coding-g6-8-paid`). Companion to
[`../STATE-2026-09-22.md`](../STATE-2026-09-22.md), which is the ground-truth
record of the two live modules this one inherits from. Lesson-level specs for
Module 7 live in [`module-7-lessons.md`](./module-7-lessons.md); platform work
in [`engineering-track.md`](./engineering-track.md).

**Locked inputs (Suneet, 2026-09-22):**
- Plan Modules 7, 8 and 9 before building anything; then build **Module 7
  end to end**, the way Grades 1-2 was built.
- **New world, new cohort** — this band enters cold, not as graduates of The
  Hatch.
- The generative-AI question was mine to decide against the world's best
  curricula. §C is the decision and §B is the evidence.
- Module 7's last lesson (the portfolio/expo lesson) may be deferred if it is
  expensive. It must still be **planned** now.

---

## A0. Open input — the programme outline for this band does not exist

Grades 3-5 could write a "what does class 66 already know" section because a
150-class programme outline existed for that band (`../DESIGN.md` §A0). **No
equivalent outline for Grades 6-8 exists anywhere in this repo** — searched
`docs/`, `BACKLOG.md` and the module manifests; the only hit on this band is
`docs/grade78-demo-analysis.md`, which is a single demo lesson's analysis, not
a programme.

So §A below is written against a **stated assumption**, not a source, and it
is the one input this plan most needs from Suneet:

> **Assumed:** Grades 6-8 arrive having done a coding track of roughly the same
> shape as Grades 3-5 — sequence/loops/conditions, variables/events,
> debugging, HTML+CSS, JavaScript, and Python typed by hand — and arrive at the
> AI modules around class 60-70 of their own programme. Module numbering
> (7, 8, 9) follows the Grades 3-5 convention.

If the real outline differs — particularly if this band has had AI **on** for
earlier modules, or has *not* reached Python — §A, the vocabulary ladder and
Module 7's opening contrast all need a revision pass. Everything else holds.

---

## A. Who is in the room (the calibration pass)

Eleven to fourteen. The band where three things are true at once, and all three
are design constraints:

**1. They can finally reason about what they cannot see.** This is the
cognitive shift middle school is named for, and it is why every serious
framework treats 11-14 as the canonical AI-literacy target rather than a
stepping stone. Grades 3-5 had to meet a model as *a thing that eats cards*.
This band can meet it as **a function over a context window**, and be held to
it. Mechanism, not metaphor.

**2. The maths ceiling lifts, and this is the single biggest opening the band
offers.** Grades 3-5 were forbidden percentages (a Grade 6 topic) — confidence
was a bar and the words *very close / close / not close*, scores were fractions
of a tray. At Grades 6-8, **percentages, ratios, proportional reasoning,
simple probability and reading a two-way table are all in band**. That means
this track can put in a child's hands the things every K-12 curriculum in the
world describes and none of them let a student *operate*:

- a real accuracy number, and the difference between 90% on easy data and 90%
  on hard data;
- a **confusion matrix as an actual matrix**, not a story about one;
- a held-out test set with a real split;
- **probability as the thing the machine is literally doing** — "the next word
  is 40% likely to be X" is a sentence this band can read, and it is the
  mechanism.

**3. They are already using it, already being harmed by it, and already
overtrusting it.** This is not a hypothetical audience. As of 2026:

| Finding | Source |
|---|---|
| 60.2% of US teens 13-17 have used a conversational AI chatbot; 11.4% daily | FAU national study, 2026 |
| Top reasons: entertainment 85%, **advice 65.6%**, friendship 60.1% | same |
| **47.1% report at least one of 13 harms** | same |
| 32.3% were asked for uncomfortable personal information; 23.1% felt manipulated or pressured; **17.1% were given false information** | same |
| **The youngest teens — 13-year-olds — are the most exposed** | same |
| Children systematically *overtrust* generative AI, and their trust shifts only after seeing it fail | Children's Overtrust and Shifting Perspectives of Generative AI (arXiv 2404.14511) |

Read those two rows together: **65.6% take advice from it, and 17.1% have been
lied to by it.** The most valuable hour we can give an eleven-year-old in 2026
is not a prompting tip. It is the hour where **they build the lying part
themselves and watch it lie**, because the research says that is the only
thing that actually moves their trust.

**Culturally**, this band lives in creator economies — Roblox (380M users) and
Fortnite (650M registered) are places you *build and publish in*, not just
play; 85% game daily, most watch other people make things. The aspiration at
11-14 is a **rig, a channel and an audience**, not a pet. Grades 3-5 bonded
with a creature they raised. This band bonds with **a machine they built,
tuned, and put in front of people**.

**Register:** they are meme-literate, cynical about being sold to, and
instantly allergic to baby-talk. `docs/grade78-demo-analysis.md` already
landed this: *"Name real concepts ('this is a function; engineers call this
DRY'), drop the baby-talk."* Real vocabulary, first use, no apology.

---

## B. What the best AI curriculum in the world actually is (and where it stops)

I checked the leaders rather than assuming. As of September 2026:

| Programme | Shape | Grades 6-8 content |
|---|---|---|
| **MIT RAISE · Day of AI** — the largest, aligned to the UNESCO framework | 12 units, spiral, free, teacher-led | G6 *Behind the Screens*: supervised learning, "develop their own machine-learning model" · G7 *Thinking Critically About AI*: rule-based vs data-driven, **"investigate why generative AI can produce convincing but inaccurate information"** · G8 *AI and Human Oversight*: dependencies, societal impact |
| **Experience AI** — Raspberry Pi Foundation + Google DeepMind; 180 countries, 19 languages | Units of 4-6 lessons: slide decks, videos, activities | *Understanding AI* (11-14, 4 lessons) · *Solving Problems with AI* (11-14) · problem-first framing: decide whether AI is even the right tool |
| **Code.org AI** | Free modules + *Coding with AI* | AI foundations, ethics, AI-assisted coding |
| **UNESCO AI Competency Framework for Students** (2024) — what the others align to | 12 competencies × 4 dimensions × **3 levels: Understand · Apply · Create** | The framework everyone cites |

These are genuinely good, and two things about them are decisive for us:

**First, they are lesson plans, not products.** Slide decks, videos,
discussion protocols, printable worksheets — built to be handed to a teacher
who has never taught AI, in a 45-minute period, with no guarantee of a device.
That is the right design for their distribution problem. It is not our
distribution problem: we have a live 1:1 teacher, a device, and an engine.

**Second — and this is the gap, and the research literature names it, not
me.** The 2026 reviews of K-12 AI literacy converge on the same finding:

> "learning experiences in schools have focused mainly on technical and applied
> skills limited to a specific domain **without rigorously assessing student
> learning outcomes**" · "AI literacy in K-12 still **lacks standardized
> frameworks, rigorous assessment strategies**" · a persistent
> theory-practice gap where frameworks give teachers no actionable path
> — 2026 systematic/umbrella reviews; Stanford SCALE found only ~20
> high-quality causal studies in the whole field

So: on UNESCO's own three-level ladder, **the world's best middle-school AI
curricula deliver Understand, gesture at Apply, and essentially never reach
Create** — and none of them can prove what a given child learned.

Which is precisely, and almost eerily, the hill ClassLab already chose.
NORTH-STAR commitment 2 is *evidence over activity*; the platform's rare asset
is *forcing-by-construction*, where the win requires the concept; the Grades
3-5 module already ships a **headless proof harness that asserts the pedagogy
through the real engine in CI** (`scripts/eval-trainer.ts`) — an artifact no
K-12 AI curriculum in the world has, because a slide deck cannot have one.

### C. The decision, and the thesis

The single most important sentence in the table above is Day of AI's Grade 7:
students **"investigate why generative AI can produce convincing but
inaccurate information."**

That is the right topic. It is the most valuable thing an eleven-year-old can
learn in 2026, the research on overtrust says so, and the harm data says so.
And it is taught, by the best programme in the world, **through discussion and
a worksheet.**

> **The thesis: we will not teach a child *about* the machine that lies
> confidently. We will have them BUILD it, in their own hands, from text they
> chose, and watch it lie — and then build the instrument that catches it.**

**The generative question, decided: Module 7 is generative in mechanism and
non-generative in infrastructure.**

A next-word predictor over a corpus the child chooses is:

- **real** — it genuinely predicts the next word from context; nothing is
  scripted, nothing is faked, honouring the never-fake doctrine;
- **the actual mechanism** — predict the next token from a context window,
  sample with randomness, no notion of truth anywhere in the loop, fluency and
  confidence by construction. That *is* why chatbots hallucinate;
- **deterministic given a seed** — so the set-pieces can be proven headlessly
  in CI through the real engine, exactly as `eval-trainer` does today;
- **pure client-side TypeScript with no dependency and no API call** — no
  child text leaves the device, no model provider, no spend, **no moderation
  surface, and therefore no E10 gate**. Module 7 can start now;
- **an honest small model, and the lesson says so out loud** — this is the
  "state the limit in the same breath" doctrine that Grades 3-5 already
  enforces. The claim a child may carry: *it predicts what comes next from
  what it has read, and nothing in it knows what is true.* The claim they may
  NOT carry: *this is what ChatGPT is.*

That last constraint is not a weakness of the plan; it is the plan. Grades 3-5
proved a small honest engine beats a big opaque one, because the small one can
be *proven* — and proof is the entire product.

Generative infrastructure (a real LLM) arrives in **Module 8**, behind E10, and
by then the child has built the mechanism and can be trusted with the tool.
This also sequences the platform work correctly: Module 7 buys us the time to
write the safety case properly instead of writing it under content pressure.

### C1. How this beats the best, line by line

| | World's best (Day of AI, Experience AI) | AI Studio · Grades 6-8 |
|---|---|---|
| Generative AI | *Investigate why* it produces convincing falsehoods — discussion, video, worksheet | **Build the predictor. Feed it your own text. Watch it produce a confident falsehood. Find the line in the corpus it came from.** |
| Assessment | Self-report, teacher judgement; the literature says rigorous assessment is missing | Per-concept evidence events, forcing gates where the wrong state is unrepresentable, and **CI proof that each set-piece teaches what it claims** |
| Maths | Described qualitatively | Real accuracy on a real held-out split, a real confusion matrix, probability as the mechanism |
| UNESCO level | Understand → some Apply | **Understand → Apply → Create**, with Create as the default mode |
| Delivery | Teacher with slides | Live 1:1 teacher + a machine the child owns, tunes and ships |
| Duration | 4-12 lessons, standalone | **26 classes across three modules**, one artifact accreting through all of them |

---

## D. The world — "The Oracle"

**The law used to pick it:** *the concept IS the place's logic* (inherited
story doctrine). Not a mascot with a theme, a place whose physics are the
mechanism.

A machine that reads what came before and tells you what comes next, in a
showman's voice, with total confidence and no idea whether it is true. That
is a language model. It is also, exactly, **a fairground fortune-telling
machine** — and that coincidence is the whole world.

**The setup.** At the back of a dead arcade, behind a roll of carpet, is a
battered brass-and-bulbs fortune machine: **ORACLE**. It has been unplugged
for years. The child gets it working. It does not contain a fortune teller and
it never did — it contains a **drum of text** and a rule for what comes next.
Feed it different text, it tells different fortunes. That is the reveal of
Lesson 1 and it is the whole module in one object.

**The turn, which is the module's spine.** The Oracle works. People start
queueing. And then people start *believing it* — someone in town makes a real
decision on a fortune the Oracle invented out of nothing. The child is the
only person alive who knows what is actually inside the cabinet. That is the
module's stake, and it is deliberately the same stake as the 65.6%-take-advice
statistic in §A3, wearing a costume.

**Why a fortune machine and not a chatbot skin:**
- Prediction is *visible and physical* — a drum of text, a window that slides,
  a needle that lands. The mechanism can be shown, not described.
- Confidence is a *performance* — brass voice, certainty, no hedging. The
  child can see that confidence is a property of the cabinet, not of the truth.
- The cabinet is **tunable** — a context dial, a randomness dial, a swappable
  drum. Those are the three knobs that actually matter in a language model,
  and here they are levers you can put your hand on.
- A queue of real people gives evaluation a *reason*: you check fortunes
  against what actually happened, because someone is standing there.
- The aesthetic (liminal arcade, retro brass, warm bulbs, a bit broken) reads
  as cool, not childish, to eleven-to-fourteen.

**Vocabulary the world carries** — in-world word first, real term named at or
before the reflect step of the lesson that earns it (ANCHOR → NAME, never
definition-first):

| In-world | The real term |
|---|---|
| the **drum** | the training corpus |
| the **window** | the context window / n-gram order |
| the **wobble** dial | temperature / sampling randomness |
| a **fortune from nowhere** | a hallucination |
| the **ledger** (what actually happened) | ground truth / held-out test set |
| the **honesty card** on the cabinet | the model card / eval report |

**Cast, kept small:** the child is **the Operator** (role evolves per module:
Operator → Director → Handler). **ORACLE** is the machine — not a pet, not a
friend, never given feelings; it is a device the child owns and is responsible
for. The arcade's owner is the adult who trusts it too much, and is not a
villain — they are the audience.

**The threat is not a rival factory.** Grades 3-5 had SlopWorks because 8-year
-olds need an external antagonist. At 11-14 the antagonist is **your own
machine being believed**, which is more interesting, more true, and needs no
cartoon.

**No named real AI products in child copy**, and ORACLE stays the only named
machine — same rule as Grades 3-5 (`validate-lessons.ts` enforces the
one-name rule for `blip-*`; the equivalent rule gets added for this module).

---

## E. Track arc — three modules, 26 classes

Each module lights one panel on the cabinet.

| Module | Classes | Panel | The child builds | Ship day | Gate |
|---|---|---|---|---|---|
| **M7 · How the Machine Talks** (9) | 66-74 | **The Drum** | a working next-word predictor over a corpus they chose, tuned, tested against a held-out split, with a published **Honesty Card** | **Open Night** — the Oracle takes questions from a real audience with its Honesty Card on the glass | none new |
| **M8 · Directing the Machine** (8) | 75-82 | **The Voice** | a real LLM under rules they wrote, **and their own eval set that scores it** | **The Handover** — a classmate uses their bot cold and reports what broke | **E10 safety case** |
| **M9 · The Machine With Hands** (9) | 83-91 | **The Arm** | a tool-using assistant with an approval gate they designed | **The Audit** — they run someone else's assistant and file the incident report | E10 + tool sandbox |

**Why this order beats Day of AI's** (ML → critical thinking → societal
impact): every module here ends with a **working thing plus a measurement of
how it fails**, and each module's measurement becomes the next module's
starting instrument. Societal impact is not a final unit — it is the stake in
every lesson, because a real audience is standing in front of the machine from
Lesson 1.

### M8 · Directing the Machine — arc level
The child's Oracle gets a real voice (an LLM behind our server). They write
its rules; the rules are compiled server-side into a system prompt, never
raw-injected (E13). **The lesson the world does not teach: they build an eval
set.** Ten questions with known-good answers, written by them, run against
their bot after every rule change, scored. That is AI engineering, at twelve,
and it is the direct answer to the literature's "lacks rigorous assessment".
Beats: rules that hold vs rules that fold · the bot that agrees with everything
you say (sycophancy — the 23.1% *felt manipulated* statistic, made visible) ·
refusal and why a good bot says no · the handover test.

### M9 · The Machine With Hands — arc level
Tools. The assistant can now *do* things — look something up, run a
calculation, write to a file, act. The concepts: tool calling, the difference
between a wrong answer and a wrong *action*, the approval gate, and the audit
trail. The set-piece: **their assistant, being confidently wrong, while
holding something.** Ends with them auditing a peer's assistant and filing a
real incident report — Module 3's bug report, grown up, which is also the
motif Grades 3-5 uses.

### The artifact that accretes
One cabinet, three panels, and **one Honesty Card that grows for 26 classes**:
M7 adds *what it is and what it cannot know*, M8 adds *the rules and the eval
scores*, M9 adds *what it is allowed to do and who approves it*. The child
leaves with a document that is, genuinely, a model card — the thing
professional AI engineers ship, written by a thirteen-year-old about a machine
they built.

**Learning from the Ghost Map:** Grades 3-5 promised a confusion report in its
module subtitle and has not shipped it, because it was scheduled last and
depended on unbuilt platform work (`../STATE-2026-09-22.md` §1). **The Honesty
Card is therefore built FIRST in this track** — a stub of it exists from
Lesson 2 and every later lesson adds one line. It cannot be dropped, because
by Lesson 3 it is already on screen.

---

## F. Reconciliations and standing constraints

1. **NORTH-STAR H5.** Module 7 complies by construction — client-side,
   no model API, no child text leaving the device, **no camera** (the Grades
   3-5 clause carries over verbatim and for the same reason). M8 and M9 do
   **not** comply by construction and are hard-gated on **E10, the written
   child-safety case**, which is unwritten. See
   [`engineering-track.md`](./engineering-track.md).
2. **Spend caps.** The 50¢ lifetime per-student cap is in-instance memory
   (`api/_utils/limits.ts:30-33`) and is not sized for M8/M9. E17 already
   flags this for the Grades 3-5 image module; it becomes blocking here.
3. **Sharing is disabled product-wide.** Open Night, the Handover and the
   Audit are all in-room with a real audience plus a printable artifact. **No
   lesson copy may promise a public link.**
4. **Catalog taxonomy:** course `coding` → curriculum `coding-g6-8-paid` →
   modules `how-machines-talk` / `directing-machines` / `machines-with-hands`
   → lessons. The new curriculum **must also be listed in `courses.json`** —
   the known orphan bug that already bit math-g5/g6.
5. **ADR-001:** ids freeze at first publish. Lesson id prefix and the machine
   name are decided **before** Lesson 1 is authored, not after. Proposed
   prefix `oracle-l1…l9`; the machine is **ORACLE**, one fixed name for every
   child, no naming step — the Grades 3-5 naming disaster
   (`validate-lessons.ts:235-265` is a build error about it) is not repeated.
6. **Grades 3-5 M7 is still 5 of 9 lessons** with its promised artifact
   unbuilt. This plan does not fix that and does not depend on it — but every
   week this track runs is a week that one does not.
7. **The four Grades 1-2 validators are the inheritance, not the trainer
   stage.** `check:doodlevocab` · `check:doodleassess` (≥3 options, a `reveal`
   reason, every concept assessed, ≥1 `apply` per exit check, no question
   answered by the slide before it) · `check:doodlepacing` (hands-on ≥45%) ·
   `check:doodletitles` (rail fits, one step one name). They are
   engine-agnostic and every one of them exists because of a shipped defect.
   Module 7 adopts all four on day one rather than earning them the hard way.

---

## G. Sources

- [Day of AI curriculum](https://dayofai.org/curriculum-resources) · [MIT RAISE](https://raise.mit.edu/resources/curricula/day-of-ai/)
- [Experience AI units](https://experience-ai.org/en/units) · [Raspberry Pi Foundation](https://www.raspberrypi.org/blog/experience-ai-evolves-with-flexible-resources-for-every-classroom/)
- [Code.org AI](https://code.org/en-US/artificial-intelligence)
- [UNESCO AI competency framework for students](https://www.unesco.org/en/articles/ai-competency-framework-students)
- [FAU national study — 60% of US teens have tried AI chatbots](https://www.fau.edu/newsdesk/articles/chatbot-ai-study-teens) · [Cyberbullying Research Center — nearly half report harm](https://cyberbullying.org/teen-ai-chatbot-harm-national-study)
- [Pew Research Center — How Teens Use and View AI (2026)](https://www.pewresearch.org/internet/2026/02/24/how-teens-use-and-view-ai/)
- [Children's Overtrust and Shifting Perspectives of Generative AI](https://arxiv.org/pdf/2404.14511)
- [AI literacy for K-12: an international Delphi study](https://www.tandfonline.com/doi/full/10.1080/10494820.2026.2649553) · [AI in K-12: an umbrella review](https://www.sciencedirect.com/science/article/pii/S2666920X25001596) · [Stanford SCALE — evidence base](https://scale.stanford.edu/research-in-action/understanding-evidence-base-ai-k12-education)
