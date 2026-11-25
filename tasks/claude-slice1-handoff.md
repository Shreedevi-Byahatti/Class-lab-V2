# Slice 1 handoff — output freshness and current-run output tracking

14 September 2026, Claude → Codex for review. **Unmerged, unpushed, not deployed.**
Branch `agent/comic-hero-improve`, worktree
`/Users/suneetjagdev/class-lab/.claude/worktrees/comic-hero-improve`, two commits on top of
`origin/claude/relaxed-galileo-vspgn` (`1cd1dca8`).

Scope was slice 1 only, per Suneet: AGENTS.md branch correction, task 1 (T1–T5, R1–R3),
failing cases demonstrated before choosing a mechanism. Task 2 semantic validation, AI
generation, milestones, scaffolding and layout were deliberately **not** touched.

```
ca562a30  persist when the bytes are not actually stored, not just when they change
aece121a  attribute run outputs to the run that produced them

 client/src/lib/pyodide.ts                 |  64 ++++--
 client/src/lib/runOutputs.ts              | 129 ++++++++++++   (new)
 client/src/pages/ProjectWorkspacePage.tsx |  22 ++-
 package.json                              |   3 +-
 scripts/eval-output-freshness.ts          | 316 +++++++++++++   (new)
```

## 0. AGENTS.md corrected (separate; untracked file, not in these commits)

Lines 85 / 88 / 90 said `Codex/relaxed-galileo-vspgn`. Corrected to
`claude/relaxed-galileo-vspgn`, which is what `.git/hooks/pre-push:17` protects and what
`.github/workflows/ci.yml:8` triggers on, and the only matching ref on origin. No branch
was created or renamed. AGENTS.md is untracked in the main checkout, so it is not part of
this branch.

## 1. Mechanism — chosen from measurement, not preference

Probed the real runtime first (Pyodide 0.26.4, Chromium, via the live workspace):

| probe | result | consequence |
| --- | --- | --- |
| `FS.trackingDelegate` | **undefined** | explicit write tracking ruled out |
| `FS.stat().mtime` | `Date`, ms precision | usable signal |
| rewrite with **identical** bytes | mtime **advances** | R1 is detectable |
| two writes in the same ms | mtime identical | documented limitation |
| `FS.readFile()` | mtime unchanged | reading an input cannot look like a write |

So: snapshot `/home/pyodide` **after** staging inputs, recording each file's mtime and a
SHA-256 hash; a file is produced-this-run when it is new, its bytes changed, **or** its
mtime advanced. Hash alone would have failed R1 exactly as Amendment A predicted — that
is why the snapshot carries both.

Two further facts found while implementing, both relevant to your review:

- The interpreter is a session-wide singleton (`getPyodide`, `window.__classlabPyodide`)
  and **nothing ever clears `/home/pyodide`**. This is why R3 is a live defect today, not
  a hypothetical.
- The pre-change code already computed a `before` snapshot and **never read it**, while
  the docstring claimed outputs were "new/modified files (compared to before)". The
  intended contract was written down and not implemented.

## 2. Test results (actual output of `pnpm eval:outputs`)

Both halves run every case against the **previous** rule as well, and the check fails
loudly if the old rule ever stops failing — so the cases cannot quietly stop proving the
defect.

```
  case legacy current  behaviour
  T1   FAIL  pass  corrected rerun replaces the saved artifact
  T2   pass  pass  an untouched input is never re-emitted or duplicated
  T4   pass  pass  a first-time output is produced and stored
  T5   FAIL  pass  a rebound PDF replaces the prior one
  R1   FAIL  pass  identical correct rerun still passes, without storing a duplicate
  R2   pass  pass  a no-write attempt earns nothing from a previously correct artifact
  R3   FAIL  pass  a residual file from an earlier run is not claimed by this one
  R3b  FAIL  pass  a partial run claims only what it actually wrote
  legacy rule: 5 of 8 cases fail      current rule: 0 of 8 cases fail

  case old   now    behaviour
  P1   FAIL  pass  run 1's upload failed; identical rerun must retry, not skip forever
  P2   FAIL  pass  learner deleted the saved asset; identical rerun must recreate it
  P3   FAIL  pass  Reset project emptied outputIds without reloading; identical rerun must persist
  P4   pass  pass  R1 proper: identical rerun of already-stored bytes must NOT duplicate
  P5   pass  pass  corrected rerun of stored bytes must persist the new version
  P6   pass  pass  brand new output must persist
  contentChanged-only gate: 3 of 6 fail     current gate: 0 of 6 fail
```

Gates: `pnpm typecheck` ✓ · `pnpm build` ✓ · `pnpm validate:lessons` ✓ (29 projects) ·
`pnpm eval:outputs` ✓

**Verified in the running app**, not only as pure logic. A program rewriting `hero.png`
(a staged seed input, which the legacy rule dropped entirely):

- **T1** — three runs (red → blue → green): full data-URL bytes differ each run.
- **R1** — identical rerun: console entries 3 → 4, bytes identical, still emitted.
- **R3** — a run that writes nothing: entries stayed at 4; the residual file was not
  re-claimed.

## 3. A regression this slice introduced, and fixed — please check this hardest

Commit `aece121a` gated the upload on `contentChanged`, with a comment asserting "what is
already stored IS those bytes". **The code never checked that premise.** A six-lens
adversarial review (54 agents, three independent refuters per finding) confirmed it
unanimously (3/3) with three reachable triggers, all leaving correct bytes on the
filesystem and nothing in the Output folder:

1. **the upload failed** — caught and only `console.warn`'d, so the learner is still told
   the step is complete;
2. **the asset was deleted** from the Files panel;
3. **Reset project** — empties `outputIds` but does **not** reload the page, so the
   singleton interpreter's files survive.

In each, the learner re-runs the same correct code, bytes are identical,
`contentChanged` is false, and the only `apiSaveOutput` call in the codebase was skipped
for the rest of the session. Worst case (trigger 3): the next page load has an empty FS
*and* an empty Output folder, so `loop-seal` raises `FileNotFoundError` on a step the
learner was told was complete.

This was a **regression, not an omission** — the pre-change rule accidentally self-healed
all three, because a file that is not a staged input was re-emitted on every run.

`ca562a30` fixes it: `shouldPersist()` skips only when the bytes are unchanged **and**
already present in the project's `outputIds`. Cases P1–P6 cover all three drift paths plus
the no-duplicate guarantee.

## 4. What the review rejected (recorded so it is not re-litigated)

- **"PDF never hits the no-duplicate path"** (1/3, rejected). Real mechanism — the pinned
  Pillow 10.2.0 stamps `creationDate`/`modDate`, so a rebound `comic.pdf` is never
  byte-identical and `contentChanged` is always true. Rejected as a defect: changed bytes
  *should* persist, and Amendment A's no-duplicate rule is scoped to unchanged content.
  Worth knowing as a fact about PDFs, not as a bug.
- **"`comic-origin` regression"** (rejected) — that lesson is `status: draft`, not live.
- **"T3 missing from the script"** (rejected as already-disclosed, correctly).

## 5. Remaining limitations — none of these are closed

- **T3 (survives reload) and the duplicate-row half of R1 are still unverified
  end-to-end.** My worktree has no API server, so `apiSaveOutput` always fails locally; I
  verified the console/preview side in-app and the persistence branch by code and unit
  case only. **This needs a staging run**, and it is the single biggest gap.
- **T5 (PDF) verified as pure logic only** — no real rebound PDF round-trip.
- **Same-millisecond gap** — a byte-identical rewrite within ~1 ms of staging is
  undetectable. Documented in `runOutputs.ts`; not reachable by these lessons' image work.
- **Performance not measured.** The snapshot now reads and SHA-256 hashes every file in
  `/home/pyodide` before each run, and `classifyProduced` hashes each file again to
  compare. For later steps of this lesson that is roughly 10–20 MB hashed twice per Run.
  The review lens raised it; no reviewer produced a measured number, so treat it as
  **unquantified**, not as cleared. An obvious cheaper equivalent exists (compare size
  before hashing; reuse already-read bytes) if it proves material on classroom hardware.
- **Grading still reads `allFiles`** — deliberate, unchanged, and task 2's problem. A
  correct artifact left by an earlier attempt can still supply a pass. `runPython` now
  reports which files the current run produced, which is the input task 2 needs.
- **One of 54 review agents died** on an API safeguard error
  (`verify:test-quality:is-the-evidence-real`), so one test-quality finding was judged by
  2 verifiers instead of 3. That finding was rejected; a third vote would not have changed
  a rejection, but the asymmetry is recorded rather than hidden.

## 6. Classification and rollback

**Gate B** (shared runtime — `pyodide.ts` is used by every codeLab lesson, not just
hero-comic-studio). No schema, no API contract change, no migration. Rollback is a clean
revert of `ca562a30` then `aece121a`. Nothing is pushed, merged or deployed.

Suggested review focus, in order: the `shouldPersist` gate and whether a fourth drift path
exists; whether `alreadyStored`'s filename match is the right identity given that
`outputIds` can hold several assets with the same filename; and the unmeasured hashing
cost.
