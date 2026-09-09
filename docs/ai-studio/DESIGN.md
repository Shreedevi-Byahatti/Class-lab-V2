# AI Studio — Module 7 design record ("The Hatch")

**Status:** design record, 2026-09-09. Approved direction for the second paid
program (`coding-g3-5-paid`). This document is the module-level design; the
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
- Working titles "The Hatch" / "Blip" / "SlopWorks" are renameable until the
  first lesson JSON is published (ids freeze then, per ADR-001).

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
  contrasts "a rule you wrote" with "a Blip you can only show", the rule on
  screen is *their own code*, not blocks.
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

A crate washes up behind the school. Inside: a blank hatchling bot, a
**Blip** — no name, no knowledge, big expressive projector eyes. **The child
names their own Blip.** Everything it will ever know comes from what the
child shows it, and it gets things wrong in hilarious, endearing ways. Its
shell carries **four dark sockets** — Eye, Voice, Brush, Stage — one lit per
module as it evolves.

The crate also holds the battered **Hatch Manual**, author unknown (sequel
hook), one law per page. Each lesson's unplugged step opens a page:

> L1 "FEED IT EXAMPLES. IT EATS NOTHING ELSE." · L2 "A COLLECTION WITH NAMES
> IS A DATASET." · L3 "NEVER TRUST A BRIGHT GUESS UNTESTED." · L4 "NEW EYES
> TELL THE TRUTH." · L5 "TO GUARD IT, BREAK IT YOURSELF." · L6 "IT IS ONLY AS
> FAIR AS ITS SHELVES." · L7 "BEWARE THE GHOST. IT SHINES BRIGHTEST WHERE IT
> KNOWS LEAST." · L8 "NO DROP SHIPS WITHOUT ITS MAP OF WEAKNESSES." · L9 "A
> TRAINED BLIP IS A PROMISE. KEEP IT."

Across town: **SlopWorks™**, the automated junk factory, floods the feed
with a million identical machine-made posters, songs and answers a day. Not
evil — **undirected**. It is the living argument for why a trainer matters,
and the source of the module's sabotage and ghost set-pieces. Humor register:
original absurd parody-slop ("BANANA-CAT PHONE 5000!!!", "100% REAL DRAGON
(not real)") — brainrot cadence, zero dated real memes, nothing licensed.

The child's crew runs **sticker drops** — hand-drawn, limited, real — and
the Blip's first job (Module 7) is learning to SEE well enough to run the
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
| The child | The Trainer (role evolves per module: Trainer → Director → Art Director → Showrunner) | Decides, trains, tests, ships |
| Their Blip (child-named) | The hatchling bot; projector eyes show every guess + confidence | Learns ONLY from examples; wrong in funny ways |
| The Hatch Manual | One law per page; author unknown | Opens each unplugged step |
| SlopWorks™ (offstage) | The undirected junk factory | Pressure + sabotage + the ghost flyer |

## C. Track arc (context — Module 7 is the build focus)

Each module = one EVOLUTION socket lighting up on the child's Blip:

| Module | Evolution | The Blip gains | Ship day |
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
different again, because **M7's output becomes their prior knowledge**. Three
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

**M8 · Directing AI (75-82) — The Voice.** *This is the first generative AI in
the entire 150-class programme.* AI was off for 30 classes, restricted through
the Languages track, and M7 is deliberately non-generative (a client-side
classifier, no language model anywhere). So the cohort arrives **fluent in
training and completely new to prompting**. Do not assume chatbot experience:
research for this age group says they know the products exist and score
lowest of any age band on limits and risks, which is exactly the gap M8 fills.

- **Earns these words:** *prompt* · *context* · *rule card* · **word-ghost**.
- **The load-bearing carry-over is the ghost.** The founder's fourth bullet is
  "Catching it out. Spotting a wrong answer that sounds right" — that *is*
  M7's ghost, in words instead of pictures. Name it as the same animal:
  they hunted ghosts in a classifier, now they hunt them in sentences. This is
  the single strongest link in the track and it must be explicit in L1 of M8,
  not implied.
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

- Nine lessons `blip-l1…blip-l9` (ids provisional until names lock), each on
  the proven tiny 12-step skeleton (`story · unplugged ·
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
  `inference-vs-training`, `embeddings-basics`, `debugging`,
  `evaluation-metrics`, `hallucination-mitigation`.
- `commit`/`commitRecall` beats (prod schema) are used exactly where the
  wrong answer is the lesson: L4 (predict the partner-pack score), L6 (the
  boundary card), and canonically L7 ("what will your Blip do with your
  shoe?" → the full-bar ghost, "ROBOT — very close"; see
  `module-7-lessons.md` §0.1 for why it is a bar and not a percentage).

## E. The trainer stage (Module 7's engineering, design level)

**`stageType: "trainer"`** — a sibling of the tap-driven no-blocks family
(pizza/candy/tower/bridge/coord): implements `StageRef { handlers, reset,
getResult }`, registers in `client/src/lib/blockly/stages/registry.tsx`, the
`STAGE_TYPES` union + strict config schema in
`client/src/data/projects/schema.ts`, and the `AppLabPanel` render switch.

**Screen anatomy** (one screen, projector-legible):
- **Class Shelf** (left): 2–4 class buckets, thumbnail rows with counts, tap
  to remove/relabel, census strip (the L6 surface).
- **Capture Bay** (center): tabs Draw (canvas) / Webcam / Upload / Pack
  (authored cards); ink-quality meter on Draw.
- **TRAIN lever**: big, physical, fill animation while fitting.
- **Projection Wall** (right): the Blip's face projects the current guess +
  per-class confidence bars; accuracy meter + sparkline history; scripted
  **Test Tray**; **Ghost Journal** drawer (L7+); **Grid view** (L8 confusion
  matrix heat-map).
- **Modes** (`stageConfig.mode`): `train` · `sabotage` (poison tools on a
  model COPY) · `grid` (matrix tester) · `game` (Drop Sorter conveyor).

**stageConfig knobs** — the authoring/forcing surface (the analog of
`maxBlocks`/`requireBlockType`):

```
classes:  [{ id, label, seedPack?, minExamples?, maxExamples? }]
packs:    [{ id, title, path, role: "train"|"test"|"poison"|"bait"|"crew",
             embeddingCache?, checksum }]
gates:    { minPerClass, balanceRatio, requireCycles,
            accuracy: { trayId, min, star3 }, dualTray?,
            varietyMinDistance?, ghostJournalMin?, gridCellMin?,
            reportLines?, cleanupTagged?, breakBelow? }
capture:  { draw, webcam, upload, pack, inkThreshold, dedupeDistance }
engine:   { k: 5, backendOrder: ["webgl","wasm","cpu"], trainSeed,
            tieBreak: "stable" }
mode:     "train" | "sabotage" | "grid" | "game"
game?:    { items, binLabels, roundLength }
ui:       { sparkline, census, journal, grid }
```

`getResult` returns win when the step's gates pass; a win that missed a
3★-gate scores 2★ (the maze `masteryStars` semantics).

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

**The never-fake doctrine:** KNN over fixed embeddings is deterministic
given the dataset; `trainSeed` pins any shuffle; trays are fixed-order.
Set-piece outcomes (L6's skew, L7's high-confidence ghost, L4's memorizer
flop) are guaranteed by author-time dataset design and PROVEN by a new
`scripts/eval-trainer.mjs` harness that runs the REAL engine over every
authored pack headlessly and asserts the teaching outcome — the
maze-generator forcing-proof law, applied to data. Runtime numbers are never
authored; only datasets are.

**Persistence:** a typed zod slice `student_progress.extra.aiStudio`
(dataset with int8-quantized embeddings ~1KB/example, model manifests
v1–v4, accuracyHistory, ghostJournal, ghostMap, badges) — no new DB column
for v1. Drawings persist via a NEW `POST /api/play/snapshot` route (today's
snapshot route is teacher-JWT only) into
`students/{id}/{projectId}/dataset/`. The Ghost Map renders as a client-side
print-CSS printable; teachers read it via new `ai_studio_*` student_events in
PeekPanel/room detail, plus one high-leverage fix: include the authored
`misconception` field in the `quiz_answer` event payload.

## F. Reconciliations

1. **NORTH-STAR H5** ("child-facing AI only behind the written safety
   case"): Module 7 complies by construction — client-side, non-generative,
   no child data to any model API. State that scope note inside the safety
   case anyway. The written safety case (E10) is a HARD GATE before any M8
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
6. **Named AIs**: Concy (the platform tutor persona/route) is NOT the
   child's Blip (the story character and trainer UI), and neither is the M8
   study buddy the child will name later. Lesson copy must never conflate
   them.
