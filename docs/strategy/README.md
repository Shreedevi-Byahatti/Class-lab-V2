# ClassLab — Strategy Dossier

**The single place for what we know about scaling ClassLab, and what we decided
to do about it.** Built 2026-08-05 from six parallel code-grounded audits plus
live production data. Every claim in every file cites `file:line` or a query you
can re-run.

**Start here → [`08-decisions-and-sequence.md`](08-decisions-and-sequence.md)**
(the plan). **Argue here → [`01-production-reality.md`](01-production-reality.md)**
(the numbers).

---

## The numbers

1. **11%** — real trial-to-paid conversion (61 of 550 unique students), measured **outside** the product
2. **0** — of those 61 conversions the product recorded. The paid track has never been switched on
3. **75%** — rooms with exactly one student, in software built for classrooms
4. **19%** — children provisioned who never opened their link (nothing detects it)
5. **952 → 707** — enrollment rows to distinct children: the identity gap, in data
6. **90%** — trials taught on a single lesson (Robo)

> **Correction, 2026-08-05.** The first draft led with "0.5% conversion" and "73% one-and-done."
> Both counted database rows as customers — the `paid` rows are development test data, and a
> returning child appears as a brand-new row. See `01-production-reality.md` §0 and §7.

## The contents

| File | What it answers |
|---|---|
| [`01-production-reality.md`](01-production-reality.md) | What is actually happening in production — the funnel, room shapes, volume, what's taught. **The shared evidence base.** |
| [`02-operating-model.md`](02-operating-model.md) | Does the product match the business? (Scheduled 1:1 trials vs permanent group rooms.) Includes the measured cost of authoring a lesson. |
| [`03-paid-student-architecture.md`](03-paid-student-architecture.md) | The paid-student teardown: lifecycle, the credits economy, growth loops, cross-sell. |
| [`04-child-data-and-trust.md`](04-child-data-and-trust.md) | What child data is collected, exposed, sent to third parties, and whether it can be deleted. Facts for a compliance review — **not legal advice.** |
| [`05-class-day-reliability.md`](05-class-day-reliability.md) | What breaks during a live class — separated into "bites today" vs "bites at scale." |
| [`06-learner-and-wallet.md`](06-learner-and-wallet.md) | **The proposed model.** Two missing nouns that resolve nine problems. Becomes ADR-002. |
| [`07-projects-page-gaps.md`](07-projects-page-gaps.md) | The UI-layer audit of the Projects → Module → Lesson flow (46 gaps). Copied from the `agent/projects-phase2` branch. |
| [`08-decisions-and-sequence.md`](08-decisions-and-sequence.md) | **The plan** — verification, Phase 0 fixes, the five decisions, the order of work. |

## The one-paragraph version

The business converts about 11% of trial students to paid, and the product
recorded none of it — the paid track has never been switched on, so every
conversion happened in systems ClassLab cannot see. Three quarters of rooms are 1:1 while every room is
stamped `group`; a child gets a brand-new identity every session, so progress and
history are abandoned weekly; credits are a client-side prop the server has never
heard of; and the growth machinery — a public share player, a parent lesson
brief, "the screenshot parents send to grandma" — is **built and switched off**.
Two missing nouns (a **Learner** who survives across rooms and courses, and a
server-side **Wallet** with a real ledger) plus re-pointing what already exists
covers most of what the business wants. Before any of that: a handful of small
fixes that stop live data loss and stop a provider hiccup from locking every
child out of their lesson.

## Conventions

- **Facts cite `file:line`.** Anything uncited is labeled a proposal or an
  opinion.
- **Proposals are proposals.** Nothing in `06` or `08` has been decided.
- **Keep it current.** When something ships, update
  `08-decisions-and-sequence.md` with the outcome and the PR link. When a number
  changes, re-run the queries in `01` §7 and update it.

## Provenance

Six parallel read-only hunts (student lifecycle · credits/economy · acquisition
surfaces · class-day reliability · child-data inventory · operating model +
content velocity), each reading the real filesystem, plus live read-only queries
against production Supabase. No code was changed by this work. Related prior
docs: `docs/paid-experience/adr-001-paid-classrooms.md` (the paper design for
paid classrooms) and `docs/platform-state-2026-06-16.md` (the earlier
platform-wide audit).
