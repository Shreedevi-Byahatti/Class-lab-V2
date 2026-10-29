# Production-delta ledger: `agent/student-home-portfolio`

**What this is.** Every change on this branch that a CURRENT production user
(teacher, admin, demo student) or the deploy would notice if the branch were
merged as is, with where it lives, how risky it is, whether it is switched off
in production, and what to do with it before any production PR. Paid students
are listed too, but none is live (SPEC header, owner fact): today only teachers
testing paid rooms through a child link reach those paths.

**Written by:** layout session, 2026-10-29. Docs only; no code was changed
for this ledger.

## 0. Baseline and method

| | Value |
|---|---|
| Production | `db3eebd0` (Merge PR #170). `git fetch origin claude/relaxed-galileo-vspgn` → `origin/claude/relaxed-galileo-vspgn` = `db3eebd0af8524957299cc50cb6b65951eb36c3e`, and `git merge-base HEAD origin/claude/relaxed-galileo-vspgn` = the same sha. Production has not moved since our last merge, so there is no second delta to report. |
| Branch | HEAD `a1ba95b5` (one demo-seed commit after the `0d4da74a` named in the task; it touches only `client/demo/server/seed.ts` and `types.ts`). |
| Diff | `git diff db3eebd0...HEAD -- client api scripts package.json .github vercel.json` → `156 files changed, 15270 insertions(+), 635 deletions(-)`: 109 added, 47 modified. |
| `api/`, `.github/`, `vercel.json` | **No change.** `git diff --stat db3eebd0...HEAD -- api .github vercel.json \| wc -l` → `0`. |
| Not covered | Uncommitted edits another session had in the shared working tree while this was written (`ModulePage.tsx`, `StudentHomePage.tsx`, `DashboardKit.tsx`, `lessonArt.ts`, three CSS files, `demo.html`, `scripts/demo-reset-check.mjs`). The build checks in §3 ran on a clean checkout of `a1ba95b5`, not on that tree. |

Gate words used below:
- **ungated**: runs in a production build.
- **DEMO**: `import.meta.env.VITE_CLASSLAB_DEMO === "1"`. Only `pnpm demo` sets it. Vite inlines the value at build time, so in a production build the branch is folded away (§3 proves this).
- **PF**: `portfolioEnabled()` (`lib/portfolio/enabled.ts:5`), which is the DEMO flag under another name.
- **DEV**: `import.meta.env.DEV`, which is false in `vite build`.

Classes follow CLAUDE.md §2: A = cosmetic or content, B = logic or UX, C = critical.

## 1. Ledger

### 1a. Every signed-in user: chrome, theme, router (ungated)

| # | Change | Where (HEAD) | Who sees what | Class | Gate | Recommendation |
|---|---|---|---|---|---|---|
| 1 | Body colour follows the theme. `<body class="bg-bg text-text">` removed, so `index.css` base `body { background: var(--ctp-base); color: var(--ctp-text) }` now applies. Production's Tailwind `bg`/`text` were fixed Mocha (`tailwind.config.ts:52,61`: `#1e1e2e`, `#cdd6f4`). | `client/index.html:17`; `client/src/index.css:149-153` | Everyone in Light (the default theme). The body behind the app was dark navy, and any element with no colour of its own inherited near-white text. Both are now Latte. This is global: any light-theme text that relied on inheriting the pale Mocha colour changes colour. | A, global (classify up: needs a 3-theme screenshot pass) | ungated | Keep, in **PR-1** (WP1 theme), with screenshots of every top-level page in light, dark and vibe. |
| 2 | Theme selectors `html[data-theme=x]` → `[data-theme=x]`; `color-scheme` moves onto each theme; `--panel-bg` added to vibe. | `client/src/index.css:30,61,89` | No visible change on `<html>` (production sets `data-theme` only there, `App.tsx:58`). It lets a nested `data-theme` re-scope (portfolio preview frames). Vibe `--panel-bg` resolves to the same value as before. | A | ungated | Keep, PR-1. |
| 3 | Nav link text `--ctp-subtext0` → `--ctp-subtext1` (contrast 4.06 → 5.1:1 in Latte). | `client/src/index.css:292` | Every user: inactive nav items are a shade darker (light) or lighter (dark). | A | ungated | Keep, PR-1. |
| 4 | TopNav bar on `var(--ctp-mantle)` with a `surface0` border instead of fixed `#ffffff` / `#ece9f4`. Active-pill badge is `crust`/`text` instead of white/`#11111b`. | `client/src/components/TopNav.tsx:89,289` | Every user. Dark and vibe users get a dark top bar where production shows a white one; light users get Latte mantle (`#e6e9ef`), not white. | A | ungated | Keep, PR-1. Open item QA3-09: the light active pill is 3.46:1. |
| 5 | Rooms nav item active on `/rooms/:id` too. | `TopNav.tsx:145` | Teachers: "Rooms" stays highlighted inside a room. | A | ungated | Keep, PR-1. |
| 6 | Global import of `styles/studio-tokens.css`. | `client/src/main.tsx:9` | Inert for production components: it adds 24 new `--*` tokens on `:root` / `[data-theme]` plus `.sd-root` rules. None of the 24 names exists in production `index.css` or is read by production code (checked by name against `db3eebd0`, 0 hits). Adds CSS bytes to the main sheet. | A | ungated | Keep, PR-1 (or move the import to the pages that use it, in PR-4). |
| 7 | React Router future flags `v7_startTransition`, `v7_relativeSplatPath`. | `client/src/main.tsx:42` | Every user. Inferred, not observed: with `startTransition`, a click to a not-yet-loaded lazy page keeps the old page on screen until the chunk arrives, instead of showing `RouteFallback`'s spinner. `v7_relativeSplatPath` changes only relative links inside the `path="*"` shell (`App.tsx:124`); a grep for relative `to=` / `navigate("..")` in `client/src` found none. | B (router behaviour) | ungated | Keep, but as its **own one-line PR** (or in PR-1) with a preview check of a slow-network page change. Do not bury it in PR-4. |
| 8 | Settings: theme hint moves "(default)" from Dark to Light (production's default is already light, `store.ts` default `theme: "light"`). Students no longer call `apiGetMe` / `apiWhoami`; whoami failure is caught. | `client/src/components/settings/SettingsModal.tsx:17,199,464` | Everyone sees corrected hint text. Students stop making two calls that can only 401 (QA2-01). | A (copy) + B (2 guards) | ungated | Keep, PR-1. |

### 1b. Teachers and admins (ungated unless marked)

| # | Change | Where (HEAD) | Who sees what | Class | Gate | Recommendation |
|---|---|---|---|---|---|---|
| 9 | Teacher "Portfolio" nav item removed (D15); `/portfolio` redirects a non-student to `/rooms`. | `TopNav.tsx:35,173`; `client/src/App.tsx:170` | Teachers lose the Portfolio item and the page (their sandbox project list). A teacher bookmark to `/portfolio` lands on Rooms. With PF off, every child keeps the item (`hasReadyFinal` returns true, §3). | B (removes a teacher page) | ungated | Keep for **PR-4** (nav) with D15 written in the PR. Suneet confirms teachers are told. |
| 10 | Completion celebration: a non-student no longer sees "X is now in your portfolio." (only "+100 XP earned."). The child line is unchanged with PF off. | `client/src/components/profile/ProjectCompletionCelebration.tsx:246-255` | Teachers finishing a lesson in their sandbox or a room. | A | ungated (the `offer` half is PF, dead) | Ship with #9 in **PR-4**: once D15 removes the teacher's portfolio, the old line would be false. |
| 11 | `/modules` (no id) now redirects a teacher to `/projects`; production fell through `*` → `/` → `/rooms`. | `App.tsx:153` | Only someone typing `/modules`. | A | ungated | PR-4. |
| 12 | **Module page rewritten** (`/modules/:moduleId`): new CodeAI Studio layout, own CSS, skills rail, "Next module" card, lesson rows with states, curriculum tint. Reached by teachers from the existing LandingPage teacher shelf (`LandingPage.tsx:838`, unchanged and already in production). | `client/src/pages/ModulePage.tsx` (757-line diff; guard `:86-90`); `client/src/pages/modulePage.css` (new); `lib/modules.ts`, `lib/moduleData.ts`, `lib/lessonArt.ts`, `data/tracks/*`, `components/modules/DashboardKit.tsx` (new) | Every teacher who taps a module card on `/projects` sees a different page. The page parses every manifest with Zod at chunk load (`data/modules/index.ts:18`); a bad manifest would throw there, which `validate:lessons` now catches first (`scripts/validate-lessons.ts:644`). | B | ungated (only the "Your final piece" card is PF, `ModulePage.tsx:173`) | Keep for **PR-4**. Needs a preview review as a teacher on all five paid modules, three themes. |
| 13 | **Grouped lesson picker** replaces the fixed Coding Fundamentals list. Groups are every paid module of every paid curriculum the room touches (active lesson, opened lessons, `room.modules`, roster grades). A Grades 1-2 room now lists **Coding Fundamentals and Teach the Machine**, so a teacher can open Doodle L1-L9 (published) from the picker for the first time; `doodle-l10-expo` (teacher-preview) and `tiny-l10-capstone` (placeholder) are listed but disabled. Statuses renamed: Paused → "Opened", Never taught → "Not opened yet", Coming soon → "Not open to students yet"; "Completed" is gone (the server always sends `completed: []`). A child with a Grade 3-8 grade adds that band's modules. | `client/src/components/rooms/LessonSelector.tsx` (new, `:54`); `client/src/lib/roomLessonGroups.ts:66` (new); `RoomDetailPage.tsx:208-213`; old inline picker deleted | Teachers of paid classrooms (today: teachers testing). `POST /api/rooms/:id/lesson` accepts any `projectId` (`api/_routes/rooms.routes.ts:406-417`, no catalog check), so the picker is the only thing that decides what can be opened. | B | ungated | Keep for **PR-0** exactly as SPEC §10.5 scopes it (picker, `roomLessonGroups`, `paidModuleOf`, their tests). Suneet confirms Teach the Machine in a G1-2 picker is intended. PR-0's own gate (`grep` of its build for `Grade 4 · How AI Works` and `Mixed 1:1s` returns nothing) **fails on this branch's build** (§3): the devRoomsMock rows (#24) must stay out of PR-0. |
| 14 | Classroom card: "Coding Fundamentals · N/10 lessons" → "{paid module of the active lesson} · N opened" (or "Mixed lessons" when the list sends `unlockedProjects`, which production does not). Stat "Started" → "Started this lesson". | `client/src/pages/RoomsListPage.tsx:142,251-294` | Teachers on `/rooms`. A Teach the Machine room stops being mislabelled "Coding Fundamentals". `N` is the unlock count (`rooms.routes.ts:90-94`), so "opened" is accurate. | A/B | ungated | Card hunk: **PR-0** (SPEC §3.7). The "Started this lesson" label: PR-0 or PR-1. |
| 15 | Room page subtitle "Lesson N · Title" for a paid lesson whose title lacks the number. | `RoomDetailPage.tsx:32-37,203` | Teachers in a paid room (e.g. "Handover 📦" → "Lesson 10 · Handover 📦"). | A | ungated | PR-0 or PR-4. |
| 16 | Peek panel remounts when the room's active lesson changes (`key` includes `projectId`). | `RoomDetailPage.tsx:342` | Teachers: switching lessons no longer leaves the old lesson's peek on screen. | B (small) | ungated | Keep, PR-0 (it follows a picker change). |
| 17 | Milestone chip colours follow the theme (`color-mix` of green/mauve) instead of fixed pastel pills. | `RoomDetailPage.tsx:466-470` | Teachers, student rows in a room, dark and vibe mostly. | A | ungated | PR-1. |
| 18 | Room waiting pill, Rooms nav badge, Class/Portfolio tabs, `?tab=check|walls`. | `RoomsListPage.tsx:168`; `TopNav.tsx:38,145`; `RoomDetailPage.tsx:50,83,234-246` | Nothing in production: the pill gets `undefined` and renders null, the badge is 0, the tabs are not rendered (§3). | B | PF (verified dead) | **PR-5** (dark). |

### 1c. Demo students

| # | Change | Where (HEAD) | Who sees what | Class | Gate | Recommendation |
|---|---|---|---|---|---|---|
| 19 | Demo project card copy: two em dashes become full stops ("You're mid-adventure. Pick up right where you left off."). | `client/src/pages/LandingPage.tsx:1086-1087` | Demo children on `/projects`. | A | ungated | PR-1 or PR-2. |
| 20 | LandingPage progress rules moved into `lib/studentProgress.ts` (`lessonStatus`, `stepsOf`, `localStarted`, `serverStarted`); a parity test freezes the old closures as an oracle. | `LandingPage.tsx:392,505`; `client/src/lib/studentProgress.ts` (new) | Intended: nothing. Same rules, same clamp. | B (refactor) | ungated | **PR-2**, with `studentProgress.test.ts`. |
| 21 | Completion celebration "Send to my teacher" offer; `/portfolio` becomes MyPortfolioPage for children. | `ProjectCompletionCelebration.tsx:18-27,258-276`; `PortfolioPage.tsx:28` | Nothing in production: `offerFor` compiles to `return null` and `PortfolioPage` to the old list (§3). | B | PF (verified dead) | PR-5. |

### 1d. Lesson engine and saved state (every user who plays a lesson, ungated)

These are fix-round-1 edits (QA1-02, QA1-13). They change saved data or what loads, so they get their own PRs rather than riding in a layout PR.

| # | Change | Where (HEAD) | Who sees what | Class | Gate | Recommendation |
|---|---|---|---|---|---|---|
| 22 | Server-ahead merge. When the server lists a step as completed and this browser's copy does not, that step's saved per-step canvas comes from the server even if local has one. Before, local always won, so a stale local copy could put an empty canvas over a solved level and the next save erased it on the server too. | `client/src/lib/appLabMerge.ts:19-23,46-49`; `client/src/store.ts:1974,2026,2218` | Teachers and demo children who play the same lesson on two devices or after a cleared backup. Changes which program reappears on a step. | B (state merge; touches persisted data) | ungated | Keep, as its **own production-fix PR** (not in the SPEC train yet), with `appLabMerge.test.ts` and a staging two-device check. It fixes a real data-loss path that exists in production. |
| 23 | Solve-time stamp: when a per-step canvas wins, its program is saved under that step at once (`setAppLabBlocks(..., tid)`), not left to whatever autosave comes last. | `client/src/components/workspace/AppLabPanel.tsx:776` | Everyone in per-step maze/workshop lessons: one extra store write per solve; the stored program for a solved step is the winning one. | B | ungated | Same PR as #22. |
| 24 | Blockly media served from `/blockly-media/` (16 files copied from `blockly@12.5.1/media`) instead of Blockly's default `blockly-demo.appspot.com`. | `client/src/lib/blockly/inject.ts:59,63`; `client/public/blockly-media/*`; comments only in `WebBlockLab.tsx:188-191,411` | Every Blockly surface. Behind a school firewall that blocks appspot, the trash can, cursors, sprites and click sounds now appear where production shows nothing or stays silent. The same files are copied, so where appspot already loaded nothing should look different. Every inject goes through `injectBlockly` (grep: no direct `Blockly.inject(` call outside `inject.ts`). | A/B (static assets plus one inject option) | ungated | Keep, **own small PR**. Verify on the Vercel preview that `/blockly-media/sprites.png` returns `image/png`, not `index.html` (the SPA rewrite in `vercel.json` excludes only `api/` and `assets/`; Inferred that Vercel serves the static file first, as it does for `/robo/*` and `/tiny/*` today). Re-copy the folder on any Blockly upgrade. |
| 25 | `?step=<taskId>` on `/projects/:id` opens that step after state loads, then drops the parameter. `selectTask` keeps every step gate. | `client/src/pages/ProjectWorkspacePage.tsx:1706-1714` | Dormant: nothing in production links with `?step=` (only the portfolio's "Open the lesson"). A hand-typed URL can jump to an already-reachable step. | B (small) | ungated | PR-5 (it exists for the portfolio fix flow). |

### 1e. Paid students (none live; reached today only by teachers testing a paid room through a child link)

| # | Change | Where (HEAD) | Who sees what | Class | Gate | Recommendation |
|---|---|---|---|---|---|---|
| 26 | New `/home` (StudentHomePage). `/` and `/projects` redirect a paid child there; `/home` redirects anyone else to `/`. | `App.tsx:37-40,137-147`; `client/src/pages/StudentHomePage.tsx` (new, `:85`); `studentHome.css` | A teacher testing a paid link lands on `/home`, not `/projects`. It calls `/api/play/hello` on focus and visibility change, and `/api/play/progress/all` (both existing routes). | B | ungated (the final-piece chip is PF, `:395`) | PR-4. |
| 27 | Paid child's "Projects" nav item points to `/home`. | `TopNav.tsx:150-160` | Same audience as #26. | A | ungated | PR-4. |
| 28 | Paid child may now open `/modules/:id` for a module in their scope (D11); production bounced every student. | `ModulePage.tsx:86-90` | Same audience. Locked rows have no link; the workspace gate is unchanged. | B | ungated | PR-4. |
| 29 | `gradeToBand` widened: 3-5 → "3-5", 6-8 → "6-8" (was "1-2" or null). Callers: `roomLessonGroups` (#13), `studentScope`, and LandingPage's paid mode, which is computed but never rendered. | `client/src/lib/grade.ts:40-46` | Paid Grades 3-8 children get a curriculum; teachers' pickers add bands from roster grades (#13). | B | ungated | PR-4 (D5, D31). Note #13 depends on it for its grade rule. |

### 1f. Content and data that ships in the bundle

| # | Change | Where (HEAD) | Who sees what | Class | Gate | Recommendation |
|---|---|---|---|---|---|---|
| 30 | `portfolio` block on 10 project JSONs (7 demo pieces, 2 capstones, `times-table-machine`) and passed through into `catalog.generated.json`. With the block removed, the generated catalog is byte-for-byte equal to production's (`node -e …` → `equal ignoring portfolio: true`). | `client/src/data/projects/{robo-big-day-out,robo-junior,tiny-l1-signal,world-cup-penalties,hero-comic-studio,archery-game,planner-blocks,agent-l10-handover,m8-l10-ship-day,times-table-machine}.json`; `scripts/gen-catalog.mjs:130`; `lib/catalog.ts:28` | Nobody: inert data in the main chunk and lesson chunks (titles and summaries are readable in the bundle). | A | data; read only under PF | PR-5. |
| 31 | Module manifests gain `skills` rows and `kind: "project"` on capstone slots; parsed by `data/modules/schema.ts`. | `client/src/data/modules/*.json` | Teachers via the new module page (#12) and paid children. | A | ungated | PR-4, gated by `validate:lessons`. |
| 32 | `devRoomsMock` gains two rooms (Grade 4 How AI Works, Mixed 1:1s), six children and `lessonFinished`; the mock turns itself off under DEMO. | `client/src/lib/devRoomsMock.ts:25,253-260,339-369` | Nobody at runtime (`DEV` is false; `classlab_rooms_mock` is gone from the build). But the seed **text** is in the production main chunk (`grep -c "Grade 4 · How AI Works"` → 1). Production's older rows are already there too (`Imran` → 1 in a build of `db3eebd0`). | A | DEV (dead), text present | **Revert from every production PR** until PR-CI's lazy seed and dist fence land (SPEC §10.5, §6 row 22). |

### 1g. Build, CI and tooling

| # | Change | Where (HEAD) | Effect | Class | Recommendation |
|---|---|---|---|---|---|
| 33 | `test:client` = a glob `"../client/src/**/*.test.ts"` instead of 38 listed files; adds `TSX_TSCONFIG_PATH`. | `package.json:30` | CI (`ci.yml:42`) now runs every client test, including the portfolio's: 423 tests on Node 22 (§4). A failing portfolio test now blocks every production PR. | B (CI) | **PR-CI** (SPEC §10.5). Until then a production PR adds its own test files to the list. |
| 34 | `validate:lessons` now parses module manifests, and `lesson-consistency-check.mjs` adds C2/C3/C5, the capstone slot, and **imports the portfolio-owned `scripts/portfolio-piece-check.mjs`**. | `scripts/validate-lessons.ts:634-655`; `scripts/lesson-consistency-check.mjs:42` | A CI gate on production now depends on a portfolio file. A production PR that carries the new consistency check without that file fails to load. | B (CI) | Manifest parse: PR-4. The piece check import: PR-5 only. A production PR before PR-5 keeps the old consistency script. |
| 35 | `pnpm demo` script; `client/vite.demo.config.ts`; `client/demo/**` (fake API, seed, tests, committed dummy `client/demo/env/.env.development`); `client/demo.html`; `client/src/demo/*`. | `package.json:8`; listed paths (20 files) | No deploy effect: `vite.config.ts` builds `index.html` only, the demo config throws on `build`, and `client/src` never imports `client/demo/` (`dist/*.html` = `index.html` only; no demo strings in `dist`, §3). The production build reads its env from the repo root (`vite.config.ts:6,10`), never `client/demo/env/`. | none | Stays on the shared branch; never in a production PR. |
| 36 | `client/preview-dashboard.html`, `preview-portfolio.html`, `preview-portfolio-teacher.html`, `client/public-wall.html` and their `src/preview-*.tsx`, `src/public/*`. | listed paths | Not build inputs (not in `dist`). | none | Preview pages stay on the branch; `public-wall.html` ships only in PR-7 with its `vite.config.ts` input. |
| 37 | Dev scripts `check-theme.mjs`, `check-teacher-picker.mjs`, `portfolio-demo-*.mjs`. | `scripts/` | Not run by CI or the build. | none | Optional; check-theme with PR-1, check-teacher-picker with PR-0 (SPEC already says it stays on the branch). |
| 38 | Bundle size. Main chunk `index-*.js` 867.44 kB (gzip 245.78 kB) at `db3eebd0` → 874.55 kB (gzip 247.01 kB) on the branch. JS chunks 116 → 124. New chunks: `StudentHomePage`, `ModulePage.css`, `DashboardKit`, `modules`, `studentProgress`, `enabled`, `teach-the-machine`, `studio-kit.css`, and three portfolio chunks (`MyPortfolioPage`, `TeacherPortfolio`, `text`). | `vite build` output | +7.1 kB raw on first load for everyone. | A | Accept. |

### 1h. Present in production files, dead in a production build (verified in §3)

| # | Code | Where (HEAD) | Gate | Recommendation |
|---|---|---|---|---|
| 39 | Supabase realtime switched off under the demo (no WebSocket retries). | `client/src/lib/realtime/roomPresence.ts:14,42,120,156,185,213` | DEMO | Keep on the branch. In a production PR it is harmless, but ship it only with PR-CI's dist fence so "dead" is checked by CI, not by hand. |
| 40 | Child play links built on `127.0.0.1` when the teacher is on `localhost`. | `client/src/lib/playLink.ts:19-24`; `NewRoomDialog.tsx:366`; `RoomDetailPage.tsx:513` | DEMO | Same as #39. |
| 41 | Dev-bypass display name from the fake `whoami` ("Ms. Rao"). | `client/src/components/auth/AuthGate.tsx:96-110` | DEMO (inside DEV bypass) | Same as #39. |
| 42 | Portfolio surfaces: TopNav `hasReadyFinal`, `usePortfolioSummary`, the celebration offer, `PortfolioPage` → `MyPortfolioPage`, room tabs, pill, module final-piece card, home chip. | as listed in #18, #21, `TopNav.tsx:642-651` | PF | PR-5. Note: the lazy chunks `MyPortfolioPage`, `TeacherPortfolio` and `text` (which holds `portfolioApi` and `PieceView`) **are emitted and deployed**, unreachable. Their source maps ship too (`build.sourcemap: true`, `vite.config.ts:30`), so the portfolio source and comments are publicly readable once merged. |

## 2. Changes needed in portfolio-owned files (not made here)

None is needed to keep production safe today; everything portfolio-owned is
dead in a production build (§3). For the PRs:

1. `scripts/portfolio-piece-check.mjs` is imported by `lesson-consistency-check.mjs:42`, a production CI gate (#34). Either the import moves behind a guard that skips cleanly when the file is absent, or PR-5 must land before any PR that carries the new consistency script. Portfolio's call.
2. `lib/portfolio/enabled.ts:5` is a build-time flag. A production build is safe only while `VITE_CLASSLAB_DEMO` is unset in Vercel's env for the production project. **Unverified:** this session cannot read Vercel's env. PR-6's server flag (`portfolio: {enabled}` on `/hello` and `GET /api/rooms`) should replace it before any switch-on, and PR-CI's dist fence should assert the folded form.
3. The PF-dead lazy chunks (#42) ship with source maps. If the source should not be public before PR-5/6, the lazy imports in `PortfolioPage.tsx:10` and `RoomDetailPage.tsx:41-43` (layout-owned, but they import portfolio components) need a PF guard around the `import()` itself, or PR-5 accepts the exposure.

## 3. Build check: demo and portfolio code in `client/dist`

Built `a1ba95b5` in a clean detached checkout (no `.env` file present:
`ls -a | grep -c '^\.env$'` → `0`), `pnpm build` → `✓ built in 27.30s`. Then,
in `client/dist`:

```
$ ls client/dist/*.html
index.html
$ grep -l "VITE_CLASSLAB_DEMO" assets/*.js | wc -l
0
$ grep -rl "Reset demo data\|demo-g4-anika-play-link\|SEED WARNING\|demo: not implemented\|Ms\. Rao\|demo-not-a-key\|/api/__demo" . | wc -l
1
   (the one file is ./assets/index-Dcaqz-Dc.js.map: the AuthGate comment "(\"Ms. Rao\")" in sourcesContent; no .js file)
$ grep -l "//127\.0\.0\.1" assets/*.js | wc -l
0
$ grep -l "/api/portfolio" assets/*.js | wc -l   # teacher portfolio API
0
$ grep -l "/api/play/portfolio" assets/*.js
assets/text-lJ24wHkA.js
   (the child portfolio client, only loaded by the PF-dead MyPortfolioPage / TeacherPortfolio lazy imports)
$ grep -o "function [A-Za-z_$]*(){return!0}" index-*.js  # TopNav hasReadyFinal
function WT(){return!0}
$ grep -o "function NT(){...}" / "function PT(e){return 0}"  # usePortfolioSummary / waitingTotal
function NT(){return S.useSyncExternalStore(OT,()=>RT),S.useEffect(()=>{},[]),null}function LT(){return PT(NT())}
function PT(e){return 0}
$ grep -o "function JT(e){return null}"  # celebration offerFor
function JT(e){return null}
$ PortfolioPage chunk: component body
function C(){return t.jsx(N,{})}
$ RoomDetailPage: Class/Portfolio tab strings
0
$ AuthGate dev-bypass branch
if(Sm){i("dev-bypass-user","Dev Bypass");return}
$ playOrigin
function e(){if(typeof window>"u")return"";const{origin:n}
$ realtime: first subscribe fn
function PC(e,t){const n=Ke.channel(`stu-progress:${e}`)
$ grep -c "classlab_rooms_mock" assets/index-*.js   # DEV_ROOMS_MOCK folded
0
$ grep -c "room-g4-how-ai-works" assets/index-*.js   # mock seed TEXT still bundled
1
$ grep -o "\"/blockly-media/\"" assets/*.js
assets/doodleWorld-DOolcxnn.js:"/blockly-media/"
$ ls blockly-media | wc -l
16
$ ls assets | grep -iE "Launcher|ModulesHome|public-wall|preview-"
StagePreview-Bw1Lwca0.js
StagePreview-Bw1Lwca0.js.map
   (StagePreview is an existing production chunk, not a demo preview page)
```

What it shows:
- `portfolioEnabled()` folds to false: `hasReadyFinal` is `return!0`,
  `usePortfolioSummary` returns `null` with an empty effect, `waitingTotal` is
  `0`, `offerFor` is `return null`, and `PortfolioPage` renders only the old
  list (`N`). The room tabs are absent from `RoomDetailPage`.
- The DEMO branches are gone: the AuthGate bypass sets "Dev Bypass" and
  returns, `playOrigin` returns `window.location.origin`, and the realtime
  subscribe functions open their channel with no early return.
- Not dead: the devRoomsMock seed text (#32), and the three emitted portfolio
  lazy chunks with their maps (#42).
- `ModulesHomePage.tsx` and `DashboardKit`'s unused exports: `ModulesHomePage`
  is imported by nothing (`grep` → only its own file), so it is not in `dist`.

Also compared with a build of `db3eebd0` (same method):
`Grade 4 · How AI Works` → 1 and `Mixed 1:1s` → 1 on the branch;
`Imran` (production's existing seed) → 1 at `db3eebd0` and on the branch.
`/blockly-media/` → 0 files at `db3eebd0`.

## 4. Gates on `a1ba95b5` (clean checkout)

```
$ pnpm typecheck
api typecheck: Done
client typecheck: Done
$ pnpm validate:lessons   (tail)
✓ modules/how-ai-works.json  10 rows, 6 skills
✓ modules/teach-the-machine.json  10 rows, 5 skills
OK — all 63 project(s) valid
$ pnpm test:client   (tail)
# tests 423
# pass 423
# fail 0
$ node scripts/lesson-consistency-check.mjs   (tail)
  ! teach-the-machine: slot lesson doodle-l10-expo has no portfolio block yet; its final stays "coming" until the capstone marker lands
✓ lesson consistency: 41 cta label(s) name their real file · 15 declared output(s) are storable · 3 carried file(s) resolve · 47 manifest lesson(s) match their file · 5 manifest(s) agree with the catalog (C2, C5) · 28 skill(s) name a row (C3) · 5 paid module(s) checked for one capstone slot · 10 portfolio piece(s) checked · 1 warning(s)
$ pnpm build
✓ built in 27.30s
```

## 5. If we shipped today

Merging this branch as is would ship no API, migration, workflow or
`vercel.json` change, and no demo server, demo page or portfolio screen would
be reachable. It would still change production for real users, in four
groups:

- **Every user** gets the theme and chrome pass: the body follows the theme
  (light users lose the dark body and pale inherited text), the top bar is
  themed, nav text is a shade stronger, and page changes may keep the old page
  up instead of a spinner (router flag, inferred).
- **Teachers** lose the Portfolio nav item and page, see a rewritten module
  page from the `/projects` shelf, a grouped picker that now offers Teach the
  Machine in Grades 1-2 rooms, and new card and subtitle labels.
- **Anyone playing a lesson** gets the server-ahead canvas merge, the
  solve-time stamp, and Blockly media from our own host. These are real fixes,
  but they touch saved programs and want their own reviewed PRs.
- **Teachers testing paid links** land on the new `/home` and can browse their
  modules.

Not shippable as is, under the SPEC's own gates: the devRoomsMock seed text is
in the main chunk (it fails PR-0's grep), the CI test glob and the
consistency check pull portfolio tests and a portfolio script into the
production gate, and the PF-dead portfolio chunks and their source maps would
be deployed. The plan stays the SPEC §10.5 train: PR-S, then PR-0 (picker and
card only), PR-CI, PR-1 (theme), PR-2 (extraction), PR-4 (`/home`, module
page, nav, D5, D15 with the celebration copy), and PR-5 (portfolio, dark).
Add two production-fix PRs this ledger found and the train does not list yet:
the canvas merge (#22, #23) and the Blockly media (#24). The router flags
(#7) go in their own small PR. Nothing goes to staging or production before
Suneet runs the local showcase on his Mac.

## 6. Confidence

- **Verified:** the production sha and the empty `api/`, `.github/` and `vercel.json` diff; every `file:line` above, read at HEAD; the folded PF and DEMO branches and the bundled seed text, from the `dist` greps in §3; the catalog equality with portfolio blocks stripped; the server accepting any lesson id (`rooms.routes.ts:406-417`); the gates in §4; the bundle sizes; no `.env` present in the container build.
- **Inferred:** the router `startTransition` loading behaviour (#7), not observed in a browser; Vercel serving `/blockly-media/*` before its SPA rewrite (#24), not checked on a preview; the visual effect of #1-#4 and #17 on every page, covered by earlier walkthrough screenshots but not re-shot for this ledger; "no relative links" from a grep, not a full audit.
- **Guessing, needs a check:** that `VITE_CLASSLAB_DEMO` is unset in Vercel's production env (it would switch every PF and DEMO path on; this session cannot read Vercel's env).
