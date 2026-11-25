# Platform v2 — phased rollout plan

> **AMENDED 2026-08-21** by [UNIFIED-APPROACH.md](UNIFIED-APPROACH.md) after the seven-role debate and the
> red-team pass: P1 splits into P1a/P1b with **P0.5 (test harness)** and **P1.5 (maze-engine extraction)**
> inserted, the P1 exit gate is replaced, and the staffing table below is corrected. Where this file and the
> unified approach disagree, the unified approach wins.

**Status:** proposal awaiting approval. No code changed. **Written:** 2026-08-20.
**Supersedes** the provisional phase list in [design/06-debates.md](../design/06-debates.md)
Part 1, which was written before the adversarial review
([findings/07](../findings/07-architecture-review.md)) and does not account for its S1 findings.

---

## Part 0 — "Templates first": yes, with three amendments

**The instinct is right, and for a stronger reason than it first appears.** The template
contract is not one component among many — it is the **only true upstream dependency** in the
whole programme. Everything else consumes it:

| If we started with… | What breaks |
|---|---|
| the content service (bundles on a CDN) | we'd be serving *unstandardised* content, then re-serving it |
| the CMS | forms are generated *from* template schemas; build it first and you build it twice |
| the learning loop | you'd be measuring content that is about to be restructured, with no stable step identity to attach the measurements to |
| the AI pipeline | there is nothing to generate *to* — no schema, no intent contract, no oracle to repair against |

So: templates first. Three amendments, each of which prevents doing the work twice.

### Amendment 1 — Freeze the *contract* before writing any template

Write the meta-contract first: **what a template is**, as a seven-facet interface (schema ·
intent requirements · regions · renderer · authoring form · declared events · oracle + fixtures
+ docs). One ADR, a few days. If you write three templates and *then* discover the contract
needs an events facet, you reopen all three — and at ten templates you reopen ten. This is
exactly how Adhyayan ended up with 46 templates of which 28 have no editor: no contract, so
each template shipped with whatever its author happened to build.

### Amendment 2 — Falsify the taxonomy before freezing it

The ten-template taxonomy in [design/03](../design/03-content-model.md) §2 is a **hypothesis
built from 17 lessons**. Map all **196 live steps and 465 beats** onto it first (about a week,
a spreadsheet, no code). Either it holds, or it changes cheaply now instead of expensively in
month three.

### Amendment 3 — Volume-weighted, not completeness-first

The live catalogue (17 lessons in `index.json`, 196 steps) is not evenly distributed:

| Surface arm | Steps | Share |
|---|---|---|
| staged build / game | 94 | **48.0%** |
| teach / beats | 75 | **38.3%** |
| text-coding | 16 | 8.2% |
| no surface | 11 | 5.6% |

| `stepType` | Steps | Share |
|---|---|---|
| practice | 64 | 32.7% |
| checkpoint | 25 | 12.8% |
| *(absent)* | 19 | 9.7% |
| guided | 16 | 8.2% |
| celebrate | 15 | 7.7% |
| story | 15 | 7.7% |
| create | 13 | 6.6% |
| debug | 11 | 5.6% |
| unplugged | 9 | 4.6% |
| reflect | 9 | 4.6% |

**Three templates — `build`, `beats` (story + teach), `check` — cover ~86% of every step that
exists today.** Ship those three all the way through the contract (schema → renderer → form →
events → oracle → fixtures) before touching `celebrate`, `page`, `code`, `unplugged` or
`reflect`. Depth on the head beats breadth on the tail: it is the only way to find out whether
the contract survives contact with a real template, and it is the difference between a six-week
phase and a five-month one.

### The one non-negotiable rider

**Intent and event *declarations* ship inside the template contract from day one**, even though
the measurement layer that consumes them arrives in P5.

This is the correction to the original plan, which parked telemetry in the last phase. If a
template does not declare its events and require its intent block at birth, then adding them
later means reopening every template and re-instrumenting every lesson — and findings F0, F9
and F10 recur in full. Declaring is cheap (a few lines per template); retrofitting is a
programme.

### What "templates first" must NOT mean

- **Not** rewriting lesson content. Phase 1 renders *today's* JSON through the new contract via
  an adapter. Zero content edits.
- **Not** refactoring the god-files first. `ProjectWorkspacePage.tsx` gets decomposed *along the
  seams the regions create*, in P8 — not up front, as a prerequisite.
- **Not** designing all ten templates on a whiteboard. Three, deep, then extrapolate.

---

## Part 1 — Programme shape

Four tracks. Only the first is on the critical path; the others attach at defined points.

```
TRACK A · CONTENT PLATFORM   P0 → P1 → P2 → P3 → P4 ──────────────► P8
                                    │         │
TRACK B · LEARNING LOOP             └──(events declared, emitted)──► P5 → P7
                                              │
TRACK C · CONTENT OPS / AI                    └──────────────────► P6 → P8
                                                                     │
TRACK D · GOVERNANCE & COMPLIANCE  P0 (decide) ─────────────────────►┘ (gates P6+)
```

| Phase | Name | Track | Est. | Blast radius |
|---|---|---|---|---|
| **P0** | Foundations & falsification | A + D | 1–2 wk | none (no runtime change) |
| **P1** | **Template standardisation** ← start here | A | 4–6 wk | B |
| **P2** | Compiler + the remaining templates | A | 3–4 wk | B |
| **P3** | Content service: content leaves the bundle | A | 2–3 wk | **C** |
| **P4** | Versioning, publish, pinning, rollback | A | 2 wk | **C** |
| **P5** | Measurement layer | B | 3 wk | B |
| **P6** | Review console + AI draft pipeline (L0–L1) | C | 4–6 wk | B + AI gate |
| **P7** | Adaptivity + experiments | B | 3–4 wk | B |
| **P8** | Governed autonomy (L2–L4) + the contract phase | A/C/D | ongoing | B/C |

Estimates assume one focused engineer with AI assistance, and are **inferred, not measured** —
treat them as relative sizes, not commitments.

---

## Part 2 — The phases

### P0 · Foundations & falsification — *1–2 weeks, nothing ships*

**Goal:** make the next six months' work falsifiable before starting it.

| Deliverable | Detail |
|---|---|
| Step map | all 196 live steps + 465 beats tagged with proposed template / surface / beat kind |
| Template Contract ADR | the seven-facet interface, versioning policy, deprecation policy |
| Baseline measurements | bundle composition, TTI, step transition, stage first-paint on the reference device |
| Four decisions | reference device · identity model (`learner_uid`) · compliance regime (DPDP/GDPR-K/COPPA) · evidence floors |

**Gate:** the taxonomy maps 100% of live steps (or is revised until it does); the ADR is
approved; the four decisions are written down. **Nothing in P1 starts before this passes.**
**Risk if skipped:** you build a contract against a taxonomy that cannot express your own
content — the single most expensive failure available here.

### P1 · Template standardisation — *4–6 weeks* — **detailed in [phase-1-template-standardization.md](phase-1-template-standardization.md)**

**Goal:** three templates (`build`, `beats`, `check`) fully implemented against the contract,
rendering **today's unmodified lesson JSON** through the new shell behind a flag, with intent
required, events emitted, and one diagnostic oracle live.

**Gate (all five, measurable):**
1. All 17 live lessons render at parity through the v2 shell (interaction tests, not eyeballs).
2. `typecheck` + `build` + `validate:lessons` green; local run demonstrated.
3. A deliberately broken step (passable without its concept) is **caught by the `build` oracle
   with actionable diagnostics**, not just a red X.
4. Typed events land end-to-end for one full lesson play-through, with stable `step_uid`s.
5. Adding a hypothetical 11th template touches **no** existing template file — proving the
   registry actually decouples.

**Rollback:** the `?shell=v2` flag. The v1 path stays untouched throughout.

### P2 · Compiler + the remaining templates — *3–4 weeks*

Canonical ⇄ terse bidirectional compiler (`lessonc`), the remaining seven templates, and the
`decompile(compile(x)) ≡ x` round-trip test in CI. `validate:lessons` becomes `lessonc --check`
over the whole catalogue. One lesson authored in terse source, its compiled bundle diffed
against the v1-compiled bundle of the same lesson.

**Gate:** every live lesson compiles from both front-ends to identical payloads (modulo
documented normalisation); round-trip test green; one lesson authored terse end-to-end.

### P3 · Content service — *2–3 weeks* — **blast radius C**

Bundles content-addressed in Storage/CDN; `GET` manifest then step; client fetches instead of
importing; the static-import path stays behind a flag for one release.

**This phase is deploy-affecting**, so the release-verification protocol applies: green
`verify-release.mjs` against the Vercel preview *before* merge and against prod after. The
2026-08-08 ESM outage is the precedent for treating this as C, not B.

**Gate:** preview + prod black-box green; a lesson loads on a throttled connection inside
budget; the fallback flag demonstrably restores the old path.

### P4 · Versioning, publish, pinning, rollback — *2 weeks* — **C**

`draft → in_review → staged → published → archived`; immutable versions; `room_lesson_pins`;
audit rows; **publishing via CLI first** (the UI is P6).

**Gate:** rehearsed on staging — publish v2 of a lesson, confirm a pinned room still runs v1,
roll back by pointer, and confirm the classroom view changes in seconds. Written runbook in
`docs/`. **This is the phase that ends "content change = production deploy."** If the programme
stops anywhere, stop *after* here.

### P5 · Measurement layer — *3 weeks*

Nightly rollups per `step_uid`/`item_uid`; item statistics with confidence intervals; the
automatic flags (miskeyed item, dead distractor, abandon hotspot, too-easy/too-hard,
non-discriminating); per-facet Elo mastery; the content-health dashboard; **evidence floors
enforced in code** so nothing acts on noise.

**Gate:** the pipeline finds a *real* defect in the existing catalogue — a miskeyed item, a dead
distractor, or an abandon hotspot — that a human then confirms. If it finds nothing on 17
lessons of real classroom data, the instrumentation is wrong.

### P6 · Review console + AI draft pipeline — *4–6 weeks* — AI gate

The generation graph (plan → draft → self-critique → compile+oracles → **bounded repair**),
provenance on every artefact, the generator eval set, and the **review console** (batch by
template, risk tiers T0–T3, everything on one screen). Autonomy **L0–L1 only**: the system may
draft and suggest; a human publishes.

**Gate:** first-pass yield ≥ 60% on the eval set; ≤ 12 reviewer-minutes per lesson at T1; one
complete AI-drafted, human-reviewed lesson published; child-safety + cost eval passed.

### P7 · Adaptivity + experiments — *3–4 weeks*

Candidate pools emitted per step (supersedes D4: compiled structure, runtime selection);
classroom-level experiment assignment with overlay variants as arms; guardrail metrics; a
permanent holdout; spaced-review and transfer probes scheduled from the concept graph.

**Gate:** one experiment run end-to-end with a pre-registered hypothesis and a stopping rule;
retention probes reporting; the holdout untouched.

### P8 · Governed autonomy + the contract phase — *ongoing*

Autonomy tiers L2 → L4 earned in order, each with a change budget, blast-radius limits,
metric-triggered auto-rollback and a kill switch. **And the contract phase that most
programmes skip:** delete the v1 adapter, the `sidebarMode`/`outputInRail`/`immersiveBeats`
flags, `KNOWN_TASK_KEYS`, the per-lesson QA scripts and the static content imports; decompose
the god-files along the region seams.

**Gate:** no lesson references a v1 field; the flags are gone from the schema; god-files under
~600 lines. *Expand → migrate → contract, with contract actually delivered.*

---

## Part 3 — Critical path and what runs in parallel

```
weeks  0    2         6        10      13    15        18       24
       │P0──│P1───────│P2──────│P3────│P4───│                        Track A
                      ······································│P5────│ Track B (needs P1 events)
                                            ·······················│P6──── Track C (needs P2 compiler)
       │P0 decisions│·································· gates P6+ ···│ Track D
```

- **P5 needs only P1** (events), not P3/P4 — so measurement can start as soon as templates emit
  events, in parallel with the content service. Do this: it is the fastest route to knowing
  whether the content works.
- **P6 needs P2** (a compiler to generate into) and **P4** (a publish gate to hold the output).
- **P7 needs P5** (you cannot adapt on mastery you cannot measure).
- **P3 and P4 are the operational payoff**; P1 and P2 are the architecture that makes them worth
  having.

## Part 4 — Stop conditions

Written now, while nobody is invested:

1. **P0 falsification fails badly** — if >15% of live steps do not map to any template, stop and
   redesign the taxonomy. Do not "add a template for that".
2. **P1 parity cannot be reached in 8 weeks** — the adapter is fighting the god-files. Stop,
   descope to one template family, reassess.
3. **P5 finds nothing** on real classroom data — the event contract is wrong; fix it before
   building P6/P7 on top.
4. **First-pass yield stalls below ~40%** in P6 — AI authoring is not ready for this content
   type; keep the platform, drop the factory, author by hand with templates. *The template work
   still pays for itself.*
5. **Any classroom incident traced to v2** — halt forward work, fix, add the regression to the
   oracle suite, then resume. Production is sacred.

## Part 5 — Who is needed

| Phase | Engineering | Content | Other |
|---|---|---|---|
| P0 | 1 (measurement, ADR) | 1 (the step map — this is content expertise, not code) | decision-maker for the four calls |
| **P0.5** | 1 (vitest + playwright installed, wired into `ci.yml`) | — | — |
| **P1a** | 1–2 | 0.25 (fixture review) | — |
| **P1b** | — | **2.0 — two authors + one hand-authored control** (the ten-lesson pilot) | **0.5 art** (style-bible schema, one character record) |
| **P1.5** | 1 (maze-engine extraction) | — | — |
| P2 | 1–2 | 0.5 (first lesson through the generated forms — *the terse-format row is struck; that format is cut*) | — |
| P3–P4 | 1 + review | — | someone to rehearse rollback |
| P5 | 1 (data) | 0.25 (confirm the flags are real) | — |
| P6 | 1–2 | **1–2 reviewers** (the actual bottleneck) | AI/safety review |
| P7–P8 | 1 | 0.5 | governance owner for autonomy tiers |

## Part 6 — Risk register (top six)

| Risk | Signal it is happening | Mitigation |
|---|---|---|
| The adapter becomes permanent, leaving two systems forever | P8 keeps slipping; new content still uses v1 fields | P8 is a *scheduled deliverable with a gate*, not a cleanup wish; new content is contract-only from P1 exit |
| Template churn after freeze | template schemas change weekly during P2 | contract frozen in P0; template *schemas* may add optional fields (minor), breaking changes require a new major + per-lesson pinning |
| Recompile-the-world | a template bump means rebuilding the whole catalogue and re-running oracles (*the "1,000" is an unsigned target — contract line 8; the pilot sets the real ramp*) | dependency graph + content-hash caching + per-lesson template pinning + a 20-lesson canary (design/08 §12) |
| Review becomes the bottleneck | P6 output rate ≈ one human editor's rate | risk tiers, batch-by-template, reviewer-effort telemetry from day one |
| Engagement metrics quietly become the objective | dashboards show completion, never retention | promotion policy requires retention-neutral-or-better; probes ship in P7 |
| Compliance discovered late | consent questions surface during P6 | the regime is one of P0's four decisions, before any child-data schema is written |

## Part 7 — The six numbers that manage this programme

Unchanged from [design/08](../design/08-ai-native-and-learning-loop.md) §13, repeated because a
plan without a scoreboard drifts:

1. **First-pass yield** — % of generated steps passing all gates with zero human edits.
2. **Reviewer minutes per published lesson** — the factory's real capacity.
3. **Oracle catch rate** — defects caught in CI ÷ defects found in classrooms.
4. **Content health** — % of live lessons with no open flag.
5. **Retention on review probes** — the north star; engagement is a guardrail only.
6. **Insight → shipped fix** cycle time — today a deploy; target an experiment.

Baseline all six at the end of P5. Before then, only #3 is measurable — and it is the one that
justifies P1.
