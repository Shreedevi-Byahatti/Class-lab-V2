# ADR-0004: Install the grounding layer now; defer the heavy agent-OS machinery

- **Status:** accepted
- **Date:** 2026-06-16
- **Deciders:** Suneet, Claude

## Context
A portable "Agent Operating System" guide proposes ten systems: a Truth-Contract
`CLAUDE.md`, a typed **memory** directory, a schema'd **handoff**, lifecycle
**hooks** (`SessionStart`/`PreCompact`/`post-commit`), a **skills** directory, ADRs,
a fixture-validated **eval harness**, plan discipline, adversarial verification, and
scheduled **watchers**. The initial instinct was to adopt all of it. Challenged to
justify per-project value, we re-examined: the AOS is tuned for **long, local,
single-machine agent sessions**; ClassLab's current cadence is **short, remote,
ephemeral cloud sessions** where `~/.claude` hooks don't even run, and there is no
local-dev substrate yet.

## Decision
Install only the grounding layer that earns its keep at our cadence **now**:
Truth-Contract `CLAUDE.md`, ADRs, a lightweight `STATUS.md`, a PR template, a
support matrix, and an adversarial critic-pass ritual in the gate. **Defer** the
typed memory directory, the lifecycle **hooks**, the **skills** directory, and a
fixture-validated **eval scaffold** to **Phase 2** (when local dev exists to run
them on and recurring use justifies them).

## Rationale
Apply the same test we apply to any change: *what failure mode does this prevent,
and do we have it at a rate that justifies the install cost?* The grounding pieces
prevent failures we actually hit this session (unverified claims, lost context, a
near-miss bad revert). The deferred pieces are machinery without a workflow to run
on yet — building them now would be cargo-cult.

## Consequences
- Phase 0 stays small and high-value. The deferred items are revisited at Phase 2,
  not dropped.
- Records the principle: do not adopt best-practice frameworks wholesale; adopt the
  parts whose failure mode we have.

## Alternatives considered
- Adopt the full AOS now → premature; hooks inert in cloud sessions, no substrate.
- Adopt none → loses the cheap, high-leverage Truth Contract; rejected.
