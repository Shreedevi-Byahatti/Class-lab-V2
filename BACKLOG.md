# Backlog

Deferred work — things intentionally postponed, with enough context to pick up later.

## Rename the Module 7 lesson ids from `blip-l*` to `hatch-l*` (before publish)

The five AI Studio lessons ship as `blip-l1-hatch` … `blip-l5-break-it`, so their
URLs read `/projects/blip-l1-hatch` although the bot has been Hatch for weeks and
no on-screen copy says blip. Suneet deferred the rename on 2026-09-14 so the
production PR (#125) could merge as verified. It MUST happen before any of the
five flips to `status: "published"`: ADR-001 freezes an id at first publish
(`scripts/gen-catalog.mjs` tombstone rule), after which a rename needs an alias.

Proposed ids: `hatch-l1-crate`, `hatch-l2-feed-it`, `hatch-l3-train-test`,
`hatch-l4-new-eyes`, `hatch-l5-break-it`. Scope measured on 2026-09-14: 39 files,
476 occurrences, 10 files renamed (`client/src/data/projects/blip-l*.json` and
`*-slides.ts`), the catalog lock regenerated (`node scripts/gen-catalog.mjs`), the
concept index regenerated, the sibling list in `client/src/lib/blipCarry.ts`, the
`blip-` prefix gate in `ConceptBeats.tsx` (`CommitRecallFig`), the harness maps
(`preview-beats.tsx`, `preview-key.tsx`, `preview-trainer.tsx`), the playthrough and
check scripts, the onboarding routing, `how-ai-works.json`, and the staging
`student_progress` rows keyed by the old ids (test data only). Then every gate again:
`validate:lessons`, `eval:trainer`, the 29-step playthrough, the four browser checks.

## Clickable project chips in concept bodies

The Markdown renderer (`client/src/lib/markdown.tsx`) recognizes `## In <Project>`
headings (currently just "## In Robo") and renders them as a presentational chip
(icon + "In" + project title). The data already includes the project id —
`PROJECT_CHIPS[key].id` — so wrapping the chip in a `<Link to={"/projects/" + id}>`
makes it deep-link to the project workspace. Two-line change; left as a follow-up
because today concept bodies are read in a side drawer that would need to know
to close on navigate.

## Project sharing

Project sharing is not built yet. The Share flow and its API route were
disabled earlier (the `/api/applab` route returns 404; the Share UI is
removed). When sharing is built, revisit the spots that were softened so
they don't promise a feature that doesn't exist:

- **Step 12 "shipping" concept slide** (`robo-big-day-out-v2.json` task `wrap`,
  and `ConceptBeats.tsx` `ShipLifeScene`). "Shipping" was reframed around
  *finishing/saving* because we can't yet let kids share. When sharing lands,
  restore the "share it with the world" dimension:
  - `ShipLifeScene` third card: `🏁 finished it` → `🌍 share it`.
  - Beat `ship-life` caption: "You **finished** it — that's shipping!" →
    "Finish + share = **shipping**!"
  - Beat `ship-life` say: re-add "Now you can share it!".
  - Task `wrap` theory body: the "shipping = building all the way to DONE"
    line can go back to "…and letting it exist in the world."

## localStorage quota crash — unbounded `whiteboardSnapshots` (P1)

A heavy account can freeze the ENTIRE app (all navigation dead, login click
does nothing, logout loop). Root cause: `union()` in `client/src/store.ts:1254`
dedups with `Array.from(new Set([...a, ...b]))`, which for `whiteboardSnapshots`
(objects `{url, ts, taskId}`) compares by **reference**, not value. Every
local⟷server sync re-appends the whole array, so one snapshot duplicates
without bound until `class-lab-v1` blows past the ~5 MB localStorage quota →
`QuotaExceededError` on every `setItem` → every state-writing click handler
throws → UI frozen. The server also 413s the oversized payload
(`/api/state/:id`). Diagnosed 2026-07-16 on Suneet's own test account (the
`whiteboardSnapshots` array held the same snapshot URL hundreds of times);
NOT caused by the L6/L7 releases (blame on those lines: Paul, 2026-05-24 /
06-06). Immediate per-tab relief = dedup `class-lab-v1` in the console or
Clear site data.

**Fix (Blast B — store logic on a live persist path, wants a test + the gate):**
1. Dedup `union` **by value** for object arrays (key on `ts|url`), not by `Set`
   reference — or special-case `whiteboardSnapshots` in the merge at
   `store.ts:1346`.
2. **Cap** `whiteboardSnapshots` to the last ~20 per project (append at
   `store.ts:1097`).
3. **Guard the persist `setItem` in try/catch** so a quota overflow drops the
   oldest snapshots and keeps going instead of crashing the whole app — this is
   the bit that turns "one big array" into "entire product frozen"; fixing it
   makes the app resilient to this whole class of bug.
