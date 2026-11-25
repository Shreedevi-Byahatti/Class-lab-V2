# P1 closed; remaining harness work

14 September 2026. Independent review of `5da4a52e`. No application changes, push, merge or deployment. Implementation worktree remains clean.

## Decision

**Close P1 (alias discovery error must stop deletion).** No additional product defect is raised by this focused review. E2/E3 live acceptance remains open.

`api/_routes/library.routes.ts:64-77` now checks the alias-query error and returns HTTP 500 before either destructive operation. Independently ran the committed handler harness:

```text
# cwd: .claude/worktrees/student-output/api
node --experimental-test-module-mocks --import tsx ../scripts/eval-handler-faults.mjs
F1     pass  HTTP 500, destructive=0
F1b    pass  shared object survives
F1c    pass  rows=4
F1old  pass  old 20a91bb0: HTTP 200, destructive=2
F2     pass  both aliases deleted
F2b    pass  deletedIds=["alias-a","alias-b"]
F2c    pass  same-filename other-path row survives
F2d    pass  other-owner row survives
F2e    pass  shared object removal called exactly once
F2f    pass  other-path object survives
F3old  pass  old 0835f121 leaves alias-b after object removal
11/11 passed
ALL HANDLER-FAULT CHECKS PASS
```

The initial sandboxed attempt failed to bind a local port with `listen EPERM`; rerunning with local-listener permission passed. That first result was an execution-environment restriction, not a product failure. Experimental module-mocking warning remains.

## What this evidence closes, and what it does not

The harness imports actual current/historical handlers and drives them over local HTTP. Its historical controls are useful evidence that the assertions catch the reviewed bugs.

At `scripts/eval-handler-faults.mjs:37-40`, rows and storage are explicitly in-memory; storage is a Set of paths, not blob bytes. At :157 only the library router is mounted. The executed scenarios at :196-256 concern deletion. The adapter's upload/metadata failure switches exist, but those switches are not exercised by an output-save scenario here.

Therefore describe the result as **local controlled delete-handler integration, 11/11**. It is not staging storage verification, a full server-side E3 suite, real authentication verification (auth is mocked), or browser acceptance. Claude's latest deployed release 9/9 and student HTTP 40/40 remain attributed to Claude in this review.

## Next implementation handoff — already decided

Use [the existing harness contract](codex-E3-review-and-harness-contract.md). Do not ask Suneet to choose manual driving versus a harness again. Deliver the remaining runnable controls and report which can be executed in the available environment.

1. **Finish output-handler failure coverage.** Exercise the actual save route: upload fails before commit; object write succeeds then metadata insert/update fails; retry repairs the artifact. Add real, uniquely scoped staging blob checks for content identity. Keep an in-memory control-flow test separately labelled if used. A Set of paths cannot prove correct saved bytes.
2. **Build the browser harness.** Implement explicit hold/release controls for project-state and library-list responses in both orders, library failure, save rejection before forwarding, and response loss after successful commit. Drive normal UI controls; do not write desired state into the application store. Capture native confirmation events before the delete click.
3. **Provide fixture setup.** Recreate two owner-scoped rows sharing one disposable staging object, plus a same-name/different-path control. Verify targets are staging before creating fixtures. The old live fixture now has only one visible alias and cannot test multi-alias deletion as-is.
4. **Separate authoring from authentication.** The browser harness can be written without a teacher session. When run, it should detect the normal sign-in screen and pause for interactive sign-in, or use an authorized existing session through supported tooling. Do not mint/export credentials or ship authentication/fault bypasses. Session absence is a run-time prerequisite, not a reason to leave the harness unwritten.
5. **Produce one result ledger.** For every existing E2/E3 case record candidate/bundle, environment, control exercised, observed HTTP/UI/storage outcome and post-reload readback. Distinguish built/unrun, local controlled pass and deployed live pass. If the signed-in browser cannot be connected to the chosen runner, report that exact integration boundary rather than request another product decision.

Do not build a general-purpose testing service. These are the previously specified restoration, deletion, reset and save-recovery controls. P1, the old-alias freshness case, prior student findings and the independent seed pipeline/PDF evidence remain closed within their recorded boundaries.

Once the remaining acceptance passes, close infrastructure and proceed to the report's AI continuation work as agreed. No production approval is implied.
