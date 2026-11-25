# 06 — Roadmap, the debates, and what only Suneet can decide

> **Part 1 (the phase list) is SUPERSEDED by [plan/ROLLOUT.md](../plan/ROLLOUT.md)**, which was
> written after the adversarial review and accounts for its S1 findings (telemetry moves to P1,
> review console ahead of the form editor, generation pipeline split earlier).
> **Part 2 (the ten debates) and Part 3 (open questions) still stand**, except **§D4**, which is
> superseded by [08 §10](08-ai-native-and-learning-loop.md) — compiled structure with runtime
> selection from candidate pools.

## Part 1 — Phased plan

Sequencing rule: **every phase ships behind a flag, keeps the old path alive, and is
individually revertible.** Nothing here requires a big-bang cutover, and no phase asks a live
classroom to trust unproven code. Blast-radius letters are `CLAUDE.md` §2 classifications.

### Phase 0 — Measure and prove the taxonomy · *no runtime change* · A

- Measure what doc 05 §1 lists as unmeasured (bundle composition, TTI, step transition,
  stage first-paint on a reference classroom device).
- **Map all 237 existing steps onto the 10 proposed step templates.** This is the cheap
  falsification test for the whole design: if the taxonomy cannot express what already ships,
  the taxonomy is wrong, and better to learn that in a spreadsheet than in a refactor.
- Same for the 526 beats onto the 5 beat kinds, and the 22 lessons onto the 6 archetypes.
- Write the template-contract ADR (doc 03 §4) into `docs/`.
- **Gate:** 100% of existing steps/beats/lessons map, or the taxonomy is revised until they do.
  Nothing else starts before this passes.

### Phase 1 — Registry + regions behind a flag · B

- Add `client/src/content/`: template registry, surface registry, region types, `LessonShell`.
- Write an **adapter** that derives `regions` from today's flags (`sidebarMode`, `stage`,
  `stageType`, `outputInRail`, `immersiveBeats`, `authoring`, `runtime`) so **v1 lesson JSON
  renders through the v2 shell unchanged**.
- Move one lesson family (recommend the Tiny series — highest volume, simplest surfaces)
  behind `?shell=v2`.
- **Gate:** behaviour parity on all 22 lessons through the preview harnesses;
  `typecheck` + `build` + `validate:lessons` green; local run shown before "done" (the
  standing rule for UI changes here).
- **Rollback:** the flag.

### Phase 2 — The compiler, with dual input · B

- `scripts/lessonc` (or `tools/lessonc`): `resolve → validate → lint → prove → emit`.
- Two front-ends: **v1 lesson JSON** and **v2 terse source**. Both emit the same bundle shape.
- Migrate one lesson to v2 source and **equivalence-diff** its compiled bundle against the
  v1-compiled bundle of the same lesson.
- **Gate:** compiled payloads identical modulo documented normalisation; `validate:lessons`
  becomes `lessonc --check` over the whole catalogue and stays green in CI.
- **Rollback:** compiler is additive; the app still reads the same bundle shape either way.

### Phase 3 — Content service: content leaves the app bundle · C (deploy-affecting)

- Tables from doc 04 §2; bundles content-addressed in Supabase Storage / CDN.
- `GET /api/lessons/:id` (manifest) + `GET /api/lessons/:id/steps/:n` or a single bundle fetch
  by hash, with immutable caching.
- Client fetches instead of importing; **the static import path stays as a fallback behind a
  flag** for one release.
- **This is the phase that must obey the release-verification protocol** — load that skill,
  and require a green `verify-release.mjs` against the Vercel preview before merge and against
  prod after. The 2026-08-08 ESM outage is the precedent for treating this as C, not B.
- **Gate:** preview + prod black-box green; a lesson loads with the network throttled; the
  fallback flag demonstrably restores the old path.
- **Rollback:** flip the flag (content still exists in the repo during this phase).

### Phase 4 — Versioning, publishing, pinning, rollback · C

- `draft → in_review → staged → published → archived`; `room_lesson_pins`; audit rows.
- Publishing can start as a **CLI** (`lessonc publish <id>`); the UI is phase 5.
- **Gate:** rehearse on staging — publish v2 of a lesson, verify a pinned room keeps v1, then
  roll back by pointer and confirm the classroom view changes within seconds. Written runbook
  in `docs/`, same shape as the existing incident/rollback docs.
- **Rollback:** pointer flip is itself the rollback mechanism; the phase's own risk is the
  migration, which is expand-only (new tables, no changes to existing ones).

### Phase 5 — The CMS UI · B

- Catalogue → lesson editor (outline · generated step form · live preview) → fragment library
  → concept map → asset manager → publish/diff.
- Forms generated from template schemas; raw-source tab validated on save.
- Collapse the seven `preview-*.tsx` harnesses into one `/cms/preview/:bundle` route.
- **Gate:** a non-engineer authors and publishes a complete lesson without touching the repo.
  That is the only acceptance test that matters.

### Phase 6 — Industrialise QA · B

- Promote `maze-check`, `nest-check`, `shootout-*`, `archery-*`, `quiz-check`, `check-assets`,
  `eval-lesson` into template oracles (doc 04 §5) and run them over the whole catalogue in CI.
- Add the new oracles: reachability, reading level, per-lesson perf budget.
- **Gate:** the oracle suite catches a deliberately broken lesson (a build step passable
  without its concept; a caption over the nav; a 4 MB asset) in CI.

### Phase 7 — Backfill and contract · B

- Migrate the remaining lessons to v2 source (AI-assisted, equivalence-checked per phase 2).
- Then **delete**: the v1 adapter, `sidebarMode`/`outputInRail`/`immersiveBeats` flags,
  `KNOWN_TASK_KEYS`, the per-lesson QA scripts, the static content imports.
- Decompose `ProjectWorkspacePage.tsx` and `ConceptBeats.tsx` along the region/beat-kind seams
  that now exist.
- **Gate:** no lesson references a v1 field; god-files under ~600 lines each; the flags are
  gone from the schema. *Expand → migrate → contract, with the contract step actually done —*
  the step most refactors skip, leaving both systems alive forever.

### Phase 8 — AI authoring · AI gate + C

- Draft generation, concept item banks, copy-fit, migration assistance (doc 04 §7).
- **Only after phases 2, 4 and 6**: generation without a compiler, a publish gate and oracles
  is how you get 1,000 plausible-looking broken lessons.
- **Gate:** the `CLAUDE.md` AI gate — quality + child-safety + cost eval — plus re-tuning the
  existing grades 9–12 prompts for 6–8-year-olds.

**Suggested order of value if the plan must be cut short:** phases 0, 1, 2 give the
architecture; phase 3 gives the operational unlock (content off the deploy path); phase 6
gives the safety net that makes volume survivable. Phases 5 and 8 are throughput multipliers
and can wait until a content team exists.

---

## Part 2 — The debates

Each one is a real fork with a defensible other side. Verdicts are recommendations, not
decisions.

### <a id="d1"></a>D1 · Where does content live: git, a database, or a headless SaaS?

- **Git-as-CMS (today, extended).** Free review, diff, history, agent-friendly, no new
  infrastructure. But: every content change is an app deploy to live classrooms, no per-lesson
  rollback, non-engineers cannot author, and at 1,000 lessons the repo carries 41.5 MB of JSON
  and CI compiles all of it on every PR.
- **Headless SaaS (Sanity/Contentful/Strapi).** Instant CMS UI, good editor UX. But: our
  content is not documents, it is *typed programs with oracles* — board geometry, Blockly
  serializations, forcing proofs. Their form builders cannot express a maze board, their
  validation cannot run our oracles, and we would end up storing opaque JSON blobs in someone
  else's product while paying per seat and per record, with our schema registry living
  somewhere they cannot see.
- **Postgres + Storage/CDN (recommended).** We already run Supabase. Bundles are
  content-addressed, publishing is a pointer, rollback is seconds, RLS/roles already exist,
  and the schema registry stays in our repo where CI can enforce it.

**Verdict: Postgres + CDN for the serving path, with the authoring source exported to git
nightly** so we keep code-review-grade history and agent workflows without putting classrooms
behind a deploy. Explicitly reject headless SaaS: the content is executable, not editorial.

### <a id="d2"></a>D2 · One fat step type, 46 flat templates, or a discriminated union?

- **Fat type (today).** 35 optional keys; anything is expressible; nothing is guaranteed.
  Renderers all start with "which of my fields are set?".
- **Flat templates (Adhyayan).** 46 and climbing, with `-v1`/`-demo` accretion, because the
  template also encodes surface and narration.
- **Discriminated union + orthogonal layers (recommended).** `type` + typed `payload`, with
  surface/narration/assessment as separate axes. Exhaustive `switch` means adding a template
  without a renderer is a **compile error**, not a blank screen in a classroom.

**Verdict: discriminated union.** The strongest single argument in this whole document is that
Adhyayan's `default: return <></>` is reachable in production, and a union makes that state
unrepresentable.

### <a id="d3"></a>D3 · Author the runtime shape, or author terse and compile?

- **Author runtime shape.** One format, no build step, WYSIWYG-ish. But it is why a lesson is
  1,147 lines and why Adhyayan's authors live in a Monaco JSON editor.
- **Terse + compile (recommended).** ~120-line sources, inheritance and `$ref` reuse, and a
  natural home for validation. Costs a build step, a second format to learn, and a
  "compiled output is not what I wrote" debugging gap.

**Verdict: compile.** Mitigate the debugging gap with source maps from bundle → source line,
and a CMS preview that always shows the compiled result. This is the decision that makes AI
authoring safe (a model emits 120 constrained lines, not 1,147 free-form ones).

### <a id="d4"></a>D4 · Resolve templates at runtime or at build time?

Runtime resolution keeps one artefact and allows instant global changes ("all Tiny lessons now
use the new finale"). But it puts merge logic, defaulting and fallbacks on a classroom tablet,
makes bugs irreproducible from data alone, and makes performance depend on content shape.

**Verdict: build time.** Global changes become "recompile the affected lessons", which is a
CI job — and which also gives an audit trail of exactly which lessons changed and when. The
one exception worth allowing: teacher-controlled runtime toggles (hints on/off, teacher key),
which are UI state, not content.

### <a id="d5"></a>D5 · Variants: fork or overlay?

Forking is what we do today (`robo-big-day-out` → `robo-junior`), and it is genuinely faster
for the first variant — no abstraction to design. It is also why a fix to a shared board has to
be applied N times, and why the copies diverge invisibly.

**Verdict: overlay** (doc 03 §6), with one rule to keep it honest: **if a variant patches more
than ~40% of the base, it is a different lesson** — fork it deliberately and say so, rather
than maintaining an overlay that is really a rewrite.

### <a id="d6"></a>D6 · Is a schema-generated form good enough for authoring?

Generated forms are uniform, free per template, and impossible to forget — the direct fix to
Adhyayan's 28-of-46 gap. But some payloads are inherently visual: a maze board, a Blockly
solution, a hotspot region. A generated form for a 5×5 board with props is a wall of numbers.

**Verdict: generated by default, with a registry of custom field widgets** for the handful of
payloads that need them (`blockly-editor`, `board-painter`, `concept-picker`,
`asset-picker`, `diagram-builder`). A template declares which widget a field uses; everything
else is generated. Budget the board painter early — it is the single highest-leverage authoring
tool in the product, because boards are where the pedagogy actually lives.

### <a id="d7"></a>D7 · Bespoke per-lesson proofs, or template oracles?

Bespoke scripts are precise and were the right call at 22 lessons — each proved a specific
puzzle could not be cheated. They do not divide: 1,000 lessons cannot carry 1,000 scripts, and
a template change silently invalidates the old proofs.

**Verdict: template oracles**, with an escape hatch for a genuinely unique lesson to register
its own extra proof. Migrating `nest-check`/`maze-check` into the `build` oracle is the
reference case; do it in phase 6 while the authors of those scripts still remember why each
check exists.

### <a id="d8"></a>D8 · Stay coupled to Blockly, or abstract the canvas?

Today Blockly is bundled and its quirks are load-bearing (the CSS-`zoom` hit-test trap, the tap
authoring layer, block serializations stored as content in `starterBlocks`/`solutionBlocks`).
Abstracting it now would be speculative — nothing concrete is asking for a second block engine.

**Verdict: do not abstract Blockly, but do isolate it** behind the `canvas` surface, so it
lives in one lazily-loaded module with one config contract. Keep block programs in content as
opaque serializations with a version tag, so a future engine change is a content migration
rather than an archaeology project. Revisit only when a second engine has a real requirement
behind it.

### <a id="d9"></a>D9 · Schemaless store (Mongo, like Adhyayan) or Postgres + JSONB?

Mongo matches the shape of the data and Adhyayan proves it works at their volume. But it also
proves the failure mode: with no schema anywhere, `template: "activty-mcq"` is a valid
document. Postgres + JSONB gives the same flexibility for payloads while keeping relational
integrity where it matters (versions, pins, ownership, audit) — and we already run it.

**Verdict: Postgres + JSONB.** The flexibility we need is *inside* the payload; the structure
we need is *around* it. Validation lives in the schema registry either way, so the store's job
is integrity, not shape.

### <a id="d10"></a>D10 · Refactor incrementally, or build v2 clean beside v1?

A clean build is tempting: 22 lessons is little to re-author, and the god-files make in-place
work slow. But a parallel platform means two renderers, two schemas and two QA paths for months
— and ClassLab is a *live* product where the fallback must always be "the thing that already
works".

**Verdict: incremental, with a real contract phase** — expand (add the registry and shell),
migrate (adapter + compiler dual-input), contract (delete v1 flags and the adapter). Phase 7
exists precisely so "contract" is a scheduled deliverable rather than a good intention. The
adapter in phase 1 is what makes this affordable: it is a few hundred lines and it buys the
right to change the renderer without touching content.

---

## Part 3 — Open questions only Suneet can answer

These change the design materially, and I am guessing if I answer them myself.

1. **Who authors the 1,000 lessons?** Engineers in the repo · a non-engineer content team in a
   CMS · AI-first with human review. If it is engineers, phase 5 (CMS UI) can be deferred
   almost indefinitely and the terse source in git is enough. If it is a content team, phase 5
   moves ahead of phase 3. **This is the highest-leverage answer in the document.**
2. **Is the paid catalogue one product or several?** 1,000 lessons across coding + maths ×
   grades 1–7 may want different shells and navigation per track, which changes whether
   "archetype" is a content concept or a product concept.
3. **What is the reference classroom device?** The perf budgets in doc 05 are meaningless until
   this is named. A mid-range Android tablet on shared school Wi-Fi is my assumption.
4. **What is the tolerance for a content-service outage?** If a lesson bundle must load when
   the API is down, we need an offline/cached path (service worker + last-known bundle), which
   is a real amount of work and should be decided now, not discovered in a classroom.
5. **Does the production branch model change?** Content leaving the deploy path removes most of
   the pressure on `claude/relaxed-galileo-vspgn`, but the app itself still deploys by merge
   with no automatic staging gate. Worth revisiting once content is decoupled.
6. **How much does localisation matter in the next 12 months?** Overlays make it cheap *if
   designed in now* (doc 03 §6) and expensive if retrofitted.
7. **Timeline pressure vs correctness.** If the paid launch is close, phases 0–3 plus a CLI
   publish (phase 4) is the minimum architecture that does not have to be redone; phases 5–8
   can follow the revenue.

---

## Part 4 — What I would do first (a two-week slice)

Nothing here touches the runtime, and all of it is falsifiable:

1. **The 237-step mapping spreadsheet** (phase 0). Every existing step tagged with its
   proposed template, surface and beat kinds. Output: either "the taxonomy holds" or a revised
   taxonomy. Cheapest possible test of this entire design.
2. **Measure the bundle and the student route** on a real device, so doc 05's budgets stop
   being guesses.
3. **Write one lesson by hand in the v2 source format** — pick `tiny-l3-loops`, ~120 lines —
   and hand-write the bundle it should compile to. This is the design review that finds the
   holes; do it before any code.
4. **The template-contract ADR** in `docs/`, so the registry shape is agreed before it exists.
5. **A throwaway `lessonc` spike** that compiles that one lesson and diffs against the current
   JSON's rendered payloads. If the diff is explainable, the architecture is real.

Then decide phase 1 with evidence in hand.
