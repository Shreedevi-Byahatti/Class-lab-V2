# Code Your Hero Comic — what changed, what was checked, what to tell the team (2026-09-15)

Shipped to production in PR #127 (merge `965b92db`, branch head `18e9b812`). This is the bounded
reliability + lesson-fix package from the teacher feedback report, **not** the whole report.

## Verified on PRODUCTION (clicked, in Suneet's signed-in teacher sandbox, 2026-09-15 13:05–13:35)

- Release verifier against production: **RELEASE OK 10/10** (function boots, image route mounted and
  guarded, student route answers malformed input). Served bundle carries the release; the served lesson
  chunk carries the new step 7/8 validators, cover coordinates 40/100/220 and the art-check copy.
- Existing project loaded with the review card for the newest picture; **Looks right** on hero and strip
  → tags `chosen`; **reload → decisions kept** (the hydration fix, live).
- Step 8: the code that was marked complete under the old check (label only) now says *"Not done yet,
  cover_signed.png has 1 line of text on it, it needs 3…"*; with the two lines added → *"✓ Task complete"*.
- Step 7: the untouched starter now says *"the bottom-left quarter is still blank (panel 3 isn't on it)
  and the bottom-right quarter is still blank…"*; with the two pastes → *"✓ Task complete"*.
- Quick checks: answered step 5's → step 6's arrived blank.
- PDF: the lightbox shows **Open in a new tab / Download** above the frame with the real PDF URL.
- Failure path with a real server rejection (overlength prompt): card *"hero.png didn't come out"* with
  Try again / Change the words / Use the sample picture / Dismiss; **Try again** re-failed and the card
  stayed 16s+; **Change the words** reopened the wizard with the previous prompt; Dismiss cleared it.
- One real generation (4 credits): the new picture arrived as a **candidate** — *"New hero.png — you
  already kept one, your code still uses that one"* — the kept picture stayed chosen; **Keep mine** →
  `not used`; reload → kept. (Staging: Codex also proved Python's pixel hash stays on the kept picture
  until the learner accepts, and switches when they do.)

Not clicked on production: a student (/play) session. Codex's student-session evidence is on staging
(output save/restore matrix, 40/40 black-box checks); the AI cards were only ever exercised as a teacher.

## Report → status (independent reconciliation, evidence in tasks/claude-lesson-fixes-handback.md)

| Report item | Status | Plain-English note for the team |
|---|---|---|
| §3.1 "same wrong picture after re-prompt" | **Shipped** | It was our bug: the new picture was made but the old one kept being shown and used. Fixed; every new picture is kept separately until the child chooses. |
| §4 retry / explanation / keep the prompt | **Shipped** | A failed picture stays on screen with Try again, Change the words (words kept), Use the sample picture. |
| §2/§3 wrong panel count | **Partial** | The child now checks the strip on a 2×2 grid and must tap Looks right before the step counts; Make it again / sample are one tap away. The platform does NOT count panels itself and the AI was not changed. |
| §4 "did my prompt go through?" | **Partial** | A Generating… row appears at once and becomes a failure card on error; there is no "still running on the server" state after a client timeout. |
| §2/§4 student devices fail while the teacher's works | **Shipped, unverified live** | Student picture calls now wait up to 150s (was 30s, shorter than the server's own wait) — a plausible cause, not a confirmed root cause of the classroom "async error". |
| §4 where the async error happens (correlation/logging) | Not addressed | Planned (todo.md task 5). |
| §4 teacher generating on a student's behalf | Not addressed | Needs a product decision; the sample picture is the current way through. |
| §5 AI-first dependency / continue without AI | **Partial** | Sample art is reachable after a failure and from the review card; there is no "start with sample art" choice up front. |
| §5 reorder Python before AI; §6 parents preferring plain coding; §7 Grade 8 allocation | Out of scope (curriculum) | Untouched. |
| §8 / §10 beginner/medium/advanced pathways, session milestones | Not addressed | Planned (todo.md task 9). |
| §9 Zoom for explanations | Not addressed | Planned (task 10). |
| §10 medium learners lose work to technical issues | **Partial** | Outputs now survive reruns and reloads for teachers AND students (students could not save at all before); no mid-lesson artifact download yet. |
| Steps 7/8 accepting half-finished work; quizzes pre-answered; cover text overlapping (found in validation) | **Shipped** | Grading now looks at the picture; quick checks start blank on every step; cover lines no longer overlap. |
| Lesson copy promising the AI "keeps your hero identical" | **Shipped (PR #128)** | Step 3 now says the source image *usually* keeps the hero the same, that a miss is the AI's not the child's, and to check the strip on the grid. |
| Keyboard / assistive use of the new controls | Not addressed | Planned (task 12). |

## What teachers will notice from today

1. Steps 2 and 3 no longer finish the moment a picture exists. A card appears in the rail: **Looks right
   / Make it again / Use the sample picture**. Existing projects show it once on first open — expected.
2. Steps 7 and 8 now check the actual picture. The unchanged starter fails with a message that names the
   empty quarter or the missing lines. A rerun that saves nothing fails with *"wasn't written by this Run"*.
3. A failed picture stays on screen until the child acts. Each **Make it again** or **Try again** after a
   successful picture spends AI credits again.
4. Students' saved code outputs now survive reload and feed the next step (they never saved before).
5. PDF: if the inline preview is blank, use **Open in a new tab** or **Download** above it.

## Honest limits to carry in any announcement

- The lesson is `published`, so students can reach it. Student-side: a student's own generated picture
  is not restored after a reload (pre-existing; the code chain falls back to the sample art), and no
  student session has exercised the new cards live.
- Over-long prompt error now reads "Those words are too long for the drawing service. Shorten your prompt and try again." (PR #128).
- The AI model/prompt was not changed or evaluated for panel-count accuracy; the child's check is the guard.
- Steps 5, 6, 9 completion is still presence-based (an old comic.pdf plus a save-nothing run passes step 9).
- The inline PDF viewer can be blank in some embedded browsers (cause not found); white cover text has
  weak contrast over pale art; first Run after opening loads Pyodide for ~20–40s.
- Rollback if ever needed: revert merge `965b92db`; no migrations; leftover storage objects are harmless.
