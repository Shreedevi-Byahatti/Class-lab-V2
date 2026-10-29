# SPEC: student home and portfolio, one plan for both sessions

> **This is the layout session's independent draft, pushed unchanged.** It was written before its authors read REVIEW-portfolio.md. Rulings on each portfolio finding go in [RULINGS.md](RULINGS.md), one row per finding with the evidence; nothing from the review is folded into this file until the portfolio session has contested those rulings and both sides ack the merged version.

**Status:** PROPOSED, 2026-10-29. The layout session, the portfolio session and Suneet review this before any code is written. **No code starts** until two things happen: both sessions write "SPEC acked" in [SYNC.md](SYNC.md), and Suneet answers the §11 rows marked *before code*.

Where this file and [PLAN.md](PLAN.md) disagree, this file wins. PLAN.md stays as history, and §12.3 lists its errata. The portfolio session writes any remaining disagreement into REVIEW-portfolio.md under "Differences from SPEC.md". Anything still unresolved goes to SYNC.md, not into code.

**Branch:** `agent/student-home-portfolio` at `6abe8779`. That is production `3adc1b8`, plus the portfolio docs, plus the ported Modules home. The production branch is `claude/relaxed-galileo-vspgn`, and only Suneet merges to it.

**Citation conventions**
- `file:line` refers to this branch.
- `sheet:N` is `docs/student-home-portfolio/design-system/sheet-text.txt`.
- `Proto:N` is `docs/portfolio/design/canvas/Proto.dc.html`.
- "Home Q3", "Consent Q8" and similar labels are the answered-question clusters this spec was built from.
- P1–P22, E1–E31 and S1–S20 are the flaws raised by the product, engineering and safety critics (§12).

**Confidence**
- **Verified in this pass**, by reading the file or from command output:
  - every `file:line` below, unless it is marked otherwise.
  - Catalog facts, checked with a script over `catalog.generated.json`:
    - there are 48 paid lessons, and every one has `estimatedMinutes` 45;
    - `tiny-l1-signal` memberships[0] is the demo module `coding-taster`;
    - 0 of the 20 Grades 6-8 lessons has a thumbnail;
    - every paid lesson has exactly one paid membership.
  - LandingPage's paid outputs are never rendered. A grep shows that `heroPick`, `firstStart`, `isLocked`, `detailGroup`, `worldsSoonTitle` and `countAll` have no use after `LandingPage.tsx:657`.
  - This checkout has no pre-push hook: `ls .git/hooks` lists samples only, and `core.hooksPath` is unset.
  - Teachers sign in with a password (`AuthGate.tsx:239`).
  - No ESLint is configured (`client/package.json:11`).
  - Play tokens are 22 characters long (`tokens.ts:16-18`).
  - The §7 contrast figures were computed.
- **From earlier probes, not re-run here:**
  - devRoomsMock's seed is in the production main chunk. I re-grepped `scratchpad/dist-probe/assets/index-B8UY6Q_4.js` and found `name:"Ishaan · 1:1",type:"paid"`, but I did not rebuild.
  - The `test:client` glob runs 261 of 261 tests (Harness Q1).
  - A fulfilled 503 logs a console error (E12).
- **Inferred, not checked:**
  - Supabase JWT `amr` timestamps allow a server-side check of how recently the password was entered.
  - Vercel serves a built file before it applies rewrites.
  - Container queries work on the classroom iPads.
  - The anon key can list `storage.objects` in the `class-lab` bucket.

---

## 1. Purpose and non-goals

**Purpose**
1. A paid child gets one front door, `/home`. It shows the modules the teacher has opened, honest progress and one next action, in the theme the child picked.
2. The design sheet's module detail page, for children and for teachers, built from real data only.
3. The portfolio, built end to end against a DEV-only mock:
   - a child sends a module's final piece;
   - the teacher approves it or sends it back;
   - the teacher records a parent's signed paper "yes";
   - the public wall sits at an unguessable link and is private by default.

   Production stays dark until the Gate C server PRs.
4. Teachers can run Grades 3-8 rooms, which means a lesson picker that goes beyond Coding Fundamentals and honest room counts. D1 (launch for Grades 3-8) is impossible without it, because today no Grades 3-8 teacher can open a lesson (`RoomDetailPage.tsx:18,640-642`).
5. Every production change ships as a small PR with its own gate and its own revert (§10.5).

**Not in this branch**
- No `api/` change, migration, storage-policy change or Supabase write on the shared branch. Those are separate PRs: PR-A2, PR-S, PR-6 and PR-7 (§10.6).
- Product features left out:
  - stars, XP or badges on these pages;
  - a student lesson reset (portfolio PLAN Workstream B);
  - a read-only archive (C1);
  - a cross-room learner identity (D7).
- Content and design work left out:
  - maze or doodle piece renderers;
  - Grades 1-2 final lessons;
  - Grades 6-8 cover art;
  - a `/projects` re-theme (D6).
- Also left out:
  - parent email or SMS;
  - comments, likes, search or a directory (P-2);
  - any change to an AI prompt or model.

**Suneet's questions, answered**

| Question | Answer | § |
|---|---|---|
| The module page lists lessons and "Skills you'll build". Where do the skills come from? | A new authored `skills` list in each module manifest, `client/src/data/modules/<id>.json`: at most 6 entries, each tied to a lesson number, checked by `pnpm validate:lessons`. A skill is ticked when its lesson is done (local `completedAt` or server `completed_at`). It is not a database table, and it is not `profile.concepts`, which never leaves the browser (`store.ts:2304-2313`). | 3.2, 8 |
| Stars and minutes? | There is no data behind either. No star is stored anywhere, and all 48 paid lessons are listed at 45 minutes. Both are dropped and real step counts take their place. | 3.2 |
| How is the portfolio link made? | When the child's wall row is created, the server mints a random 12-character id and the URL is `/p/<id>`. The wall name ("Brave Otter") is display text and never appears in the URL. The link reaches the family on a printed card, and only after the teacher has recorded the parent's signed yes. | 4.1, 4.7 |
| How does the teacher approve? | On the room page, in the "Work to check" tab, the teacher sees one piece at a time, exactly the copy that will be published. A "no personal details" tick is required, then Approve, or Send back with a note. There is no bulk approve. | 3.5 |
| A teacher with many children across grades and rooms? | Review happens per room: oldest first, grouped by module, with the grade on every row. Each room card says "3 to check · 2 waiting for a slip", the Rooms nav item shows the total, and the lesson picker groups lessons by module with a grade tag. | 3.5–3.7, 5 |
| Is the teacher's portfolio the same as the child's? | No. The child collects and shares on My wall. The teacher moderates in the room tabs. The teacher's `/portfolio` page goes away (D15). | 2, 5 |

---

## 2. Information architecture

**Routes after this branch.** The table shows production behaviour. "Portfolio on" means `portfolioEnabled()` (§9.3). It is true in DEV with the mock, and false in production until PR-6.

| Path | Paid student | Demo student | Teacher / admin | Visitor | Purpose |
|---|---|---|---|---|---|
| `/play/:token` | validates, then `/` | same | — | — | Play-link sign-in (`PlayPage`) |
| `/` | → `/home` | → `/projects` | → `/rooms` | AuthGate | Role front door. Today every student goes to `/projects` (`App.tsx:130`); this is a change, not "as today" |
| `/home` **NEW** | `StudentHomePage` | → `/` | → `/` | — | The paid child's lessons, by module |
| `/projects` | → `/home` (one `<Navigate>` on the route) | LandingPage, demo mode | LandingPage, teacher mode | — | Demo child's home; teacher's demo and sandbox catalogue |
| `/modules` | → `/home` | → `/projects` (unchanged) | `ModulesHomePage` | — | Teacher catalogue and preview of paid modules |
| `/modules/:id` | `ModulePage`, student mode, if `id` is in `studentScope().modules`; else → `/home` | → `/projects` | `ModulePage`, teacher mode | — | Module detail |
| `/projects/:id` | workspace; gate unchanged: unlocked and published (`ProjectWorkspacePage.tsx:205-232`) | unchanged | sandbox | — | Lesson |
| `/portfolio` | before switch-on: list without `$`. After: `MyWallPage`, or → `/home` when no module in scope has a ready final (D14) | demo list without `$` | → `/rooms` (D15) | — | Child's portfolio |
| `/rooms`, `/rooms/:id` | bounced (unchanged) | bounced | rooms. A paid room gets tabs Class · Work to check · Walls (portfolio on) | — | Teacher's classes |
| `/rooms/:id/walls/:studentId` **NEW** | bounced | bounced | "See it as the public will" (portfolio on) | — | Teacher preview of a child's wall |
| `/library`, `/concepts` | unchanged | unchanged | unchanged | — | |
| `/p/:linkId`, `/p/:linkId/:moduleId` **NEW** | — | — | — | separate public shell, PR-7 only (§7) | V-Wall, V-Piece, V-Unavailable |
| `/u/:handle/a/:slug` | unchanged and dark; the API is a 404 stub (`applab.routes.ts:15-21`) | | | | |

**Overlaps resolved**
- `/home` is the only home for a paid child. `/projects` keeps demo children and teachers, and redirects a paid child.
  - The redirect sits on the route, so every exit that targets `/projects` lands on `/home` with no edit at the call site. That covers `ProjectWorkspacePage.tsx:2458`, `MilestoneCelebration.tsx:215`, `LessonMilestones.tsx:130`, the logo at `TopNav.tsx:80`, and the bounces in `ModulePage`/`ModulesHomePage`.
  - The one exit that needs an edit is `ProjectWorkspacePage.tsx:2490`. It becomes `navigate(routeIsPaid ? "/home" : "/portfolio")`; `routeIsPaid` already exists at `:204`.
- LandingPage's paid mode is dead today. It is computed at `:454-461` and `:580-617` and never rendered after `:657`. It is deleted together with the redirect (WP2 commit 3), not ported.
- `/modules` is the teacher's catalogue. A child never sees it.
- `/modules/:id` is one page with a student mode and a teacher mode.

**Nav.** These are edits to `TopNav.tsx:132-144`. All nav changes land in WP3, after `/home` exists. WP1 changes only the bar's colours.

| Viewer | Items |
|---|---|
| Paid student | **Projects** → `/home` (active on `/home`, `/projects` and `/modules/*`) · Library · Concepts · Portfolio. Portfolio is hidden when the portfolio is on and no module in scope has a ready final (D14). There is no "My projects" item. |
| Demo student | unchanged: Projects · Library · Concepts · Portfolio |
| Teacher | Rooms (badge = pieces to check, portfolio on) · Projects · Library · Concepts · What's New. Portfolio is removed (D15). |

**Links between screens**
- From `/home`:
  - the featured band and the module cards go to `/modules/:id`;
  - the resume button goes to `/projects/:id`;
  - the final-piece chip and the band's "Send my final piece" go to `/portfolio#<moduleId>`.
- From the module page:
  - open rows go to `/projects/:id`;
  - Back goes to `/home` for a student and to `/modules` for a teacher;
  - the "Your final piece" rail card goes to `/portfolio#<moduleId>`;
  - "Next module" goes to `/modules/<next>`, but only when that module has an open lesson.
- From My wall, "Open it and fix it" goes to `/projects/<final>?step=<fixStep>`.
- From the room card, the pill goes to `/rooms/:id?tab=check`.

---

## 3. Screen specs

**Rules that apply to every `.sd` screen**
- Exactly one gradient CTA per screen.
- Fractions always carry a denominator, and percentages are never shown (sheet:504, sheet:582).
- No emoji, apart from the waving hand (U+1F44B) in the home greeting.
- A state is said once.
- A locked item reads "Your teacher opens this one".
- The manifest's `subtitle` and `emoji` are never rendered. Every subtitle ends in an emoji, and the production teacher ModulePage still shows them at `:207` and `:210`.

### 3.1 Student home, `/home`: `pages/StudentHomePage.tsx` (NEW, WP3)

**Inputs**
- `useStudentInfo()`: the cached `getStudentInfo()`. It re-fetches `/hello` on mount, on focus, on `visibilitychange` and on "Check again". It is extracted from `LandingPage.tsx:287-311`.
- `useStudentProgress()`
- `studentScope()`, `moduleCounts()` and `finalLessonOf()` (§9)
- `getMyWall()`, only when the portfolio is on
- overlay `ships`/`art` from `data/tracks/*` (§8)

| Element | Data source | Behaviour per state |
|---|---|---|
| Eyebrow | "ClassLab · {Curriculum.title}" (`catalog.ts:19`) of `scope.curriculumId` | If there is no curriculum: "ClassLab" |
| Greeting | "Hey, {first word of studentInfo.name}" + wave, as `LandingPage.tsx:694` does today | Young voice: adds one line of at most 7 words, "Ready for your next lesson?" |
| Sub line | "{n} module(s) · {L} lessons", where n = `scope.modules.length` and L = Σ `moduleCounts(m).total` | Plurals computed. Adds "· {k} thing(s) you make for your wall" only when k > 0 and the portfolio is on. Young voice: hidden |
| Counters (middle and older voices) | "{d} of {L} lessons" (Σ done); "{s} of {k} on my wall", where s = modules with a live piece and k = scope modules whose `finalLessonOf` is `ready` | The wall counter is hidden when k = 0 or the portfolio is off (E22). The word "products shipped" (`ModulesHomePage.tsx:51`) is gone |
| Featured band | the module picked by the CTA rule below | Rendered whenever `scope.modules` is not empty |
| Band art | the current lesson's tile through `tileFor()`, moved from `ModulePage.tsx:27-29` to `lib/lessonArt.ts` | No thumbnail: a curriculum-tinted block from the tokens. That is every Grades 6-8 lesson (0 of 20) |
| Band eyebrow and title | "Module {pad2(position in scope.modules)}" · `Module.title` | Children never see "Module 7" or "Classes 66-74" |
| Band Ships line | overlay `ships`, quoted verbatim (sheet:577) | Missing: the line is omitted, and the subtitle is never used as a fallback. Young voice: hidden |
| Band progress | Bar (green when Finished) + "{d} of {t} lessons" from `moduleCounts` | `aria-valuetext` reads the same words |
| Band next line | "Now:" or "Next:" + "Lesson {n} · {title}" | |
| Resume column | label, "Lesson {n} · {title}", "Step {s} of {t}" | The step line is hidden for the young voice |
| **Band primary CTA**, in priority order | 1. The module with the most recently touched in-progress open lesson (newest of local touch and server `updated_at`): **Continue**. 2. A module with an open lesson not yet started: **Start**. 3. Portfolio on, and a Finished module whose final piece is `ready`, `note` or `taken_down`: **Send my final piece**, linking to `/portfolio#<id>`; it never opens the completion card (P4, E21). 4. Otherwise a neutral, non-gradient button: "See my wall" when there is a live piece and the portfolio is on, else "Replay Lesson {n}". The band copy reads "Done for now. Your teacher opens the next lesson." | Step 3 is skipped when the portfolio is off. The page always has one action |
| Module grid | `scope.modules` | 1 module (Grades 3-5): the band only, no grid. 2 modules: the band plus a 2-up grid of both, with the current one marked "You are here". 3 or more, odd count: the last card spans both columns (sheet:221) |
| Module card | NumBadge (position) · state pill · title · Ships · Bar + "d/t" · label (Continue / Start / Open) · final-piece chip | States: current, in progress, up next, waiting ("Done for now": every open lesson is done but more published lessons are still locked), finished (green "Finished"). A card always has at least one open lesson (D12), so no module card is ever fully locked |
| Final-piece chip | `finalPieceState()` (§9.3) | Hidden when the portfolio is off or `finalLessonOf` is not `ready`. Secondary style. Links to `/portfolio#<id>` |
| Empty | `scope.modules` is empty | One panel: "Your teacher opens your first lesson in class." The single primary is **Check again**, which re-fetches `/hello`. No grid of locked cards |
| Loading | renders at once from the cached `studentInfo` and the local store; server rows merge in place | No spinner-only screen |
| Offline | `/hello` or `progress/all` fails on the network | Keeps the cached view, adds one line "Can't reach ClassLab right now. Showing what this iPad saved." and a secondary "Try again". A 401 keeps today's redirect (`api.ts:625-633`) |
| DEV ribbon | portfolio mock active | "DEV MOCK: nothing is sent anywhere" |

**Voice** comes from `scope.band`. When the band is null, grade 0-2 is young, 3-5 is middle and 6 or above is older; a null grade is middle. One copy map lives in `StudentHomePage`, and density comes from a `data-voice` attribute (§7).

### 3.2 Module detail, `/modules/:moduleId`: `ModulePage.tsx` (REWRITE, WP3)

The rewrite uses the `.sd-*` classes that already ship unused (`studioDashboard.css:185-270`), with `04c7a516:client/src/pages/ModulePage.tsx` as the skeleton. It has its own unlock logic, because the skeleton has no locked state (`lib/modules.ts:42`).

**Guard**
- Unknown id: a student goes to `/home`, a teacher to `/modules`.
- A paid student whose scope does not include the module goes to `/home`.
- A demo student goes to `/projects`.

The student bounce at `ModulePage.tsx:150` is lifted in the same commit as the new page, never on its own.

| Element | Data source | Student | Teacher |
|---|---|---|---|
| Back link | — | "← My projects" → `/home` | "← Modules" → `/modules` |
| Hero art | `tileFor(first open lesson's thumbnail)`, 156×104 | No art: band block | same |
| Eyebrow | — | "Module {pad2(position)}", purple | "{Curriculum.title}" |
| Title / description | manifest `title` / overlay `ships` | Description omitted when there is no Ships line | same |
| Meta row | "{t} lessons · One class each · Grades {band}", where t = `moduleCounts.total` | — | adds "Classes 66-74" when the overlay has `classes` (`classesLabel`, `lib/modules.ts:259-260`) |
| Resume block | `pickCurrent` | "Pick up where you left off" or "Start here", "Lesson n · title", "Step s of t", and the primary **Continue lesson** or **Start lesson**. If no open lesson is left undone: neutral "Done for now", no CTA | none |
| List header | "Lessons in this module" + "{rows} lessons" | no Sort control (`studioDashboard.css:15`) | same |
| Row badge and thumb | manifest `n`; `tileFor(catalog thumbnail)` | Art is greyscaled on locked and coming rows (sheet:244) | same |
| Row chip (one only) | manifest `concept` as a purple `.sd-chip`; a lesson with `kind: "project"` gets the quiet `.sd-chip.quiet` "Project" | The registry's category tints are never used here | same |
| Row summary | manifest `summary`, with the PLACEHOLDER marker stripped (`ModulePage.tsx:284`) and any trailing pictograph stripped (a shared helper, moved from `lesson-consistency-check.mjs:197`) | | |
| Row status: label / detail | `moduleView` | **done**: "Completed" / "12 steps". **in progress**: ring + "In progress" or "You are here" / "Step 4 of 12". **next**: "Up next" / "12 steps". **todo**: "Not started" / "12 steps". **locked**: "Locked" / "Your teacher opens this one". **coming**: "Coming soon" / — | published: "Ready". teacher-preview: quiet chip "Teacher preview". coming: "Coming soon" |
| Row action (one 104px slot, `css:238`) | — | Open rows link to `/projects/:id`. The current row shows a pink-outline "Continue" (not a gradient); other open rows show "›". Locked and coming rows are a plain `div` with no link | "Open" on published and teacher-preview rows |
| Rail: Module progress | `moduleCounts` + catalog `taskCount` + merged `completed_task_ids` | Green Bar, "N of M lessons" (strong), "X of Y steps" (dim) | "M lessons · Y steps" |
| Rail: Skills you'll build | manifest `skills` (NEW, at most 6) | Ticked when `skill.lesson` is done; dim when that lesson is locked or coming | Same list, no ticks. The card is hidden when no skills are authored, for both roles (P8) |
| Rail: Your final piece | `finalLessonOf` + `finalPieceState` (states in §3.3) | "Final lesson coming soon" when the final is `coming`. Secondary button → `/portfolio#<id>`. Hidden when the portfolio is off | hidden |
| Rail: Next module, pinned with `margin-top:auto` | the next id after this one in scope order (the resolved curriculum's `moduleIds`) | If it has open lessons: amber "Up next", title, "N lessons" and a link. Otherwise grey "Locked", art greyscaled, "Your teacher opens this one", no link. No next module: the card is omitted | The next catalog module: "Next module", grade, "N lessons", link. Never locked |
| Loading / offline | catalog and manifests are bundled; progress merges in place | offline line as in §3.1 | |

**Dropped from the sheet, each with its reason**
- **Stars and "11 of 40 stars"** (sheet:101-104, sheet:166). No progress record stores stars. A completed maze task is already 3 stars (`AppLabPanel.tsx:175-191`, `:761-769`), so a stored star would add nothing.
- **Minutes.** All 48 paid lessons are listed at 45.
- **Sort control.** The list is a teacher-unlocked sequence, so there is nothing to sort.
- **The "64" ring number.** Ring draws no number (`DashboardKit.tsx:63-66`), and a bare percentage breaks sheet:504.
- **Module Quiz row.** No manifest has one.
- **Motivational card.** It uses emoji and has no source. Its slot goes to "Your final piece".
- **Two-chip variant.**
- **"5 more lessons to unlock" and "Unlocks after Module N".** No sequence rule exists anywhere; teachers set unlocks (`rooms.routes.ts:365-416`).

**Accessible names**
- An open row's link reads "Lesson 3, Loops, done, 12 steps" (no minutes, E25).
- Locked rows are not focusable, and their text says "Your teacher opens this one".
- `Bar` gets `valueText`, for example "6 of 10 lessons". Today it announces 0–100 (`DashboardKit.tsx:46-60`).

### 3.3 Child My wall, `/portfolio` (paid child, portfolio on): `pages/portfolio/MyWallPage.tsx` (NEW, WP5)

| Element | Data source | Behaviour per state |
|---|---|---|
| Heading | "My wall" | |
| Whose wall | `getStudentInfo().name` (client side) + `MyWall.wallName` | "Aarav's wall · public name Brave Otter". No name: "No wall name yet" + "Pick a wall name" (NamePick: names rolled from `wordlists.ts`, never typed) |
| Sharing switch | `MyWall.shareIntent`, `consent`, `state` | `role="switch"` "Anyone with my link can see my wall", with a polite live state line: **private** "Only me and my teacher"; **asking** "Waiting for a grown-up. Your teacher will give you a paper for home."; **ready** "Your grown-up already said yes. Turn sharing on when you're ready."; **public** "Anyone with your link can see it."; **declined** renders exactly like private (P22). Turning it on needs a wall name; turning it off is instant |
| My link | `MyWall.linkId` | Shown **only** in state public: Copy, `WallQr`, "See it as others will". Hidden otherwise |
| One-time banner | latest submission status | C-Yes "It's on your wall", C-Note "Your teacher sent a note", "Your teacher took this down: {reason}". Seen key: `classlab_portfolio_seen:<studentId>:<submissionId>:<status>` (localStorage in try/catch; if the key is lost, the banner shows again) |
| Module cards | one per `scope.modules`, in scope order | P-18 bar "d of t lessons" (`moduleCounts`), state line (table below), and the piece preview (`PieceView`, audience `child`) once a submission exists |
| Empty (nothing sent yet) | — | The bars stay, and each card shows its state line |
| Error | port read failed | "Your wall didn't load. Try again". Never a blank wall that looks real |
| DEV ribbon | mock | always shown on the mock |

**Final-piece states.** `finalPieceState()` in `lib/portfolio/state.ts` is the **only** function that the home chip, the band, the rail card and this wall call.

| State | Condition | Label (colour) | Action |
|---|---|---|---|
| `coming_soon` | `finalLessonOf().status === "coming"` | "Final lesson coming soon" (grey) | none |
| `finish_lesson` | final is ready but not done (local `completedAt` or server `completed_at`) | "Finish the last lesson" (grey) | "Open Lesson {n}" if it is open, else "Your teacher opens it" |
| `ready` | final done, and no submission yet | "Ready to send" (amber outline) | **Send to my teacher**, which opens SendPieceSheet |
| `with_teacher` | latest is `submitted` | "With my teacher" (amber) | none. If a live piece exists: "On my wall: try {n} · try {m} is with my teacher" |
| `note` | latest is `sent_back` | "My teacher sent a note" (neutral pill) | primary "Open it and fix it" → `/projects/<final>?step=<fixStep>`; secondary "Change the line only" |
| `taken_down` | latest is `taken_down` | "Taken down" + the reason in plain words | same as `note` |
| `on_wall` | an approved live piece, nothing pending | "On my wall" (green) | "Start a new try" (D17), or "No new tries left" when 3 tries are used |

**C-NewTry copy** reads "Everything you made stays saved." The prototype's "You keep your stars and XP." (Proto:277) is not used (P7), and the WP5 check asserts that this DOM contains no "stars".

### 3.4 Send to my teacher: the completion card plus `SendPieceSheet` (WP5)

**`ProjectCompletionCelebration.tsx:220-225`, the line, by context**

| Context | Line | Action |
|---|---|---|
| Paid, `isFinalLesson(projectId)`, portfolio on | "+100 XP earned." | **Send to my teacher** (closes the card and opens the sheet) + "Not now · it waits on my wall". The 6.5 s timer (`:82-86`) is suppressed while this shows |
| Paid, not the final | "+100 XP earned. {Module}: {d} of {t} lessons done." | Awesome! |
| Demo | unchanged "…is now in your portfolio." (still true: the demo `/portfolio` lists it) | Awesome! |
| Teacher | "+100 XP earned." | Awesome! |

The card fires once and cannot be reopened (`:51-66`, `store.ts:1777`, `:1792-1802`). So every later send, including from children who finished blip-l9, agent-l10 or m8-l10 before this ships, starts from the wall card.

**`components/portfolio/submit/SendPieceSheet.tsx`** is the only place a caption is written.

| Element | Data source | Behaviour |
|---|---|---|
| Try label | `triesUsed`, `revision` | "Try 1 of 3". A resend: "Try 1 of 3 · fixed version". A new try: "Try 2 of 3" |
| Preview | `port.previewPiece(moduleId)` | Refusals: `missing_rows` "Open {lesson} once on this device to load your piece"; `stale_exhibit` "Your exhibit is for an older version of My Hatch. Finish My Exhibit again."; `no_wall_copy` "Run the print step once more to make your wall copy"; `not_saved_yet`, which is retried once after a flush |
| Caption | text field | The starters "I made…", "My favourite part is…" and "It was tricky when…" insert text. A counter shows "112 of 140" (code points; polite live region). Refusals appear inline (§6). Spaces collapse as the child types, so the preview equals what is stored |
| Buttons | — | Primary "Send to my teacher", secondary "Not now". There is no timer, and tapping the backdrop never discards typed text |
| Sent | — | C-Sent: "Sent! Your teacher will check it." |
| Errors | — | `PortfolioUnavailable` (a production fallback; the CTA is hidden when the portfolio is off): "Sending to your teacher isn't switched on yet". Offline: "Not sent. Try again." |

### 3.5 Teacher review, the "Work to check" tab (WP6)

**Tabs.** `RoomTabs` shows on paid rooms only, and only when the portfolio is on: **Class** (today's view) · **Work to check · N** · **Walls · N**. It deep-links with `?tab=check|walls` and follows the ARIA tabs pattern with arrow keys. The tab uses the room page's two-column shell (`RoomDetailPage.tsx:210`).

| Element | Data source | Behaviour |
|---|---|---|
| Queue rows | `listRoomQueue(roomId)` | First name · grade · module · "waiting 2 days", oldest first by the latest revision's `submittedAt`. A neutral "Fixed after your note" pill marks a resend. Grouped by module, with chips only when there is more than one module (E23) |
| Card header | roster name and grade (teacher only), `wallName` or "No wall name yet", module, final lesson, wall state pill | Pill text: Private, Waiting for a parent slip, or Public |
| Try line | `tryNo`, `revision` | "Try 2 of 3 · fixed once after your note" |
| Piece | `PieceView`, audience `teacher`, inside `<div data-theme={look?.theme ?? "light"} className="sd-root">` | Sheets: the `For` line is greyed with "not shown on the wall", each field has a "Hide this line" toggle, and there is a teacher-only "Original file" link (signed URL, attachment). In DEV it is marked "live file, not a frozen copy" |
| Caption | `submission.caption`, in quotes | Name warnings are highlighted (§6, row 9). "Checked: no links, emails or long numbers" |
| Replaces | the module's live piece | "Replaces what's on the wall now" + a small preview |
| Earlier tries | — | collapsed, read-only |
| Required tick | — | "No real names, faces, schools or contact details of anyone, including this child." Resets for every card (S3) |
| Note for the wall | `wallNote`, optional, up to 140 | Approve only, with the hint "Anyone with the link can read it". **Never pre-filled from a return note** (S2) |
| What to fix | `returnNote`, required to send back, up to 500 | Hint "Only the child sees this". May be pre-filled only from the previous *return* note |
| Approve (primary) | — | Disabled until the tick is set; the reason is linked with `aria-describedby`. When the wall is public the label is "Approve · goes public now" with the line "This wall is public. Anyone with the link sees this piece as soon as you approve."; otherwise "Approve · on wall (private)" |
| Send back (secondary) | — | Refuses an empty note |
| After an action | — | Focus and selection move to the next item. When the queue is empty: "Nothing to check right now" |
| Refresh | the room page's 9 s poll of visible tabs (`RoomDetailPage.tsx:61-67`) | No realtime; the draft tables have no teacher RLS policies |
| Stale | `frozenSha` | A 409 `stale_preview` shows "This piece changed. Reload it." |

There is **no bulk approve**. Each review call carries one id, and the ADR records why.

### 3.6 Teacher "Walls" tab, a roster with one row per child (WP6)

| Column or action | Data source | Behaviour |
|---|---|---|
| Child · wall name · wants to share | `RoomWall` | |
| Parent's answer | `consent`, `consentExpiresAt` | No slip yet / Yes (until {date}) / No / Withdrawn |
| Now | `state`, `openReports` | Private / Waiting for a slip / Public / Reported |
| **Print consent slips** | client-only print (`ParentSlip.tsx`, the `window.print` + `@media print` pattern from `GhostMapModal.tsx:69,83`) | A class set for every child with no answer, or one child's slip. **Nothing is stored at print time** |
| **Slips returned** | `SlipsReturnedDialog` → `recordParentAnswers` | The teacher ticks children and picks Yes or No for each, re-enters their password **once per batch** (`signInWithPassword`, `AuthGate.tsx:239`), and confirms "I have these signed slips in my hand." |
| **Print link cards** | children with consent yes and a live link | `LinkCard.tsx`. Flagged "Print a new link card" after any rotation |
| Withdraw | `withdrawConsent` | Confirm. Consent is withdrawn, the link retired, the wall private at once |
| Make wall private | `makeWallPrivate` | Turns the child's intent off only; the consent is kept (P13) |
| Make a new link | `rotateLink` | The old link becomes unavailable; the card is flagged for a reprint |
| See it as the public will | `/rooms/:id/walls/:studentId` | `WallView` + the banner "Preview: not public yet" or "Public now" |
| Reported | `openReports` | Shows the reason, with **Restore** (same link) or **Take down**. A `grown_up_stop` report shows "Withdrawn from the wall page"; Restore cannot republish it without a new slip |

**Mixed-grade line** in the room header (WP3b, layout): "This class has Grades 2 and 4. Every child sees the lessons you open here." It shows only when the roster's grades span more than one band.

### 3.7 Teacher room card: `RoomsListPage` `ClassroomCard` (`:232-270`), owned by portfolio

| Element | Data source | Behaviour |
|---|---|---|
| Module title | PR-A1: `paidModuleOf(room.projectId)` (the active lesson). PR-A2: `room.moduleId` | Never the hard-imported `coding-fundamentals.json` (`:16`, `:234`, `:268`) |
| Count | PR-A1: "{completedLessons} opened". This number is the unlock count (`rooms.routes.ts:88-94`) | No denominator, never "/10" |
| D10 | PR-A2: `finishedByAll` | "5 opened · 3 finished by all 14". With 1 student: "5 opened · 3 finished". With 0: "5 opened" |
| Grades | `students[].grade`, already selected at `rooms.routes.ts:59` | "Grade 4" or "Grades 4-5" |
| Waiting pill | `summarizeRooms()` (portfolio on) | "3 to check · 2 waiting for a slip" → `/rooms/:id?tab=check`. Hidden at 0. Rendered through a prop slot (E14) |
| Rooms nav badge | `useTeacherWaitingTotal()` (portfolio export; TopNav is a layout edit) | Sum of `toCheck`. 0 when the portfolio is off. Fetched on mount and on `visibilitychange` |

### 3.8 Public wall, `/p/:linkId`

This is the separate public shell (§7), shipped in PR-7. In DEV it is reached at `/public-wall.html?l=<id>`.

| Element | Data source | Behaviour |
|---|---|---|
| Theme | `PublicWall.theme ?? "light"` (D2) | The visitor's storage is never read |
| Header | avatar `avatarId` 0-8 (`lib/profile.ts:7`) or a neutral ClassLab mark; "Hi, I'm {wallName}!"; the fixed line "My final pieces from ClassLab. My teacher checked each one." (Proto:415) | No bio, grade, count, teacher name or room name |
| Pieces | `pieces[]` in module order | Caption; "From my teacher" + `wallNote` when present; `PieceView` with audience `public`; "See it" → the piece page |
| Footer | — | "Report a problem". "Not shown in search engines" appears only after the header is verified live (§4.13) |
| States | — | Loading skeleton. Any miss: §3.10. Network error: "This page didn't load." |

### 3.9 Public piece, `/p/:linkId/:moduleId`

| Element | Data source |
|---|---|
| Module title · piece title ("My Exhibit", "My Agent Card", "My Results Sheet"; `FrozenPiece.title`, copied at freeze) · "Made in {Mon YYYY}" (`madeIn`, month precision only) | public payload |
| Piece | `PieceView`, audience `public`. The Hatch exhibit card is rendered from frozen JSON. A sheet is a **card built from its fields**: `For` reads "a person I know" (rule) and hidden lines read "Left out by my teacher" |
| Stats | `FrozenPiece.stats`. Hatch: "Version N", "M of T matched". Sheets: none (no invented number) |
| Caption, "From my teacher" | public payload |
| No download, no "Watch it run" | No kind has a runner in v1 |

### 3.10 Unavailable

One page and one response serve every miss: private, asking, empty, taken down, unknown, retired link, archived room, open report, expired consent, deleted student, malformed id, or a DB error.
- HTTP 404, with the body exactly `{"status":"unavailable"}`.
- The same headers on every miss.
- The same timing floor: at least 250 ms plus 0–50 ms of jitter.
- Page text: "There's nothing to see at this link." + "Go to ClassLab".
- No "private", "young maker", "teacher" or "ask them". The copy at Proto:406-407 is dropped.

---

## 4. Portfolio lifecycle

### 4.1 Wall row and link generation
1. The wall row is created **lazily, on the server**, on whichever comes first: the child's `getMyWall()` or the teacher's `listRoomWalls()` (E18).
2. In one transaction: insert `portfolio_walls` (`student_id` unique), and insert `portfolio_links(link_id = mintLinkId())`.
3. `mintLinkId()` lives in `api/_utils/tokens.ts`, next to `mintTokenPlaintext`. It produces 12 characters of base58 (`1-9 A-H J-N P-Z a-k m-z`, about 70 bits) by rejection sampling over `crypto.randomBytes`. A primary-key collision retries, up to 3 times.
4. The format is enforced in three places:
   - one regex, `WALL_LINK_ID_RE = /^[1-9A-HJ-NP-Za-km-z]{12}$/`, in `client/src/lib/portfolio/wallLink.ts`;
   - an `api` copy of it, with a parity test that imports the client file (the `api/_utils/creditCosts.test.ts:9` precedent);
   - the database check.

   A further test mints 10,000 ids and requires every one to pass `wallUrl()`.
5. URLs:
   - the wall is `/p/<linkId>`;
   - a piece is `/p/<linkId>/<moduleId>`. P-17 allows at most one live piece per wall and module, so a piece link survives a supersede.
6. The link is never derived from the wall name, `profile.handle` or the play token. A play token is 22 base64url characters (`tokens.ts:16-18`), so it fails the regex on both length and alphabet. Consent Q7's "48-char token" is wrong.

### 4.2 Wall name
1. The child picks a wall name on My wall (NamePick, the first time) or when turning sharing on.
2. `rollWallNames(n)` is a pure client function in `wordlists.ts`. It draws from about 40 curated adjectives and about 40 animals or objects. A unit test enumerates every pair against a pair blocklist.
3. `chooseWallName(name)` behaves as follows.
   - The server re-validates the name against its own copy of the lists, which has a parity test.
   - The database checks `^[A-Z][a-z]+ [A-Z][a-z]+$`, at most 32 characters, with a partial unique index on `(class_id, wall_name)`.
   - A clash returns `409 name_taken_in_class`. The client then offers the next candidate with "Someone in your class just took that one".
4. Renaming is allowed at any time and never changes the link. A child can commit at most 10 names per day (`rateLimit`, keyed by student id).
5. `profile.handle` is seeded from the roster name (`store.ts:731-733`). It never appears on any portfolio surface, enforced by `scripts/check-portfolio-imports.mjs` (§6, row 5).

### 4.3 Submit and freeze

**DEV mock**
1. Tap Send. The adapter calls `previewPiece(moduleId)` through the injected `snapshot(moduleId)` (E10).
   - Hatch: `await useStore.getState().loadBlipCarry("blip-l9-drop-day")`, then `freezeHatchExhibit(hatchRows(projects, blipCarry), classes)`.
   - Sheets: read the last saved `*_final.json` output.
   - A refusal is returned as listed in §3.4.
2. `submit({moduleId, caption, newTry?})` validates the caption (`text.ts`), enforces the try rules (§4.5), and deep-clones the piece plus its sha256 into `classlab_portfolio_mock_state`.
3. It writes **nothing** to `projects`, `profile` or `PUT /progress`. A spy test proves the adapter never calls `setState` or `saveProject`, and the harness counts 0 `PUT /progress` requests.

**Real flow (WP8, PR-6)**
1. The client calls the injected `flushSaves(moduleId)`, which awaits `saveProject` for the final lesson and its blip siblings. This is needed because the teach-final exit at `ProjectWorkspacePage.tsx:2458` does not await, and the server save is debounced by 500 ms (`store.ts:2447-2457`).
2. `POST /api/play/portfolio/submit {moduleId, caption, newTry?}`. Identity comes from `req.student`. The server's `FREEZERS` registry maps each module to its final lesson and kind, so the client never names a project.
3. The final lesson must be in `unlockedProjects` and have `completed_at` set. Otherwise the server returns `409 not_saved_yet`, and the client retries once.
4. The freezer runs.
   - **Hatch:** select `extra->hatch` for the student's `blip-%` rows, then call the shared `freezeHatchExhibit` (a server copy with a parity test).
   - **Sheet:** read `<lesson>/outputs/*_final.json` (content task CT-4). Keep only the labels the L10 solution draws: For, Job, Not doing, Steps and the four the child adds, with the exact list pinned in the freezer test. Cap each value at 300 characters, and mark `For` as `hidden: "rule"`. Copy the original PDF to the **private** bucket at `portfolio-frozen/<submissionId>/original.pdf`, teacher-only.
5. Insert the `portfolio_tries` row for a first try or a new try. Insert the submission with `frozen jsonb` and `frozen_sha256`, and return it, so the child sees exactly what the teacher will see.
6. The ADR states the limit honestly. A play-token holder can PUT any ledger (`play.routes.ts:174-177`), so the freeze does not prove the lesson produced the content. It proves that the teacher reads exactly what gets published, through allowlisted fields with capped lengths.

### 4.4 Review, approve and supersede
1. Approve sends `review(roomId, id, {action: "approve", wallNote?, hiddenFields?, checks: {noPersonalDetails: true}, frozenSha})`.
2. The SQL function `portfolio_review` does the following in one transaction:
   - checks `ownedActiveRoom`, meaning `teacher_id` matches and `archived_at` is null;
   - checks that `frozenSha` matches, else returns `409 stale_preview`;
   - checks the tick: the database requires that an `approved` row has `checked_no_personal_details_by` set;
   - moves the old approved row for that student and module to `superseded`;
   - sets the new row to `approved`;
   - writes `reviewed_by` and `reviewed_at`, plus an audit row.
3. If the wall is public, the piece is public on the next read. This is the accepted consequence of D8, and the slip says so.
4. Send back writes `returnNote` (required by a database check) and status `sent_back`, and keeps the same try.

### 4.5 Resend, new try and the 3-try limit (D9)
1. Opening or finishing the final lesson spends nothing. Try 1 is implicit.
2. A try is spent when its **first submission** is inserted, inside the submit transaction. A try that is started but never sent does not count.
3. `resend(id, caption?)` after `sent_back` or `taken_down` creates revision + 1 of the **same try**. It re-freezes the current live state, so fixing the piece takes effect, and uses the given caption or the previous one.
4. A new try is offered only from `on_wall` (D17). `submit({newTry: true})` sets `try_no = max + 1`. It is refused at 3 ("No new tries left") and while any submission is pending.
5. Approving the new try supersedes the old one (P-17). The old one stays visible to the teacher under Earlier tries.
6. A try never resets the lesson. Completion stays "finished at least once" (portfolio PLAN B5) by construction.

### 4.6 Take-down
1. The teacher calls `takeDown(roomId, id, {reason, note?})` on a live piece. The reason is one of `personal_detail`, `not_finished`, `grown_up_asked` or `other`.
2. The status becomes `taken_down`. The public read returns unavailable at once. The frozen copy is **kept**, privately, for the teacher (P-17), and the child sees a banner with the reason in plain words.
3. The child can fix the piece and resend it as a revision of the same try, which spends no try. There is no "put it back": republishing always needs a fresh approval.
4. An older superseded piece does not come back.
5. Hard deletion happens only through the audited C3 path (§4.11).

### 4.7 Going public: the parent's slip (D4, D8) and the link card
1. **Child.** The child picks a wall name and turns sharing on, which calls `setShareIntent(true, {theme, avatarId})` and captures the look for D2. `syncWallLook()` re-sends the look on later My wall visits if Settings changed it.
2. The derived state is `asking` when there is no active consent, and `ready` or `public` when there is.
3. **Teacher:** Walls → **Print consent slips**, as a class set. `SLIP_VERSION` and the text live in `client/src/lib/portfolio/slip.ts`, mirrored in `docs/portfolio/consent-slip.md`. One sheet has two parts:
   - **The top part stays at home.** It says what sharing means and how to stop: tell the teacher, or on the wall page press Report a problem and choose "I'm this child's grown-up: stop sharing". It gives the ClassLab support address (D23), and says the teacher keeps the strip.
   - **The return strip** carries the child's first name, the room name, Yes/No boxes, the grown-up's signature and date, and the version. **No link, no QR, no code.**
4. Strips come back. The teacher opens **Slips returned**, ticks the children, picks Yes or No for each, re-enters the password once and confirms. `recordParentAnswers` then writes `portfolio_consents` rows: `decision`, `slip_version`, `recorded_by` (`req.userId`, never taken from the body), `recorded_at` and `expires_at`.
5. If the child's intent is on and the answer is yes, the wall is public on the next read, and the child gets a one-time "Your wall is shared!".
6. **Teacher: Print link cards** for the yes answers. A card carries:
   - the wall name;
   - the QR and `/p/<linkId>`;
   - how to stop sharing.

   It carries **no real name, teacher name or room name** (S4). The first name is printed only on a cut-off margin, for handing the cards out.
7. A **No** answer looks to the child exactly like private (P22), and the teacher's row says "Parent said no". If the child asks again, the row says "Asked again after a no", and the teacher may print a new slip.
8. **Public is computed at read time and never stored.** All of these must hold:
   - the child's intent is on;
   - consent is yes, not revoked and not expired;
   - the link is live;
   - the class is not archived;
   - the student is not deleted;
   - there is no open report on the wall;
   - at least one approved live piece exists;
   - the `PORTFOLIO_PUBLIC` flag is on.

**Draft slip text, v1 `2026-11-v1`, for Suneet (D23)**

"Can [first name]'s ClassLab wall be shared? At the end of each ClassLab module, [first name] makes a final project. The teacher checks every one before it goes on [first name]'s wall. Right now the wall is private: only [first name] and the teacher can see it.

If you say yes:
- Anyone who has the wall's link can see it. It is not shown in search engines, and there is no list of walls to browse.
- It shows a made-up wall name (for example Brave Otter), never your child's real name, photo or school.
- It shows only projects the teacher approved, one line your child wrote, and the teacher's note. No comments, no likes.
- Each new final project in [room name] goes on the wall when the teacher approves it. You will not be asked again.
- For Grades 6-8 this can include a project sheet. The name of the person it was made for is never shown.
- Sharing lasts until this class ends, and at most 12 months from when the teacher records your answer.
- If you say yes, the teacher sends home a card with the link.

To stop sharing at any time: tell the teacher, or open the wall, press Report a problem and choose 'I'm this child's grown-up: stop sharing'. It goes private straight away. ClassLab support: [address].

Return strip: [first name] · [room name] · [ ] Yes, the wall can be shared · [ ] No, keep it private · Grown-up's signature · Date · Version 2026-11-v1 · Please return this strip to your child's teacher."

### 4.8 Turn off, make private, withdraw, rotate

| Action | Who | Effect on intent | Effect on consent | Link |
|---|---|---|---|---|
| Switch off | child | off, instantly | kept | kept |
| Make wall private | teacher | off | kept; the child can turn it back on | kept |
| Withdraw | teacher (the parent asked) | — | revoked (`withdrawn`) | **retired** |
| Make a new link | teacher | — | kept | **retired** (`rotated`); a link card reprint is flagged |
| Report "I'm this child's grown-up: stop sharing" | anyone holding the link | — | revoked (`report_grown_up`) | **retired** |
| Room archived / student deleted | system | — | ended | **retired** |

The link rotates **only** on the rows marked "retired". It never rotates when the child flips the switch, and never on a plain report (P10, P15, E2). Every retirement sets the roster's "Print a new link card" flag.

### 4.9 Report a problem
1. `POST /api/public/report {linkId, moduleId?, reason, note? (up to 300)}`. It uses Zod `safeParse` and always answers `{ok: true}`, even for an unknown link.
2. A valid report **hides the piece, or the whole wall if no piece is named, at once**, through an `open` report row. The hide is applied even when the storage caps are exhausted (S7); the caps limit how many rows and notifications are stored, never the hide.
3. Brakes:
   - 5 stored reports per IP per hour;
   - 1 stored report per `(ip_hash, wall)` per day;
   - 200 per hour globally.
4. The teacher's Walls tab offers **Restore** (same link) or **Take down**. A `grown_up_stop` report is a withdrawal (§4.8), and Restore cannot republish it.
5. Notification in v1 is the Walls tab and the room-card count. Email to the room's teacher and to a ClassLab ops inbox, through Resend (`PORTFOLIO_REPORTS_TO`), is PR-7 wiring (D26). The `bug_reports` route proposed in Teacher Q8 is dropped (P15).

### 4.10 Archive
- The public read joins `classes` and refuses an archived room. That check alone is enough even if the next step fails.
- The archive route (`rooms.routes.ts:339-353`) also retires the wall's links and ends consent. This is a PR-6 route change.
- The work is kept privately (P-10).
- C8 (the read-only archive screen) is not built: archived children cannot sign in at all (`playAuth.ts:81`).
- Paid rooms have no archive button (`RoomDetailPage.tsx:172-176`), which is why consent also has the 12-month bound (D21).

### 4.11 Deletion and retention (D24)
- `student_id` references `students` with **on delete restrict** on the wall and submission tables. A manual cascade delete then fails loudly, which restores P-10 and portfolio PLAN C2.
- The C3 path is an audited admin script, rehearsed on staging, and must exist before PR-6. It unpublishes, retires links, deletes portfolio rows, deletes the private files, and only then deletes the student.
- Retention, using the D24 defaults:
  - non-live frozen copies and teacher-only originals are purged 90 days after a supersede, a take-down, or the end of consent;
  - consent rows are kept for 1 year after the wall ends.
- The purge is a script that runs on staging first.

### 4.12 A child in two rooms, shared iPads, regenerated tokens
- **Two rooms.** Two `students` rows (`001_classroom.sql:42`) mean two walls, two links, two slips and two try counters. This is the D7 consequence the layout chat flagged, accepted knowingly in §11.
- **Shared iPad.** The device holds the token of the last link opened (`studentSession.ts:25,48-50`), and the store is namespaced per token (`store.ts:2292-2302`). My wall shows the child's first name so a different child notices.
- **Regenerate** rotates `token_hash` (`rooms.routes.ts:314-325`). The wall is keyed by `student_id`, so it survives. The look is re-synced on My wall, and the seen-flags are keyed by student id.

### 4.13 noindex, caching and link previews (PR-7)
- `vercel.json` gets headers for `/p/(.*)` and `/api/public/(.*)`:
  - `X-Robots-Tag: noindex, nofollow, noarchive, noimageindex`
  - `Referrer-Policy: no-referrer`
  - `Cache-Control: no-store`

  Today the file has headers only for `/`, `/index.html` and `/assets`.
- `public-wall.html` carries a static `<meta name="robots" content="noindex,nofollow">`. There is no `robots.txt` Disallow.
- `scripts/verify-release.mjs` gains a HEAD request to `/p/<dummy>` and `/api/public/wall/<dummy>` that asserts the header, run on the preview and on prod. The footer claim appears only after this passes.
- Link previews use one static generic image, `client/public/og/wall.png`, with the title "A ClassLab maker's wall" (D27).
- The take-down confirm states the real latency:
  - the page and the API stop at once;
  - an open tab keeps what it loaded until it is reloaded;
  - downloads and screenshots cannot be recalled.

---

## 5. Teacher experience

**Review across students, grades and rooms**
- **Review is per room.** Each room's queue is bounded by its roster. Cross-room awareness comes from counts: the room card pill and the Rooms badge, both from `summarizeRooms()`, plus the grade range on each card. A cross-room inbox is built only if teachers with many rooms ask for it.
- **The queue.**
  - Sorting: oldest first, by the latest revision's `submittedAt`.
  - Grouping: by module, with filter chips only when a room has more than one module. A Grades 6-8 room with both modules open can hold two pending pieces per child (E23).
  - Each row shows the child's grade.
  - One card is shown at a time, and the queue auto-advances after each action.
  - There is no bulk approve. Each piece needs its own tick, and the server takes one id per call.
- **What the teacher sees per piece.** §3.5: real name, wall name, wall state, try line, the exact frozen piece in the child's wall theme, the caption, what it replaces, earlier tries, and the teacher-only original.
- **The lesson picker (WP3b).**
  - Lessons are grouped by module, with a "Grades 3-5" style tag on each group.
  - The groups cover every module of every paid curriculum touched by any of these: `room.modules` (`rooms.routes.ts:255-257`), the modules of unlocked lessons, and the bands of the roster's grades.
  - Only published lessons can be selected. Placeholder and teacher-preview lessons show disabled, as "Not open to students yet".
  - The dead "Completed" badge is dropped; the server always returns `completed: []` (`:258`).
  - The picker keeps today's **single** action, "set active and unlock" (`apiSetRoomLesson`, `RoomDetailPage.tsx:698`), because room progress is filtered to the active lesson (`rooms.routes.ts:242`). The separate "Open for the class" action waits for that filter to go (E31).

**D10: how "finished by all" is counted** (owner: portfolio, PR-A2)
- A lesson counts as finished when `completed_at` is set on its row. That means the live row: Workstream B is not built, and only if it lands would "finished" become "any attempt".
- "All N" means every **non-deleted** student in the room. The list embed gains `.is("students.deleted_at", null)` (`rooms.routes.ts:59`); the detail view already filters at `:230`. Absent children are counted.
- The per-lesson "12 of 14" on the room page comes from a new `lessonFinished` map on `GET /api/rooms/:id`, passed into LessonSelector's `counts` prop. The selector itself stays a layout file.
- In a mixed-grade room the same rule applies. Under D12 every child in a room sees every lesson the teacher opens, so "all" is the honest denominator. D29 offers the band-aware alternative.

**Teacher view and child view serve different jobs**

| | Child: My wall | Teacher: room tabs |
|---|---|---|
| Job | collect, send, decide to share | check, approve or send back, record slips, take down, rotate links |
| Sees | own pieces, statuses, tries, and the link only once public | every child's queue, real names, originals, consent state, reports |
| Shared code | `PieceView` and `WallView` only, never a screen | |

The teacher's `/portfolio` was a sandbox list showing dollars (`PortfolioPage.tsx:94,168`). It does neither job, so it goes (D15).

**Teacher `/modules`** (WP3) is a catalogue and preview, not a copy of `/home`.
- The header is "Modules" plus counts by curriculum. There is no greeting, no counters and no "things you ship" (`ModulesHomePage.tsx:42-51`).
- Lesson states are Ready, Teacher preview and Coming soon. Nothing is ever "Locked", and placeholder modules from the overlay are not shown.
- Skills come from the authored list, without ticks.
- Each lesson row has "Open".

**Workload estimate.** This is inferred from the flows above, not measured. Take a teacher with 3 rooms of 28 children, one module per room per term.
- **Consent, about 15-20 minutes a term:**
  - 3 class-set prints;
  - about 3 "Slips returned" batches per room, so 9 password entries and 84 ticks;
  - 9 link-card prints.
- **Review, about 1.5-2.5 hours a term,** spread over the module's last weeks:
  - 84 final pieces, plus about 20 resends if a quarter are sent back;
  - about 3 taps per piece, plus 45-90 s of reading each.
- **Nothing per ordinary lesson.**

---

## 6. Safety controls, each with where it is enforced

| # | Control | Enforced in | Proven by |
|---|---|---|---|
| 1 | Nothing goes public without a recorded parent yes (P-15, D4) | public read query (WP8); `wallState()` client mirror | WP4b adapter matrix; WP8 route tests |
| 2 | A child cannot approve their own sharing | consent is written only by the teacher route (`ownedActiveRoom` + `teacher_id`, password re-entry per batch); child routes can set intent only | WP8 tests; same in the DEV mock |
| 3 | The teacher approves exactly the bytes that get published | `frozen_sha256` checked in `portfolio_review` | 409 `stale_preview` test |
| 4 | The personal-details tick is required | Approve is disabled in the client; DB check `approved ⇒ checked_no_personal_details_by not null`; function argument | unit + SQL lint |
| 5 | No real name in any public payload | `toPublicWall` / `toPublicPiece` allowlist mappers. They never select `students.name`, `teachers.display_name` or the class name; `profile.handle` is never read. `scripts/check-portfolio-imports.mjs` fails on `profile.handle`, `studentSession` or `getStudentToken` under `lib/portfolio`, `components/portfolio`, `pages/portfolio` and `src/public` (no ESLint exists, `client/package.json:11`) | mapper test with fixture names: every roster name, the teacher's `display_name`, the email local part and the class name must be absent from the `/p/*` DOM, `<head>` and JSON |
| 6 | The Grades 6-8 `For` line is never published; the teacher can hide other lines | freezer (`hidden: "rule"`) + `toPublicPiece` | the fixture's `For` value is absent from every `/api/public/*` response |
| 7 | No PDF or PNG of a sheet is ever public | no public file route at all in v1; originals are only in a private bucket, through a 300 s teacher-only signed URL | WP6: no public response has `Content-Type` `application/pdf` or `image/png` |
| 8 | A classmate's drawing never appears on another child's wall | `freezeHatchExhibit` keeps only cards with `collection === "my-hatch"`, `intent === "teach"`, `source === "learner"`, artist unset or `"me"`, and not removed. It drops edit reasons and test-set names, keeps grid counts only (no pixels), and keeps "Partner N" text (`types.ts:74`) | unit test: no b64 from `partner-1..4`, `juno`, `vik`, `bo` or `town-set` |
| 9 | Caption and wall note | one validator, `client/src/lib/portfolio/text.ts` with an `api/_utils/portfolioText.ts` copy and shared vectors in `textVectors.json`. It **refuses** (never strips) Cc/Cf except U+200D, newlines, URLs, emails, `@handles` and runs of 5+ digits. It counts code points (1–140), matching Postgres `char_length`; no NFKC. It refuses the **child's own** first or last name as a capitalised whole word of 3+ letters that is not on a common-word list; classmates' and the teacher's names are **highlighted on the review card**, not refused (P21, E16, S3) | vector tests in both packages; DB `check (char_length(caption) between 1 and 140)` |
| 10 | Private notes are never public | separate `return_note` and `wall_note` columns; the mapper ships only `wall_note`; the UI never pre-fills one from the other | WP6: approve a resend whose earlier `return_note` named a classmate, then assert that name is absent from the DOM and JSON (S2) |
| 11 | Unguessable link that does not outlive consent | base58×12 (about 70 bits), DB check + regex parity; rotation rules in §4.8 | 10,000-id test; rotation tests |
| 12 | Misses are indistinguishable | own router, regex check before the DB, one 404 body and header set, timing floor, own error handler (so `err.message` from `api/index.ts:77` never leaks) | byte-identical responses for the 11 miss cases |
| 13 | Public routes are rate-limited | new `LIMITS`: `publicWallPerIpPerHour` 60, `publicPiecePerIpPerHour` 180, `publicMissPerIpPerHour` 20 (after which every slug answers unavailable, never 429), and a global 20× bucket (the `hello:global` pattern, `play.routes.ts:50-59`) | unit tests. In-memory per instance is accepted, because the 70-bit id, not the limiter, is what stops guessing |
| 14 | A public view cannot be tied to a child | separate shell with no `store`, `studentSession`, `api` or Supabase import (checked from the module graph by `scripts/check-public-shell.mjs`); `publicFetch` uses `credentials: "omit"` and `referrerPolicy: "no-referrer"`; the server strips `X-Student-Token`, `Authorization` and cookies first, and never calls `touchLastSeen` | server test: a valid student token changes no `last_seen_at` and the body is the same |
| 15 | Not in search engines | `vercel.json` headers, static meta, verify-release HEAD assertion | §4.13 |
| 16 | No cached child data | `no-store` on `/p/*` and the public API; frozen files never at a public URL | headers test |
| 17 | A report hides at once, even when flooded | public router and the read query | test: caps exhausted, then a report on a fresh link still hides it |
| 18 | A parent can stop sharing without the teacher | the `grown_up_stop` reason revokes consent and retires the link | test |
| 19 | Operator kill switches | platform flags `PORTFOLIO_PUBLIC` and `PORTFOLIO_ENABLED`, both defaulting off (`FLAG_DEFAULTS`, flipped only by `scripts/flip.mjs`); `POST /api/admin/portfolio/walls/:linkId/private` gated by `isAdminEmail` (`auth.ts:27-29`), with an **awaited** audit insert (the `logPolicy` pattern, not fire-and-forget `audit()`, `audit.ts:1-7`) | PR-7 preconditions |
| 20 | Archive, deletion and expiry end visibility | the read joins `students.deleted_at is null`, `classes.archived_at is null` and an unexpired consent; links are retired | archived, deleted and orphan fixtures |
| 21 | Portfolio writes refuse ended classes | `ownedActiveRoom` adds `.is("archived_at", null)`. Today's `ownedRoom` selects `archived_at` but never filters on it (`rooms.routes.ts:41-51`) | `409 class_ended` test |
| 22 | The mock never ships | fences in §8.4; `check-dist-no-mocks.mjs` in CI from PR-0 | CI |
| 23 | A play token never reaches a slip or link card | `WallLinkId` brand + `wallUrl()` regex; `ParentSlip` and `LinkCard` props are explicit picks, never `RoomDetailStudent` (which carries `token`, `api.ts:752`) | the slip and wall DOM contain no `/play/` and none of the fixture tokens |
| 24 | Existing storage exposure | PR-S (Gate C): the staging listing probe, then drop the three "auth write/update/delete" policies that let any signed-in user overwrite any child's file (`004_library_and_states.sql:71-81`) | probe output in STATUS.md |
| 25 | The dev loop never touches prod | harness: root `.env.check`, scrubbed env, blocked hosts, console self-test (§10.2) | harness self-test |
| 26 | Client gate vs server gate, stated correctly | the client gate is unlocked and published; **the server enforces unlocked only** (`play.routes.ts:185`, `:776-781`; `catalog.ts:99-108`). Validating unlock ids against the catalog stays on the api wait list (E30) | — |

---

## 7. Theme and design tokens

**One mechanism**
1. `App.tsx:50-52` keeps setting `html[data-theme]` from `profile.theme`, with `light` as the default (`store.ts:585`).
2. `index.css` changes its selectors at `:24`, `:54` and `:80` from `html[data-theme="x"]` to `[data-theme="x"]`, with `color-scheme` inside each scope; the `:root` default stays.
   - Any element carrying `data-theme` then re-scopes `--ctp-*` and `--snap-*` for its subtree.
   - This exists for the **in-app preview frames**: the teacher's review card and "See it as the public will", and the child's "See it as others will".
   - The stale comment at `:20-23` is fixed.
   - The only other element-level user is `preview-newroom.tsx:8`.
3. **NEW `client/src/styles/studio-tokens.css`**, imported once in `main.tsx` after `index.css`.
   - Role tokens are declared on `.sd-root`, in terms of `var(--ctp-*)`, `var(--snap-*)` and `color-mix()`. The PLAN.md:51-68 mapping stands, with the contrast fixes below.
   - Light-only values are **theme-scoped variables** of the form `[data-theme="light"] { --sd-shadow-card: …; --sd-text-dim: … }`.
   - There are never `html[data-theme=light] .sd-root` descendant rules: inside a light app they would leak into a dark preview frame.
4. **NEW `client/src/styles/studio-kit.css`** holds the DashboardKit primitives (`.sd-btn`, `.sd-pill`, `.sd-num`, `.sd-bar`, `.sd-ring`, `.sd-panel`, `.sd-lock`, `.sd-chip`). `DashboardKit.tsx` imports it.
5. `studioDashboard.css` keeps page layout only. Its header `:1-17` is rewritten so that "dark on purpose" is gone; the reversal is recorded in DECISIONS.
6. Portfolio pages never import `studioDashboard.css`. They wrap themselves in `.sd-root` and use DashboardKit.
7. The public shell imports `index.css` and the two style files, and sets its own `html` `data-theme` from `wall.theme`.
8. Vibe needs no block: its own `--ctp-*` values give the look (`index.css:54-77`).
9. Voice density uses the same tokens: `.sd-root[data-voice="young"]` sets `--fs-body: 17px; --fs-meta: 15px; --fs-row-title: 19px`.

**Light-theme contrast (D28).** The straight Latte mapping fails AA on `--ctp-base` `#eff1f5` (computed):
- `overlay1` 2.83:1
- `subtext0` 4.37:1
- green 2.96:1
- yellow 2.31:1
- pink 3.11:1

The fix applies to **text only**; fills stay Latte and Snap. Starting values, each computed at 4.5:1 or better on base and 5.1:1 or better on white:

| Token | Value |
|---|---|
| `--text-dim` | `color-mix(in srgb, var(--ctp-overlay1), black 26%)` ≈ `#696c79` |
| `--text-muted` | `color-mix(in srgb, var(--ctp-subtext0), black 6%)` |
| done label | `color-mix(in srgb, var(--ctp-green), black 24%)` ≈ `#317a21` |
| up-next label | `color-mix(in srgb, var(--ctp-yellow), black 34%)` |
| current label | `color-mix(in srgb, var(--snap-pink), black 21%)` |

These are a starting point, not the gate. WP1's matrix check is the gate: every text token on every surface, at 4.5:1, or 3:1 for large bold text.
- Measured passing in dark: `overlay1` on crust, 5.07:1.
- Measured passing in vibe: `overlay1` on crust, 5.20:1. Glass surfaces were not checked.
- `--text-on-accent` stays `#11111b`: 11.5:1 on the yellow end of the CTA and 5.34:1 on the pink end.

**How the sheet's sizes are adopted**

| Sheet (frame 1460) | Adopted | Why |
|---|---|---|
| Type 27/26/16.5/13/12.5/11/10.5/9.5 px (sheet:476-497) | 32/28/19/15/14/13/12.5/11.5/11 (`studioDashboard.css:61-63`); young voice +1 step | The recorded departure (`css:7-9`): Grades 3-5 read this on iPads |
| Content max 1300; padding 22/40/46 (sheet:186-187) | `--content-max: 1300px`; padding 40 inline (`css:65`, `:80`) | as sheet |
| Grid 2×2, gap 14, card min-height 176 (sheet:191) | as sheet; 1 module = band only, 2 = 2-up | §3.1 |
| Rail 316, list + rail gap 14 (sheet:198) | `--rail-w: 316px` | as sheet |
| Row 11/14 padding, radius 14, gap 15, 7 px between rows (sheet:202) | `css:211`, `:215` | as sheet |
| Row columns 28 · 92 · flex · 70 stars · 150 status · 92 action (sheet:248-258) | 30 · 92 · flex · 170 · 104 (`css:215`) | Stars dropped; 170 fits "Your teacher opens this one" |
| Radii and spacing (sheet:507-540) | `css:57-58` | as sheet |
| Motion: one 2 s pulse on the primary CTA (sheet:574) | kept; reduced-motion disables **only** the pulse (`css:179`) | No blanket reduced-motion reset (CLAUDE.md §7) |
| No breakpoints | `.sd` breakpoints move to **container queries** on `.sd-root` inside `@supports (container-type: inline-size)`; today's media queries stay as the fallback | Media queries ignore the density `zoom` (`App.tsx:58-63`). The root zoom itself is unchanged, so Blockly drag targets are unaffected |
| Tap targets | at least 44×44 CSS px | WP1/WP3 checks |

No bundled emoji font is added (CLAUDE.md §7). The greeting's waving hand stays OS-native.

---

## 8. Data

### 8.1 What exists (this branch reads it, never changes its shape)
- **Catalog**, through the accessors in `catalog.ts`: curricula, modules, `lessonIds`, `status`, `taskCount`, `thumbnail`, memberships.
- **Module manifests**, `data/modules/*.json`: order, title, `concept`, `summary`, `objectives`, `status`, `projectId`, placeholders.
- **Track overlays**: `ai-studio.json` and `coding-fundamentals.json`, hand-imported (`tracks/index.ts:2-7`).
- **Local store**, per token:
  - `projects[...]`: `completedAt`, `completedTaskIds`, `currentTaskId`, `totalElapsedMs`, `wonTaskIds`, `celebratedCompletionAt` and the hatch ledger;
  - `profile`: `theme`, `avatarId`, `handle`, `xp`, `concepts`. The profile is browser-only (`store.ts:2304-2313`).
- **Server:**
  - `student_progress`, plus summaries via `/api/play/progress/all` (`play.routes.ts:143-150`);
  - `/hello`: `grade`, `projectId`, `unlocked`, `members`, `teacher` (`:107-125`);
  - `classes`: `module_id`, `unlocked_projects`, `archived_at`, `type`;
  - `students`: `grade`, `deleted_at`, `token_hash`;
  - the public-read bucket `class-lab`.
- **Missing today:**
  - stars, skills, or any lesson length other than 45;
  - room progress for any lesson except the active one (`rooms.routes.ts:242`);
  - `module_id` in `GET /api/rooms` (`:59`);
  - any portfolio table.

### 8.2 NEW client data (WP2, all checked by `pnpm validate:lessons`)
- **`client/src/data/modules/schema.ts`**, the Zod `ModuleManifestSchema`, parsed by a pure `parseManifest(json)` that both the glob file and the tests call (E9):
  - adds `skills?: {text, lesson}[]`: at most 6, no emoji or em-dash;
  - adds `lessons[].kind?: "project"`;
  - adds `finalPiece?: {kind: PieceKind, title, fixStep, output?}`;
  - removes `wing`.
- **Overlays** are loaded through a glob keyed by each file's `curriculumId`.
  - `TrackSchema.ships` is refined to reject emoji, em-dashes and markdown.
  - A new Grades 6-8 overlay takes its `ships` lines from `docs/ai-studio/g6-8/DESIGN.md:13-14`, with the bold stripped.
  - The Grades 1-2 overlay gains `teach-the-machine`, with no `ships` until one is written (D30).
- **New `scripts/lesson-consistency-check.mjs` rules.** This script is already part of `validate:lessons`.
  - C2: manifest `open` rows match the catalog `lessonIds` in the same order, in both directions.
  - C3: `skills[].lesson` names an existing row.
  - C4: `finalPiece.fixStep` is a task id in the final lesson.
  - C5: when the manifest's last lesson is `open`, it equals the catalog's last `lessonId`.

  Today the script compares titles only (`:174-200`).
- **Content edits** come from the content tasks in §10.7.

### 8.3 NEW server data: drafts only on this branch, `docs/portfolio/drafts/022_portfolio.sql` (WP4c)
The migration is expand-only, with RLS on and **no policies**. Its functions are granted to `service_role` only (the `021:117-118` pattern), and a written rollback sits at the bottom. Columns still marked OPEN are drafted as commented alternatives, never as defaults (S17).

| Table / object | Columns and constraints |
|---|---|
| `portfolio_walls` | `id`, `student_id` unique (FK restrict, OPEN D24), `class_id`, `wall_name` (check, nullable; partial unique `(class_id, wall_name)`), `avatar_id` smallint 0-8, `theme` in (light, dark, vibe), `share_intent` bool default false, `created_at`, `updated_at` |
| `portfolio_links` | `link_id` pk (base58 check), `wall_id`, `created_at`, `retired_at`, `retired_reason` in (rotated, consent_withdrawn, report_grown_up, archived, deleted); partial unique `(wall_id) where retired_at is null` |
| `portfolio_consents` | `id`, `wall_id`, `student_id`, `class_id`, `decision` in (yes, no), `slip_version` not null, `scope` smallint default 1, `recorded_by` not null (from `req.userId`), `recorded_at`, `expires_at` (OPEN D21: recorded_at + 12 months), `revoked_at`, `revoked_by` (nullable), `revoked_reason` in (withdrawn, report_grown_up, archived, deleted, scope_changed); partial unique `(wall_id) where revoked_at is null` |
| `portfolio_tries` | pk `(student_id, module_id, try_no)`, `try_no` 1-3, `created_at` |
| `portfolio_submissions` | `id`, `student_id`, `class_id`, `module_id`, `project_id`, `try_no`, `revision`, `caption` (char_length 1-140), `frozen` jsonb, `frozen_sha256`, `status` in (submitted, sent_back, approved, superseded, taken_down), `return_note` (500; required when sent_back), `wall_note` (140), `take_down_reason`, `take_down_note`, `hidden_fields` text[], `checked_no_personal_details_by`/`_at` (required when approved), `submitted_at`, `reviewed_at`, `reviewed_by`; partial unique on `submitted` and on `approved` per `(student_id, module_id)`; index `(class_id, status, submitted_at desc)` |
| `portfolio_reports` | `id`, `wall_id`, `module_id` (nullable), `reason` in (personal_info, unkind, not_theirs, grown_up_stop, other), `note` (300), `ip_hash` (sha256 of ip + salt), `status` in (open, restored, taken_down), `resolved_by`, `resolved_at`, `created_at` |
| Bucket `portfolio-frozen` | `public = false`, no `storage.objects` policies; paths `<submissionId>/original.pdf` |
| Functions | `portfolio_submit`, `portfolio_review`, `portfolio_take_down`, `portfolio_record_consent`, `portfolio_withdraw`, `portfolio_rotate_link`, `portfolio_resolve_report` |
| `AuditAction` additions (`audit.ts:10-19`) | `portfolio.submit`, `portfolio.review.approve`, `portfolio.review.send_back`, `portfolio.take_down`, `portfolio.consent.record`, `portfolio.consent.withdraw`, `portfolio.wall.private`, `portfolio.link.rotate`, `portfolio.report.resolve`, `portfolio.admin.wall_private`. Consent and admin actions use an awaited insert |

**One name per concept.** Use the left-hand name everywhere: types, SQL, the mock and copy.

| Use | Not |
|---|---|
| `wall_name` | `handle`, `display_name` |
| `share_intent` | `sharing_on`, `child_wants_public`, `visibility` |
| `link_id` | `slug` |
| `return_note` / `wall_note` | `teacher_note` |
| `checks.noPersonalDetails` | `checked`, `checks.noOtherPeople` |

**`docs/portfolio/drafts/API.md`** (WP4c), built later in WP8:

| Route group | Routes | Rules |
|---|---|---|
| `/api/play/portfolio/*` | GET wall, PUT wall (name / look / intent), GET preview/:moduleId, POST submit, POST resend/:id | `requireStudent`, identity from `req.student` |
| `/api/rooms/:id/portfolio/*` | GET queue, POST review/:id, POST take-down/:id, GET walls, POST consents (batch, password-recency check, inferred), POST withdraw/:studentId, POST private/:studentId, POST rotate/:studentId, POST reports/:id/resolve, GET preview/:studentId | `ownedActiveRoom` + `teacher_id` |
| `GET /api/rooms` summary | per-room `portfolio: {toCheck, asking, reported}` | |
| `/api/public/*` | GET wall/:linkId, GET piece/:linkId/:moduleId, POST report | own router, per §6 rows 12-17 |
| `/api/admin/portfolio/walls/:linkId/private` | — | `isAdminEmail`, awaited audit |
| ESM | — | the `.js` import rule (`scripts/check-api-esm-imports.mjs`) applies to every file |

### 8.4 What stays stubbed locally, and how it is fenced
The stubs are the `localAdapter`, which holds all portfolio state, and the DEV public-mock reader for the public shell. Eight fences keep them out of production:
1. The adapter is reached **only** through `if (import.meta.env.DEV) await import("./localAdapter")`. There is no static import: a static import with module-scope state is exactly how devRoomsMock's seed leaked into the production chunk.
2. The sentinel `__CL_DEV_PORTFOLIO_MOCK__` is a **live** string (the DEV ribbon's data attribute), so its presence means the code survived. `check-dist-no-mocks.mjs` greps `.js`, `.css`, `.html` and `.map` in CI from PR-0.
3. In production builds the `httpAdapter`'s reads return empty, and its writes throw `PortfolioUnavailable`.
4. The DEV ribbon shows on every mock-backed screen.
5. There are no `/p/*` routes in the app, and the public shell is not a build input until PR-7. The dist check fails if `dist/public-wall.html` exists, and asserts that `dist/index.html` exists.
6. No server code and no applied migration live on this branch. The SQL lives in `docs/portfolio/drafts/`, never in `api/migrations/`.
7. `portfolioEnabled()` is false in production builds, which hides chips, counters, tabs, the badge and the C1 CTA.
8. `check-portfolio-imports.mjs` and `check-public-shell.mjs` run.

The mock persists under `classlab_portfolio_mock_state` (DEV only, with a "Reset mock" button on the ribbon). Opt out with `classlab_portfolio_mock=off`.

---

## 9. Contracts between the two sessions (frozen before parallel work)

**Freeze protocol**
- The signatures below are written verbatim:
  - by layout in WP0 (§9.1, §9.2);
  - by portfolio in WP4a (§9.3, §9.4).
- After those two commits, any change needs a SYNC entry acked by the other session before either side uses it.
- Tested modules never import a file that calls `import.meta.glob`, nor `@/store` or `@/lib/api` at runtime; `import type` is fine.

### 9.1 `client/src/lib/modules.ts` (layout; pure)

```ts
export type PieceKind = "hatch-exhibit" | "sheet" | "maze-run" | "doodle-exhibit";
export type FinalPieceSpec = { kind: PieceKind; title: string; fixStep: string; output?: string };
export type FinalLesson =
  | { status: "ready"; moduleId: string; projectId: string; n: number; title: string; piece: FinalPieceSpec }
  | { status: "coming"; moduleId: string; projectId: string | null; n: number; title: string;
      reason: "placeholder" | "not-published" | "missing-file" | "not-last-in-catalog" | "no-piece-spec" };
/** The manifest's LAST lesson. "ready" only if: manifest status "open", getLesson(projectId) exists,
 *  catalog status "published", projectId is the last of the catalog module's lessonIds, and
 *  manifest.finalPiece is set. Never reads catalog lessonIds alone (that would offer Send on tiny-l9-synthesis). */
export function finalLessonOfManifest(manifest: ModuleManifest): FinalLesson;
/** The lesson's audience==="paid" membership. Never memberships[0] (tiny-l1-signal's is the demo coding-taster). */
export function paidModuleOf(projectId: string): string | null;
export type Voice = "young" | "middle" | "older";
export type StudentScope = {
  curriculumId: string | null; band: "1-2" | "3-5" | "6-8" | null; voice: Voice;
  /** Ordered; every entry holds >= 1 open lesson (D12). */
  modules: string[];
  /** In unlocked[] AND catalog "published" AND has a paid membership. Unknown ids are dropped silently. */
  isOpen(projectId: string): boolean;
};
/** Curriculum: paid curriculum of activeProjectId if open; else of the LAST open entry of unlocked[]
 *  (append order, rooms.routes.ts:373,401); else gradeToBand(grade) (D5); else null.
 *  Order: the resolved curriculum's moduleIds first, then other modules in catalog order. */
export function studentScope(i: { grade: number | null; activeProjectId: string | null; unlocked: readonly string[] }): StudentScope;
/** total = catalog lessonIds filtered by isStudentVisible (9/9/9/10/10 today); done = those isDone. One denominator everywhere. */
export function moduleCounts(moduleId: string, isDone: (projectId: string) => boolean): { done: number; total: number; published: string[] };
export type LessonState = "done" | "inprogress" | "next" | "todo" | "locked" | "coming" | "ready" | "teacher-preview";
export function moduleView(manifest: ModuleManifest, o:
  | { audience: "student"; scope: StudentScope; progress: (projectId: string) => LessonProgress }
  | { audience: "teacher" }): ModuleView;
export type RoomLessonGroup = { moduleId: string; title: string; gradeBand: string;
  lessons: { n: number; title: string; projectId: string | null; selectable: boolean; status: "active" | "opened" | "not-opened" | "not-for-students" }[] };
export function roomLessonGroups(room: { projectId: string; unlocked: string[]; modules: string[] }, grades: (number | null)[]): RoomLessonGroup[];
```

`client/src/lib/moduleData.ts` (layout) holds the browser bindings over `MODULE_MANIFESTS`. Tests never import it.

```ts
export function finalLessonOf(moduleId: string): FinalLesson | null;   // null: unknown module or no manifest
export function finalModuleOf(projectId: string): string | null;       // module whose READY final is projectId
export function isFinalLesson(projectId: string): boolean;             // finalModuleOf(projectId) !== null
```

**Expected values on today's data.** These are WP0 test cases.

| Module | `finalLessonOf` |
|---|---|
| coding-fundamentals | `coming`, `tiny-l10-capstone`, `placeholder` |
| teach-the-machine | `coming`, `doodle-l10-expo`, `placeholder` |
| how-ai-works | `ready`, `blip-l9-drop-day`, `hatch-exhibit`, fixStep `my-exhibit` (`no-piece-spec` until CT-5 lands) |
| build-an-ai-agent | `ready`, `agent-l10-handover`, `sheet`, `finish-card` |
| ai-inside-your-product | `ready`, `m8-l10-ship-day`, `sheet`, `print-sheet` |

Also: `isFinalLesson("tiny-l9-synthesis") === false`, and `studentScope({grade: 2, activeProjectId: "tiny-l1-signal", unlocked: ["tiny-l1-signal"]}).modules` equals `["coding-fundamentals"]`.

### 9.2 Progress (layout)

```ts
// client/src/lib/studentProgress.ts (pure)
export type ServerRow = { project_id: string; current_task_id: string | null; completed_task_ids: string[];
  total_elapsed_ms: number; completed_at: string | null; updated_at: string };            // = PlayProgressSummary (api.ts:676-683)
export type LessonProgress = { started: boolean; done: boolean; stepsDone: number; taskCount: number; step: number; lastTouch: number };
/** VERBATIM LandingPage rules: started per LandingPage.tsx:387-402 (startedAt ignored); done = completedAt OR completed_at (:403-405);
 *  stepsDone = min(max(local, server), taskCount) (:526-541); step = min(stepsDone + 1, taskCount);
 *  lastTouch = max(local touch, Date.parse(updated_at)). The done-by-count rule at modules.ts:90 is dropped. */
export function mergeLessonProgress(local: ProjectStateLocal | undefined, server: ServerRow | undefined, taskCount: number): LessonProgress;
/** In progress AND open, newest lastTouch; else the first open, not-done lesson in curriculum order. */
export function pickCurrent(ids: string[], p: (id: string) => LessonProgress, isOpen: (id: string) => boolean): string | null;

// client/src/hooks/useStudentProgress.ts  (WP0: fixture-backed stub with this exact signature; WP2: real)
export type StudentProgress = { status: "loading" | "ready" | "offline";
  of(projectId: string): LessonProgress; isDone(projectId: string): boolean; refresh(): Promise<void> };
export function useStudentProgress(): StudentProgress;
// client/src/hooks/useStudentInfo.ts (WP2; extracted from LandingPage.tsx:287-311)
export function useStudentInfo(): { info: StudentInfo | null; status: "cached" | "fresh" | "offline"; refresh(): Promise<void> };
```

### 9.3 Portfolio port: `client/src/lib/portfolio/types.ts`, `state.ts`, `wallLink.ts`, `index.ts` (portfolio writes; layout reviews)

```ts
export type WallTheme = "light" | "dark" | "vibe";
export type WallLook = { theme: WallTheme; avatarId: 0 | 1 | 2 | 3 | 4 | 5 | 6 | 7 | 8 | null };
export type WallLinkId = string & { readonly __brand: "WallLinkId" };
export type Consent = "none" | "yes" | "no" | "withdrawn";
export type WallState = "private" | "asking" | "ready" | "public" | "declined";      // derived, never stored; "declined" renders as private to the child
export type SubStatus = "submitted" | "sent_back" | "approved" | "superseded" | "taken_down";
export type TakeDownReason = "personal_detail" | "not_finished" | "grown_up_asked" | "other";
export type ReportReason = "personal_info" | "unkind" | "not_theirs" | "grown_up_stop" | "other";

type FrozenBase = { v: 1; moduleId: string; lessonId: string; title: string; lessonTitle: string; frozenAt: string; stats?: string[] };
export type HatchExhibitPiece = FrozenBase & { kind: "hatch-exhibit"; contentRevision?: string;
  classes: { id: string; label: string; emoji: string }[];                        // snapshotted; never read from today's JSON at render
  exhibit: { version: string; matched: number; tested: number; tray: string; watchOuts: string[]; visitor: string;
             repairCheck: string | null; decision: string; observation: string; explanation: string };   // strings capped at 200
  grid: { rows: string[]; cols: string[]; counts: Record<string, number>; unclear: number } | null;       // counts only, no pixels
  ownCards?: { b64: string; label: string }[] };                                    // <= 12, the child's own teaching cards (§6 row 8)
export type SheetPiece = FrozenBase & { kind: "sheet";
  fields: { label: string; value: string; hidden?: "rule" | "teacher" }[] };        // the public projection replaces hidden values
export type FrozenPiece = HatchExhibitPiece | SheetPiece;                           // maze-run / doodle-exhibit have no freezer in v1

export interface Submission { id: string; moduleId: string; projectId: string; tryNo: 1 | 2 | 3; revision: number;
  caption: string; frozen: FrozenPiece; frozenSha: string; status: SubStatus;
  returnNote: string | null; wallNote: string | null; takeDown: { reason: TakeDownReason; note: string | null } | null;
  hiddenFields: string[]; submittedAt: string; reviewedAt: string | null }
export interface ModuleRecord { triesUsed: 0 | 1 | 2 | 3; latest: Submission | null; live: Submission | null }
export interface MyWall { wallName: string | null; linkId: WallLinkId | null; look: WallLook | null;
  shareIntent: boolean; consent: Consent; state: WallState; modules: Record<string, ModuleRecord> }  // client composes cards from studentScope().modules
export interface QueueItem { submission: Submission; studentId: string; studentName: string; grade: number | null;
  wallName: string | null; wallState: WallState; look: WallLook | null; live: Submission | null; earlier: Submission[]; originalUrl: string | null }
export interface RoomWall { studentId: string; studentName: string; grade: number | null; wallName: string | null;
  linkId: WallLinkId | null; shareIntent: boolean; consent: Consent; consentExpiresAt: string | null; state: WallState;
  livePieces: number; openReports: { id: string; reason: ReportReason; moduleId: string | null }[]; needsLinkCard: boolean }
export type ReviewAction =
  | { action: "approve"; wallNote?: string; hiddenFields?: string[]; checks: { noPersonalDetails: true }; frozenSha: string }
  | { action: "send_back"; returnNote: string; frozenSha: string };
export type Refusal = { refused: "not_finished" | "not_saved_yet" | "missing_rows" | "stale_exhibit" | "no_wall_copy" | "caption"; message: string };
export type Unavailable = { unavailable: true };
export class PortfolioUnavailable extends Error {}
export class PortfolioError extends Error {
  constructor(public code: "name_taken_in_class" | "no_tries_left" | "pending_exists" | "stale_preview" | "class_ended" | "not_allowed", m?: string) { super(m); } }

export interface PortfolioPort {
  // child: identity from the play token only
  getMyWall(): Promise<MyWall>;
  chooseWallName(name: string): Promise<MyWall>;
  setShareIntent(on: boolean, look: WallLook): Promise<MyWall>;
  syncWallLook(look: WallLook): Promise<void>;
  previewPiece(moduleId: string): Promise<FrozenPiece | Refusal>;
  submit(i: { moduleId: string; caption: string; newTry?: boolean }): Promise<Submission | Refusal>;   // replaces startTry
  resend(submissionId: string, caption?: string): Promise<Submission | Refusal>;                        // same try, revision + 1
  // teacher: ownedActiveRoom + teacher_id
  listRoomQueue(roomId: string): Promise<QueueItem[]>;
  review(roomId: string, submissionId: string, a: ReviewAction): Promise<Submission>;
  takeDown(roomId: string, submissionId: string, r: { reason: TakeDownReason; note?: string }): Promise<Submission>;
  listRoomWalls(roomId: string): Promise<RoomWall[]>;                                    // creates missing wall rows and links
  recordParentAnswers(roomId: string, answers: { studentId: string; answer: "yes" | "no" }[], meta: { slipVersion: string }): Promise<RoomWall[]>;
  withdrawConsent(roomId: string, studentId: string): Promise<RoomWall>;
  makeWallPrivate(roomId: string, studentId: string): Promise<RoomWall>;                // intent only
  rotateLink(roomId: string, studentId: string): Promise<RoomWall>;
  resolveReport(roomId: string, reportId: string, action: "restore" | "take_down"): Promise<RoomWall>;
  getRoomWallPreview(roomId: string, studentId: string): Promise<PublicWall | Unavailable>;
  summarizeRooms(): Promise<Record<string, { toCheck: number; asking: number; reported: number }>>;
}
// No favourite and no teacher's pick in v1 (D16); adding them later is additive.

// state.ts (pure; the ONLY source of chip, rail, band and wall states)
export type FinalPieceState = "coming_soon" | "finish_lesson" | "ready" | "with_teacher" | "note" | "taken_down" | "on_wall";
export function finalPieceState(final: FinalLesson | null, rec: ModuleRecord | undefined, finalDone: boolean):
  { state: FinalPieceState; canStartNewTry: boolean; triesLeft: number };
// wallLink.ts
export const WALL_LINK_ID_RE = /^[1-9A-HJ-NP-Za-km-z]{12}$/;
export function wallUrl(id: WallLinkId): string;     // `${location.origin}/p/${id}`; throws unless WALL_LINK_ID_RE matches
// index.ts
export function portfolioEnabled(): boolean;          // DEV: mock not opted out. Prod: false until PR-6, then the server's PORTFOLIO_ENABLED (via /hello and GET /api/rooms)
export function pickAdapter(env: { dev: boolean; optOut: boolean }): "local" | "http";   // pure, tested
export function getPortfolio(): Promise<PortfolioPort>;
// localAdapter.ts: dependencies are injected by index.ts, so it runs under node:test
export function createLocalAdapter(deps: { snapshot(moduleId: string): Promise<FrozenPiece | Refusal>;
  flushSaves(moduleId: string): Promise<void>; now(): number; storage: Storage | null }): PortfolioPort;
export function useTeacherWaitingTotal(): number;     // 0 when !portfolioEnabled()
```

The public client lives in `client/src/public/publicClient.ts`. It never imports store, api, studentSession or Supabase.

```ts
export type PublicPiece = { moduleId: string; moduleTitle: string; pieceTitle: string; kind: PieceKind;
  caption: string; madeIn: string /* "YYYY-MM" */; wallNote: string | null; frozen: FrozenPiece /* public projection */ };
export type PublicWall = { wallName: string; avatarId: number | null; theme: WallTheme | null; pieces: PublicPiece[] };
// Excluded (asserted by the mapper test): names, grade, class/teacher/school, ids, try/revision, statuses, notes other than
// wallNote, consent state, exact timestamps.
export interface PublicWallClient {
  getWall(linkId: string): Promise<PublicWall | Unavailable>;
  getPiece(linkId: string, moduleId: string): Promise<PublicPiece | Unavailable>;
  report(r: { linkId: string; moduleId?: string; reason: ReportReason; note?: string }): Promise<{ ok: true }>;
}
```

### 9.4 Renderer props (portfolio; no store, catalog or network imports)

```ts
// components/portfolio/pieces/PieceView.tsx: one component for My wall, review, previews and the public pages (W10)
export type PieceAudience = "child" | "teacher" | "public";
export interface PieceViewProps { piece: FrozenPiece; audience: PieceAudience;
  hiddenFields?: string[]; onToggleHide?(label: string): void }   // toggles only for audience "teacher"
// components/portfolio/wall/WallView.tsx
export interface WallViewProps { wall: PublicWall; mode: "public" | "preview"; banner?: string; pieceHref(moduleId: string): string }
// components/portfolio/WallQr.tsx
export interface WallQrProps { linkId: WallLinkId }               // asserts the URL contains "/p/" and not "/play/"
// components/portfolio/teacher/ParentSlip.tsx and LinkCard.tsx (explicit picks, never RoomDetailStudent)
export interface ParentSlipProps { firstName: string; roomName: string; version: string }
export interface LinkCardProps { wallName: string; linkId: WallLinkId; cutOffFirstName: string }
```

### 9.5 Theme tokens (layout; the names are frozen, WP1 changes only their values)
- **Root:** `.sd-root`, with an optional `data-voice="young|middle|older"`. A scoped frame is `<div data-theme={t} className="sd-root">`.
- **Surfaces:** `--page-bg`, `--glass`, `--glass-strong`, `--glass-dim`, `--subtle`, `--subtle-hover`, `--hairline`
- **Text:** `--text-display`, `--text-strong`, `--text-body`, `--text-muted`, `--text-dim`, `--text-on-accent`
- **State:**
  - `--pink` (you are here), `--amber` (up next, with my teacher), `--green` (done, on my wall), `--purple` (concept);
  - `--tint-current`, `--tint-next`, `--tint-done`, `--tint-concept`, `--tint-locked`;
  - `--border-current`, `--border-next`, `--border-done`.
- **Gradients and elevation:** `--grad-cta`, `--grad-progress`, `--grad-progress-done`, `--shadow-card`, `--shadow-panel`, `--shadow-band`, `--shadow-cta`, `--glow-current`
- **Shape and type:** `--r-badge` through `--r-pill`, `--fs-page-title` through `--fs-pill`, `--rail-w`, `--content-max`
- **DashboardKit API:** `Pill`, `NumBadge`, `Bar({pct, green?, label?, valueText?})`, `Ring`, `Btn`, `LockIcon`. `stateLabel("done", {module: true})` changes from "Shipped" to "Finished" (`DashboardKit.tsx:16`).

---

## 10. Work split

### 10.1 Branch, commits and shared files
- **One shared branch**, `agent/student-home-portfolio`, as the relayed message assumes ("tell you when the layout chat should pull").
  - Run `git pull --rebase` before every push, and keep commits small.
  - Every commit belongs to exactly one production slice and says so in its subject (`[PR-4] …`), so each production PR can be cut from production by cherry-pick.
- **Never push the production branch.** CLAUDE.md §3's pre-push hook is absent in this checkout. WP0 adds `scripts/install-hooks.mjs`, which writes `.git/hooks/pre-push` refusing `claude/relaxed-galileo-vspgn` and `main`. Both sessions run it and paste `ls -l .git/hooks/pre-push` into SYNC (E28).
- **Gates before every push:** `pnpm typecheck`, `pnpm build`, `pnpm validate:lessons` and `pnpm test:client`. Once PR-0 is on the branch, add `node scripts/check-dist-no-mocks.mjs`. Paste the output.
- **Tests use `node:test` + tsx.** There is no Vitest anywhere (E29).

| Shared file | Owner | The other session |
|---|---|---|
| `client/src/App.tsx` | layout | Portfolio sends route lines via SYNC: `/portfolio` → `pages/portfolio/PortfolioRoute.tsx`, and `/rooms/:id/walls/:studentId`. Layout adds them |
| `client/src/components/TopNav.tsx` | layout (WP1 colours; WP3 items) | portfolio supplies `useTeacherWaitingTotal` |
| `client/src/pages/RoomDetailPage.tsx` | layout until WP3b's extraction lands (`:638-825` moved out, `:18` import gone, `:364` badge, header info line); then portfolio owns one tab hunk between `:188` and `:190` | — |
| `client/src/pages/RoomsListPage.tsx` | portfolio (ClassroomCard) | layout supplies `paidModuleOf` |
| `client/src/components/profile/ProjectCompletionCelebration.tsx` | portfolio | layout supplies `moduleCounts` and `isFinalLesson` |
| `client/src/lib/devRoomsMock.ts` | layout (WP0) | portfolio requests seed changes via SYNC |
| `package.json` | layout (the PR-0 glob, once) | nobody edits it after that |
| `client/package.json` | portfolio (the QR dependency, exact version, WP5) | announced in SYNC |
| `.github/workflows/ci.yml` | layout (PR-0) | — |
| `scripts/check-dist-no-mocks.mjs` | layout | portfolio adds its sentinel line with a SYNC note |
| `client/src/index.css`, `client/src/styles/*`, `client/src/main.tsx` | layout | — |
| `client/src/data/modules/*.json`, `data/tracks/*` | layout | portfolio requests `finalPiece` values via SYNC |
| `agent-l10-handover.json`, `m8-l10-ship-day.json` | portfolio (CT-4) | — |
| `docs/portfolio/DECISIONS.md` | portfolio (single writer, P-19 onward) | layout supplies the wording of its own entries in SYNC |
| `client/vite.config.ts`, `vercel.json` | portfolio, in PR-7 only | announced |
| `client/src/store.ts`, `client/src/lib/api.ts` | nobody | portfolio wrappers live in `lib/portfolio/` |
| this SPEC | both | changes only through a SYNC entry plus an ack |

### 10.2 WP0 deliverables, first (layout)
1. `scripts/install-hooks.mjs`, run in both checkouts.
2. **PR-0 infrastructure:**
   - `package.json:29` `test:client` becomes one glob: `TSX_TSCONFIG_PATH=../client/tsconfig.json node --import tsx --test "../client/src/**/*.test.ts"`. Paste the before and after counts.
   - `scripts/check-dist-no-mocks.mjs`, with `--self-test`. It greps every dist file for the sentinels and backstop literals (`"Ishaan · 1:1"`, `firstTryRate`), fails if `public-wall.html` exists, and asserts that `index.html` exists. If the `.map` grep flags a file whose code is absent from the `.js`, record the output and narrow the check; never silence it.
   - The devRoomsMock **lazy seed**: the seed moves into `function seed()`, called from inside `devRooms` (`rooms ??= seed()`), with `__CL_DEV_ROOMS_MOCK__` inside it. The fix must be proved by building and pasting the check's output, failing before the change and passing after.
   - One `ci.yml` step after `pnpm build` (`ci.yml:32-33`).
3. **Harness**, `scripts/lib/check-harness.mjs`:
   - Root `.env.check`, committed, holding only dummies: `VITE_SUPABASE_URL=http://127.0.0.1:9`, `VITE_SUPABASE_ANON_KEY=check-not-a-key`, `SERVER_PORT=9`. The `envDir` is the repo root (`vite.config.ts:6,10`), so a `client/.env.check` would never load.
   - It spawns Vite with an env that has every `VITE_*` scrubbed, and fails if root `.env` or `.env.local` defines a `VITE_*` key that `.env.check` lacks, or if `.env.check.local` exists.
   - After boot it fetches `/src/lib/supabase.ts` and asserts `127.0.0.1:9` is in it.
   - Blocked hosts are fulfilled with **204 and an empty body**, not aborted and not 503 (E12). The console filter ignores "Failed to load resource" only for blocked URLs. A self-test boots a blank page with one blocked call and asserts 0 failures.
   - `--prod` builds with `vite build --mode check` into the OS temp dir, runs the dist check on it, then runs `vite preview`.
   - Also: `--widths`, and the `asStudent(page, fixture)` and `asTeacher(page)` helpers.
   - `/api/play/**` is served from fixtures; rooms come from devRoomsMock.
4. **Fixtures and mock rooms:**
   - `/hello` for:
     - paid g1, a Coding Fundamentals room with L1-L3 open;
     - paid g4, How AI Works;
     - paid g7, agent and m8;
     - K in a Grades 1-2 room;
     - a null grade with only L1;
     - g4 in a Grades 1-2 room;
     - an unknown id in `unlocked`;
     - demo;
     - 401, 500 and an aborted request.
   - `progress/all`: server-only completion, the 13-of-12 clamp, local-only.
   - Two new devRoomsMock rooms, "Grade 4 · How AI Works" (4 students) and "Mixed 1:1s" (Grade 4 + Grade 7), with ids matching the fixtures. These move from WP6 to WP0 because WP3b needs them first.
5. **Contracts:** §9.1 implemented and tested with static JSON imports; `lib/moduleData.ts`; the §9.2 types; `useStudentProgress` as a fixture-backed stub; and `scripts/check-portfolio-imports.mjs`'s skeleton, which the portfolio session extends.
6. **Acceptance:**
   - all gates green, with output pasted;
   - a blank check passes on port 5180 in dev and in `--prod`;
   - the §9.1 expected-value table passes;
   - the dist check's before and after output is pasted;
   - both hooks are installed.

### 10.3 Packages

| WP | Owner | Owns (files) | Acceptance | Needs | Ships in |
|---|---|---|---|---|---|
| **WP0** Foundation | layout | §10.2 | §10.2 | SPEC acked | PR-0 (infra); the rest goes with PR-2/PR-4 |
| **WP4a** Contract + docs re-issue (docs and types only, the first portfolio commit) | portfolio | `lib/portfolio/{types,state,wallLink}.ts`; PLAN.md §4/§6 marked superseded by this SPEC; SYNC.md fixes (`:51` path, `:133`, `:172`, `:247-249`, `:265-267`); DECISIONS.md P-19+ (D1-D10, then D11+ as answered, plus the layout-supplied entries) | layout ack in SYNC; `state.ts` unit tests cover every FinalPieceState transition; typecheck green | SPEC acked | PR-5 |
| **WP1** Theme + chrome | layout | `styles/studio-tokens.css`, `styles/studio-kit.css` (NEW); `studioDashboard.css`; `main.tsx` (one import); `index.css` (selector widening + `:20-23` comment); `DashboardKit.tsx` (`valueText`, the CSS import, "Finished"); `SettingsModal.tsx:198`; `TopNav.tsx` colours only (`:76-77`, `:257-258`, `:320`); `RoomDetailPage.tsx:364` badge | `check-theme.mjs --port 5181`: 3 themes × 3 densities; computed `--page-bg` differs per theme; the contrast matrix passes; no literal hex below the token block; a frame `data-theme` inside another theme resolves `--ctp-base` to the frame's value for all 9 pairs; screenshots saved | WP0 | PR-1 |
| **WP2** Student data core | layout | `lib/studentProgress.ts` + test (old LandingPage closures kept as a frozen oracle); `hooks/useStudentProgress.ts`, `hooks/useStudentInfo.ts`; `lib/modules.ts` view model (`moduleView` states, `unlockAfter` and student `classesLabel` removed, `moduleCounts` everywhere, featured selection, pictograph helper); `data/modules/schema.ts` + `index.ts`; manifests (CT-1, CT-2, CT-5); `data/tracks/*` (glob, refine, new G6-8 overlay); `lesson-consistency-check.mjs` C2-C5; `LandingPage.tsx`: commit 1 calls the extracted functions (no behaviour change), commit 3 deletes the dead paid code and narrows `mode` to demo or teacher | parity oracle on the fixtures; the `/projects` DOM for the demo and teacher fixtures is identical before and after commit 1; `moduleCounts` gives 9/9/9/10/10; `validate:lessons` passes with the new rules; a test asserts no emoji in rendered `.sd` text except the waving hand | WP0 | PR-2 (commit 1); PR-4 (the rest) |
| **WP3b** Teacher lesson picker (D1 prerequisite) | layout | `components/rooms/LessonSelector.tsx` (moved unchanged in commit 1, generalised in commit 2, with an optional `counts` prop); `RoomDetailPage.tsx` (remove the block and the `:18` import; header info line); `roomLessonGroups` | `check-teacher-picker.mjs --port 5185`: the G4 How AI Works room lists `blip-l1..l9` as selectable, with doodle-l10 and tiny-l10 disabled; the mixed room shows grouped modules with grade tags; picking calls `apiSetRoomLesson`; no "Completed" badge; `counts` renders "12 of 14 finished" | WP0 | PR-3 |
| **WP3** Student home, module page, routes, nav | layout | `pages/StudentHomePage.tsx` (NEW), `ModulePage.tsx` (rewrite), `ModulesHomePage.tsx` (teacher fixes), `App.tsx` (all routes), `TopNav.tsx` (all items, active states, badge), `ProjectWorkspacePage.tsx` (`:2490` exit; `?step=` applied after `loadProject` settles so the server merge cannot overwrite it; the `:211-221` comment), `lib/grade.ts:33-36` (D5 + test), `lib/lessonArt.ts`; retire `dashboard-check.mjs` and `preview-dashboard.tsx` (PLAN.md:257) | `check-student-home.mjs --port 5182` and `check-module-page.mjs --port 5186`, covering: every fixture; voice assertions (header word count, no counters for the young voice); exactly one gradient CTA; locked rows have no href and contain no "Teacher preview"; back links; exits from a teach-final and a codeLab-final land on `/home` with the same `data-theme`; paid `/projects` → `/home`; demo `/home` → `/projects`; teacher `/modules` shows 5 modules and 0 placeholders. In `--prod`: no chip, no wall counter, no ribbon | WP0, WP2, WP3b; WP4a types (the chip uses the local adapter in DEV) | PR-4 |
| **WP4b** Data layer | portfolio | `lib/portfolio/{localAdapter,httpAdapter,index,wordlists,text,slip}.ts`, `freeze/{hatchExhibit,sheet}.ts` (relative imports only, like `blipCarry.ts:28-29`), `textVectors.json`, tests; extends `check-portfolio-imports.mjs`; adds its sentinel line to the dist check | node:test: tries, one pending and one live, supersede, take-down → unavailable, the consent and WallState matrix, link-rotation rules, `name_taken_in_class`, report hide with the caps exhausted, archived/deleted/orphan, caption vectors, freezer filters (no partner pixels), 10,000 ids pass `wallUrl`, the adapter never calls `setState` or `saveProject`; a build with no sentinel in `dist` | WP4a | PR-5 |
| **WP4c** Drafts | portfolio | `docs/portfolio/drafts/022_portfolio.sql`, `drafts/API.md`, `docs/portfolio/ADR-portfolio-data-model.md`, `docs/portfolio/consent-slip.md` | the SQL parses (lint only, no DB); every open column is drafted as a commented alternative; rollback written | **D18-D26 answered** (S17) | docs |
| **WP5** Child screens + renderers | portfolio | `pages/portfolio/{MyWallPage,PortfolioRoute}.tsx` (NEW); `PortfolioPage.tsx` (demo list and pre-switch-on paid list: no `$`, local plus `/api/play/progress/all`, "Finished {date}"); `components/portfolio/{wall,submit,pieces}/*`, `WallView`, `WallQr`; `ProjectCompletionCelebration.tsx`; `client/package.json` (QR) | `check-portfolio-child.mjs --port 5183`, dev and `--prod`: submit → with teacher → mock approve → C-Yes → on wall; send back → C-Note → fix → resend; a new try only from on_wall; "No new tries left" at 3; no `$`; no "stars"; the ribbon is visible; G1-2 fixture → no Portfolio nav and `/portfolio` → `/home`; a demo fixture finishing candy-shop-combos sees its card. In `--prod`: no chip, the CTA hidden, "isn't switched on yet" as a fallback only | WP0, WP1 names, WP2 hook (stub until it lands), WP4b | PR-5 |
| **WP6** Teacher tabs + public shell | portfolio | `components/portfolio/teacher/*` (RoomTabs, WorkToCheckTab, WallsTab, ParentSlip, LinkCard, SlipsReturnedDialog); `pages/portfolio/TeacherWallPreviewPage.tsx`; the RoomDetailPage tab hunk (after WP3b); ClassroomCard pill slot; `client/public-wall.html` + `client/src/public/*` (dev-only entry); `scripts/check-public-shell.mjs` | `check-portfolio-teacher-public.mjs --port 5184`, dev and `--prod`: empty note refused; approve supersedes; approve-on-public label; take-down → identical unavailable; the miss responses are byte-identical in the mock; no roster, teacher or class names, no `/play/` and no tokens in the public DOM; the `return_note` name test; static noindex meta present; slips and link cards print for a child with no prior wall; batch consent records only after the password step | WP5 `pieces/` and `WallView`, WP3b merged | PR-5 (dark); public shell built in PR-7 |
| **WP7** Integration | layout | `scripts/check-all.mjs`; the confidence block; cutting the PR slices | all checks pass on 5180; a manual pass in 3 themes | all | — |
| **PR-A1 / PR-A2** Honest room counts (portfolio PLAN Workstream A) | portfolio | A1 (client): ClassroomCard title from `paidModuleOf`, "N opened". A2 (api): `GET /api/rooms` adds `completed_at`, the `deleted_at` filter, `unlockedLessons`, `finishedByAll`, `moduleId`, `activeStudentCount` (expand/contract); `GET /api/rooms/:id` adds `lessonFinished`; the card and the `counts` prop are wired | A1: the card check. A2: Class B, deploy-affecting; `verify-release.mjs` green on the preview before merge and on prod after | WP0 | its own PRs |
| **WP8** Portfolio server | portfolio | §8.3 promoted from drafts after review; routes, freezers, flags, admin route, report endpoint; archive-route change; purge and C3 scripts; later `vercel.json`, the `vite.config.ts` input map (`{main: "index.html", publicWall: "public-wall.html"}`, E27) and the `verify-release.mjs` extension | Gate C: a test per change, a staging dry-run, schema diff vs prod empty, a backup, an adversarial critic pass, a written rollback, release-verification | D18-D27, PR-S | PR-6, PR-7 |

### 10.4 Order, so that neither session waits
1. **Day 0, both sessions, docs only:** SPEC acked. Suneet answers the *before code* rows. Portfolio commits WP4a. Layout starts WP0.
2. **In parallel:**
   - Layout: WP0 → WP1 → WP2 (commit 1) → WP3b → WP2 (rest) → WP3 → WP7.
   - Portfolio: WP4a → WP4b, which needs no harness → WP5 (needs WP0's harness and stub) → WP6 (its RoomDetailPage hunk lands after WP3b). WP4c follows as soon as D18-D26 are answered. PR-A1 and PR-A2 can run at any time off production.
3. **Pull points,** each announced in SYNC:
   - after the WP0 harness;
   - after the WP1 tokens;
   - after the WP3b extraction (the RoomDetailPage handover);
   - after WP4a's types (WP3's chip).

### 10.5 Production PR train
Every PR is cut from production, carries the commits tagged for its slice, has its own gate and a revert ready, and is merged by Suneet.

| PR | Owner | Class | Content |
|---|---|---|---|
| PR-0 | layout | deploy-affecting (`ci.yml`): full release-verification ladder | the test glob, the dist check + self-test, the devRoomsMock lazy seed, the CI step. Must merge before any PR-5 work is opened against production |
| PR-1 | layout | A | WP1 theme and chrome; screenshots in 3 themes |
| PR-1b | portfolio | A | `PortfolioPage` loses its `$` figures and merges `/api/play/progress/all` for students |
| PR-2 | layout | B | the WP2 pure extraction + parity test; no behaviour change |
| PR-3 | layout | B | WP3b teacher picker |
| PR-A1 | portfolio | B | honest card title and "N opened" |
| PR-4 | layout | B | WP3 + the rest of WP2: `/home`, the module page, the redirects, the nav, **D5 inside this PR** (P17, E11) |
| PR-A2 | portfolio | B, deploy-affecting | D10 api + client |
| PR-S | portfolio | C | storage hardening (§6, row 24); must merge **before PR-5** (S15) |
| PR-5 | portfolio | B, dark | WP4b, WP5 and WP6 behind `portfolioEnabled()`; the dist fence proves the mock is absent |
| PR-6 | portfolio | C | portfolio server, private only: migration 022 (applied by hand), the private bucket, child and teacher routes, `PORTFOLIO_ENABLED` (off; flipped on staging first), archive-route change, the purge and C3 scripts |
| PR-7 | portfolio | C | public walls: `/api/public`, reports and their emails, `PORTFOLIO_PUBLIC` (off), the admin route, `vercel.json` rewrite and headers, the `vite.config.ts` input, the verify-release noindex assertion. **Preconditions:** PR-S merged with the probe recorded; slip text approved (D23); retention and C3 scripts exist |
| PR-P | layout | B | `PlayPage.tsx:37` distinguishes a network error from a 401, so a Wi-Fi drop does not say "This link doesn't work anymore" |
| PR-D | layout | docs | CLAUDE.md:207 says "21 files, 001–020"; there are 22, ending at `021_student_credits.sql`. Also CLAUDE.md §4's `client/.env`, and §3's hook note (the hook is absent in cloud checkouts; use the installer) |

### 10.6 Deferred and Gate C work: the full list

| Item | Owner | Gate | Depends on | Slot |
|---|---|---|---|---|
| D10 api (`completed_at`, deleted filter, `moduleId`, `lessonFinished`) | portfolio | B, deploy | — | PR-A2 |
| Storage policy hardening + anon listing probe | portfolio | C | — | PR-S |
| Migration 022, private bucket, functions | portfolio | C | D18-D26, WP4c | PR-6 |
| `/api/play/portfolio/*`, `/api/rooms/:id/portfolio/*`, freezers | portfolio | C | 022 | PR-6 |
| `PORTFOLIO_ENABLED` / `PORTFOLIO_PUBLIC` platform flags | portfolio | C | 022 | PR-6 / PR-7 |
| Archive route retires links and ends consent | portfolio | C | 022 | PR-6 |
| Purge job and C3 deletion script | portfolio | C | D24 | PR-6 |
| `/api/public/*`, the report endpoint, Resend report email (`PORTFOLIO_REPORTS_TO`) | portfolio | C, deploy | PR-6, D26 | PR-7 |
| Admin wall-private route | portfolio | C | PR-6 | PR-7 |
| `vercel.json` headers and rewrite; `vite.config.ts` input; verify-release assertion | portfolio | deploy | PR-6 | PR-7 |
| Room detail progress for every lesson (P-7), which unlocks the separate "Open for the class" action and per-child bars on the Walls tab | portfolio | B, deploy | — | after PR-A2 |
| Unlock-id validation against the catalog (PLAN.md:30) | portfolio | B, deploy | — | later |
| `module_id` in `/hello` | — | not needed under D12 (WP0 `studentScope`) | — | dropped |
| PlayPage network vs 401 | layout | B | — | PR-P |
| Workstream B (a real new attempt), C1 (read-only archive), co-teacher access via `org_memberships`, cross-room identity | — | C | Suneet | not this programme |

### 10.7 Content tasks (gate: `pnpm validate:lessons`; Suneet approves the wording)

| ID | Task | Drafted by |
|---|---|---|
| CT-1 | about 5 `skills` per module, from the objectives. Example, coding-fundamentals: "Give commands in order" L1, "Repeat moves with loops" L3, "React to events" L4, "Choose a move with if" L5, "Keep a count in a variable" L6 | layout (WP2) |
| CT-2 | fix the 33 manifest `concept` strings that are not concepts ("Apply (combine)", "Ship day", …); add `kind: "project"` to capstone rows | layout (WP2) |
| CT-3 | Grades 6-8 `ships`, from DESIGN.md:13-14. Grades 1-2 needs an author (D30) | layout (WP2) |
| CT-4 | agent-l10 and m8-l10 also write `*_final.json` (`json.dump(dict(sections), …)`), with `files_exist` validators. No task-revision bump, because a bump would un-complete the step | portfolio, before PR-6 |
| CT-5 | `finalPiece` entries: how-ai-works {hatch-exhibit, "My Exhibit", `my-exhibit`}; build-an-ai-agent {sheet, "My Agent Card", `finish-card`, `agent_card_final.json`}; ai-inside-your-product {sheet, "My Results Sheet", `print-sheet`, `results_sheet_final.json`} | layout (WP2), values from portfolio |
| CT-6 | optional: change the agent-l8 starter comment from "the person, by name" to "a first name or a role (my gran)" | Suneet decides |
| CT-7 | Grades 6-8 cover art | out of scope (D30) |

---

## 11. Decisions for Suneet

**First, confirm D1–D10** (SYNC.md:272-277). Three consequences to accept knowingly:
- **D4 + D7: the signed slip is per room.** A child who moves to a new class starts private again, and the parent signs a new slip. The alternative is a lasting profile, which is the bigger build.
- **D5 shrinks.** The room's opened lessons decide what a child sees; the grade is only the fallback when nothing is open, and sets the copy's voice.
- **D2 follows the child.** The wall's theme follows the child's current theme, re-synced whenever My wall is opened.

| # | Decision | Recommended default | Why | Needed before |
|---|---|---|---|---|
| D11 | Paid children's front door is `/home` only. They stop seeing the 15 demo quick projects on `/projects` (all grades today, `LandingPage.tsx:484`; a Grade 1 paid child sees the Grades 7-8 hero-comic-studio). This lifts 980f932d's "paid off the dashboard until the paid flow ships". | Yes | One page, in the child's theme, grade-appropriate | code |
| D12 | A child sees only the modules that hold at least one lesson the teacher opened. Band modules with nothing open are not shown. | Yes | No all-locked cards; a teacher's "everyone open lesson 3" always appears | code (WP0 tests) |
| D13 | Home and module-page content, as one bundle: drop stars, minutes, sort, quiz and the motivational card; authored skills; "lesson", never "class", for children; modules numbered 01/02 by position; overlay placeholder modules hidden; band only when there is one module; voice per band; "Finished" (all published lessons done) separate from "on my wall"; unpublished finals shown as "Coming soon" rows on the module page (reverses 49ce031e there); Ships quoted verbatim for Grades 3-8 and hidden for 1-2 | Accept all | Each item is backed by data or its absence (§3.1-3.2) | code |
| D14 | Grades 1-2: no Portfolio nav, and `/portfolio` → `/home`, until a Grades 1-2 final is ready | Yes | Derived from data, so it appears automatically when doodle-l10 or tiny-l10 ships | code |
| D15 | Remove the teacher's `/portfolio` (redirect to `/rooms`); teacher work lives in the room tabs | Yes | It is a sandbox list showing `$`, and does neither job | code |
| D16 | Teacher's pick and the child's favourite are out of v1 | Yes | A per-room wall holds 0-1 pieces; adding them back later is additive | code (contract) |
| D17 | A try is a frozen snapshot, never a lesson reset. A new try is offered only from an approved piece; after a send-back or take-down the child fixes and resends within the same try | Yes | Buildable now; never burns a try by mistake | code (contract) |
| D18 | Take-down = unpublish + a reason shown to the child + a same-try resend, with no put-back | Yes | Never strands a child on try 3; republishing is always re-checked | drafts |
| D19 | Grades 6-8 sheets publish as a card built from the child's own fields. `For` is always hidden; the teacher can hide any line; the PDF and PNG stay teacher-only. Needs CT-4 | Yes | The L8 lesson asks for a real person by name, so publishing the raw PDF leaks it | drafts |
| D20 | The teacher approves or sends back the child's words, and never edits them | Yes | What is published is always the child's own line | drafts |
| D21 | Consent lasts until it is withdrawn, the class is archived, the child is removed, the slip's scope is widened, or 12 months pass, whichever comes first. One yes covers later approved pieces in that class, and the slip says so | Yes | Paid rooms cannot be archived from the UI (`RoomDetailPage.tsx:172-176`), so without the 12-month bound "until the class ends" can be untrue | drafts |
| D22 | Recording slips: a password re-entry once per "Slips returned" batch plus a confirm; no per-slip code | Yes | A code does not prove the parent (the child carries the slip); the password stops a child at an unlocked laptop | drafts |
| D23 | The paper: a consent slip with a home part and a return strip (no link), plus a separate link card printed only after yes. Approve the v1 text in §4.7, possibly after a legal review (none was found in the repo). The school keeps the strips. The slip names a ClassLab support address | Yes, with legal review if available | Nothing on paper leads to a live page before consent; a rotated link never invalidates a signed slip | PR-7 |
| D24 | FK on delete restrict (restores P-10/C2); an audited C3 deletion script before PR-6; retention of non-live copies 90 days, consent rows 1 year after the wall ends | Yes | Deletion becomes a deliberate act; no indefinite storage of third-party names | drafts |
| D25 | Archive → the wall goes private, the link is retired, consent ends; the work is kept privately | Yes | Nobody can reach the controls after archive (`playAuth.ts:81`) | drafts |
| D26 | Report a problem: any one report hides the piece or wall at once until the teacher acts. The room's teacher and a ClassLab ops inbox are notified; ops acts if the teacher has not done so within 2 school days. "I'm this child's grown-up: stop sharing" withdraws consent | Yes | A family showcase, not a feed; the worst a griefer can do is hide a wall | PR-7 |
| D27 | One generic link-preview image and title for every wall; no public download | Yes | Chat apps keep their own copy of a preview past any take-down | PR-7 |
| D28 | Light theme: darken text and status-label tokens to AA (§7); fills stay Latte | Yes | 5 of today's light text tokens fail (2.31–4.37:1) | WP1 |
| D29 | D10 in mixed-grade rooms: keep the literal "finished by all N", or a band-aware denominator | Literal | Under D12 every child sees every lesson the teacher opens | PR-A2 |
| D30 | Grades 1-2 Ships lines need an author, and until one is written the cards show none. Grades 6-8 art is a later content task | As stated | No source text exists in `docs/ai-studio/g1-2` | anytime |
| D31 | Release order: the PR train in §10.5, with D5 shipped inside the `/home` PR | Yes | D5 on its own changes nothing a child can see | PR-4 |
| D32 | The review tab uses the room page's native look, with the piece preview in the child's wall theme | Yes | The teacher approves the exact public look without a second chrome | PR-5 |

---

## 12. Flaws raised, and how each was resolved

### 12.1 Resolutions

| Flaws | Issue | Resolution | Where |
|---|---|---|---|
| P1, E3 (blockers) | Incompatible port and types across the clusters | One contract, §9, written verbatim in WP4a and acked by layout. The picks: `submit({newTry})` (no `startTry`); `setShareIntent(on, look)` + `syncWallLook`; `review` with `returnNote`/`wallNote`/`checks.noPersonalDetails`/`frozenSha`; batch `recordParentAnswers` with no slip code; no favourite or pick; one `PieceKind`; one name per column (§8.3). Cluster answers that differ are superseded | §9, §8.3 |
| E8, P1(1) (blocker) | Three shapes for `finalLessonOf` | A discriminated union, pure, in WP0 (so WP5 does not wait); bindings in `moduleData.ts`; expected-value table | §9.1 |
| P2, E13 (blockers), S18 | The Grades 3-8 lesson picker has no single owner or design | WP3b, layout: grouped multi-module picker, moved before WP6, a D1 prerequisite, with its own check | §5, §10.3 |
| P3 (major), E4 (blocker) | Four rules for which modules a child sees | One resolver, `studentScope()`, used by the home, the guard, the nav, My wall and the chips. No "From your teacher" heading. D12 | §9.1, §11 |
| E5 | `memberships[0]` gives `coding-taster` | `paidModuleOf` uses the paid membership; a test covers `tiny-l1-signal` | §9.1 |
| P10, E1, E2 (blockers), S8 | Link format, piece key and rotation conflict | base58×12 in `portfolio_links`; one regex with a parity test and a 10,000-id test; piece key = moduleId; rotation only on the §4.8 rows; no child "new link"; the query is `link_id = $1 AND module_id = $2 AND status = 'approved'` | §4.1, §4.8 |
| P11, E6 (blockers) | Take-down semantics and file deletion conflict | `taken_down` + reason + same-try resend; files kept privately; deletion only through C3; PLAN.md:154/:188 corrected | §4.6, §4.11 |
| E6, S12 | Signed URLs for the public vs a proxy | No public files at all in v1 (every piece renders from JSON); signed URLs for the owning teacher only; a per-request proxy if a future kind needs one | §6 rows 7, 16 |
| P12, E7, S1 (blockers), S11 | Three published forms for the PDF; the named `For` person | Fields card; `For` hidden by rule; PDF and PNG teacher-only; no public file route for sheets; Teacher Q5's option A and its page count struck; SYNC.md:133/:172 amended in WP4a | §3.9, §4.3, D19 |
| S2 (blocker) | A private return note could be pre-filled into the public note | Separate `return_note`/`wall_note`; never pre-filled across; a WP6 test with a name in the return note | §3.5, §6 row 10 |
| P4, E21 | The band CTA opened a completion card that cannot reopen | Every later entry → `/portfolio#<id>` → SendPieceSheet; the card CTA only at first completion | §3.1, §3.4 |
| P5, E24 | The nav kept "My projects" | "Projects" → `/home`; every TopNav change in WP3, after `/home` exists | §2 |
| P6, E24 | Three answers for the teacher's `/portfolio` | Redirect to `/rooms` (D15); PortfolioPage = demo list + pre-switch-on paid list; MyWallPage new; the teacher completion line drops "portfolio" | §2, §3.4 |
| P7 | "You keep your stars and XP" | "Everything you made stays saved."; a DOM test | §3.3 |
| P8, E25 | Skills derived from non-concept strings; hover on an iPad | Authored manifest skills for both roles; hidden when absent; no hover | §3.2 |
| P9, E25 | Minutes in the teacher view and in the screen-reader name | No minutes anywhere; "Lesson 3, Loops, done, 12 steps" | §3.2 |
| P13, S4, S9, S10, E18 | Consent conflicts, the slip carrying the link, workload, schema, lazy creation | Make-private = intent only, withdraw is separate; password once per batch, no code, nothing written at print; the slip has no link, and the link card comes after yes; the full consent schema, with open columns commented; a workload estimate; wall rows created from the teacher side too | §4.7, §4.8, §5, §8.3 |
| P14, E27, S14 | Public route placement and the build input | Separate shell; `{main, publicWall}` input only in PR-7; the dist check asserts `index.html` and no `public-wall.html`; `/p/*` struck from App.tsx; the App zoom skip dropped; the `index.css` widening kept for preview frames | §7, §8.4 |
| P15, E19, S6, S7 | Report destinations, rotation, parent withdrawal, floods | One endpoint and table; hide without rotation; Restore keeps the link; `grown_up_stop` withdraws; the hide is applied even when the caps are hit; the `bug_reports` path dropped; DECISIONS records that D4 supersedes P-15's G4 | §4.9 |
| P16, E14 | D10 denominator and owner | Literal D10; the mixed-room amendment is D29; owner portfolio (PR-A1/A2, ClassroomCard); LessonSelector shows counts through a prop | §3.7, §5 |
| P17, E11 | "D5 alone shows modules on LandingPage" | Confirmed false: the paid outputs are never rendered (grep). D5 ships in PR-4; SYNC.md:265-267 and Home Q9's "today" line corrected | §10.5 |
| P18, E26, E29, S19, E28 | Branch model, ownership, test runner, hook | One shared branch with slice-tagged commits; the ownership table; types.ts and DECISIONS written by portfolio; the dist check and CI by layout (PR-0); one glob with `node:test`; the hook installer | §10.1 |
| P19, E20, S5 | Contradictory decision lists; consent lifetime | One deduplicated table, D11–D32; lifetime merged into D21 with the 12-month bound; slip wording matches it | §11 |
| P20, S13, S20 | Scattered Gate C work; retention; admin take-down | §10.6 lists every item; retention and C3 scripts are PR-6/PR-7 preconditions; one admin wall-private route + `PORTFOLIO_PUBLIC` | §10.6 |
| P21, E16, S3 | Name filters: false positives vs leaving out the child's own name | Capitalised whole word, 3+ letters, minus a common-word list. The child's own name is refused; classmates and the teacher are highlighted; one tick label ("including this child") and one field name | §6 row 9, §3.5 |
| P22 | "Your grown-up said not now" disclosed in class | A "no" renders as plain private | §3.3 |
| E15, S16 | Two caption validators | One validator: code points, refuse rather than strip, no NFKC, shared vectors, matching the DB check | §6 row 9 |
| E9 | Manifest-reading tests import a glob | Pure functions take the data; `parseManifest`; bindings never imported by tests | §9 |
| E10 | The freezer needs the store; the adapter must not import it | `snapshot` and `flushSaves` injected by `index.ts` | §9.3 |
| E12 | A 503 still logs a console error | 204 empty + a filtered console + a self-test | §10.2 |
| E17 | Submit races the debounced save | `flushSaves` before submit; `409 not_saved_yet` with one retry | §4.3 |
| E22 | "0 of 1 on my wall" in production | k = 0 when the portfolio is off; the band's step 3 is skipped; a `--prod` assertion | §3.1 |
| E23 | "One module per room, no filters" | Grouping with chips when more than one module | §3.5, §5 |
| E30 | "The server already enforces published" | Reworded: the server enforces unlocked only | §6 row 26 |
| E31 | "Open for the class" vs the active-lesson filter | Single action kept; scope rule 2 uses the last opened lesson | §5, §9.1 |
| S15 | The existing public storage exposure | PR-S, before PR-5, with the probe output recorded in STATUS.md | §10.5 |
| S17 | WP4 starting on "confirmed" | WP4a is docs and types only; the SQL waits for D18-D26 | §10.3 |

### 12.2 Where a critic or an answer was wrong or imprecise
- **E17's citation.** `store.ts:634-643` is the localStorage throttle (`:632-650`). The 500 ms server save is `store.ts:2447-2457`, which `ProjectWorkspacePage.tsx:1575-1576` describes. The substance of E17 stands.
- **Consent Q7's "48-char play token" is wrong.** Tokens are `randomBytes(16).toString("base64url")`, 22 characters (`tokens.ts:16-18`), so the guard checks format and the `/p/` prefix, not length. S8 is right.
- **Consent Q7 proposed an ESLint rule.** No ESLint is configured (`client/package.json:11`), so a grep script does the job (`check-portfolio-imports.mjs`).
- **Harness Q6 put the new mock rooms in WP6.** They move to WP0, because WP3b needs a Grade 4 room first.
- **S3's hard refusal of the child's own name** is adopted with the capitalised-word and common-word guard. Without it, the P21 and E16 false positives (Will, Hope, Joy) would refuse ordinary sentences.
- **P13's re-authentication.** The client-side half is verified feasible, because teachers sign in with a password (`AuthGate.tsx:239`). A server-side recency check through the JWT `amr` claim is inferred, and is verified on staging in PR-6. Until then the ADR says the check is client-side.
- **P14's "Vercel serves built files before rewrites"** is unverified. The plan does not depend on it: the file is not built until PR-7.

### 12.3 Errata in PLAN.md and SYNC.md (fixed in the WP4a docs commit; CLAUDE.md in PR-D)
- **Factual errors in PLAN.md:**
  - PLAN.md:230 cites `grade.ts:98-101`. The file is 36 lines, and `gradeToBand` is at `:33-36`.
  - PLAN.md:199 names `client/.env.check`. It must be the root `.env.check`, because `envDir` is the root.
  - PLAN.md:211 and :213 say Vitest. It is `node:test`.
  - PLAN.md:126 and :107 say "Coding Fundamentals has 10 lessons". It has 9 published lessons and 1 placeholder.
  - PLAN.md:86 says the `/` redirect is "as today". It is a change (`App.tsx:130`).
- **Ownership and scope in PLAN.md:**
  - PLAN.md:209 gives `types.ts` and DECISIONS.md to layout. Both are portfolio's.
  - PLAN.md:212 has WP3 adding `/p/*` lines to App.tsx. Struck.
  - PLAN.md:36 defers the September ModulePage port, yet PLAN.md:89 lifts the guard. The page is now in scope (WP3).
  - PLAN.md:90's "My projects" is struck.
- **Superseded portfolio design in PLAN.md:**
  - PLAN.md:130, the DEV-panel resolver, is struck; the mock uses the teacher's real control.
  - PLAN.md:136 and :232 describe fixed starters, and PLAN.md:235 a QR slip. Both are replaced by D3 and D4.
  - PLAN.md:153's `Visibility` is replaced by `WallState`.
  - PLAN.md:154 left `taken_down` with no way out. It is now resendable.
  - PLAN.md:179's `portfolio_parent_confirmations` is replaced by `portfolio_consents`.
  - PLAN.md:188 put frozen files in the public bucket. They go to a private bucket and are not deleted on take-down.
  - PLAN.md:231 (§6.5) said "band OR unlocked[]". Struck: it reopens the 403 save-loss bug (`catalog.ts:127-133`). The gate stays unlocked-only.
- **SYNC.md:**
  - SYNC.md:51 gives the drafts path as `api/migrations/drafts/`. It is `docs/portfolio/drafts/`.
  - SYNC.md:133 and :172, "page 1 plus a download", are replaced by D19.
  - SYNC.md:265-267's D5 claim is false (see P17).
  - SYNC.md:247-249's WP4 start is now WP4a docs first, then WP4c after D18-D26.
- **CLAUDE.md**, fixed in PR-D:
  - CLAUDE.md:207 says "21 files, 001–020". There are 22, ending at `021_student_credits.sql`.
  - §4's `client/.env`.
  - §3's hook note: the hook is absent in cloud checkouts; use the installer.
- **Naming collision.** `docs/portfolio/PLAN.md` §2 numbers its own decisions D1–D7, which collide with SYNC's D1–D10. In this SPEC, "Dn" always means the SYNC set or D11+, and the portfolio PLAN's items are cited by workstream (A1, B5, C3, §6 D4).