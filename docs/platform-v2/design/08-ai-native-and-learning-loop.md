# 08 — The AI-native content factory and the closed learning loop

This document fixes the findings in doc 07. It assumes docs 01–06 and changes them where
doc 07 says they are wrong. **It supersedes doc 06 §D4** (see §10).

The shape of the whole thing:

```
        ┌──────────── INTENT (typed, mandatory, machine-checkable) ────────────┐
        │  concept · facet · level · misconception · proof · forcing condition │
        └───────┬──────────────────────────────────────────────────┬───────────┘
                │                                                  │
        generate to intent                                  attribute outcomes to intent
                ▼                                                  ▲
   ┌────────────────────────┐   ┌──────────────┐   ┌───────────────────────────┐
   │ AI GENERATION PIPELINE │──►│  COMPILER +  │──►│  RUNTIME (candidate pools,│
   │ plan→draft→repair→brief│   │  ORACLES +   │   │  selection by policy)     │
   └────────────────────────┘   │  REVIEW      │   └───────────┬───────────────┘
                ▲               └──────────────┘               │ typed events
                │                                              ▼
   ┌────────────┴───────────┐   ┌──────────────┐   ┌───────────────────────────┐
   │  IMPROVEMENT AGENT     │◄──│ EXPERIMENTS  │◄──│  MEASUREMENT (item stats, │
   │  (patches, governed)   │   │ (overlay=arm)│   │  mastery, retention)      │
   └────────────────────────┘   └──────────────┘   └───────────────────────────┘
```

Every arrow is a data contract, and the intent block is what makes the loop closeable.

---

## 1. The Intent Layer — the keystone (fixes F5)

Every step carries a **mandatory, typed** intent block. Not metadata: the contract that
generation, verification, analytics and improvement all reference.

```ts
Intent = {
  concept:      ConceptId,            // from the registry, closed set
  facets:       FacetId[],            // ≥1, must belong to the concept
  level:        "recognize" | "apply" | "reason" | "transfer",
  objective:    string,               // one plain sentence, child-facing truth
  misconception?: MisconceptionId,    // what this step is designed to surface/correct
  proof: {                            // what counts as evidence of learning
    kind: "forced-build" | "item-correct" | "explain" | "produce",
    forcing?: ConceptId,              // must be UNSOLVABLE without this
    threshold?: number,               // e.g. 2 of 3 items
  },
  priorKnowledge: ConceptId[],        // prerequisites assumed
  transferOf?: ConceptId,             // marks a spaced-review or transfer probe
}
```

Four things this unlocks that nothing else does:

- **Generation has a target.** "Write a `build` step that proves `loops/repeat-pattern` at
  `apply` level, forced, given prior knowledge `sequence`" is a specifiable job. "Write a
  loops lesson" is not.
- **Oracles verify against declared intent** rather than against a hand-written expectation:
  *is it actually unsolvable without `loops`? does any item assess `repeat-pattern`? is the
  claimed level consistent with the task demand?*
- **Analytics attribute to intent.** Outcomes roll up per concept/facet/level/misconception
  across the whole catalogue — which is the only way to answer "does our `loops` teaching work"
  across 40 lessons.
- **Improvement preserves intent.** A patch is legal only if the intent block is unchanged (or
  changed with review). That is the guardrail that stops an engagement-optimising loop from
  quietly making a lesson easier (F14).

**Migration note:** ClassLab already has `conceptIds`, `facets`, `level`, `objective`,
`commonError` as optional fields, and `concept-facets.json` to check them against. This is a
tightening of existing practice into a required contract, not a new concept — expand → migrate
→ contract, with `eval-lesson.mjs` as the enforcement point.

---

## 2. Two forms, one bidirectional compiler (fixes F1)

| | **Canonical form** | **Terse form** |
|---|---|---|
| Audience | machines: AI, oracles, renderer, analytics | humans in the CMS or the repo |
| Shape | explicit, flat, self-describing, one JSON Schema per template | archetype defaults, `$ref`, inheritance |
| Property | no resolution needed; hashable; diffable per step | short, reviewable, expressive |
| Produced by | AI generation, `compile(terse)` | authors, `decompile(canonical)` |

**AI writes canonical, with constrained decoding** against the template's JSON Schema, so a
structurally invalid step is not merely rejected — it is *unrepresentable* in the output. The
decompiler then presents it to humans as terse source. Human edits compile back. One artefact,
two views, both directions — the thing doc 03's one-way compiler made impossible.

Round-tripping is a test, not an aspiration: `decompile(compile(x)) ≡ x` for every fixture, in
CI.

---

## 3. The generation pipeline (fixes F2, F8)

```
 spec ──► PLAN ──► DRAFT (per step, parallel) ──► SELF-CRITIQUE ──► COMPILE+ORACLES
                                                                        │
                          ┌── pass ──► ASSET BRIEFS ──► REVIEW QUEUE ───┘
                          └── fail ──► REPAIR (bounded, diagnostics-driven) ──┐
                                                    ▲                          │
                                                    └──────────────────────────┘
```

| Stage | Input | Output | Notes |
|---|---|---|---|
| **spec** | archetype, concept, grade, story premise, minutes, prerequisites | a lesson brief | human- or catalogue-planner-authored; the *only* free-text input |
| **plan** | spec + concept graph + existing-catalogue index | ordered list of step **intents** | intents first, content later — this is the step that makes the arc coherent |
| **draft** | one intent + template schema + style pack + retrieved fragments | canonical step | parallel per step; constrained decoding; temperature low |
| **self-critique** | draft + intent | revised draft | cheap pass: does this actually prove the intent? is the copy at grade level? |
| **compile + oracles** | canonical lesson | diagnostics | the real gate (§4) |
| **repair** | diagnostics + step | fixed step | bounded (≤3 attempts/step); escalate to human on exhaustion |
| **asset briefs** | steps needing art | briefs + style-bible refs | feeds the art queue (§7) |
| **review** | lesson + gate report + risk tier | approve / edit / reject | §6 |

**Provenance on every generated artefact** — model, prompt version, template version, retrieved
fragment IDs, repair attempts, reviewer, timestamps. When a model regression ships bad content,
provenance is the recall mechanism; without it you cannot find what to re-review.

**Generator evals.** A golden set of ~50 specs with human-rated target outputs, scored on:
first-pass yield (gates passed with zero human edits), repair-loop convergence, human-edit
distance, reviewer minutes, oracle catch rate, and a small human quality rubric (story
coherence, delight, age fit). Run on every prompt/model/template change. **First-pass yield is
the number that runs this programme** — it converts "AI authoring" from a hope into a
trend line.

---

## 4. Oracles that teach the machine (fixes F3)

Two changes to doc 03 §4's oracle.

**(a) Diagnostics, not verdicts.** An oracle returns a structured finding a model can act on:

```ts
{ ok: false, code: "FORCING_VIOLATED", concept: "loops",
  evidence: { cheatProgram: [...], stepsUsed: 7 },
  suggestion: "increase path length beyond palette limit, or remove the 3rd move block",
  fixHints: [{ field: "board.length", direction: "increase" }] }
```

**(b) The simulator belongs to the surface, not the template.** `StageRef`
(`handlers`/`reset`/`getResult`) is already a headless-capable interface — promote it to a
required `simulate(program, opts)` on every surface, and every template that runs on that
surface inherits proofs for free. 13 surfaces beats 40 hand-written template simulators.

**Simulated learner personas** — beyond "can it be cheated":

| Persona | Behaviour | Checks |
|---|---|---|
| `optimal` | intended solution | solvable, within step budget |
| `naive` | commits the declared `misconception` | the step *surfaces* the error; feedback fires; gate holds |
| `brute` | exhaustive/random within palette | not passable by mashing; forcing holds |
| `partial` | correct prefix, stops early | progress feedback is sane; no dead end |
| `hint-follower` | opens every hint | hints are sufficient and not spoilers |

This is how you get from "the lesson compiles" to "the lesson teaches" without a human playing
1,000 lessons — and it is a direct generalisation of `maze-check` / `nest-check` /
`shootout-vars-check`, which already do exactly this for single lessons.

---

## 5. The event contract (fixes F0, F9, F10)

**Generated from the template registry**, so telemetry cannot drift from content. A template
declares the events its interactions emit; the emitter and the warehouse schema are generated.

### The taxonomy (v1)

| Event | Key payload | Why it must exist |
|---|---|---|
| `lesson_open` | bundle hash, version, variant/arm, device class | joins everything; identifies exact content |
| `step_enter` / `step_exit` | `step_uid`, template@version, dwell_ms, exit reason | drop-off, pacing |
| `beat_advance` | `beat_uid`, kind, dwell_ms, replays | is the story too long? |
| `attempt` | `step_uid`, program hash, result, error class, elapsed, attempt # | the core learning signal |
| `item_response` | `item_uid`, `option_id`, correct, `misconception_id`, latency | item analysis + distractor analysis |
| `hint_open` | `step_uid`, hint index, time since step_enter | scaffolding demand |
| `solution_view` | `step_uid` | gave-up signal |
| `stage_signal` | surface, semantic event (win/lose/crash/collision) | debugging content, not UI |
| `abandon` | last `step_uid`, reason class | the metric that matters most commercially |
| `teacher_action` | override, skip, replay, key-open | facilitation reality vs design |
| `review_probe` | `item_uid`, source lesson, days since exposure, correct | **retention**, the ground truth (§8) |

Rules that make it durable:

1. **Stable UIDs.** `step_uid`, `beat_uid`, `item_uid` are assigned at creation and survive
   every edit. The compiler emits a **semantic change class** per artefact
   (`cosmetic` | `content` | `pedagogical`) so analytics knows whether to pool or split
   history across versions. Without this, republishing erases comparability (F10).
2. **Typed payloads, versioned.** `schema_version` per event; payloads validated at ingest;
   unknown fields rejected, not silently stored. Do not repeat Adhyayan's `response TEXT`.
3. **Content coordinates on every event**: bundle hash, template@version, variant/arm. "Which
   content did this child actually run?" must always be answerable.
4. **Emit at the shell, not in template code.** The shell instruments regions and gates;
   templates only add domain events. Otherwise instrumentation coverage depends on whoever
   wrote the template.
5. **Sampling policy up front.** High-frequency surface ticks sampled or aggregated
   client-side; learning-relevant events never sampled.

### Learner identity (fixes F18)

Today students are device-bound localStorage tokens — good privacy, but no learner can be
followed across devices or terms, which makes mastery, spaced review and retention impossible.
**Fix:** a **roster-issued pseudonymous learner ID** (`learner_uid`), minted by the teacher's
class roster, carrying no PII, stored server-side, resolvable to a name only inside the
teacher's own scope. All analytics key on `learner_uid`; no analytics table ever holds a child's
name. Decide this *before* the event contract ships — it is the join key for everything below.

---

## 6. Measurement (fixes F11, F14, F16)

### Item and step statistics

Per `item_uid` / `step_uid`, computed nightly with confidence intervals:
p-value (difficulty), discrimination (top vs bottom performers), distractor rates against
declared misconceptions, median latency, hint dependency, abandon contribution.

**Automatic flags** (each becomes a candidate improvement in §9):
`too-easy` (p > .95) · `too-hard` (p < .35) · `non-discriminating` (r < .1) ·
`dead distractor` (never chosen) · `miskeyed` (top performers avoid the "correct" option — the
highest-value flag, it finds *wrong answer keys in production*) · `slow step` ·
`abandon hotspot` · `hint-required` (>70% open hints).

### Mastery

Start with the simplest defensible model: **per-(learner, facet) Elo**, updated on
`item_response` and `attempt`, with item difficulty co-estimated. Move to BKT/IRT only when data
volume justifies it. Report mastery only with a confidence interval and a minimum evidence count
— a parent-facing number without one is a liability.

### Learning, not engagement (F14)

Two mandatory instruments, both requiring the cross-lesson scheduling in §10:

- **Spaced review probes** — an item on a concept met 2–14 days earlier, injected into a later
  lesson, logged as `review_probe`. Retention is the loop's north-star quality metric.
- **Transfer probes** — same concept, *different surface* (learned on maze, probed on pizza).
  Catches surface-specific memorisation, which is the single most common way a "working" lesson
  is not working.

**Rule:** no automated improvement may be promoted on engagement metrics alone. Promotion
requires retention/transfer neutral-or-better. Write this rule into the promotion policy, not
into a doc nobody reads.

### Cold start (F16)

Evidence floors before any automated action: **n ≥ 200 responses** for item flags, **n ≥ 30
learners × 2 classrooms** for step flags, hierarchical priors from similar items (same concept,
facet, level) to shrink small-sample estimates, and **human judgment is the default** until
floors are met. Below the floor the system may *surface* an observation, never *act* on it.

---

## 7. Retrieval, dedupe, and the asset factory (fixes F4, F7)

**Content index.** Embed every intent, item, board and beat pack; expose to the generation
pipeline as tools: `findSimilarLessons(intent)`, `findFragments(kind, query)`,
`findItems(concept, facet, difficulty)`, `checkDuplicate(draft)`. Two jobs: reuse (cheaper,
more consistent content) and **coverage control** — at 1,000 lessons the real risk is twelve
lessons on halves and none on eighths, and only an index catches that.

**Asset factory.** Treat art as a first-class pipeline, not a step in lesson generation:
a **style bible as data** (characters, palettes, world rules, camera, safe zones) referenced by
ID from every brief; generation queue → automated checks (style consistency, safe-zone
compliance, no-text-in-art, perceptual-hash dedupe, safety classifier) → human approve → optimise
(WebP/AVIF, atlases) → asset table with provenance and required alt text. Reuse is the cost
lever: 20,000 briefs is unaffordable, 4,000 assets reused across 1,000 lessons is not.

---

## 8. The review console, designed for throughput (fixes F6)

The CMS's primary job in an AI factory is **review**, not authoring. Design it as a queue:

- **Batch by template.** Review 40 `check` steps in one pass, not 40 whole lessons. Reviewers
  build rhythm and calibration; defects cluster by template.
- **Risk tiers.**
  - *T0 auto-approve + sample audit*: all gates green, no repairs, high similarity to previously
    approved content, no novel intent. Audit 5%.
  - *T1 light review*: gates green after ≤1 repair, or novel copy. Review the diff, not the file.
  - *T2 full review*: new template, new concept, repaired ≥2×, or any child-safety flag.
  - *T3 expert review*: maths correctness, new item bank, anything touching assessment intent.
- **Everything a reviewer needs on one screen**: the live preview at that step, the gate report,
  the diff against the approved sibling, the intent block, and the oracle's persona traces.
- **Measure reviewers**: minutes per lesson, edit distance, disagreement rate, escalation rate.
  Reviewer effort is the factory's real capacity, so it must be a tracked number.

Throughput target to design against: **≤ 12 reviewer-minutes per lesson at T1**, which puts
1,000 lessons inside one reviewer-quarter. If the console cannot hit that, the pipeline's output
is capped by review no matter how good the generator is.

---

## 9. The improvement loop, governed (fixes F12, F22)

### The loop

```
measurement flag ──► candidate patch (AI, intent-preserving) ──► compile + oracles
      ▲                                                              │
      │                                                              ▼
   promote / revert ◄── experiment (overlay = arm, guardrails) ◄── review by tier
```

**Patches are content, not prose.** The improvement agent emits an *overlay patch* — reword this
caption, swap this distractor, lengthen this board, add a hint — with a stated hypothesis, the
flag that triggered it, and a predicted effect. A recommendation nobody can apply is not an
improvement; a patch that must pass the same gates as human content is.

**Experiments (F12).** An overlay variant *is* an arm. Assignment at the classroom level (not
the child level — children talk, and teachers teach the room), exposure logged, guardrail metrics
(completion, abandon, teacher override, retention probe) with a min-N stopping rule and a
holdout that never receives auto-patches, so the system's own drift stays measurable.

### Autonomy tiers — earn them in order

| Tier | The system may… | Requires |
|---|---|---|
| **L0 Observe** | compute flags, publish a content-health dashboard | event contract live |
| **L1 Suggest** | open patch proposals for human review | oracles + provenance |
| **L2 Auto-patch cosmetic** | apply `cosmetic`-class patches (typos, alt text, copy fit) to drafts | change-class classifier + audit |
| **L3 Auto-experiment** | launch bounded experiments on `content`-class patches | experiment platform + guardrails |
| **L4 Auto-promote** | promote a winning arm within budget | 2 quarters of L3 with no regression incidents |

**Governance, non-negotiable at every tier ≥ L2:** a weekly change budget; never patch a version
a live cohort is pinned to; never auto-change an `Intent` block; child-safety eval on every
generated child-facing string; metric-triggered auto-rollback; a global kill switch; and full
provenance per change. An automated system that edits what children see needs the same
discipline as a deploy pipeline, because that is what it is.

---

## 10. Adaptivity: compiled structure, runtime selection (supersedes D4, fixes F13, F15)

The compiler emits, per step, a **validated candidate pool** instead of a single payload:

```jsonc
"selection": {
  "policy": "mastery-adaptive",
  "pool": [
    { "item_uid": "i_9f2", "difficulty": 0.42, "facet": "repeat-pattern" },
    { "item_uid": "i_c71", "difficulty": 0.68, "facet": "repeat-pattern" },
    { "item_uid": "i_a03", "difficulty": 0.55, "facet": "nested-repeat", "transferOf": "loops" }
  ],
  "constraints": { "take": 2, "maxDifficultyJump": 0.2, "requireFacets": ["repeat-pattern"] }
}
```

Every candidate was compiled, proved and hashed — so reproducibility survives (D4's real
concern) — while selection happens late enough to adapt. The runtime logs the choice, so any
session is exactly reconstructible.

This is also the mechanism for **spaced review and transfer probes** (§6) and therefore the
answer to F15: the curriculum graph (prerequisites, review intervals, difficulty ladder) plus a
scheduler picks *which* probe a lesson injects from the concept bank. Sequencing becomes a
first-class service, not tags on a lesson.

---

## 11. Privacy, safety and compliance (fixes F23)

Architecture, not paperwork:

- **Pseudonymous by construction.** `learner_uid` carries no PII; names live only in the roster
  table, behind the teacher's scope. No analytics or warehouse table joins to a name.
- **Data minimisation as a schema property.** Every event field is justified by a named metric,
  or it is not collected. Free-text from children is *not* collected by default; where a lesson
  requires it (a story field), it is stored with the artefact, never in telemetry.
- **Retention tiers.** Raw events 90 days → aggregates indefinitely; child-generated artefacts on
  a school-controlled retention clock; deletion cascades that actually run and are tested.
- **Never train on child content by default.** Model training/fine-tuning on child-generated
  content is off unless there is explicit, separate, revocable school+parent consent. Prompts
  that include child work for *feedback* are transient and logged as such.
- **Regional obligations named early**: India DPDP (verifiable parental consent, purpose
  limitation), GDPR-K where applicable, COPPA if US schools are in scope. These change the
  consent flow and the data model, so they belong in phase 0, not the launch checklist.
- **Child-safety eval on the generation path**, per `CLAUDE.md`'s AI gate — and the standing note
  that the existing AI prompts still target grades 9–12 and must be re-tuned for 6–8-year-olds.
- **Spend caps that survive multi-instance serverless.** `api/_utils/limits.ts` keeps caps in
  instance memory today; an authoring workload turns that known leak into a budget hole.

---

## 12. Cost and capacity (fixes F24, F17, F19)

Order-of-magnitude, to be replaced by measurements — stated so they can be argued with:

| Line | Estimate | Lever |
|---|---|---|
| Lesson text generation | 100–250 k tokens/lesson incl. repair | first-pass yield; fewer repair rounds |
| Regeneration on template bump | ×N lessons affected | **per-lesson template pinning** + incremental compile (F19) |
| Art | ~4,000 unique assets for 1,000 lessons *if reuse works*; 20,000 if it does not | style bible + fragment reuse + perceptual dedupe |
| Review | ~12 reviewer-min/lesson at T1 → ~1 reviewer-quarter for 1,000 | risk tiers; batch-by-template |
| Telemetry | ~6M events per classroom-year | sampling policy; nightly rollups; 90-day raw retention |
| Serving | bundles content-addressed on CDN, immutable | hash URLs; manifest-then-step fetch |
| Analytics | rollup tables in Postgres now; columnar target when raw > ~10⁸ rows | aggregate early, never query raw for dashboards |

**Compile capacity (F19):** dependency graph (fragment → lessons), content-hash caching so only
changed lessons recompile, per-lesson template pinning so a template bump is opt-in, and a canary
cohort of ~20 lessons before a fleet-wide migration. Without this, "improve a template" becomes
an unshippable 1,000-lesson event.

---

## 13. What changes in the roadmap

| Doc 06 said | Revised |
|---|---|
| Telemetry: one paragraph in doc 05 | **Event contract + `learner_uid` + stable UIDs land in phase 1**, alongside the shell. Content without measurement is unimprovable. |
| Phase 5 = lesson editor with generated forms | **Phase 5 = review console first**; the authoring editor follows. The factory's bottleneck is review. |
| Phase 8 = AI authoring, last | **Split**: the generation pipeline can start at phase 2 (compiler exists) for *draft-only, human-published* content. Autonomy tiers L2+ stay late. |
| D4: build-time resolution only | **Compiled structure + runtime selection from candidate pools** (§10). |
| One concept per lesson | Primary concept + explicit review/transfer probes from other concepts (§6, §10). |
| Oracles pass/fail per template | **Diagnostic oracles on surfaces**, plus simulated-learner personas (§4). |
| "Who authors?" deferred to Suneet | Taking a position: **AI drafts, experts review.** If that is right, review UX and the intent contract outrank the form editor, and the roadmap above follows. Still Suneet's call to overrule. |
| Phase 0 = measure + map taxonomy | Add: **name the compliance regime**, choose the identity model, and set the evidence floors. All three are cheap now and structural later. |

### The dashboard that manages this programme

Six numbers. If these are healthy, the platform is working; if they are not, no amount of
content architecture matters.

1. **First-pass yield** — % of generated steps passing all gates with zero human edits.
2. **Reviewer minutes per published lesson** — the factory's true capacity.
3. **Oracle catch rate** — defects caught in CI ÷ defects found in classrooms. Trending up.
4. **Content health** — % of live lessons with no open flag (miskeyed item, abandon hotspot,
   dead distractor).
5. **Retention on review probes** — the loop's north star; engagement metrics are guardrails only.
6. **Time from insight to shipped fix** — the loop's cycle time; today it is a deploy, target is
   an experiment.
