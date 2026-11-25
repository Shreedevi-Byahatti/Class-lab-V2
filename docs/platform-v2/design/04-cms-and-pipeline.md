# 04 — The CMS, the storage model, and the publishing pipeline

## 1. Five principles

1. **The CMS is a section of the app, not a separate product.** Adhyayan got this right
   (`learning-dashboard-fe/src/cms/`, route `/cms/*`): one deploy, and the authoring preview
   is *by construction* the real renderer. ClassLab already has seven `preview-*.tsx`
   harnesses proving the need; they should collapse into one CMS preview route.
2. **The compiler is the only door.** Content becomes visible to a child by passing the
   compiler's validate + oracle + lint phases. There is no second write path (Adhyayan has
   two — CMS direct and BE proxy — which is how invariants get bypassed).
3. **Published content is immutable.** Editing produces a new version. Nothing a child is
   mid-lesson on can change under them.
4. **Publishing is not deploying.** A content change must never require an app deploy, and an
   app rollback must never revert content. Today they are the same act; that is the biggest
   operational risk in the current design.
5. **Every content artefact is reviewable in isolation.** A board, a beat pack, a solution, a
   concept item bank — each is a diffable artefact with its own history, not a fragment buried
   in a 1,147-line file.

---

## 2. Storage and publishing

ClassLab already runs Supabase (Postgres) + Vercel. Nothing exotic is needed.

```
AUTHORING (mutable)                    PUBLISHED (immutable)                SERVING
┌──────────────────────┐               ┌───────────────────────┐            ┌──────────────┐
│ lessons              │  compile  ──► │ lesson_bundles        │  ────────► │ CDN / Storage│
│ lesson_sources (JSONB)│              │  (bundle JSON + hash) │            │  by hash     │
│ content_assets       │               │ lesson_versions       │            └──────────────┘
│ beat_packs / boards  │               │  (semver + status)    │                   ▲
│ concept_banks        │               └───────────────────────┘                   │
└──────────────────────┘                          │                        client fetches
                                        room_lesson_pins ────────────────► manifest, then steps
```

Suggested tables (sketch, not a migration):

| Table | Key columns | Purpose |
|---|---|---|
| `lessons` | `id`, `slug`, `subject`, `grade`, `concept_id`, `archetype`, `owner`, `current_version` | catalogue row |
| `lesson_sources` | `lesson_id`, `rev`, `source` JSONB, `author`, `created_at` | the terse authoring source, every save |
| `lesson_versions` | `lesson_id`, `version`, `bundle_hash`, `status`, `published_at`, `published_by`, `notes` | immutable published versions |
| `lesson_bundles` | `hash` PK, `manifest` JSONB, `steps` JSONB (or Storage pointer), `bytes` | content-addressed compiled output |
| `content_fragments` | `kind` (`board`/`beats`/`solution`/`narration`/`toolbox`), `id`, `rev`, `body` JSONB | the `$ref` targets, independently reviewable |
| `concept_banks` | `concept_id`, `facet`, `items` JSONB, `rev` | generated `check` items |
| `content_assets` | `id`, `path`, `kind`, `bytes`, `hash`, `alt`, `license` | art/audio by reference, never inline |
| `room_lesson_pins` | `room_id`, `lesson_id`, `version` | which version a class is running |
| `content_audit` | actor, action, before/after hash | ties into the existing `audit_events` habit |

Publish states: `draft → in_review → staged → published → archived`. This extends the
`status: published | teacher-preview | draft` field that already exists in
`ProjectSchema` — same vocabulary, now enforced server-side.

Four properties that matter for paid classes:

- **Pointer rollback.** Bad lesson at 10:04 on a Tuesday? Repoint `room_lesson_pins`/
  `current_version` to the previous version. Seconds, no deploy, no revert commit, no Vercel
  promotion. Compare with today: revert the merge and redeploy the app.
- **Version pinning per room.** A class mid-term keeps the version it started, so an edit for
  next term cannot change the lesson under a running cohort. Adhyayan cannot do this at all —
  editing a task changes what a child sees *now*.
- **Content-addressed bundles.** `hash` in the URL means aggressive immutable caching, and
  "which bundle did this child actually run?" becomes answerable — the question you need the
  moment a parent reports something odd.
- **Staging is free.** `staged` bundles are served to the staging app and to teacher-preview,
  with no branch dance. The existing `staging` branch workflow stops being the content path.

### Should content live in git or the database?

Both, deliberately: **the authoring source stays exportable to git** (review, diff, bulk
edits, agent workflows, backup), while **the serving path is the database + CDN**. A nightly
export of `lesson_sources` to a content repo gives code-review-grade history without putting
the serving path behind a deploy. Full debate in doc 06 §D1.

---

## 3. The CMS surface

Six screens. Everything below is a screen a content author actually needs at 1,000 lessons;
nothing is speculative.

1. **Catalogue** — filter by subject / grade / concept / archetype / status / template
   version; bulk actions (publish, archive, re-compile). This is also the "which lessons use
   `build@1`?" answer Adhyayan cannot produce.
2. **Lesson editor** — three panes: the **outline** (steps, drag to reorder, archetype
   badge), the **step inspector** (the generated form for that step's template), and the
   **live preview** (the real renderer, on the real bundle, at that step). A "source" tab
   shows the terse YAML/JSON for power authors, validated on save.
3. **Fragment library** — boards, beat packs, solutions, toolboxes, narration packs, with
   "used by N lessons" and a preview per fragment. This is where reuse becomes visible enough
   to actually happen.
4. **Concept map** — the registry as a graph: concepts, facets, prerequisites, coverage
   ("facet `repeat-pattern` is assessed in 34 lessons, `nested-repeat` in 2"), item banks.
5. **Asset manager** — upload, alt-text (required), dedupe by hash, usage, and the
   art-pipeline hooks. Assets are always referenced, never inlined — ClassLab has already
   been bitten by base64-in-payload hitting an API body cap.
6. **Publish & diff** — semantic diff between versions (steps added/removed, copy changed,
   board changed), the gate report (schema · oracles · lint · assets · coverage), and the
   rollback button.

### Authoring UX that makes 1,000 lessons plausible

- **Forms are generated from the template schema** (doc 03 §4). A new template ships with an
  editor the day it ships. This is the direct fix to Adhyayan's 28-of-46 gap.
- **Duplicate-and-retarget.** "New lesson from `tiny-l3`, concept `conditionals`" copies the
  *source* (120 lines), not the compiled 1,147. Most of a series is authored this way.
- **The archetype fills the blanks.** Choosing `story-build` pre-creates the step skeleton
  with the right templates in the right order; the author fills content, not structure.
- **Never author the same fact twice.** The teacher key derives from `solution`; check items
  derive from the concept bank; the finale derives from the narration pack. Every duplicated
  fact is a future inconsistency — ClassLab's `teacher-key` skill already encodes this rule
  ("answers derived from lesson data, never restated") and the CMS should enforce it
  structurally.
- **A JSON escape hatch, validated.** Keep raw editing (Adhyayan proves authors need it), but
  reject invalid saves instead of storing them and rendering blank in class.

---

## 4. Compile: the pipeline stages

```
source ─► resolve ─► validate ─► lint ─► prove ─► emit ─► publish
```

| Stage | Does | Fails on |
|---|---|---|
| **resolve** | archetype defaults, `$ref` fragments, variant overlays, narration packs, generated check items | missing fragment, unknown archetype, unknown template/version |
| **validate** | Zod per template + envelope; region legality; asset refs exist | schema errors, illegal region map, dangling asset |
| **lint** | content rules: reading level per grade band, caption length, copy conventions (no em dashes; no `caption` on interaction beats), teacher-key format, hint count, duplicate text across steps | rule violations (warn or error per rule) |
| **prove** | template oracles: forcing proofs, solvability, cheat-path search, quiz answerability | a build step passable without its concept; an unsolvable board |
| **emit** | normalise, split per step, hash, write bundle + manifest + catalogue index | — |
| **publish** | version row, status transition, cache invalidation, audit | gate failure, permission |

The same pipeline runs in three places, which is what keeps it honest: the CMS (on save,
fast subset), CI (on every content PR/export, full), and pre-publish (full, blocking).

---

## 5. Automated QA: the real unlock

At 22 lessons, QA is a human playing the lesson. At 1,000 it cannot be, and this is where
ClassLab already has an unusual advantage worth industrialising: **it already writes headless
proofs that a puzzle forces its concept** (`maze-check.mjs`, `nest-check.mjs`,
`shootout-*.mjs`, `archery-duel-proof.mjs`, `quiz-check.mjs`, `eval-lesson.mjs`).

Promote each of those from a per-lesson script to a **per-template oracle**:

| Oracle | Question it answers | Generalises |
|---|---|---|
| forcing | can the step be solved *without* the concept it claims to teach? | `maze-check`, `nest-check`, `shootout-vars-check` |
| solvability | does at least one legal program/answer win? | `maze-playtest`, `archery-playtest` |
| palette sufficiency | does the toolbox contain everything the solution needs? | `shootout-toolbox-check` |
| answerability | is exactly one option correct; are distractors mapped to misconceptions? | `quiz-check` |
| reachability | can a child reach every step (gates, prerequisites, dead ends)? | new |
| asset integrity | does every referenced asset exist, have alt text, and load? | `check-assets` |
| coverage / variety | does the lesson assess the facets it claims, without over-drilling one? | `eval-lesson` |
| perf budget | does this lesson's bundle + assets fit the per-step budget (doc 05)? | new |
| reading level | is the copy within the grade band's vocabulary/sentence limits? | new |

Run per lesson, in CI, for all 1,000, on every template change. **A template change that
breaks 40 lessons should fail in CI, not in a classroom.** This is the property that makes a
1,000-lesson catalogue maintainable, and it is the one thing Adhyayan has no version of.

Human review does not disappear — it moves to what humans are actually good at: is this
lesson *delightful*, is the story coherent, is the maths honest. The machine covers "is it
correct, complete, solvable, forced, on-budget and on-reading-level".

---

## 6. Throughput: what 1,000 lessons actually demands

Rough model, stated so it can be argued with (this is *inferred*, not measured):

| | Today (hand JSON) | v2 (source + templates) |
|---|---|---|
| New lesson in an existing series | ~1,147 lines authored | ~120 lines authored |
| Author-hours per lesson (content, not art) | 6–12 h | 1.5–3 h |
| Lessons/week, one author | ~4 | ~15 |
| To reach 1,000 lessons | ~5 author-years | ~1.3 author-years |
| QA per lesson | manual play + bespoke script | oracles in CI + spot human review |
| A change to a shared board | edit N lesson files | edit one fragment |
| Ship a copy fix to prod | app deploy | publish, seconds |

Even if these numbers are off by 2×, the shape holds: **the difference between v1 and v2 is
whether 1,000 lessons needs a team of 20 or a team of 5.** And the fixed costs (archetypes,
templates, oracles, item banks) are paid once and amortise across the whole catalogue —
which is why doing this at 22 lessons rather than 200 is worth a real pause now.

Roles the CMS should model: **author** (write, save, request review), **reviewer** (approve,
comment), **publisher** (publish, pin, rollback), **admin** (templates, concepts, archetypes).
Template and archetype changes are engineering, gated by code review; everything else is
content, gated by the pipeline.

---

## 7. Where AI fits (and where it must not)

The terse source format is what makes AI authoring safe, because a model emits ~120 lines of
constrained YAML against a published schema, not 1,147 lines of free-form JSON.

**Good uses, in rough order of value:**

1. **Draft a lesson source** from (archetype + concept + grade + story premise), then a human
   edits. The compiler is the guardrail: schema, oracles and lint all run before anything is
   publishable.
2. **Generate check items** into a concept bank, with distractors tagged to misconceptions —
   reviewed once per concept by a human, reused across many lessons.
3. **Copy-fit for the grade band** — rewrite a caption to Grade-1 reading level, or into the
   plain English the ESL-teacher audience needs.
4. **Art briefs and the art pipeline** (already exists via the sibling generator + `pib-art`
   flow): the source's `imageDescription` is the brief.
5. **Bulk mechanical migration** (v1 lesson JSON → v2 source), verified by an equivalence
   check: compile both and diff the rendered step payloads.
6. **Review assistant** — flag lessons whose oracle passes but whose story is incoherent, or
   whose difficulty curve regresses.

**Hard guardrails, all of them non-negotiable for a child-facing paid product:**

- Generation is **schema-constrained** and always passes the full pipeline before publish.
- **No AI-generated maths diagrams.** ClassLab's own confirmed design bar is that maths
  visuals are *coded* (the diagram widget kit), never generated. Keep that.
- **A human publishes.** AI may fill `draft`; only a person moves `in_review → published`.
- **Child-safety eval on every generated string** that reaches a child, per `CLAUDE.md`'s AI
  gate — plus the note already in `CLAUDE.md` that the existing AI-assist prompts still
  target a grades 9–12 audience and must be re-tuned for 6–8-year-olds.
- **Cost caps per author session** (the existing `limits.ts` pattern), and the caps must not
  live in serverless instance memory once this is a real authoring workload.

---

## 8. Deliberately not building

Naming the anti-scope now prevents the classic CMS death-march:

- **No visual drag-and-drop page builder.** Templates exist so authors don't lay out pages.
  Adhyayan's `templateOptions.styles` escape hatch is how a template system becomes a
  worse Figma.
- **No general-purpose workflow engine.** Four publish states, three roles.
- **No custom rich-text editor.** A constrained markdown subset mapped to widgets.
- **No branching narrative graph** (yet). Linear steps plus gates covers every lesson in the
  catalogue today; branching is a v3 conversation with real evidence behind it.
- **No multi-tenant white-label content** until someone asks with a contract in hand.
