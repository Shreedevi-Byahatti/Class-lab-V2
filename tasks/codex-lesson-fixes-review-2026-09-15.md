# Review of Claude's lesson-fixes handback

Candidate: `981c3b84` on `agent/student-output-persistence`; handback names staging merge `5d614a8f`. Independently tested the signed-in staging teacher room in the existing Codex in-app browser on 2026-09-15. No application code edited, pushed, merged, or deployed by this review.

## Verdict

Confirm the grading and quiz fixes below. Do not confirm the entire AI acceptance flow: one blocking composition defect is reproduced live. This is a bounded correction to the new AI work, not reopening infrastructure.

## Blocking: regeneration overwrites a kept image before review

Live sequence in the disposable teacher room:

1. Reloaded staging. Existing `hero.png` and `strip.png` each displayed a review card. Clicked **Looks right** for both.
2. Opened step 2's ordinary generation wizard. Generated `hero.png` with an obviously different prompt: a friendly full-body hero in a yellow raincoat, round glasses and red boots. Four staging credits consumed (592 → 588).
3. Generation completed; Assets returned to two files. No review card and no **Use new one / Keep mine** appeared.
4. Files → hero.png displayed the new yellow-raincoat image. Its previously bare URL now ended `hero.png?v=1789446027144`.
5. Opened step 3's remix wizard. It reported one selected source and showed that same new versioned hero URL. Cancelled without another generation.
6. Step 8 subsequently read the replacement through Python: the resulting signed cover visibly contained the yellow-raincoat image. The replacement was never accepted.

Mechanism, in the reviewed worktree:

- `api/_routes/tools.routes.ts:60–72`: writes the same storage path for every generation of a filename.
- `api/_routes/tools.routes.ts:78–112`: updates existing AI-image rows and returns their unchanged IDs.
- `client/src/lib/artReview.ts:70`: any decision on that ID suppresses review of the replacement.
- `client/src/lib/artReview.ts:86–89`: accepted ID resolves to the now-replaced record.

Direct call to the shipped helper with accepted ID `h1`, decision `keep`, and a replaced `h1` URL produced:

```json
{"card":null,"selectedURL":"https://example.test/hero.png?v=NEW"}
```

The 13-case art suite passes because R7/R8 model distinct `h1` and `h2` IDs. That is not the teacher route's behavior. The reject-then-regenerate variant is also affected by the ID-based skip in source, but was not separately exercised live.

Required correction: preserve the accepted generation's bytes and identity while storing a new candidate separately; only explicit acceptance changes the active filename's input/remix binding. Merely clearing the decision or adding another URL query parameter cannot preserve bytes overwritten at the same object path.

Finite acceptance: keep A → generate B under the same lesson filename → see review; before accepting, preview/next-step remix/Python still use A; Keep mine retains A after reload; accepting B switches all three. Also reject A → regenerate B → B gets a fresh review. Exercise the real teacher route, not just distinct-ID helper fixtures.

## Independently confirmed

| Area | Observed result |
|---|---|
| Teacher regeneration cache freshness | New yellow-raincoat picture displayed, versioned URL; next-step wizard and Python received it. Freshness passes; acceptance protection fails as above. |
| Step 7 incomplete page | Two-paste program rejected: `the bottom-left quarter is still blank ... the bottom-right quarter is still blank`. |
| Step 7 correct equivalent solution | RGBA page, reverse-order loop, computed corners passed: `POSITIVE RGBA REVERSE LOOP (1120, 1120)` then `✓ Task complete: Assemble the comic page`. |
| Step 7 stale output | After correct output, print-only run rejected: `comic_page.png wasn't written by this Run, an older copy doesn't count`. Restored valid program text afterward. |
| Step 8 incomplete cover | Label-only program rejected: `cover_signed.png has 1 line of text on it, it needs 3`. |
| Step 8 corrected layout | Three lines at y=40/100/220 passed: `✓ Task complete: Sign your cover`. Viewed saved cover; lines no longer overlap. |
| Quiz isolation | Saved step-2 answer remained saved; step 3 and step 7 opened with all choices unanswered. |
| PDF fallback UI | Existing PDF lightbox exposes **Open in a new tab** and **Download** with the actual PDF URL. This confirms controls, not resolution of the embedded PDF-viewer issue. |

Visual limitation: white cover lettering has weak contrast over the pale generated background. Spacing is fixed; general cover readability is not established by the band-count check. Do not call contrast fixed or add an unrelated infrastructure task for it.

## Independent command results

At candidate `981c3b84`:

```text
eval-grader-semantics: ALL GRADER-SEMANTICS CASES PASS (43 cases)
eval-art-review: 0 of 13 cases fail; ALL ART-REVIEW CASES PASS
typecheck: api Done; client Done
build: built in 6.09s
concept maps identical; committed concept index up to date
catalog artifact + id-lock up to date
validate-lessons: OK — all 29 project(s) valid
staging verify-release: RELEASE OK (9/9)
```

Environment qualifications: pnpm's tsx CLI hit the known EPERM IPC-socket restriction; reran the same TypeScript entrypoints with `node --import ./node_modules/.pnpm/tsx@4.22.3/node_modules/tsx/dist/loader.mjs`. Initial sandboxed release probe had network failures; the network-enabled rerun passed 9/9. Neither initial failure is claimed as a product regression. The independent real-Pyodide evidence here is the deployed UI runs above; Claude's separate 12-case browser suite was not rerun in this pass.

## Still unverified in this pass

Persistent failure/retry/change-words, sample selection and reload, student generation's 150-second boundary, and the full accept/reject/late-arrival matrix. Source and pure tests are not substituted for live coverage. Previously completed ten-step and infrastructure evidence remains in `tasks/codex-full-lesson-staging-validation.md`; it is not recounted as a fresh pass of this candidate.

No production shipment is approved by this review. Fix and exercise the one reproduced identity conflict, then finish the remaining AI acceptance cases; retain the confirmed grading/quiz results rather than restarting their review.
