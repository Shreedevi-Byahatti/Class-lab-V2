# AI Studio — Module 7 design record ("The Hatch")

> **Naming, settled (2026-09-10).** The bot is **Hatch**. One fixed name for
> every child; there is no naming step and no name-carry machinery. The
> `blip-*` lesson ids, the pack ids, `blipName` in the schema and these two
> filenames are frozen machinery (ADR-001) and stay exactly as they are.
> Nothing a child reads may say "Blip" or "Blorp" —
> `scripts/validate-lessons.ts:235-265` is a hard build error on it. This doc
> is the first thing an L6-L9 author opens, so it says Hatch throughout.

**Status:** design record, 2026-09-09; **amended 2026-09-10 against the
shipped L1-L5** (§D1 records what the build actually did and where this doc
was wrong). Approved direction for the second paid program
(`coding-g3-5-paid`). This document is the module-level design; the
lesson-level specs live in [`module-7-lessons.md`](./module-7-lessons.md) and
the platform work in [`engineering-track.md`](./engineering-track.md).
Nothing in this doc ships code by itself.

**Scope note:** the build focus is **Module 7 only**. Modules 8–10 appear
here at arc level (§E) so the world and the engineering sequence are designed
for where the track goes, but no M8–10 work starts until Module 7 is
approved through local → staging → production.

**Locked inputs (Suneet):**
- 1 class = 1 lesson, 45 minutes, the tiny-module cadence. Module 7 =
  9 lessons (curriculum classes 66–74).
- Training is REAL in-browser machine learning. Never simulated, accuracy
  never faked. Authored set-piece datasets are allowed but they run through
  the real engine (the probability stage's "scripted, never rolled live"
  doctrine, applied to data instead of dice).
- New story world, not Tiny/PiB. Chosen from three researched options:
  **"The Hatch"** (raise-your-bot + slop-factory rival).
- ~~Working titles are renameable until the first lesson JSON is published.~~
  **Frozen.** L1-L5 are published, so ADR-001 has bitten: the module is "The
  Hatch", the bot is **Hatch**, the rival is **SlopWorks**, and every `blip-*`
  id stays as it is. Only the ids are frozen — the child-facing *words* moved
  (see the box above and §D1).

---

## A0. What class 66 already knows (READ THIS BEFORE AUTHORING A BEAT)

Module 7 is class **66** of 150, not the start of anything. Getting the pitch
right depends entirely on this, and it is the thing easiest to forget once you
are deep in a lesson file. From the programme outline:

| Before this module | Classes | What the child now owns |
|---|---|---|
| 1 · Logic and Steps | 1-10 | sequence, loops, **conditions (if / else)**, efficiency |
| 2 · Variables and Events | 11-20 | variables, events, a live score |
| 3 · Debug It | 21-30 | **debugging, and writing a bug report** |
| 4 · My First Website | 31-42 | HTML + CSS, a site on a real URL |
| 5 · Making It Move | 43-53 | **JavaScript**, an interactive toy |
| 6 · Hello Python | 54-65 | **Python, typed by hand**, a tool that solves a real problem |

And the rule that makes Module 7 the hinge of the whole programme:

> "AI is off for the first 30 classes and restricted through the whole
> Languages track, where the child types the code by hand and explains it.
> AI moves to full command from module 7 onwards."

So calibrate in BOTH directions, and it is easy to get one of them backwards:

- **Do not pitch the coding down.** They have typed Python by hand. Drawing
  Scratch-style blocks at them is years below where they are. When Lesson 1
  contrasts "a rule you wrote" with "a machine you can only show", the rule on
  screen is *their own code*, not blocks. (As shipped:
  `blip-l1-hatch.json:176` — "Every program you have written so far, in
  blocks, in JavaScript, in Python, does exactly what you typed. This does
  not.")
- **Do not assume any AI.** It has been switched off or restricted for 65
  classes. `example`, `training`, `test set`, `data` as-a-thing-you-curate,
  and the word **AI** itself are all new here, and each must be earned before
  it is used. Lesson 1 names AI only at the reflect step, after they have done
  it.
- **Rules are their strongest asset, not a gap.** Sixty-five classes of
  telling a computer exactly what to do is precisely what makes "this one
  cannot be told" land. Lean on it; do not re-teach it.
- **Reuse their vocabulary.** They have written bug reports (Module 3), so the
  junk-card hunt is a bug hunt where the bug is in the data rather than the
  code. Say that in those words.
- **Maths ceiling: no percentages.** Percent is a Grade 6 topic; Grades 3-5
  work in fractions. The confidence wall shows a bar plus plain words ("very
  close" / "close" / "not close"), never "59%".

The module ships **"an AI trained on their own drawings, plus a 'where it gets
confused' report"** — so the confusion report is the destination all nine
lessons point at, and Lesson 1 names it in the celebrate step.

## A. Audience research (why this world)

What US Grades 3–5 actually watch, play and quote in 2026, and the patterns
that carry them:

| Signal | Pattern it proves |
|---|---|
| Roblox raise-and-collect games (Adopt Me, Grow a Garden, "Steal a Brainrot") | Kids bond hardest with a creature they RAISE and OWN; collection/evolution progression is native dopamine |
| Minecraft + creator fantasy, MrBeast creator economy | The aspiration is MAKING and SHIPPING to an audience, not consuming |
| KPop Demon Hunters (Netflix's most-watched title ever; 2026 Oscar) | A crew with a real craft battling FAKES is the defining kids' story of the moment |
| The Wild Robot (film + classroom book canon) | A robot that learns by being shown, loved for its wrongness-then-growth, is beloved canon for exactly our concept |
| Ron's Gone Wrong | A hilariously-wrong AI buddy makes machine failure emotionally safe and funny |
| Brainrot slang/meme culture | Their comedy register is chaotic-absurd and self-aware; they simultaneously swim in and mock "slop" |
| Research: kids 7–8 know ChatGPT but score LOWEST on risks/limits | The confident-lying lesson is the highest-value thing we can teach this band |

Design conclusion: **raise/train a creature you own → it evolves → your crew
battles a factory of identical machine slop → you ship real drops.** The
"directed AI vs undirected slop" conflict is the plot, not a moral.

## B. The world — "The Hatch"

A crate washes up behind the school. Inside: a blank hatchling bot named
**Hatch** — no knowledge, big expressive projector eyes. The name is written
on the crate and it is the same for every child; there is no naming step
(`blip-l1-hatch.json:52-54`). Everything it will ever know comes from what the
child shows it, and it gets things wrong in hilarious, endearing ways. Its
shell carries **four dark sockets** — Eye, Voice, Brush, Stage — one lit per
module as it evolves.

*Why the name is fixed, since this doc used to say the opposite:* a
child-chosen name has to thread through every copy site, three components and
two devices, and it did not — a child who called it Bolt met "your Blip" a
step later and an alien called "Blorp" a step after that
(`scripts/validate-lessons.ts:236-241`). One name, everywhere, guarded by a
build error.

The crate also holds the battered **Hatch Manual**, author unknown (sequel
hook), one law per page. Each lesson's unplugged step opens a page:

> L1 "FEED IT EXAMPLES. IT EATS NOTHING ELSE." · L2 "A COLLECTION WITH NAMES
> IS A DATASET." · L3 "NEVER TRUST A BRIGHT GUESS UNTESTED." · L4 "NEW EYES
> TELL THE TRUTH." · L5 "TO GUARD IT, BREAK IT YOURSELF." · L6 "IT IS ONLY AS
> FAIR AS ITS SHELVES." · L7 "BEWARE THE GHOST. IT SHINES BRIGHTEST WHERE IT
> KNOWS LEAST." · L8 "NO DROP SHIPS WITHOUT ITS MAP OF WEAKNESSES." · L9 "A
> TRAINED HATCH IS A PROMISE. KEEP IT."

Across town: **SlopWorks™**, the automated junk factory, floods the feed
with a million identical machine-made posters, songs and answers a day. Not
evil — **undirected**. It is the living argument for why a trainer matters,
and the source of the module's sabotage and ghost set-pieces. Humor register:
original absurd parody-slop ("BANANA-CAT PHONE 5000!!!", "100% REAL DRAGON
(not real)") — brainrot cadence, zero dated real memes, nothing licensed.

The child's crew runs **sticker drops** — hand-drawn, limited, real — and
Hatch's first job (Module 7) is learning to SEE well enough to run the
drop-sorting bench. Ship days are **Drop Days** with a real audience
(class/family, in-room; sharing is disabled product-wide, so no public
links are ever promised).

**In-world vocabulary carrying the pedagogy:**
- a **ghost** = a confident wrong projection (bright, sharp, and not real)
- the **Ghost Map** = Module 7's confusion report (the founder-promised
  "where it gets confused" artifact)
- the **shelves** = the dataset (fairness lives in the shelves)

**Story doctrine** (inherited from the tiny story bible): stakes + ticking
clock + lurking threat; every lesson's last beat looks AHEAD and the next
lesson's first beat looks BACK; **the concept IS the place's logic** — a bot
that can only be shown IS supervised learning; a projector face IS model
transparency; a factory with no taste IS undirected AI.

**Cast (kept small):**

| Who | What | Role per lesson |
|---|---|---|
| The child | **The Trainer** (role evolves per module: Trainer → Director → Art Director → Showrunner) | Decides, trains, tests, ships |
| **Hatch** | The hatchling bot, one fixed name for every child; projector eyes show every guess + confidence | Learns ONLY from examples; wrong in funny ways |
| The Hatch Manual | One law per page; author unknown | Opens each unplugged step |
| SlopWorks™ (offstage) | The undirected junk factory | Pressure + sabotage + the ghost flyer |

## C. Track arc (context — Module 7 is the build focus)

Each module = one EVOLUTION socket lighting up on the child's Hatch:

| Module | Evolution | Hatch gains | Ship day |
|---|---|---|---|
| **M7 How AI Actually Works (9)** | **The Eye** | a trainable classifier, trained on the child's own drawings | **Drop Day**: family/class plays the Drop Sorter; the child presents the Ghost Map |
| M8 Directing AI (8) | The Voice | chat, under rules the child writes | The Classmate Test: a peer uses their study buddy, reports back |
| M9 Image & Design (9) | The Brush | image generation, art-directed by the child | Poster series live inside THEIR game; gallery walk |
| M10 Sound & Film (9) | The Stage | video + music production | The Premiere: family screening of the short + original song |

Module 7 badge ladder (the manifest `wing` field, styled as evolution
stickers): **Trainer · Collector · Tester · Explorer · Breaker · Balancer ·
Ghost-Hunter · Mapmaker · Showrunner.**

### C1. Calibrating M8-M10 (the §A0 pass, per module)

§A0 fixes what class 66 knows. For the later modules the entering cohort is
different again, because **M7's output becomes their prior knowledge**. Four
rules hold across all three, and then each module has its own line.

- **No percentage, ever.** Still Grades 3-5, still fractions. Confidence stays
  a bar plus words (`engine.matchWord`) wherever it appears.
- **M7's words are theirs now — reuse them, never re-teach them.** By class 75
  a child owns *example*, *training*, *test*, *dataset*, *accuracy*,
  *generalize*, *bad data*, *bias*, *confidence*, *error analysis*, **ghost**,
  and **AI** itself. Re-defining any of these in M8-M10 is patronising and
  wastes the strongest continuity the track has.
- **They have written rules in Python for 65 classes and trained a model for
  9.** Both are levers to pull, and they point in opposite directions: a rule
  you typed does exactly what you typed; a model you trained does what its
  data made it do. M8-M10 add a third: a machine you *ask*, which does neither
  reliably.
- **The Trainer's Question carries.** M7's durable idea is not "you choose
  the data" — these children will spend their lives as *subjects* of models
  whose data they will never choose. The producer frame is a superb way in and
  a poor thing to leave them holding. What survives is the consumer habit M7
  names and M8-M10 must keep asking: **"tested on what? drawn by who?"**
  (`blip-l4-new-eyes.json:989-998`) and **"what has it been fed lately?"**
  (`blip-l5-break-it.json:855-877`). Every module owes it one moment where the
  child asks it of a machine somebody else built. See
  `module-7-lessons.md` §0 for the M7 half.

**M8 · Directing AI (75-82) — The Voice.** *This is the first generative AI in
the entire 150-class programme.* AI was off for 30 classes, restricted through
the Languages track, and M7 is deliberately non-generative (a client-side
classifier, no language model anywhere). So the cohort arrives **fluent in
training and completely new to prompting**. Do not assume chatbot experience:
research for this age group says they know the products exist and score
lowest of any age band on limits and risks, which is exactly the gap M8 fills.

- **Earns these words:** *prompt* · *context* · *rule card* · **word-ghost**.
- **The load-bearing carry-over is the ghost — and M7 now makes the link
  itself.** The founder's fourth bullet is "Catching it out. Spotting a wrong
  answer that sounds right" — that *is* M7's ghost, in words instead of
  pictures. This used to be scheduled for M8 L1, i.e. for a module the child
  had not reached, while the ghost was live in front of them in M7 L7. It is
  now a **required beat inside M7 L7** (`module-7-lessons.md` §L7): the child
  who has just given Hatch a way to say *something else* is told, in the same
  breath, that the chatbot on their phone does not have one and must answer
  every time. **M8 L1 therefore RECALLS the link rather than making it** —
  "you met this in L7; here it is in sentences" — which is a stronger opening
  than a definition and costs M8 nothing.
- "Checking. Verifying an answer you cannot verify yourself" is likewise M7's
  law ("you can never read the rule; you can only test it") moved to language.
- **Setting rules is the sharpest contrast in the programme.** They have
  written rules in Python that were obeyed exactly. Here they write rules in
  English for a machine that will bend them, and must test that their rules
  hold — hence the behavioural gate (the child's rule card survives three
  authored adversarial tests), not a "did you write a rule" gate.

**M9 · Image and Design (83-91) — The Brush.** Entering: M7 + M8, so they can
specify and constrain in words. Image generation is new; art direction is new.

- **Earns these words:** *style* · *composition* · *art direction* ·
  *iteration*.
- **M9 is where Representation (AI4K12 Big Idea 2) lands.** M7 gives them
  Perception in one beat — the machine sees a 32x32 tray of light and dark,
  not a rocket (`module-7-lessons.md` §0). M9's medium makes the next step
  natural: a picture the machine MAKES is built from something that is not a
  picture. Name it there rather than bolting a second abstract beat onto M7.
- **Iterating IS the train-test-improve loop, in a new medium.** Say so. The
  "Ten Tries" step is M7's accuracy climb with pictures instead of a tray, and
  the forcing analog is the same shape: a pick without a written, cited reason
  does not count.
- **Consistency here is the INVERSE of M7's variety lesson**, and naming the
  inversion is good teaching. In M7, varied examples teach the idea and copies
  teach one drawing. In M9 they must hold ONE character across many images.
  Same child, opposite discipline, and both are true — variety in what you
  learn from, consistency in what you make.

**M10 · Sound and Film (92-100) — The Stage.** Entering: everything above.

- **Earns these words:** *storyboard* · *shot* · *pacing* · *mix*.
- **"Storyboarding. On paper, before any tool"** is the founder's first bullet
  and it is the same discipline as M7's "read the shelves before you retrain"
  and the whole Foundation track's plan-before-you-code. Frame it as a habit
  they already have, not a new rule.
- **Lyrics first, from the child.** The founder is explicit; the model assists
  structure only. This is the M8 rule card applied to a creative brief.
- **The Studio Law is in-world AND enforced at route level.** Family faces and
  voices only when the family provides them knowingly; never clone a real
  voice; never photoreal-fake a real person. The programme deliberately hands
  the detector rather than the fake, and says where: Cyber Guardian (Module
  14) is where they learn to spot this, so M10 sets it up rather than
  pre-empting it.

## D. Module 7 — shape summary

Full lesson-level specs: [`module-7-lessons.md`](./module-7-lessons.md).

- Nine lessons `blip-l1…blip-l9` (**ids frozen** — L1-L5 are published), each
  on the proven tiny 12-step skeleton (`story · unplugged ·
  guided(introducesConcept) · practice ×3 · quick-check 3Q · debug · create ·
  big-check 5Q · reflect · celebrate`), minutes summing to 45, ~440 XP.
- The child's dataset: three fixed sticker classes — **rocket / robot /
  donut**. Rocket↔robot is the DESIGNED confusable pair (shared boxy bodies)
  that pays off in L8's confusion grid; donut is the early win; all three are
  fun to draw at 8–11 with high style variety.
- Founder-topic map: learning-from-examples→L1 · making-the-data→L2 ·
  training-and-testing→L3+L4 (doubled to give generalization its own
  lesson) · breaking-it→L5 · bias→L6 · why-it-lies-confidently→L7 · ship
  day→L8+L9 (doubled so Drop Day is a real demo, not half authoring).
- Eight new registry concepts (new category `ml-basics`, child-pitched, with
  eval-enforced core facets): `learning-from-examples`, `training-data`,
  `accuracy-testing`, `generalization`, `garbage-in-garbage-out`,
  `dataset-bias`, `confidence-vs-correctness`, `error-analysis`. Existing
  registry ids credited via `conceptIds` where honest: `ai-vs-rule-based`,
  `inference-vs-training`, `debugging`, `evaluation-metrics`,
  `hallucination-mitigation`. **`embeddings-basics` is no longer a credit —
  it is a REQUIRED beat on L3's guided step, and it is now authored**
  (`blip-l3-train-test.json:214-226`; `module-7-lessons.md` §2). A credited
  concept authored nowhere is a concept the child never meets, and for a while
  that is exactly what this one was.
- `commit`/`commitRecall` beats (prod schema) are used exactly where the
  wrong answer is the lesson. As shipped there is one per lesson in L1-L5
  (the flop, the empty bucket, the speed round, the crew prediction, the
  poison); ahead, L6 keeps the boundary card and L7 carries the canonical
  one ("what will Hatch do with your
  shoe?" → the full-bar ghost, "ROBOT — very close"; see
  `module-7-lessons.md` §0.1 for why it is a bar and not a percentage).

### D1. As built — what L1-L5 actually did (2026-09-10)

This record was written before the build. Five lessons are now authored and
running, and they diverge from it in ways an L6-L9 author must inherit rather
than re-litigate. Where this section and the rest of the doc disagree, this
section wins.

| Designed | As built | Why it matters to L6-L9 |
|---|---|---|
| The child names their Blip | **The bot is Hatch**, one fixed name, named on the crate (`blip-l1-hatch.json:52-54`). No naming step, no name-carry machinery | "Blip"/"Blorp" in child copy is a build error (`validate-lessons.ts:235-265`). Write Hatch |
| L1 unplugged is "Teach Blorp", a partner teaches an alien | **"Be Hatch"** — one child plays Hatch, the other is the **Trainer**. No alien character. The Trainer job title is introduced *there*, at first use (`blip-l1-hatch.json:89-90`) | The child's role has a name from minute five. Use it; do not re-introduce it |
| The create step is a shift the child watches | **Every finale is an INSPECTION.** Hatch calls each belt card, the child taps ✓ Right / ✗ Wrong, and the score is the child's calls (§E) | An L6-L9 finale that cannot be failed by a careless inspector is not a finale |
| Diagrams TBD | **33 coded SVG teaching diagrams** (`components/concepts/BlipDiagrams.tsx:944-983`) wired onto explainer beats across all five lessons | Reuse before drawing. A `diagram` key with no component is now a validate error, and `pnpm check:blipart` renders every one |
| Four trainer modes | **Two**: `train` and `game` (§E) | `sabotage` and `grid` are unbuilt; L8 depends on `grid` |
| `stageConfig` per §E's knob sketch | A much smaller, `.strict()` schema (§E) | Every L6-L9 forcing knob named in the old sketch is fictional |
| `say` is the beat's narration | **`say` is TEACHER read-aloud and is not rendered to children in this module** (`sidebarMode: "stepFocus"`, `showNarration` unset — `ProjectWorkspacePage.tsx:1609`) | What a child READS is `caption` + `explainer.term`/`.text`/`.points`. Judge reading load on those. `say` is capped at 45 words as a hard validate error (`validate-lessons.ts:227`) |
| `validate:lessons` + `check:teacher-key` | Plus **`check:blipcarry`** (the child's Hatch survives a change of device), **`check:blipart`** (every diagram draws), **`check:hatchgame`** (the Be-Hatch game is playable end to end), **`playtest:module7`** (every trainer step is opened and finished in a browser), and validate rules for one-name, 45-word slides, dangling diagram keys and bare beats | These are the gates L6-L9 inherit. A lesson is not done when typecheck is green |

**The one thing L1-L5 got wrong that L6-L9 must not repeat:** the teacher layer
is authored and unreachable. Every beat carries a `teacherNote`, every
right-answer step carries a `teacherKey`, and almost none of it renders,
because `lesson.stage === "trainer"` classifies these as math stages. The
audit, the mechanism and the L6-L9 rule are in `module-7-lessons.md` §5.

**The same-machine bridge (2026-09-11).** The module's title is a claim about
the AI a child meets outside class, and five lessons taught the mechanism on
Hatch while mentioning the chatbot, the picture-maker or the face filter once
each, in the last beat, each under a different drawing. Two validate rules now
make the bridge a contract: every lesson carries one `blip-same-machine*`
diagram (one four-column map, Hatch beside the chatbot, the photo app and the
video feed, with that lesson's row lit: `BlipDiagrams.tsx` SameMachine), and
every big check carries one question flagged `transfer: true` that asks about
a real AI, not Hatch. Lesson one opens with the promise on its story step and
the module subtitle states it. No brand names in child copy; Hatch stays the
only named AI.

**Lesson five, as rebuilt (2026-09-11).** The Junk and Repair Race benches were
retired as near-duplicates of The Hunt and The Sneaky Ones (QA 10 Sep) and
Be the Saboteur took their slot. The two core facets they carried,
`junk-cards` and `aim-do-not-sweep`, now live on The Sneaky Ones and Be the
Saboteur as concept beats, so `node scripts/eval-lesson.mjs` coverage holds and
the big check's questions about junk and about emptying a bucket are still
taught. The rail's confusion report pools misses from the carry as well as
this device (`blipCarry.ts` BlipSlots now moves `trainerMisses` and
`trainerBest`), so a shared iPad shows the whole module.

## E. The trainer stage (Module 7's engineering, design level)

**`stageType: "trainer"`** — a sibling of the tap-driven no-blocks family
(pizza/candy/tower/bridge/coord): implements `StageRef { handlers, reset,
getResult }`, registers in `client/src/lib/blockly/stages/registry.tsx`, the
`STAGE_TYPES` union + strict config schema in
`client/src/data/projects/schema.ts`, and the `AppLabPanel` render switch.

**Screen anatomy** (one screen, projector-legible). Marked **NOT BUILT** where
the design ran ahead of the build — the same honesty this section already
applies to the TF.js paragraph below, and for the same reason: an L6-L9 author
reads this list as a menu, and half of it is not on the menu.

- **Class Shelf** (left): 2–4 class buckets, thumbnail rows with counts, tap
  to remove. Relabel and the **census strip (the L6 surface) are NOT BUILT**.
- **Capture Bay** (center): **Draw (canvas) + Pack (authored cards) only.**
  **Webcam and Upload are NOT BUILT and struck from v1** — `grep -rn webcam`
  over `stages/TrainerStage.tsx` and `lib/trainer/` returns nothing, the whole
  capture surface in the schema is `allowDraw` + `inkThreshold`
  (`schema.ts:951-956`), and a camera pointed at a classroom is a different
  child-safety case from a drawing pad even when no frame leaves the device
  (§F.1). Ink-quality meter on Draw.
- **TRAIN lever**: big, physical, fill animation while fitting.
- **Projection Wall** (right): Hatch's face projects the current guess +
  per-class **match bars** — a bar plus "very close / close / not close",
  never a number (`engine.ts:76-89`); the scripted **Test Tray**. The accuracy
  **sparkline**, the **Ghost Journal** drawer (L7+) and the **Grid view** (L8
  confusion matrix) are **NOT BUILT**.
- **The finale is an INSPECTION, not a cutscene.** In `game` mode Hatch calls
  each belt card and the CHILD taps ✓ Right / ✗ Wrong
  (`TrainerStage.tsx:532-538`, buttons at `:750` and `:758`); the score is what
  the CHILD called correctly, not what the model got right (`:699`). Every
  belt carries at least one card the authored seed model misreads, so blind
  agreement fails, and that card has to be one a child can READ (a shooting
  star, a small upright robot), never a scribble: a child cannot judge a call
  on a shape they cannot classify either. Where a finale also carries the
  child's own drawings (`carryDrawings`), the pack lists SPARES, cards in
  geometry the bait does not use, each misread by the seed on its own; the
  bench swaps one in for the bait only when the child's model reads all six
  right (`client/src/lib/trainer/belt.ts`, `pickBelt`). Asserted in CI:
  *"every finale carries a card the SEED model misreads, and no bar is met by
  blind agreement"*, which also prints how much of the carried space still
  leaves something to catch (`pnpm eval:trainer`). **Author every L6-L9
  finale this way.** It is the module's consumer stance in one interaction:
  the child is the judge of the machine, not its audience.
- **Modes** (`stageConfig.mode`): `train` · `game` (the Drop Sorter conveyor),
  and **that is all of them**. `sabotage` and `grid` were designed and
  **NOT BUILT**: the enum is `z.enum(["train", "game"])` (`schema.ts:932`).
  L5's sabotage day runs as ordinary `train` steps over poisoned packs and
  teaches perfectly well that way; L8's grid is an open engineering item
  (E1a in [`engineering-track.md`](./engineering-track.md)).

**stageConfig knobs — AS SHIPPED.** Source of truth:
`client/src/data/projects/schema.ts:930-1020`. **This block is a summary and
it loses to the file.**

The knob list this section used to carry was a design sketch, and an author
who writes L6 from it writes a config the schema rejects: `TrainerConfig` is
`.strict()`, so every unknown key is a hard validation error. **None of these
exist**: `balanceRatio`, `requireCycles`, `accuracy{trayId,min,star3}`,
`dualTray`, `varietyMinDistance`, `ghostJournalMin`, `gridCellMin`,
`reportLines`, `breakBelow`, nor the top-level `packs[]`, `capture{}`,
`engine{}`, `ui{}` and `game{}` blocks. Packs are plain string ids resolved in
`lib/trainer/packs.ts` — there is no manifest object, no `embeddingCache`, no
`checksum`. What L6-L9 actually need on top of this list is scheduled as
platform work (E1a in [`engineering-track.md`](./engineering-track.md)), not
assumed from this record.

```
mode?:          "train" | "game"          // sabotage / grid: NOT BUILT
classes:        [{ id, label, emoji }]    // min 2, MAX 4 (schema.ts:938)
crate?:         string                    // pack the child can tap-feed
seedPack?:      string                    // pack preloaded into the buckets
seedCards?:     string[]                  // exactly these card ids
tray?:          string                    // the scripted test-tray pack
conveyor?:      string                    // the belt pack (game mode only)
k?:             number                    // every shipped step sets 1
allowDraw?:     boolean
carryDrawings?: boolean   // the child's own cards, gathered across the whole
                          // module by lib/blipCarry.ts and filtered to this
                          // bench's classes (ProjectWorkspacePage.tsx:62-79)
inkThreshold?:  number
blipName?:      string    // frozen machinery, not copy — the bot is Hatch
gates?: {
  minPerClass?      // per-bucket size gate
  gateClasses?[]    // scope minPerClass / drawnPerClass to named classes
  trayMin?          // score bar on the test tray
  requireFailFirst? // must fail before the fix counts
  readWall?         // must find the least-sure card
  beforeAfter?      // needs a first addition, so it needs allowDraw
  drawnPerClass?    // N drawings of their own, per class
  cleanupTagged?    // find and remove every planted card
  finishRound?      // game mode only: the belt ran
  roundMin?         // game mode only: the belt's competence bar
  star3?: { trayMin?, roundMin?, wallFirstTry?, noExtraRemovals?, keepScore? }
}
```

`getResult` returns win when the step's **required** gates pass. Meeting every
`star3` criterion as well scores 3★, otherwise a pass is 2★ — unlike the
blocks path, which blocks a 2★, because a trainer step's required gates
already did the forcing (`schema.ts:982-991`). Name in `star3` only what
separates a strong run from a scraped one **on that step**: a bar nearly
everyone clears is a participation ribbon wearing a star.

**ML approach (AS SHIPPED — this paragraph used to describe a plan that the
build did not take):** a k-nearest-neighbour classifier over normalized 32×32
grayscale features, in **pure TypeScript with no dependency at all**
(`client/src/lib/trainer/engine.ts`; verified: no `@tensorflow/*` in any
package.json, no network call anywhere under `lib/trainer/`). Fully
client-side: no child drawing leaves the device for training or inference.

The design originally specced TensorFlow.js + MobileNet embeddings via the
Pyodide CDN pattern, i.e. the Teachable Machine architecture. That is still
the upgrade path and `embed()` is the seam for it, but it is NOT what runs,
and the reason the simpler engine won is the never-fake doctrine below: pure
TypeScript over number arrays means the SAME code runs in the browser stage
and in the node proof harness, so `eval-trainer` can assert the actual
pedagogy (the one-example flop lands at 4/6; the junk card really poisons;
the wobbly star really does read "not close") against the engine the child
uses. A CDN-loaded model would have made those proofs impossible to run in
CI, which is the one thing this module cannot give up.

**And the consequence that constrains L6-L9: every shipped step runs `k: 1`**
(30 of 30 across the five lesson files; the engine's own default is 5,
`engine.ts:166`). So `classify`'s similarity-weighted vote never fires, and
`shares` is always 1.00 for the winner and 0.00 for everyone else
(`engine.ts:56-63`). Two things follow and both are load-bearing. First, the
child's mental model is honestly **"closest memory wins"** — which is why the
wall draws nearest-similarity and not a vote share, and why `k: 1` is
deliberate rather than a default nobody changed (`schema.ts:949`). Second,
**nothing that depends on counts outvoting each other can be taught on this
bench**: not "feed more good cards to outnumber the bad one" (correctly keyed
as a misconception in L5), and not bias by class count. Any set-piece whose
effect is supposed to come from how MANY must be proven in `eval-trainer`
before it is authored, or re-designed so the effect acts through **coverage**
— which this engine demonstrably does respond to.

**The never-fake doctrine:** KNN over fixed embeddings is deterministic
given the dataset; `trainSeed` pins any shuffle; trays are fixed-order.
Set-piece outcomes (L6's skew, L7's high-confidence ghost, L4's memorizer
flop) are guaranteed by author-time dataset design and PROVEN by a new
`scripts/eval-trainer.ts` harness that runs the REAL engine over every
authored pack headlessly and asserts the teaching outcome — the
maze-generator forcing-proof law, applied to data. Runtime numbers are never
authored; only datasets are.

**Persistence (AS SHIPPED — simpler than the design, and it works).** The
design called for a typed `student_progress.extra.aiStudio` slice with
int8-quantized embeddings and a NEW `POST /api/play/snapshot` route. **Neither
was built.** What ships is `aiStudioDrawings` — plain base64 cards, capped at
the last 24 — on the ordinary per-project state slot (`store.ts:118`,
`:1051`), riding the progress route that already exists. Nothing new on the
API, and nothing to release-verify.

The problem that shape *creates* is that every lesson of the module is its own
`projectId`, and the child raises ONE Hatch across all nine. Both slots the
bench needs (`characterSheet`, `aiStudioDrawings`) are per-project, and
`loadProject` fetches exactly one row — so a shared classroom iPad that never
opened L1 met an empty bucket in L2. **`client/src/lib/blipCarry.ts` closes
that**: it gathers the sibling lessons' two slots from the server
(`GET /api/play/progress/all`, `play.routes.ts:127-132`) as reference data,
deliberately not as a `projects` row. It is guarded by `pnpm check:blipcarry`,
which drives the real store in a real browser over both auth branches.

Still **NOT BUILT**: model manifests v1-v4, `accuracyHistory`, `ghostJournal`,
`ghostMap` — L7 and L8 depend on the last two (E1a). The Ghost Map is still
specced as a client-side print-CSS printable; teachers still read progress via
`ai_studio_*` student_events in PeekPanel/room detail, plus the one
high-leverage fix: include the authored `misconception` field in the
`quiz_answer` event payload (E7).

## F. Reconciliations

1. **NORTH-STAR H5** ("child-facing AI only behind the written safety
   case"): Module 7 complies by construction — client-side, non-generative,
   no child data to any model API, **and no camera**. State that scope note
   inside the safety case anyway. The "no camera" clause is why Webcam and
   Upload are struck from the Capture Bay (§E) rather than merely unbuilt: a
   camera pointed at a classroom of 8-11-year-olds is a different safety case
   from a drawing pad even when every frame stays on the device, and it would
   drag this module into a gate it currently escapes by construction. If a
   webcam is ever wanted it is an explicit engineering-track item with its own
   written note (frames stay on device, nothing is persisted, nothing is
   uploaded) **plus an amendment to this clause** — not a tab somebody adds. The written safety case (E10) is a HARD GATE before any M8
   generative lesson, and it also regularizes the already-live student Concy
   chat + image routes. Amend NORTH-STAR per its own amendment rule when
   that lands.
2. **"Create with AI" teaser** (`LandingPage.tsx`, Grades 2–3, "October"):
   AI Studio takes neither teaser name. When Module 7 nears ship, replace or
   re-scope the teaser — Suneet's call.
3. **Sharing disabled product-wide** → every ship day is in-class demo +
   family attendance + printable artifact + portfolio. No lesson copy may
   promise a public link.
4. **Class counting**: M7 = classes 66–74 (9) · M8 = 75–82 (8) · M9 = 83–91
   (9) · M10 = 92–100 (9) = 35 classes, matching the curriculum map; ≈17.5
   weeks at 2 classes/week.
5. **Stale docs**: CLAUDE.md says "13 stage types"; prod schema has 18;
   `trainer` makes 19. Update CLAUDE.md when the stage lands. Catalog
   taxonomy for this program: course `coding` → curriculum `coding-g3-5-paid`
   → module `how-ai-works` → lessons `blip-l1…l9`; the new curriculum must
   ALSO be listed in `courses.json` (known orphan bug with math-g5/g6).
6. **Named AIs**: Concy (the platform tutor persona/route) is NOT Hatch (the
   story character and trainer UI), and neither is the M8 study buddy the
   child will name later. Lesson copy must never conflate them. Hatch's name
   is fixed; the M8 study buddy is the one thing in this track a child names,
   which is why it can be named at all — it lives in one lesson's UI, not in
   nine lessons' copy.
