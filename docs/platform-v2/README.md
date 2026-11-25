# Platform v2 — templatizing ClassLab for a 1,000-lesson, AI-authored catalogue

**Status:** proposal awaiting approval. **No code has been changed by any document in this
folder.** · **Written:** 2026-08-20 · **Context:** ClassLab is about to move from 17 live
hand-authored lessons to a paid catalogue of ~1,000. This is the last cheap moment to set the
architecture.

---

## Start here: yes, templates first

The proposal is to begin with **standardising the templates**, and that is the right call for a
stronger reason than it first appears: the template contract is the **only true upstream
dependency** in the programme. The content service would serve unstandardised content; the CMS
generates its forms *from* template schemas; the learning loop would measure content that is
about to be restructured; the AI pipeline would have nothing to generate *to*.

Three amendments, each of which stops us doing the work twice — argued in
**[plan/ROLLOUT.md](plan/ROLLOUT.md) Part 0**:

1. **Freeze the contract before writing templates.** What *is* a template — seven facets
   (schema · intent · regions · renderer · authoring form · declared events · oracle+fixtures+docs).
   One ADR, a few days. Skip it and every template gets reopened later; that is precisely how
   Adhyayan reached 46 templates of which 28 have no editor.
2. **Falsify the taxonomy before freezing it.** Map all **196 live steps and 465 beats** onto the
   proposed ten templates first. A week, a spreadsheet, no code. Either it holds or it changes
   cheaply now.
3. **Volume-weighted, not completeness-first.** `build` + `beats` + `check` cover **~86% of every
   step in the live catalogue**. Ship those three all the way through the contract before
   touching the tail.

**One non-negotiable rider:** intent and event *declarations* live inside the template contract
from day one — even though the measurement layer that consumes them arrives in P5. Declaring is
a few lines per template; retrofitting is a programme. This is the correction to the original
plan, which parked telemetry last (see [findings/07 §F0](findings/07-architecture-review.md)).

---

## The folder

```
plan/       what we are going to do, in order
  UNIFIED-APPROACH.md                   ★ THE AGREED APPROACH — 7 conflict verdicts + the shared contract
  ROLLOUT.md                            9 phases, gates, dependencies, stop conditions, staffing
  phase-1-template-standardization.md   the executable spec for the phase we start with

findings/   what is true about our own system today
  02-classlab-current-state.md          the content architecture as measured, and what breaks at 1,000
  07-architecture-review.md             adversarial review of the design — 23 findings, 12 rated S1
  09-role-debate.md                     the seven-role debate: positions, conflicts, and 9 verified
                                        code findings that contradicted the design docs
  10-red-team.md                        independent red team on the unified approach: NOT SIGNABLE,
                                        5 of 21 non-negotiables met, with the punch list

research/   what we learned from someone who already built this
  01-adhyayan-teardown.md               the BrightChamps templatized platform, end to end, with verdicts

design/     the target architecture
  03-content-model.md                   templates, regions, the compiler, variants — the core document
  04-cms-and-pipeline.md                CMS, storage, publishing, automated QA
  05-performance-and-ui.md              budgets and the UI system
  06-debates.md                         ten explicit debates with verdicts (its phase list is superseded by plan/ROLLOUT.md)
  08-ai-native-and-learning-loop.md     intent layer, generation pipeline, event contract, measurement, governed improvement loop
```

**Reading order by role**

- **Deciding whether to fund this:** this README → **[plan/UNIFIED-APPROACH.md](plan/UNIFIED-APPROACH.md)**
  → [findings/10](findings/10-red-team.md) (what is still missing) → [findings/09](findings/09-role-debate.md)
  → [plan/ROLLOUT.md](plan/ROLLOUT.md). The unified approach supersedes anything in `design/`,
  `plan/ROLLOUT.md` or `plan/phase-1-template-standardization.md` it contradicts — **and it is not yet
  signed: 5 of 21 non-negotiables have a mechanism today.**
- **Building P1:** [plan/phase-1-template-standardization.md](plan/phase-1-template-standardization.md)
  → [design/03](design/03-content-model.md).
- **Reviewing the thinking end to end:** research/01 → findings/02 → design/03–06 →
  findings/07 → design/08 → plan/.

---

## The decisions this programme asks for

| # | Decision | Recommendation |
|---|---|---|
| 1 | Where lesson content lives | Supabase (authoring) + immutable content-addressed bundles on Storage/CDN. Content leaves the app bundle. |
| 2 | Content shape | `type` + typed `payload` discriminated union; no fat optional-sibling objects |
| 3 | Authoring shape | **Canonical form for machines, terse form for humans, bidirectional compiler** |
| 4 | Template granularity | Three tiers (archetype / step template / widget), not one flat list |
| 5 | Layout | Regions + surfaces (`center` / `rail` / `dock`), replacing the boolean-flag product |
| 6 | Publishing | Versioned publish + per-room pinning + pointer rollback, decoupled from app deploys |
| 7 | QA at scale | Per-surface diagnostic oracles + simulated learners + content lint in CI |
| 8 | Variants | Overlay patches on a base lesson, not forked JSON |
| 9 | **Teaching intent** | A **mandatory typed `Intent` block** on every step — the contract generation, oracles, analytics and patches all reference |
| 10 | **Telemetry** | Typed event contract generated from the template registry, stable `step_uid`/`item_uid`, roster-issued pseudonymous `learner_uid` — shipped in **P1** |
| 11 | **Adaptivity** | Compiled structure + **runtime selection from validated candidate pools** |
| 12 | **Autonomy** | Earned in tiers L0→L4, each with a change budget, blast-radius limit, auto-rollback and kill switch |
| 13 | **Who authors** | **AI drafts, experts review** — which makes the review console outrank the form editor |

---

## Where the numbers come from

| Measured (this analysis) | Value |
|---|---|
| Live lessons (`index.json`) | 17 · 196 steps · 465 beats |
| Lesson JSON on disk | 22 files incl. parked: 934 KB, avg 42.5 KB · 17 live only: 847 KB, avg 49.8 KB. **~42–49 MB projected build output at 1,000 — but see the correction below: that is not what a child downloads.** |
| Distinct step-level keys in use | 35 (plus a hand-synced `KNOWN_TASK_KEYS` list) |
| Step distribution | staged build/game 48% · teach/beats 38% · text-coding 8% · no surface 6% |
| Stage types | 13, of which `maze` + `teach` carry 81% of staged steps |
| Stage code, eagerly imported | 10,843 lines, no `lazy()`, no `manualChunks` |
| Lesson content served by an API | **none** — content is part of the app binary |
| Event types actually emitted | **3** (`ai_call`, `upload`, `session_open`) |
| Classroom progress model | **one snapshot row per student**, one lesson, no history |

The last two are the findings that reordered the plan.

> **CORRECTION (2026-08-21, from the role debate — [findings/09](findings/09-role-debate.md)):** the
> "content ships inside the app bundle" figure was **misattributed**. Lesson JSON is already code-split per
> lesson: a real build emits 17 separate lesson chunks at **8–14 KB gzipped each**, so a child never downloads
> the catalogue. The ~42–49 MB is *build output*, not transfer. **The deploy-coupling argument is unaffected
> and remains the strongest in the programme** — a content fix is still a merge to the production branch that
> redeploys the app to live classrooms. The real performance prize is the measured **442 KB gzipped
> `ProjectWorkspacePage` chunk carrying all 13 stages**, plus Blockly at 182 KB gz and the entry at 172 KB gz
> — now a P1 gate rather than a P3 justification.

---

## Revisions after the adversarial review

Three things in the original design were **wrong**, not merely incomplete, and are corrected in
place:

1. **`student_events` was cited as a working feedback loop. It is not.** Three event types are
   emitted in total; classroom progress is a single snapshot row. → the event contract moves to
   **P1**. ([findings/07 §F0](findings/07-architecture-review.md))
2. **"Build-time resolution only" forecloses the adaptivity the platform exists for.** →
   compiled structure + runtime selection from candidate pools.
   ([design/08 §10](design/08-ai-native-and-learning-loop.md))
3. **"A terse authoring format makes AI authoring safe" is backwards.** Inheritance plus `$ref`
   means a model cannot see what it produced. → two forms, one bidirectional compiler.

And one process failure worth recording: the telemetry claim cited a table without reading what
writes to it — the exact "view before claim" rule in `CLAUDE.md` §1.1.

---

## Confidence block (per `CLAUDE.md` §1.3)

**Verified** — read the code or ran the measurement: every number in the table above; the
`Task`/`ProjectSchema` field lists (`client/src/data/projects/schema.ts:930-1223`); the
`StageType` union (`registry.tsx:23`); absence of `lazy()` in the stage registry and of
`manualChunks` in `client/vite.config.ts`; lesson loading via static JSON module imports
(`TopNav.tsx:51`, `PeekPanel.tsx:114`); the absence of any lesson route in `api/_routes/`;
`student_events` DDL (`api/migrations/001_classroom.sql:76-83`) versus the three emitted types;
`student_progress` keyed `student_id PRIMARY KEY`; every Adhyayan claim in research/01 (template
set diffs computed with `comm`, not read by eye).

**Inferred** — reasoned, not proven: all phase durations and staffing in plan/ROLLOUT.md; the
authoring-throughput and cost models in design/04 §6 and design/08 §12; the ~86% coverage claim
for the three P1 templates (it follows from the census, but the P0 step map is the real test);
that `debug` and `create` collapse into `build`.

**Guessing** — needs an explicit call: the reference classroom device; the compliance regime in
scope (India DPDP / GDPR-K / COPPA); whether the paid catalogue is one product or several
tracks. All three are P0 decisions because they are cheap now and structural later.
