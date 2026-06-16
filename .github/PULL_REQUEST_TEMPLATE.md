<!-- ClassLab PR — fill this in. See CLAUDE.md (Truth Contract + Release Gate). -->

## What & why
<!-- One or two sentences. Link the issue/ADR/PRD requirement if relevant. -->

## Risk tier
<!-- A = cosmetic/content · B = logic/UX · C = critical (data/auth/money/migration) · AI = prompt/model/tool. When in doubt, classify UP. -->
- [ ] A  [ ] B  [ ] C  [ ] AI

## The four risk questions
1. **Blast radius if wrong:** <!-- one student / all students / data / money / child-safety -->
2. **Reversibility:** <!-- one-command rollback? Leaves state behind (a migration)? NOTE: a code rollback does NOT undo a migration. -->
3. **How verified:** <!-- exactly what was run/checked, on what data/devices — paste output, cite file:line -->
4. **Blind spots:** <!-- what couldn't be tested here (real Safari, real load, etc.) -->

## Confidence block (required for >10 lines / new files)
- **Verified** (checked, with `file:line`/output):
- **Inferred** (believe, didn't check):
- **Guessing** (no basis — needs explicit OK):

## Gate checklist (check what applies to the tier)
- [ ] `pnpm -r typecheck` + build green
- [ ] Tests pass (a **new test covers the change** for Tier C)
- [ ] Manual local check (own browser/devtools)
- [ ] Visual-regression reviewed (UI changes)
- [ ] Preview reviewed on **staging** data
- [ ] Cross-device / real-Safari / real-Windows (per `docs/support-matrix.md`)
- [ ] Migrations: schema-diff vs prod = empty · backward-compatible · backup taken
- [ ] AI: quality + child-safety + cost eval passed
- [ ] **Adversarial critic pass** (Tier-C/structural)
- [ ] **Rollback identified** (tag / previous deploy / revert; DB restore note if needed)
