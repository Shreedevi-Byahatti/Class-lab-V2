# Agent OS install + prod hardening

**Date:** 2026-06-14
**Status:** Drafted, awaiting decisions from owner before execution
**Author session:** Claude (deep-research + agent-OS audit session)
**Pick-up cue:** Read this file top-to-bottom, answer the 6 open decisions in §4, then start at §7 "Next start point."

---

## 1 · Context

This plan exists because a 50+ notification deep-research session exposed two things at once:

1. **The ClassLab repo has zero Agent OS infrastructure** (no `CLAUDE.md`, no memory, no handoff, no ADRs, no eval harness, no plans dir). The agent's default behavior governed — which produced a 50-acknowledgment commentary spiral instead of the requested big-picture curriculum document.
2. **The session also shipped 30 commits to prod** (Vercel auto-deploys on push to `claude/relaxed-galileo-vspgn`), some of which were intermediate broken states (paint-rocket single-block experiment, orphan-block stripping) that briefly affected real users.

The owner asked: "what breaks in production, even a little" → we audited. Then "now plan the agent-OS integration" → we drafted + adversarially critiqued. Then "save it for tomorrow" → this file.

Reference document: the AGENT-OPERATING-SYSTEM.md guide the owner shared in-session (not committed to repo; recreate or fetch from owner if needed for context).

---

## 2 · Confirmed prod baseline (don't re-verify unless suspect)

All four checks ran 2026-06-14 ~22:11 IST. Healthy.

| Check | Result | Verified via |
|---|---|---|
| `library_assets` table exists | ✅ 4 rows | Supabase SQL editor: `select count(*) from public.library_assets;` |
| `classes` table has only `robo-big-day-out` (no v2 rows) | ✅ 16 rows, zero v2 | `select project_id, count(*) from classes group by project_id;` |
| `class-lab` storage bucket is Public | ✅ PUBLIC badge visible | Supabase Storage UI |
| `APP_ORIGIN` env var set in Vercel prod | ✅ Production + Preview | Vercel project env vars UI |

**One env-var question still open:** is `CLASSLAB_BYPASS_USER_ID` set in Production? If yes, it's a backdoor — must be deleted. Owner to scroll Vercel env vars and confirm absence.

---

## 3 · Outstanding prod risks (no P0; tail-risk hardening only)

| # | Issue | Severity | Where |
|---|---|---|---|
| A1 | `CLASSLAB_BYPASS_USER_ID` verification | 🔴 if present, 🟢 if absent | Vercel env vars |
| A2 | Finale fires one final time for already-completed projects | 🟡 acceptable as documented blip | `client/src/components/profile/ProjectCompletionCelebration.tsx` |
| A3 | Orphan `workshop_paint_rocket` blocks silently disposed | 🟡 narrow window probably closed | `client/src/components/workspace/AppLabPanel.tsx:245-251` |
| A4 | Concept mastery % shifts silently when project JSON tasks change | 🟡 latent | `client/src/lib/concepts.ts` |
| A5 | 1 credit lost if user hits Stop mid-paint | 🟢 rare | `client/src/lib/blockly/worker.ts:341-372` |
| A6 | Dead `canonicalProjectId()` alias (DB-verified unused) | 🟢 cosmetic | `api/_utils/projectAlias.ts` |

---

## 4 · Open decisions (answer before starting)

1. **`CLASSLAB_BYPASS_USER_ID` check** — scroll Vercel env vars; confirm absent or escalate as A0.
2. **Orphan-block strategy** (A3) — pick: leave silent / add console.warn / revert auto-strip and let modal show. **Default recommendation: console.warn.**
3. **`canonicalProjectId()` cleanup** (A6) — pick: remove now / keep with dated comment / leave alone. **Default recommendation: keep with dated comment (`// safe to remove after 2026-07-14 if no v2 rows reappear`).**
4. **`BACKLOG.md` resolution** — pick: absorb into `handoff/PROJECT.md` / split into issues+handoff+ADRs / keep as-is with clarifying CLAUDE.md rule. **Default recommendation: keep as-is + CLAUDE.md rule defining when to write to BACKLOG vs handoff vs ADR.**
5. **ADR list — any to add/drop?** Proposed 6: (1) persist namespace model, (2) slug stability, (3) finale-once-per-completion, (4) paint-rocket architecture, (5) kid-surface monetization bright lines, (6) data floor + auth.
6. **Sequence** — pick: Track A first (~70 min) / Track B first (~7-8 hr) / interleaved (B1+B1.5 first, then A, then rest of B). **Default recommendation: interleaved** — get the constitution in place so Track A is the first thing executed under the new discipline.

---

## 5 · Track A — Prod hardening (~70 min execution + ~15 min owner decisions)

### A1 · `CLASSLAB_BYPASS_USER_ID` check
**Owner action:** scroll Vercel env vars list. If variable not present → close item. If present → delete it, redeploy, then I do a one-line code check to confirm the bypass path is unreachable.

### A2 · Finale one-final-fire (accept)
**No code change.** Just confirm decision: the one-time pop on revisit for already-completed projects is acceptable and self-resolves after one visit per namespace. Alternative if rejected: one-line patch in `ProjectCompletionCelebration.tsx` that treats `completedAt && !celebratedCompletionAt` as already-celebrated. Recommended against — makes the rollout invisible.

### A3 · Orphan-block stripping (warn — default option)
**File:** `client/src/components/workspace/AppLabPanel.tsx` (~line 245).
Find the migration block in workspace-load. Add a single line before `b.dispose(false)`:
```ts
console.warn(`[ClassLab] stripped orphan workshop_paint_rocket block from project ${projectId} — see ADR-004`);
```
Run `pnpm typecheck`, manually verify dev still loads. No behavioral change for users.

### A4 · Concept mastery shift warning
**File:** `client/src/lib/concepts.ts`.
At module init (where `import.meta.glob` runs):
1. Compute a stable hash of the `(projectId → sorted taskIds)` shape.
2. Read prior hash from `localStorage["class-lab-task-shape-v1"]`.
3. If differs, `console.warn` with: previous shape, new shape, list of added/removed task IDs per project.
4. Write the new hash to localStorage.
~25 lines, no behavioral change. Paper trail for "when did mastery % silently move."

### A5 · Credit-on-stop guarantee
**File:** `client/src/lib/blockly/worker.ts`, function `flushRocketPaint` (~line 332).
Restructure to `try { spend; await gen } catch { refund } finally { ensure refund-if-spent-and-no-url }`. Effect: any path that aborts between `spendCredits` and successful `apiGenerateImage` (including worker `stop()`) triggers refund. ~10 lines changed. Add corresponding eval in B5.

### A6 · `canonicalProjectId()` cleanup (comment — default option)
**File:** `api/_utils/projectAlias.ts`.
Add 3-line comment at top:
```ts
// Kept as defensive safety net. DB migrated 2026-06-14 — verified zero v2 rows
// in `classes` + `student_progress`. Client-side localStorage merge remains in
// store.ts (browsers may still have v2 keys). Safe to remove this file after
// 2026-07-14 if no v2 rows have reappeared in DB.
```
Do NOT remove the client-side merge in `store.ts` — some browsers may still have v2 keys.

---

## 6 · Track B — Agent OS install (~7-8 hr execution + ~30 min owner decisions)

### B0 · Hook-firing spike (10 min) — gating uncertainty
**Goal:** determine whether `.claude/settings.json` project-level hooks actually fire in web Claude Code (ephemeral remote containers).
**Procedure:**
1. Create `.claude/settings.json` (or extend existing) with one `SessionStart` hook:
   ```json
   { "hooks": { "SessionStart": [{"matcher": "", "hooks": [{"type": "command", "command": "date > .claude/last-session-start.txt"}]}] } }
   ```
2. Commit + push.
3. End this session.
4. Owner starts a new session.
5. Check whether `.claude/last-session-start.txt` was written.
**If yes:** B2 hooks work as designed.
**If no:** Add CLAUDE.md rule "first action of any session: read `handoff/CURRENT.md`" as fallback.

### B1 · `CLAUDE.md` at repo root (45 min)
**Sections:**
1. **Truth contract (5 rules)** — view before claim; run before describe; confidence block before any change >10 lines (Verified / Inferred / Guessing columns with file:line cites); stop and push back when contradicting an ADR or deleting tests; end-of-task gates (typecheck + build + touched evals).
2. **ClassLab governance list** — `client/src/data/projects/*.json`, `client/src/data/concepts/registry.json`, `client/src/store.ts` persist keys, project slugs, `api/migrations/*.sql`, Supabase RLS, bucket name. Editing these = governance → ADR required before edit.
3. **Pre-irreversible-action list** — `git push --force`, schema migrations on prod, slug renames, persist-key changes, bucket changes, env var changes. Each requires explicit "yes" from owner in same turn.
4. **Communication discipline** — silent acknowledgment is default for background `<task-notification>` events. User-facing response only when blocker / completion / explicitly asked. Three same-class notifications → ask "should I keep absorbing or pivot?"
5. **End-of-task gates** — literal commands.
6. **BACKLOG vs handoff vs ADR routing rule** (per Decision 4).

Draft → owner redlines → commit.

### B1.5 · `plans/` directory + plan-then-critic rule (5 min)
This file is the first entry. Create `plans/README.md` describing format. Add paragraph to `CLAUDE.md`: any change >50 lines or any new file requires a plan file in `plans/<YYYY-MM-DD>-<slug>.md` + a separate critic pass before implementation.

### B2 · `handoff/PROJECT.md` + `handoff/CURRENT.md` + hooks-or-manual-read (60 min)

**`handoff/PROJECT.md`** — written once:
- Monorepo layout: `client/` (Vite+React+Zustand+TS), `api/` (Express+Supabase), `scripts/`, `prototypes/`
- Run commands: `pnpm dev` / `pnpm build` / `pnpm typecheck` / `pnpm -F @class-lab/client exec tsc --noEmit`
- Deploy: Vercel, production branch = `claude/relaxed-galileo-vspgn`, auto-deploy on push
- Supabase: project URL, env var names, bucket `class-lab` (Public), required tables (`library_assets`, `project_states`, `classes`, `student_progress`)
- Namespace model: `class-lab-v1` / `class-lab-v1:room-<id>` / `class-lab-v1:stu-<token>`
- Slugs in production: `robo-big-day-out` (only one currently shipped)
- Concepts catalog: `client/src/data/concepts/registry.json` — 205 entries, 6 active in shipped projects
- Hard rules: never push to `main`; never delete a migration file; never rename a slug without ADR + migration + client merge

**`handoff/CURRENT.md`** — schema from the Agent OS doc, seeded with state at end of 2026-06-14:
- Active threads: Agent OS install (this plan), curriculum doc (paused, TOC drafted, awaiting owner steer on section to expand)
- Mid-flight: none — last push `130bebb` (finale-once)
- Open questions: 6 decisions in §4 of this file
- Don't violate: no running commentary on background events; trust-positioning is strategic frame; no fake credentials in marketing copy
- Recent decisions: finale-once-per-completion; paint-rocket buffer-then-flush
- Next start point: (1) answer the 6 decisions; (2) if prod-fixes path, start A3; (3) if Agent OS path, start B0
- Files touched: this plan only
- Pointer to PROJECT.md

**Hooks (if B0 passed):** wire `SessionStart` → cat both files; `PreCompact` → instruct agent to flush `CURRENT.md`.
**Fallback (if B0 failed):** CLAUDE.md rule "first action of any session: read `handoff/CURRENT.md`."

### B2.5 · `memory/` directory with 4 seed files (30 min)
Each follows doc's frontmatter format (`name`, `description`, `metadata.type`).

- `01-no-running-commentary.md` (feedback): silent acknowledgment default; why = 50-notification spiral failure; how to apply = absorb silently unless blocker/completion/asked.
- `02-trust-positioning.md` (project): trust + curriculum + cohort is strategic frame; every operational commitment doubles as marketing; why = market context where every Indian comp burned trust.
- `03-bright-lines.md` (project): hard "never" list for kid product surfaces — no IAP, no variable-ratio rewards, no member-only visible to non-members, no fake testimonials, no personified conversational AI tutor under-13, no plaintext passwords, no kid PII beyond required. Why = regulatory floor (COPPA 2.0, CA SB 243, UK ICO Children's Code) + category trust positioning.
- `04-codingal-is-cleanest-india-comp.md` (reference): Codingal cleanest reputation Indian live-class comp, but caveats — recent 20% layoff per TechCrunch 2024 tracker, transparent pricing real but they DO sell large packages. Use as positioning reference, not safe-to-copy.

Plus `memory/MEMORY.md` index with one-line pointer per file.

### B3 · 6 backfill ADRs + resolve `BACKLOG.md` (90 min + 10 min)

For each ADR, ~30-50 lines: Context / Decision / Rationale / Failure that prompted it / Status.

- `decisions/ADR-001-persist-namespace-model.md` — read `store.ts` partialize, document namespace split rationale (isolation, refresh independence).
- `decisions/ADR-002-slug-stability.md` — rule: slugs are governance. Rename = ADR + SQL migration + client merge + optional runtime alias + post-migration verification. Failure case: robo-big-day-out-v2 → v1 mid-session.
- `decisions/ADR-003-finale-once-per-completion.md` — read `ProjectCompletionCelebration.tsx` + `celebratedCompletionAt`. Decision: persistent per-completion flag, reset by `resetProject()`. Failure case: in-memory `lastSeen` re-firing every reload.
- `decisions/ADR-004-paint-rocket-architecture.md` — read `worker.ts` paintBuffer + flushRocketPaint. Decision: 3 input blocks → buffer in worker → done-handler flushes → 1 prompt → 1 image → 1 credit. Failure cases: per-block 3× cost; single-field block UX (reverted twice).
- `decisions/ADR-005-kid-surface-monetization-bright-lines.md` — codify memory file `03-bright-lines.md` as decision. Reference FTC v. Epic $520M, CA SB 243, COPPA 2.0.
- `decisions/ADR-006-data-floor-and-auth.md` — minimal kid PII; argon2 hashing for any future passwords (currently anon Supabase); breach-72h commitment; reference iD Tech 2023 plaintext-password breach.

`BACKLOG.md` per Decision 4.

### B4 · One skill: `migrate-persisted-state` (45 min)
**Path:** `.claude/skills/migrate-persisted-state/SKILL.md`
**Procedure encoded:**
1. First stop: read `decisions/ADR-002-slug-stability.md` + `handoff/PROJECT.md` for current slug/key list.
2. Plan: write plan file in `plans/` enumerating what changes, who's affected (DB rows / localStorage / cached toolboxes), migration + rollback strategies.
3. Implement: server migration SQL → client merge logic → orphan-stripping if applicable → ADR update → eval added → manual prod-state check before push.
4. Gates: new eval passes against `valid/` fixture + fails against `invalid/` fixture. Typecheck + build. Manual dev verification.
5. After push: poll Vercel deploy status; run prod-state verification queries; update `handoff/CURRENT.md`.
Plus `reference/` subfolder with SQL templates + merge-logic patterns from this session.

### B5 · Eval harness with fixtures (120 min)
**Layout:**
```
client/src/eval/
├── run.ts
├── checks/
│   ├── project-schema-valid.ts
│   ├── workshop-blocks-reachable.ts
│   ├── concept-registry-references-resolve.ts
│   └── slug-stability.ts
└── fixtures/
    ├── valid/
    │   ├── project.json
    │   └── toolbox.json
    └── invalid/
        ├── project-missing-required-slot.json
        ├── project-broken-concept-id.json
        └── project-renamed-slug.json
```

Each check ~40 lines. Pattern: load fixture, run check, assert pass on `valid/` + fail on `invalid/` (catches silent eval-rot).

Hardest: `slug-stability.eval.ts` — diffs current `data/projects/*.json` slugs against `decisions/SLUG-MANIFEST.json` (single entry: `["robo-big-day-out"]`). If a slug changes without manifest updated in same commit, check fails. Structural prevention of v2→v1 repeating.

Wire `"eval": "tsx client/src/eval/run.ts"` into root `package.json`. CLAUDE.md end-of-task gate includes `pnpm eval`.

### B6 · Vercel deploy-status check (30 min)
**Path:** `scripts/check-deploy.sh`
Takes commit SHA, polls Vercel API for deployment status for `claude/relaxed-galileo-vspgn`. Returns 0 on green, non-zero on red.
CLAUDE.md end-of-task gate: after `git push`, run script before reporting "done."
Alternative if no Vercel token: agent opens browser URL + asks owner to confirm green visually.

---

## 7 · Next start point (for tomorrow's session)

When picking this up:

1. **Re-read this file top-to-bottom** (~5 min).
2. **Answer the 6 decisions in §4.** Default recommendations are in each.
3. **Confirm `CLASSLAB_BYPASS_USER_ID` is not present in Vercel prod** (A1 closeout).
4. **Pick sequence** (Decision 6). Default: interleaved.
5. **If interleaved (recommended):**
   - First: B0 (10 min hook-firing spike) — determines whether B2 design works.
   - Second: B1 + B1.5 (~50 min) — get the constitution in place.
   - Third: Track A (~70 min) — execute prod hardening under the new discipline. This is the first proof the system works.
   - Fourth: B2 onwards in order.
6. **If Track A first:** start at A3 (orphan-block warn), then A4, A5, A6 in order. ~70 min.
7. **If Track B first:** start at B0. ~7-8 hr total over multiple sessions.

**Do NOT start without owner present** for any of: (a) push to remote, (b) any governance-list edit, (c) any pre-irreversible-action item.

---

## 8 · Estimated total

- Track A only: ~70 min execution + ~15 min owner decisions = **~85 min**
- Track B only: ~7-8 hr execution + ~30 min owner decisions = **~8 hr**
- Both (interleaved, recommended): **~9 hr total, splittable across 3-4 sessions**

---

## 9 · References

- Owner-shared `AGENT-OPERATING-SYSTEM.md` (not committed; recreate if context needed)
- This session's audit findings (in chat transcript, not separately persisted yet)
- Recent commits: `130bebb` (finale-once) is the last push as of this plan
