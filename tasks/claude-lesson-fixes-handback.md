# Code Your Hero — lesson fixes + AI recovery: handback for review

Branch `agent/student-output-persistence`, worktree `.claude/worktrees/student-output`.
Commits since the infrastructure close: `4851d991` (grader + quick checks), `981c3b84`
(AI recovery / sample art / PDF fallback). Staging merge `5d614a8f` pushed to `staging`;
**deploy confirmed 2026-09-15**: the served bundle moved `index-Dix1_nSB.js` → `index-C894qAGD.js`, and
the served `ProjectWorkspacePage-C02E9IIi.js` contains `png_quadrants`, `png_diff_bands`, `artCheck`,
"Use the sample picture", "didn't come out", "Looks right" (direct grep of the downloaded chunk; the
staging-only diff vs the branch was the usual 14 preview/audit files). **Nothing has shipped to
production.**

Statuses are kept apart on purpose: **implemented** (code + local proof), **staging-verified**
(seen live on class-lab-staging by a person), **production-shipped** (merged by Suneet).

| Item | Implemented | Staging-verified | Production |
|---|---|---|---|
| Step 7 grades the assembled page (quadrants) | yes — `eval:grader` 43/43, `eval:grader:browser` 12/12 in real Pyodide | pending (Codex) | no |
| Step 8 grades the signed cover (three text bands) | yes — same suites | pending | no |
| Stale artifact cannot pass a no-write run (steps 7/8) | yes — P7/P8 in browser suite | pending | no |
| Cover text spacing 40/100/220 (Pillow 10.2 metrics) | yes — old layout fails as overlap, new passes | pending (visual) | no |
| Quick checks arrive fresh per step | yes — live in local preview | pending | no |
| Failed generation persists with retry / change words / sample / dismiss | yes — local preview, no API (card held 12s+, survives wizard cancel) | pending | no |
| Prompt preserved on retry / make it again | yes — `artRequests`, wizard reopened with typed words | pending | no |
| Check-the-AI's-work card (2x2 grid, keep / make again / sample) gates steps 2–3 | logic yes (`eval:art` 13/13); **the review card itself has not been seen live** — it needs a real generation | pending (needs AI spend) | no |
| Late arrival never replaces a kept picture | logic yes (R7/R8); accepted picture staged first for code + remix | pending | no |
| Sample art route | yes — both AI steps completed via sample locally; rows rebuilt after reload | pending | no |
| Student image call ceiling 150s (was 30s) | yes (client only) | pending | no |
| PDF lightbox: Open-in-new-tab / Download above the frame | yes | pending — the blank-frame cause was NOT found; this is a way out, not a fix | no |

## What changed, where

- Grader: `client/src/lib/pngDecode.ts` (PNG→RGB, dependency-free), `client/src/lib/artifactChecks.ts`
  (`checkQuadrants`, `checkDiffBands`), ops `png_quadrants` / `png_diff_bands` in `validatorOps.ts`,
  evaluated in `pyodide.ts` `gradeSolution`, which now takes `producedNames` (this run's
  `newFiles`) so the pixel ops refuse a subject the run did not write. Call site
  `ProjectWorkspacePage.tsx`.
- Lesson: `hero-comic-studio.json` — step 7 `png_quadrants:comic_page.png,panel1_b.png,…`, step 8
  `png_diff_bands:cover_signed.png,hero.png,3`; cover coordinates and copy 40/100/220; `cta.artCheck`
  on steps 2 and 3 (schema `client/src/data/projects/schema.ts`, mirror type `LessonSidebar.tsx`).
- Quick checks: `LabConceptsPanel.tsx` keys `QuestionPanel` per `projectId::taskId` (it seeds its
  picked/revealed state from the saved answer once, at mount, and the reader is reused across steps).
- AI recovery: `client/src/lib/imageGeneration.ts` (single generation path, persistent failed rows),
  `client/src/lib/artReview.ts` (pure: card + completion + preferred asset), `ArtCheckCard.tsx` in
  the rail's Output band, store fields `acceptedArt` / `artDecisions` / `artRequests` (project blob,
  server-safe), `PendingGeneration.request`, `retryGeneration`; `FilesPanel` failed rows show retry /
  dismiss; `api.ts` `PLAY_IMAGE_TIMEOUT_MS = 150_000` for `/api/play/ai/image` only.
- PDF: `Lightbox.tsx`.

## Evidence (pasted from runs on 2026-09-15)

- `pnpm eval:grader` — 43 pass, 0 fail; superseded `png_valid`-only rules still accept the
  half-empty page and the label-only cover (S1/S2), so the defect stays documented.
- `pnpm eval:grader:browser` (real Pillow 10.2 in Pyodide 0.26.4, lesson validators):
  P1 untouched starter FAILS "bottom-left quarter is still blank … bottom-right quarter is still
  blank"; P2 intended passes; P3 zip-loop passes; P4 computed corners / reverse order / RGBA /
  renamed passes; P5 swapped FAILS "holds panel 4 instead of panel 3"; P6 unsealed FAILS
  "1024×1024 … need a 1120×1120 page"; P7 stale page + no-write FAILS "wasn't written by this
  Run"; P8 stale page + half-empty rerun FAILS; C1 label-only FAILS "has 1 line of text";
  C2 40/100/220 passes; C3 old 84/156 FAILS "count as one"; C4 RGBA + loop + descenders passes.
  Metrics: label 56–99, name@100 124–208, byline@220 231–286 (gaps 25/23); old name@84 108–192 vs
  byline@156 top 167 (overlap 25 rows).
- `pnpm eval:art` — 13 pass (R5: a picture that exists but was never kept is NOT complete; R7:
  a new picture after a kept one is a late review; R8: keep mine → code still gets the kept one).
- Local preview, dev server only (every `/api/*` call 500s): failure card shown, still present
  after 12s; "Change the words" reopened the wizard with the typed prompt and the card stayed
  behind it and after cancel; "Use the sample picture" completed steps 2 and 3, `acceptedArt`
  recorded, rows and completion present after reload. Quick check: answered on step 2, step 3
  arrived with all options blank.
- `pnpm typecheck`, `pnpm build`, `pnpm validate:lessons` green at `981c3b84`.

## What to look at on staging (Codex / Suneet)

1. Step 2: generate a hero → the rail shows the review card with the four checks; "Looks right"
   completes the step; "Make it again" reopens the wizard with the previous prompt and records the
   rejection; a second generation while the first is kept shows the "new picture arrived" card.
2. Step 3: same with the 2x2 grid overlay; a three-panel strip should be rejectable by eye.
3. Steps 7/8: run the untouched starters → the exact messages above; then the corrected code.
4. Force a failure (e.g. kill network mid-generation, or the teacher daily cap) → the card stays,
   Try again works, Use the sample picture completes the step.
5. Cover: three lines with visible gaps at 40/100/220.
6. PDF lightbox: the bar above the frame; whether the frame itself is still blank in the in-app
   browser (and in a normal Chrome).
7. Quick checks: answer step 2's, open step 3's — blank.

## Known limits, stated

- The review card has only been exercised through its pure decision module; its rendering with a
  real asset is a staging item.
- `png_valid` / `files_exist` on steps 5, 6 and 9 are still presence-based (an old
  `comic.pdf` plus a run that saves nothing passes step 9). Not in the report's confirmed list;
  the same `producedNames` mechanism would close it if wanted.
- A cover graded against a `hero.png` that was regenerated AFTER signing differs everywhere and
  reads as one band; the accepted-first staging makes this unlikely, not impossible.
- Client abandons a student image call at 150s; the server may still finish and charge after
  that. No server change was made (Gate C scope).
- The blank inline PDF frame was not root-caused: `navigator.pdfViewerEnabled` is true in the
  in-app browser, no CSP `frame-src` exists, upload content type is `application/pdf`.
- The teacher-path half of S-A (`cfe0e7b8`) still awaits a teacher session.

## Addendum 2026-09-15 (evening): the identity defect Codex reproduced — fixed, on staging, live walk pending

Commit `18e9b812` on `agent/student-output-persistence`; staging merge `f22e120d` pushed to `staging`
**Deploy confirmed 2026-09-15**: served bundle moved `index-C894qAGD.js` → `index-Di4QCbzm.js`; the served
`ProjectWorkspacePage-Co2Rh_Lv.js` contains this commit's Files-tag copy; `node scripts/verify-release.mjs
https://class-lab-staging.vercel.app` → RELEASE OK 10/10, including the new probe
`api.tools/image unauth → 401` (route mounted, function boots with the `node:crypto` import).
**Still nothing in production.**

**Root cause, agreed with Codex's mechanism:** `cfe0e7b8` made the teacher `/api/tools/image` replace
the same-name row and overwrite its object, so a regeneration had the kept picture's id and URL —
invisible to the id-keyed review, bytes gone before anyone could ask.

**Fix**
- Server `api/_routes/tools.routes.ts`: one object (`<ms>-<8hex>-<filename>` under the project's
  `assets/` folder) and one INSERTed row per generation; response `{asset, assets:[asset], costCents}`.
  The lesson filename stays on the row; which row a filename means is the client's decision.
- Client `store.ts`: the review panel I ran on this fix (4 lenses, per-finding skeptics) found the
  blocker behind the reload clause — the sandbox-teacher hydration merge rebuilt the project from an
  explicit field list and dropped `acceptedArt` / `artDecisions` / `artRequests` on every load. All
  three merges (sandbox, room-teacher, student) now key-merge them, local wins. `removeAsset` clears
  decisions about a deleted picture.
- `artReview.preferredAssetId` + the Python input loader: kept picture first; then newest picture
  the learner has NOT set aside; a set-aside picture stands in only when it is all there is.
- Files panel tags same-name candidates `chosen` / `new` / `not used`; the "new picture" card says
  the code still uses the kept one.

**Evidence (pasted)**: `pnpm eval:faults` 25/25 — I1 two rows / two objects / first bytes untouched,
I1b same-millisecond collision (caught a real gap; fixed with the random tag), **I1old mounts the real
`cfe0e7b8` handler from git history and shows it replacing in place (control effective)**, I2/I3
failure paths; `pnpm eval:art` 16/16 (R14–R16 set-aside rules); `pnpm eval:outputs` D8s kept-older
beats newer, D9s set-aside yields / stands in alone; `pnpm eval:grader` unchanged 43/43; client + api
typecheck, `pnpm build` green. `scripts/verify-release.mjs` now also probes `POST /api/tools/image`
unauthenticated → 401 (route mounted, `node:crypto` import boots).

**Codex's finite acceptance — status by clause**
| Clause | Code + evals | Live |
|---|---|---|
| keep A → generate B → review card for B | I1 + R7 | pending |
| before accepting B: preview / remix / Python use A | R7, R16, D8s; loader accepted-first | pending (Python fetch is live-only) |
| Keep mine retains A after reload | store merges fixed; was the blocker | pending — **this is the leg to click** |
| accepting B switches all three | acceptArt path (unchanged) | pending |
| reject A → regenerate B → fresh review | R15 | pending |

**Minimal live script (teacher sandbox, not a room):** keep A on step 2 → generate B → card "New
hero.png" with checks, Files shows A `chosen` / B `new`, both Lightboxes differ → Run step 4: output
is A; open step 3's CTA: source thumbnail is A → **reload** → still no card for B? (there should be
none only if you decided; before deciding the card should come back) → Keep mine → B `not used`,
card gone → **reload** → still A chosen, no card → then accept B via a fresh generation or "Use this
one": Files/remix/Python switch to B.

**Noted, not fixed (out of this slice):** rejected/superseded pictures are never removed from
storage (a teacher can delete them from Files); on the student route a generated picture is not
rehydrated after reload (pre-existing; lesson is teacher-preview); `/api/tools/image` refunds the
reservation when storage/insert fails after FAL was charged (pre-existing).

## Status after Codex's identity validation (2026-09-15, late)

Codex's live pass on staging `f22e120d` (teacher sandbox): **the reproduced defect is closed** — B got
its own object, the card appeared, Files tagged A `chosen` / B `new`, Python's pixel fingerprint of
`hero.png` stayed A's before deciding and after "Keep mine", the remix wizard pre-selected A, and both
states survived reload; setting B aside then generating C produced a fresh review. **One leg
unobserved** (browser tool timed out, not a product finding): after "Use this one" on C, that Files /
remix / Python switch to C and survive reload. Codex will retake it when browser control recovers.

| Item | Implemented | Staging-verified | Production |
|---|---|---|---|
| Identity: one object + row per generation; kept picture survives regeneration and reload | yes | **yes (Codex)** except the accept-C readback leg | no |
| Failure card persists / retry / change words / sample selection / reload | yes (local proof) | **not yet by Codex** — my local evidence is not staging evidence | no |
| Grading steps 7/8, quiz freshness, cover spacing, PDF fallback controls | yes | yes (Codex, earlier pass) | no |

### What this package does and does not cover from the teacher report (tasks/todo.md numbering)

Covered: 1 output freshness; 2 completion checks; 3 regeneration identity (traced, then fixed twice —
the second time for the defect Codex found); 6 recovery without losing the request; 7 sample-art
path (after failure and from the review card; **not** "at the start" as a first-class choice);
8 partially — the visual four-panel acceptance check exists, but the lesson copy still promises
identity ("the AI keeps your hero identical in every panel", `signal-lock.whatYoullLearn`/teacherNote)
and was not rewritten to accurate guidance; 4 partially — the durable PDF chip pre-existed and Codex
saw an openable current PDF after reload; the inline viewer being blank was given a way out, not a fix.

Not started: 5 (request correlation/status for async failures — no logging change), 9 (Foundation /
Core / Extension milestones and the commit-beat understanding check), 10 (explanations needing teacher
rescue), 11 (project choice by readiness), 12 (keyboard and assistive use — the new card and tags have
accessible names but were not audited). Cover text contrast over pale art is observed, not fixed.
Panel-count behaviour of the model was deliberately not judged (Suneet's standing order); the check is
the learner's eye plus regenerate/sample.

## Closed by Codex's final staging checks (2026-09-15, `tasks/codex-final-staging-checks.md`)

Accept-C leg PASS (Files chosen, remix selected, Python pixel hash = C, after reload). Failure / Try
again / Change the words (final prompt retained; the intermediate Idea field is not) / sample fallback
PASS against a real server-side rejection; a later real generation did not replace the chosen sample.
RELEASE OK 10/10. **Every item in the bounded package is now staging-verified. Nothing is in
production.** The branch is pushed (`origin/agent/student-output-persistence` @ `18e9b812`); the PR body
is `tasks/claude-prod-pr-draft.md`; **PR #127 opened 2026-09-15 at Suneet's request**
(https://github.com/loadingpeacefully/class-lab/pull/127). Merge is Suneet's; release verifier to run on the
PR preview before, production after.

Follow-ups recorded, not done: plain-language copy for the overlength-prompt rejection; the unexplained
"Running…" stall; and the report items outside this package (tasks 5, 9–12, identity copy, contrast,
PDF viewer cause).

## Production verification + correction (2026-09-15, 13:05–13:35)

Clicked on production in Suneet's signed-in teacher sandbox — see `tasks/claude-team-summary-2026-09-15.md`
for the full list (accept/reload, steps 7/8 messages, quiz freshness, PDF bar, failure card via real
rejection, one real generation as a candidate, Keep mine after reload). Release verifier on production:
RELEASE OK 10/10.

**Correction:** the lesson is `status: "published"` (student-visible per `client/src/lib/catalog.ts:104`);
earlier "teacher-preview" wording here and in the PR body was wrong. Student-route limits are live:
generated pictures are not rehydrated after reload (pre-existing; sample art stands in), and the AI cards
were never exercised in a student session.
