# Full lesson staging validation — 15 September 2026

## Decision

**The requested all-ten-step walkthrough is complete.** It used the existing signed-in Codex in-app staging browser, the disposable validation room, fresh AI-generated art, and each lesson's actual code file. It was not another pipeline executed only in step 4.

The successful path reaches Portfolio and produces a current, openable two-page PDF after reload. This is not a clean lesson-quality pass: the unchanged assembly and cover starters both receive false completion, concept questions arrive pre-answered, and the prescribed cover text crowds/overlaps. These belong to the already-planned lesson correctness/teaching work.

**Stop the repeated general infrastructure review cycle.** The named live readiness/recovery checks below now have results; retain their explicit limits. Move to the agreed lesson tasks. A production Gate C review/merge is still separate, and no production change has shipped.

## Environment and evidence boundaries

- URL: `https://class-lab-staging.vercel.app`.
- Existing room: `Codex Output Validation — Staging`, `bf24c223-c2db-4e72-970f-e2b59617e1db`.
- Current candidate independently read with `git -C .claude/worktrees/student-output rev-parse HEAD`: `3dbf9147e7e32f3237b7ef92ada158bbd73cb454`.
- Deployed bundle observed during the preceding acceptance run: `/assets/index-DQR1fg2G.js`. Staging head `1929a8b2` is Claude's deployment association; the candidate's later commits are harness work.
- This was an existing disposable project containing previous test outputs. Every lesson artifact was regenerated during this pass, including both AI inputs. Therefore this establishes a correction/reuse path, not pristine-account onboarding.
- Inputs entered: fictional `Captain Nova`, `round glasses and a blue hoodie`, `gravity control`, `royalblue`. No personal photo or real child data used.
- Evidence below is from returned browser DOM, screenshots, stdout, and the downloaded artifact. Times are displayed by the staging UI (local time).

## All ten lesson steps

| Step | Action and observed result | Verdict |
| --- | --- | --- |
| 1 — Hero profile | Filled all four fields through Character Sheet. Submission advanced to step 2 with `Task complete`, +25 XP. Selected royalblue appears in subsequent prompt and Python. | Activity passes |
| 2 — Hero AI | Answered the prompt question; added `joyful` to the prefilled prompt; completed Source/Idea/Style/Review and Generate. `Drawing your picture` at 08:24:22 → `hero.png` at 08:24:39. Screenshot shows glasses, blue hoodie, gravity theme. | This generation passes; no reliability generalisation |
| 3 — Strip AI | Wizard showed one attached source image and remix mode. Reviewed the actual even-2×2/four-moment prompt and submitted. 08:25:19 → `strip.png` at 08:25:37. Visually inspected four distinct panels with consistent hero. | This generation passes; acceptance-before-advance still absent |
| 4 — Filename edit | Restored the real first-code exercise over earlier synthetic test code. Unchanged filename printed hero twice and was rejected. Changed only `fname` to strip.png; stdout showed both 1024×1024 images; advanced to step 5. | Pass, including negative control |
| 5 — Crop | Exercised bottom-right illustration; deliberately chose wrong screen origin and received corrective feedback, then chose top-left. Unchanged starter rejected identical panel 3. Corrected panel 3 and wrote panel 4; four 512×512 PNGs saved and task completed. | Pass for tested exercise |
| 6 — Loop | Exercised loop turn 4. Starter without loop was rejected explicitly. Wrote a real loop using changing filenames; four 560×560 royalblue-framed PNGs saved; advanced. | Pass for code; concept check has state issue |
| 7 — Assemble | Ran untouched starter: only p1/p2 pasted, yet `Task complete` and step 8. Saved preview visibly had an entirely blank blue lower half. Returned and added p3/p4, saved complete 1120×1120 page. | **Grading fails**; corrected output succeeds |
| 8 — Cover | Ran untouched starter with only `THE ORIGIN OF`: it still said `Task complete`. Returned and added name/byline exactly at prescribed coordinates/fonts. Saved preview shows all three lines, with crowded/overlapping name/byline. | **Grading fails; text layout needs correction** |
| 9 — Bind | Answered list-order check. Starter with no save was rejected. Added `[cover, page]` and multi-page save. stdout: `BOUND 2 PAGES; COVER FIRST (1024, 1024) (1120, 1120)`. `comic.pdf is ready` at 08:31:09; completed at 08:31:12. | Pass for tested binding and negative control |
| 10 — Ship | Used the download control and Ship it action. `Project Shipped`, `10 Steps`, +100 XP, then Portfolio showed `Completed Code Your Hero Comic`, `Shipped 15/09/2026`, `Cost $0.08`. Reopened and reloaded; final assets remained listed. Retrieved saved PDF and independently rendered both pages. | Shipping/storage path passes; in-app PDF viewing limitation below |

Actual representative console output:

```text
hero size: (1024, 1024) opened hero.png (1024, 1024)
Not done yet, your output is missing: opened strip.png.
hero size: (1024, 1024) opened strip.png (1024, 1024)
✓ Task complete: Run your first code, then edit it ▶️✏️

Not done yet, panel3.png came out identical to panel1.png, check its crop corners so it's a different quarter of the strip.
CUT FOUR (512, 512) (512, 512) (512, 512) (512, 512)
✓ Task complete: Cut the strip into 4 panels ✂️

Not done yet, this step wants you to use a `for` loop, repeating the code by hand won't count here.
sealed panel 1 (560, 560) sealed panel 2 (560, 560) sealed panel 3 (560, 560) sealed panel 4 (560, 560)
✓ Task complete: Write a loop: seal all 4 panels 🔁⚡

assembled the comic page
✓ Task complete: Assemble the comic page 🧩
# Above came from the unchanged TWO-panel starter.
assembled FOUR panels (1120, 1120)
✓ Task complete: Assemble the comic page 🧩

signed by Captain Nova
✓ Task complete: Sign your cover ✍️
# First occurrence came from the starter that only draws THE ORIGIN OF.

Not done yet, your code needs to call save(). Don't hard-code the result, use the real operation.
BOUND 2 PAGES; COVER FIRST (1024, 1024) (1120, 1120)
✓ Task complete: Bind the pages into a PDF 📕
```

### Final artifact after reload

The Files panel's saved download URL was:

`https://wbtxcesxuabjuykhqljc.supabase.co/storage/v1/object/public/class-lab/users/ef49cbe4-5ac4-47ad-922d-809f4853030a/projects/hero-comic-studio/output/comic.pdf?v=1789441271576`

Retrieved that observed URL to `/tmp/codex-full-lesson-comic.pdf`, opened with PyMuPDF, rendered and visually inspected both pages:

```text
PAGES 2
DIMENSIONS [[0.0, 0.0, 1024.0, 1024.0], [0.0, 0.0, 1120.0, 1120.0]]
PDF_BYTES 603144
SHA256 9f095e5e6b33d598803aad4df21c6481cbaf87fe2a675d58f2689aa791309d9a
```

Page 1 is the new Captain Nova cover; page 2 is the corrected four-panel royalblue comic. This is not the earlier 356 KB seed-art PDF. Rendered files: `/tmp/codex-full-lesson-page-1.png`, `/tmp/codex-full-lesson-page-2.png`.

The in-app embedded PDF preview was blank; following its storage download opened the PDF URL with no accessible rendered document in this browser. The underlying file is valid, as independently rendered above. Do not claim that the in-app PDF viewer passed, or that the initial download click demonstrably saved to the user's Downloads folder. A delivery fallback belongs to existing export acceptance; this does not establish a corrupt storage object.

### Concept checks and visual observations

- After answering step 2, step 3 already showed its correct answer checked/disabled without answering it. Step 6 and step 7 likewise arrived pre-answered after step 5; step 10 arrived pre-answered after step 9. On reopening the shipped lesson, step 10's options were available again. State reuse is the likely cause, not source-traced in this pass.
- Step 5's wrong-answer → correction interaction worked. The coordinate/loop illustrations respond to their controls.
- The shipped-summary time was `744m` because this reused a project begun the previous day. It is not measured active lesson duration.
- Cover uses the lesson's exact 60/92/56 font sizes and y=40/84/156. The rendered name/byline collide/crowd; do not blame a student's code for following that pattern.

## Completed preceding E2/E3 acceptance runs

These used a separate signed-in test browser for network controls. That was necessary for the harness, not evidence that the in-app session was unavailable. The all-step walkthrough above used the in-app session.

| Criterion | Actual result | Boundary |
| --- | --- | --- |
| E2a library held, project restored | Sandbox nonce b80875 and room nonce 8800eb: `Restoring…`, disabled, then enabled; exact `READ (12, 6) (255, 0, 255)` | Live browser ordering control |
| E2b project held, library restored | Both contexts remained disabled until released, then enabled | Live browser ordering control |
| E2c library failure | Both contexts showed failure note and usable Run; one intercepted request each | Browser-injected transport response |
| E3 delete → identical rerun | nonce 82e76b: accepted actual delete, recovered exactly one correct 12×6 magenta file after reload | Live sandbox/storage |
| E3 rejected save → same retry | nonce 82e76b: one rejected POST, no new row, same filename/program retry → one 9×9 red image; Python reopen | Browser-injected rejection before forwarding |
| E3 lost response → same retry | nonce 82e76b: server save 200 then response aborted; retry → one 7×7 blue image; Python reopen | Actual storage write, browser response loss |
| E3 alias deletion | nonce 9e3c4e: actual confirm, DELETE 200 returned both alias IDs, UI 3→1 immediately, control preserved, both aliases absent from listing | Original runner falsely failed on cached public GET. Authoritative Storage list returned only control; authenticated shared-object read returned 400/absent. Preserve this correction rather than claiming the raw runner passed |
| E3 reset | nonce 6c2a6d: existing saved 5×5 green artifact, interpreter primed, in-app reset without navigation, output gone, identical rerun + reload → one correct file | First runner attempt stalled on normal intro dialog; repaired runner handles it. Final case passed |
| Partial object write → metadata failure → retry | `codex-real-storage-faults.mjs`: actual staging upload/readback for S2–S5, failed metadata INSERT/UPDATE, then identical/corrected retry preserving expected identity; suite 16/16 | Real handlers/HTTP and real Storage; auth/metadata adapter mocked, fault injected locally. **Not deployed-DB fault injection** |

The two-alias fixture originally existed only in Library. The helper attached its three already-tagged records to the disposable project before the observable deletion. Only the control remains now. No unrelated records were deleted.

The unexplained historical `codex_sandbox.png` decode error remains unattributed. The defined recovery scenarios now pass with decodable images; do not assert a root cause for the old observation. Record it as historical rather than indefinitely restarting the acceptance cycle without a fresh reproduction.

Validation-only files created in this pass: `codex-browser-validation.mjs`, `codex-link-staging-fixture.mjs`, `codex-real-storage-faults.mjs`. No application implementation changed. Final candidate static checks (`typecheck`, `build`, ESM import check) passed; independently rerun staging release verification returned **9/9**. Local predicate proof and controlled handler suite passed. Claude's latest student HTTP 40/40 and student readiness pass remain attributed to Claude, not relabelled as new Codex runs.

## Against the original teacher report: finite remaining work

| Group | Disposition |
| --- | --- |
| Reliable Python save/restore and student output routes | Implemented; extensive staging acceptance above plus prior E1/E4 evidence. Stop general re-review; release approval remains separate |
| Wrong AI count/repeated image (§3) | One successful fresh 2×2 sample now demonstrated. **Not resolved as a reliability concern**. Bounded generation→storage→display→Python diagnosis and explicit inspect/regenerate/sample acceptance remain |
| Async failures / AI dependency (§§4–5) | **Pending implementation**: retained prompt/context, honest pending/failed states, safe retry, sample-art continuation, protection from late replacement |
| Foundational coding preference (§6) | **Pending** usable coding-first/sample choice and teacher guidance; do not mandate a wholesale reorder without evidence |
| Grade 8 proficiency fit (§7) | **Pending product/curriculum guidance** based on proficiency and interest; no automatic grade-only placement |
| Slow/medium/fast milestones (§§8,10) | **Pending** Foundation cropped PNG, Core assembled PNG, Extension cover+PDF, with openable artifacts and independent understanding checks |
| Explanations / Zoom (§9) | Current illustrations exercised; targeted explanation improvements and quiz-state repair pending. HTML/CSS/JS attribution is separate from this Python lesson |
| Walkthrough correctness/export additions | **Pending** semantic completion for assembly and cover, fresh question state, cover spacing, supported-browser download/viewing acceptance |
| Not required literally | No 16-panel 4×4 rewrite; no CSS→JS milestones inside Python; no automatic new Tech Facts App; no teacher remote-control platform; no blanket removal of scaffolding |
| Explicit limits | Classroom-device hashing unmeasured. This normal 1024px AI-art→603 KB PDF case cleared storage; no assertion about every possible image/request size or resolution of opaque 413 |

Next implementation should be the already-agreed bounded lesson work, not another infrastructure panel. Keep one owner, one candidate, one ledger; reopen passed criteria only for a relevant change or a concrete failing counterexample. No production merge or deployment is authorized by this report itself.
