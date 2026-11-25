# P1 · Template standardisation — the executable spec

**Duration:** 4–6 weeks · **Blast radius:** B · **Prerequisite:** P0 gate passed
**Rollback:** the `?shell=v2` flag; the v1 path is never modified.

---

## 1. Objective and non-goals

**Objective.** Three step templates — `build`, `beats`, `check` — fully implemented against a
frozen seven-facet contract, rendering **today's unmodified lesson JSON** through a new
region-based shell behind a flag, with intent required for new content, typed events emitted,
and one diagnostic oracle live.

**Non-goals — explicitly out of scope for P1:**

| Not in P1 | Where it lives |
|---|---|
| Editing any lesson JSON | P2 (compiler) / P7 (backfill) |
| The compiler, terse authoring format | P2 |
| Content leaving the app bundle | P3 |
| Publishing, versioning, pinning | P4 |
| Analytics, dashboards, mastery | P5 (P1 only *emits*) |
| CMS UI, forms rendered from schemas | P6 (P1 defines the metadata forms will use) |
| Decomposing `ProjectWorkspacePage.tsx` / `ConceptBeats.tsx` | P8, along the seams P1 creates |
| The remaining seven templates | P2 |

The discipline here is the whole point: **P1 changes how content is rendered, not what content
says.** Every parity failure is therefore a real bug, not a content difference.

---

## 2. The Template Contract (freeze this first — P0 deliverable)

```ts
// client/src/content/contract.ts — the meta-contract. Written ONCE, in P0.
export interface StepTemplate<P = unknown> {
  /** 1 · IDENTITY ------------------------------------------------------ */
  id: string;                    // "build" — stable forever, kebab-case
  version: number;               // 1 — bumped only on a breaking payload change
  status: "active" | "deprecated";
  deprecatedBy?: string;         // migration target, required when deprecated

  /** 2 · SCHEMA -------------------------------------------------------- */
  schema: z.ZodType<P>;          // .strict() — the payload contract

  /** 3 · INTENT -------------------------------------------------------- */
  intent: {
    required: (keyof Intent)[];        // e.g. ["concept","facets","level","proof"]
    allowedProofKinds: ProofKind[];    // which kinds of evidence this template can produce
  };

  /** 4 · REGIONS ------------------------------------------------------- */
  regions: {                            // which surfaces this template may occupy
    center: SurfaceKind[];              // declared, not inferred from flags
    rail?: SurfaceKind[];
    dock?: SurfaceKind[];
  };

  /** 5 · RENDERER ------------------------------------------------------ */
  renderer: () => Promise<{ default: React.ComponentType<StepProps<P>> }>;  // lazy

  /** 6 · AUTHORING ----------------------------------------------------- */
  authoring: {
    order: (keyof P)[];                       // field order in the generated form
    widgets?: Partial<Record<keyof P, AuthoringWidget>>;  // "blockly-editor" | "board-painter" | …
    help?: Partial<Record<keyof P, string>>;
  };

  /** 7 · PROOF & DOCS -------------------------------------------------- */
  events: EventDecl[];           // the typed events this template's interactions emit
  oracle?: Oracle<P>;            // returns DIAGNOSTICS, not pass/fail (§7)
  fixtures: Fixture<P>[];        // ≥2: minimal + rich. Power CI, preview, visual regression
  docs: { summary: string; whenToUse: string; notWhenToUse: string; examples: string[] };
}
```

**Why all seven from day one** — each facet exists to prevent one observed failure:

| Facet | Prevents |
|---|---|
| schema (`.strict()`) | Adhyayan's `isString()` → blank task in class |
| intent | F5 — nothing to generate to, verify against, or attribute outcomes to |
| regions | the `sidebarMode` × `outputInRail` × `immersiveBeats` boolean product |
| lazy renderer | every child downloading every stage |
| authoring | Adhyayan's 28-of-46 templates with no editor |
| events | F0/F9 — retrofitting instrumentation across every template later |
| oracle + fixtures + docs | 1,000 bespoke QA scripts; docs 12 versions stale |

### Versioning and deprecation policy

- **Additive change** (new optional field): same version. Allowed any time.
- **Breaking change** (field removed/retyped/semantics changed): **new major**, both registered
  side by side, and **each lesson pins its template version**. No global flag day.
- **Deprecation:** mark `status:"deprecated"` + `deprecatedBy`; the compiler warns; a template
  may be deleted only when a query proves zero live lessons use it. This is the discipline
  Adhyayan lacks — `activity-bucketing-v1` can never be removed because nobody can answer
  "who uses this?".
- **Registry is the manifest:** one file lists every template + version, so "which lessons use
  `build@1`?" is always answerable.

---

## 3. The template set and its phasing

Coverage measured over the **17 live lessons / 196 steps** in `index.json`:

| Template | Covers today | Steps | P1? |
|---|---|---|---|
| `build` | `practice` + `guided` + `create` + `debug` on a stage/canvas | ~94 (48%) | **yes** |
| `beats` | `story` + `teach` + the beat board (5 beat kinds) | ~75 (38%) | **yes** |
| `check` | `checkpoint`, inline question beats, quizzes | ~25 (13%) | **yes** |
| `celebrate` | `celebrate` + finale overrides + CTA | 15 | P2 |
| `page` | the planner / learning-page single-step format | ~12 | P2 |
| `code` | text-coding editor + validator steps | 16 | P2 |
| `unplugged` | off-screen activity cards | 9 | P2 |
| `reflect` | reflection prompts | 9 | P2 |
| `debug` | *(P1: a `build` variant; split out only if the payload genuinely differs)* | 11 | decide in P1 |
| `create` | *(same — a `build` with an open brief)* | 13 | decide in P1 |

Note the deliberate judgement in the last two rows: **`debug` and `create` may not deserve
their own templates.** They differ from `build` in *narration and grading*, not in interaction —
and the rule from [research/01](../research/01-adhyayan-teardown.md) is that narration
differences never justify a template. Decide this with the P0 step map in hand; if they collapse
into `build`, the taxonomy shrinks from ten to eight, which is a win.

---

## 4. The three P1 templates

### `build` — the workhorse (48% of steps)

```ts
schema: z.object({
  goal: z.string().min(1),                    // ← today's `instructions`
  success: z.string().optional(),             // win condition in words
  hints: z.array(z.string()).max(3).optional(),
  board: BoardRef,                            // ← today's `stageConfig`, by ref or inline
  toolbox: ToolboxRef.optional(),             // ← per-step palette override
  starter: BlocklyProgram.optional(),         // ← `starterBlocks` (broken plan for debug)
  solution: BlocklyProgram,                   // ← `solutionBlocks`; teacher key DERIVES from this
  openBrief: z.boolean().optional(),          // the `create` variant
}).strict()

intent:  { required: ["concept","facets","level","proof"], allowedProofKinds: ["forced-build"] }
regions: { center: ["instructions"], rail: ["canvas"], dock: ["stage"] }
events:  ["step_enter","attempt","hint_open","solution_view","stage_signal","step_exit"]
oracle:  forcing + solvability + palette-sufficiency (§7)
```

### `beats` — the teaching board (38%)

Payload is an array of the five discriminated beat kinds from
[design/03](../design/03-content-model.md) §2 (`scene` · `explainer` · `check` · `interaction` ·
`blocks`). This is where today's 15-optional-field `TheoryBeat` gets normalised, and where the
three near-duplicate diagram shapes (`TheoryFigure`, `explainer.model`, `recipe.diagram`)
collapse into one `diagram` widget.

```ts
regions: { center: ["beats"], rail: ["stage","none"] }   // stage is ambient here
events:  ["step_enter","beat_advance","interaction_complete","step_exit"]
intent:  { required: ["concept","objective"], allowedProofKinds: [] }   // teaching, not proving
```

Two constraints that become schema rules rather than review conventions:
- an `interaction` beat may not carry a `caption` (it rendered over the nav and shrank the board);
- a `check` beat requires `concept` + `level` + ≥1 distractor with a `misconception`.

### `check` — assessment (13%)

```ts
schema: z.object({
  items: z.array(Item).min(1),          // authored, or drawn from a concept bank in P2
  threshold: z.number().optional(),     // e.g. 2 of 3
  figure: WidgetRef.optional(),
}).strict()

intent:  { required: ["concept","facets","level","proof"], allowedProofKinds: ["item-correct"] }
regions: { center: ["beats"], rail: ["none","stage"] }
events:  ["step_enter","item_response","step_exit"]     // item_response carries option_id + misconception_id
oracle:  answerability — exactly one correct option, every distractor reachable and mapped
```

`item_response` carrying `option_id` **and** `misconception_id` is what makes distractor
analysis and miskeyed-item detection possible in P5. Without it, P5 finds nothing.

---

## 5. The adapter: today's flags → regions

Written once, deleted in P8. It is what makes P1 content-free.

| v1 | v2 regions |
|---|---|
| `sidebarMode:"stepFocus"` + `stageType:"maze"` | `center: instructions` · `rail: canvas` · `dock: stage(maze)` |
| `sidebarMode:"stepFocus"` + `stageType:"teach"` | `center: beats` · `rail: stage(ambient)` or `none` |
| `sidebarMode:"codeLab"` (no `runtime:"web"`) | `center: page` · `rail: editor` · `dock: output` |
| `sidebarMode:"codeLab"` + `outputInRail:true` | `center: page` · `rail: output` (console moves to the rail) |
| `runtime:"web"` + project `files[]` | `rail: editor(files)` · `dock: output(preview-frame)` |
| `authoring:"tap"` | `rail.canvas.authoring = "tap"` |
| `immersiveBeats:true` | `center.beats.layout = "immersive"` |
| project `stage` + per-task `stageType` | `stageType` wins; project `stage` is the default |
| no `stageType`, no beats (CTA/wrap steps) | `center: instructions` · `rail: none` |

Building this table *is* the proof that regions can express today's product. If a lesson does
not fit a row, that is a P1 finding worth escalating, not a special case to hack in.

---

## 6. Work breakdown

| Week | Work | Exit criterion |
|---|---|---|
| **W1** | `client/src/content/`: contract types, registry, `LessonShell`, surface registry, region types. No renderers yet. | An empty registry type-checks; the shell renders three empty regions; adding a template requires touching no existing file |
| **W2** | `beats` template + the five beat kinds, rendering the existing `theory.beats` through the adapter. | A Tiny lesson's story/teach steps render at parity via `?shell=v2` |
| **W3** | `build` template + `canvas` and `stage` surfaces (lazy). `StageRef` unchanged. | A maze build step is fully playable through the v2 shell; the stage chunk is confirmed lazy in the build output |
| **W4** | `check` template + item events; the event emitter at shell level; typed ingest with `schema_version`; stable `step_uid`/`item_uid` derivation. | A full lesson play-through produces the declared events, keyed by stable UIDs |
| **W5** | First diagnostic oracle: promote `nest-check.mjs` + `maze-check.mjs` into `build.oracle`, returning diagnostics. Golden fixtures + interaction tests for all three templates. | The oracle catches a deliberately weakened board and names the cheat path |
| **W6** | Parity sweep across all 17 lessons; intent backfill on the Tiny series; docs generated from the registry; buffer. | The P1 exit gate (§10) |

Weeks 2–4 are the risky ones: they are where the adapter meets `ProjectWorkspacePage.tsx` and
`ConceptBeats.tsx`. Budget the buffer there, not at the end.

---

## 7. Oracles: from script to diagnostic

Today `nest-check.mjs` proves one lesson's nesting cannot be cheated. In P1 it becomes the
`build` oracle, run for **every** build step, and it returns something a model can repair from:

```ts
{ ok: false, code: "FORCING_VIOLATED", concept: "loops",
  evidence: { cheatProgram: ["move","move","move"], stepsUsed: 3, paletteUsed: ["move"] },
  suggestion: "path length (3) is within the flat-block budget; lengthen to >4 or cap the palette",
  fixHints: [{ field: "board.pathLength", direction: "increase", minimum: 5 }] }
```

Also in P1: `simulate(program, opts)` is promoted to a **required method on every surface**, not
per template. The existing `StageRef` (`handlers` / `reset` / `getResult?`) is already 80% of
that interface — the missing piece is running it headlessly without React. That single change is
what lets `build` inherit proofs on all 13 surfaces instead of needing 13 oracles, and it is why
this belongs in P1 rather than later.

Personas ship as they become cheap: `optimal` and `brute` in W5; `naive`, `partial` and
`hint-follower` in P2.

---

## 8. Intent rollout — expand → migrate → contract

1. **P1 W1:** `Intent` type exists; the field is **optional** in the schema.
2. **P1 W6:** `validate:lessons` **warns** on any step without intent; the Tiny series (9
   lessons, the highest-volume family) is backfilled by hand — cheap, because `conceptIds`,
   `facets`, `level` and `commonError` already exist on many steps.
3. **P1 exit:** intent is **required for any new or edited step** (enforced by the linter on
   changed files only).
4. **P2 exit:** required everywhere; the warning becomes an error.

This is the same expand/migrate/contract pattern the repo already uses, and it means no phase is
blocked on a full-catalogue backfill.

---

## 9. Test strategy

| Layer | What it proves | Tool |
|---|---|---|
| Type-level | every template's payload matches its renderer's props; the switch is exhaustive | `tsc` |
| Schema | fixtures validate; strictness rejects a misspelled field | `validate:lessons` |
| Golden fixtures | each template renders its minimal + rich fixture | preview harness → screenshot |
| **Interaction parity** | scripted play-through of all 17 lessons on v1 and v2 shells produces the same state transitions | new harness — the P1 gate |
| Oracle | a deliberately broken step fails with the right diagnostic code | CI |
| Bundle | stage/template chunks are lazy; the student route stays inside budget | build output check |

**The interaction-parity harness is the most important new asset in P1**, and it is the fix to
finding F20: a payload diff cannot detect that a hint button moved, a gate stopped holding, or a
stage lost its first paint. Build it in W2 and use it every week after.

---

## 10. Exit gate

All five, evidenced (not asserted):

1. **Parity** — all 17 live lessons pass the interaction-parity harness on `?shell=v2`.
2. **Green tree** — `typecheck`, `build`, `validate:lessons`, `check:teacher-key`; local run
   demonstrated on the preview harness (the standing rule for UI work in this repo).
3. **Oracle bites** — a deliberately weakened build step is caught with an actionable diagnostic.
4. **Events flow** — one full lesson play-through emits the declared typed events, keyed by
   stable `step_uid`/`item_uid`, with `schema_version` and the content hash attached.
5. **Decoupling proved** — adding an 11th template touches no existing template file, and the
   build output shows its chunk is not in the student route's initial load.

## 11. Early-warning signals

Watch for these; each has a prescribed response rather than a heroic push:

| Signal | Meaning | Response |
|---|---|---|
| The adapter needs a per-lesson special case | regions cannot express the current product | stop; fix the region model, not the adapter |
| Parity failures cluster in one lesson family | that family has undocumented behaviour | document it as a finding; consider a fourth template |
| `build`'s schema keeps growing | `debug`/`create` are genuinely different templates | split them; do not add optional fields |
| W3 slips past W4 | the god-files are fighting the shell | descope to `beats` only, ship that, reassess |
| Events look right but carry no `misconception_id` | `check` items lack distractor mapping | backfill during the intent pass; P5 depends on it |
