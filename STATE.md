# STATE — current situation (living doc)

**Last updated:** 2026-07-06 · **Update cadence:** every session close (see CLAUDE.md §9).

**What this is:** the single source of *current truth* — what's live, which migrations have
been hand-applied to prod, what's in flight. `CLAUDE.md` is the *constitution* (stable rules);
this is the *status* (volatile). Verify anything load-bearing against `git`/`gh` before acting —
this is a snapshot, not live state.

---

## 🟢 Live in production
- **Deploy branch (Vercel Production):** `claude/relaxed-galileo-vspgn`. **Merge = ship in ~30–60s.** No staging — the PR review IS the gate.
- **Tip:** `1ac2f48` (PR #17).
- **Shipped lessons** (`client/src/data/projects/index.json`): `robo-big-day-out`, `tiny-l1-signal`, `tiny-l2-kitchen`, `tiny-l3-loops`. **L4–L10 are NOT shipped.**
- **Features live:** paid **Classrooms** (demo/paid split · teacher lesson-unlock · per-lesson progress) · live quiz answers in the teacher peek panel · land-on-LabConcept after finishing a puzzle.

## 🗄️ Migrations applied to prod  (hand-applied → invisible to git → TRACK HERE)
| Migration | Applied? |
|---|---|
| 001–008 (classroom, rooms, blocks_by_task, library, completed_at, org/audit, role_default, bug_reports) | ✅ Assumed applied (prod is functional; not re-verified per-file) |
| 002_slug_rename_robo | ✅ Applied — `student_progress` canonicalized (confirmed via 005 header) |
| **006c_tighten** | ❌ **NOT applied — FOOT-GUN, do NOT run** (its FK re-adds break classroom create + progress) |
| **012_paid_classrooms** Phase A + B | ✅ Applied |
| **012 Phase C** (`student_progress` PK → `(student_id, project_id)`) | ✅ Applied **2026-07-06** — per-lesson progress is live |

## 🔀 Open PRs
| # | Title | Branch |
|---|---|---|
| 9 | cohort + subscription docs (ideation) | `agent/cohort-experience-ideation` |
| 6 | curriculum researcher brief | `agent/curriculum-brief` |
| 2 | Phase 0 — foundations | `agent/phase-0-foundations` |

## 🌿 Branch map
- `claude/relaxed-galileo-vspgn` — **production**. Never push directly; PR only (pre-push hook enforces).
- `main` — legacy, ~stale, **not deployed**, not a rollback point.
- **Content branches — un-shipped + DIVERGED (⚠ PORT, don't merge wholesale):**
  - `workspace-shell` (~119 ahead) — L4/L5 content + engine deps, but carries an OLD classroom UI + **pre-Phase-C** `play.routes` → merging it regresses prod.
  - `deploy-l1-l2-ui` (~122 ahead) — large UI/content line, no PR.
  - `deploy-l3-l5` (~3 ahead) — an L3–L5 deploy attempt.
- `feat/ux-improvements` — **kept**: a real UX bundle worth reviving (not merged).

## ⏭️ Next up / parked
- **L4/L5 ship** — the structural knot: port content (files + images + engine deps) from a content branch onto the deploy tip, *without* the divergent baggage. Onboarding decks TBD (or ship without).
- **Content-creation engine pipeline** — parked (image gen + quiz + maze + eval authoring loop).
- **feat/ux-improvements** — cherry-pick into a clean PR someday.

## 📌 Pointers
- `CLAUDE.md` — operating constitution (truth contract · release gate · branching · gotchas · close-out ritual §9).
- `docs/platform-state-2026-06-16.md` — deep line-level audit (P0–P3).
- Memory: `~/.claude/projects/-Users-suneetjagdev-class-lab/memory/` — `deleted-branch-recovery`, `audit-l1-l5-findings`, `tiny-*` principles.
