# ClassLab — GO / NO-GO Deploy Report
**PR:** `agent/workspace-shell` → `claude/relaxed-galileo-vspgn` (deploy = merge → live in ~60s)
**Intended ship:** Lesson 1 (`tiny-l1-signal`) + Lesson 2 (`tiny-l2-kitchen`) + right-rail/tab/notes-console UI + shared engine changes. L3–L10 held back.

---

## 1. VERDICT: **GO-WITH-FIXES**

The L1/L2 ship path is **code-clean and ship-ready** — every mandatory gate is green (`typecheck` api+client Done · `build` ✓ 5.12s · `validate:lessons` OK all 11 · `eval tiny-l1-signal` PASS · `eval tiny-l2-kitchen` PASS), there is **no P0** anywhere on the L1/L2 path, and every confirmed defect on that path is P2/P3 quality or latent-edge. **However, the PR as committed does NOT match the stated scope:** `client/src/data/projects/index.json` (lines 1–13, verified) registers **all 11 projects** and `client/src/data/modules/coding-fundamentals.json` marks **all 10 tiny lessons `"open"`** (verified, 10× `"status": "open"`), so merging as-is publishes the un-curated **L3–L10** to every teacher simultaneously — contradicting the one-lesson-at-a-time plan. This does **not break a live kid** (students are double-gated out of all `tiny-*` and can only be assigned Robo rooms — verified below), so it is not a NO-GO, but it **must be curated before raising the PR**, plus the `008_bug_reports.sql` migration must be hand-applied at merge. Do those two things and this is a clean GO.

---

## 2. Blockers (must-fix before PR)

**There are ZERO P0/P1 *code defects* on the L1/L2 ship path** — the L1/L2 content, UI, and engine changes are safe to ship. The must-fix items below gate *scope and data*, not correctness:

### BLOCKER 1 — Curate the catalog: trim index.json AND set L3–L10 to placeholder (both levers needed)
- **Why:** `client/src/data/projects/index.json` on this branch = 11 ids (`robo` + `tiny-l1…l10`); deploy branch = `["robo-big-day-out"]` only (both verified via `git show`). `index.json` is `VISIBLE_PROJECT_IDS` (`ProjectWorkspacePage.tsx:39`) and drives loadability + the Landing catalog. Separately, `coding-fundamentals.json` marks all 10 lessons `"open"`, and `ModulePage.tsx:119/176` renders a `▶ Play` link for every `open` lesson (`status === "open"`), with `:151` rendering "Coming soon" for non-open. Both levers are independent — trimming index.json alone still leaves Play buttons; changing status alone still leaves lessons loadable by deep-link.
- **Exact fix (before merge):**
  1. `client/src/data/projects/index.json` → `["robo-big-day-out", "tiny-l1-signal", "tiny-l2-kitchen"]` (keep the L3–L10 JSON files on the branch, just unregistered).
  2. `client/src/data/modules/coding-fundamentals.json` → set the 8 lessons L3–L10 `"status": "placeholder"` (lines with `"status": "open"` at 26,39,53,66,79,92,105,118,131,144 — keep L1/L2 open, flip the rest).
  3. Re-run `pnpm validate:lessons` (must stay "OK — all 11 valid" — files still parse) and `eval tiny-l1-signal` / `tiny-l2-kitchen`.

### BLOCKER 2 — Hand-apply the `008_bug_reports.sql` migration at merge
- **Why:** The shipped `EditorTabs` Bug-Report button (`EditorTabs.tsx:242` → `BugReportButton`) writes to the `bug_reports` table. `api/migrations/008_bug_reports.sql` is **new on this branch** (absent on deploy branch) and migrations are applied by hand (CLAUDE.md §3). The write path fails **soft** (`bugReport.ts` logs and returns `{ok:true}`), so nothing crashes — but **every bug report is silently dropped until the SQL is run**. No code rollback restores the table.
- **Exact fix:** Run `008_bug_reports.sql` against prod Supabase at/before merge; flag the dependency explicitly in the PR body.

> Bug 7 (whiteboard-snapshot 401) is a **real P1 but NOT on the L1/L2 path** — see §5. It is a pre-existing live defect for **Robo student sessions only**; teachers (JWT) and all L1/L2 play are unaffected. Not a merge blocker; disclose in the PR that it is *not* fixed.

---

## 3. Ship-path health (per area)

| Area | Status | Note |
|---|---|---|
| **L1 (tiny-l1-signal)** | ✅ clean | `eval` PASS (14 steps · 0 fail). Bugs 1/4/5 verified fixed (strict hat load-bearing, `order-again` removed → wrong order crashes, only hat-descendants compile). One P3: `commonError` "overshoots the goal" (`tiny-l1-signal.json:183`) describes an impossible failure — cosmetic author metadata, non-load-bearing. |
| **L2 (tiny-l2-kitchen)** | ✅ clean, 1 caveat | `eval` PASS (12 steps · 0 fail). Solvability, both debug seeds, scene/board parity, checkpoints all verified. **Caveat (P2, shared engine):** jump handler doesn't collect the crumb it lands on (`MazeStage.tsx:806–824` vs move-collect at `:782–791`) → off-taught-path experimentation can stand on the cheese and get "try again." Taught solutions are safe. Optional P3: palette exposes inert 📣 Call-for-Pib block; switch toolbox to `robot-home-jump`. |
| **SproutSidebar** | ⚠️ caveat (latent) | Not triggered by this deploy (L1/L2 are brand-new; no stale `currentTaskId` exists). `currentIdx === -1` is undefended (`SproutSidebar.tsx:81` → "Step 0 of N", all-locked TOC, both arrows dead) — becomes live only when a *shipped* lesson's task IDs later change under a student with saved progress. Plus dead code (unused `ReadAloudButton`/`Hints`, dead `onReplayStory` prop, inflated "Earned XP" pill) — all P3, all non-blocking. |
| **Tabs (EditorTabs)** | ✅ clean | All 6 pseudo-tab SVG paths valid, every `PSEUDO_TAB` id has meta, file tabs unchanged, build/typecheck green. P3s only: pseudo-tabs are non-focusable `<div onClick>` (pre-existing, not a regression); LabConcepts inactive tint == active accent (cosmetic). |
| **Rail / Notes / Console** | ⚠️ caveat (latent) | **P2:** `ConsolePanel` did NOT get the light-box text fix `NotesPanel` got (`NotesPanel.tsx:65` hardcodes dark text; `ConsolePanel.tsx:13–18` still uses `--ctp-*` vars) → light-on-white/**unreadable console text in dark/vibe theme** over the new forced-white box. Bounded: default theme is `light` (readable) and Tiny Blockly lessons never populate `consoleEntries`, so it only bites a dark/vibe user running Python — i.e. **Robo** (now newly white). Real shipped inconsistency; fix alongside the Robo chrome change. Also P3: gate regex duplicated in 2 files (desync trap). |
| **runCode / hat semantics** | ✅ clean | Strict hat semantics traced correct (`runCode.ts:32–56`): no-hat+strict → `""`; flag sorted last; Robo non-strict via `isRoboProject`. Bugs 1/5 fixed. **P2 to disclose:** this changes LIVE Robo's exec path from `workspaceToCode` → `generateRunCode(strict:false)`; output is byte-identical for a single connected flag-stack, only delta = loose/disconnected top blocks now dropped (documented intended fix). Spot-check a Robo run in preview. |
| **Seed / gate** | ✅ clean | Robo + robot-home seed/Reset byte-identical (commit `9969277` additive only). `masteryStars` hat-scoping inert on L1/L2 (no forcing config), correctness fix on held-back lessons. First-open/Reset trace verified (lone hat, never blank/double). |
| **Regression (shared engine → Robo)** | ✅ clean | All new block defs additive (no existing block modified), schema diff 0 removals (all `.optional()`), worker RPC cases guarded, `MazeStage` win-logic preserves crash guard. Robo eval: all 10 mazes solvable. Two intentional cosmetic Robo changes to disclose: Blockly toolbox recolored dark→light (`AppLabPanel.tsx:41–45`); robo JSON copy edited (em-dash→comma + additive `stepType` tags, no solvability change). |
| **Bugs (report status)** | ⚠️ 4/5 fixed | Bugs 1, 2, 4, 5 verified fixed. **Bug 7 still open** (see §5). |
| **Deploy readiness** | ✅ green, 1 caveat | typecheck/build/validate:lessons/eval-L1/eval-L2 all pass; 40 image paths resolve & git-tracked; `--frozen-lockfile` up to date; zod present. **Caveat:** `pnpm eval:lesson` (all) exits **non-zero** because live Robo fails 3 new coverage guards (`start-event/reactive-event/multiple-events never taught`) — advisory content-depth, NOT a runtime break; do NOT wire it into a blocking gate as-is. |

---

## 4. Curation plan — INCLUDE vs HOLD BACK

The PR diff is large: **309 files, 41,405 insertions** (197 client, 93 docs, 8 prototypes, 5 api, 2 scripts, lockfile, package.json, CLAUDE.md, .gitignore).

**INCLUDE in the PR:**
- L1/L2 lesson JSON (`tiny-l1-signal.json`, `tiny-l2-kitchen.json`) + `coding-fundamentals.json` (with L3–L10 flipped to `placeholder`).
- All shared engine changes (`runCode.ts`, `worker*.ts`, `blocks*.ts`, `MazeStage.tsx`, `toolbox.ts`, `magic-pet.seed.ts`, `registry.tsx`) — they are additive and non-regressing, and L1/L2 depend on them.
- UI: `AppLabPanel.tsx`, `SproutSidebar.tsx`, `EditorTabs.tsx`, `NotesPanel.tsx`, `ConsolePanel.tsx`, `ProjectWorkspacePage.tsx`, `tinyScenes.tsx`.
- `schema.ts` (additive optional fields), `scripts/eval-lesson.mjs` + `scripts/validate-lessons.ts` (tooling), `api/migrations/008_bug_reports.sql` (**+ hand-apply**), `package.json` + `pnpm-lock.yaml` (frozen-lockfile verified up to date).
- `index.json` trimmed to `["robo-big-day-out","tiny-l1-signal","tiny-l2-kitchen"]`.
- The Robo JSON copy edit + Blockly light-toolbox restyle (intentional; **call out in PR body** since Robo is live).

**HOLD BACK (keep files on branch but keep dormant):**
- **L3–L10 dormancy = two locks:** (1) NOT in `index.json` → not in `VISIBLE_PROJECT_IDS`, so `/projects/tiny-l3…` shows the error page (`ProjectWorkspacePage.tsx:64,690`); (2) `status:"placeholder"` in `coding-fundamentals.json` → ModulePage shows "Coming soon", no Play link (`ModulePage.tsx:151`). Re-open **one lesson per subsequent PR** as it clears curation (add its id back to index.json + flip its status to `open`).
- **Room-gating confirms no live-kid exposure:** `NewRoomDialog.tsx:14` offers **only** `robo-big-day-out` to student rooms, and students are blocked from every `tiny-*` at `ProjectWorkspacePage.tsx:64`. So even fully "open," L3–L10 are teacher/sandbox-only — never assignable to a child.

**CONSIDER STRIPPING (repo hygiene, non-functional — optional this PR):**
- `docs/paid-experience/**` — 93 docs incl. curriculum CSVs and `source-code.org/*.csv` scrape dumps (research source material; unreachable at runtime).
- `prototypes/sky-school/**` — 8 files (HTML + PNG mockups; not built or linked).
- Stray/unlisted project JSONs: `tiny-l1-first-steps-out.json`, `tiny-l3-climb.json`, `tiny-l3-climb-stairs.json`, `tiny-sample-maze.json` + `.bak` files (`tiny-l3-loops-artist.json.bak`, `tiny-l3-loops-maze.json.bak`) — dead weight; non-`.bak` ones emit lazy chunks but are unreachable (absent from index.json + every Link). Move to a PARKED area or delete.

---

## 5. Bug-report status (the 5 production bugs)

| Bug | Status | Evidence |
|---|---|---|
| **Bug 1** — no green-flag hat ⇒ nothing runs (flag load-bearing) | ✅ **FIXED** | `runCode.ts:37–38` filters top blocks to hats, returns `""` in strict mode when none; `AppLabPanel.tsx:476` passes `strict:!isRoboProject`. Seed always supplies an `event_when_flag_clicked` hat. |
| **Bug 2** — student `saveProject` uses token auth (not Bearer) | ✅ **FIXED** | `store.ts:1374–1381` routes student saves to `apiPlayProgressPut` → `X-Student-Token` → server `requireStudent` (`play.routes.ts:118`). |
| **Bug 4** — `order-again` removed; wrong order crashes | ✅ **FIXED** | `grep 'order-again'` → none; replacement `commands-in-order` sets `crashOnWall:true` (`tiny-l1-signal.json:231`); wrong-direction line now `lose`. |
| **Bug 5** — only hat descendants compile; loose blocks ignored | ✅ **FIXED** | `generateRunCode` compiles exclusively via `blockToCode` on hats (`runCode.ts:46–55`); `workspaceToCode` only in non-strict Robo no-hat path. |
| **Bug 7** — student LabBoard "Snap" 401s "missing Bearer token" | ❌ **STILL OPEN** | **Verified:** `apiUploadSnapshot` (`api.ts:150–155`) uses `request()` (Bearer path) with **no `isStudentSession()` branch** — unlike `apiGenerateImage`/`apiAiPrompt`/etc. which branch at `api.ts:88/194/253`. `authHeader()` returns `{}` for a token student (`api.ts:42`). Server `/api/tools/snapshot` is `requireAuth` (`tools.routes.ts:303`). A student `/play` session in live **robo-big-day-out** hits the 401 → `📸 Save failed`. **Pre-existing, not newly regressed; not an L1/L2 blocker (students can't reach tiny, teachers use JWT). Its claimed fix is absent — do NOT advertise as fixed.** Fix: branch `apiUploadSnapshot` on `isStudentSession()` to a token-authed play route + a `requireStudent` server route scoped to `req.studentId/teacherId`. |

---

## 6. Pre-PR checklist (ordered)

1. **Curate index.json** → `["robo-big-day-out","tiny-l1-signal","tiny-l2-kitchen"]`.
2. **Curate `coding-fundamentals.json`** → flip L3–L10 (8 lessons) `"status": "placeholder"`; keep L1/L2 `"open"`.
3. **(Optional, recommended) strip clutter** — `docs/paid-experience/**`, `prototypes/**`, stray/`.bak` project JSONs.
4. **Re-run the gate suite** and paste output into the PR "how verified" block:
   `COREPACK_ENABLE_STRICT=0 pnpm typecheck` · `pnpm build` · `pnpm validate:lessons` · `node scripts/eval-lesson.mjs tiny-l1-signal` · `node scripts/eval-lesson.mjs tiny-l2-kitchen` (all confirmed green today).
5. **Do NOT gate on `pnpm eval:lesson` (all)** — it exits non-zero on live Robo's advisory coverage checks (expected; not a runtime break).
6. **Preview spot-checks** before merge: (a) a valid **Robo** program still wins (exec path changed to `generateRunCode`); (b) L1 `jump-over` and an L2 debug step play through; (c) eyeball the Robo copy diff (em-dash→comma) and the light Blockly toolbox restyle.
7. **PR body must state:** blast radius A/B (content + shared engine touching live Robo) · reversibility (revert = rollback; **migration is NOT auto-reverted**) · the **`008_bug_reports.sql` hand-apply dependency** · Robo copy/toolbox/console-chrome changes are intentional · **Bug 7 remains open for Robo student snapshots** · L3–L10 held dormant via index.json + placeholder status.
8. **At merge:** run `008_bug_reports.sql` against prod Supabase; keep a one-click revert ready.
9. **Open with `--base claude/relaxed-galileo-vspgn`.** Only Suneet merges.

**Post-ship follow-ups (not blocking):** Bug 7 student-snapshot route · `ConsolePanel` dark/vibe text fix (mirror NotesPanel) · L2 jump-collects-crumb parity + `robot-home-jump` toolbox · SproutSidebar `currentIdx<0` clamp + dead-code purge.