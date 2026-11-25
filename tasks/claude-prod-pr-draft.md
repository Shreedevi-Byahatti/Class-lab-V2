# PR draft — Code Your Hero Comic: reliability + lesson-fix package (NOT opened; Suneet decides)

Branch `agent/student-output-persistence` @ `18e9b812` → base `claude/relaxed-galileo-vspgn`.
Staging has carried every commit; Codex's final pass (2026-09-15, `tasks/codex-final-staging-checks.md`)
closes the bounded package's validation. Open with:

```bash
gh pr create --base claude/relaxed-galileo-vspgn --head agent/student-output-persistence --title "Code Your Hero Comic: output freshness, student saves, honest grading, AI recovery" --body-file tasks/claude-prod-pr-draft.md
```

## Summary

Six defects from the teacher feedback report, each reproduced before it was fixed and verified live on
staging by an independent reviewer:

1. **Output freshness** — a rerun's corrected image/PDF now replaces the saved one and feeds the next
   step; provenance comes from the runtime's own write funnel plus content identity, not filenames.
2. **Student saves** — students could not persist code outputs at all (the save hit a teacher-only route
   and 401'd). New `/api/play/output|outputs` routes, rehydration after reload, complete-list invalidation.
3. **Teacher regeneration identity** — first: stale/duplicate previews fixed; then, when the fix itself
   overwrote a kept picture, replaced by one object + one row per generation.
4. **Honest completion checks** — steps 7/8 grade the picture (quadrants; three text bands), refuse a file
   the run did not write; equivalent code passes; cover text no longer overlaps.
5. **Quick checks** arrive fresh per step (the answer panel was reused across steps).
6. **AI recovery** — a failed generation stays on screen with Try again / Change the words / Use the
   sample picture; a new picture is checked before its step counts; a kept picture is never replaced
   silently; sample art is a real path.

## Blast radius: **C** (api routes, storage writes, money-adjacent AI flow, lesson data)

- `api/_routes/play.routes.ts` (+3 student output routes), `api/_routes/tools.routes.ts` (`/output`
  replace-not-duplicate with cache 0 + `?v=`; `/image` one object+row per generation),
  `api/_routes/library.routes.ts` (alias-aware delete keyed by storage path, aborts on lookup error),
  `api/_utils/storage.ts` (cache-control parameter, folder helpers), `api/_utils/limits.ts`
  (`studentOutputsPerHour`), `api/_generation/imageGenerator.ts` (cache-control parameter).
- Client: `pyodide.ts` grader + write tracking, `store.ts` (output hashes, project hydration merges, art
  decisions), `ProjectWorkspacePage.tsx`, Files/Console/Lightbox/ArtCheckCard components,
  `hero-comic-studio.json` validators + cover copy + `artCheck`, schema (`cta.artCheck`).
- **No migrations. No env/secret changes. `vercel.json` untouched.** `package.json` only adds eval scripts.

## Reversibility

Code-only: rollback = revert the merge commit (Vercel redeploys). Data left behind is additive and
harmless: per-generation storage objects under `users/<uid>/projects/<p>/assets/`, student output objects
under `students/<sid>/<p>/outputs/`, and three new optional maps in the project jsonb blob
(`acceptedArt`, `artDecisions`, `artRequests`, `outputHashes`) that old code ignores. Existing rows at the
old stable paths still resolve. A code rollback does not delete stored objects; none need deleting.

## How verified

- Independent live staging passes (Codex): ten-step lesson walkthrough; student output matrix (two
  students, deletion/reset); teacher freshness/duplicates; steps 7/8 messages; quiz freshness; cover
  spacing; identity (keep A → generate B → A used until accepted → Keep mine survives reload → accept C
  switches, pixel-fingerprinted through Python); failure card / Try again / Change the words (prompt
  retained) / sample fallback; `verify-release.mjs` RELEASE OK 10/10 on staging.
- Suites (all green at `18e9b812`): `eval:outputs` (freshness, superseded rules still fail 13),
  `eval:provenance` (real Pyodide), `eval:faults` 25/25 (real handlers over HTTP, historical handlers as
  controls), `eval:predicates`, `eval:browser` (E2/E3), `eval:grader` 43/43 + `eval:grader:browser` 12/12
  (real Pillow in Pyodide), `eval:art` 16/16; `pnpm typecheck`, `pnpm build`, `pnpm validate:lessons`.
- Release-verification protocol for this merge: run `node scripts/verify-release.mjs <vercel-preview-url>`
  on the PR preview **before** merging, and against production **after** (it now probes
  `/api/tools/image` unauthenticated → 401, the route that imports `node:crypto`).

## Blind spots (stated, not hidden)

- Overlength-prompt failure text shows truncated Zod JSON; recovery works, copy needs a plain-language
  follow-up (client `legibleGenError` mapping).
- Inline PDF viewer can render blank in some embedded browsers; the lightbox now offers Open/Download.
  Cause not established.
- Two Runs sat on "Running…" once during Codex's pass with no error captured; a fresh run took 2s. Cause
  not established; not attributed to this change and not generalised to classroom devices.
- Student route: generated pictures are not rehydrated after reload (pre-existing; the lesson is
  teacher-preview). Rejected/superseded pictures are never garbage-collected from storage.
- Client abandons a student image call at 150s; the server may still finish and charge. In-memory spend
  caps remain approximate across instances (pre-existing design).
- Steps 5/6/9 completion is still presence-based (an old `comic.pdf` plus a run that saves nothing
  passes step 9); not in the report's confirmed list.
- Not in this package: async failure correlation/status (task 5), Foundation/Core/Extension milestones
  + commit-beat check (9), explanation rewrites (10), project-choice guidance (11), keyboard/assistive
  audit (12), the lesson copy that still promises the AI "keeps your hero identical", pale-art contrast.

🤖 Generated with [Claude Code](https://claude.com/claude-code)
