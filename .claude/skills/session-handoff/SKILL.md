---
name: session-handoff
description: Run the end-of-session close-out ritual so the next session/memory refresh is accurate — reconcile STATE.md (prod, hand-applied migrations, open PRs, branch map) against git/gh, update memory, and leave the tree honest. Use when wrapping up a work session, before a context refresh, or when the user asks for a handoff/status update.
---

# session-handoff

Keeps every future session grounded. Deploy = merge and migrations are hand-applied with no
staging, so `STATE.md` + memory ARE the operational record. If it isn't written down, the
next session re-learns it the hard way. (See CLAUDE.md §9.)

## Do this, grounded in actual `git`/`gh` output (never from memory)

1. **Reconcile `STATE.md`:**
   - `gh pr list --state open` → refresh the Open PRs table; drop any now-merged.
   - `git log origin/claude/relaxed-galileo-vspgn -1` → update the prod tip + what shipped.
   - **Any migration hand-applied to prod this session** → add a row to the migrations table WITH THE DATE. This is the single fact git cannot recover — do not skip it.
   - `git branch -a` → update the branch map: new / merged-and-deleted / diverged content branches. Note which are "port, don't merge."
   - Move finished items out of *Next-up*; add newly-parked work.
2. **Update memory** (`~/.claude/projects/-Users-suneetjagdev-class-lab/memory/`):
   - New durable facts: decisions made, gotchas paid for, findings CORRECTED (memory that turned out stale — fix it, don't leave both).
   - Delete memories proven wrong.
   - Update `MEMORY.md` index (one line per memory).
   - Convert relative dates to absolute.
3. **Leave the tree honest:** list every open PR + one line; state gate status truthfully
   (never "green" on a failing tree); flag anything known-broken with a tracked next step.

## Checklist to report back
- [ ] STATE.md: PRs, prod tip, **migrations (dated)**, branch map, next-up — all reconciled
- [ ] Memory: new facts written, stale ones corrected/deleted, MEMORY.md updated
- [ ] Open PRs listed with status; nothing claimed done that isn't verified

## Common miss
The **hand-applied migration** row. A code PR can be merged while its SQL is NOT yet run in
Supabase (or vice-versa). STATE.md's migrations table is the only place that truth lives —
always update it when you or the user runs SQL against prod.
