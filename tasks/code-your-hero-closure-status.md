# Code Your Hero: closure and report coverage

**15 September update:** the [full ten-step walkthrough and consolidated live acceptance](codex-full-lesson-staging-validation.md) supersedes the current-status statements below. Fresh AI art was carried through every actual lesson step to Portfolio; the saved two-page PDF was rendered after reload. Named readiness/recovery cases now have live results and explicit limits. Stop general infrastructure re-review and proceed to the agreed lesson improvements. Assembly/cover false completion, pre-answered concept checks and cover spacing remain concrete lesson failures. Production remains unshipped. The older findings below are historical evidence, not a claim that their fixes still fail.

Update after candidate e338a8a2: the specific old-alias freshness failure below now passes in the teacher room, and real seed-art pipeline/PDF correction evidence is recorded in [the latest validation](codex-teacher-e338-validation.md). E1–E5 as a whole remain open. The earlier reproduction below is retained as history, not the current result of that case.

14 September 2026. Independent Codex reconciliation. No application code changed, no production deployment or merge. This is a status audit of the existing plan, not a replacement implementation plan or new authorization.

## Decision

**The original feedback programme is not complete. The output-persistence work is substantially implemented but is not ready to close.** Most work so far has addressed a prerequisite discovered in the lesson walkthrough: corrected Python work was not reliably saved/restored. Student persistence was a necessary additional dependency, because the teacher-only save route could not serve students.

Do not restart general planning. Close the finite infrastructure acceptance matrix below, then implement the already-aligned lesson improvements. Passed findings stay closed unless a relevant change or concrete counterexample invalidates them. Another generic review or larger agent panel is not the next step.

The earlier “pending approval / no implementation authorized” headers in plan.md, todo.md and reconciliation.md describe the planning stage. Later implementation and staging authorization in the conversation supersede that historical status. Those documents still supply the agreed requirements; their unchecked boxes are not a current implementation ledger.

## Evidence and limits

- Original source: `/Users/suneetjagdev/Downloads/Code Your Hero Teacher Feedback Report.docx`, read in full with `textutil -convert txt -stdout` on this review. Section numbers below refer to it. It explicitly labels the observations teacher reports, not validated analytics.
- Existing agreed scope: [plan.md](plan.md), [todo.md](todo.md), [reconciliation.md](reconciliation.md), [claude-review.md](claude-review.md).
- Candidate source: `.claude/worktrees/student-output` at `a3a889f2`.
- `git diff --name-only 1cd1dca8 a3a889f2` in that worktree lists 16 files: output routes, storage/limits, runtime, store, workspace/Files/Editor UI, client API and test harnesses. It contains **no lesson JSON, generation wizard or curriculum changes**. Therefore output-cache repairs must not be counted as resolution of AI repetition or teaching recommendations.
- Earlier independent evidence: [student fixes review](codex-student-output-fixes-review.md), [runtime review](codex-slice1-staging-review.md), [teacher validation](codex-teacher-staging-validation.md), [teacher re-review](codex-teacher-fixes-rereview.md).
- Latest claimed release 9/9 and student HTTP 40/40: attributed to Claude's [round-2 handback](claude-teacher-fixes-round2.md). Earlier independent 9/9 and 40/40 runs were on the previous candidate, not a fresh certification of a3a889f2.
- This review independently exercised the signed-in staging teacher-room UI. DOM script source was `/assets/index-b2EiebNO.js`, matching Claude's reported bundle. Exact deployment commit association remains Claude's report.

## Latest teacher correction: still incomplete

### Existing freshness requirement still fails in the open workspace

On the current staging bundle, in the existing disposable validation room with two `codex_room.png` entries, ran:

```python
from PIL import Image
img = Image.new('RGB', (84, 16), 'orange')
img.save('codex_room.png')
print('ALIAS FINAL CHECK', img.size)
```

Actual console:

```text
ALIAS FINAL CHECK (84, 16)
📦 codex_room.png
```

After completion, opened the second saved-file entry. Actual DOM image measurements:

```text
Saved preview: width 60, height 20; storage URL has no version query
Current run:   width 84, height 16; data:image/png output
Folder total: 3 (two old aliases and the separate fresh-file test)
```

This reproduces stale saved output on the latest build. It is not a hypothetical new requirement or a claim that the server failed to write bytes.

The source explains the missing connection: `api/_routes/tools.routes.ts:317-344` updates every matching database row but returns only `rows[0]`; `client/src/pages/ProjectWorkspacePage.tsx:819` consumes only `putAsset(r.asset)`; `client/src/store.ts:902-904` updates the cache for only that ID. The other already-loaded alias keeps its previous URL. Reconcile every affected client record too, preserving existing IDs. Test immediate preview and the next Python input before relying on reload to refresh metadata.

### Readiness failure message is not reliably visible

Source finding, not a network-failure browser reproduction: `ProjectWorkspacePage.tsx:330-336` sets both `assetsFailed=true` and `assetsReady=true` on library failure. `runReady` at :238 becomes true once hydration finishes. The only use of the failure message is inside `if (!runReady)` at :699-707. In the settled failure state that branch is bypassed. The reported visible failure note is therefore not established by this implementation. Render an explicit failure/retry state independently of the pending-run guard.

Teacher readiness timing, student browser readiness and teacher recovery remain unverified. `codex_sandbox.png`'s earlier `UnidentifiedImageError` remains an unexplained recovery observation, not an attributed root cause.

## What can remain closed

| Work | Evidence-backed disposition | Limit |
| --- | --- | --- |
| Current-run output detection: identical writes, reads, truncation, replacement, failed writes | Previously reproduced runtime counterexamples closed by independent real-Pyodide checks | Not proof of every possible filesystem operation or full lesson grading |
| Save decision uses last successful content identity, not filename alone | Implemented with regression coverage | Teacher storage/recovery composition still needs acceptance |
| Student save/list/delete routes, session isolation and filename parity | Previous independent staging HTTP matrix 40/40; three student findings closed | Latest shared Run-state changes still need student UI regression check |
| Student complete-list invalidation, preserving incomplete/failed listings | Actual store-callback and HTTP evidence; Claude's browser recovery evidence recorded separately | Do not generalise this to teacher alias deletion |
| Teacher fresh-file replacement and versioned preview | Prior independent 22×22 → 44×11 test kept one row | Existing duplicate projects still fail immediate freshness today |
| General plan reconciliation A–D / R1–R3 | Both reviewers aligned in reconciliation.md | No further broad debate required; acceptance must actually pass |

“Closed” here means the named finding, not the entire release or original report.

## Coverage against the original feedback document

| Report concern | Current status | What remains / why |
| --- | --- | --- |
| §§2–3,16–17: wrong AI panel count | **Pending** | Four-panel acceptance/regenerate/sample flow and bounded prompt-adherence evaluation. Storage fixes cannot make the model obey layout. |
| §§3,16–17: same wrong image after reprompt | **Pending investigation** | Trace request/provider/storage/display/Python identity in teacher and student sessions. A proven Python-output caching issue does not prove the AI incident's cause. |
| §§4,16–17: async failures | **Pending** | Identify failure stage, preserve prompt/context, show submitted/pending/failed status and recover safely. Client timeout is a mechanism, not a measured classroom diagnosis. |
| §§4–5,16–17: AI failure blocks useful progress | **Pending product path** | Explicit sample-art route that completes the student coding lesson without any provider, preserves personal work, and cannot be overwritten by late AI success. Seed art existing is not full-path acceptance. |
| §6: preference for foundational coding | **Pending** | Offer understandable coding-first/sample choice and teacher placement guidance. This is a curriculum/value choice, not just an error handler. |
| §§7,16–17: Grade 8 proficiency-based selection | **Pending curriculum work** | Evaluate proficiency and interest; pilot guidance and Tech Facts App suitability. Grade alone is not enough evidence for placement. |
| §§8,10,16–18: differentiated milestones | **Pending** | Agreed Python Foundation/Core/Extension: cropped PNG; assembled comic PNG; cover + two-page PDF. Every stopping point needs a genuinely openable artifact and an understanding check. |
| §§9,16: explanations / switching to Zoom | **Partly existing, improvement pending** | Existing pixel/crop/loop explanations are baseline, not new delivery. Improve targeted Python explanations and transitions; confirm attribution of HTML/CSS/JS feedback separately. |
| Walkthrough addition: saving corrected Python work | **Partially verified infrastructure** | Close the matrix below. Necessary for trustworthy debugging and exports, but only a prerequisite to most report priorities. |
| Walkthrough addition: incomplete comic passes completion | **Pending** | Semantic current-run grading, not file existence or literal paste counts. Preserve step 6's loop requirement. |
| Walkthrough addition: final artifact survives finish/reload | **Pending end-to-end** | Corrected cover/comic → openable two-page PDF with correct order, fresh after reload; test supported delivery browser(s). |
| Cross-cutting accessible controls | **Pending in new flows** | Keyboard and assistive access for recovery, strip selection, milestones. Do not postpone accessibility until those controls have shipped. |

None of the report's major recommendation groups can honestly be labelled fully implemented and production-verified by these infrastructure commits.

## Deliberately not adopted literally

| Suggestion or interpretation | Disposition and reason |
| --- | --- |
| A literal 4×4 (16-panel) comic | **Not required for this lesson.** The shipped lesson crops four quadrants and assembles a 2×2 page. Confirm wording with the teacher; do not silently expand the curriculum to 16 panels. |
| CSS → JavaScript → Full Project inside Code Your Hero | **Not applicable to this Python lesson.** Preserve the milestone principle, translate to Python artifacts. HTML/CSS/JS attribution probably relates to Planner, but remains unconfirmed and should be followed up there. |
| Mandatory total reorder to Python → AI | **Not required by the report.** It explicitly describes this as a consideration. Start with a usable non-AI continuation path; evaluate reorder only if that fails the learning goal. |
| New project for every level / automatically build Tech Facts App | **Not approved by the report alone.** Evaluate existing alternatives and proficiency fit before commissioning a new lesson. |
| Teacher impersonation / remote-execution system | **Not required for initial recovery.** A screen-share workaround is evidence of a problem, not a specification for new permission infrastructure. |
| “Caching caused the AI repeat” / “timeout caused the classroom failure” | **Hypotheses, not conclusions.** Measure the reported pipeline before choosing its fix. |
| Automatic AI vision panel validator | **Deferred design option.** Start with honest four-panel visual inspection and sample fallback; justify added cost/latency through evaluation. |
| Remove every answer-like scaffold | **Not adopted.** Guided practice is valid. Add independent prediction/transfer evidence; reduce hints only with deliberate difficulty review. |
| Accept arbitrary final panel placement | **Rejected.** Equivalent code and paste invocation order are allowed; final quadrants must match the learning objective. |
| Delete historical duplicate DB rows | **Not required.** Preserve reference integrity while reconciling aliases. But their stale-preview and deletion behaviour cannot be ignored. |

These are reasoned scope decisions, not claims that the underlying teacher concerns do not matter.

## Finite exit checklist for output persistence

One implementing owner (Claude), one reviewer (Codex), one candidate commit and one result ledger. Fix only failures of these criteria in this phase. Further enhancements get separate tasks. Do not repeatedly reopen the agreed architecture.

| ID | Exit criterion | Current state |
| --- | --- | --- |
| E1 | Existing aliases and fresh filenames: save A, correct B, identical B; every preview/download and next Python read uses B immediately and after reload. New saves do not create additional rows. Teacher sandbox and teacher-room contexts. | **Fails:** old alias in open teacher room remains stale. Fresh case previously passed. |
| E2 | Restore project state and asset records in either completion order; immediate Run cannot race restoration. Library failure has a visible, usable recovery state. Include reload and project/context transition. Student browser regression on the shared Run controls. | **Incomplete:** normal-path code changed; failure note source issue; browser timing/regression unrun. |
| E3 | Teacher delete/reset/failed-save → identical rerun → reload recovers correct bytes and valid references. Include existing aliases and object-write success followed by metadata failure. Reproduce or isolate the unreadable sandbox artifact within this recovery test. | **Incomplete:** alias deletion explicitly unresolved. |
| E4 | Real lesson crop → seal → assembly → cover → PDF chain survives correction and reload. Actual PNG/PDF opens, pages are current and correctly ordered. | **Incomplete:** helper tests and tiny PNGs do not prove the final artifact chain. |
| E5 | Exact candidate passes applicable static/runtime checks and deployed release check; targeted browser evidence attached; human reviews Gate C PR with rollback. | **Partial:** latest static/HTTP passes reported; E1–E4 prevent release sign-off. |

E1–E3 are existing requirements, not a fresh expanding backlog. E4 was already in task 1 and task 4. Do not add more review rounds for stylistic preferences. When these pass, close the infrastructure phase and proceed. Any newly found issue must identify a violated criterion or be explicitly separated by severity and scope.

Two tracked limits require an explicit disposition rather than indefinite investigation:

- **Classroom-device hashing:** record timing at a realistic later-lesson payload on a representative device before making classroom performance claims. Developer-machine timing is not that measurement. This need not block independent lesson authoring.
- **Opaque 413:** inherited oversized-request failure, not solved here. Determine whether normal intended image/PDF sizes hit it; if yes, it blocks the artifact acceptance. If only beyond supported limits, track a clear preflight/user-message fix separately and state the supported limit. Do not call it harmless without that distinction.

## Ordered work after infrastructure closes

Use the existing task numbers; avoid the ambiguous phrase “slice 2,” which has meant both student routes and grading in different handoffs.

1. **Correct completion and exports — tasks 2 and 4.** Current-run full decoded-region/geometry checks, equivalent solutions pass, wrong/missing/duplicated/swapped panels fail, step 6 still requires a loop. Independent final PDF acceptance. Why: success and take-home work must be trustworthy.
2. **Reliable AI continuation — tasks 3, 5–8, with task 12 accessibility.** Bounded diagnosis, explicit sample-art path, then status/retry/late-result/accounting behaviour and honest strip acceptance. Split implementation into small end-to-end changes; do not create a large AI rewrite. Why: directly addresses the report's top classroom interruption risks.
3. **Teaching and differentiation — tasks 9–11, with task 12 accessibility.** Openable milestone artifacts, independent prediction, targeted explanations and teacher proficiency/interest guidance. Keep the Planner attribution follow-up separate. Why: reliability alone does not solve learner fit or session pacing.

Planning alignment can be closed now. Infrastructure cannot yet be closed. The original feedback programme should close only after its accepted scope is implemented and verified, or remaining product items are explicitly deferred by the owner. Staging success alone is not production delivery; only Suneet merges production.
