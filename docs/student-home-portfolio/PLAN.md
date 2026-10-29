# Build plan: student home + portfolio (agent/student-home-portfolio)

Status: **PROPOSED, 2026-10-29.** Drafted by the layout session from five code maps of this branch. Nothing is built yet; the portfolio session should read this with [SYNC.md](SYNC.md) and amend it there. Step 0 (rebase) is already done: the branch was cut from production 3adc1b8, which is still the production head.

## 1. Scope for this branch

**Built now (real code, real data where data exists):**
- The Modules layout (`studioDashboard.css`, the `.sd-*` classes) follows light, dark and vibe through the existing `html[data-theme]` attribute.
- TopNav's hard-coded white bar is themed too (`TopNav.tsx:76-77,257-258,320`).
- A paid-student home at `/home`, built from `DashboardKit` plus the catalog, using the real `/hello` unlocks and the merged local and server progress.
- The teacher `/modules` copy and data fixes: tracks come from the catalog, placeholders are dropped, and the pct-vs-done bug is fixed.
- Portfolio UI, with every screen the task names:
  - the child's My wall;
  - submit from the final lesson;
  - the teacher review tab;
  - `/p/:handle`;
  - the piece page.
- Portfolio data that already exists is real: P-18 progress bars, the locked / finish / ready states from `completedAt`, and piece previews for the 3 published finals (Hatch exhibit `blip-l9-drop-day`, `agent_card.pdf`, `results_sheet.pdf`).
- `PortfolioPage` drops the `$` figures (`PortfolioPage.tsx:94,168`) and reads `/api/play/progress/all` for students.

**Stubbed (DEV-only local adapter):** the state of submissions, reviews, tries, the wall name, visibility and the public wall. Six fences keep it out of production:
1. The adapter is selected only when `import.meta.env.DEV` is true (Vite folds this to `false` in a build), with a localStorage opt-out (`classlab_portfolio_mock=off`). This copies `devRoomsMock.ts:24-27`. No env-var or URL-flag gate.
2. The mock module contains the sentinel string `__CL_DEV_PORTFOLIO_MOCK__`. A new script, `scripts/check-dist-no-mocks.mjs`, greps `client/dist` and fails if it finds this sentinel or `devRoomsMock`'s code. That second check does not exist today.
3. In a production build the HTTP adapter's portfolio writes throw `PortfolioUnavailable`. The UI then shows "Sending to your teacher isn't switched on yet". It never shows a fake success (Truth Contract).
4. While on the mock, the UI shows a visible "DEV MOCK: nothing is sent anywhere" ribbon.
5. The `/p/:handle` routes are registered only under `import.meta.env.DEV` until a `noindex` header exists (`vercel.json` has none).
6. No server code and no applied migration. The SQL lives in `docs/portfolio/drafts/`, not in `api/migrations/`.

**Waits:**
- Every `api/` change: the portfolio routes, `module_id` in `/hello`, and unlock validation. All of these are deploy-affecting and trigger the release-verification protocol.
- Migration 022.
- The parent consent flow beyond the "asking" state.
- Maze and doodle piece renderers.
- The Coding Fundamentals and Teach the Machine finals. `tiny-l10-capstone` does not exist, and `doodle-l10-expo` is teacher-preview.
- Re-theming `projectsDesign.css`. It is a generated file marked "do not hand-edit".
- The September ModulePage port.

---

## 2. Theme

**Mechanism: one mechanism, nothing new.**
- `App.tsx:49-52` already sets `html[data-theme]`. The `--ctp-*` and `--snap-*` values per theme are in `index.css:24-104`.
- Keep the `.sd-*` role tokens as the only values component rules read.
- Redefine those tokens on `.sd-root` in terms of `var(--ctp-*)`, `var(--snap-*)` and `color-mix()`. `color-mix` already ships in `TeacherKeyCard.tsx:95`.
- Add one `html[data-theme="light"] .sd-root{}` block, only for what `color-mix` cannot express.
- Vibe needs no block: its own variables give the neon look (`index.css:54-77`).
- Also not needed: a React context, a class, or Tailwind `ctp-*` classes. The Tailwind ones are hard-coded Mocha (`tailwind.config.ts:13-63`).
- `DashboardKit.tsx` stays unchanged. It has no colour literals (`:24-105`).

| Token (studioDashboard.css:21-79) | New value | Light override |
|---|---|---|
| ink-950/900, `--page-bg` | `var(--ctp-crust)` | `var(--ctp-base)` |
| ink-800 | `var(--ctp-mantle)` (also the ring hole) | — |
| ink-700/650 | `var(--ctp-base)` | — |
| ink-600 / ink-550 | `var(--ctp-surface0)` | — |
| ink-450 / 300 / 250·200 / 150 / 100 / 75 | surface1 / overlay0 / overlay1 / subtext0 / subtext1 / text | — |
| `--pink` `--yellow` `--purple` `--amber` `--green` `--blue` | `--snap-pink`, `--snap-yellow`, `--ctp-mauve`, `--ctp-yellow`, `--ctp-green`, `--ctp-blue` | — |
| `--purple-deep` | keep `#8839ef` | — |
| `--green-deep` | `color-mix(in srgb, var(--ctp-green), black 10%)` | — |
| `--glass` / `--glass-strong` / `--glass-dim` | `color-mix(var(--ctp-crust) 72/88/50%, transparent)` | `color-mix(var(--panel-bg) 72/88/50%, transparent)` |
| `--subtle` / `--subtle-hover` / `--hairline` / `--tint-locked` | `color-mix(var(--ctp-text) 5/8/8/4%, transparent)` | (automatic) |
| `--tint-*`, `--border-*`, and the inline rgba at :168,175-180,185,225 | `color-mix(<accent var> N%, transparent)` at the current alphas | — |
| `--grad-cta` / `--grad-progress` / `--grad-progress-done` | pink→snap-yellow / pink→ctp-yellow / green→green-deep | — |
| `--grad-scrim-y` | `color-mix(var(--page-bg) 35/55/96%, transparent)` | (automatic, so no dark band) |
| `--shadow-*` | current values | `0 16px 36px rgba(0,0,0,.14)`, no white inset |
| `--text-display` / `--text-strong` / `--text-body` / `--text-muted` / `--text-dim` | text / text / text / subtext0 / overlay1 | display: `color-mix(var(--ctp-text), black 20%)` |
| `--text-on-accent` | **stays `#11111b`** (it sits on the CTA gradient) | — |

**Same package:**
- Rewrite the `studioDashboard.css:1-5` header so it says the layout follows the theme.
- Fix the stale comment at `index.css:20-23` (it says "default dark" and names a "color" theme).
- Fix `SettingsModal.tsx:198`, which labels Dark "(default)".
- Theme the TopNav bar with `--ctp-mantle` and `--ctp-surface0`.
- Fix the `RoomDetailPage.tsx:364` pastel badge with `color-mix` on `--ctp-green` and `--ctp-mauve`.
- Record the reversal of "dark on purpose" in `docs/portfolio/DECISIONS.md`. The owner asked for it, but it is a recorded prior decision (CLAUDE.md §1.4).

The new portfolio and home UI uses `.sd-*` tokens or inline `var(--ctp-*)` only.

---

## 3. Student home

**Routes and guards**
- `/home` loads a new `StudentHomePage.tsx`, lazy-loaded.
- `'/'` sends a paid student to `/home` and a demo student to `/projects`, as today (`App.tsx:128-131`). Teachers still go to `/rooms`.
- `/home` sends demo students and teachers to `/projects`.
- `/modules` stays teacher-only (`ModulesHomePage.tsx:30`). It gets the data fixes only.
- `/modules/:id` (`ModulePage.tsx:150`) admits a paid student only when `getModule(id).curriculum === paidCurriculumFor(band)`. Everyone else goes to `/projects`. Demo students are still bounced.
- TopNav (`TopNav.tsx:132-144`): paid students get "My projects" (→ `/home`) plus Portfolio. The Projects link stays.

**Data sources (the only things the page trusts)**
1. On mount, re-fetch `/hello` and refresh the cached `unlocked[]` and `type`. This is extracted from `LandingPage.tsx:287-311`.
2. Modules come from catalog `getCurricula()`, filtered to `audience==='paid'`, using the curriculum for `gradeToBand(grade)`, then `getModules(curriculumId)`. Track JSON is used only as an optional overlay (art, classes, ships), loaded by a glob and not hand-imported (`tracks/index.ts:2-7`).
3. A lesson is open when `isStudentVisible`, it is in the band's curriculum, and it is in `unlocked[]`. Otherwise its state is `locked`. This is a new `LessonState`, separate from `coming`.
4. Progress comes from a new `useStudentProgress()` hook, extracted from `LandingPage.tsx:355-408,526-541`:
   - done means local `completedAt` OR server `completed_at`;
   - steps = max(local, server), capped at `taskCount`;
   - "current" is the unlocked, in-progress lesson with the latest server `updated_at`;
   - `startedAt` is no longer counted as started (`modules.ts:91`).
5. If grade is null, use the **first unlocked lesson's curriculum**, not `paidCurricula[0]` (`LandingPage.tsx:460`, which depends on catalog order).

**`lib/modules.ts` fixes**
- `moduleView` and `homeView` take `isOpen(id)` and a progress map as inputs.
- `pct` becomes done/open (`:147` vs `:188`).
- A `teacher-preview` state comes from catalog status. This covers `doodle-l10-expo`.
- `homeView` counts no placeholders (`:251`).
- The featured module is the current lesson's module, not TRACKS order (`:241-244`).
- `TRACK_COLOR` moves to the overlay or is derived from the band (`ModulesHomePage.tsx:21-24`).
- Remove the `wing` field (`:17`).

**Components**
- Reused: `DashboardKit` (Pill, NumBadge, Bar, Ring, Btn, LockIcon), the `data/modules/index.ts` glob, the `lessonProgress` core, and `pad2`.
- Rewritten for students: header and copy. Locked copy reads "Your teacher opens this one". The "Coming after Module N" copy (`ModulesHomePage.tsx:189`) is not used.
- Art uses the `-tile.webp` covers from `tileFor` (`ModulePage.tsx:18-29`), with a band-colour fallback for the modules with 0 thumbnails (both Grades 6-8 modules).

**Link to the portfolio**
- Each module card has a "Final piece" chip whose state comes from the portfolio port: Finish the last lesson / Ready to send / With my teacher / On my wall. The chip links to `/portfolio#<moduleId>`.
- The header has a "My wall" button.
- Both pages use `useStudentProgress()`, so the P-18 bars match the home.

---

## 4. Portfolio

**Screens built now** (copy per `Proto.dc.html`; content corrected: there is no Maths module, and Coding Fundamentals has 10 lessons)
- **My wall** (`PortfolioPage.tsx`, rewritten for students; teachers keep a cleaned-up list):
  - one card per module in the band's curriculum, with the P-18 bar;
  - piece preview and status;
  - a 3-state visibility switch: private / asking / public. Asking says "Waiting for a grown-up". In the mock, a DEV-panel button resolves it;
  - "🎲 Roll a new one" picks a name from a fixed word list;
  - favourite;
  - the Coding Fundamentals and Teach the Machine cards say "Final lesson coming soon" honestly.
- **Submit** (`ProjectCompletionCelebration.tsx:214-236`):
  - shown only when the lesson is a module's final `projectId`;
  - C-Send: a preview, the caption (fixed starters, see §6), "Send to my teacher" and "Not now";
  - then C-Sent, C-Yes, C-Note and C-NewTry (Try N of 3, disabled at 3).
- **Teacher review tab** (`RoomDetailPage.tsx`, a new tab rendering `components/portfolio/teacher/*`):
  - "Work to check · N" and "On walls · N";
  - send-back refuses an empty note;
  - approve, Teacher's pick, take down;
  - the wall's visibility is shown before approving.
- **`/p/:handle`** (V-Wall):
  - favourite first; the "My favourite" badge only when there is more than 1 piece;
  - footer: "Not shown in search engines · Report a problem";
  - private, empty and taken-down walls all render the same V-Private page.
- **`/p/:handle/:pieceId`** (V-Piece): the piece, "▶ Watch it run" only for kinds that have a renderer, the caption and the teacher note.
- **Piece renderers** (`components/portfolio/pieces/`): `HatchExhibitCard` (fixed options, like GhostMapModal) and `PdfPiece`. In DEV the PDF piece is marked "live file, not a frozen copy" (`play.routes.ts:816-819` overwrites it). `MazePiece` and `DoodlePiece` are stubs that render "Preview coming".

**Data layer:** `client/src/lib/portfolio/`
```ts
// types.ts
type Visibility = 'private' | 'awaiting_parent' | 'public';
type SubStatus = 'submitted'|'sent_back'|'approved'|'superseded'|'taken_down'|'withdrawn';
interface Submission { id; moduleId; projectId; tryNo: 1|2|3; revision; caption; frozen: FrozenPiece;
  status: SubStatus; teacherNote?; teacherPick; submittedAt; reviewedAt?; }
interface MyWall { handle: string|null; visibility: Visibility; favouriteId?: string;
  modules: { moduleId; finalProjectId|null; triesUsed; latest?: Submission; live?: Submission }[]; }
interface PortfolioPort {
  getMyWall(): Promise<MyWall>; rollHandles(): Promise<string[]>; chooseHandle(h: string): Promise<MyWall>;
  submit(i:{moduleId; caption}): Promise<Submission>; resend(id, caption?): Promise<Submission>;
  startTry(moduleId): Promise<{tryNo}>; setVisibility(to:'private'|'public'): Promise<MyWall>; setFavourite(id): Promise<MyWall>;
  listRoomSubmissions(roomId, status:'submitted'|'approved'): Promise<RoomSubmission[]>;
  review(roomId, id, a:{action:'approve'|'send_back'; note?; pick?}): Promise<Submission>;
  takeDown(roomId, id): Promise<void>; listRoomWalls(roomId): Promise<RoomWall[]>;
  getPublicWall(handle): Promise<PublicWall | {private:true}>; getPublicPiece(handle, id): Promise<PublicPiece | {private:true}>;
}
```
- `localAdapter.ts`: the DEV-only, sentinel-bearing in-memory store. It deep-clones the local store entry at submit time, so the P-5 frozen-copy semantics are modelled. It enforces the 3-try limit, one pending and one approved piece per module, and a required note on send-back.
- `httpAdapter.ts`: the future routes. Reads return empty or private. Writes throw `PortfolioUnavailable`.
- `index.ts` picks the adapter.
- Wrappers live here, not in `api.ts`, to avoid touching that shared file.

**Draft SQL and routes (not applied):**
- `docs/portfolio/drafts/022_portfolio.sql`: expand-only, RLS on with no policies.
  - `portfolio_walls`: handle check regex, visibility check, `theme` text null.
  - `portfolio_tries`: PK (student, module, try_no), try_no 1-3.
  - `portfolio_submissions`: the status check, a note required on send-back, partial unique indexes on `submitted` and `approved` per (student, module), and an index on (class_id, status, submitted_at desc).
  - `portfolio_parent_confirmations`: token hash and prefix via `tokens.ts:31-43`.
  - Functions `portfolio_review` and `portfolio_start_try`, granted to service_role only (the 021:117-118 pattern).
  - No FK to students (021:41-46 precedent), pending ADR.
  - A written rollback at the bottom.
- `docs/portfolio/drafts/API.md`:
  - `/api/play/portfolio/*`: `requireStudent`, identity only from `req.student`;
  - `/api/rooms/:id/portfolio/*`: `ownedRoom` plus a `teacher_id` filter, and `audit()`;
  - `/api/public/*`: a new router, a per-IP brake, `X-Robots-Tag` noindex and `no-store`;
  - the `.js` ESM import rule;
  - frozen files under `portfolio/<submissionId>/`, deleted on take-down (the bucket is public-read, `004:67-69`).
- `docs/portfolio/ADR-portfolio-data-model.md`, written before any real migration.

---

## 5. Work packages

Every package must pass `pnpm typecheck`, `pnpm build`, `pnpm validate:lessons` and `node scripts/check-dist-no-mocks.mjs`. Output is pasted.

Every Playwright check is `node scripts/check-<x>.mjs --port <N>`, built on a shared harness, `scripts/lib/check-harness.mjs` (owned by WP0). The harness:
- spawns `vite --mode check --port N --strictPort`;
- loads `client/.env.check`, which points the Supabase URL at `http://127.0.0.1:9`. Confirm the variable names in `client/.env`; I could not read them;
- aborts every non-localhost request via `page.route`;
- serves `/api/**` from fixtures (`/hello` paid g1, g4 and g7; demo; teacher; `progress/all`);
- fails on any console error;
- loops over the light, dark and vibe themes by seeding `classlab_appearance`.

The harness never touches prod (CLAUDE.md §4).

| WP | Owns (files) | Acceptance | Depends on |
|---|---|---|---|
| **WP0 Foundation** (lead, about a day) | §0 rebase; `client/src/lib/portfolio/types.ts`; the `useStudentProgress` signature (types only); `scripts/lib/check-harness.mjs`, fixtures, `client/.env.check`; `scripts/check-dist-no-mocks.mjs`; DECISIONS.md entries | Gates green after rebase; the harness boots and a blank check passes on 5180; the dist check passes | — |
| **WP1 Theme + chrome** | `studioDashboard.css`, `index.css` (comment only), `SettingsModal.tsx`, `TopNav.tsx` (theming and the paid-student nav entry), `RoomDetailPage.tsx:364` badge | `check-theme.mjs --port 5181`: `/modules` and `/home` in 3 themes × 3 densities. Asserts computed `--page-bg` differs per theme, no `.sd-*` rule resolves to a literal hex below the token block (CSS grep), and #11111b on the light CTA gradient has contrast ≥ 4.5. Screenshots saved | WP0 |
| **WP2 Student data core** | `lib/modules.ts`, `data/tracks/*` (glob, overlay), `hooks/useStudentProgress.ts`, `lib/grade.ts` (only if §6.4 = yes), `LandingPage.tsx` (swap to the hook, no behaviour change), unit tests | Vitest: pct/done agreement, locked ≠ coming, startedAt ignored, teacher-preview, parity of LandingPage's old merge against the hook on fixtures | WP0 |
| **WP3 Student home + routes** | `pages/StudentHomePage.tsx`, `App.tsx` (all route additions, including WP6's `/p/*` lazy entries behind DEV), `ModulesHomePage.tsx` (teacher copy and data), `ModulePage.tsx:150` guard, `ProjectWorkspacePage.tsx:205-232` gate (behind §6.5) | `check-student-home.mjs --port 5182`: paid g1 sees coding-fundamentals and teach-the-machine; locked lessons have no link; `/hello` is re-fetched; demo → `/projects`; teacher `/modules` shows 5 real modules and 0 placeholders | WP0, WP2 (and WP1 for visuals; not blocking) |
| **WP4 Portfolio data + drafts** | `lib/portfolio/{localAdapter,httpAdapter,index}.ts`, `lib/portfolio/wordlists.ts`, `docs/portfolio/drafts/*`, ADR | Vitest for the adapter rules (3 tries, one pending, one live, note required, takedown → private on public reads); a build with the sentinel absent from `dist`; SQL parses (`psql --dry`-style lint only, no DB) | WP0 |
| **WP5 Child portfolio screens + piece renderers** | `pages/PortfolioPage.tsx`, `components/portfolio/{wall,submit,pieces}/*`, `ProjectCompletionCelebration.tsx` | `check-portfolio-child.mjs --port 5183`: submit → waiting → (mock approve) → C-Yes → on wall; send-back → C-Note → new try; "No new tries left" at 3; no `$` text; the DEV ribbon is visible; prod build shows "isn't switched on yet" | WP0, WP4 (port stubbed until it lands), WP2 for bars |
| **WP6 Teacher tab + public pages** | `components/portfolio/teacher/*`, the `RoomDetailPage.tsx` tab hook-up (separate hunk from WP1's line 364), `pages/PublicWallPage.tsx`, `pages/PublicPiecePage.tsx` | `check-portfolio-teacher-public.mjs --port 5184`: an empty note is refused; approve supersedes the old piece; take-down makes `/p/:handle/:id` render the identical private page; no real name in public DOM (asserts fixture names absent); `<meta name="robots" content="noindex">` present | WP0, WP4, WP5's `pieces/` |
| **WP7 Integration** (lead) | merge order WP1→WP2→WP4→WP3→WP5→WP6; `scripts/check-all.mjs` | All checks pass on 5180; a manual pass in 3 themes; confidence block written | all |

**Overlaps, managed:**
- `RoomDetailPage.tsx`: WP1 takes line 364, WP6 takes the tab region.
- `App.tsx`: only WP3 edits it; WP6 hands over its route lines.
- `TopNav.tsx`: only WP1 edits it.

---

## 6. Decisions the owner makes before shipping (building locally proceeds on the default)

1. **Reverse "dark on purpose"** for the Modules home and student home (`studioDashboard.css:1-5`). Default: yes. You asked for this. Recorded in DECISIONS.
2. **`/projects` (generated `projectsDesign.css`) stays dark for now.** A paid student moving `/home` → `/projects` will change theme. Default: stays dark; follow-up to re-run the transform with tokens.
3. **TopNav themed for teachers too.** Default: yes.
4. **`gradeToBand` covers 3-5** (`grade.ts:98-101`). `coding-g3-5-paid` is authored. Default: widen.
5. **Tighten the paid-student workspace gate and quick list to the band** (`ProjectWorkspacePage.tsx:205-232`, `LandingPage.tsx:484`). Default: band OR `unlocked[]`. Note `LandingPage.tsx:211-221`, which records why a similar gate was removed for demo students.
6. **Caption.** Default: **fixed starter + fixed endings, no free text** (the Hatch precedent, `hatch/types.ts:185-187`). Free text would need moderation.
7. **Q5, profile per room vs lasting.** Default: per room, with a server-owned slug that is never derived from the handle (`store.ts:732-733`).
8. **Q6, approval.** Default: teacher per piece plus parent once for visibility.
9. **Parent channel.** No parent data exists. Default: **a teacher-printed QR consent slip**, which collects no new PII. Email via Resend would mean collecting parent emails.
10. **Extra tries.** Default: hard 3. A later relaxation is an expand migration.
11. **FK vs no-FK on portfolio rows.** Default: no FK (021 precedent), plus an explicit cleanup on student delete.
12. **Grades 6-8 PDFs (ages 11-14) on the wall.** Default: include, with an older-voice copy variant. Typed agent-card fields can carry names, so the teacher approve screen shows a "check for real names" line.
13. **Public wall theme.** Default: store the child's theme on `portfolio_walls.theme`; fall back to light.
14. **Merge gate.** The mock fence check (`check-dist-no-mocks.mjs`) must be in CI before any of this is PR'd to prod.

---

## 7. Risks

- **Prod data:** `.env`, `api/.env` and `client/.env` target prod. Any `pnpm dev` click-through or local api run writes real classroom data. Mitigation: only the `--mode check` harness, staging, or the mock.
- **Light mode** has the most failure points: hairlines, scrim, text tokens. A partial token swap looks fine in dark and vibe and broken in light. WP1's check runs all three.
- **Mock leakage:** fake portfolio states in a prod bundle. Fences in §1. `devRoomsMock` has the same unverified gap today.
- **Stale unlocks:** the home must re-fetch `/hello`, or a lesson unlocked mid-class stays locked.
- **Server truth is weak:** unlocks are room-level and unvalidated (`rooms.routes.ts:365-415`), and there is no server check of grade or publication. The client gate is only UX.
- **Frozen copy and takedown are impossible today:** PDFs are overwritten at a public-bucket path (`play.routes.ts:816-819`, `004:58-69`). Never show an asset URL on a public wall before 022 and the copy-on-submit exist.
- **2 of 5 finals have no content**, so the prototype's happy path (Robo, doodle) cannot be shown with real data.
- **The P-15 parent gate has no channel.** Public can never be reached outside the mock until §6.9 is built.
- **Archived rooms lock children out** (`playAuth.ts:81`) until C1.
- **`LandingPage` refactor (WP2)** touches the live student entry. The parity test is required. This is Class B.
- **Deploy-affecting follow-ups** (routers, `vercel.json` noindex, `/hello` `module_id`) need `verify-release.mjs` green on preview. The ESM checker misses dynamic `import()` (`check-api-esm-imports.mjs:31-58`).
- **Old check scripts:** `dashboard-check.mjs` and `preview-dashboard.tsx` assume a 5-open `how-ai-works` and the September module DOM (`dashboard-check.mjs:93-160`). Retire them or rewrite them on the harness; do not run them as-is (their real-app section reads prod env).
- **Stale docs:** CLAUDE.md says "21 files, 001-020", but `ls` shows 022 entries ending at 021. The index.css theme comment is also stale. Fix both in passing.