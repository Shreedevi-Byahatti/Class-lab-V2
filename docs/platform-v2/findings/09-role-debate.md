# 09 — The seven-role debate: positions, conflicts, and what it changed

**Run:** 2026-08-20 → 2026-08-21. **Method:** 13 agents — 4 internet-enabled research scans, 7 role
experts filing independent positions (explicitly forbidden from seeking consensus), 1 debate chair mapping
mutually-exclusive conflicts. The adjudication agent stalled twice on an oversized prompt, so the verdicts in
[../plan/UNIFIED-APPROACH.md](../plan/UNIFIED-APPROACH.md) were written in-session from this material.
**Cost:** ~2.1M subagent tokens, 436 tool calls, ~4.3 h wall-clock.

The seven roles: Solution Architect · Product Manager · Head of Content · Narrative Designer ·
Creative Art Director · QA/Quality Lead · Learning Scientist. Each read the eleven design documents *and the
repository*, which is why this file contains facts the design documents did not.

---

## 1. What the debate found in the code that the design docs got wrong

Every row below was **re-verified by me** after the agents reported it. These are the findings that changed
the plan, not opinions about it.

| Finding | Verified value | What it invalidates |
|---|---|---|
| **Lesson JSON is already per-lesson code-split** | dynamic `import()` at `TopNav.tsx:51`, `PeekPanel.tsx:114`; ~15 KB gz per lesson | the "42–49 MB shipped to children" framing. That figure is *build output*, not transfer. The deploy-coupling argument survives untouched; the child-device argument does not. |
| **Answers ship to the browser today** | **17 of 22** lesson files carry answer-bearing keys | the template contract has no public/private projection. A CDN move turns a buried JS chunk into a stable, cacheable, content-addressed URL. |
| **No renderer test infrastructure exists** | `client/package.json`: no vitest, no playwright, no @testing-library | P1's exit gate was specified on a harness that does not exist. |
| **Tokens cannot re-skin the renderers** | **68** CSS custom properties vs **3,184** hex literals in `client/src` | design/05's "contextual token map" per subject/age band. |
| **Art weight** | **831** images, **121** over 400 KB, `client/public` = **228 MB** | the asset gate that "already exists" reports green while breaching its own budget. |
| **`facets` cannot be mandatory** | **228** concepts registered, facet coverage for **11** | the Intent block's required-field list. A maths author has nothing correct to choose. |
| **Item statistics cannot pool per-lesson** | **110** check items across 17 live lessons | an n≥200-per-item floor is unreachable for years without pooling. |
| **Asset reuse is not 5× (agent-measured)** | measured reuse factor **1.21×** | the ~4,000-assets-for-1,000-lessons cost model, which needs 5.0×. |
| **Student-route JS is the real perf prize (agent-measured)** | ~451 KB gz single chunk carrying all 13 stages + ConceptBeats | P3's performance justification; the work belongs in P1. |

## 2. The ten agreements — settled, not to be relitigated

1. **P4 (immutable bundles + per-room pointer + rollback by flip) is the highest-value primitive in the
   programme.** Every role endorsed it. Its business case is deploy-decoupling and reversibility, *not*
   performance.
2. **Regions and surfaces declared per step** is the single best change in the proposal. Six of seven roles
   named it unprompted; nobody contested it.
3. **P0's one-week falsification must be staffed by content expertise**, not quietly reassigned to an
   engineer — the interesting failures are "this is a `check` in shape but a `teach` in intent".
4. **Discriminated-union Step/Beat with `.strict()`**, and past incidents encoded as schema constraints rather
   than review conventions, is the highest value-per-line change in the document set.
5. **One implementation of every surface's rules.** No oracle, script or CI harness may carry its own copy of
   the semantics; a surface with no extracted model registers `simulate: "unsupported"` and its lessons are
   labelled *unproven* rather than counted as proven.
6. **Only fields a compiler or oracle can verify may be mandatory.** `concept`, `level` and
   `proof`/`forcing_condition` stay required; `misconception` becomes optional-with-provenance
   (`authored_hypothesis | observed_pattern | interview_confirmed`); `facets` becomes mandatory per concept
   only once that concept's facet taxonomy ships.
7. **Per-facet Elo and every per-child mastery number are struck for now.** Ship first-attempt-only,
   `revealed`-excluded item statistics — proportion correct with a Wilson interval, point-biserial, exposure
   count, per-distractor rates — with a per-template chance floor and display hard-gated on N.
8. **The terse authoring format, the decompiler and the round-trip gate are cut.** The compiler is one-way,
   hermetic and per-lesson: no global queries, no cross-lesson inference, registry and narration resolved by
   value-copy so a registry edit is an explicit recompile of named lessons.
9. **The programme's headline numbers are unfounded** and must be re-derived from a measured 10-lesson pilot
   (2 authors, 1 hand-authored control) before appearing in any plan, gate or budget. Throughput is stated in
   authored artefacts and wall-clock hours, never in lines.
10. **The performance case is misattributed and must be rewritten.** Lazy stage loading, `manualChunks` and a
    CI size budget on the student route move into P1 as a gate; the child-device transfer argument is deleted
    from P3's justification.

## 3. The seven conflicts

Ranked by the chair as decisive (C1–C6) and significant (C7). Full verdicts in
[../plan/UNIFIED-APPROACH.md](../plan/UNIFIED-APPROACH.md).

| # | Conflict | The axis underneath |
|---|---|---|
| **C1** | Who holds the publish trigger once publish ≠ deploy | mean-time-to-repair vs per-lesson human sign-off |
| **C2** | The template contract's weight — every role's non-negotiable is another mandatory facet | a thin growable contract vs a thick provably-safe one |
| **C3** | A fix to a shared base: propagate, never touch published, or force past the pin | fragment leverage vs immutability vs platform override |
| **C4** | Check items: world-anchored for the child, or shared and comparable for the statistics | concreteness per episode vs accumulable evidence per item |
| **C5** | What the first ship contains: today's content on a CDN, or nothing until the gates are green | value in weeks vs nothing served until provably safe |
| **C6** | P1's capacity and what "P1 exited" means | correctness depth vs authoring/art tooling vs a throughput gate |
| **C7** | Does compliance gate P1's event emission, or only P5's per-child use | who may instrument before a lawyer answers |

### The strongest single argument on each side

- **C1 · QA/PM:** "Pointer rollback with nobody on the other end is not a safety feature — it is a faster way
  to break a class." **Craft:** "Every named AI-content failure in education had a nominal human reviewer and
  was caught by outsiders after children saw it. Reviewers catch surface errors ~82% of the time and
  conceptual violations ~31%."
- **C2 · PM/Content:** "Perseus registers ~31 widgets after 13 years, Code.org exposes ~27 level types, and
  QTI specified 16 item types and failed on precisely this." **The five:** "A facet that is not in the
  contract is a facet nobody owns."
- **C3 · PM/craft:** "Duolingo built ~100 courses in 12 years, then 148 more in about one year, and the named
  mechanism is shared content." **Content:** "Authors copy-paste boards rather than risk breaking a
  neighbour, which kills the reuse thesis from the inside and is undetectable."
- **C4 · Narrative:** "57 of 72 check items across the 9 live Tiny lessons name a character or object from
  that episode's world, and the generic-stem items are the weakest in the set." **Data:** "Below ~200
  responses per item, proportion correct, Elo and IRT are all equally unreliable."
- **C5 · PM:** "P1's own exit gate is parity — six weeks whose success criterion is that nothing looks
  different." **Architect:** "A contract whose stated purpose is to make failures unrepresentable is one
  facet short of its own goal, and P3 relocates the leak rather than closing it."
- **C6 · Architect/QA:** "MazeStage interleaves game rules with `setState`, `await sleep(STEP_MS)` and an
  asteroid on its own wall clock." **Craft:** "'board painter' appears exactly once in the whole folder and in
  no phase table, gate or staffing row."
- **C7 · QA:** "s.9(3) reads as a flat prohibition that consent does not cure." **The rest:** "Identity today
  is the tuple (projectId, taskId, beatIndex) and the option is an array index — inserting one beat re-keys
  every item after it."

## 4. What each role put on the table

Every role was required to name a concession that costs them something real. These are the trades the unified
approach spends.

| Role | Non-negotiables (mechanisms, not values) | Conceded |
|---|---|---|
| **Solution Architect** | one `simulate()` per surface consumed by both runtime and oracles · mandatory `publicProjection` + CI grep of the student bundle · reversibility proven per (room, lesson, variant) with `hotfix_min_version` | the terse format, decompiler and round-trip test · god-file decomposition as a prerequisite · full-catalogue parity |
| **Product Manager** | something a paying school can observe in 6 weeks (rollback without deploy **or** student route < 400 KB gz) · no engineering week on per-child mastery before a DPDP position + 30 published lessons · every post-P0 phase carries a customer-observable exit criterion | hand-authoring 20 more lessons this quarter and banking the revenue · the objection to the P1 telemetry rider · the objection to Intent existing |
| **Head of Content** | `$ref` pins to `id@rev`, resolved revisions recorded, editing a fragment can never alter a published lesson · all throughput numbers set by a measured 10-lesson pilot · no mandatory field without a verifying gate | the terse format for 12 months · **any new step template for 12 months** · the 1,000-lesson headline itself |
| **Narrative Designer** | world-anchoring lint in the compiler · `beat.role` required + a pacing oracle per archetype · a named narrative reviewer plays every lesson before publish, with a veto | `debug`/`create` as distinct templates · branching narrative for the whole programme · per-episode bespoke art direction |
| **Creative Art Director** | an `on_model` oracle in `prove` that fails the build · named art slots + overlay slot-rebinding + per-lesson narrative-asset budget · alt text and provenance required before an asset enters a bundle | the 2 MB painterly panels on the lessons that currently sell the product · per-lesson bespoke art direction · decorative motion on low-end profiles |
| **QA Lead** | one engine one model, re-implementation fails CI · a blocking WebKit+Chromium gate on the three regressions already paid for · a rehearsed content-incident drill before P4 exits | the 100% parity gate · oracle coverage on all 13 surfaces in P1 · the objection to the estimator, in exchange for the actuation gate |
| **Learning Scientist** | `item_uid`/`option_id` are authored literals, never derived · every displayed statistic first-attempt-only, chance-floor-declared, N-gated · no per-learner estimate or per-child experiment arm before a written DPDP position + holdout validation | per-facet Elo, BKT, IRT and the parent-facing mastery report · the mandatory `misconception` field · transfer probes as a promotion objective (guardrail only) |

## 5. Where the external research changed a position

The research phase ran four internet-enabled scans. The findings that actually moved the debate:

- **Template-count precedent.** Khan Academy's Perseus registers ~31 widgets after 13 years; Code.org exposes
  ~27 level types; QTI specified 16 item types and failed at exactly this boundary. This is what turned "ten
  templates, frozen" into "ten step templates + an open widget tier + a declared `custom` template".
- **Shared-content precedent.** Duolingo's course count went ~100 in 12 years → +148 in about one year, on
  shared base content rather than AI alone — the strongest argument for overlays over forks.
- **Reviewer accuracy.** Human reviewers catch surface errors ~82% of the time and conceptual violations
  ~31%, which is why batching by template cannot be the *only* review mode: nobody in a batched pipeline ever
  experiences a lesson the way a child does.
- **The reusability paradox** (Wiley): internal context correlates with efficacy and inversely with the number
  of aggregations an object fits — the theoretical core of C4, and the reason a half-measure yields items that
  are neither effective nor reusable.
- **Item-statistics floors.** Below ~200 responses per item, proportion correct, Elo and IRT are all equally
  unreliable — which killed per-facet Elo on a 110-item catalogue.
- **DPDP s.9(3).** Reads as a flat prohibition on behavioural monitoring of children that consent does not
  cure; whether a SaaS vendor inherits the educational-institution relief is a lawyer's answer, not an
  architect's.
