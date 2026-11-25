# 07 — Adversarial architecture review of docs 01–06

**Reviewer stance:** senior solution architect, brought in to break this plan before it gets
funded. The target the plan is being judged against is *not* "a nicer content model" — it is
**an AI-native content factory with a closed learning loop**: content authored by AI pipelines,
every meaningful learner event captured, and the system proposing its own improvements over
time. Judged against that bar, docs 01–06 are a good *content engineering* plan and an
**incomplete AI-platform plan**.

Twenty-three findings. Severity: **S1** = will break the goal · **S2** = will cost a rebuild
later · **S3** = will hurt but is survivable.

---

## Part 0 — One finding against my own method first

### F0 · I cited the telemetry substrate as an asset without reading the emission side · S1

Doc 05 §5e says *"the existing `student_events` table becomes the feedback loop the catalogue
needs"*. I checked the table; I did not check what writes to it.

```
api/migrations/001_classroom.sql:76-83
  student_events (id, student_id, type text, payload jsonb, created_at)
  -- comment lists: session_open | task_start | task_complete | run | win | crash | ai_call | story_replay
```

Actually emitted, across `client/src/store.ts`, `client/src/lib/api.ts`,
`api/_routes/play.routes.ts`, `api/_routes/state.routes.ts`: **`ai_call`, `upload`,
`session_open`.** Three types. No `run`, no `win`, no `crash`, no attempt, no hint, no option
choice, no dwell time. The comment is a design intention that was never implemented.

Worse, progress is stored as a **snapshot, not a stream**, and for classroom students it is
**one row per student**:

```
student_progress: student_id uuid PRIMARY KEY,  project_id text default 'robo-big-day-out',
                  current_task_id, completed_task_ids[], total_elapsed_ms, blocks_json, extra
project_states  : unique(user_id, project_id)   -- but user_id → auth.users (teachers/sandbox),
                                                -- students have no Supabase account
```

So today: a classroom student has **one** progress row, for **one** lesson, with no history and
no event stream. Every sentence in this plan about "learning from data" is, right now, written
against a data layer that does not exist.

**This is the single most important finding in the review**, and it changes the roadmap: event
instrumentation is not phase 8, it is **phase 1**, alongside the shell. Content architecture
without an event contract produces 1,000 beautifully-templated lessons that cannot tell you
which ones work.

---

## Part 1 — Findings that break the AI authoring pipeline

### F1 · The authoring format is optimised for humans and hostile to models · S1

Doc 03 makes the terse source (archetypes + `$ref` + implicit defaults) *the* input format and
then claims it "makes AI authoring safe". That claim is backwards. Inheritance and `$ref` mean
**the model cannot see what it produced**: the artefact that reaches a child is the compiler's
output, and the model emitted a document whose meaning depends on resolution rules it must
infer. Every generation becomes "write this, hope the archetype fills the rest correctly".

Also, `$ref: boards/kitchen-3x3` presumes the model *knows which fragments exist* — a retrieval
problem the plan never mentions (see F4).

**Fix:** two formats and a **bidirectional** compiler.
- **Canonical form** — explicit, flat, self-describing, one JSON Schema per template. This is
  what AI generates (with constrained decoding), what oracles run on, what the renderer reads.
- **Terse form** — the human's sugar, plus a **decompiler** (canonical → terse) so AI-generated
  content lands back in the authoring surface as clean source.

Doc 03 specifies a one-way compiler. A one-way pipeline means human edits and machine edits can
never meet in the same artefact, which is fatal for a human-in-the-loop factory.

### F2 · There is no generation architecture — phase 8 is a wish list · S1

"Draft a lesson source, generate check items, copy-fit" is a list of prompts, not a system.
Missing entirely: the generation graph, constrained decoding, the repair loop, provenance,
generator evals, and a yield metric. The repair loop is the highest-leverage missing piece:
**compile → diagnostics → model fixes → recompile, bounded**, which is what turns a 60%-usable
draft into a 95%-usable one without a human. Designed properly in doc 08 §3.

### F3 · Oracles are pass/fail, hand-written per template, and can't drive a repair loop · S1

Doc 03 §4's oracle returns `pass()`/`fail(msg)`. A model cannot repair from "failed". It needs
**diagnostics**: *which* cheat path solved it, *which* facet went unassessed, *which* distractor
is unreachable, *what minimal change* would fix it.

Second problem: one hand-written simulator per template does not scale to 40 templates. The
simulator belongs to the **surface** (the thing with a state machine — maze, pizza, bridge),
not the template, and the existing `StageRef` contract (`handlers`/`reset`/`getResult`) is
already 80% of that interface. Doc 03 §8 keeps `StageRef` "unchanged" and misses that it is the
natural home for a headless simulator.

### F4 · No retrieval or dedupe layer — at 1,000 lessons this is a correctness problem · S2

An AI author needs to answer: *what boards already exist for a 3×3 kitchen? have we already
taught halves four times? what item bank covers `repeat-pattern`? which lesson is this one's
prerequisite?* Doc 04 gives a fragment library **UI** but no machine index. Without an embedding
index over intents/items/fragments, an AI factory produces near-duplicate lessons and drifts off
the difficulty ladder — and nobody notices until a teacher does.

### F5 · Teaching intent is optional metadata, not a contract · S1

The most consequential structural miss. Today `facets`, `level`, `objective`, `commonError` are
optional strings scattered through the schema; doc 03 carries that forward as an `assessment`
slice with soft fields. For an AI-native platform, intent must be a **mandatory, typed,
machine-checkable block on every step**: what concept, which facet, what cognitive level, which
misconception is targeted, what counts as proof, what the forcing condition is.

That single change is what makes all three of the user's goals reachable at once: AI generates
*to* an intent, oracles verify *against* the intent, analytics attribute outcomes *to* the
intent, and the improvement loop can rewrite a step while **preserving** its intent. Without it,
"the platform suggests improvements" degrades into "the platform reworded some captions".

### F6 · The human bottleneck of an AI factory is unmodelled · S2

If AI drafts 1,000 lessons, review is the constraint, and doc 04 §3 designs a *lesson editor* —
i.e. review one lesson at a time, top to bottom. That is the wrong unit. An AI factory needs
**batch review by template** (40 `check` steps side by side, where a reviewer builds rhythm),
**risk-tiered routing** (oracle-clean + high-similarity-to-approved → sampled audit; novel or
oracle-repaired → full review), and reviewer-effort telemetry so throughput is measurable.
Get this wrong and the pipeline's output rate equals its review rate, which equals what a
human editor could do anyway.

### F7 · The art/asset pipeline is one bullet, and it may be the biggest cost line · S2

22 lessons already carry heavy art. 1,000 lessons × ~20 assets ≈ **20,000 assets**, each needing
generation, style consistency, safety review, alt text, optimisation and licensing provenance.
Doc 04 §7 gives it four words ("art briefs and the art pipeline"). Missing: a **character/style
bible as data**, per-asset provenance, a consistency check (does this Tiny look like Tiny?),
dedupe by perceptual hash, an approval queue, and a cost model. Plausibly a larger line item
than lesson text generation.

### F8 · No generator evaluation harness · S2

The plan gates *content* (oracles, lint) but never evaluates the *generator*. Without a golden
set of specs with human-rated outputs, there is no way to tell whether a prompt change, model
upgrade or template change improved or degraded authoring. **First-pass yield** (share of
generated steps that pass all gates with zero human edits) is the number this whole programme
should be managed by, and it appears nowhere in docs 01–06.

---

## Part 2 — Findings that break the self-improving loop

### F9 · No event schema, and `payload jsonb` invites permanent ambiguity · S1

Beyond F0's emptiness: there is no typed event taxonomy, no schema per event, no version tag,
and no tie between event payloads and the template version that produced them. At 1,000 lessons
and dozens of templates, an untyped `payload jsonb` becomes archaeology within two quarters —
this is Adhyayan's `response TEXT` column mistake, reproduced on the analytics side.

**Fix:** the event contract is **generated from the template registry** (doc 08 §5). A template
declares the events its interactions emit; the emitter is code-generated; the warehouse schema
follows automatically. Templates and telemetry then cannot drift.

### F10 · No stable content identity across versions · S1

Doc 04 versions *bundles* by hash. Nothing gives a **step or an item a stable identity that
survives an edit**, and nothing classifies a change as cosmetic vs semantic. Consequence: the
moment a lesson is republished, its history becomes uncomparable — you cannot say "this item got
easier after we reworded it" because you cannot tell that it is the same item.

**Fix:** immutable `step_uid` / `item_uid` assigned at creation, carried through every edit, plus
a compiler-computed **semantic change class** (`cosmetic` / `content` / `pedagogical`) per item
so analytics can decide whether to pool or split history. This is cheap now and unrecoverable
later.

### F11 · "Mastery" is a word, not a model · S1

Docs 03 §7 and 04 §3 promise mastery reporting with no measurement model. Item analysis
(difficulty, discrimination, distractor behaviour), a learner-concept estimator (Elo or a light
BKT), and confidence intervals are the difference between "reporting" and a number a parent can
be shown. Also required for adaptivity (F13) and for detecting a bad item (F16).

### F12 · No experimentation capability, so "improvements" cannot be proven · S1

The plan can *change* content and cannot *demonstrate* a change helped. Yet the mechanism is
already sitting there unused: **an overlay variant is an experiment arm.** Add assignment,
exposure logging, guardrail metrics and a min-N stopping rule, and content A/B becomes nearly
free. Without it, the "suggests improvements" loop is unfalsifiable and will accumulate changes
nobody can defend.

### F13 · Verdict D4 (build-time resolution only) blocks the adaptivity the platform is for · S1

Doc 06 §D4 rules out runtime resolution for good reasons (reproducibility, performance). But an
adaptive, self-improving platform must be able to pick the next item by mastery, insert a spaced
review item, or swap in an easier variant *at runtime*. My own verdict forecloses that.

**Revised verdict (supersedes D4):** **structure is compiled; selection is runtime.**
The compiler emits, per step, a *validated candidate pool* (e.g. 5 check items across two
difficulties, 2 board variants); the runtime chooses from that pool by policy, logging the
choice. Reproducibility survives because every candidate was compiled, proved and hashed;
adaptivity becomes possible because selection is late. This is the one place docs 01–06 are
architecturally wrong rather than merely incomplete.

### F14 · The platform will optimise engagement and call it learning · S1

Every metric implied by doc 05 §5e is behavioural: time on step, retries, drop-off. None
measures whether anything was **retained or transferred**. A loop trained on engagement will
reliably make lessons more fun and less demanding — the classic edtech failure, and with an
automated improvement loop it happens *faster*.

**Fix:** the content model must support **spaced retrieval across lessons** (a review item drawn
from a concept the learner met two lessons ago) and a transfer probe (same concept, new
surface). Those probes are the loop's ground truth. Architecturally this requires cross-lesson
item scheduling, which the "one concept per lesson" constraint (F15) currently forbids.

### F15 · One concept per lesson is too rigid, and the concept registry is a taxonomy, not a scheduler · S2

Doc 03 §7 mandates one concept per lesson. Real curricula interleave, spiral and review; mastery
decays. What the catalogue needs is a **curriculum graph** (prerequisites, review intervals,
difficulty ladder) plus a scheduler, not just a tagging taxonomy. At 1,000 lessons the
*sequencing* is a large part of the product value, and the plan treats it as metadata.

### F16 · Cold-start: the loop will act confidently on noise · S2

With 22 lessons and a few classrooms, item statistics are noise. Nothing in the plan sets
minimum-N thresholds, priors, or a "human judgment until data" rule. An automated improvement
loop with no evidence floor is worse than no loop.

### F17 · No analytics substrate, and event volume is unestimated · S2

Rough order: 30 children × 200 events/lesson × 1,000 lessons/year is **~6M events per
classroom-year**, and the plan writes them to the operational Postgres and queries them there.
Missing: an aggregation strategy (rollup tables per step/item/day), a warehouse or columnar
target, a sampling policy for high-frequency events (stage ticks), and retention tiers.

### F18 · Learner identity is device-bound, which quietly caps the whole loop · S2

Students are `/play/<token>` localStorage sessions with no account (`playAuth.ts`). That is a
genuinely good privacy posture and it means a learner is **not identifiable across devices or
terms** — so longitudinal mastery, spaced review and retention measurement are all
structurally impossible today. The plan never surfaces this tension.

**Fix:** a **pseudonymous stable learner ID** issued by the teacher's roster (not by the device),
carrying no PII, resolvable only inside the school's own scope. Decide this before the event
contract ships, because it is the join key for everything in doc 08.

---

## Part 3 — Findings against the plan as engineering

### F19 · The "recompile the world" problem · S2

A template version bump means recompiling 1,000 lessons **and re-running their oracles**
(simulations, not linters). That is a multi-hour CI job that can fail 400 lessons at once, and
doc 06 offers no incremental strategy. Missing: a fragment→lesson **dependency graph**,
content-hash caching, **per-lesson template version pinning** so upgrades are opt-in, and a
canary cohort for template migrations.

### F20 · The migration equivalence test is weaker than it sounds · S2

Doc 06 phase 2 gates on "compiled payloads identical modulo normalisation". But phase 1 changes
the **renderer** (new shell, new region system) — a payload diff cannot detect that a hint
button moved, a gate stopped holding, or a stage lost its first-paint. Needs golden interaction
tests per template fixture (scripted play-through + screenshot), not payload equality.

### F21 · The central taxonomy claim is asserted, not proven · S3

Doc 03 §2 states "ten templates cover every step ClassLab ships today". I did not verify that —
doc 06 phase 0 exists precisely to test it. The claim should have been written as a hypothesis.
Same for "45-minute arc" archetypes: six archetypes over 22 lessons is a small sample from which
to generalise to 1,000.

### F22 · No governance for autonomous change · S1

The moment the platform proposes and applies its own improvements, it needs the governance an
automated system in front of children requires: a **change budget** (max auto-applied patches
per week), **blast-radius limits** (never touch a pinned version a live cohort is running),
**metric-triggered auto-rollback**, a **kill switch**, and full provenance per change. Doc 04
gates *publishing*; nothing gates *autonomy*.

### F23 · Child-data compliance is absent, and it is a launch blocker not a footnote · S1

The plan proposes capturing rich per-child behavioural streams for 6–8-year-olds in schools, and
feeding them to AI systems, with no mention of consent, data minimisation, retention limits,
PII separation, regional obligations (India's DPDP, GDPR-K, COPPA where relevant), or a
**default of never training models on child-generated content**. For a paid schools product this
belongs in the architecture, not the legal review at the end.

### F24 · No cost model, and no content-ops function · S3

Missing: AI generation and image generation spend per lesson, CDN/storage/warehouse cost at
scale, and the operational reality that content becomes a *function* — a taxonomy owner, review
SLAs, a style guide as data, and a content-incident runbook (a bad lesson in a live class is an
incident, and today there is no way to page anyone about it). Also worth flagging: the existing
per-user AI spend caps live in **serverless instance memory** (`api/_utils/limits.ts`), which is
already a known bounded leak and becomes a real budget hole under an authoring workload.

---

## Severity roll-up

| S1 — will break the goal | S2 — will force a rebuild | S3 |
|---|---|---|
| F0 telemetry is aspirational | F4 no retrieval/dedupe | F21 taxonomy unproven |
| F1 format hostile to models | F6 review throughput unmodelled | F24 cost + content ops |
| F2 no generation architecture | F7 asset pipeline underscoped | |
| F3 oracles not diagnostic | F8 no generator evals | |
| F5 intent not a contract | F15 taxonomy ≠ scheduler | |
| F9 no event contract | F16 cold-start | |
| F10 no stable content identity | F17 no analytics substrate | |
| F11 mastery undefined | F18 device-bound identity | |
| F12 no experimentation | F19 recompile-the-world | |
| F13 D4 blocks adaptivity | F20 weak migration gate | |
| F22 no autonomy governance | | |
| F23 child-data compliance | | |

## What survives the review

For fairness — these parts of docs 01–06 hold up and should not be relitigated:

- Splitting authoring from runtime, and compiling between them (the *direction* is right; F1
  fixes the *shape*).
- Three template tiers, and the rule that narration/surface differences never justify a new
  template. Adhyayan's 46 is the evidence.
- Discriminated unions over fat optional-sibling objects, with an exhaustive renderer switch.
- Regions + surfaces replacing the boolean flag product.
- Getting content out of the app bundle; immutable versioned bundles; publish ≠ deploy;
  pointer rollback; per-room version pinning.
- The template registry as the binding of schema + renderer + form + docs + test.
- Overlays instead of forks (and F12 makes them more valuable, not less).
- Incremental delivery with a real contract phase.

**Verdict:** the content architecture is sound and roughly 60% of an AI-native platform. The
missing 40% is not more content modelling — it is the **intent layer, the event contract, the
measurement model, and the governed improvement loop.** Doc 08 specifies them.
