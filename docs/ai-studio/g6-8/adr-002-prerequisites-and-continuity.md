# ADR 002 · Two questions that were being asked as one

**Status:** accepted, 2026-09-23 · **Decides:** what the G6-8 lessons may assume a child
has already done, and what has to persist between them.

## The framing error

A design review asked whether `coding-g6-8-paid` "ships standalone, or as the back half of
a 150-class band". That was posed as a choice. It is not one — those are the same
trajectory seen at two different times, and asking it that way bundled two unrelated
problems into one decision.

## Decision 1 · The band is real, and AI Studio is being built first

**Suneet, 2026-09-23:** *"module 7 is the back half of the 150 classes that i'll eventually
build. but i just wanted to start with the AI Studio lesson/modules first."*

So the prior modules are **intended**, not missing by accident, and the lessons may keep
referring to them.

**Measured blast radius:** 6 of 81 child-facing steps assert a prior module, across 5 of
20 lessons — `module 5` (7 mentions), `module 2/3/4/6`, and the "fifty classes with AI
switched off" opening. That opening is the module's best moment and pays off the
curriculum's own AI-restriction promise; it stays.

**Consequence:** no rewrite. The dependency is recorded here so that if AI Studio is ever
sold to a cohort that has not taken classes 1-65, it is a known, bounded, six-step
decision rather than a discovery.

## Decision 2 · Continuity inside AI Studio is a separate, live defect

This is what was wrongly attached to the question above, and it is true **regardless** of
whether modules 1-6 exist:

```
agent-l8  · write-spec   asks the child to write 4 fields of their Agent Card
agent-l10 · finish-card  hands back 8 fields, ALL blank, and cites lessons 2, 5, 7 and 8
                         while reading nothing the child saved in any of them
```

Ten lessons, and the child's own work does not survive between two of them. Module 9's
plan then depends on "the agent from module 7, the app from module 8" — a spine across
*modules* when the spine does not yet hold across two *lessons*.

**So the ledger is a prerequisite for Module 9, not a polish item**, and it is unblocked by
Decision 1. The G1-2 modules already solved this (`doodle` carries a ledger between
lessons); the machinery exists and was specified for this band in
`engineering-track.md`, then not built.

## What this ADR does not decide

Whether the ledger is store-backed, `outputs`-backed, or a file the child's own code reads.
That is the next design call, and it should be made before Module 9 is authored rather than
discovered during it.
