# Module 7 · "How AI Actually Works" — lesson specs (authoring depth)

> **Naming, settled (2026-09-10).** The bot is **Hatch**. One fixed name for
> every child; there is no naming step and no name-carry machinery. The
> `blip-*` lesson ids, the pack ids, `blipName` in the schema and this
> filename are frozen machinery (ADR-001) and stay exactly as they are.
> Nothing a child reads may say "Blip" or "Blorp" —
> `scripts/validate-lessons.ts:235-265` is a hard build error on it.

World: **The Hatch** (see [`DESIGN.md`](./DESIGN.md)). Nine lessons,
`blip-l1…blip-l9`; **L1-L5 are authored and running, ids frozen** per
ADR-001. **§0.2 records what L1-L5 actually shipped** and where the specs
below were overtaken — read it before authoring L6-L9, because three of the
four remaining lessons are specced against a `stageConfig` surface that does
not exist. These specs follow the tiny module's proven shapes and the repo's
authoring law (tiny-authoring-playbook, eval-lesson rules, teacher-key
skill).

## 0. Shared frame

- **Skeleton** (verified against `tiny-l3-loops.json`): `story · unplugged ·
  guided(introducesConcept) · practice ×3 · checkpoint "Quick Check"(3Q) ·
  debug · create · checkpoint "Big Check"(5Q) · reflect · celebrate`.
  Default minute budget (sums to 45): `2 · 5 · 7 · 4 · 4 · 4 · 3 · 4 · 5 ·
  4 · 2 · 1`. XP as tiny: 25/task + 5/question + 100 finish ≈ 440. Flexes
  are called out per lesson and justified (tiny's own L1 two-guided
  precedent).
- **Stages:** story/unplugged/checkpoints/reflect/celebrate on `teach`;
  guided/practice/debug/create on the **`trainer`** stage in one of its
  **two built modes — `train` and `game`** (`schema.ts:932`). `sabotage` and
  `grid` were designed and never built; L5 runs its sabotage day as ordinary
  `train` steps over poisoned packs, and L8's grid is an open engineering
  item (E1a in [`engineering-track.md`](./engineering-track.md)).
- **Every quiz beat** carries `concept` / `level`
  (recognize|apply|reason) / `objective`; every wrong option carries
  `feedback` + `misconception` (eval-enforced).
- **The dataset and models accrete across lessons.** Three fixed sticker
  classes: **rocket / robot / donut** — rocket↔robot is the DESIGNED
  confusable pair (shared boxy bodies) that pays off in L8; donut is the
  early win. The child's ~30 drawings, model versions v1–v4, accuracy
  history, Ghost Journal and Ghost Map all persist (trainer persistence
  spec). **L2 deliberately has NO balance gate** — L6's bias reveal depends
  on skew being possible.
- **Set-piece doctrine:** curated packs are author-time designed and
  **headlessly proven** (`scripts/eval-trainer.ts`) to produce the teaching
  outcome through the REAL engine. Nothing fakes a number at runtime, ever.
- **Copy rules** (validate-enforced unless marked): captions ≤12 words with
  ONE **signal** word; no em-dashes in kid-facing copy; one correct option per
  question (zero on commit beats); `teacherNote` on every beat; the bot is
  **Hatch** and "Blip"/"Blorp" is a hard error; every beat carries a visual
  (a bare beat falls through to a placeholder dragon, and 27 nearly shipped —
  `validate-lessons.ts:267-273`); a `diagram` key must name a real component.
- **What the child actually READS is not `say`.** In this module `say` is
  **teacher read-aloud narration and is never rendered to a child**
  (`sidebarMode: "stepFocus"`, `showNarration` unset —
  `ProjectWorkspacePage.tsx:1609`). The child reads `caption` +
  `explainer.term` + `explainer.text` + `explainer.points`. **Judge reading
  load on those, never on `say`.** `say` has its own hard cap of 45 words,
  because it is spoken to an eight-year-old (`validate-lessons.ts:227`);
  child-visible text currently averages ~27 words a slide, which is the bar
  L6-L9 should hold.
- **Every real-world hook states its limit in the same breath.** The hooks
  point at chatbots and image generators, which is right — it is the whole
  reason this module exists. But a hook that only says "same as what you just
  did" teaches the most common adult misconception about LLMs. The claim a
  child may carry away is ***it learned from examples somebody chose***. The
  claims they may NOT carry are *same job*, *same loop*, and *it finds the
  closest thing it remembers*: chatbots and image generators are trained on
  examples, they do **not** sort into buckets and they do **not** answer by
  nearest memory. The shipped models to copy are
  `blip-l1-hatch.json:981-984` ("Hatch finds the closest card it remembers.
  Big AIs are built differently and still learn from examples.") and
  `blip-l2-feed-it.json:996-999` ("It does not sort pictures into buckets. It
  makes new ones. The same part: people chose what it learned from.").
- **The Trainer's Question — the module's spine, and the thing they keep.**
  "You choose the data" is the producer skill and it is a superb way in. It
  is also the *least* durable idea here: these children will spend their
  lives as subjects of models whose data they will never choose. What they
  keep is the consumer habit — **"tested on what? drawn by who?"**
  (`blip-l4-new-eyes.json:989-998`) and **"what has it been fed lately?"**
  (`blip-l5-break-it.json:855-877`). Both are excellent and both are
  currently terminal — nothing recalls them — and the quiz bank barely looks
  backwards either: of 43 graded questions carrying a `concept`, exactly ONE
  asks about a concept an earlier lesson introduced (measured 2026-09-10;
  `blip-l3-train-test` big-check, on `training-data`). **Every remaining lesson
  gives the Trainer's Question a home, in the child's own words, on a step
  that captures the answer** — L6 "who is missing from the shelves?" · L7
  "bright is not right — how would I check?" · L8 the Ghost Map IS the
  question written down · L9 it is what the child says to a family member who
  asks whether it works. This is what converts a producer skill they may
  never use into a consumer habit they will use for the rest of their lives.
- **The machine does not see a rocket — it sees a 32x32 tray of light and
  dark** (AI4K12 Big Idea 1, Perception). Coverage across L1-L5 was Big Idea 3
  (Learning) five times over, with Perception and Representation absent
  entirely — the cheapest durable idea the engine contains, and the one that
  turns "closest memory wins" from a slogan into a mechanism. Without it every
  later "why did it miss?" answer is magic; with it the wobbly star, the
  memoriser and the ghost all have the same visible cause. **Now authored, as
  one beat on L3's guided step** (`blip-l3-train-test.json:214-226` — "Hatch
  never sees a rocket. It sees a little tray of light and dark squares… Close
  means the squares line up. That is the whole trick."), because `PixelThumb`
  already draws that exact grid on every tray tile. **L6-L9 may now build on
  it** — "why did it miss?" has a mechanical answer the child has met, and
  the answer is *the squares did not line up*.

## 0.1 Calibration — who is in the room (READ WITH `DESIGN.md` §A0)

Module 7 is **class 66 of 150**. Every spec below is written for a child who
has finished Logic and Steps, Variables and Events, **Debug It**, My First
Website, **Making It Move (JavaScript)** and **Hello Python (typed by hand)**,
and who has had **AI switched off or restricted for all 65 of those classes**.
Three rules follow, and the first two are easy to get backwards:

1. **Never pitch the coding down.** They write Python. Any contrast between
   "a rule you wrote" and "a machine you can only show" puts *their own code*
   on screen, not blocks. Callbacks to loops, conditions and variables may
   assume fluency. (Shipped: `blip-l1-hatch.json:176`.)
2. **Never assume the AI.** `example`, `training`, `test set`, `dataset`,
   `accuracy`, `bias`, `confidence` and the word **AI** are all new. Each
   lesson carries an **Earns these words** line: a word may be *used* only at
   or after the lesson that earns it, and it is earned by doing then naming
   (ANCHOR+NAME), never by definition first.
3. **Their vocabulary is the shortcut.** They have written bug reports
   (Module 3), so a data problem is a bug hunt in a new place, and the Ghost
   Map is a bug report for a model. Use their words instead of inventing new
   ones.

**Maths ceiling: no percentages anywhere a child reads.** Percent is a Grade 6
topic; Grades 3-5 work in fractions. Scores are fractions of the tray
(`10/12`); the confidence wall is a bar plus plain words — **very close /
close / not close** (`engine.matchWord`). Star thresholds below are fractions
for the same reason. This is not cosmetic: L7's hook used to be
"ROBOT — 93%", a number this cohort cannot read, in the module's single most
important moment.

**Class progression:** L1 runs on the crate's starter pair (**stars vs
hearts**) because two classes is the smallest thing that can flop. The
module's real three classes (**rocket / robot / donut**) arrive with the
sticker drop in L2 and hold from there.

## 0.2 As shipped, L1-L5 — read before authoring L6-L9

The specs below were written before the build. Five lessons now exist, and
they diverge. `DESIGN.md` §D1 is the full designed-vs-built table; these are
the four that change how you author.

1. **The bot is Hatch and the child never names it.** L1 step 1 reads the name
   off the crate (`blip-l1-hatch.json:52-54`). L1's unplugged step is
   **"Be Hatch"** (`teach-blorp` — the id is frozen machinery): one child
   plays Hatch, the other is the **Trainer**, and there is no alien character.
   **Trainer is introduced there, at first use**
   (`blip-l1-hatch.json:89-90`) — L6-L9 use the word, they do not re-introduce
   it.
2. **Every finale is an INSPECTION, not a cutscene.** In `game` mode Hatch
   calls each belt card and the CHILD taps ✓ Right / ✗ Wrong
   (`TrainerStage.tsx:527-533`, `:745`, `:753`); the score is what the child
   called correctly, not what the model got right (`:694`). Each belt carries
   at least one card the model misreads, so blind agreement fails — CI asserts
   it: *"every finale can be failed by a careless inspector — all 5 belts
   carry a card the Blip misreads, and no bar is met by blind agreement"*
   (`pnpm eval:trainer`). **Author L6-L9's finales the same way, and prove the
   misread card in `eval-trainer` before the JSON is written.**
3. **The teaching pictures are code, and there are 33 of them**
   (`components/concepts/BlipDiagrams.tsx:944-983`), wired onto explainer
   beats across all five lessons. Reuse before drawing. A `diagram` key naming
   a component that does not exist is now a validate error, and
   `pnpm check:blipart` renders every diagram and every beat and fails on a
   blank one.
4. **The gate ladder grew.** A lesson is not done when typecheck is green:

   ```
   pnpm typecheck · pnpm build · pnpm validate:lessons · pnpm eval:trainer
   pnpm playtest:trainer     (vite on 5199)
   pnpm playtest:module7     (vite on 5174) — opens EVERY trainer step and finishes it
   pnpm check:blipcarry      — the child's Hatch survives a change of device
   pnpm check:blipart        (vite on 5199) — every diagram draws
   pnpm check:hatchgame      (vite on 5199) — the Be-Hatch game is playable end to end
   ```

   `validate:lessons` additionally enforces one-name, the 45-word `say` cap,
   dangling diagram keys and bare beats. `playtest:module7` exists because
   four steps once shipped that **no input could complete**, through
   typecheck, validate and eval-trainer all green — reasoning about a gate is
   not the same as pressing the button.

## 1. Founder-topic → lesson map

| Founder bullet | Lesson(s) |
|---|---|
| 1 Learning from examples (what training means) | **L1** |
| 2 Making the data (the child creates the training set) | **L2** |
| 3 Training and testing (watching accuracy change) | **L3** + **L4** (doubled: L4 is generalization — "never test on what you trained on") |
| 4 Breaking it (deliberately bad data) | **L5** |
| 5 Bias (unfair without anyone meaning it) | **L6** |
| 6 Why it lies confidently ("the single most useful thing") | **L7** |
| 7 Ship day (demo + confusion report) | **L8** (build the show + the map) + **L9** (Drop Day proper) |

The ML-for-Kids move (the trained model becomes a game ingredient, not an
endpoint) lands in L8's Drop Sorter and is what families play on L9.

## 2. New registry entries (category `ml-basics`)

New concepts in `client/src/data/concepts/registry.json` with core facets in
`concept-facets.json` (core = eval-enforced teach coverage):

| id | Title | Core facets | Non-core |
|---|---|---|---|
| `learning-from-examples` | Learning from Examples | `examples-teach` (you show examples; it finds its own rule) · `rule-is-hidden` (you cannot read the learned rule, only test it) | `try-and-test` |
| `training-data` | Training Data | `class-buckets` (a dataset = examples sorted into named classes) · `label-carefully` (a wrong label teaches a wrong rule) | `every-example-counts` |
| `accuracy-testing` | Accuracy & Testing | `test-to-know` (learning is invisible; testing measures it) · `accuracy-score` (right out of total) | `watch-it-change` |
| `generalization` | The New-Eyes Test | `fresh-test` (real tests use examples it never saw) · `variety-wins` (varied examples teach the idea; copies teach one drawing) | `memorize-vs-learn` |
| `garbage-in-garbage-out` | Garbage In, Garbage Out | `data-causes-behavior` (mistakes match the bad data) · `trace-the-error` (find bad data by its error pattern) · `fix-with-data` (retraining fixes; scolding does not) | — |
| `dataset-bias` | Dataset Bias | `unbalanced-data` · `unfair-without-meaning` (nobody chose unfair; the shelves did) · `balance-to-fix` | `style-bias` |
| `confidence-vs-correctness` | Confidence vs Correctness | `must-answer` (a classifier always picks from its classes) · `confidence-not-truth` (the bar shows sure, not right) · `ghost-check` (bright + wrong = ghost; always check) | `something-else-class` |
| `error-analysis` | Error Analysis | `test-everything` · `confusion-pairs` (which pairs mix up most) · `report-honestly` (a good engineer publishes what fails) | — |

Reused existing ids (credited via `conceptIds`, never `introducesConcept`):
`ai-vs-rule-based` (L1), `inference-vs-training` (L1, L3 — body needs G3-5
re-pitch), `debugging` (L5), `evaluation-metrics` (L8),
`hallucination-mitigation` (L7 — the grown-up name, cross-linked from the
`confidence-vs-correctness` body).

`embeddings-basics` (L3) is **no longer a credit — it is a REQUIRED beat, and
it is now authored**: `blip-l3-train-test.json:214-226`, on the `the-loop`
guided step, whose `conceptIds` carry it. A credited concept authored nowhere
is a concept the child never meets, and for a while that is exactly what this
one was. The beat shows the machine's OWN representation — the `PixelThumb`
tile on the tray already draws the exact 32x32 grid the model sees — and says
in the child's words *that is what it looks at*. It is AI4K12 Big Idea 1
(Perception) in one beat, and it is what makes "closest memory wins" a
mechanism instead of a slogan (§0). **Keep it earning its place**: L6's
missing kind, L7's ghost and L8's confusion pair should all be explainable
back to it.

---

## 3. Lesson specs

Format: id · title · concept · story beat · step outline (deviations from
the default skeleton/minutes noted) · forcing · commit/recall · what
ships/accretes · sample `teacherKey.teaches` lines (only on right-answer
steps, 8–16 words, per the teacher-key skill).

---

### L1 · `blip-l1-hatch` — "Lesson 1 · The Hatch"

**Introduces:** `learning-from-examples` (+credits `ai-vs-rule-based`,
`inference-vs-training`).

**Earns these words:** *example* · *training* · *test* · *memory* · **AI**. AI is named at the reflect step, after they have done it, and lands against the 65 classes in which they typed every rule themselves. Nothing here may lean on prior AI knowledge: there is none.

*(AS SHIPPED — this spec has been reconciled against `blip-l1-hatch.json`.)*

**Story:** A crate washes up behind the school. Inside: a blank hatchling bot
with big projector eyes, and a battered book that gives its name: **Hatch**.
The name is the same for every child; there is no naming step. First
discovery: there is no rule slot to type into. Hatch can ONLY be shown. The
Hatch Manual, page 1: "FEED IT EXAMPLES. IT EATS NOTHING ELSE." Train its very
first eye on the crate's starter pack (stars vs hearts). Looks ahead: the
crew's sticker drop is coming, full of shapes Hatch has never seen.

| # | step | stage | The child… |
|---|---|---|---|
| 1 | story | teach | Opens the crate; reads the name off it (**Hatch**); the no-rule-slot reveal |
| 2 | unplugged | teach | **"Be Hatch"**: one child plays Hatch, the other is the **Trainer**. The Trainer sorts eight cards by one of three secret rules IN SILENCE; Hatch places three fresh cards from the piles alone; the Trainer marks them. No alien, no machine. **This is where the class first hears the word Trainer** — say it out loud |
| 3 | guided (introduces) | trainer | Loads 3 stars + 3 hearts from the starter pack, pulls TRAIN, watches the bars light; tests 2 cards |
| 4 | practice 1 | trainer | The one-example flop: trains on 1/class, the tray fails; grows to 8/class, retrains, passes |
| 5 | practice 2 | trainer | Runs the 6-card test tray; reads confidence bars; marks each guess right or wrong |
| 6 | practice 3 | trainer | Draws 2 of their OWN examples into each bucket (first personal drawings), retrains, passes the tray |
| 7 | quick-check | teach | 3Q |
| 8 | debug | trainer | One bucket holds a scribble; Hatch keeps missing one tray card; find it, remove it, retrain (foreshadows L5) |
| 9 | create | trainer (`game`) | **"First shift" — an INSPECTION.** Hatch calls each of the 6 belt cards and the CHILD taps ✓ Right / ✗ Wrong. The score is the child's calls; the belt carries a card Hatch misreads, so agreeing with everything fails. No key (create) |
| 10–12 | big-check · reflect · celebrate | teach | 5Q · "what did YOU do that block coding never needed?" · badge **Trainer** |

**Forcing:** `minPerClass: 8` (the stage permits under-training so the flop
is experienced, THEN gates); 3★ = scripted tray 6/6. The `requireBlockType`
analog: the win is impossible without feeding examples — there is no rule to
write.
**Commit:** none.
**Ships/accretes:** Hatch wakes in the save file; the child's first personal
drawings persist (`carryDrawings`).
**Keys:** guided — "Hatch learns the rule from examples, nobody types the rule
in." · practice 1 — "One example per class fails; about eight good ones
work." · debug — "A junk example confuses the rule; remove it and retrain."

---

### L2 · `blip-l2-feed-it` — "Lesson 2 · Feed It Examples"

**Introduces:** `training-data`.

**Earns these words:** *dataset* · *label* · *class*. A dataset is named as the thing they have just built with their hands, not defined first. They already keep collections in Python, so "a collection where every item carries a name" is a bridge, not a new idea.

**Story:** The crew's sticker drop opens for submissions and the bench is
buried: the town draws **rockets, robots and donuts**. Hatch must learn
all three, and the only teacher it has is the child. Manual page 2: "A
COLLECTION WITH NAMES IS A DATASET." Looks ahead: "but how will we KNOW it
learned?"

| # | step | stage | The child… |
|---|---|---|---|
| 2 | unplugged | teach | Sorts printed drawings into three paper buckets; meets two troublemaker cards (a robot-ish rocket) — hard examples exist |
| 3 | guided (introduces) | trainer | Builds the rocket bucket to 10 drawn examples past the ink-quality gate; labels-matter beat |
| 4–6 | practice ×3 | trainer | Robot bucket to 10 · donut bucket to 10 · draws 2 "tricky" versions per class (a side-boosters rocket, a round-bodied robot) |
| 8 | debug | trainer | A robot sits in the rocket bucket; rocket tray cards keep failing; find the mislabel, move it, retrain |
| 9 | create | trainer | Names their dataset, arranges the gallery, first full train, reads their first accuracy number |

**Forcing:** per-class size gate (≥10 drawn), `inkThreshold` rejects
near-blank canvases, duplicate-detector (embedding near-identity) rejects
copy-spam. **Deliberately NO balance gate** (L6 depends on skew being
possible). 3★ = all three buckets pass quality with ≥2 tricky examples each.
**Commit:** none.
**Ships/accretes:** the child's own ~30-drawing labeled dataset — the
module's central artifact.
**Keys:** guided — "A dataset is examples sorted into named classes, about
ten each." · debug — "A wrong label teaches the wrong class; move it and
retrain."

---

### L3 · `blip-l3-train-test` — "Lesson 3 · Train It, Test It"

**Introduces:** `accuracy-testing` (+credits `inference-vs-training`,
`embeddings-basics` as one WATCH beat).

**Earns these words:** *accuracy*, always a fraction of the tray and never a percent · *the train-test loop*. The unplugged hand-scoring IS the definition.

**Story:** First live shift on real submissions — but Hatch's head cannot
be opened. Manual page 3: "NEVER TRUST A BRIGHT GUESS UNTESTED." The
projection wall becomes a scoreboard; the child discovers the
train→test→improve loop and watches the accuracy line CLIMB — the founder's
"watching accuracy change," literally charted.

| # | step | stage | The child… |
|---|---|---|---|
| 2 | unplugged | teach | Hand-scores 10 flashcards a partner sorts: ticks, crosses, score out of 10 — accuracy as a fraction (G3-5 math tie-in) |
| 3 | guided (introduces) | trainer | Trains → runs the scripted 12-card tray → reads 7/12 → adds examples → retrains → 10/12; the sparkline draws its first climb |
| 4 | practice 1 | trainer | Per-class readout shows donuts fine, robots missing; adds targeted robot examples; re-tests |
| 5 | practice 2 | trainer | Chooses: 5 more rockets or 5 more robots? Only the under-performing class moves the score (tray composition makes this deterministic) |
| 6 | practice 3 | trainer | Speed round: fresh 6-card tray; predicts the score aloud, then reveals |
| 8 | debug | trainer | Accuracy stuck at 8/12: three swapped examples (curated injection); the per-class misses point at the culprit bucket |
| 9 | create | trainer | Open retrain loop to their best "Model v1"; the sparkline must show their climb; saves v1 |

**Forcing:** tray locked until trained; `requireCycles: 3` (≥3 train→test
points on the chart — you cannot pass without watching accuracy change);
accuracy gate ≥10/12; 3★ = ≥11/12 within 5 cycles (a fraction, never a percent).
**Commit:** none (practice 3's predict-then-see is spoken; the wrong answer
is not the lesson here).
**Ships/accretes:** Model v1 + the accuracy-history chart; per-class results
begin persisting (Ghost Map raw feed).
**Keys:** guided — "You cannot see learning; you test it. Accuracy is right
out of total." · practice 2 — "Add examples to the class that misses; the
tray shows which." · debug — "A stuck score means bad data, not more data."

---

### L4 · `blip-l4-new-eyes` — "Lesson 4 · The New-Eyes Test"

**Introduces:** `generalization`. *(The doubled half of founder bullet 3,
and the whole-class Co-ML moment.)*

**Earns these words:** *generalize* (child-facing: **new eyes**) · *test set*. Callback: Debug It taught them that a program can pass one input and fail another. Same idea; here the input is a drawing.

**Story:** Hatch aced YOUR drawings all week. The drop is drawn by the
whole town. Swap day at the bench: every trainer's pack rides another
trainer's conveyor. The over-confident prediction, the real drop, the fix
(variety). Manual page 4: "NEW EYES TELL THE TRUTH." Looks ahead: "if honest
mistakes hurt this much, what could someone do on PURPOSE?"

| # | step | stage | The child… |
|---|---|---|---|
| 2 | unplugged | teach | Swaps paper drawings with a partner; sorts theirs by hand; humans generalize easily — will Hatch? |
| 3 | guided (introduces) | trainer | **Commit beat**: "Hatch scored 11/12 on your tray. On your partner's drawings it will score…?" (options span 12/12 → 3/12, none marked correct) → runs the partner pack (or the authored, style-diverse **Crew Pack** when solo) → the drop is real |
| 4 | practice 1 | trainer | Theory opens with the **commitRecall** figure quoting their prediction against the real score; diagnoses which classes dropped; adds 4 varied examples per weak class; recovers |
| 5 | practice 2 | trainer | Draws 3 deliberately-different-style examples per class; the **variety meter** (embedding distance from their own centroid — the real engine measuring real variety) must read "new enough" |
| 6 | practice 3 | trainer | Final combined tray: own + crew cards |
| 8 | debug | trainer | The memorizer set-piece: a model trained on 10 near-identical copies scores 12/12 on its own tray and 3/12 on the crew tray; replace copies with varied examples |
| 9 | create | trainer | "Crew-Ready" Model v2: passes BOTH trays; saves v2 |

**Forcing:** dual-tray gate (own ≥10/12 AND crew/partner ≥9/12) — the
structural encoding of "never grade yourself on your own homework"; variety
meter minimum on practice 2. 3★ = own ≥11/12 AND crew ≥11/12.
**Commit/recall:** first canonical use — almost everyone over-predicts, and
the wrong answer IS the lesson.
**Ships/accretes:** Model v2; the dataset gains its variety wing; per-class
crew results logged.
**Keys:** guided — "A real test uses drawings the model never saw." ·
practice 2 — "Varied examples teach the idea; copies teach one drawing." ·
debug — "A perfect self-score can hide a memorizer."

---

### L5 · `blip-l5-break-it` — "Lesson 5 · Break It on Purpose"

**Introduces:** `garbage-in-garbage-out` (+credits `debugging`).

**Earns these words:** *bad data* · *poison*. **Lean hard on Module 3.** They have written bug reports. Say it outright: in a Python bug you re-read the lines you typed; here there are no lines, so you re-read the cards you fed it. Same hunt, new place to look.

**Story:** SlopWorks makes its move: overnight, junk and wrong-labeled cards
slip into the submission crates. Hatch sorts wrong and does not know it.
Manual page 5: "TO GUARD IT, BREAK IT YOURSELF." Sabotage day — licensed
destruction (on a COPY of their model), then the repair.

| # | step | stage | The child… |
|---|---|---|---|
| 2 | unplugged | teach | Sabotage-cards game: one team poisons a paper dataset, the other diagnoses from the errors alone |
| 3 | guided (introduces) | trainer (sabotage) | Injects 3 wrong labels into a COPY (robots labeled rocket); the errors that appear MATCH the poison — behavior traces to data |
| 4 | practice 1 | trainer | Poison hunt: curated poisoned pack; finds 4 bad examples from the error pattern |
| 5 | practice 2 | trainer | Scribble junk: junk examples blur ALL classes — a different failure signature to recognize |
| 6 | practice 3 | trainer | Repair race: restores their own copy to ≥10/12 |
| 8 | debug | trainer | Hardest hunt: 2 subtle near-boundary mislabels |
| 9 | create | trainer (sabotage) | "Saboteur's Exam": designs their nastiest poison, writes what it will break, verifies, then cleans it |

**Forcing:** the inverse gate — guided/create require proving accuracy ≤6/12
(you must actually break it) then restoring ≥10/12; `cleanupTagged`: every
injected item (internally tagged, invisible to the child) must be found and
removed or relabeled. 3★ = full clean with ≤2 wrong accusations.
**Commit:** none.
**Ships/accretes:** Ghost Map watch-out line #1 ("bad labels make matching
mistakes"); the model copy is discarded, v2 untouched.
**Keys:** guided — "Wrong labels teach wrong rules; the mistakes match the
poison." · practice 2 — "Junk examples blur every class at once." · debug —
"Find bad data by the pattern of errors it causes."

---

### L6 · `blip-l6-unfair` — "Lesson 6 · The Unfair Machine"

**Introduces:** `dataset-bias`.

**Earns these words:** *balanced* · *unfair* · *bias*. Bias is named only after the census makes it visible, in a gap they found themselves.

> **⚠️ RE-DESIGNED 2026-09-10 — the original set-piece cannot be built.** L6's
> bias reveal used to be a COUNT skew (18 rockets / 6 robots) with a
> `balanceRatio: 1.25` gate. **On the shipped engine there is no vote to
> outnumber**: every step runs `k: 1`, so `shares` is always 1.00 for the
> winner and 0.00 for everyone else (`engine.ts:56-63`), and extra examples
> act *only* through coverage. Measured: 8/8/2 → 9/9 with donuts 3/3,
> unchanged at 8/8/1 and 10/10/2 (QA-2026-09-10 §H). A skew built from
> near-duplicates does nothing at all. `balanceRatio` also does not exist in
> the schema. The unfairness therefore has to live where this engine
> demonstrably responds — in **coverage and style** — which `eval-trainer`
> already proves it does ("L4 memorizer collapses on new eyes — crew 6/12";
> "blip-l4-conveyor is a real exam — a varied set 5/6 vs the memoriser 1/6").

**Story:** A crewmate's robot sticker keeps getting sorted as a rocket. Again.
And again. Hatch is not mean, and this time the shelves are not short either:
count them and the Drop Pack holds twelve rockets and twelve robots. The
counts were never the problem. **Look at WHICH robots.** Every robot on the
shelf is a tiny one, drawn the same way by the same few hands, and a big
round-bodied robot is not near any memory Hatch has. Nobody chose unfair.
Manual page 6: "IT IS ONLY AS FAIR AS ITS SHELVES."

*The census stays the diagnostic surface, but it now has two panels: **how
many**, and **which kinds**. The reveal is that panel one looked fine.* That
is a better lesson than the count version anyway — "the numbers looked fine
and it was still unfair" is the shape real dataset bias actually has.

| # | step | stage | The child… |
|---|---|---|---|
| 2 | unplugged | teach | **"One Kind of Robot"**: the deck has equal numbers of each class, but every robot card is a tiny robot. A partner plays Hatch and must place a big round robot from the piles alone. It goes in the wrong pile, and nobody miscounted. (Same two-child shape as L1's Be Hatch. **On-screen panel preferred over paper** — see §5; if it stays paper, the spec names the exact cards and the prep time on the step, not inside the lesson) |
| 3 | guided (introduces) | trainer | **Commit beat**: "This big round-bodied robot — what will the Drop-Pack model call it?" → runs it → confidently ROCKET → census panel 1 (**how many**: twelve and twelve, fine) → census panel 2 (**which kinds**: every robot is tiny) → the reveal → adds varied robots → fair |
| 4 | practice 1 | trainer | Census on their OWN dataset, both panels; names the kind that is missing; draws it |
| 5 | practice 2 | trainer | Boundary tray: in-between cards; the varied model now splits honestly where the one-kind model did not |
| 6 | practice 3 | trainer | Bias hunt: 3 mini-packs, all balanced in count, each missing a different kind; spots what is missing BEFORE training (reading data as prevention) |
| 7 | quick-check | teach | 3Q; Q1 opens with the **commitRecall** figure quoting their prediction |
| 8 | debug | trainer | "The shelf looks fine": counts equal, thumbnails varied at a glance — but every miss on the tray is the same *kind* of card. Trace the errors back to the gap (the Module 3 bug-report habit, and L5's trace-the-error, in a new place) and draw the missing kind → Model v3 |
| 9 | create | trainer (`game`) | **The fair shift — an INSPECTION.** The belt is loaded with the kinds the one-kind model used to miss; Hatch calls each, the child taps ✓ Right / ✗ Wrong. At least one card is still misread, so agreeing with everything fails |
| 11 | reflect | teach | **The Trainer's Question, captured**: "who is missing from the shelves?" in the child's own words, via the `character-sheet` capture mechanism (shipped, used once — `blip-l1-hatch.json:61`), not spoken and lost |

**Pre-authoring proof (BLOCKING).** **The L6 skew must be proven to bite in
`scripts/eval-trainer.ts` BEFORE any L6 JSON is written.** A count skew alone
is not a proof; the effect must live in coverage/style. The three assertions
to write first: (a) the one-kind pack misreads the boundary card and the
varied pack does not; (b) adding varied robots — and *only* varied robots —
moves the boundary tray; (c) the create belt carries at least one card the
repaired model still misreads. Without (a) there is no lesson, and it will
not be visible until a class runs it.

**Forcing:** both census panels must be read before the fix unlocks (**census
surface: NOT BUILT** — E1a); a coverage gate on the fix (the added examples
must be far enough from the class centroid to count — **NOT BUILT**, and it is
the same measurement L4's variety idea needs); 3★ = the boundary tray passes,
which the one-kind model deterministically fails. **`balanceRatio` is
fictional — do not write it.**
**Commit/recall:** the boundary-card prediction → recalled at quick-check. The
popular wrong answers ("it will be confused", "it will split") are the lesson:
the one-kind model is confidently ROCKET.
**Ships/accretes:** Model v3; census snapshot + watch-out #2 into the Ghost
Map.
**Teacher-facing honesty line (required).** Count skew is real bias in the
wider world — a face dataset with ten times as many light faces is the
textbook case. **This bench shows the other half**: unfairness from *which
kinds* rather than *how many*. Say so on the step rather than letting the
swap happen silently, and the child leaves with both halves instead of a
half they cannot check.
**Keys:** guided — "Equal counts can still be unfair; check which kinds are on
the shelf." · practice 3 — "Read the shelves before training; name what is
missing." · debug — "Follow the misses back to the kind of card nobody drew."

---

### L7 · `blip-l7-ghosts` — "Lesson 7 · Ghosts in Its Eyes"
*(the crown lesson — "the single most useful thing a child can learn about AI")*

**Introduces:** `confidence-vs-correctness` (+credits
`hallucination-mitigation`).

**Earns these words:** *confidence* (child-facing: **how close the bar reads**) · *ghost* · **the machine must answer**. The bar is the module's only confidence language; there is no percentage in it anywhere.

> **L7 is the module's designated generative bridge.** The link from a
> classifier's ghost to a chatbot's confident nonsense used to be scheduled
> for M8 L1 — a module the child has not reached — while the ghost is live in
> front of them *here*. It moves into L7, as a required beat (below). M8 L1
> then RECALLS it instead of making it (`DESIGN.md` §C1).

**Story:** Night before Drop Day week. A SlopWorks flyer blows onto the
conveyor — something Hatch never learned. Its eyes blaze and the wall
fills right to the end: **"ROBOT — very close."** Full bar. Dead wrong.
Manual page 7: "BEWARE THE GHOST. IT SHINES BRIGHTEST WHERE IT KNOWS LEAST."
A classifier must always answer from its classes; a full bar is not truth.

*The hook is a FULL BAR, not a number.* It was "ROBOT — 93%", which asks an
8-year-old to read a percentage in the module's most important moment. The
words version is also the better lesson: they have spent L3-L6 learning that
a long bar means "very close to something I know", so a long bar on a thing
Hatch has never seen is a contradiction they can feel. The ghost card is
authored to sit genuinely close to a robot in the model's memory and proven
by `eval-trainer`, exactly like L1's wobbly star. Nothing is faked to make
the bar long. Then the fix that never fully fixes: teach
Hatch a way to say "something else," and learn that the check never
retires.

| # | step | stage | min | The child… |
|---|---|---|---|---|
| 1 | story | teach | 2 | The flyer; the full-bar ghost; naming it |
| 2 | unplugged | teach | 6 | "The Always-Answer Game": the answerer may ONLY say rocket, robot or donut to ANY question ("What's your favourite food?" — "Donut!"). Round 2 adds a fourth allowed answer: "something else" — the fix, felt physically |
| 3 | guided (introduces) | trainer | 8 | **Commit beat** (the module's canonical): "You will show Hatch your shoe. It was never trained on shoes. What will it do?" — options: says I-don't-know / guesses one of its classes anyway / shows an error / asks for help; NO correct option → runs the curated ghost card (author-proven high-confidence ghost) → next beat's **commitRecall**: "You predicted: '…'. Its eyes said ROBOT, very close." → names the ghost |
| 4 | practice 1 | trainer | 4 | Ghost hunt: 6 bait cards; journals each (input, guess, how close the bar read, right or wrong) — the wall cannot be dismissed unmarked |
| 5 | practice 2 | trainer | 4 | Builds the **Something Else** class: ≥10 varied junk examples (the real Teachable-Machine background-class practice). Note the class cap: rocket/robot/donut + something-else is **4 of a maximum 4** (`schema.ts:938`) — L7 spends the last slot, and L9 cannot have another |
| 6 | practice 3 | trainer | 3 | Re-runs the bait tray: ghost count drops but does NOT hit zero — a boundary card still ghosts; the check habit is forever |
| 6b | **REQUIRED beat** (on practice 3's card) | teach | — | **The bridge.** "You gave Hatch a way to say *something else*. The chatbot on your phone does not have one. It has to answer, every time, about everything — so when it does not know, it makes something up that sounds right. **That is a ghost in words.**" This is the module's single most valuable transfer moment and it belongs where the ghost is live, not two modules later |
| 7 | quick-check | teach | 3 | 3Q; one question is the **Trainer's Question** in L7's words — *bright is not right: how would I check?* |
| 8 | debug | trainer | 4 | Over-humble: a Something-Else bucket polluted with real robots now swallows real robots; the two-sided error; move them back |
| 9 | create | trainer | 5 | Live encore: **draws** 5 wild inputs of their choosing (webcam is **NOT BUILT and struck** — `DESIGN.md` §E and §F.1); journals each; writes watch-out #3 ("bright is not right"); no key |
| 10–12 | big-check · reflect · celebrate | teach | 4·1·1 | 5Q (one question echoes their commit in plain text) · "when will you use the ghost-check outside the Hatch?" · badge **Ghost-Hunter** |

*(Flex: guided 8 min, unplugged 6; practice 3 and reflect trimmed — this is
the module's load-bearing moment, mirroring tiny L1's two-guided flex.)*

**Forcing:** the ghost journal must be logged and marked before progress (≥6
observations); Something-Else gate (≥10 varied); 3★ = post-fix tray lands bait
in Something Else ≥4/6 while real classes hold ≥9/12. **`ghostJournalMin` does
not exist** (`schema.ts:958-1017`) — the journal *and* its gate are unbuilt
platform work (E1a). Do not write the knob; get the surface built first.
**Commit/recall:** mandatory, as specced. The curated ghost guarantees the
reveal through the real engine; the live encore then teaches that ANY wrong
answer at any confidence still needs the check.
**Ships/accretes:** Model v4 (+Something Else class); the Ghost Journal —
the Ghost Map's raw feed.
**Keys:** guided — "A classifier must pick a class; a confident wrong answer
is a ghost." · practice 2 — "A something-else class gives it a way to say not
sure." · practice 3 — "The chatbot has no something-else class; it must
answer." · debug — "Too much junk in something-else swallows real classes."

---

### L8 · `blip-l8-ghost-map` — "Lesson 8 · The Ghost Map"

**Introduces:** `error-analysis` (+credits `evaluation-metrics`).

**Earns these words:** *confusion pair* · *error analysis* (child-facing: **the map of where it gets confused**). **The Ghost Map IS a bug report** — the artefact they first wrote in Debug It, now for a model instead of a program. Name that link out loud; it is the strongest thing they bring.

**Story:** Drop Day eve. The stand is built; SlopWorks' booth glitters
emptily across the street. The Hatch Manual, page 8: "NO DROP SHIPS WITHOUT
ITS MAP OF WEAKNESSES." The honest crew's edge over SlopWorks is knowing
where it fails. Build the Ghost Map, then build the show around it.

| # | step | stage | The child… |
|---|---|---|---|
| 2 | unplugged | teach | Paper confusion grid: tallies 16 results into a 4×4 grid; the biggest number OFF the diagonal is "the confusion pair" |
| 3 | guided (introduces) | trainer (`grid` — **NOT BUILT**, E1a) | Runs the full grid tester (a 24-card tray auto-charts the matrix); reads it: rocket↔robot is the darkest cell — the designed confusable pair pays off. **A child-facing line goes here: an EMPTY cell is a result, not a gap** — it means Hatch never made that mistake |
| 4 | practice 1 | trainer (grid) | Targeted repair: adds examples for the worst pair; re-grids; watches the cell lighten — improvement is measurable |
| 5 | practice 2 | trainer | Writes 3 "watch out" lines, each citing grid evidence (min-length text, teacher-visible) |
| 6 | practice 3 | trainer (`game`) | Builds the demo round: **Drop Sorter** — cards ride the conveyor, THEIR model calls each one and the child inspects the call (✓ Right / ✗ Wrong). The belt must carry at least one card the model misreads, proven in `eval-trainer` first (§0.2) |
| 8 | debug | trainer (grid) | A perfect diagonal — suspicious! The tray was accidentally filled with training drawings; swap in a fresh tray ("too good = check your test", the L4 callback) |
| 9 | create | trainer | Assembles the **Drop Kit**: auto-rendered printable Ghost Map (dataset census, accuracy history, grid heat-map, three watch-outs, "trained by ___") + demo script card; no key |

**Forcing:** grid gate — **every true-class ROW needs ≥4 test cards before
the map renders** (a 24-card tray over 4 classes gives 6 each). Report gate —
3 evidence-citing lines; game gate — a full 6-item round runs on their real
model, inspected card by card. 3★ = the worst-pair cell measurably improved
after repair.

> **⚠️ FIXED 2026-09-10 — the old grid gate punished success.** It read "every
> class-**pair cell** … needs ≥4 results", which with four classes is 16 cells
> × 4 = **64 results** from a 24-card tray, and every off-diagonal cell only
> fills when the model is **WRONG**. A well-trained model produces a
> near-diagonal matrix, so most cells are legitimately 0 and the Ghost Map
> would never render — the first thing the grid would teach is that the
> child's good model is broken. The requirement belongs on the **row**, not
> the cell. Cells may legitimately be zero, and the map should say so out
> loud.

**Commit:** none.
**Ships/accretes:** THE artifact — Ghost Map v1 (typed `ghostMap` slice +
printable) + the Drop Sorter round config.
**Keys:** guided — "A confusion grid shows which pairs the model mixes up; an
empty cell is a mistake it never made." · practice 1 — "Fix the worst pair
first; the grid proves it worked." · debug — "A perfect score usually means
you tested on training data."
**Trainer's Question:** L8 *is* the answer, written down. Practice 2's three
watch-out lines are the child answering "tested on what? drawn by who?" about
their own model, in their own words, on a step that captures it.

---

### L9 · `blip-l9-drop-day` — "Lesson 9 · Drop Day"
*(ship day — the structure flexes to demo-shaped)*

**Introduces:** nothing new — synthesis; `conceptIds` = all eight
`ml-basics` entries.

**Earns these words:** none new. L9 is where every word above has to come out of the child's own mouth, to an audience, unprompted.

**Story:** Doors open. Family and classmates at the stand; Hatch on the
big wall; SlopWorks' booth silent across the street. The child runs the
show — and because they hold the Ghost Map, the demo cannot fail: if Hatch
ghosts live, the trainer EXPLAINS the ghost, and that IS the show.
Final beat: the **Eye socket lights** on Hatch — the first of four.
Three stay dark. Manual, last page for now: "A TRAINED HATCH IS A PROMISE.
KEEP IT."

| # | step | stage | min | The child… |
|---|---|---|---|---|
| 1 | story | teach | 2 | Doors-open beat; the stakes |
| 2 | unplugged | teach | 5 | Pitch rehearsal in pairs from the script card ("what training means" in one line each) |
| 3 | practice 1 | trainer | 4 | Sound check: model loads, both trays pass, game round runs — a real pre-ship checklist |
| 4 | create 1 | trainer (`game`) | 12 | **THE DEMO, and it is an INSPECTION.** The audience plays Drop Sorter on the child's model: Hatch calls each card and the visitor taps ✓ Right / ✗ Wrong, with the child as the expert in the room. **Live encore: visitors DRAW into the model's existing classes and try to ghost it** — every outcome, hit or ghost, is explained by the child from their Ghost Map |
| 5 | practice 2 | teach | 4 | Audience Q&A cards: answers three authored hard questions ("How did you teach it?" "Why did it say robot?" "Can it think?") |
| 6 | quick-check | teach | 3 | 3Q |
| 7 | create 2 | teach | 6 | Presents the printed Ghost Map to family; visitors who beat or ghost Hatch initial the map's margin |
| 8 | big-check | teach | 5 | 5Q, whole-module |
| 9 | reflect | teach | 3 | "What would you train next? What does your map let you promise?" |
| 10 | celebrate | teach | 1 | Badge **Showrunner**; the Eye lights; wing complete |

*(Flex: 10 steps, double-create, no debug — ship-day shape; justified by
tiny's synthesis-lesson precedent and world-cup's mid-lesson stage-swap
precedent.)*

> **⚠️ RE-SPECCED 2026-09-10 — the old encore could not be built and could not
> be promised.** It read "trains a fresh audience class on a visitor's 5
> drawings (KNN handles this robustly)". Two problems. (1) **There is no fifth
> class**: `schema.ts:938` caps `classes` at 4, and L7 spends the fourth on
> Something Else. (2) **"KNN handles this robustly" is asserted, not proven** —
> nothing in `eval-trainer` shows a five-example class behaving, and staking
> the headline moment of Drop Day on an unproven live roll is exactly what
> §E's never-fake doctrine forbids ("an unlucky live roll in front of a class
> teaches the opposite lesson", `engine.ts:8-15`).
>
> The replacement is the better demo the lesson already implies: **the
> audience draws into the EXISTING classes and tries to ghost the model, and
> the child explains every outcome from their Ghost Map.** It needs no schema
> change, it cannot fail on stage — a ghost IS the show, which L9's own story
> beat already says — and it puts the child's expertise at the centre instead
> of the model's robustness. If a live fifth class is genuinely wanted, the
> class cap becomes a named engineering-track item **and** `eval-trainer` must
> first prove a five-example class classifies its own inputs, before L9
> authoring starts.

**Forcing:** completion gates only (checklist green, demo round inspected card
by card, map printed/saved to portfolio).
**Ships:** the founder's promised deliverable, verbatim: **an AI trained on
the child's own drawings + a "where it gets confused" report**, demoed to
family/class (in-class + print + portfolio; sharing is disabled
product-wide, so no public links).
**Keys:** practice 1 — "A shipped demo is checked before the audience
arrives." · practice 2 — "Explain the ghost calmly; knowing the weakness is
the expertise."
**Trainer's Question:** L9 is where it leaves the room. Practice 2's Q&A cards
add one the family will actually ask — *"does it work?"* — and the answer the
child gives is theirs: what it was tested on, who drew those, and where the
map says it fails.

---

## 4. Authoring checklist (when lesson JSON begins)

Per lesson, inherited from the tiny playbook + eval gates:
- [ ] Step minutes sum to 45; steps carry `stepType`, `estimatedMinutes`,
      `conceptIds`, `facets`, `difficulty`, `track: "core"`.
- [ ] `introducesConcept` on the guided step; a visual demo beat exists
      (scene / interaction / explainer.diagram) — eval FAILs otherwise.
- [ ] Beats: 2–5 per slide, SET-UP → WATCH → ANCHOR+NAME → YOUR-TURN;
      caption ≤12 words, ONE **signal** word; `say` + `teacherNote` on every
      beat; no em-dashes in kid copy; every beat carries a visual.
- [ ] **The bot is Hatch.** No "Blip", no "Blorp", no `{blipName}` anywhere a
      child reads. Hard error.
- [ ] **Reading load judged on child-visible text only** — `caption` +
      `explainer.term`/`.text`/`.points`. `say` is teacher read-aloud, is not
      rendered here, and is capped at 45 words (§0).
- [ ] **Every real-world hook states its limit in the same breath** (§0). The
      carry-away claim is *it learned from examples somebody chose* — never
      *same job*, *same loop*, or *it finds the closest thing it remembers*.
- [ ] **The Trainer's Question is recalled in this lesson, in the child's own
      words, on a step that captures the answer** (§0). Not spoken and lost.
- [ ] **Big Idea 1 beat present** — the child sees the machine's own
      representation at least once, on the `PixelThumb` tile, and is told
      that is what it sees (§0, §2).
- [ ] **The finale is an INSPECTION** — the child judges Hatch's calls, the
      belt carries at least one card the model misreads, and the misread card
      is proven in `eval-trainer` before the JSON is written (§0.2).
- [ ] Questions: exactly one correct option (zero on commit beats);
      `concept`/`level`/`objective` on every question; `feedback` +
      `misconception` on every wrong option; `reveal` written as an
      explanation, not a pointer.
- [ ] `teacherKey.teaches` on guided/practice/debug/checkpoint; never on
      story/create/reflect/celebrate.
- [ ] Forcing declared in `stageConfig.gates` — **using knobs that exist.**
      `TrainerConfig` is `.strict()`; check the field against
      `client/src/data/projects/schema.ts:930-1020`, not against a design doc.
      `balanceRatio`, `requireCycles`, `accuracy{}`, `dualTray`,
      `varietyMinDistance`, `ghostJournalMin`, `gridCellMin`, `reportLines`
      and `breakBelow` are all fictional.
- [ ] **The set-piece is proven in `scripts/eval-trainer.ts` BEFORE the JSON
      is written**, not before ship. An effect that depends on how MANY
      examples there are will not appear at `k: 1` (`DESIGN.md` §E) — prove
      it or re-design it through coverage.
- [ ] **Every gate is reachable, measured from the step's real start state.**
      Four steps once shipped that no input could complete, through three
      green gates.
- [ ] Onboarding slides (`blip-lN-slides.ts`) + `getOnboarding()` branch +
      concept chips mirroring tracked concepts.
- [ ] **No percentage anywhere a child reads.** Scores are fractions of the
      tray; confidence is a bar plus `engine.matchWord` ("very close" /
      "close" / "not close"). Percent is Grade 6; this is Grades 3-5.
- [ ] **Vocabulary ladder respected** (§0.1): every AI word on screen is at
      or after the lesson that earns it, and nothing assumes prior AI —
      it has been off or restricted for all 65 preceding classes.
- [ ] **Coding pitched at class 66.** Any "a rule you wrote" contrast shows
      their own Python or JavaScript, never blocks; callbacks to Debug It,
      loops, conditions and variables may assume fluency.
- [ ] **The teacher layer has a surface** (§5) — do not author 30 notes into
      a panel that does not render.
- [ ] Gates green: `pnpm typecheck` · `pnpm build` · `pnpm validate:lessons` ·
      `pnpm eval:trainer` · `pnpm playtest:module7` (a vite on 5174) ·
      `pnpm playtest:trainer`, `pnpm check:blipart`, `pnpm check:hatchgame`
      (a vite on 5199) · `pnpm check:blipcarry`. `pnpm check:teacher-key`
      skips a lesson whose `status` is not `"published"`
      (`scripts/teacher-key-check.mjs:80`) — all five blip lessons are
      `"teacher-preview"`, so it is currently a no-op on this module.

---

## 5. The teacher layer — audited 2026-09-10

Audited the teacher-facing layer of `blip-l1`..`l5` against the running client
(vite on 5301, `?bypass=on`), the render code, the teacher-key skill and this
spec.

**The authored material is strong.** Measured on this branch 2026-09-10 while
authoring was still in flight, so re-measure before acting on a number: **155
beats, 155 `teacherNote`s; 39 steps carry a task-level note.** The quiz layer
is clean — 45 question beats, **every non-commit question has exactly one
correct option, and every wrong option carries both a `misconception` and
`feedback`** (0 exceptions). The five commit/prediction beats correctly carry
no correct option, no misconceptions and no feedback, which is what a
prediction beat should look like.

**Almost none of it reaches the teacher.** Because `lesson.stage` is
`"trainer"`, `ProjectWorkspacePage` classifies these as math stages
(`:1737-1738`), and three things follow:

- the bottom strip that hosts the 💡 Tips panel is never rendered —
  `consolePanelVisible` is false for any math stage (`:1747-1748`), and the
  Tips tab lives inside that block (`:2205-2213`);
- `AppLabPanel` never mounts — `appLabNode` short-circuits to the math board
  (`:1891-1892`) — so the 🗝️ key it carries (`AppLabPanel.tsx:999-1032`) has
  no surface;
- the only key that *can* open is the teaching-screen one, and it is gated on
  the step having question beats: `return quiz.length ? { quiz, teaches } :
  undefined` (`ProjectWorkspacePage.tsx:1605`).

So a step's `teacherKey.teaches` opens **only if that step also has a quiz
beat**. Measured on this branch while authoring was in flight (2026-09-10, mid
edit — re-measure before acting): **51 steps carry a `teacherKey`, 15 have a
question beat, and 36 keys can never open.** Every `say`, every task note,
every `intendedSolution` and most of the `teacherKey` lines have no surface at
all. A live probe on `blip-l1-hatch` as a bypassed teacher returned
`tipsTab=false`, `consoleTab=false`, teacher-key buttons `0`.

**No gate covers any of this.** `check:teacher-key` skips every one of these
files, because it only reads projects whose `status` is `"published"`
(`scripts/teacher-key-check.mjs:80`) and all five are `"teacher-preview"`.

### What this means for L6-L9

1. **Do not author more of it until it has a surface.** Another four lessons
   of notes into a panel that does not render is four more lessons of
   invisible work. The surface is component work, not authoring work: it
   belongs in `engineering-track.md` (E1b), and it is small — the pieces all
   exist and are gated off, not missing.
2. **Until it lands, the step-level `instructions`, `success` and `hints` are
   the only teacher-visible channel on a trainer step.** Write the one thing
   the teacher must know there, and keep the `teacherNote` for the depth.
3. **A key that states a topic list is not a key.** The audit found five of
   the openable keys naming what the step covers rather than the idea it
   teaches. The teacher-key skill's rule holds: one plain line naming the
   idea, 8-16 words.
4. **Unplugged steps must declare their materials and prep on the step.**
   Three of L1-L5's unplugged steps depend on teacher-made paper whose prep
   does not scale to 25 children and is discoverable only inside the lesson.
   L1's "Be Hatch" was solved by building an on-screen panel
   (`LessonInteractions.tsx:597-619`) and it is now gated by
   `pnpm check:hatchgame`. **Prefer a panel; if it must be paper, the spec
   names the exact cards and the prep minutes, above the fold.**
5. **`status` gates the only teacher-key check there is.** Whatever else
   happens, the moment these lessons flip to `"published"`,
   `check:teacher-key` starts reading them — so the key layer should be
   correct before that flip, not after it.
