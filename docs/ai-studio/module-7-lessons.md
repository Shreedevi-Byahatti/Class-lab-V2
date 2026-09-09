# Module 7 · "How AI Actually Works" — lesson specs (authoring depth)

World: **The Hatch** (see [`DESIGN.md`](./DESIGN.md)). Nine lessons,
`blip-l1…blip-l9` (ids provisional until names lock — ids freeze at first
publish per ADR-001). These specs are the direct input for the future
`blip-l*.json` authoring pass; they follow the tiny module's proven shapes
and the repo's authoring law (tiny-authoring-playbook, eval-lesson rules,
teacher-key skill).

## 0. Shared frame

- **Skeleton** (verified against `tiny-l3-loops.json`): `story · unplugged ·
  guided(introducesConcept) · practice ×3 · checkpoint "Quick Check"(3Q) ·
  debug · create · checkpoint "Big Check"(5Q) · reflect · celebrate`.
  Default minute budget (sums to 45): `2 · 5 · 7 · 4 · 4 · 4 · 3 · 4 · 5 ·
  4 · 2 · 1`. XP as tiny: 25/task + 5/question + 100 finish ≈ 440. Flexes
  are called out per lesson and justified (tiny's own L1 two-guided
  precedent).
- **Stages:** story/unplugged/checkpoints/reflect/celebrate on `teach`;
  guided/practice/debug/create on the new **`trainer`** stage in one of its
  modes (`train`, `sabotage`, `grid`, `game`).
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
  **headlessly proven** (`scripts/eval-trainer.mjs`) to produce the teaching
  outcome through the REAL engine. Nothing fakes a number at runtime, ever.
- **Copy rules** (eval-enforced): captions ≤12 words with ONE **signal**
  word; no em-dashes in kid-facing copy; one correct option per question
  (zero on commit beats); teacherNote on every beat.

## 0.1 Calibration — who is in the room (READ WITH `DESIGN.md` §A0)

Module 7 is **class 66 of 150**. Every spec below is written for a child who
has finished Logic and Steps, Variables and Events, **Debug It**, My First
Website, **Making It Move (JavaScript)** and **Hello Python (typed by hand)**,
and who has had **AI switched off or restricted for all 65 of those classes**.
Three rules follow, and the first two are easy to get backwards:

1. **Never pitch the coding down.** They write Python. Any contrast between
   "a rule you wrote" and "a Blip you can only show" puts *their own code* on
   screen, not blocks. Callbacks to loops, conditions and variables may
   assume fluency.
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
re-pitch), `embeddings-basics` (L3, one honest WATCH beat: "your Blip turns
a drawing into a number map"), `debugging` (L5), `evaluation-metrics` (L8),
`hallucination-mitigation` (L7 — the grown-up name, cross-linked from the
`confidence-vs-correctness` body).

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

**Story:** A crate washes up behind the school. Inside: a blank hatchling
bot with big projector eyes — and the child NAMES it. First discovery:
there is no rule slot to type into. A Blip can ONLY be shown. The Hatch
Manual, page 1: "FEED IT EXAMPLES. IT EATS NOTHING ELSE." Train its very
first eye on the crate's starter pack (stars vs hearts). Looks ahead: the
crew's sticker drop is coming, full of shapes the Blip has never seen.

| # | step | stage | The child… |
|---|---|---|---|
| 1 | story | teach | Opens the crate; names their Blip; the no-rule-slot reveal |
| 2 | unplugged | teach | "Teach Blorp": teaches a partner an alien sorting rule using ONLY example cards, never words |
| 3 | guided (introduces) | trainer | Loads 3 stars + 3 hearts from the starter pack, pulls TRAIN, watches the bars light; tests 2 cards |
| 4 | practice 1 | trainer | The one-example flop: trains on 1/class, the tray fails; grows to 8/class, retrains, passes |
| 5 | practice 2 | trainer | Runs the 6-card test tray; reads confidence bars; marks each guess right or wrong |
| 6 | practice 3 | trainer | Draws 2 of their OWN examples into each bucket (first personal drawings), retrains, passes the tray |
| 7 | quick-check | teach | 3Q |
| 8 | debug | trainer | One bucket holds a scribble; the Blip keeps missing one tray card; find it, remove it, retrain (foreshadows L5) |
| 9 | create | trainer (game-lite) | "First shift": their trained model sorts a 6-item conveyor; no key (create) |
| 10–12 | big-check · reflect · celebrate | teach | 5Q · "what did YOU do that block coding never needed?" · badge **Trainer** |

**Forcing:** `minPerClass: 8` (the stage permits under-training so the flop
is experienced, THEN gates); 3★ = scripted tray 6/6. The `requireBlockType`
analog: the win is impossible without feeding examples — there is no rule to
write.
**Commit:** none.
**Ships/accretes:** the named Blip wakes in the save file; first 4 personal
drawings persist.
**Keys:** guided — "The Blip learns the rule from examples; nobody types the
rule in." · practice 1 — "One example per class fails; about eight good ones
work." · debug — "A junk example confuses the rule; remove it and retrain."

---

### L2 · `blip-l2-feed-it` — "Lesson 2 · Feed It Examples"

**Introduces:** `training-data`.

**Earns these words:** *dataset* · *label* · *class*. A dataset is named as the thing they have just built with their hands, not defined first. They already keep collections in Python, so "a collection where every item carries a name" is a bridge, not a new idea.

**Story:** The crew's sticker drop opens for submissions and the bench is
buried: the town draws **rockets, robots and donuts**. The Blip must learn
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

**Story:** First live shift on real submissions — but a Blip's head cannot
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

**Story:** The Blip aced YOUR drawings all week. The drop is drawn by the
whole town. Swap day at the bench: every trainer's pack rides another
trainer's conveyor. The over-confident prediction, the real drop, the fix
(variety). Manual page 4: "NEW EYES TELL THE TRUTH." Looks ahead: "if honest
mistakes hurt this much, what could someone do on PURPOSE?"

| # | step | stage | The child… |
|---|---|---|---|
| 2 | unplugged | teach | Swaps paper drawings with a partner; sorts theirs by hand; humans generalize easily — will the Blip? |
| 3 | guided (introduces) | trainer | **Commit beat**: "Your Blip scored 11/12 on your tray. On your partner's drawings it will score…?" (options span 12/12 → 3/12, none marked correct) → runs the partner pack (or the authored, style-diverse **Crew Pack** when solo) → the drop is real |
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
slip into the submission crates. The Blip sorts wrong and does not know it.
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

**Earns these words:** *balanced* · *unfair* · *bias*. Bias is named only after the census makes it visible, in counts they did themselves.

**Story:** A crewmate's robot sticker keeps getting sorted as a rocket.
Again. And again. The Blip is not mean — count the shelves: the curated Drop
Pack holds 18 rockets and 6 robots (and many children's OWN sets are skewed
too — the personal census stings). Nobody chose unfair. Manual page 6: "IT
IS ONLY AS FAIR AS ITS SHELVES."

| # | step | stage | The child… |
|---|---|---|---|
| 2 | unplugged | teach | "The unfair bag": a teacher-packed 9-star/1-heart card bag, five draws — the skew is guaranteed by packing, not luck (the physical analog of the scripted-set-piece doctrine) |
| 3 | guided (introduces) | trainer | **Commit beat**: "This half-rocket, half-robot drawing — what will the Drop-Pack model call it?" → runs it → the skew reveal → fills the shelf census (the fix stays locked until the counts are read) → balances → fair |
| 4 | practice 1 | trainer | Census on their OWN dataset; draws the missing examples to balance |
| 5 | practice 2 | trainer | Boundary tray: in-between cards; the balanced model now splits honestly |
| 6 | practice 3 | trainer | Bias hunt: 3 mini-packs; spots the skewed one BEFORE training (reading data as prevention) |
| 7 | quick-check | teach | 3Q; Q1 opens with the **commitRecall** figure quoting their boundary-card prediction |
| 8 | debug | trainer | Balanced in COUNT but skewed in STYLE: every robot drawn tiny — size bias; fixed with varied robots |
| 9 | create | trainer | "Fairness fix" on their own model → Model v3; writes Ghost Map watch-out #2 ("check the shelves") |

**Forcing:** census must be completed before retrain unlocks;
`balanceRatio: 1.25` introduced here and ON FOR GOOD (L7–L9); 3★ = the
boundary tray passes only when balanced (the tray is designed so the skewed
model deterministically fails it).
**Commit/recall:** the boundary-card prediction → recalled at quick-check
(the popular wrong answers, "it will just be confused" or "it will split",
are the lesson: the skewed model is confidently ROCKET).
**Ships/accretes:** Model v3; census snapshot + watch-out #2 into the Ghost
Map.
**Keys:** guided — "An unbalanced dataset makes unfair guesses; balance the
classes to fix it." · practice 3 — "Spot the skew before training, in the
counts." · debug — "Bias can hide in style, not just count."

---

### L7 · `blip-l7-ghosts` — "Lesson 7 · Ghosts in Its Eyes"
*(the crown lesson — "the single most useful thing a child can learn about AI")*

**Introduces:** `confidence-vs-correctness` (+credits
`hallucination-mitigation`).

**Earns these words:** *confidence* (child-facing: **how close the bar reads**) · *ghost*. The bar is the module's only confidence language; there is no percentage in it anywhere.

**Story:** Night before Drop Day week. A SlopWorks flyer blows onto the
conveyor — something the Blip never learned. Its eyes blaze and the wall
fills right to the end: **"ROBOT — very close."** Full bar. Dead wrong.
Manual page 7: "BEWARE THE GHOST. IT SHINES BRIGHTEST WHERE IT KNOWS LEAST."
A classifier must always answer from its classes; a full bar is not truth.

*The hook is a FULL BAR, not a number.* It was "ROBOT — 93%", which asks an
8-year-old to read a percentage in the module's most important moment. The
words version is also the better lesson: they have spent L3-L6 learning that
a long bar means "very close to something I know", so a long bar on a thing
the Blip has never seen is a contradiction they can feel. The ghost card is
authored to sit genuinely close to a robot in the model's memory and proven
by `eval-trainer`, exactly like L1's wobbly star. Nothing is faked to make
the bar long. Then the fix that never fully fixes: teach
the Blip a way to say "something else," and learn that the check never
retires.

| # | step | stage | min | The child… |
|---|---|---|---|---|
| 1 | story | teach | 2 | The flyer; the full-bar ghost; naming it |
| 2 | unplugged | teach | 6 | "The Always-Answer Game": the answerer may ONLY say rocket, robot or donut to ANY question ("What's your favourite food?" — "Donut!"). Round 2 adds a fourth allowed answer: "something else" — the fix, felt physically |
| 3 | guided (introduces) | trainer | 8 | **Commit beat** (the module's canonical): "You will show your Blip your shoe. It was never trained on shoes. What will it do?" — options: says I-don't-know / guesses one of its classes anyway / shows an error / asks for help; NO correct option → runs the curated ghost card (author-proven high-confidence ghost) → next beat's **commitRecall**: "You predicted: '…'. Its eyes said ROBOT, very close." → names the ghost |
| 4 | practice 1 | trainer | 4 | Ghost hunt: 6 bait cards; journals each (input, guess, how close the bar read, right or wrong) — the wall cannot be dismissed unmarked |
| 5 | practice 2 | trainer | 4 | Builds the **Something Else** class: ≥10 varied junk examples (the real Teachable-Machine background-class practice) |
| 6 | practice 3 | trainer | 3 | Re-runs the bait tray: ghost count drops but does NOT hit zero — a boundary card still ghosts; the check habit is forever |
| 7 | quick-check | teach | 3 | 3Q |
| 8 | debug | trainer | 4 | Over-humble: a Something-Else bucket polluted with real robots now swallows real robots; the two-sided error; move them back |
| 9 | create | trainer | 5 | Live encore: webcam or draws 5 wild inputs of their choosing; journals each; writes watch-out #3 ("bright is not right"); no key |
| 10–12 | big-check · reflect · celebrate | teach | 4·1·1 | 5Q (one question echoes their commit in plain text) · "when will you use the ghost-check outside the Hatch?" · badge **Ghost-Hunter** |

*(Flex: guided 8 min, unplugged 6; practice 3 and reflect trimmed — this is
the module's load-bearing moment, mirroring tiny L1's two-guided flex.)*

**Forcing:** `ghostJournalMin: 6` (observations logged and marked before
progress); Something-Else gate (≥10 varied); 3★ = post-fix tray lands bait
in Something Else ≥4/6 while real classes hold ≥9/12.
**Commit/recall:** mandatory, as specced. The curated ghost guarantees the
reveal through the real engine; the live encore then teaches that ANY wrong
answer at any confidence still needs the check.
**Ships/accretes:** Model v4 (+Something Else class); the Ghost Journal —
the Ghost Map's raw feed.
**Keys:** guided — "A classifier must pick a class; a confident wrong answer
is a ghost." · practice 2 — "A something-else class gives it a way to say
not sure." · debug — "Too much junk in something-else swallows real
classes."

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
| 3 | guided (introduces) | trainer (grid) | Runs the full grid tester (a 24-card tray auto-charts the matrix); reads it: rocket↔robot is the darkest cell — the designed confusable pair pays off |
| 4 | practice 1 | trainer (grid) | Targeted repair: adds examples for the worst pair; re-grids; watches the cell lighten — improvement is measurable |
| 5 | practice 2 | trainer | Writes 3 "watch out" lines, each citing grid evidence (min-length text, teacher-visible) |
| 6 | practice 3 | trainer (game) | Builds the demo round: **Drop Sorter** — cards ride the conveyor, the child draws/shows, THEIR model sorts into drop bins, score tallies (model as game ingredient) |
| 8 | debug | trainer (grid) | A perfect diagonal — suspicious! The tray was accidentally filled with training drawings; swap in a fresh tray ("too good = check your test", the L4 callback) |
| 9 | create | trainer | Assembles the **Drop Kit**: auto-rendered printable Ghost Map (dataset census, accuracy history, grid heat-map, three watch-outs, "trained by ___") + demo script card; no key |

**Forcing:** grid gate — every class-pair cell (including the Something-Else
row) needs ≥4 results before the map renders; report gate — 3
evidence-citing lines; game gate — a full 6-item round runs on their real
model. 3★ = the worst-pair cell measurably improved after repair.
**Commit:** none.
**Ships/accretes:** THE artifact — Ghost Map v1 (typed `ghostMap` slice +
printable) + the Drop Sorter round config.
**Keys:** guided — "A confusion grid shows which pairs the model mixes up."
· practice 1 — "Fix the worst pair first; the grid proves it worked." ·
debug — "A perfect score usually means you tested on training data."

---

### L9 · `blip-l9-drop-day` — "Lesson 9 · Drop Day"
*(ship day — the structure flexes to demo-shaped)*

**Introduces:** nothing new — synthesis; `conceptIds` = all eight
`ml-basics` entries.

**Earns these words:** none new. L9 is where every word above has to come out of the child's own mouth, to an audience, unprompted.

**Story:** Doors open. Family and classmates at the stand; the Blip on the
big wall; SlopWorks' booth silent across the street. The child runs the
show — and because they hold the Ghost Map, the demo cannot fail: if the
Blip ghosts live, the trainer EXPLAINS the ghost, and that IS the show.
Final beat: the **Eye socket lights** on their Blip — the first of four.
Three stay dark. Manual, last page for now: "A TRAINED BLIP IS A PROMISE.
KEEP IT."

| # | step | stage | min | The child… |
|---|---|---|---|---|
| 1 | story | teach | 2 | Doors-open beat; the stakes |
| 2 | unplugged | teach | 5 | Pitch rehearsal in pairs from the script card ("what training means" in one line each) |
| 3 | practice 1 | trainer | 4 | Sound check: model loads, both trays pass, game round runs — a real pre-ship checklist |
| 4 | create 1 | trainer (game) | 12 | THE DEMO: the audience plays Drop Sorter on their model; live encore — trains a fresh audience class on a visitor's 5 drawings (KNN handles this robustly; any live ghost goes in the journal and gets explained) |
| 5 | practice 2 | teach | 4 | Audience Q&A cards: answers three authored hard questions ("How did you teach it?" "Why did it say robot?" "Can it think?") |
| 6 | quick-check | teach | 3 | 3Q |
| 7 | create 2 | teach | 6 | Presents the printed Ghost Map to family; visitors who beat or ghost the Blip initial the map's margin |
| 8 | big-check | teach | 5 | 5Q, whole-module |
| 9 | reflect | teach | 3 | "What would you train next? What does your map let you promise?" |
| 10 | celebrate | teach | 1 | Badge **Showrunner**; the Eye lights; wing complete |

*(Flex: 10 steps, double-create, no debug — ship-day shape; justified by
tiny's synthesis-lesson precedent and world-cup's mid-lesson stage-swap
precedent.)*

**Forcing:** completion gates only (checklist green, demo round played, map
printed/saved to portfolio).
**Ships:** the founder's promised deliverable, verbatim: **an AI trained on
the child's own drawings + a "where it gets confused" report**, demoed to
family/class (in-class + print + portfolio; sharing is disabled
product-wide, so no public links).
**Keys:** practice 1 — "A shipped demo is checked before the audience
arrives." · practice 2 — "Explain the ghost calmly; knowing the weakness is
the expertise."

---

## 4. Authoring checklist (when lesson JSON begins)

Per lesson, inherited from the tiny playbook + eval gates:
- [ ] Step minutes sum to 45; steps carry `stepType`, `estimatedMinutes`,
      `conceptIds`, `facets`, `difficulty`, `track: "core"`.
- [ ] `introducesConcept` on the guided step; a visual demo beat exists
      (scene / interaction / explainer.diagram) — eval FAILs otherwise.
- [ ] Beats: 2–5 per slide, SET-UP → WATCH → ANCHOR+NAME → YOUR-TURN;
      caption ≤12 words, ONE **signal** word; `say` + `teacherNote` on every
      beat; no em-dashes in kid copy.
- [ ] Questions: exactly one correct option (zero on commit beats);
      `concept`/`level`/`objective` on every question; `feedback` +
      `misconception` on every wrong option; `reveal` written as an
      explanation, not a pointer.
- [ ] `teacherKey.teaches` on guided/practice/debug/checkpoint; never on
      story/create/reflect/celebrate.
- [ ] Forcing declared in `stageConfig.gates`; the set-piece packs proven by
      `eval-trainer.mjs` before ship.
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
- [ ] `pnpm validate:lessons` + `pnpm check:teacher-key` + eval-lesson green.
