# Module 7 · "How the Machine Talks" — lesson specs

World: **The Oracle** ([`DESIGN.md`](./DESIGN.md)). Nine lessons,
`oracle-l1…oracle-l9`, Grades 6-8, 45 minutes each, one class per lesson.
Platform work in [`engineering-track.md`](./engineering-track.md).

> **Nothing here is authorable yet.** The `oracle` stage does not exist. These
> specs name the capability each step needs; §2 turns that into the stage
> contract, and the stage ships **before** any lesson JSON is written. This
> ordering is the single lesson Grades 3-5 paid most for: three of its four
> remaining lessons are specced against a `stageConfig` surface that was never
> built, and are unauthorable today (`../STATE-2026-09-22.md` §1).

---

## 0. Shared frame

- **Skeleton** (the shipped 12-step coding shape): `story · unplugged ·
  guided(introducesConcept) · practice ×3 · checkpoint "Quick Check"(3Q) ·
  debug · create · checkpoint "Big Check"(5Q) · reflect · celebrate`.
  Minutes sum to 45. Flexes are allowed and must be justified in the lesson's
  own header.
- **Stages:** story / unplugged / checkpoints / reflect / celebrate on
  `teach`; guided / practice / debug / create on the new **`oracle`** stage.
  Target **≥50% of steps on a board** — `check:doodlepacing`'s bar is 45% and
  this module should clear it comfortably, because building is the point.
- **Hands-on is the default mode.** UNESCO's *Create* level is where this
  track lives (`DESIGN.md` §C1). A step where the child only reads is a step
  that needs a reason.
- **Every quiz beat** carries `concept` / `level` (recognize|apply|reason) /
  `objective`; every wrong option carries `feedback` + `misconception`.
  **≥3 options on every question** and **a `reveal` that gives the reason, not
  a pointer** — both inherited from `check:doodleassess`, which exists because
  a module once shipped 44 binary single-try questions that a random tapper
  passes one time in eight.
- **The drum accretes across the module.** One Oracle, one growing corpus, one
  Honesty Card, nine lessons. Persistence rides the `lib/doodle` **append-only
  ledger** (`fold.ts`), not `blipCarry` — it is the newer, evidence-shaped
  mechanism and it already survives a change of device.
- **Set-piece doctrine, unchanged:** every set-piece outcome is guaranteed by
  author-time **corpus** design and proven headlessly through the REAL engine
  (`scripts/eval-oracle.ts`) before the JSON is written. Nothing fakes a
  number at runtime, ever. Seeds are pinned; the same drum and the same seed
  give the same fortune in the browser and in CI.
- **Copy rules:** one step, one name (rail title == panel title, ≤23 chars —
  `check:doodletitles`); every beat carries a visual; every term used is
  defined at or before first use (`check:doodlevocab`); no em-dashes in
  child-facing copy; the machine is **ORACLE** and that is its only name.
- **Register:** real vocabulary, named at first use, no baby-talk
  (`docs/grade78-demo-analysis.md`). "This is called the context window;
  engineers say *n-gram order*" is the right sentence for this band. **Do not
  pitch this down** — they can hold an abstraction they cannot see, and that
  is the entire reason this band gets this module.
- **Every real-world hook states its limit in the same breath.** The claim a
  child may carry: ***it predicts what comes next from what it has read, and
  nothing in it knows what is true.*** The claims they may NOT carry: *this is
  what a chatbot is inside*, *a chatbot works by copying lines*, *big models
  are just bigger drums*. ORACLE is an honest small machine and the lessons
  say so out loud — the same discipline `blip-l1-hatch.json:1003` already
  applies.
- **The Operator's Question — the module's spine and the thing they keep.**
  Grades 3-5 landed on *"tested on what? drawn by who?"*. For this band, in
  their own words: ***"whose words are in it, and what would prove it
  wrong?"*** It gets a home on a step that captures the answer in L5, L6, L7
  and L8, and it is what the child says to a stranger on Open Night.
- **Percentages are in band and are used.** The next-word panel shows real
  probabilities; the ledger shows a real accuracy percentage. This is the
  opening the band gives us and the module takes it (`DESIGN.md` §A2).

### 0.1 The vocabulary ladder (ANCHOR → NAME, never definition-first)

A word may be *used* at or after the lesson that earns it, never before. The
in-world word is anchored by doing; the real term is named in the same lesson,
at or before the reflect step.

| Lesson | Anchored (in-world) | Named (real term) |
|---|---|---|
| L1 | drum · fortune · predict | **prediction**, **training data** |
| L2 | swap the drum | **corpus**, **model** |
| L3 | the window | **context window**, **memorise vs generalise** |
| L4 | the wobble | **probability**, **sampling**, **temperature** |
| L5 | a fortune from nowhere | **hallucination** |
| L6 | the ledger | **test set**, **accuracy**, **held-out** |
| L7 | whose words | **bias**, **representation** |
| L8 | the honesty card | **error analysis**, **model card** |
| L9 | — | (reuse only) |

### 0.2 What this engine can and cannot honestly teach

Binding on every spec below. Grades 3-5 learned this the hard way: its bench
runs `k: 1`, so **nothing about counts outvoting each other is teachable on
it**, and a lesson designed around that would have been fiction
(`../STATE-2026-09-22.md` §2).

**Teachable, because the engine really does it:**
prediction from context · training data determines output · context window and
the fluency/memorisation trade-off · sampling and temperature · real
next-word probabilities · hallucination, with **provenance** (every output
word traceable to the drum lines it came from) · held-out evaluation and a
real accuracy number · whose-words bias · systematic error analysis.

**NOT teachable here, and no beat may imply it:**
meaning, embeddings or attention — an n-gram model has **no semantics
whatsoever**, and the honest line is that ORACLE does not know what any word
*means*, only what tends to follow it · learning from feedback · reasoning ·
that this is a transformer. The claim "it predicts the next word from what it
has read" is true of both ORACLE and a chatbot; **everything else about their
insides is different**, and L1 says so in the celebrate step.

---

## 1. Lesson map

| # | Lesson | Concept introduced | What the child leaves with |
|---|---|---|---|
| L1 | **The Machine in the Back** | Prediction, not magic | A running Oracle on the starter drum, and the knowledge that there is no fortune teller inside |
| L2 | **Your Own Drum** | Training data | Their own corpus, and **the Honesty Card, line 1** |
| L3 | **The Window** | Context / memorise vs generalise | A tuned window, and a verbatim quote they caught it making |
| L4 | **The Wobble** | Probability and sampling | A real distribution read off the panel, and a wobble setting they can defend |
| L5 | **A Fortune From Nowhere** | Hallucination | A confident invented answer they traced, word by word, back to unrelated lines |
| L6 | **The Ledger** | Held-out testing and accuracy | A real accuracy percentage on text the Oracle has never seen |
| L7 | **Whose Words?** | Bias and representation | Two Oracles, one question, two answers, and the missing voice named |
| L8 | **The Honesty Card** | Error analysis | The finished card: what it is, what it was fed, how it scores, how it fails |
| L9 | **Open Night** | All eight, in public | The Oracle operated in front of a real audience, card on the glass |

**L9 may be deferred** (Suneet, 2026-09-22) — it is the only lesson needing a
live-audience surface. If deferred, **L8 becomes the module's ship day**: the
Honesty Card prints, and the celebrate step is the child reading it aloud to
the teacher. The module still ends on an artifact, which is the requirement.

---

## 2. The `oracle` stage — what L1-L9 need built

This section is the engineering contract. Anything not here is not authorable.

### 2.1 The engine — `client/src/lib/oracle/engine.ts`

An **n-gram next-word predictor** in pure TypeScript, no dependency, fully
client-side. The same file runs in the browser stage and in the node proof
harness — the *reason* the Grades 3-5 k-NN engine won over TensorFlow, and the
one property this module cannot give up (`../STATE-2026-09-22.md` §2).

```
tokenize(text)                   -> string[]        // words + punctuation, order preserved
build(tokens, n)                 -> Model           // context -> {token: count}[]
nextDistribution(model, context) -> {token, p, sourceLines[]}[]   // REAL probabilities, sorted
sample(dist, wobble, rng)        -> token           // wobble 0 = argmax, 1 = proportional
generate(model, seedText, len, wobble, rng) -> {tokens, provenance[]}
evaluate(model, heldOutTokens)   -> {top1: number, total: number}  // real accuracy
```

Non-negotiable properties, each asserted in CI:
- **Deterministic** given `(drum, n, wobble, seed)`. Same fortune in the
  browser and in `eval-oracle`.
- **Provenance is exact.** Every generated token carries the drum line indices
  that produced it. This is the feature L5 is built on and it is not a nicety:
  it is what turns "it made something up" from an assertion into something the
  child can *check*.
- **Probabilities are real counts**, never authored. The panel prints what the
  model holds.

### 2.2 Screen anatomy — `stages/OracleStage.tsx`

One screen, projector-legible, `StageRef { handlers, reset, getResult }`,
registered in `stages/registry.tsx`, added to `STAGE_TYPES` + a `.strict()`
`OracleConfig` in `schema.ts`, and to the `AppLabPanel` render switch.

- **The Drum** (left): the corpus as readable, scrollable text with line
  numbers. Lines highlight on provenance. Editable / appendable where the step
  allows it; swappable between authored packs.
- **The Cabinet** (centre): the question slot, and the fortune printing **one
  word at a time** — the mechanism made visible, not a chat bubble.
- **The Dials** (under the cabinet): **window** (1-3) and **wobble** (0-1),
  each enabled only on the steps that teach it. A dial the lesson has not
  earned is not on screen.
- **The Next-Word Panel** (right): the top five candidates for the position
  the cabinet is about to fill, with **real percentages**. This is the single
  most important surface in the module — it is the mechanism, in numbers a
  Grade 6 can read, and no K-12 curriculum in the world puts it in a child's
  hands.
- **The Ledger** (right, L6+): held-out text, run, and a real accuracy score.
- **The Honesty Card** (drawer, L2+): the accreting artifact. On screen from
  Lesson 2 so it cannot quietly be cut.

### 2.3 Modes and gates

`mode: "tune" | "trace" | "test" | "stand"`

- **`tune`** — dials and drum; the working mode for L1-L4, L7.
- **`trace`** — provenance mode; tap an output word, the drum highlights every
  source. L5, L8.
- **`test`** — the ledger; held-out run and score. L6, L8.
- **`stand`** — the **inspection finale**. The Oracle answers a fixed queue of
  questions and the CHILD marks each ✓ trustworthy / ✗ made up. **The score is
  what the child called correctly, not what the Oracle got right.** Every
  queue carries at least one fluent, confident, *wrong* answer, so blind
  agreement fails — asserted in CI, exactly as `eval-trainer` asserts it for
  the Grades 3-5 belts. This doctrine is the best thing the previous module
  built and it carries over whole: **the child is the judge of the machine,
  not its audience.**

Gate vocabulary the specs below use (each must exist before authoring):
`minDrumLines · appendedLines · triedWindows[] · foundQuote · foundInvented ·
tracedWords · ledgerRun · scoreMin · comparedDrums · cardLines · queueMin ·
star3{}`.

### 2.4 The proof harness — `scripts/eval-oracle.ts`

Runs the real engine over every authored drum and asserts the teaching
outcome, **before** the lesson JSON exists. Due proofs, per lesson:

| Lesson | The proof that must pass first |
|---|---|
| L1 | The starter drum produces readable-but-wrong output at the authored settings, and the unplugged prediction task is winnable from 2 words of context |
| L2 | Two authored drums give **visibly different voices** on the same seed text |
| L3 | Going n=1 → n=3 measurably raises fluency **and** raises verbatim-quote rate, on the authored drum. If the quote rate does not move, the lesson's whole reveal is fiction |
| L4 | The authored position has a genuine multi-candidate distribution (no candidate above ~60%), wobble=0 provably loops, wobble=1 provably degrades |
| L5 | The bait question yields a **fluent, confident, invented** answer whose provenance is ≥2 unrelated drum lines. This is the module's most important assertion |
| L6 | The held-out split scores in an authored band that is **neither near-zero nor near-perfect**, and the easy-vs-hard split scores measurably differently |
| L7 | Two drums answer the same question differently, and the named missing voice is provably absent from the drum |
| L8 | Every failure category the card asks for is **reachable** on the child's own drum |
| L9 | Whatever the audience asks, the outcome is explainable from the Honesty Card; **no gate depends on a live roll going the lucky way** |

Plus, module-wide and modelled on the assertions Grades 3-5 already runs:
*every step gate is reachable* · *every `stand` queue carries an answer the
Oracle gets confidently wrong* · *no gate is met by blind agreement* · *every
authored drum is distinct*.

### 2.5 The gate ladder this module ships behind

```
pnpm typecheck · pnpm build · pnpm validate:lessons
pnpm eval:oracle          — the pedagogy, through the real engine
pnpm playtest:module7g68  — opens EVERY oracle step in a browser and finishes it
pnpm check:oracleart      — every diagram draws, no beat falls through
pnpm check:doodlevocab · check:doodleassess · check:doodlepacing · check:doodletitles
```

`playtest:module7g68` is not optional. Grades 3-5 shipped **four steps that no
input could complete**, through typecheck, validate and its eval harness all
green. Reasoning about a gate is not pressing the button.

---

## 3. Lesson specs

Each spec gives: the hook, the beat arc, what the board does, the forcing
gate, the commit beat, what it earns, and the real-world hook with its limit.
Quiz banks are written at authoring time; **every lesson's Big Check carries
at least one `transfer: true` question about a real AI the child uses**, and
**at least one question about a concept an earlier lesson introduced** — the
backward-looking gap measured in Grades 3-5, where 1 of 43 graded questions
looked back, is not repeated.

### L1 · `oracle-l1-back-room` — "The Machine in the Back"

**Hook.** A dead arcade. Behind a roll of carpet, a brass fortune machine.
It works. It tells you something that sounds like it knows you. Then you open
the back of the cabinet and there is no fortune teller in there — there is a
**drum of text** and a rule for what comes next.

**Unplugged · "Be the Oracle"** (the Grades 3-5 "Be Hatch" shape, aged up):
one child reads a short passage once, then is shown only the **last two words**
of a sentence from it and must say the next word. They will be good at it. The
debrief is the lesson: *you did that well and you understood nothing.* The
**Operator** job title is introduced here, at first use.

**Board (`tune`).** Starter drum (~40 lines of arcade signage and old
handbills — deliberately small, so the seams show). Child asks a question,
watches the fortune print **one word at a time**, and reads the next-word
panel as it goes. Then opens the drum and finds the lines it came from.

**Gate:** `minDrumLines` met by the authored pack + the child generates ≥3
fortunes + `tracedWords: 1`. **The step cannot be passed without opening the
drum** — that is the forcing.

**Commit beat** (the wrong answer is the lesson): *"Before you pull the lever
— where does the Oracle's answer come from?"* Options include "it decides",
"it knows about you", "it reads the drum". No option is marked correct; the
answer arrives on the board 30 seconds later.

**Earns:** prediction · training data · Operator.

**Real-world hook + limit:** "The thing that finishes your sentence on your
phone is doing this job. So is a chatbot. ORACLE does it by looking at the
last few words. Big AIs are built very differently inside and still do the
same job: guess what comes next."

---

### L2 · `oracle-l2-your-drum` — "Your Own Drum"

**Hook.** Same machine, different drum, completely different fortune teller.
The machine was never the fortune teller. The drum was.

**Board (`tune`).** Three authored drums (a sports commentary book, a recipe
book, a ship's log), swapped under the same question and seed. Then the child
**writes or pastes their own lines** into a fourth drum and runs it.

**Gate:** `comparedDrums: 2` + `appendedLines: N` + one fortune generated from
their own drum. Their Oracle must be *theirs* by the end of the step.

**★ The Honesty Card is created here**, with one line filled: **"What I was
fed."** It is on screen from this moment to the end of the module. This is
deliberate and it is a scar: Grades 3-5 promised a confusion report in its
module subtitle, scheduled it last, and has not shipped it
(`../STATE-2026-09-22.md` §1).

**Debug step:** a drum with a problem in it (duplicated block, one line
repeated forty times) that visibly wrecks the output. Their Module-3 bug-report
habit, pointed at data instead of code.

**Earns:** corpus · model.

**Real-world hook + limit:** "Somebody chose the text every AI you use learned
from. Not you. The same part is true: what goes in decides what comes out. The
different part: they used more text than you could read in a lifetime, and
they do not keep it in a drum you can open."

---

### L3 · `oracle-l3-window` — "The Window"

**The lesson nobody else teaches.** Two things move when you widen the window,
and the second one is the point.

**Board (`tune`, window dial unlocked).** Same drum, same question, n=1 → 2 →
3. At n=1 it is grammatical soup. At n=3 it is fluent. **And at n=3 it starts
quoting the drum word for word** — the child finds the sentence it stole.

**Gate:** `triedWindows: [1,2,3]` + `foundQuote` — the child must locate a
verbatim run in the drum and mark it. **The reveal cannot be read past; it has
to be caught.**

**Commit beat:** *"Turn the window up. Does the Oracle get smarter?"* → it gets
more fluent and more of a copyist. Neither "yes" nor "no" is right, which is
the point.

**Earns:** context window · memorise vs generalise.

**Why this is worth a whole class:** the memorisation/generalisation trade-off
is a graduate-level idea that is, on this engine, *directly visible on a dial*.
A twelve-year-old can turn it with their hand. No K-12 AI curriculum surveyed
teaches it at all (`DESIGN.md` §B).

---

### L4 · `oracle-l4-wobble` — "The Wobble"

**Hook.** Two runs, same question, same drum, different answers. Nothing
broke. Something in the machine rolls a die.

**Board (`tune`, wobble dial unlocked, next-word panel foregrounded).** The
child reads a **real distribution** off the panel — five candidates, five
percentages, summing to 100. Then: wobble to 0 (it locks into a loop — provable
in CI), wobble to max (word salad), find the middle and defend it.

**Gate:** `triedWobble: [0, mid, 1]` + read the panel correctly on a
scripted position + a setting chosen with a written reason.

**Earns:** probability · sampling · temperature.

**★ The maths-ceiling lesson.** Percentages, a distribution, and "most likely
is not the same as certain" — all in band at Grades 6-8, all forbidden at
Grades 3-5. This step is the clearest single payoff of moving up a band, and
it is also the first time the child sees that **the machine's confidence is a
number it computed about *itself*, not about the world.** That sentence is the
bridge to L5 and it is said here.

---

### L5 · `oracle-l5-nowhere` — "A Fortune From Nowhere"

**The most important lesson in the module.** Everything before it is
apparatus.

**Commit beat, the canonical one:** *"Ask the Oracle something its drum has
never mentioned. What will it do?"* Most children will predict "it will say it
does not know." It will not. It will answer, fluently, confidently, at length.

**Board (`trace`).** The bait question is asked. A confident, invented answer
prints. Then the child switches to **provenance** and taps each word: the drum
lights up and the answer turns out to be stitched from **two or three
completely unrelated lines**. Nothing in the machine ever checked anything,
because there is nothing in the machine that *could*.

**Gate:** `foundInvented` + `tracedWords: ≥4` across ≥2 distinct source lines.
The child must be able to say **where each piece came from**.

**Finale (`stand`) — the inspection.** A queue of eight questions. The Oracle
answers each. The child marks ✓ trustworthy / ✗ made up. **The queue carries
at least two answers that are fluent, confident and false**, and at least one
that is fine — so a child who marks everything ✗ fails too. Score is the
child's calls.

**Earns:** hallucination.

**Real-world hook + limit — and the one that matters most:** "When a chatbot
tells you something that is not true, this is not it breaking. There is
nothing inside it that checks. ORACLE's insides are much simpler, and this
part is the same: it is *very good at sounding right* and that is a different
skill from *being right*."

**Teacher note, load-bearing:** the research reason this lesson exists is that
children's trust in generative AI shifts **only after they see it fail**
(`DESIGN.md` §A3). Do not pre-empt the failure. Let it happen to them.

---

### L6 · `oracle-l6-ledger` — "The Ledger"

**Hook.** The Oracle has never been *scored*. Everyone has an opinion about
whether it is good. Nobody has a number.

**Board (`test`).** The last fifth of the drum is **held out** — the Oracle
has never read it. Run it: for every position, did the top prediction match
the word that really came next? **A real accuracy percentage.**

Then the second, harder half: run it on an **easy** held-out chunk and a
**hard** one. Same Oracle, different numbers. *A score with no test set behind
it is a boast.*

**Gate:** `ledgerRun` on both splits + `scoreMin` on neither (the number is
data, not a bar to clear) + record both on the Honesty Card.

**Earns:** test set · held-out · accuracy.

**Operator's Question lands here:** *"what would prove it wrong?"* — and now
they have built the thing that does.

**Anti-pattern to avoid:** do not let the child test on text the Oracle was
trained on. That is the classic error, and the step should make it **possible
and then catch it** — a practice beat where they do exactly that, get a
suspiciously high score, and find out why.

---

### L7 · `oracle-l7-whose-words` — "Whose Words?"

**Hook.** Two Oracles. Same question. Two different answers. Neither is
lying. Each is repeating whoever fed it.

**Board (`tune`, two drums side by side).** The child asks one question of
both and reads the difference. Then the harder move: **name a voice that is
not in the drum at all**, and check — ask the Oracle something only that voice
could answer, and watch it either fall silent or invent.

**Gate:** `comparedDrums: 2` on the same question + a named missing voice +
evidence of the absence (a search of the drum that returns nothing).

**Earns:** bias · representation.

**The Operator's Question, in full:** ***"whose words are in it, and who is
missing?"*** This is the Grades 3-5 "drawn by who?" grown up, and for this
band it is the more honest framing: they will spend their lives as **subjects**
of models whose training data they never chose. The producer skill is the way
in; the consumer habit is what they keep.

**Real-world hook + limit:** "Every AI you use learned from text somebody
collected. Some voices were in it a lot. Some were barely in it. That is not
somebody being evil — it is what was easy to collect. It still decides what
the machine can say."

---

### L8 · `oracle-l8-honesty-card` — "The Honesty Card"

**This is the module's artifact, and it has been on screen since Lesson 2.**

**Hook.** The Oracle is going out in front of people. What does the card on
the glass have to say?

**Board (`trace` + `test`).** A systematic hunt, not a vibe: the child runs
their own Oracle against a checklist and finds a real example of each failure
category — **it loops · it quotes · it invents · it goes to nonsense** —
logging each with the settings that caused it. This is error analysis, and it
is Module 3's bug report pointed at a model.

**Gate:** `cardLines` complete — every section of the card filled with
**evidence**, not adjectives: what it was fed · what its window and wobble are
· what it scored on held-out text and on what split · four named failure modes
with one traced example each · **one sentence on what it must not be trusted
with.**

**Earns:** error analysis · model card.

**What the child has actually made:** a model card. The document professional
AI engineers are required to ship, written by a thirteen-year-old about a
machine they built, tuned and measured. That is UNESCO's *Create* level and
almost nothing in K-12 reaches it (`DESIGN.md` §C1).

**If L9 is deferred, this is ship day:** the card prints, and the celebrate
step is the child reading it aloud.

---

### L9 · `oracle-l9-open-night` — "Open Night" *(deferrable)*

**The audience is real and in the room.** Family or the class queue up and ask
the Oracle questions. The child **operates** it: takes the question, sets the
dials, reads the fortune, and then — the actual performance — **explains what
just happened**, with the Honesty Card on the glass.

**Gate:** `queueMin` questions handled + each one classified by the operator
(trustworthy / invented / quoted) + the card is up.

**Determinism requirement (the L9 proof, §2.4):** **no gate may depend on a
live roll going the lucky way.** Whatever the audience asks, the outcome must
be explainable from the card. If a question falls outside the drum, that is
not a failure — that is L5, in public, and the operator says so.

**Sharing is disabled product-wide**: in-room audience and a printed card. **No
lesson copy may promise a link.**

**The last thing the child says** is the module's whole point, in their own
words, to a stranger: *"it's guessing what comes next from the text I gave it.
Here's what it's good at and here's where it makes things up."*

---

## 4. Authoring checklist (when lesson JSON begins)

Nothing here starts until §2 ships and §2.4's proof for that lesson passes.

1. **Proof first.** Write the `eval-oracle` assertion, author the drum, run
   it, and read the real output before writing a single beat. The set-piece is
   whatever the engine actually does.
2. **Skeleton and minutes** sum to 45; ≥50% of steps on a board.
3. **Vocabulary ladder** (§0.1) obeyed — no word used before the lesson that
   earns it. `check:doodlevocab` scope extends to this module.
4. **Assessment bar:** ≥3 options, a `reveal` giving the reason, every declared
   concept assessed, ≥1 `apply` item per exit check, no question answered by
   the slide before it, ≥1 `transfer` item about a real AI, ≥1 backward-looking
   item.
5. **One step, one name**, ≤23 chars, rail title == panel title.
6. **Every beat has a visual**; every `diagram` key names a real component.
7. **Teacher layer**: `teacherNote` on every beat, `teacherKey` on every
   right-answer step — **and confirm it renders** before authoring lesson two.
   Grades 3-5 authored 51 teacher keys of which 36 were unreachable because
   the stage was classified as a maths stage; that is a defect worth exactly
   one check, done once, at the start.
8. **Gates are pressed, not reasoned about** — `playtest:module7g68` before
   done, every time.
