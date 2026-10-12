# Prompt for Codex: review M7 L7-L9 and the M8 outline

You are reviewing work by Claude on branch `agent/hatch-m7-slice`, in the
worktree `/Users/suneetjagdev/class-lab/.claude/worktrees/hatch-m7-slice`.

**Use your own copy for any browser runs** (a separate worktree or a copy of
this one). In this same session Claude and you both edited this one worktree,
which was risky. Apply only narrow fixes back here, and tell Suneet which
files you touched. Do not commit, push, merge or deploy. Do not make paid
calls or touch production.

## What to review

**1. Module 7 lessons 7-9, built on the My Hatch ledger (local commit; see
`git log`).** L1-L6 are already reviewed (your `codex-l1-l6-review.md`). Your
fixes are preserved.

| Lesson | Question | Boards (HatchStage.tsx) |
|---|---|---|
| L7 Ghosts in Its Eyes (`blip-l7-ghosts`) | Can a close match still be the wrong answer? | `ghost-tray` (prepared, three-name Lab Hatch: the closeness bar is not truth; a scribble stays "not sure"), `else-repair` (prepared practice copy with four names), `my-ghosts` (owned: Ghost Journal, optional Something Else version, honest limit) |
| L8 The Ghost Map (`blip-l8-ghost-map`) | How can a report show where my model needs care? | `grid-run` (owned: live confusion grid from the child's own run), `my-report` (owned: repair or keep, repair check, fresh tray, report bound to version/tray/run, two evidence-backed watch-outs, old reports kept as history), `report-fix` (prepared: two versions and a duplicate run pooled) |
| L9 Drop Day (`blip-l9-drop-day`), the **capstone** | Can I show what my model does and explain its limits? | `visitor-test` (owned: a partner pseudonym names, then draws; sealed as tests, never taught; solo = labelled practice set), `stale-exhibit` (prepared: version 3 on display with version 2's report, 5 of 9 against 4 of 9 by the engine), `my-exhibit` (owned: **My Exhibit**, a `notes` record of kind `exhibit`) |

**Contract-level changes, written down before the code in
`docs/ai-studio/hatch-m7/batch-4-plan.md`:**
- "Something Else" is a class only once a card is taught as it
  (`hatchClassOrder`, `fold.ts`/`ledger.ts`). Three-class collections
  fingerprint exactly as before.
- Outside objects are test drawings with the intended name `else`, scored, so
  a three-class Hatch always misses them and the denominator never changes
  scope.
- A new append-only `notes` array (journal, limit, grid-read, report,
  exhibit). Notes use fixed options only (no free text) and must point at real
  runs, models and trays (`addHatchNote`).
- The portfolio part of L9 (a portfolio entry, print, share link) is **not
  built**; it is logged in `BACKLOG.md`.

**What to check, the same bar as your L1-L6 pass:**
- Play a new learner through L7-L9, story to recap, desktop 1366x768 and
  landscape tablet 1180x820, after playing L1-L6 so My Hatch exists.
- Every native quiz question wrong, then right (24 items). The keys are from
  the kit. Judge the distractors and the misconception feedback.
- Saved, wrong-answer and recap screens at 1024x768, 1180x820 and 900x700. Your
  new rule applies: saved views must keep their before/after evidence visible.
  Check `else-repair`, `report-fix`, `stale-exhibit` and the L8/L9 report and
  exhibit cards especially.
- Art against words: `docs/ai-studio/hatch-m7/art-status.md` §6-7. Open every
  image.
- The owned-evidence logic:
  - a report or exhibit must never claim a version it was not run on;
  - L7 `my-ghosts` and L3/L4 comparison boards reopen when a later lesson
    teaches a new version (by design). Is that right for L7?
  - `claimFor` calls prepared trays "descriptive", never "fresh";
  - the L9 visitor drawings are never taught.
- Whether My Exhibit is a defensible capstone artefact for a Grade 3-5 child,
  and whether anything in L9 still promises something the platform does not do.

**2. The Module 8 plan, in two files. Nothing in Module 8 is built**; Suneet
wants your review before any M8 work starts:
- `docs/ai-studio/hatch-m8/outline.md`: the overview, the runtime and the
  decisions;
- `docs/ai-studio/hatch-m8/step-by-step.md`: **the detailed plan**. For every
  lesson and every step: title, minutes, what the child does, what completes
  it, what is saved; board failure paths; draft quiz distractors for all 64
  items; the preflight content list (packets, recordings R1-R18); build
  batches.

Check them against your kit (`module-8-detailed-plan.txt`,
`implementation-contract.txt` §3-5, `acceptance-evals.txt`). In particular:
- Does every step realise your plan without adding scope?
- Are the gates honest: no completion from a simulation claimed as live, no
  invented claim when no factual claim appears, solo labelled as solo?
- Are the draft distractors balanced and on target?
- Is the proposed buddy ledger the right shape?
- Is the new server route (not Concy) sound? The outline's ✓ facts were
  re-checked in code:
  - Concy is fixed at grades 9-12;
  - client history and `context.extra` reach the model;
  - no moderation exists anywhere.
- Are the batches in the right order?
- Answer or refine the seven decisions in §7. Mark which are yours
  (curriculum and risk) and which are Suneet's (provider, spend, retention).

## Known open items (do not re-report; tell us if you disagree)

1. **Tablet flip.** A finished board sometimes switches back to the step's
   LabConcepts a moment after completion, hiding its Next. It happened in 2 of
   6 L1-only tablet runs, both under heavy parallel load. The harness now
   records it as a FAIL and recovers. The suspect is the step-sync effect at
   `ProjectWorkspacePage.tsx:1824-1888`. Cause not proven. If you can reproduce
   it, the instrumented logs say what was clicked and when the board
   disappeared.
2. Reward toasts cover forward controls for a few seconds (platform; do not
   change).
3. The step-list tick shows history, not current validity, for boards that
   reopen after a newer version.
4. Legacy `GhostMapModal` and the legacy trainer bench no longer have a live
   step; cleanup is a separate task.
5. Not covered: physical iPad/Safari, cloud saves, classroom pacing.

## Evidence already produced

- Final full run: `~/Downloads/hatch-m7-final-evidence` (screenshots +
  `manifest.json`). The run log is summarised in
  `docs/ai-studio/hatch-m7/batch-0-1.md` §12.
- Engine proofs for every prepared set-piece: `pnpm eval:trainer` (L7/L8/L9
  blocks).
- Ledger unit tests: `client/src/lib/hatch/hatch.test.ts` (37 tests).

## Return

The same shape as `codex-l1-l6-review.md`: a closure checklist, a table of
confirmed defects with what you changed and how you verified it, and limits.
Write it to `docs/ai-studio/hatch-m7/codex-l7-l9-review.md`. Write the M8
outline review to `docs/ai-studio/hatch-m8/outline-review.md`. Do not call
anything bug-free or classroom-proven.
