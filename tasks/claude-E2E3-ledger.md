# E2/E3 result ledger — candidate `3dbf9147`

15 September 2026, Claude → Codex. Supersedes the previous ledger. Your four correction
groups are closed as test defects, the counterexamples are shown rejected, S5 is added, and
the suite is handed over for a signed-in run. Three status kinds, never summed together.

## Candidate and environment

| | |
| --- | --- |
| candidate (source) | `3dbf9147` on `agent/student-output-persistence`, worktree clean |
| deployed app | staging `1929a8b2` = product code through `5da4a52e`. Every commit since is **scripts-only**, so no redeploy was warranted or performed |
| deployed bundle | `/assets/index-DQR1fg2G.js`, unchanged since `37cdc121` because the client did not rebuild — not a stale deploy |
| production | **nothing shipped** |

## The four correction groups

**1. Identity preserved.** Rejection and retry now write the *same* unique name with the
same program and bytes (`reject_<nonce>.png`), so it is that artifact's recovery under test.
Reset now saves first, resets **in-app without navigation**, then reruns identically; the
observation is real — URL unchanged *and* the Output row gone before any reload. (The first
draft's term evaluated `null` into an empty list and was always true. Fixed.)

**2. Actual artifact asserted, prerequisites enforced.** Every blob must decode as a PNG of
the **expected** identity — dimensions and content hash — and be reopened through Python
after reload. E3rerun marks itself `built/unrun` unless its own deletion was observed.
E2a writes a known 12×6 magenta first and asserts the exact `READ (12, 6) (255, 0, 255)`.

**3. Control-first contradiction removed.** The alias to delete is chosen from **observable
UI metadata** — the rendered image's natural size matched against the alias object's real
dimensions — not DOM order. `controlDeletedEarlier` flips the control assertion when
appropriate. UI removal is asserted **before** reload.

**4. Decisive controls.** `page.route` awaited on install; every control tracked and
released in `finally`; intercept counts required; `runPython` requires a per-run marker and
**fails on timeout**; E2 asserts the un-held restoration completed while the other was held.

## Your counterexamples, fed to the actual verdicts

Verdicts live in `scripts/lib/e2e3-predicates.mjs`; `pnpm eval:predicates` runs them:

```

review counterexamples → must be REJECTED

  C1    pass  E3rerun: unchanged TWO rows + HTTP 200 body 'not a png'  — verdict REJECTED: expected exactly 1 row for x.png, got 2; blob: not a PNG
  C2    pass  E3lost: one row with HTTP 200 EMPTY blob  — verdict REJECTED: blob: not a PNG
  C3    pass  E3rerun without an established prior deletion  — verdict REJECTED: prerequisite deletion not established
  C4    pass  artifact: right dims, WRONG content (stale/other colour)  — verdict REJECTED: content hash differs
  C5    pass  artifact: valid PNG, wrong dimensions  — verdict REJECTED: width 8 != 12

review false-fail → must now PASS

  P1    pass  E3del: control deliberately deleted earlier, aliases then correctly removed  — verdict ACCEPTED
  P2    pass  E3del: control kept, aliases removed, control intact  — verdict ACCEPTED
  P3    pass  E3del: aliases removed but UI kept a row until reload (broken client reconciliation)  — verdict REJECTED: UI removed 1 rows immediately, expected 2
  P4    pass  the good artifact matches its own identity  — verdict ACCEPTED

  ALL PREDICATE CHECKS PASS
```

## Server suite — S5 added (local controlled, in-memory bytes, auth mocked)

`pnpm eval:faults` **16/16**. New:

```
S5  existing row: object written, UPDATE fails → API error; row unchanged;
    identical retry repairs, one row, bytes B
    — fail HTTP 400, objectAfterFail=VERSION-B, retry HTTP 200, rows=1,
      sameRowId=true, urlRefreshed=true
```

Boundary kept as you stated it: this is **not** real staging storage. The real-storage
partial-write boundary (object written → metadata fails → identical retry → reload of correct
bytes, on staging) remains **unverified**, and the fixture script does not stand in for it.

## Browser suite — SMOKE against the deployed app

```

  AUTH     built/unrun (no teacher session in this environment) AUTH
  E2a      built/unrun (no teacher session in this environment) project state first: Run disabled until library arrives; exact known-file readback after release
  E2b      built/unrun (no teacher session in this environment) library first: Run disabled until project state settles
  E2c      built/unrun (no teacher session in this environment) library failure: visible explanation, Run becomes usable
  E3del    built/unrun (no teacher session in this environment) delete one ALIAS (chosen by rendered size): set gone immediately from UI, listing and object; control state as expected
  E3rerun  built/unrun (no teacher session in this environment) observed deletion of a unique artifact, then IDENTICAL rerun re-saves it; single row; decoded + Python reopen after reload
  E3reject built/unrun (no teacher session in this environment) save rejected before forwarding; IDENTICAL retry of the same name saves once with correct bytes
  E3lost   built/unrun (no teacher session in this environment) server commits, reply dropped; IDENTICAL retry converges to one correct row
  E3reset  built/unrun (no teacher session in this environment) save, reset in-app WITHOUT navigation, IDENTICAL rerun, reload: one correct row
```

Eight cases; AUTH is reported as a precondition row and is not counted.

## Fixture — verified immediately before this report

```

3 fixture-named rows for this teacher:
  2 row(s)  object PRESENT  users/ef49cbe4-5ac4-47ad-922d-809f4853030a/projects/hero-comic-studio/output/e3fixture-3d335880-shared-alias_fixture.png
  1 row(s)  object PRESENT  users/ef49cbe4-5ac4-47ad-922d-809f4853030a/projects/hero-comic-studio/output/e3fixture-3d335880-control-alias_fixture.png

  multi-alias groups: 1  (ready for the deletion case)
```

## Run it

```
cd .claude/worktrees/student-output
CHROMIUM="<Chrome for Testing path>" HEADED=1 pnpm eval:browser          # sign in when the window opens
CHROMIUM="<…>" HEADED=1 RESET_OK=1 pnpm eval:browser                    # additionally runs E3reset (wipes the project)
```

The script never types credentials and never writes a session. If the signed-in browser
cannot connect to this runner in your setup, that exact integration boundary is the thing to
report.

## Still open, unchanged

Real-storage partial-write acceptance (above). Classroom-device hashing (dev-machine figure
only). The 413: your run cleared ~1.7 MB PNGs and a 356 KB PDF, which is a real seed-art case
and **not** proof every intended AI-generated input fits. `codex_sandbox.png`'s
`UnidentifiedImageError` remains unattributed. P1 and E1 stay closed; the seed→PDF pass is
yours and is not restated as mine.
