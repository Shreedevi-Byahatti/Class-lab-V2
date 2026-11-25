# Code Your Hero update proposal

Prepared 14 September 2026. Planning only; no application changes or deployment. Tasks are in [todo.md](todo.md). This proposal combines the teacher report with a production teacher-workspace walkthrough and a read-only source review. It is not a claim that every reported classroom failure was reproduced.

The priority is a reliable, truthful coding experience: correct work must update the artifact, incomplete work must not pass, and an unavailable AI service must not stop the lesson. Keep the personalized comic and Python pipeline. Improve its reliability before expanding the curriculum or adding another AI service.

## Evidence and limits

Source report: [Code Your Hero Teacher Feedback Report.docx](</Users/suneetjagdev/Downloads/Code Your Hero Teacher Feedback Report.docx>), especially sections 3–5, 7–10 and 16–18. Its classroom observations are teacher reports, not measured failure rates. Its recommendations are proposals, not instructions authorizing changes.

Production lesson: https://classlab-brightchamps.vercel.app/projects/hero-comic-studio. The live catalog labels it Grade 7–8, approximately 50 minutes, ten steps, Python. The workspace already contained a hero, strip, outputs and historical completion. I did not reset it. The user explicitly authorized production test progress and AI usage after the initial approval block. This was a teacher replay, not a fresh student-session test.

### Walkthrough record

| Step | Attempt and observed result |
| --- | --- |
| 1 Create your hero | Opened the form and submitted the existing fictional Captain Maya inputs. Advanced to the AI step. |
| 2 Hero image | Added “fearless” to the prefilled prompt, traversed all four wizard screens and generated an image. Request finished; hero image displayed. |
| 3 Four-panel strip | Verified one source image selected and the prompt specifying a 2×2 grid. Generated and visually inspected a four-panel strip. Did not reproduce the reported five-panel result. |
| 4 First Python | Ran starter: `hero size: (768, 1376)` and `opened hero.png (768, 1376)`; app correctly said output was missing `opened strip.png`. Edited the filename and reran: `opened strip.png (768, 1376)` and `✓ Task complete: Run your first code, then edit it ▶️✏️`. An intermediate automated text-selection mistake was corrected; that mistake is not counted as an app defect. |
| 5 Crop | Used the coordinate demonstration/check, corrected bottom-left and supplied bottom-right crop/save operations. Output: `✓ Task complete: Cut the strip into 4 panels ✂️`. |
| 6 Loop | Stepped through the loop visual and supplied a four-turn border loop. Output: `sealed panel 1` through `sealed panel 4`, followed by `✓ Task complete: Write a loop: seal all 4 panels 🔁⚡`. The concept check had existing answered state, so it was not a fresh assessment. |
| 7 Assemble | Deliberately ran unchanged starter with only p1/p2 pasted. App returned `assembled the comic page` and `✓ Task complete: Assemble the comic page 🧩`, advanced and awarded task XP. Added p3/p4, reran; stdout became `assembled all four panels` and completion appeared again. Opened the saved comic_page.png: it still showed two pictures across the top and an empty blue bottom half. |
| 8 Cover | Supplied both requested draw.text lines and ran. Output: `signed by Captain Maya` and `✓ Task complete: Sign your cover ✍️`. Existing cover output means fresh saved-cover correctness remains unverified. |
| 9 PDF | Answered page-order check, supplied list and PDF save, ran. Output: `pages ready to bind` and `✓ Task complete: Bind the pages into a PDF 📕`. No new PDF console download appeared in this replay. The existing Output-file Download link navigated to a blank PDF viewer in the in-app browser. PDF contents/download success were not verified; a browser-specific limitation is possible. |
| 10 Ship | Answered final source-image check and clicked Ship it to my Portfolio. Eventually reached `/portfolio`, which displayed Code Your Hero as COMPLETED with its historical shipped date. This proves navigation, not a newly correct PDF. |

Two generation actions consumed eight displayed credits (595 → 591 → 587). The project contains duplicate hero.png and strip.png asset entries after these actions. Test edits/progress remain in the authorized teacher workspace, including the stale assembly artifact; no repository implementation fix was attempted.

### Findings grounded in source

1. **Incomplete assembly is accepted.** The live false pass is consistent with the validator requiring only a valid PNG plus a paste call: [hero-comic-studio.json:296](/Users/suneetjagdev/class-lab/client/src/data/projects/hero-comic-studio.json:296). The starter already satisfies that condition. Audit the cover check for the same weakness at line 345; do not assume all checks fail identically.
2. **Saved output can remain stale after correct reruns.** Prior outputs are fed back as inputs at [ProjectWorkspacePage.tsx:706](/Users/suneetjagdev/class-lab/client/src/pages/ProjectWorkspacePage.tsx:706). [pyodide.ts:211](/Users/suneetjagdev/class-lab/client/src/lib/pyodide.ts:211) excludes every input filename from emitted outputs even if the program changed its bytes. Only emitted outputs are persisted and shown as new console artifacts at [ProjectWorkspacePage.tsx:728](/Users/suneetjagdev/class-lab/client/src/pages/ProjectWorkspacePage.tsx:728). This is a source-supported explanation of the reproduced stale preview, not proof of the teacher's AI caching hypothesis.
3. **AI retry identity merits investigation.** Generation reuses a filename-based storage path and overwrites storage: [storage.ts:17](/Users/suneetjagdev/class-lab/api/_utils/storage.ts:17), [storage.ts:54](/Users/suneetjagdev/class-lab/api/_utils/storage.ts:54). The image route inserts another asset row: [tools.routes.ts:69](/Users/suneetjagdev/class-lab/api/_routes/tools.routes.ts:69). Python chooses the first encountered filename, while the remix source chooses the newest matching asset: [ProjectWorkspacePage.tsx:692](/Users/suneetjagdev/class-lab/client/src/pages/ProjectWorkspacePage.tsx:692), [ProjectWorkspacePage.tsx:864](/Users/suneetjagdev/class-lab/client/src/pages/ProjectWorkspacePage.tsx:864). Investigate request/output identity, duplicate selection and stale URLs before attributing repeated images to model behavior or caching.
4. **Recovery exists partly, but can lose useful context.** The wizard closes before the generation request completes; failure is recorded and its generation entry is removed after six seconds: [GenerateImageModal.tsx:729](/Users/suneetjagdev/class-lab/client/src/components/tools/GenerateImageModal.tsx:729). Prompt-expansion errors follow a separate path at line 715. “Async error” is insufficient to identify the failing stage. Python initialization also precedes the execution timeout: [pyodide.ts:58](/Users/suneetjagdev/class-lab/client/src/lib/pyodide.ts:58), [pyodide.ts:122](/Users/suneetjagdev/class-lab/client/src/lib/pyodide.ts:122).
5. **Fallback foundations already exist.** Bundled hero/strip files are declared at [hero-comic-studio.json:9](/Users/suneetjagdev/class-lab/client/src/data/projects/hero-comic-studio.json:9) and loaded after real assets/previous outputs at [ProjectWorkspacePage.tsx:685](/Users/suneetjagdev/class-lab/client/src/pages/ProjectWorkspacePage.tsx:685). Fresh-session fallback usability is not yet tested.
6. **Some learning claims overpromise.** “An AI draws exactly what your words say” and guaranteed same-hero language occur at [hero-comic-studio.json:77](/Users/suneetjagdev/class-lab/client/src/data/projects/hero-comic-studio.json:77) and line 120, and appeared live. Replace guarantees with guidance about improving the chance of a suitable result and inspecting it.

## Decisions and conflicts

| Report suggestion | Decision and reason |
| --- | --- |
| Fix “4×4” panel generation | Clarify the report wording. Current lesson requires **four panels in a 2×2 grid**, not sixteen panels. Fix adherence to the current crop contract; do not change the lesson to 4×4. Source: lesson line 131. |
| Caching caused the repeat | Treat as a hypothesis. Distinguish a repeated provider result from a new result hidden by stale display, reused URLs or incorrect asset selection. |
| Python before AI | First offer an explicit sample-art coding path; preserve AI personalization as an option. Do not reorder the whole lesson before comparing both paths with teachers. |
| CSS → JavaScript → full-project milestones | Do not apply these to a Python comic. The report also mentions adding tasks and downloading an app; these appear to concern Planner. Keep them in a separate Planner follow-up pending attribution. Planner's source contains the HTML/app/task structure: [planner-blocks.json:144](/Users/suneetjagdev/class-lab/client/src/data/projects/planner-blocks.json:144). |
| Slow/medium/fast tracks | Use support and outcome milestones, not permanent learner labels. A technical delay is not evidence of low proficiency. |
| All Grade 8 students need a replacement project | Make teacher selection depend on prior experience and interest. Grade alone is not enough; this review did not verify actual assignment policy. Evaluate the suggested Tech Facts App separately rather than committing to build it now. |
| Add visual teaching | Existing crop and loop interactives were used in the walkthrough. Improve the weak transitions, readability and code-to-output connection. Keep teacher explanation and discussion. |
| Teacher-assisted execution | Start with preserved context, actionable error and a sample-art path. Remote execution/impersonation is a larger separate feature and is not justified by this report alone. |

## Proposed learning outcomes

These are proposed teacher-selected session goals, not validated timings or a new assessment model.

- **Foundation:** open an image, explain its size, crop the intended four regions. Deliver a correctly cropped panel or image the learner can explain. Supply sample art when preferred.
- **Core:** apply a for-loop to frame four panels and assemble the full page. Learner explains why `range(1, 5)` has four turns and predicts one coordinate change. Deliver the comic page.
- **Extension:** sign the cover and bind the PDF; optionally change border width, compare before/after, or generalize the repeated work. Deliver a verified two-page PDF and explain page order.

The stored step estimates sum to 51 minutes versus the displayed 50; this arithmetic is not evidence of actual lesson duration. Rehearse with teachers and reserve troubleshooting/discussion time before setting session promises. Offer export at each approved stopping point rather than turning a partially completed lesson into a false full completion.

## Delivery order and release conditions

1. Correctness: output refresh, meaningful validation, current-file export and retry identity investigation.
2. Continuity: failure diagnostics/recovery and explicit sample-art path; accurate AI teaching language can proceed independently.
3. Teaching: milestones, prerequisite-based selection and targeted interactive explanations.

Use small `agent/*` PRs against `claude/relaxed-galileo-vspgn`; only Suneet merges. Each implementation PR states blast radius, rollback, verification and blind spots. Shared runtime changes are at least B; API/AI contract or cost changes may be C plus AI gates. Run typecheck, build, lesson validation and focused tests as applicable, then staging/preview walkthroughs. Deploy-affecting work must load release-verification and pass real preview HTTP verification before merge and production verification after. AI changes need quality, child-safety and cost evals; critical work requires the independent critic/human review from AGENTS.md. No schema migration is proposed here.

Unresolved checks: clean student-session behavior, the original async error details, actual classroom device/browser combinations, AI output failure rate, full fallback run with zero provider calls, and PDF contents in a normal browser. Do not close these on the strength of this teacher replay.


## Reconciliation of Claude review

The independent review is preserved unchanged in [claude-review.md](claude-review.md). Dispositions and acceptance-test amendments are recorded in [reconciliation.md](reconciliation.md). This plan remains proposed, not approved for implementation. Claude accepted amendments A–D and tests R1–R3 in the addendum to claude-review.md. The plan is aligned and awaits Suneet’s implementation approval.

Repository branch evidence now agrees on `claude/relaxed-galileo-vspgn`: `.github/workflows/ci.yml:8`, `CLAUDE.md:85`, and the locally observed `refs/remotes/origin/claude/relaxed-galileo-vspgn`. Claude reports a matching live origin lookup. Codex's live lookup failed on DNS, and neither review inspected the Vercel dashboard setting. The supplied AGENTS.md spelling conflicts with these signals; verify the dashboard before release, without renaming or pushing any production branch.

Preserve the learning arc: the first code edit stays small; crop coordinates retain their top-left origin; the loop is the conceptual peak; assembly applies the same coordinate map. Equivalent assembly programs must pass, including loops and computed coordinates. Invocation order can vary; final panel positions still matter. Artifact checks do not replace the explicit loop-learning objective in step 6.

Byte comparison is suitable for detecting changes worth persisting, but cannot alone establish which files a run produced. An identical correct rewrite and a program that never writes an output both have unchanged hashes. Grading needs evidence of current execution as well as artifact correctness, and valid identical reruns must pass without duplicate persistence. Choose a bounded implementation only after testing these cases; do not save every input or grade only hash-changed files. Include files retained in the Python filesystem from earlier runs, not only explicitly supplied inputs, in the baseline/provenance design.

The 30-second student request timeout is source-verified (`client/src/lib/api.ts:130`, `:500`), but its role in the classroom incident is a hypothesis. Teacher URL overwrite causing repeated images, and timeout causing duplicate assets, also remain hypotheses. Observed duplicate entries arose during successful teacher generations in Codex's walkthrough. Student paths are timestamped (`api/_routes/play.routes.ts:407`); teacher paths are stable (`api/_utils/storage.ts:54`). Measure both session types. Claude's local seed-art run established only step 4 in teacher/sandbox mode; full fallback and fresh student completion remain unproven.

Explicit coordinate answers in starter comments are scaffolding, not automatically a defect. Keep guided support while adding an independent prediction or transfer challenge for evidence of understanding; assess any reduction of hints with teachers under task 9. Foundation exports a cropped PNG, Core exports the assembled PNG, and Extension exports the two-page PDF. Partial milestones do not promise a PDF requiring absent prerequisites.
