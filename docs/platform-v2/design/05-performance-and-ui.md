# 05 — Performance budgets and the modern-UI system

## 1. What is measured, and what is not

**Measured this session** (`fix/planner-code-panel` @ `dbfd88c`):

- `client/vite.config.ts` has **no `manualChunks`**, and `build.sourcemap: true`.
- The stage registry contains **no `lazy()` / dynamic `import()`**; stage components are
  imported eagerly at five dispatch sites (`AppLabPanel.tsx`, `SproutSidebar.tsx`,
  `LessonSidebar.tsx`, `ShellSidebar.tsx`, `ProjectWorkspacePage.tsx`).
- Stage code: **10,843 lines** across 16 files (`MazeStage` 2,203 · `PizzaStage` 1,579 ·
  `ShootoutStage` 1,242 · `WorkshopStage` 1,208 · `ArcheryStage` 943 · …).
- Client source: **4.4 MB / 64,494 lines**. Largest render-path files:
  `ConceptBeats.tsx` 3,435 · `tinyScenes.tsx` 2,527 · `ProjectWorkspacePage.tsx` 2,215 ·
  `store.ts` 1,783 · `AppLabPanel.tsx` 1,575 · `LabConceptsPanel.tsx` 1,335.
- Lesson content in the bundle: **934 KB today**, projected **~41.5 MB at 1,000 lessons**.
- Blockly is bundled; Pyodide loads from CDN.

> **MEASURED 2026-08-21** (real `pnpm build`, `client/dist/assets`): `ProjectWorkspacePage` **1,586 KB raw /
> 442 KB gz** carrying all 13 stages + ConceptBeats · `blocks` (Blockly) 696 KB / **182 KB gz** · entry
> `index` 595 KB / **172 KB gz** · each of the 17 lessons its own chunk at **8–14 KB gz** · 48 JS files,
> 3.7 MB raw / 1.0 MB gz total. Two consequences: **(a)** the "content in the bundle" argument is about build
> output, not child transfer — lessons are already split; **(b)** the real prize is the 442 KB workspace chunk,
> so lazy stage loading + `manualChunks` + a CI size budget move into **P1 as a gate**, target **< 400 KB gz**.
> See [../plan/UNIFIED-APPROACH.md](../plan/UNIFIED-APPROACH.md) §C5.

**Still not measured** — deliberately not guessed: actual built JS/CSS byte size, first-load
transfer, TTI on a classroom device, step-transition timing, stage first-paint. **Phase 0 of
the roadmap is to measure these before optimising anything.** Method: `vite build` with
`rollup-plugin-visualizer` for composition, Lighthouse on a throttled profile for the student
route, and a `performance.mark()` pair around step transition and stage first-paint reported
through the existing `student_events` telemetry.

## 2. Budgets (proposed, to be ratified after phase-0 measurement)

Set on the **student play route**, since that is the one a child on school Wi-Fi loads:

| Budget | Target | Why |
|---|---|---|
| Initial JS (student route, gzipped) | ≤ 250 KB | shell + one surface, nothing else |
| Lesson manifest fetch | ≤ 20 KB | outline + first step only |
| Per-step payload | ≤ 40 KB | a step, not a lesson |
| Surface chunk (e.g. `stage:maze`) | ≤ 120 KB | loaded only when a step uses it |
| Blockly chunk | loaded only for `canvas` surfaces | a maths beats lesson must not pay for it |
| Step transition | ≤ 150 ms to first paint | it should feel like turning a page |
| Stage first interactive | ≤ 400 ms | the robot must be ready when the child is |
| Assets per step | ≤ 600 KB, preload next step only | classroom bandwidth is shared by 30 tablets |
| Sustained animation | 60 fps on the reference device | the robot moving *is* the lesson |
| Total per-lesson bundle | ≤ 400 KB content (excl. assets) | keeps 1,000 lessons cacheable |

**A budget nobody enforces is a wish.** Wire them into CI: a bundle-size check on the
student route, and the per-lesson budget as a compiler `prove` oracle (doc 04 §5), so an
author who adds a 4 MB PNG fails the gate rather than a classroom.

## 3. The seven performance moves, in order of payoff

1. **Get content out of the app bundle** (doc 04 §2). At 1,000 lessons this is worth ~41.5 MB
   of build output, ~1,000 build chunks, and — more importantly — removes content from the
   deploy critical path. Nothing else on this list comes close.
2. **Lazy-load surfaces and step templates from the registry.** `renderer: () => import(...)`
   in the template contract means an unused template costs literally zero bytes. Today every
   child downloads every stage. This is also the fix that lets the stage count grow from 13
   toward 40 without a linear cost to every learner.
3. **Split Blockly behind the `canvas` surface.** Beats-only and maths lessons never load it.
4. **Serve the manifest, then the step.** A 96 KB lesson is currently one fetch; a manifest
   plus the current step is ~20 KB + ~40 KB, with the next step prefetched during the
   celebrate/read moments when the child is not waiting on anything.
5. **Do the work in the compiler, once.** Resolved toolboxes, normalised boards, precomputed
   diagram geometry, derived teacher keys, generated check items — all computed at build time
   for 1,000 lessons instead of at render time on a tablet, 30 times per class, forever.
6. **Decompose the render-path god-files.** `ConceptBeats.tsx` (3,435) and
   `ProjectWorkspacePage.tsx` (2,215) are both a performance problem (everything re-renders,
   nothing memoises cleanly, no chunk boundary) *and* a throughput problem (every new template
   edits the same file, so parallel authors and agents collide). One renderer per beat kind and
   one module per surface fixes both at once.
7. **Asset discipline.** WebP/AVIF at authored sizes (the `gen-webp.py` habit already exists),
   sprite atlases per stage world, `alt` required by schema, dedupe by hash in the asset
   table, and never inline base64 into content payloads (already paid for once with an API
   body-cap failure).

## 4. Constraints any v2 renderer inherits

These are paid-for lessons, not preferences. Breaking them has broken production before:

- **No bundled emoji font.** Safari renders the COLRv1 subset blank and blanks maze sprites.
  OS-native emoji is deliberate.
- **No blanket `prefers-reduced-motion: { * }` reset.** It froze the educational animations.
  Motion that *teaches* is content; only decorative motion may be reduced (see §5).
- **No CSS `zoom` on `<html>`.** It breaks Blockly's `getBoundingClientRect` drag hit-testing.
  Any density/auto-fit work must use `transform`/layout, and any root-scaling change must be
  drag-tested on a canvas surface before merge.
- **API/serverless changes go through the release-verification protocol.** A content service
  is a deploy-affecting change: static-green is not shipped-working.

## 5. The modern-UI system

"Modern" here means *coherent, fast, age-appropriate and cheap to extend* — not a restyle.
Four pieces:

### a. A real token layer

The codebase already uses CSS custom properties (`--ctp-*`, `--snap-*`). Promote them into a
documented three-tier set: **primitives** (palette, spacing, radii, type scale, motion
durations) → **semantic** (`--surface-board`, `--text-instruction`, `--accent-correct`,
`--accent-wrong`) → **contextual** (per subject and per age band: a Grade-1 coding lesson and
a Grade-5 maths lesson can differ by token map, not by CSS fork). Contextual tokens are what
lets 1,000 lessons across subjects and ages feel like one product with different rooms rather
than one theme stretched thin.

### b. A step-shell component kit

The shell owns layout so templates never do: region frames, the instruction band, the hint
affordance, the run/check bar, the progress rail, the celebrate card, the teacher-key drawer,
the modal/overlay stack. Every step template composes from the kit; nothing positions itself.
This is the difference between ten templates that look like one product and ten that look like
ten interns.

Region layout should be **container-query driven**, not viewport-driven (the pattern already
used in the newer lessons): a surface reflows on the size *it* is given, so the same step works
in a 3-region desktop layout, a stacked tablet layout and a projector view without per-lesson
tuning.

### c. Motion with intent

Three named categories, each with its own rules — the distinction the reduced-motion incident
taught:

| Category | Example | Reduced-motion behaviour |
|---|---|---|
| **Teaching motion** | the robot walking, a fraction bar splitting, blocks snapping | **never disabled** — it is the content |
| **Feedback motion** | correct/incorrect pulse, XP fly-up, badge landing | shortened, not removed |
| **Decorative motion** | confetti, ambient parallax, idle sprite breathing | disabled |

Step transitions get one shared page-turn treatment so the whole catalogue feels like one
book. Celebration is where a kids' product earns its delight budget — spend it there, not on
ambient motion that costs frames on a classroom tablet.

### d. Age-band and classroom ergonomics

- **Touch targets** ≥ 48 px at Grade 1–2, ≥ 40 px above; primary actions never adjacent to
  destructive ones.
- **Reading level as a schema constraint, not a review note** — Grade-1 captions have a word
  cap and a syllable-ish limit, enforced by the lint stage. The same applies to the
  teacher-facing copy, which the ESL-teacher audience needs in plain English.
- **Text lives in the board, not over the navigation** — a real past bug (a `caption` on an
  interaction beat rendered over the nav and shrank the board). In v2 that is a schema
  constraint on the `interaction` beat kind, not a convention.
- **Independent operation for pre-readers**: audio-first instructions, tap-to-connect
  authoring, and no more than one decision on screen at a time.
- **Projector and low-end device modes**: high-contrast token map, and a reduced-effects
  profile that turns off decorative motion and shadow-heavy surfaces without touching
  teaching motion.
- **Accessibility**: focus rings that survive the token maps, keyboard reachability for the
  teacher surfaces, alt text required by schema, and colour never the only signal for
  correct/incorrect.

### e. Instrumentation, because at 1,000 lessons you cannot watch

> **CORRECTION (see [07 §F0](../findings/07-architecture-review.md)):** this section originally treated
> `student_events` as a working feedback loop. It is not. The table exists, but only **three**
> event types are ever emitted (`ai_call`, `upload`, `session_open`), and classroom progress is
> a **single snapshot row per student**, not a stream. The event contract has to be *built*
> ([08 §5](08-ai-native-and-learning-loop.md)), and it belongs in phase 1, not phase 8.

Once a real event contract exists, it gives the catalogue the feedback loop it needs: time on
step, retries per step, hint usage, abandon point, step-transition timing, stage first-paint.
Aggregated per template and per lesson, that answers the questions a content team lives on —
*which step in which lesson loses children*, *which template is slow on real devices*, *which
concept's check items are too hard* — and it turns content quality from an opinion into a
measurement.
