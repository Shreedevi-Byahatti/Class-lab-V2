# Codex independent review — slice 1

14 September 2026. Decision: **request changes before accepting slice 1**.
Reviewed implementation in `.claude/worktrees/comic-hero-improve`, commits
`aece121a` and `ca562a30`, against `1cd1dca8`. No implementation edits made.

## 1. Blocking: filename presence does not establish stored content identity

`client/src/pages/ProjectWorkspacePage.tsx:762` derives `alreadyStored` solely
from an output asset's filename. But `contentChanged` compares the current file
against the staged filesystem, not against that output asset.

The input loader explicitly prefers source assets over outputs for the same name
(`ProjectWorkspacePage.tsx:687-710`). Consider this sequence:

1. A source asset `hero.png` contains A; an existing output `hero.png` contains B.
2. Input loading stages A, because source assets win the filename collision.
3. The program writes A back to `hero.png`, advancing its timestamp.
4. The classifier emits the file with `contentChanged: false`.
5. The filename check finds output B and suppresses saving A.

The console can now show A while the Output folder retains B. This is the same
unproven storage-equality premise the corrective commit intended to remove.

I reproduced the decision using the actual `snapshotEntry`, `classifyProduced`,
and `shouldPersist` helpers and the component's exact filename predicate:

```json
{"case":"source A shadows saved B; program rewrites A","contentChanged":false,"alreadyStored":true,"actualPersist":false,"expectedPersist":true}
```

This is a synthetic helper reproduction plus a source-supported loading path,
not a browser or storage end-to-end reproduction.

Required correction: suppress upload only when the current output's content is
known to match the relevant persisted output. A same-name record is insufficient.
Unknown equality must permit recovery. Choose the smallest sound implementation;
this review does not prescribe a cache or schema change.

Add coverage that derives persistence state from the actual selected inputs and
output records, including this collision and a failed replacement upload with an
older same-name output still present. The P1-P6 boolean tests do not exercise that
derivation.

## 2. Contract gap: same-timestamp identical writes are still missed

`client/src/lib/runOutputs.ts:93-96` detects changed content or strictly advancing
mtime. Identical writes with the same mtime disappear from produced outputs:

```json
{"case":"identical write same millisecond","actualProduced":0,"expectedProduced":1}
```

The code acknowledges this at lines 29-35 but claims it is unreachable for image
lessons. I have not verified that claim or reproduced a collision through the
browser. The helper limitation is verified; its real-lesson frequency is unknown.
The consequence is not necessarily only attribution: an omitted file never reaches
the recovery persistence gate, and later grading must not assume this list is an
exact write record.

Before accepting R1 as unconditional, exercise fast identical rewrites through
the real runtime, including a small file and an identical copy. Establish a write
provenance mechanism meeting the agreed contract, or explicitly reconcile a
narrower contract. A missing `FS.trackingDelegate` rules out that hook; it does not
alone establish that every other write-tracking approach is unavailable.

## Validation boundary

The supplied evaluation script passed independently through the tsx loader:

```text
legacy 5/8 fail; current 0/8 fail
old contentChanged gate 3/6 fail; current 0/6 fail
ALL OUTPUT-FRESHNESS CASES PASS
```

Command used in the implementation worktree:

```sh
node --import ./node_modules/.pnpm/tsx@4.22.3/node_modules/tsx/dist/loader.mjs scripts/eval-output-freshness.ts
```

The normal `pnpm eval:outputs` invocation was blocked in this review environment
by `Error: listen EPERM` creating tsx's IPC socket. The alternate command runs the
same script without that CLI socket. The two counterexamples above also ran through
the same loader against the actual helper exports.

Claude reports typecheck, build and lesson validation passing. I have not rerun
those static gates; they cannot settle the identified state/content mismatch.

Still required before slice acceptance:

- Staging persistence and reload (T3), including changed-output retrieval and
  identical rerun duplicate-row checks. Local failed API calls do not establish these.
- Persistence recovery after failed save, deletion and reset, with actual storage
  outcomes. Cover both teacher and student paths where applicable.
- A representative browser timing measurement for before/after hashing in later
  lesson steps. Node helper timings would not establish classroom-device cost.

Keep semantic grading and pedagogical changes in their agreed later slices.
Return this slice for the focused correction and evidence above; do not merge or
deploy it on the strength of the currently green helper suite.
