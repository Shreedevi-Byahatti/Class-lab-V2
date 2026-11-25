# The adjudicated approach — 7 verdicts, not yet signed

> **STATUS: NOT YET SIGNABLE.** An independent red team found **5 of 21 non-negotiables met**, 12 partial,
> 4 unmet — see [../findings/10-red-team.md](../findings/10-red-team.md) and the punch list in
> [§Outstanding](#outstanding-before-this-is-signable) below. **No role has signed this.** The adjudication
> agent stalled twice, so these verdicts were written in-session from the debate material and have not been
> returned to the seven positions they resolve. Treat the verdicts as a proposal with a known defect list,
> not as consent.

**Supersedes:** the parts of `design/`, `plan/ROLLOUT.md` **and `plan/phase-1-template-standardization.md`**
it contradicts — the last one matters most, because it is what P1a implementers build from and it currently
has zero mentions of `publicProjection`, `beat.role`, chance floors, `on_model` or `skeleton_uid`.
**Date:** 2026-08-21. **Basis:** [../findings/09-role-debate.md](../findings/09-role-debate.md) — ten settled
agreements, seven conflicts, twenty-one non-negotiables, twenty-one concessions.

---

## The approach in one paragraph

**Build the smallest content platform that makes a bad lesson reversible, a good lesson cheap, and a claim
about learning honest — and prove each one with a gate before moving on.** Concretely: freeze a *thin*
template contract whose heavy obligations live at the tier that can carry them once (surface, archetype,
compiler, asset pipeline — not per template); ship the student-route performance win and the answer-projection
fix first because they are measurable in weeks and need no new content path; make publishing a pointer flip
with a named human on the other end; keep every fragment reference pinned so no author can silently change a
colleague's published lesson; measure items, never children, until a lawyer has answered; and re-derive every
throughput number from a ten-lesson pilot before it enters a budget. **What we are explicitly not building:**
a second authoring syntax, per-child mastery estimates, adaptive item selection, experiment arms, branching
narrative, or a template #11 — for twelve months.

## What everyone already agrees on

Ten items are settled and must not be relitigated; they are listed in
[findings/09 §2](../findings/09-role-debate.md). The load-bearing four: **pointer rollback is the highest-value
primitive in the programme**; **regions and surfaces declared per step** is the best change in the design;
**only fields a compiler or oracle can verify may be mandatory**; and **one implementation of every surface's
rules**, with any unextracted surface registered `unsupported` and its lessons labelled *unproven* rather than
counted as proven.

---

## The decisions

### C1 · The publish trigger — split rollback, exposure, and authoring

**Verdict.** Three operations, not one.

| Operation | Who may do it | Latency target | Review |
|---|---|---|---|
| **Roll back** a room to any previously-signed bundle | on-call content ops, no PR | ≤ 10 min | none — the version was already signed |
| **Mask a step** inside a signed bundle (skip it for a room) | on-call content ops | ≤ 10 min | none at the time; auto-expires in 72 h and opens a mandatory review ticket |
| **Roll forward** a new bundle | publisher only | no target | full sign-off: narrative reviewer plays it end to end, plus art and pedagogy review |

**Who concedes.** QA and PM give up roll-forward speed: there is no path that puts *new* content in front of
a child inside ten minutes, ever. **What they get instead:** step-masking, which fixes the 10:04-on-a-Tuesday
case without authoring anything — a broken step disappears rather than being hot-patched. **Craft concedes**
that a room can be altered (a step hidden) without a narrative reviewer in the loop. **What they get:**
masking cannot change a single child-facing string, and every mask expires into a review.

**Guardrail.** The publish gate refuses any bundle lacking a narrative sign-off row. Masks are rows with a
72-hour TTL, an owner and an auto-created ticket; a mask still open at expiry escalates. A game-day drill runs
twice on staging before P4 exits, once by someone who did not author the break.

### C2 · Contract weight — the facets were assigned to the wrong tier

**Verdict.** Both sides were right, and the conflict dissolves once each obligation moves to the tier that can
implement it **once**. The template contract gets thinner; nobody's guarantee is dropped.

| Tier | Count | Carries |
|---|---|---|
| **Step template** (hand-written) | 10 | `schema` (.strict) · `intent` requirements · `regions` · lazy `renderer` · `publicProjection` · ≥2 fixtures · declared chance floor + response-time floor (one line each) |
| **Step template** (generated, zero cost) | — | authoring form · docs · event declarations |
| **Surface** | 13 | `simulate()` — one rules engine consumed by the runtime *and* every oracle |
| **Archetype** | 6 | pacing oracle (`beat.role` sequence), episode-level structure |
| **Compiler `lint`** | 1 | world-lexicon lint · reading-level oracle · caption/nav constraints |
| **Asset pipeline** | 1 | `on_model` oracle · palette/grid/safe-zone/text-in-art checks · provenance + alt-text gate |
| **Widget tier** | open | stays cheap and unfrozen — this is where the tail goes |

So registering template #11 costs a schema, a renderer, a projection and two fixtures. Not a simulator, not a
palette validator, not a lint rule.

**Who concedes.** The five roles who demanded per-template facets give up *ownership at the template level* —
their guarantee is now enforced somewhere they do not control. **What they get:** it is enforced for **all**
templates including future ones, instead of ten times by hand and never for #11. **PM and Content concede**
the widget tier is not free either (each widget still needs schema + fixtures) and that the ten-template
freeze holds for 12 months. **What they get:** a declared `custom` step template shipping in P1, carrying
full obligations, as the legal home for the 14% tail — so the tail is never forced into a template-shaped lie.

**Guardrail.** A CI check fails any template registration that contains a simulator, a colour/palette check,
or a lint rule — re-implementation at the wrong tier is a build error, not a review note. The second check —
"no oracle defines its own move or scoring table" — **cannot ship as a blanket rule**, because `ci.yml:45-49`
already runs three such scripts as required gates. It ships as an **enumerated allowlist with expiry**: the
six known simulators (`nest-check`, `maze-check`, `maze-playtest`, `shootout-playtest`, `archery-playtest`,
`archery-duel-proof`) are listed with a per-file owner and a dated exemption; a *new* file matching the
pattern fails immediately, and an exemption that outlives its date fails too.

### C3 · Shared-base fixes — pinned by default, propagation as a workflow, hotfix as a narrow exception

**Verdict.** `$ref` resolves to `id@rev`, always. Editing a fragment can never mutate a published lesson.
Propagation is a *tool*, not an invariant: it produces the affected-lessons list, a semantic diff per lesson,
and a per-lesson opt-in recompile. Separately, a narrowly-defined **correctness hotfix** may cross a room's
pin — restricted to three classes (a wrong answer key, a child-safety issue, an unsolvable board), requiring
two-person authorisation and always notifying the lesson's owner.

**Who concedes.** PM, Narrative and Art give up implicit inheritance — the thing that made overlays feel
free. **What they get:** overlays still rebind *art slots* and *copy* without touching the base, which is
where they wanted leverage; and the propagation tool makes a base fix a one-click-per-lesson operation rather
than a manual hunt. **Content concedes** that the platform can override a pin at all. **What they get:** the
override cannot fire for anything except the three declared correctness classes, and never silently.

**Guardrail.** The schema requires `id@rev`; a floating `$ref` fails the build. Every emitted bundle records
its resolved revisions. `hotfix_min_version`, `pinned_at` and a max-staleness alarm ship in the **first** pin
migration, not a later one. Hotfix invocations page and log with the authorising pair.

### C4 · Check items — the skeleton is the unit of measurement, the binding is the unit of authoring

**Verdict.** Mint **two** identifiers. `item_uid` identifies this lesson's bound instance; `skeleton_uid`
identifies the shared stem-plus-distractor structure. Statistics pool at the **skeleton**, and report at the
**item** only when that item clears its own N. World-binding is legal precisely because it is *mechanical*:
the compiler diffs an item against its skeleton and accepts only substitutions drawn from the lesson's
declared world lexicon. A diff touching anything else reclassifies the item as `content` and un-pools it
automatically.

This turns the two non-negotiables from mutually exclusive into mutually supporting: the narrative lint is
what *guarantees* the binding is mechanical, and mechanical binding is what makes pooling psychometrically
valid.

**Who concedes.** Narrative and Content accept that world-anchoring is confined to substituting declared
lexicon tokens — the stem's structure is shared, so an item cannot be freely rewritten per episode. **What
they get:** the anchoring lint they asked for, failing the build on a generic `build` or `check` step, and
items that still say "the crumb trail is 6 steps tall". **The data lead concedes** the per-item n≥200 floor as
the primary unit — pooling happens one level up. **What they get:** a pool that can actually reach 200, which
is the only version of the flag layer that ever fires.

**Guardrail.** `item_uid` and `option_id` are **authored literals**, never derived from position or content
hash. A CI fixture reorders options, edits a caption and inserts a beat above, and asserts every uid is
byte-identical. The lexicon-substitution diff is machine-checked; unverified provenance cannot be aggregated.

### C5 · The first ship — take PM's second clause

**Verdict.** PM's non-negotiable offers two ways to satisfy it: rollback without a deploy, **or** the student
route measured under 400 KB gzipped. Take the second. It is customer-observable, needs no content-serving
path, and therefore triggers neither the projection blocker nor the asset blocker.

Measured on a real build today:

| Chunk | Raw | Gzipped |
|---|---|---|
| `ProjectWorkspacePage` (all 13 stages + ConceptBeats) | 1,586 KB | **442 KB** |
| `blocks` (Blockly) | 696 KB | 182 KB |
| `index` (entry) | 595 KB | 172 KB |
| each lesson, already its own chunk | 27–48 KB | **8–14 KB** |

Lazy-loading stages, splitting Blockly behind the `canvas` surface and adding a CI size budget is a **weeks-1–6
deliverable with a measurable target**, and it is the single change a school notices on a classroom tablet.
Content-serving from a CDN comes later and only behind two gates: `publicProjection` green on all 17 lessons,
and an asset gate that actually bites.

**Who concedes.** PM gives up "today's content on a CDN in four weeks" — the fastest route to
publish-≠-deploy. **What they get:** a dated, measurable, customer-observable win in the same window, and
teacher-preview pointer publishing (authenticated audience, no leak surface) can proceed in parallel.
**Architect and Art concede** nothing — both blockers are respected.

**Guardrail.** A CI size budget on the student route that fails the build over 400 KB gz. A CI grep of the
emitted student bundle for `solutionBlocks`/`intendedSolution`/`teacherKey`/answer keys. Prod sourcemaps
flipped to hidden in the same PR. No student-facing bundle leaves the repo until both are green.

### C6 · P1 capacity — two lanes, and a different exit gate

**Verdict.** The three claims cannot share one 4–6 week window, so P1 splits and its gate changes.

**P1a — engineering (6 weeks).** Registry, `LessonShell`, regions, the v1→regions adapter, the `beats` and
`check` templates, `publicProjection` + CI grep, lazy stages + `manualChunks` + the size budget, minted
`item_uid`/`option_id`, typed event declarations. **`build` and the `mazeSim` extraction move to P1.5** — the
architect's own proposal, because extracting a deterministic rules engine out of `setState` +
`await sleep(STEP_MS)` is a phase, not a week.

**P1b — content and art (parallel, needs staffing the plan does not currently have: content 1.0 FTE, art 0.5
FTE).** The ten-lesson pilot on the *current* schema that measures the disputed numbers; the style-bible
schema plus one character identity record; the world lexicon for the Tiny cast.

**P1 exit gate — five items, none of them "parity across 17 lessons":**
1. Scripted parity on `maze` + `teach` — **134 of 196 steps (68%)**, which is **82% of the 163 steps that
   declare a `stageType`**. The tail's risk is written down and owned. Note the third bucket the earlier draft
   lost: **33 steps declare no `stageType` at all** (the editor/page steps in `planner-blocks` and
   `hero-comic-studio`). They sit outside the 13-surface enumeration, so an `editor`/`page` surface is
   registered `simulate: "unsupported"` in P1 and its lessons are labelled *unproven*, rather than being
   silently uncounted.
2. Student route measured **< 400 KB gz** in `client/dist/assets`.
3. `publicProjection` CI grep green on all 17 lessons.
4. Typed events flowing with authored `item_uid`/`option_id`, proven by the reorder/edit/insert fixture.
5. The pilot's four numbers exist on one page: author-hours, authored-artefact counts, human-edit distance,
   reviewer minutes split copy/pedagogy/art.

**Who concedes.** PM gives up the author-hours gate *in P1* — the board painter does not exist yet, so lesson
#18 cannot be faster. **What they get:** it becomes **P2's** exit gate, and P2 does not exit unless authoring
lesson #18 is measurably faster in author-hours than hand-JSON. **QA gives up** full-catalogue parity and
oracle coverage beyond maze+teach. **What they get:** the WebKit+Chromium gate on the three regressions this
product has already paid for, and the unproven tail labelled as such in the catalogue. **Craft gives up**
tooling in P1a. **What they get:** P1b staffed and dated rather than implied.

**Guardrail.** P1 cannot exit without the pilot page. **ROLLOUT Part 5 has been amended** (P0.5 added; P1
content raised to 2.0 — the debate specified *two authors plus one hand-authored control* — and art to 0.5;
P2's "first terse lesson" row struck since that format is cut). If those FTEs are not funded, P1b slips
**explicitly and visibly**, not silently. *(Earlier drafts of this document asserted the amendment before it
was made; that is what the red team caught.)*

### C7 · Compliance — split by identity, not by phase

**Verdict.** Two tracks with a hard line between them.

- **Track A ships in P1:** aggregate telemetry keyed to `step_uid` / `item_uid` / `skeleton_uid`, and
  **introducing no *new* persistent learner identifier**, plus a migration that re-keys the existing
  `student_events` rows where `type = 'quiz_answer'` (the bridge is stored option-label text and it decays
  with ordinary copy edits — a now-or-never recovery).
  **Correction, and it matters:** ClassLab *already* stores persistent learner identifiers — `students.token`
  (128-bit, permanent, unique), `student_events.student_id`, `student_progress.student_id`. So Track A cannot
  be identifier-free, and the re-keyed rows are keyed to a persistent learner by construction. Track A's real
  boundary is therefore: **no new identifier, no new cross-session linkage, no per-child derived measure.**
- **A named remediation item, not a silence:** the existing per-child event collection predates this
  programme and sits under the same s.9(3) reading the debate raised. It gets an owner and a decision in P0
  alongside the DPDP position — retain, minimise, or purge.
- **Track B is blocked** until a written DPDP position naming ClassLab's lawful basis exists, authored by a
  named owner **outside engineering**, with a date: any persistent `learner_uid`, any cross-session linkage,
  any per-child estimate, any experiment arm.

**Who concedes.** QA gives up "no new event types at all" — Track A ships first. **What they get:** a
machine-enforced boundary rather than a promise, and the DPDP position as a P0 deliverable with a named
non-engineering owner. **The data lead and PM concede** that Track B has no date until that document lands.

**Guardrail.** A CI check fails if any Track A event payload or table column contains a persistent learner
identifier. The per-learner code path must not exist in the repo at P5 exit. P7 cannot start without the
document.

---

## The unified architecture

```
AUTHORING                        COMPILE (one-way, hermetic, per-lesson)              SERVE
canonical form only              resolve  $ref -> id@rev, value-copy registry         teacher-preview: now
one JSON Schema per template      validate .strict() + intent (verifiable fields)     student: after
generated forms                   lint    world lexicon · reading level · captions      projection + asset
duplicate-and-retarget            prove   surface simulate() · on_model · pacing        gates are green
                                  emit    student bundle | teacher bundle (split)     immutable, hashed
                                          + resolved revisions + both uids            pointer per room
```

- **Ten step templates, thin.** Widget tier open. `custom` template as the tail's legal home. Frozen 12 months.
- **Regions + surfaces per step** replacing the flag product. One definition of "surface" only — the
  *region-filling kind* (`beats` · `stage` · `canvas` · `editor` · `output` · `page` · `none`), of which
  `stage` fans out to the 13 stage types. Each stage owns one `simulate()`; `editor`/`page` register
  `unsupported` until one exists.
- **Intent, verifiable only:** `concept`, `level`, `proof`/`forcing_condition` required; `misconception`
  optional-with-provenance; `facets` required per concept only once that concept's facets ship (today: 11 of
  228 concepts).
- **Two ids per item** (`item_uid` bound, `skeleton_uid` shared), both authored literals.
- **Two bundles per lesson**: student (answers stripped, CI-verified) and authenticated teacher/grader.
- **No terse format, no decompiler, no round-trip gate** — for at least 12 months.
- **Measurement:** first-attempt-only, `revealed`-excluded item statistics with Wilson intervals, declared
  chance floors, N-gated display. No mastery. No adaptivity. No arms.

## How each role wins

**Solution Architect** — one `simulate()` per surface with re-implementation failing CI; `publicProjection`
mandatory and gating any student bundle; reversibility proven per (room, lesson, variant) with
`hotfix_min_version` in the first migration. Paid for with the terse format and full-catalogue parity.

**Product Manager** — a dated, measurable, customer-observable win in six weeks (student route < 400 KB gz);
zero engineering weeks spent on mastery, adaptivity or arms until a lawyer and 30 lessons exist; and P2 gated
on lesson #18 being *cheaper*. Paid for with the CDN-first sequencing.

**Head of Content** — pinned `id@rev` so nobody can change a published lesson under them; every disputed
number re-derived from a pilot before it enters a budget; no mandatory field without a verifying gate. Paid
for with the terse format and a 12-month template freeze.

**Narrative Designer** — the world-lexicon lint failing the build; `beat.role` required with a pacing oracle
at the archetype tier; a named narrative reviewer with a recorded veto on every roll-forward. Paid for with
`debug`/`create` collapsing into `build`, branching narrative, and bespoke per-episode art.

**Creative Art Director** — an `on_model` oracle in `prove` that fails the build; named art slots with overlay
rebinding; alt text and provenance required before an asset enters a bundle, enforced from the asset table.
Paid for with the 2 MB painterly panels and per-lesson art direction.

**QA Lead** — one engine one model; a blocking WebKit + Chromium gate on the three regressions already paid
for; a rehearsed incident drill before P4 exits and before any autonomy above L1. Paid for with 100% parity
and 13-surface oracle coverage.

**Learning Scientist** — authored-literal ids proven by fixture; every displayed statistic first-attempt-only,
chance-floor-declared and N-gated; no per-learner estimate or per-child arm before a written DPDP position and
holdout validation. Paid for with Elo, the parent-facing mastery report, and mandatory `misconception`.

## The revised sequence

| Phase | What changed |
|---|---|
| **P0** (1–2 wk) | + name the DPDP owner (non-engineering) and get the position started · + staff the step map with content, not engineering |
| **P1a** (6 wk) | registry · shell · regions · adapter · `beats` + `check` · **projection + CI grep** · **lazy stages + manualChunks + 400 KB budget** · minted ids · event declarations (Track A) |
| **P1b** (parallel) | **ten-lesson pilot** · style-bible schema + one character record · world lexicon — *needs content 1.0 + art 0.5 FTE* |
| **P1.5** (new) | `mazeSim` extraction as its own gated phase, then the `build` template |
| **P2** | compiler (one-way) · remaining templates · **board painter + beat editor** · exit gate: lesson #18 measurably cheaper |
| **P3** | student bundles to CDN — **only after** projection + asset gates bite |
| **P4** | versioning, pinning, rollback, masking, hotfix path · **incident drill ×2** before exit |
| **P5** | item + cohort statistics only. No per-learner code path in the repo at exit. |
| **P6** | review console + AI drafts — **two review lanes**: batched-by-template for steps, whole-episode play-through for lessons |
| **P7** | blocked until the DPDP document exists |
| **P8** | unchanged: governed autonomy + the contract phase |

## What we are deliberately not doing yet

| Not doing | The trigger that changes it |
|---|---|
| A terse authoring format | 12 months, *and* the pilot shows canonical-plus-forms is the bottleneck |
| Template #11 | 12 months, *and* the `custom` template has been used ≥5 times for the same shape |
| Per-child mastery, adaptive selection, experiment arms | the DPDP position exists **and** one grade-subject has ≥30 published lessons |
| Branching narrative | not this programme |
| Oracles on the 11 tail surfaces | after `mazeSim` proves the extraction pattern once |
| Full-catalogue interaction parity | when a deterministic play-through harness exists as its own funded thing |

## How we will know this was the right call

| Signal | Threshold | By |
|---|---|---|
| Student-route cold JS | < 400 KB gz (from 442 today, plus 182 Blockly + 172 entry off the critical path) | P1 exit |
| Answer leakage | 0 hits in the emitted student bundle across all 17 lessons | P1 exit |
| Authoring cost | lesson #18 measurably fewer author-hours than hand-JSON | P2 exit |
| Time-to-rollback | ≤ 10 min, rehearsed twice on staging, once by a non-author | P4 exit |
| Oracle honesty | every unproven surface labelled in the catalogue; oracle-catch-rate denominator includes the gap | P1 exit, standing |
| Statistical honesty | zero numbers displayed below their N floor; `too-hard` demonstrably fireable | P5 exit |

## Outstanding before this is signable

The red team's punch list, in the order I would clear it. None is a redesign; all are missing mechanisms.

| # | Fix | For |
|---|---|---|
| 1 | **P0.5 — test harness** as its own phase with an FTE: vitest + playwright (WebKit + Chromium) installed and wired into `ci.yml`. Nine mechanisms in this document need a runner that does not exist. | all roles |
| 2 | Enumerate the three browser checks by name in CI's required set: a Blockly drag lands on target · a maze sprite paints non-blank pixels · teaching motion still animates with `prefers-reduced-motion` ON. | QA #17 |
| 3 | A **field → verifying gate → phase** table for every mandatory Intent field. Any field without a row ships optional. | content #9 |
| 4 | Add `art_slots` to the step-template tier and a numeric **per-lesson narrative-asset budget** as a named compile oracle; add canvas-dimension and perceptual-distance-from-reference checks to `on_model`; wire `check-assets.mjs` into `ci.yml` **now**. | art #13/#14/#15 |
| 5 | `variant_id` in the **first** pin migration beside `hotfix_min_version`, and a written, executed down-migration pasted into the P4 exit record. | architect #3 |
| 6 | `beat.role` into the phase-1 beat schema; **enumerate** the six archetypes; put "6 pacing oracles, failing the build" in a phase row. | narrative #11 |
| 7 | Add `bundle_hash`, `step_uid`, `template@version` columns to `bug_reports` in the P4 migration, and record **time-to-detect** in the drill, not only time-to-rollback. | QA #18 |
| 8 | A seeded **9-response fixture** that renders "insufficient evidence" in the review console and every teacher/parent view. | LS #20 |
| 9 | Reword "no per-learner code path in the repo" to "no per-learner **estimate or arm-assignment** path", scoped to new code, with a CI symbol grep — the blanket claim is already false (`student_progress`, `roomPresence.ts`, `rooms.routes.ts:452`). | LS #21 |
| 10 | Masks expire **on read** (TTL evaluated at bundle resolution), so C1 and C3 need no cron on a single serverless function. | S6 |
| 11 | Name the on-call human and the hours in P4, or restate as "≤10 min during school hours, best-effort otherwise". | S7 |
| 12 | Give P1.5, P4, P5 and P6 one customer-observable exit criterion each; record PM #6's P1 author-hours clause as **withdrawn**, not met. | PM #6 |
| 13 | Strike or annotate the unsigned "1,000" in `ROLLOUT.md` Part 6, per contract line 8. | content #8 |

## The shared contract

Eight lines, each testable. If a line cannot be demonstrated, the phase has not exited.

1. **The child never receives the answer.** CI greps the emitted student bundle; a hit fails the build.
2. **One implementation of every surface's rules.** A re-implementation in an oracle, script or harness fails CI.
3. **No mandatory content field without a verifying gate.** Point at the gate or the field ships optional.
4. **Every `$ref` is `id@rev`.** Editing a fragment cannot change a published bundle's hash.
5. **Rollback in ≤ 10 minutes by a named human; roll-forward only with a recorded narrative sign-off.**
6. **No *new* persistent learner identifier, cross-session linkage, or per-child derived measure ships
   before the DPDP position exists** — CI enforces the new-surface boundary, and the identifiers that already
   exist get a named retain/minimise/purge decision in P0 rather than a silence.
7. **No displayed number below its evidence floor** — "insufficient evidence", not a colour.
8. **No throughput number in a plan, gate or budget that did not come from a measured pilot.**
