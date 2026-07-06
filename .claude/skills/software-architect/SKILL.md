---
name: software-architect
description: Plan an implementation grounded in the real codebase before writing it — map the blast radius, weigh approaches, write the confidence block, and produce a milestone plan with checkpoints. Use for any non-trivial change, a new feature/subsystem, a migration, or when the user asks to "plan properly / how should we do this."
---

# software-architect

Plan against the actual code, not a mental model. The costly mistakes here came from asserting
an unverified cause — so grounding IS the architecture step.

## Before proposing anything
1. **Ground the current state:** read the relevant files + `STATE.md` (what's in prod, which
   migrations are applied, branch map). Grep the symbols you'll touch across the repo to find
   the real blast radius (a store/schema/PK change ripples).
2. **Confidence block** (CLAUDE.md §1.3): three honest buckets — **Verified** (checked, with
   file:line/output) · **Inferred** (believe, didn't check) · **Guessing** (needs an OK).
3. **Weigh ≥2 approaches** when a second viable one exists; recommend one, say why. Push back
   if the ask contradicts a prior decision or doesn't actually make the product better.

## The plan shape (for anything beyond a trivial edit)
- **Milestones**, each with a **checkpoint** (how you PROVE it works — typecheck/build/validate/
  eval exit codes, a diff review, a dry run) and a **debug step** (what you do if the checkpoint
  fails). One PR per milestone, small + reviewable + revertible.
- **Blast radius / reversibility / how-verified / blind-spots** for each (a code rollback does
  NOT undo a migration).
- **Rollout order** when code + hand-applied SQL interact: is the code safe on the current prod
  schema? Name the apply sequence.
- **Sequence by risk + dependency:** foundation first, the risky/irreversible piece last and
  most carefully.

## Decisions get written down
When a change alters the contract / data model / "what gets built and how," write an ADR-style
note in `docs/` BEFORE coding (e.g. `docs/paid-experience/adr-001-paid-classrooms.md`). Then
it's normal engineering → PR + gate.

## Classify the change (drives the gate — CLAUDE.md §2)
A (cosmetic/content) · B (logic/UX) · C (DB/auth/money/AI/API contract → adversarial critic
pass + backup + rollback). When in doubt, classify up. Invoke the `qa` skill for B/C.
