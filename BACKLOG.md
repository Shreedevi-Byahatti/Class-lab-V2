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

### Platform-wide: every module's final lesson delivers a shareable portfolio artefact (logged 2026-10-08)

Suneet, 2026-10-08: each module's final lesson must deliver a **shareable artefact in the child's portfolio**
(the curriculum's per-module "what they make", e.g. Teach the Machine: "an AI that recognises their own
drawings, and a list of what confuses it"). This is one platform feature, built once, used by every module.
Teach the Machine lesson 10 is blocked on it (docs/ai-studio/g1-2/teach-the-machine-redesign.md).

**Waiting on this feature (logged 2026-10-12):**
- **How AI Actually Works (G3-5, Module 7) lesson 9, Drop Day** (`blip-l9-drop-day`). Suneet first deferred
  the lesson ("skip the portfolio lesson for now, as we did for grade 1-2"), then the same day asked for the
  Module 7 capstone to be completed. So the LESSON is rebuilt on My Hatch (branch `agent/hatch-m7-slice`,
  `docs/ai-studio/hatch-m7/batch-4-plan.md`). Its artefact, "My Exhibit", is saved in the child's ledger
  and shown in the lesson: the current My Hatch version, its current report, the visitor (or labelled solo)
  test, the keep-or-change decision and one honest explanation of its limits. What waits for THIS feature
  is only putting that artefact in the portfolio: a portfolio entry, print/download, and any share link
  with adult approval. Nothing in L9 promises a link.
- **Module 8 (the Buddy Card module, not started) lesson 8, The Learner Test** (was "The Classmate
  Test"), when M8 is built.

**Module 8 peer access (deferred by Suneet, 2026-10-13: "keep it single user only").** The kit's M8 L8
lets a classmate try the child's study buddy. For the first release L8 is a labelled self-review: the
child tests their own buddy as the learner, with no second person in the app or on paper ("it will take
up extra time in class too"). Building peer
access later needs a server-enforced guest grant (scoped to one card revision, short expiry, no access to
the builder's history or card; the design sketch was in `docs/ai-studio/hatch-m8/step-by-step.md` before
the decision), a Release Gate C + AI review, and P18 permission tests.

What exists today (verified in code on prod `d2d8cf73`):
- **Public link: does not exist.** The only public route is `/u/:handle/a/:slug` (`AppPlayerPage`), and
  `api/_routes/applab.routes.ts:15-20` always answers 404 ("share player is not available in this build");
  the Share button is hidden (`AppLabPanel.tsx` `[share-ui]` marker).
- **Download a file: exists for web lessons.** `client/src/lib/webDownload.ts` saves a self-contained `.html`
  (Build Your Planner's ship-it step and its "Download my planner so far" milestone card).
- **Print one page: exists for Module 7.** `client/src/components/workspace/GhostMapModal.tsx` prints a
  one-page "where it gets confused" report built only from the child's own data (print CSS +
  `window.print()`). This is the closest existing pattern to a portfolio artefact.
- **Portfolio page:** `/portfolio` lists projects the child opened; it has no share, download or print.
- **Teacher view of a child's work:** exists for Teach the Machine (`components/rooms/DoodlePeek.tsx`); the
  doodle ledger already rides the server progress blob.
- **Students saving files to the server:** `POST /api/play/output` and `GET /api/play/outputs` exist (no
  public URL).
- The Teach the Machine L9-L10 copy promises "approved by an adult" and "a link when it works"; nothing reads
  the exhibit state and no approval UI exists.

To decide before building:
- the share model (private portfolio page + teacher-approved link, and/or print and download for home);
- child safety: no real names (the L9 maker-name field accepts a full real name today), adult approval, and
  revocation; module 15 "Safe and Kind Online" teaches the habits, the platform must enforce them;
- what an artefact is per module (a rendered page from the child's own record, like the Ghost Map, rather than
  hand-authored copy);
- storage and moderation for anything a child draws or writes.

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
