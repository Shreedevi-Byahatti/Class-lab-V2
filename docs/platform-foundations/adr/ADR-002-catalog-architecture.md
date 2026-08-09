# ADR-002 — Catalog architecture: authored JSON → generated artifact → one accessor seam

**Status:** accepted 2026-08-07 (Suneet: "this has to be solved on scale. I can't be changing
and setting this up again and again.") · **Owner:** platform-foundations cycle

## The question

Where does the truth about courses, modules and lessons live — and how do we make that answer
survive 15 → 500 lessons, 2 → N courses, and new consumers (admin tools, mobile, per-org
catalogs) **without ever rebuilding it**?

## The insight the decision rests on

What forces a catalog rebuild is never the storage — it is **consumers coupled to the storage**.
Nine surfaces today each hardcode their own lesson list (CF-1) precisely because there is no
interface between "what lessons exist" and "who wants to know". Move the truth and you rewrite
nine call sites again.

So the thing we freeze forever is small and cheap to keep stable: **the catalog interface**.
Storage stays free to evolve behind it, and no consumer ever changes again.

## Decision — three layers, one frozen seam

```
1 AUTHORING   client/src/data/projects/*.json     lessons carry their own course/module/
              client/src/data/modules/*.json      order/gradeBand/audience/status tags.
                                                  Reviewed, versioned, atomic with the engine.
                        │  build time
                        ▼
2 ARTIFACT    catalog.generated.json              compiled + integrity-checked by the
                                                  validate:lessons gate (every module pointer
                                                  resolves; every published lesson has a home;
                                                  id == filename; no dangling refs).
                        │  import
                        ▼
3 ACCESSOR    lib/catalog.ts  (client)            THE FROZEN SEAM. getCourses(), getModules(),
              api imports the same artifact       getLesson(id), courseOf(projectId),
                                                  lessonsFor({course, module, audience,
                                                  gradeBand, status}). Consumers import THIS
                                                  and never the raw JSON or the artifact.
```

*Refinement 2026-08-07 (expert review B3): accessor v1 signatures are enumerated from the
five real consumers before freezing, and every getter reads through a swappable snapshot —
so the seam can go async (overlay/DB-backed) later without a signature change.*

Rules that make it permanent:
- **No consumer reads storage directly.** Client pages, the API's entitlement checks, the
  board, future admin tools — all call the accessor. Enforced by review + a lint grep in the
  validator (`import .*catalog.generated` allowed only inside the accessor modules).
- **Ids are the contract** (ADR-001): course/module/lesson ids never rename. Everything else
  about a lesson may change freely.
- **The API imports the same artifact at build** (Vercel bundles `api/index.ts` standalone),
  so client and server can never disagree about what exists.

## The built-in evolution path (why this is "solved at scale")

When a *runtime* need arrives that static content cannot serve — publish/unpublish without a
deploy, per-org catalog visibility, pricing, A/B — we do **not** migrate the catalog. We add a
thin **DB overlay** keyed by the same ids:

```
catalog_overrides(entity_id text PK, status_override text, visible_to uuid[] null, ...)
```

The accessor merges overlay onto base at read time. The authored artifact remains the base
truth; the DB holds only operational deltas; consumers still call the same functions with the
same signatures. This is the standard static-base + dynamic-overlay pattern, and it is strictly
additive — a table and ~20 accessor lines, no consumer changes, no data migration, ever.

Growth math holds: 500 lessons × ~2 KB of catalog metadata ≈ 1 MB artifact — trivial at build
time, and the artifact ships only metadata (not lesson bodies) to surfaces that list rather
than play.

## Why not the alternatives

- **DB-first catalog:** rejected on evidence — the June attempt is stillborn in prod (1 row,
  0 readers). Under deploy=merge with hand-applied SQL, every new lesson would need a manual
  SQL step; content and engine could drift (a lesson referencing a stage the deployed engine
  lacks); validation moves from CI (blocking, cheap) to runtime (paged, expensive). Lessons
  here are *programs for the engine*, and programs ship with the engine.
- **Headless CMS:** an external dependency in the child's critical path, weaker integrity
  checking than our Zod gate, and it still needs the same accessor seam — so it buys nothing
  now and can still be slotted behind the seam later if authoring ever moves to non-engineers.

## What could ever force rework — and its answer

Only an **id rename** (ADR-001's one-way door: ids are frozen into `classes.module_id`,
`unlocked_projects[]`, `student_progress`, entitlements). Everything else — new fields, new
courses, storage moves, overlays — is additive behind the seam. That is the "never again"
guarantee: we are not betting storage never changes; we are making storage changes invisible.
