# 03 — The v2 content architecture

This is the core proposal. Everything else in the folder serves it.

## 0. The one structural idea

**Two schemas, one compiler.**

```
   AUTHORING SOURCE                COMPILER                 RUNTIME BUNDLE
   (human + AI write this)         (lessonc)                (the app reads this)

   ~120 lines / lesson       resolve archetype defaults      fully explicit
   templates + $refs    ──►  expand step templates      ──►  no inheritance
   terse, opinionated        merge shared libraries          no $refs
   optimised for AUTHORS     validate (schema registry)      no conditionals
                             run oracles + content lint      split per step
                             emit immutable versioned        optimised for the
                             bundle + manifest + index       RENDERER
```

Today ClassLab has one schema doing both jobs, which is why a lesson is 1,147 lines: the
author is writing the renderer's input format by hand. Adhyayan has the same problem and
solved it with a Monaco editor — i.e. they did not solve it.

Splitting the two gives, in one move:

- **Authoring gets terse.** Defaults, presets, inheritance and `$ref`s are legal in source
  because a build step resolves them. A lesson becomes ~120 lines.
- **Runtime gets dumb and fast.** No merging, no fallbacks, no "if `outputInRail` then…" at
  render time. Everything the renderer needs is literal in the bundle. Rendering is a
  lookup, not a negotiation.
- **Validation gets a home.** The compiler is the single gate: schema, concept coverage,
  reading level, asset existence, forcing proofs. Nothing reaches a child unvalidated,
  because "reaching a child" now requires passing through the compiler.
- **Migration gets safe.** v1 lesson JSON can be *an input format to the same compiler*, so
  the runtime can be cut over before all content is rewritten (doc 06 phase 2).

---

## 1. Layers: what a lesson is made of

Adhyayan's best idea (doc 01 §2): the interaction type is **one axis**, and reward /
narration / timing / teacher guidance are **orthogonal layers** that any interaction can
carry. v2 makes that explicit as five independent slices:

| Layer | Owns | Example fields |
|---|---|---|
| **Structure** | the arc: which steps, in what order, gated how | `archetype`, `steps[]`, `gates` |
| **Interaction** | what the child *does* in this step | step template + its typed payload |
| **Surface** | what the child *manipulates it on* | `stage:maze`, `canvas:blocks`, `editor:web`, `output`, `board` |
| **Narration** | story, characters, voice, onboarding, celebration | `narration`, `crew`, `slides`, `finale` |
| **Assessment** | what this step proves and how it is graded | `concept`, `facets`, `level`, `oracle`, `check` |
| **Facilitation** | the adult layer, never shown to the child | `teacherKey`, `teacherNote`, `pacing` |

The prize: these compose instead of multiplying. A `build` step on a `maze` surface with
`narration:tiny` and a `forces:repeat` assessment is one line each, not a new template.
Adhyayan needed a new template every time any of these changed, which is precisely how they
got `activity-schola-mcq` (an MCQ whose *narration* differs) and `activity-riddle` (an MCQ
whose *header art* differs) as separate types.

**Rule to enforce in review: if two candidate templates differ only in narration, surface, or
styling, they are one template.**

---

## 2. Three tiers of template

Adhyayan has one tier and 46 members. Three tiers give combinatorial coverage from a small,
reviewable parts list.

### Tier 1 — Lesson archetype (the 45-minute arc)

An archetype supplies the default step sequence, the default region layout, pacing, and which
step templates are legal. Candidates from what ClassLab already ships:

| Archetype | Shape | Existing example |
|---|---|---|
| `story-build` | story → teach → guided build ×N → debug → create → celebrate, stage on the rail | `tiny-l1..l9`, `robo-big-day-out` |
| `game-build` | same but the stage is a scored game with a win condition | `archery-game`, `world-cup-penalties` |
| `maths-concrete` | concept beats with coded diagrams → manipulate → check → apply | `pizza-fractions`, `bridge-builder` |
| `learning-page` | single scrolling page per step, canvas/editor on the rail | `planner-blocks`, `hero-comic-studio` |
| `capstone-connected` | one artefact built across connected steps, shareable at the end | tiny L10 `/share` |
| `tap-lite` | pre-reader: tap-to-connect, few steps, minimal nav | `robo-junior` / the Level-1 mandate |

An archetype is **data plus a small amount of policy** (which templates are allowed, what the
default gate is). It is the thing a content author picks first, and it is where "1,000 lessons"
becomes tractable: most lessons are the same six archetypes with different content.

### Tier 2 — Step template (what one screen does)

A closed, discriminated set. First cut, derived from the 237 steps that exist today:

| Step template | Center | Rail | Replaces today |
|---|---|---|---|
| `story` | beat board (paged) | stage (ambient) | `theory.beats` with `scene`/`image` |
| `teach` | explainer beats, diagrams | stage or interaction | `stepType:"teach"`, `explainer`, `recipe` |
| `build` | instructions + hints | canvas + stage | `stageType` + `stageConfig` + `starterBlocks` |
| `debug` | instructions + the broken plan | canvas + stage | `starterBlocks` + `commonError` |
| `create` | open brief | canvas + stage | `stepType:"create"` |
| `check` | question beats with figures | optional | `theory.beats[].options`, `quiz` |
| `page` | one scrolling learning page | canvas / editor / output | the planner + comic-code format |
| `code` | editor + output | output or preview | `starterCode` + `validator` + `runtime` |
| `unplugged` | off-screen activity card | none | `stepType:"unplugged"` |
| `celebrate` | finale card, share, portfolio | artefact | `finaleTitle`/`finaleBody`/`cta` |

Ten templates cover every step ClassLab ships today, and they are *orthogonal to the 13
stages* — which is the whole point. Adhyayan's 46 exist because their template also encoded
the surface and the narration.

### Tier 3 — Widget (the atoms inside a step)

A registry of typed, reusable content atoms, each with its own schema and renderer:
`text`, `richText`, `image`, `video`, `audio`, `blockRender` (real Blockly serialization
rendered to SVG — already exists), `diagram` (the fraction kit: `pizza`, `bar`, `numberLine`,
`compare`), `mcq`, `input`, `table`, `dragSet`, `codeSnippet`, `characterSay`, `figureCompare`,
`timer`, `badge`.

Widgets are where the existing `TheoryFigure` / `explainer.model` / `recipe.diagram` kit
belongs; today those are three near-duplicate shapes in `schema.ts` (lines 716-830) because
there is no widget tier. One `diagram` widget, referenced from any step template, replaces all
three.

**Beats become a discriminated union too.** `TheoryBeat`'s 15 optional fields become:

```ts
type Beat =
  | { kind: "scene";       image: AssetRef; say?: string; caption?: string }
  | { kind: "explainer";   term?: string; text: string; points?: string[]; visual?: Widget }
  | { kind: "check";       question: string; figure?: Widget; options: Option[]; concept: string; level: Level }
  | { kind: "interaction"; interaction: InteractionId; gate: "complete" }
  | { kind: "blocks";      blocks: BlocklyProgram; say?: string }
```

That single change removes the "which of my 15 optional fields are set?" question from every
beat renderer, and makes `caption`-over-nav-style rules (a real past bug) expressible as a
schema constraint on one kind instead of a review convention.

---

## 3. Regions, not flags

Replace `sidebarMode` + `stage` + `outputInRail` + `immersiveBeats` + `authoring` + `runtime`
with **one region map per step**, where each region names a **surface**:

```jsonc
"regions": {
  "center": { "surface": "beats",  "layout": "immersive" },
  "rail":   { "surface": "stage",  "stage": "maze", "config": { /* … */ } },
  "dock":   { "surface": "none" }
}
```

Surface kinds (a registry, like stages, each with a typed config):

| Surface | What it is | Today's equivalent |
|---|---|---|
| `beats` | paged story/teach/check board | LabConcepts / ConceptBeats |
| `stage` | a game/simulation area (`stage` names which of the 13+) | AppLab stage |
| `canvas` | block-authoring surface (`authoring: "drag" \| "tap"`) | BlockLab / Blockly |
| `editor` | text-code editor with files/tabs | codeLab |
| `output` | run output: console, preview frame, artefact | ConsolePanel / phone frame |
| `page` | long-form scrolling content | the planner learning page |
| `none` | region collapses | — |

Three properties this buys:

1. **The user's ask becomes one field.** "Right rail = canvas / stage / game area, per lesson,
   easily swappable" is `regions.rail.surface`. No new flag, no new branch, no schema change
   to introduce a new combination.
2. **Illegal combinations become unrepresentable.** An archetype declares which region maps it
   permits, and the compiler rejects the rest. Today legality lives in
   `ProjectWorkspacePage.tsx` branches; nobody can enumerate it.
3. **Layout stops being project-level.** Today `sidebarMode` is per-*project*, so a lesson
   cannot have a page step and a build step. In v2 regions are per-*step* (with an archetype
   default), which is exactly what "planner format, i.e. single step" needs.

The renderer becomes a **shell** that lays out regions and mounts surfaces by lookup:

```tsx
<LessonShell regions={step.regions}>
  {(region) => <Surface {...region} />}   // Surface = registry lookup + lazy chunk
</LessonShell>
```

`ProjectWorkspacePage.tsx` (2,215 L) becomes a shell of a few hundred lines plus N small
surface modules, each independently ownable and lazily loaded.

---

## 4. The template contract (the part that stops the rot)

Every step template, surface and widget is registered **once**, with everything about it in
one place. This is the binding Adhyayan lacks, and it is what makes 1,000 lessons safe.

```ts
// client/src/content/templates/build.ts   (sketch — not implemented)
export default defineStepTemplate({
  id: "build",
  version: 1,

  /** 1. the contract */
  schema: z.object({
    goal: z.string().min(1),
    hints: z.array(z.string()).max(3).optional(),
    forces: ConceptId,                     // the concept this step must FORCE
    starter: BlocklyProgram.optional(),
    solution: BlocklyProgram,              // teacher key derives from this, never authored twice
  }).strict(),

  /** 2. where it renders — declared, not inferred */
  regions: { center: ["instructions"], rail: ["canvas", "stage"] },

  /** 3. the renderer, lazily loaded so unused templates cost 0 bytes */
  renderer: () => import("./BuildStep"),

  /** 4. the authoring UI — GENERATED from the schema, with per-field hints */
  authoring: {
    order: ["goal", "forces", "solution", "starter", "hints"],
    fields: { solution: { widget: "blockly-editor" }, forces: { widget: "concept-picker" } },
  },

  /** 5. fixtures: power CI, the CMS preview, and visual regression */
  fixtures: [minimalBuildStep, buildStepWithStarter],

  /** 6. the oracle: the generalised forcing proof (maze-check/nest-check, promoted) */
  oracle: async (step, ctx) => {
    const cheat = await ctx.simulate(step, { without: step.forces });
    return cheat.solved ? fail(`step is passable without ${step.forces}`) : pass();
  },

  /** 7. docs: generated into the authoring handbook, cannot drift */
  docs: { summary: "A guided build step…", whenToUse: "…", examples: ["tiny-l3 step 4"] },
});
```

What each numbered item kills:

1. → Adhyayan's `isString()` blank-task class of bug.
2. → the flag soup and the workspace god-file.
3. → the "every child downloads every stage" cost.
4. → Adhyayan's 28-of-46 templates with no editor. **A template physically cannot ship
   without an authoring form**, because the form is derived.
5. → "does this template still work?" — every template has runnable examples in CI.
6. → 12 bespoke QA scripts becoming 1,000. The proof belongs to the template.
7. → docs 12 versions behind.

The registry is also the **manifest of the platform**: one file lists every template with its
version, so the compiler can reject a lesson using an unknown or deprecated template, and a
dashboard can answer "which lessons use `build@1`?" — the question Adhyayan cannot answer,
which is why `activity-bucketing-v1` can never be deleted.

---

## 5. What a lesson looks like, before and after

### Today (excerpt from a real Tiny lesson, ~1,147 lines total)

```jsonc
{
  "id": "tiny-l3-loops", "title": "…", "sidebarMode": "stepFocus", "stage": "maze",
  "toolbox": "tiny-loops", "ageBand": "6-7", "estimatedMinutes": 40,
  "tasks": [
    { "id": "s1", "title": "…", "instructions": "…", "stepType": "story",
      "whatYoullLearn": "…", "conceptIds": ["loops"], "estimatedMinutes": 3,
      "teacherNote": "…",
      "theory": { "beats": [ { "scene": "kitchen", "image": "/art/…", "say": "…", "caption": "…" }, /* … */ ] } },
    { "id": "s2", "stageType": "maze", "stageConfig": { /* 120 lines of grid, props, walls */ },
      "starterBlocks": { /* Blockly serialization */ },
      "solutionBlocks": { /* Blockly serialization */ },
      "toolbox": "tiny-loops", "hints": ["…","…"], "success": "…", "intendedSolution": "…",
      "commonError": "…", "teacherKey": { "teaches": "…" }, "difficulty": "easy", "track": "core",
      "facets": ["repeat-pattern"], /* …20 more keys… */ }
    /* … 9 more steps … */
  ]
}
```

### v2 authoring source (target: ~120 lines)

```yaml
id: tiny-l3-loops
archetype: story-build          # supplies: step order, regions, pacing, gate policy
title: Tiny Learns to Repeat
grade: 1
minutes: 40
concept: loops                  # the ONE concept; facets checked against the registry
narration: tiny                 # crew, voice, onboarding slides, finale copy
surface:
  rail: { stage: maze, world: kitchen, toolbox: tiny-loops }

steps:
  - story:  { beats: $ref: beats/tiny-l3-intro }        # a beat pack, reusable + reviewable
  - teach:  { term: repeat, text: "…", visual: { diagram: repeat-3 } }
  - build:  { goal: "Get Tiny to the pot", forces: loops, board: $ref: boards/kitchen-3x3,
              solution: $ref: solutions/l3-s3 }
  - build:  { goal: "…", forces: loops, board: $ref: boards/kitchen-long, difficulty: medium }
  - debug:  { goal: "Fix Tiny's plan", broken: $ref: solutions/l3-s3#missing-repeat }
  - check:  { items: 3, from: concept }                 # items GENERATED from the concept bank
  - create: { brief: "Make Tiny dance your way" }
  - celebrate: {}
```

Everything omitted is supplied by the archetype, the narration pack, or the concept registry,
and every `$ref` points at a **shared, separately reviewable, reusable** artefact (a board, a
beat pack, a solution, a toolbox). Two Tiny lessons now share their boards and beat packs by
reference instead of by copy-paste.

The compiler emits the verbose form — bigger than today's JSON, and that is fine, because
**nobody reads it**, it is split per step, and it is fetched from a CDN, not bundled.

### Runtime bundle (emitted, never hand-edited)

```jsonc
{
  "manifest": { "id": "tiny-l3-loops", "version": 7, "hash": "b3f…", "steps": 8,
                "templates": ["story@1","teach@1","build@1","debug@1","check@1","create@1","celebrate@1"],
                "surfaces": ["beats","canvas","stage:maze"], "assets": ["…"],
                "concepts": ["loops"], "minutes": 40, "grade": 1, "status": "published" },
  "steps": [
    { "id": "s3", "template": "build", "templateVersion": 1,
      "regions": { "center": { "surface": "instructions" },
                   "rail": { "surface": "canvas", "authoring": "drag", "toolbox": {/* resolved */} },
                   "dock": { "surface": "stage", "stage": "maze", "config": {/* fully resolved */} } },
      "payload": { "goal": "…", "forces": "loops", "solution": {/* … */} },
      "assessment": { "concept": "loops", "facets": ["repeat-pattern"], "level": "apply" },
      "facilitation": { "teaches": "…", "note": "…" } }
  ]
}
```

Note what is *not* in it: no inheritance, no `$ref`, no optional-sibling ambiguity, no
`sidebarMode`, no conditionals. A renderer bug can always be reproduced from one step object.

---

## 6. Variants by overlay, not by fork

A variant is a **patch on a base lesson**, compiled into its own bundle:

```yaml
# variants/tiny-l3-loops.lite.yaml
extends: tiny-l3-loops
audience: { grade: 0, experience: lite }     # K / pre-reader
patch:
  surface.rail.authoring: tap                # tap-to-connect instead of drag
  steps.keep: [story, build#1, celebrate]    # fewer steps
  narration.readingLevel: pre-reader         # shorter captions, more voice
```

This replaces the fork model (`robo-big-day-out` → `robo-junior` → `robo-lite`) with something
that stays in sync: fix the base board and every variant inherits the fix. The compiler emits
one bundle per (lesson × variant), so runtime cost is unchanged and there is no client-side
variant branching.

The same mechanism carries **localisation** (`patch.locale: hi`, text overrides only) — which
matters for an Indian ESL market at 1,000 lessons, and which a fork model makes impossible.

---

## 7. The concept registry becomes the spine

`concepts/registry.json` (v2) + `concept-facets.json` already exist and are already checked by
`eval-lesson.mjs`. At 1,000 lessons this stops being a nice-to-have and becomes the index that
makes the catalogue navigable, sellable and reportable:

- **Authoring:** a lesson declares one concept; the compiler checks facet coverage and variety
  (is one facet drilled to death? is a claimed facet never actually assessed?).
- **Catalogue:** grade × subject × concept → the browse and search surface for teachers.
- **Assessment:** `check` items can be **generated from a concept item bank** rather than
  hand-authored per lesson — 1,000 lessons × 3 questions is 3,000 hand-written questions
  otherwise. Item banks are reviewed once, per concept, by someone who knows the maths.
- **Reporting:** mastery per concept across a term is the paid-product story, and it requires
  typed responses per template (Adhyayan's untyped `TEXT` column is why they cannot do it).
- **Sequencing:** prerequisite edges between concepts give the course map, and let the
  compiler warn when a lesson uses a concept its prerequisites have not introduced.

**Recommendation:** promote the concept registry from "content metadata" to a first-class,
versioned artefact with its own review process, and require every step to attribute to exactly
one concept + facets. It is the cheapest thing on this list and the highest leverage at scale.

---

## 8. Where the existing code lands

This is a refactor with a clear mapping, not a rewrite. Nothing here throws away the engine.

| Today | v2 |
|---|---|
| `schema.ts` (1,223 L monolith) | `content/schema/` — envelope + one file per template, assembled from the registry |
| `STAGE_CONFIG_SCHEMAS` | per-surface schema on each stage registration (same idea, moved) |
| `StageType` union + `KNOWN_STAGES` | surface registry entries, `stage:*` kind |
| `StageRef` (`handlers`/`reset`/`getResult`) | **unchanged.** The engine boundary is already right |
| `Task` (35 optional keys) | `Step = { template, payload, regions, assessment, facilitation }` |
| `TheoryBeat` (15 optional keys) | `Beat` discriminated union (§2, tier 3) |
| `sidebarMode`/`outputInRail`/`immersiveBeats`/`authoring`/`stage` | `regions` + `surface` |
| `ProjectWorkspacePage.tsx` (2,215 L) | `LessonShell` + N surface modules |
| `ConceptBeats.tsx` (3,435 L) | `beats` surface + one renderer per beat kind |
| `validate-lessons.ts` | the compiler's validate phase (same Zod, modularised) |
| `maze-check` / `nest-check` / `shootout-*` / `archery-*` | template `oracle`s, run for every lesson |
| `*-slides.ts` (TS onboarding registry) | `narration` packs in content, not code |
| `preview-*.tsx` harnesses (7 of them) | one `/preview/:bundle` route driven by fixtures |
| lesson JSON in the client bundle | bundles in Storage/CDN, fetched per lesson (doc 04) |
