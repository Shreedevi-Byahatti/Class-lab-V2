# Build Your Planner: teacher-feedback update (one PR)

Source: `Build_Your_Planner_Product_Feedback_Report.docx` (teacher feedback) plus a real
end-to-end playthrough on 2026-09-25 (all 13 steps, real mouse drags, Chromium + WebKit +
Firefox, offline). Branch `agent/planner-feedback`, base `claude/relaxed-galileo-vspgn`.

Release class: **B** (component logic + schema additions + validator tightening). No
migration, no API change, no AI change. Step ids are unchanged, so saved progress
(`completedTaskIds`) is unaffected. `planner-blocks` is the only `runtime:"web"` lesson, so
the Live Preview problem is project-specific, not ClassLab-wide.

One PR by request. Each area (A / B / C) is its own commit so it can be reviewed and reverted
on its own.

## What the playthrough proved (the bugs this PR fixes)

| # | Seen on screen | Where |
|---|---|---|
| P1 | Firefox: pressing Add before the JS step (or without 🚫) turns the phone into "Hmm. That address doesn't look right". Chrome/Safari silently reload and wipe the typed text. | form has no `action`; nothing stops the submit (`blocks-web.ts:106`) |
| P2 | XP / level / badge toasts sit on top of the phone's task list. | `Toaster.tsx:37` fixed bottom-right, global |
| P3 | "Make it remember" cannot work in the phone: `localStorage` throws in the sandbox. Tasks vanish on every rebuild; the ship-it "look what you built" phone is empty. | `PhonePreview.tsx:168`, `REMEMBER_HELPER` catch |
| P4 | Step 1 phone shows the raw text `{planner_title}`. | buffers seeded before the pick (`ProjectWorkspacePage.tsx:606`) |
| P5 | The three file blocks overlap on the canvas at 1440px. | seed x = 24 / 360 / 700 |
| P6 | A failed Check says only "Not done yet, peek at the hints", never which block is missing. | `ProjectWorkspacePage.tsx:703` |
| P7 | The phone is 216px wide with no way to enlarge it, and no way to "close and reopen" the app. | `PhonePreview.tsx:174` |

## A. Live Preview (report P0: "Fix Live Preview")

- **A1 Add-button guard (preview only).** The preview shim adds a page-level `submit`
  listener (probe: works in all 3 engines, and a student's own `preventDefault` still wins). If no student code stopped the send, the shim stops the navigation (so no browser
  ever shows an error page) and tells the parent. The parent then **acts out the real
  reload**: a fresh mount (typed text is gone, as in a real browser) and a short banner on the
  phone. With no handler: "Add isn't wired up yet. JavaScript makes it work." With a handler
  that forgot 🚫: "Your page reloaded and wiped your task. The 🚫 stop the page reloading
  block fixes that." If 🚫 is in the code but didn't run (an error, or 🙈 placed above it),
  the banner says to put 🚫 first instead of blaming a missing block. The parent decides from
  the JS buffer plus whether an error fired during the send. Reload messages are rate-limited
  (at most one remount a second) and handled before the Console fallback
  (`PhonePreview.tsx:109`). This is honest because the task still vanishes. The validator still
  requires `preventDefault`. The downloaded file never carries the shim (`shim:false`).
- **A2 Storage stand-in (preview only).** The shim replaces `window.localStorage` with an
  in-memory store (probe: `defineProperty` works in all 3 engines). It is seeded by the
  parent at mount and synced back by postMessage, and kept in parent memory per project for
  the tab session (not persisted, so no new copy of a child's data). Result: `remember()`
  really works in the phone, and once it is in the code, tasks survive rebuilds, Checks and
  Restart. Before step 12 tasks still vanish, which is exactly what step 12 teaches.
  Rules: the seed JSON escapes `<` as `\u003c` (a task named `<!--<script>` otherwise
  swallows the page); the seed is injected inside `PhonePreview.run` *after* hashing, so a
  storage write never causes a remount; the store lives outside `projects[id]` (which is sent
  to the API) and is cleared on `resetProject`; per-key and total caps throw
  `QuotaExceededError` like a real browser; strings only, and a missing key returns `null`.
  A small "preview memory" note sits under the phone, because it forgets on a ClassLab reload
  where a real browser would not.
- **A3 Phone controls.** `↻ Restart app` (fresh mount = close and reopen, the explicit Run)
  and `⤢ Bigger` (scale the same phone up in an overlay for Zoom demos; a style change
  only on the same element, never a portal or reparent, so the running app is not
  remounted; verified by asserting typed tasks survive the toggle).
- **A4 Toasts off the phone.** A non-persisted store flag moves the toast stack to the bottom
  while a `runtime:"web"` lesson is open (position chosen by screenshot so it covers neither
  the Blockly drawer nor the phone), and is cleared on unmount. Not persisted (`partialize` is an
  allowlist). Every other lesson is unchanged.
- **A5 Pre-pick preview defaults.** New optional `default` on a character-sheet field
  (`planner_title: "My Planner"`, `theme_color: "#8839ef"`), used only when assembling the
  preview before the pick, through ONE shared `previewDoc()` helper for all three callers
  (`runWeb`, `handleBlockSource`, the refresh effect) so the hashes match. Never applied to
  buffers or to `blockSeed`, so the later pick still fills them.
- **A6 Canvas layout.** Measured full-size blocks: index.html 452×304, style.css 489×336,
  script.js 321×592. New seed: index.html (24,24), style.css (24,380), script.js (560,24),
  and the same for each step's teacher `solutionBlocks`. New starts only; saved workspaces
  keep their own positions.
- **A7 Name the missing block.** When a block step's Check fails, grade each clause on its own
  (`parseValidatorRule` + `gradeSolution`, no grader change) and look the first failing clause
  up in a static clause → block-name table next to the web blocks, e.g. "Missing: 🚫 stop the
  page reloading". A test asserts every clause in the lesson has a label. Falls back to
  today's text.
- **A8 Checks that prove the app works (review finding).** Step 9's check does not require
  📥 get-what-they-typed, and the 💾 helper (in the step 9 drawer) contains `createElement` /
  `appendChild` / `textContent`, so a broken app can pass, and Milestone 2 would certify it.
  Add **behaviour checks**: before grading, the page runs the child's app in a hidden sandboxed
  frame and really submits a test task (`add_works`), taps it (`crossoff_works`), and reopens
  it with the storage stand-in (`remember_works`). New additive grader ops read the results from
  the context, like `preview_ok`. The existing text clauses stay (they drive A7's names).

## B. Stopping points as earned ranks (report P0: "learner-level milestones")

**Decision (2026-09-25, after review):** this is a DEMO lesson, one session. The report
asks for Minimum → Core → Extended milestones and a "next class" cliffhanger. We follow
the shipped Hawkeye design instead (PR #147, commit `ad266c91`). The reason: a
progress marker ("Milestone 1 of 3", slow/medium/fast) labels the child and tells
them what they did NOT do, while a title they earned is something they keep. There is
no next class to promise. The report's own goal, that a slower child still leaves
with a sense of achievement, is what the ranks deliver.

- **Ranks, in the lesson's own story** ("every app on your phone was built by a
  person; today, that person is you"):
  - **Web Designer** after step 7 (the report's "Minimum: CSS"): bones and skin.
  - **Web Developer** after step 9 (the report's "Core: JavaScript / Add Task"):
    the brain.
  - **App Maker** at ship (the report's "Extended"): named in the ship-it page.
- **The checkpoint card is production's shared card** (landscape, "✓ You learned"
  as LabConcepts titles, "Up next · steps a to b"). It shows the child's own app,
  has "Download my planner so far", keep going as a story invitation ("Now give it
  a brain →"), and "Stop here for today", which makes a partial session a finished
  one.
- **Schema:** `task.milestone` = { over, title, sub, learned[concept ids], next[step
  ids], continueLabel }. There is deliberately no level field. It is never on the
  last step, learned concepts must be taught by then, and "Up next" must point
  forward.
- **Fires only on a live completion** (the store's `classlab:task-complete`), queued
  with the production card's ref guard.
- **Room view:** the earned title per student ("🏅 Web Designer", "🚀 Shipped").
  No pacing ladder anywhere, matching production's revert of Hawkeye's teacher
  pacing notes (`d3264249`).

## C. Explaining JavaScript (report P1: visual, output-first, code snippet)

- **C1 `planner-add-live` scene** (events-teach, **replacing** `planner-events`, which only
  showed tap → row). An **Action → Event → JavaScript → Result**
  strip over a mini phone. Tap Add, and the 7 handler lines light up one by one with a
  plain-words note each. The row appears when line 6 (`appendChild`) runs, and the box
  clears on line 7.
- **C2 `planner-crossoff-live` scene** (crossoff-teach). Tap a task: the JS line adds the
  `done` label, then the `.done` CSS rule draws the line. Two files, one effect.
- **C3 Code-snippet questions.** Optional `check.code: { lang, source }`, rendered as a
  highlighted snippet above the question and outside the fixed 360px answer box
  (LabConceptsPanel only; ConceptBeats untouched). Saved answers are stored per step at
  index 0 and pre-fill the card, so a *new* question would appear already answered for a
  returning child. Snippets are therefore added to existing questions whose options and
  answer stay the same: meet-the-files (its "look at the code above" moves next to the
  question), events-teach (the handler, for "which step happens first"), crossoff-teach
  (toggle + `.done`, for "what draws the line"). The wording may point at the snippet;
  options do not change.

## Not doing (and why)

- No redesign, no removed or renamed steps, no validator changes: the working part is the
  real app, and saved progress keys on step ids.
- No splitting into three lessons and no hard gates: milestones are stopping points.
- No `allow-same-origin` on the sandbox (child-safety isolation).
- No cross-project snippet rollout (Hawkeye, Robo): C3's field makes it possible later.
- No AI features, no IDE redesign, no "positioning" work (messaging, not code).
- No persisted preview storage and no teacher live-preview of a student's app (needs data
  flow and review of its own).
- Not tested here: `/play` student and room sessions need a database. Staging is the gate.
- No PR split: requested as one PR. Mitigated with one commit per area.
- Ship-it copy gains one honest line: some browsers (Safari) won't let a downloaded file
  remember, and Chrome will.

## Verification

typecheck, build, validate:lessons, `test:client` (new tests added to its explicit file list:
webPreview guard/storage/escaping/`shim:false`, behaviour checks, clause labels, schema
refinements), `preview-capability-check`, and the 3-engine real-drag playthrough extended to
assert every P1-P7 fix, A8's broken-app rejections, both milestones, and the partial download.
