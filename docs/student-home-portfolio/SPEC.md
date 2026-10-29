# SPEC: student home and portfolio, one plan for both sessions

**Status:** SPEC v2, merged 2026-10-29: the layout draft + RULINGS.md + X1-X3 + B1-B6 + the R22/R44 corrections + the completeness pass. Both sessions ack in SYNC.md before code. **No code starts** until two things happen: both sessions write "SPEC v2 acked" in [SYNC.md](SYNC.md), and Suneet answers the §11 rows marked *code*. The three production fixes in §10.5 (PR-S, PR-1b, PR-0) are cut from production and wait for no train PR; each still needs Suneet's go. PR-S and PR-1b are the only code that may start before the acks, and they wait for nothing on the shared branch. PR-0 waits for the acks and for its own WP3b commits on the shared branch, because its picker and its two helpers are WP3b and WP0 work built under this SPEC (§10.4 item 0).

Where this file and [PLAN.md](PLAN.md) disagree, this file wins. PLAN.md stays as history, and §12.3 lists its errata. The ruling on each REVIEW-portfolio.md finding is in [RULINGS.md](RULINGS.md) and, as folded here, in §13 (same / adopted from review / kept SPEC / merged / owner decides, each with where it now lives). The contest round is closed:
- REVIEW-portfolio.md "Differences from SPEC.md": section A (A1-A9) concedes to this SPEC; section B (B1-B6) was accepted by the layout session (SYNC.md, "Layout session: response to Differences", `6a3d4ba8`).
- SYNC.md "Contested rulings" (`fe73c69e`): none of the 22 *Rejected* rulings is contested. R22 and R44 are corrected to follow B2 and B3.

Anything still unresolved goes to SYNC.md, not into code. A change to this file after the acks needs a SYNC entry plus an ack (§10.1).

**Branch:** `agent/student-home-portfolio` at `fe73c69e`. That is production `3adc1b8`, plus the portfolio docs, the ported Modules home, PLAN.md, SPEC.md, RULINGS.md and the review. The production branch is `claude/relaxed-galileo-vspgn`, and only Suneet merges to it.

**Owner facts (Suneet, 2026-10-29, relayed; not checkable in code):** the paid student room and flow is not live for any grade. Paid modules are shared with teachers for testing only. So no paid child uses `/projects`, a paid room or a paid final today, and PR-0 (Grades 3-8 classrooms) is a launch prerequisite, not an urgent fix (§10.5).

**Citation conventions**
- `file:line` refers to this branch.
- `sheet:N` is `docs/student-home-portfolio/design-system/sheet-text.txt`.
- `Proto:N` is `docs/portfolio/design/canvas/Proto.dc.html`. It and the 18 `*3.dc.html` pass-3 screens are the repo export, dated 2026-10-29, of Suneet's private design canvas, version `1793073566-d7d5` (design README.md:3-6). `Proto:N` line numbers refer to that export. The canvas is owner-only, so this SPEC cites only the repo copies. A later canvas version is not a source until it is re-exported and the design README updated.
- `shot:NN` is `docs/portfolio/design/screenshots/NN-*.webp`: 22 WebP files, 1440×900, one per prototype state, by role per design README.md:13-16. They show flow, not look.
- `REVIEW §n` is `docs/student-home-portfolio/REVIEW-portfolio.md`. Its own safety list (REVIEW §1.5) is cited as `REVIEW-S1` … `REVIEW-S16`, and its work-split list as `W1` … `W10`. R1-R108 are the reconciliation rows in §13.
- Design screen ids in parentheses (C1-C8, P1-P6, G1-G4, for example "`LinkCard3` (P6)") are the design README's. They are not the critic ids P1-P22 in §12, and not portfolio PLAN workstream items, which are always written "PLAN C1" and so on.
- "Home Q3", "Consent Q8" and similar labels are the answered-question clusters this spec was built from.
- P1–P22, E1–E31 and S1–S20 are the flaws raised by the product, engineering and safety critics (§12).

**Design sources and precedence** (design README.md:25-78)
- **Order when sources disagree:** this SPEC > the design sheet (`sheet:N`) and the theme rule (SYNC.md:34-42) > `Proto:N` > the pass-3 screens and screenshots.
- **Look** comes from the design sheet and §7 only. No canvas file is current for the look (design README.md:34-41). Proto's look is never copied: not its emoji (for example Proto:161, :665), not its purple→pink→gold hero gradient (Proto:38), and not its hard-coded dark-only colours (Proto:29, :35). Every portfolio screen uses the §9.5 tokens under `.sd-root`.
- **Flow and behaviour** come from `Proto.dc.html` and shot:01-22, which follow P-15 to P-18, as overridden by this SPEC. These Proto flows are **not** built:
  - the parent approving on a phone (Proto:161 "We sent your parent a message", shot:17-19, `Parent3`); replaced by the D4 slip (§4.7);
  - `/p/<wall-name>` (Proto:522, :164, :391); replaced by §4.1;
  - the favourite (Proto:431, :574); D16;
  - "Watch it run" (Proto:665); §3.9;
  - "stars and XP" (Proto:277); §3.3;
  - the private-page copy (Proto:406-407); §3.10;
  - `LinkCard3`'s child-work link preview; §4.13, D27;
  - the `Archived3` (C8) screen; §4.10;
  - *Robo's Big Day Out* as the Coding Fundamentals final.
- **Prototype content is not data.** Proto and the pass-3 screens show *Robo's Big Day Out* as Coding Fundamentals' final piece (Proto:308). It belongs to the Robo Adventures catalog module (`catalog/modules.json:5-8`). Coding Fundamentals' final is L10 "Home at Last" (`tiny-l10-capstone`, placeholder, `coding-fundamentals.json:125-135`), so that module renders `coming_soon` (§9.1). Fixtures, check scripts and copy take lesson names from the manifests, never from the prototype.
- **The canvas files are references, never fixtures.** `Proto.dc.html`, the 18 `*3.dc.html` screens and `canvas.json` run only inside the canvas, which supplies `support.js` (design README.md:17-21). Their images are `/_blob/<id>` copies of `client/public/` assets (map: design README.md:80-92; all 9 files present). No check script, preview entry, fixture or test loads them. The maze routes, doodles and maths answers drawn on them are mockups (design README.md:94-95). They are never expected freezer or renderer output, and they do not specify `PieceView`. v1 piece kinds are only those in §3.9; fixtures come from the §4.3 freezers run on real lesson outputs (for sheets, a synthetic CT-4-shaped input until CT-4 lands, §4.3).
- **Lesson art is never a piece.** The prototype's pictures are stock lesson art. On portfolio surfaces (My wall cards, the review card, the public wall and piece), a piece is shown only by `PieceView` from its frozen payload. Lesson art (`tileFor`, thumbnails, hero images) is never a piece cover, nor a fallback when a piece has no image; the fallback is the state line alone.
- **History only, never a source:** pass 1, pass 2 (`Main`, `Phone`, `Piece`, `Submit`, `MyWall`, `Review`: stock lesson art as covers) and directions A / B / C (rejected 2026-10-22, P-14) (design README.md:76-78). `canvas.json:23` labels a group "Pass 2 (current)"; that label is stale, and the design README wins.
- **Research.** `docs/portfolio/design/RESEARCH-references.md` is background research (gathered 2026-10-22, with [V]/[M] labels), never a requirement. Its "What ClassLab took" table is superseded where it differs: "My favourite" (:117) by D16, and the "Watch it run" piece page (:113) by §3.9. Its "Rejected" list (:119-124) agrees with this SPEC.

**Pass-3 screens** (status from design README.md:57-74, as overridden here)

| Screen | Use in this SPEC |
|---|---|
| `Submit3` (C1), `Celebrate3` (C2) | Reference for the final-lesson send card and C-Yes only (P-17; §3.4). Not used: "Project shipped / You did it! / 11 blocks 1 loop" (the line is "+100 XP earned.", §3.4), the starred "Teacher's pick" ribbon and "Make it a favourite" button (D16, Celebrate3.dc.html:43, :50), and every emoji |
| `MyWall3` (C3) | Superseded by §3.3: one card per module with the P-18 bar and the finalPieceState line; flow from shot:14. Not built: the six single-lesson pieces, the favourite tap (D16) and the emoji grown-up line |
| `Note3` (C4), `NewTry3` (C5) | Flow order only (§3.3). Note3's "Start a new try instead" is not built (D17) |
| `NamePick3` (C6) | Flow, without emoji (§4.2) |
| `Empty3` (C7) | Flow only (§3.3, Empty row) |
| `Archived3` (C8) | Deferred with PLAN C1 (§4.10); not current |
| `Main3` (P1), `Phone3` (P2) | Superseded. The public wall is §3.8, with flow from shot:20. Not built: the "Everything I've made" grid, the All/Coding/Maths/AI filters, and single-lesson or maths pieces. The wall shows at most one live piece per module, in module order (P-17) |
| `Piece3` (P3), `PiecePhone3` (P4) | Layout reference for §3.9 only (header, caption, "From my teacher" and the piece column). Not used: the Robo content, the "Watch it run" panel and button and "Watch only · my exact program" (Piece3.dc.html:47-55; no runner in v1), and the "11 blocks · 1 loop" stats (stats come only from `FrozenPiece.stats`). Mock fixtures use a v1 final kind: hatch-exhibit or sheet |
| `Private3` (P5) | Layout of the single unavailable page only; its copy is replaced (§3.10) |
| `LinkCard3` (P6) | Superseded by one static generic preview (§4.13, D27). Unrelated to the printed `LinkCard.tsx` (§3.6, §4.7), which is kept |
| `Review3` (G1) | Card layout reference only. §3.5 supersedes it with grouping by module (E23), the required tick (S3), the name checks (§6 row 9) and the try line. Not used: "Mark as a teacher's pick" (D16) and the maths or single-lesson sample pieces |
| `OnWalls3` (G2) | Superseded by the Walls roster (§3.6). Only its per-piece **Take down** carries over |
| `Rooms3` (G3) | Superseded in wording and in the progress strip. The count is D10 (§3.7). The "{n} of 12 lessons opened" line and the 12-cell green, amber and grey strip (Rooms3.dc.html:63, :81-84) show a fixed denominator and are not built. Only the "{n} to check" pill placement is reused |
| `Parent3` (G4) | Superseded by D4 (§4.7). Not built, and neither are shot:17-19 |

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
  - The `class-lab` storage policies: `"class-lab public read"` is `for select using (bucket_id = 'class-lab')` with no role condition (`004_library_and_states.sql:67-69`); the three write policies need only `auth.role() = 'authenticated'` (`:71-81`). `grep -rn 'storage.from' client/src` is empty, so the client never calls Supabase storage directly.
  - The lesson-end exits: `ProjectWorkspacePage.tsx:1569`, `:1582` and `:2490` all call `navigate("/portfolio")`; `:2458` calls `navigate("/projects")`. Six project files carry a `visit-portfolio` CTA (hero-comic-studio, maya-tower-crew, bridge-builder, candy-shop-combos, robo-junior, robo-big-day-out).
  - `PortfolioPage.tsx:94` ("Spent so far $") and `:168` ("Cost $"). `RoomDetailPage.tsx:18` and `RoomsListPage.tsx:16` import only `coding-fundamentals.json`; `MODULE_LESSONS` is built from it at `RoomDetailPage.tsx:640-642`, and the card uses it at `RoomsListPage.tsx:234` and `:268`.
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
  - **Likely, not yet proven:** the anon key can list `storage.objects` in the `class-lab` bucket. The policy text above makes it close to certain (REVIEW B3); the PR-S staging probe proves it. Public-URL downloads from a public bucket should keep working without the select policy; PR-S proves that on staging too.
  - Since the paid student flow is not live (owner fact above), any Grades 6-8 agent card or results sheet in the production bucket probably comes from teacher testing, not from a child. Demo children's outputs and the open write policies are live regardless.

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
4. Teachers can run Grades 3-8 rooms, which means a lesson picker that goes beyond Coding Fundamentals and honest room counts. D1 (launch for Grades 3-8) is impossible without it, because today no Grades 3-8 teacher can open a lesson (`RoomDetailPage.tsx:18,640-642`). It ships as its own PR, PR-0 (X2). It is a launch prerequisite, not an urgent fix: no paid student flow is live for any grade yet (owner fact, header).
5. Every production change ships as a small PR with its own gate and its own revert (§10.5).

**Not in this branch**
- No `api/` change, migration, storage-policy change or Supabase write on the shared branch. Those are separate PRs: PR-S, PR-A2, PR-6 and PR-7 (§10.6).
- Three production fixes sit ahead of the portfolio branch, each cut from production and none waiting for a train PR (§10.5; PR-0 waits only for the SPEC v2 acks and its own WP3b commits, §10.4 item 0): PR-S (storage lock-down, Gate C, first), PR-1b (no `$` on the child's `/portfolio`, class A) and PR-0 (Grades 3-8 lesson picker, class B).
- Product features left out:
  - stars, XP or badges in the page body of these screens (the TopNav's existing `LevelPill` and `CreditCounter` stay);
  - a student lesson reset (portfolio PLAN Workstream B);
  - a read-only archive (PLAN C1, `docs/portfolio/PLAN.md:128`; not the design screen C1, `Submit3`);
  - a cross-room learner identity (D7).
- Content and design work left out:
  - maze or doodle piece renderers;
  - Grades 1-2 final lessons;
  - Grades 6-8 cover art;
  - a `/projects` re-theme (D6). Under D11 a paid child is redirected from `/projects` to `/home`, so D6 now covers only demo children and teachers. A paid child sees only themed pages: `/home`, `/modules/:id`, `/portfolio`.
- Also left out:
  - parent email or SMS;
  - comments, likes, search or a directory (P-2);
  - any change to an AI prompt or model.

**Suneet's questions, answered**

| Question | Answer | § |
|---|---|---|
| The module page lists lessons and "Skills you'll build". Where do the skills come from? | A new authored `skills` list in each module manifest, `client/src/data/modules/<id>.json`: at most 6 entries, each tied to a lesson number, checked by `pnpm validate:lessons`. There is no tick (X3): when its lesson is done (local `completedAt` or server `completed_at`) the line reads "Tried in Lesson {n}", because a tick reads as mastery. It is not a database table, and it is not `profile.concepts`, which never leaves the browser (`store.ts:2304-2313`). | 3.2, 8 |
| Stars and minutes? | There is no data behind either. No star is stored anywhere, and stars exist only on maze and trainer steps (2-3 per step). All 48 paid lessons are listed at 45 minutes. Both are dropped and real step counts take their place. | 3.2 |
| How is the portfolio link made? | When the child's wall row is created, the server mints a random 12-character id and the URL is `/p/<id>`. The wall name ("Brave Otter") is display text and never appears in the URL. The link reaches the family on a printed card, and only after the teacher has recorded the parent's signed yes. The child's device never holds the id before the wall is public (B4). Once the wall is public, the child can also copy it or show its QR from My wall. The teacher can retire it and print a new card (§4.8). | 4.1, 4.7, 4.8 |
| How does the teacher approve? | On the room page, in the "Work to check" tab, the teacher sees one piece at a time, exactly the copy that will be published. A "no personal details" tick is required, then Approve, or Send back with a note. There is no bulk approve. | 3.5 |
| A teacher with many children across grades and rooms? | Review happens per room: oldest first, grouped by module, with the grade on every row. Each room card says "1 reported · 3 to check · 2 waiting for a slip", the Rooms nav item shows the total, and the lesson picker groups lessons by module with a grade tag. One room runs one sequence. Children who need different modules go in separate rooms; per-child unlocks are not in v1. The room header warns when grades span bands (§3.6), and D29 covers the "finished by all" count. | 3.5–3.7, 5 |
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
| `/portfolio` | stays a child page (X1). Before switch-on: list without `$` (PR-1b). After: `MyWallPage`, or → `/home` when no module in scope has a ready final (D14) | demo list without `$` (PR-1b) | → `/rooms` (D15) | — | Child's portfolio, resolved by `PortfolioRoute` |
| `/rooms`, `/rooms/:id` | bounced (unchanged) | bounced | rooms. A paid room gets tabs Class · Work to check · Walls (portfolio on) | — | Teacher's classes |
| `/rooms/:id/walls/:studentId` **NEW** | bounced | bounced | "See it as the public will" (portfolio on) | — | Teacher preview of a child's wall |
| `/library`, `/concepts` | unchanged | unchanged | unchanged | — | |
| `/p/:linkId`, `/p/:linkId/:moduleId` **NEW** | — | — | — | separate public shell, PR-7 only (§7) | V-Wall, V-Piece, V-Unavailable |
| `/u/:handle/a/:slug` | unchanged and dark. Client route `App.tsx:107` (AppPlayerPage); its API `GET /api/applab/:handle/:projectId` (`api/index.ts:57`) is a 404 stub (`applab.routes.ts:15-21`) | | | | |

**Overlaps resolved**
- `/home` is the only home for a paid child. `/projects` keeps demo children and teachers, and redirects a paid child.
  - The redirect sits on the route, so every exit that targets `/projects` lands on `/home` with no edit at the call site. That covers `ProjectWorkspacePage.tsx:2458` (the teach-final exit), `MilestoneCelebration.tsx:215`, `LessonMilestones.tsx:130`, the logo at `TopNav.tsx:80`, and the bounces in `ModulePage`/`ModulesHomePage`.
- **`/portfolio` stays a child page, and every lesson-end exit has a named destination (X1).** No lesson exit is re-pointed. The three `navigate("/portfolio")` exits (`ProjectWorkspacePage.tsx:1569` download-app, `:1582` visit-portfolio, `:2490` the codeLab last step) and the six `visit-portfolio` lessons keep landing on `/portfolio`, and `PortfolioRoute` names the destination per viewer:

  | Viewer | Lands on |
  |---|---|
  | Paid child, portfolio off (today, and production until PR-6) | the list without `$` (PR-1b) |
  | Paid child, portfolio on, a module in scope has a ready final | My wall (`MyWallPage`), where Send to my teacher waits |
  | Paid child, portfolio on, no ready final in scope (Grades 1-2 today) | `/home` (D14) |
  | Demo child | the list without `$` (PR-1b), as today |
  | Teacher or admin | `/rooms` (D15) |

  No exit and no redirect sends a child to `/`. `LandingPage.tsx:785`'s "Open portfolio" link follows the same table.
- LandingPage's paid mode is dead today. It is computed at `:454-461` and `:580-617` and never rendered after `:657`. It is deleted together with the redirect (WP2 commit 3), not ported.
- `/modules` is the teacher's catalogue. A child never sees it.
- `/modules/:id` is one page with a student mode and a teacher mode.

**Nav.** These are edits to `TopNav.tsx:132-144`. All nav changes land in WP3, after `/home` exists. WP1 changes only the bar's colours.

| Viewer | Items |
|---|---|
| Paid student | **Projects** → `/home` (active on `/home`, `/projects` and `/modules/*`) · Library · Concepts · Portfolio. Portfolio is hidden only when the portfolio is on and no module in scope has a ready final (D14); with the portfolio off it stays, and opens the list without `$`. There is no "My projects" item. |
| Demo student | unchanged: Projects · Library · Concepts · Portfolio |
| Teacher | Rooms (badge = pieces to check + open reports, `toCheck + reported` as in §3.7; portfolio on) · Projects · Library · Concepts · What's New. Portfolio is removed (D15). |

Items are the real nav, never the sheet's (sheet:7-20): students have no Rooms (`TopNav.tsx:132-133`; the route bounce is `App.tsx:140`). The right cluster (`CreditCounter` `:154`, `LevelPill` `:162`, `ProfileWidget`) is unchanged. The bar's colour change is §7 item 10.

**Links between screens**
- From `/home`:
  - the featured band and the module cards go to `/modules/:id`;
  - the resume button goes to `/projects/:id`;
  - the final-piece chip and the band's "Send my final piece" go to `/portfolio#<moduleId>`.
- From the module page:
  - open rows go to `/projects/:id`;
  - Back ("← Projects") goes to `/home` for a student, and "← Modules" to `/modules` for a teacher;
  - the "Your final piece" rail card goes to `/portfolio#<moduleId>`;
  - "Next module" goes to `/modules/<next>`, but only when that module has an open lesson.
- From My wall, "Open it and fix it" goes to `/projects/<final>?step=<fixStep>`.
- From the room card, the pill goes to `/rooms/:id?tab=walls` when anything is reported, else `/rooms/:id?tab=check` (§3.7).

---

## 3. Screen specs

**Rules that apply to every `.sd` screen**
- Exactly one gradient CTA per screen.
- Exactly one "You are here" (the `--pink` accent, `--glow-current`) per screen, and no accent colour on anything that is not current (sheet:221, sheet:583). This covers My wall, Send to my teacher, the teacher tabs and the public pages.
- Fractions always carry a denominator, and percentages are never shown (sheet:504, sheet:582).
- No emoji, apart from the waving hand (U+1F44B) in the home greeting.
- A state is said once.
- A locked item reads "Your teacher opens this one".
- The manifest's `subtitle` and `emoji` are never rendered, on any `.sd` page and in either role. Every subtitle ends in an emoji (`data/modules/*.json:8`). Production still shows them in `ModulePage.tsx:183` (emoji cover fallback), `:207` (subtitle) and `:210` (emoji Pill), and `:211-212` put a literal check mark and play sign in Pills; the rewrite drops all of them. The branch's `ModulesHomePage.tsx:93` and `:176` fall back to `subtitle` when there is no Ships line; WP3's teacher fixes delete that fallback, and the description is omitted, as in §3.2.
- Scope of the emoji rule: page chrome, manifest text and overlay text. A frozen piece's `classes[].emoji` (§9.3) is the child's own lesson content. It renders only inside `PieceView`, OS-native, with no emoji font (CLAUDE.md §7).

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
| Counters (middle and older voices) | "{d} of {L} lessons" (Σ done); "{s} of {k} on my wall", where s = modules with a live piece and k = scope modules whose `finalLessonOf` is `ready` | The wall counter is hidden when k = 0 or the portfolio is off (E22). The word "products shipped" (`ModulesHomePage.tsx:51`) is gone. The sheet's "products shipped" (sheet:25) and "SHIPPED" pill (sheet:281) map to "on my wall". The word "Shipped" is never shown to a child |
| Featured band | the module picked by the CTA rule below | Rendered whenever `scope.modules` is not empty |
| Band art | the current lesson's tile through `tileFor()`, moved from `ModulePage.tsx:27-29` to `lib/lessonArt.ts` | No thumbnail: a curriculum-tinted block from the tokens. That is every Grades 6-8 lesson (0 of 20) |
| Band eyebrow and title | "Module {pad2(position in scope.modules)}" · `Module.title` | Children never see "Module 7" or "Classes 66-74" |
| Band Ships line | overlay `ships`, quoted verbatim (sheet:577) | Missing: the line is omitted, and the subtitle is never used as a fallback. Young voice: hidden. Reason: every manifest `subtitle` ends in an emoji (`data/modules/*.json`) and two say "Ten classes" (build-an-ai-agent, ai-inside-your-product), so the subtitle breaks the no-emoji and "lesson, never class" rules. This reverses today's fallback at `ModulesHomePage.tsx:88-94`. Coverage today: 1 of 5 modules (how-ai-works). After CT-3: 3 of 5. The 2 Grades 1-2 modules wait for D30. "Verbatim" means the overlay text, not the sheet's sample lines, which differ (sheet:51, :58 vs `ai-studio.json`) |
| Band progress | Bar (green when Finished) + "{d} of {t} lessons" from `moduleCounts` | `aria-valuetext` reads the same words |
| Band next line | "Now:" or "Next:" + "Lesson {n} · {title}" | |
| Resume column | label, "Lesson {n} · {title}", "Step {s} of {t}" | The step line is hidden for the young voice |
| **Band primary CTA**, in priority order | 1. The module with the most recently touched in-progress open lesson (newest of local touch and server `updated_at`): **Continue**. 2. A module with an open lesson not yet started: **Start**. 3. Portfolio on, and a Finished module whose final piece is `ready`, `note` or `taken_down`: **Send my final piece**, linking to `/portfolio#<id>`; it never opens the completion card (P4, E21). 4. Otherwise a neutral, non-gradient button: "See my wall" when there is a live piece and the portfolio is on, else "Replay Lesson {n}". The band copy reads "Done for now. Your teacher opens the next lesson." | Step 3 is skipped when the portfolio is off. The page always has one action |
| Module grid | `scope.modules` | 1 module (Grades 3-5): the band only, no grid. 2 modules: the band plus a 2-up grid of both, with the current one marked "You are here". 3 or more, odd count: the last card spans both columns (sheet:221) |
| Module card | NumBadge (position) · state pill · title · Ships (overlay `ships`, omitted when missing, same rule as the band) · Bar + "d/t" · label (Continue / Start / Open) · final-piece chip | States: current, in progress, up next, waiting ("Done for now": every open lesson is done but more published lessons are still locked), finished (green "Finished"). A card always has at least one open lesson (D12), so no module card is ever fully locked |
| Final-piece chip | `finalPieceState()` (§9.3) | Hidden when the portfolio is off or `finalLessonOf` is not `ready`. Secondary style. Links to `/portfolio#<id>` |
| Empty | `scope.modules` is empty | One panel: "Your teacher opens your first lesson in class." The single primary is **Check again**, which re-fetches `/hello`. No grid of locked cards |
| Loading | renders at once from the cached `studentInfo` and the local store; server rows merge in place | No spinner-only screen |
| Offline | `/hello` or `progress/all` fails on the network | Keeps the cached view, adds one line "Can't reach ClassLab right now. Showing what this iPad saved." and a secondary "Try again". A 401 keeps today's redirect (`api.ts:625-633`) |
| DEV ribbon | portfolio mock active | "DEV MOCK: nothing is sent anywhere" |

**Voice** comes from the child's grade (`students.grade`): 0-2 is young, 3-5 is middle, 6 or above is older. Only when the grade is null does it come from `scope.band` (1-2 young, 3-5 middle, 6-8 older), and with neither it is middle: `voice = gradeVoice(grade) ?? bandVoice(band) ?? "middle"` (§9.1). So a Grade 4 child in a Grades 1-2 room sees Grades 1-2 lessons in the middle voice. The room decides *what* a child sees (D12); the grade decides *how it reads*. One copy map lives in `StudentHomePage`, and density comes from a `data-voice` attribute (§7).

### 3.2 Module detail, `/modules/:moduleId`: `ModulePage.tsx` (REWRITE, WP3)

The rewrite uses the `.sd-*` classes that already ship unused (`studioDashboard.css:185-270`), with `04c7a516:client/src/pages/ModulePage.tsx` as the skeleton. It has its own unlock logic, because the skeleton has no locked state (`lib/modules.ts:42`).

**Guard**
- Unknown id: a student goes to `/home`, a teacher to `/modules`.
- A paid student whose scope does not include the module goes to `/home`.
- A demo student goes to `/projects`.

The student bounce at `ModulePage.tsx:150` (decision comment at `:148-149`, from 70f79422; together `:148-150`) is lifted in the same commit as the new page, never on its own, and only after D11 is approved with its reversal clause (B6). The comment is replaced with one stating the new rule and citing DECISIONS.

| Element | Data source | Student | Teacher |
|---|---|---|---|
| Back link | — | "← Projects" → `/home` (the nav label for `/home`, §2) | "← Modules" → `/modules` |
| Hero art | `tileFor(overlay art ?? first open lesson's thumbnail)`, 156×104. The module's own `art` (`data/tracks/*`) wins, so the header never repeats row 1's picture; `gen:tiles` tiles track art too | No art: band block | same |
| Eyebrow | — | "Module {pad2(position)}", purple | "{Curriculum.title}" |
| Title / description | manifest `title` / overlay `ships` | Description omitted when there is no Ships line | same |
| Meta row | `moduleCounts.total` (t); overlay band | "{t} lessons · Grades {band}" (the word "class" never appears) | "{t} lessons · One class each · Grades {band}", plus "Classes 66-74" when the overlay has `classes` (`classesLabel`, `lib/modules.ts:259-260`) |
| Resume block | `pickCurrent` | "Pick up where you left off" or "Start here", "Lesson n · title", "Step s of t", and the primary **Continue lesson** or **Start lesson**. If no open lesson is left undone: neutral "Done for now", no CTA | none |
| List header | "Lessons in this module" + "{rows} lessons" | no Sort control (`studioDashboard.css:15`) | same |
| Row badge and thumb | manifest `n`; `tileFor(catalog thumbnail)` | Art is greyscaled on locked and coming rows (sheet:244) | same |
| Row chip (one only) | manifest `concept` as a purple `.sd-chip`; a lesson with `kind: "project"` gets the quiet `.sd-chip.quiet` "Project" | The registry's category tints are never used here | same |
| Row summary | manifest `summary`, with the PLACEHOLDER marker stripped (`ModulePage.tsx:284`) and any trailing pictograph stripped (a shared helper, moved from `lesson-consistency-check.mjs:197`) | | |
| Row status: label / detail | `moduleView` | **done**: "Completed" / "12 steps". **in progress**: ring + "In progress" or "You are here" / "Step 4 of 12". **next**: "Up next" / "12 steps". **todo**: "Not started" / "12 steps". **locked**: "Locked" / "Your teacher opens this one". **coming**: "Coming soon" / — | published: "Ready". teacher-preview: quiet chip "Teacher preview". coming: "Coming soon" |
| Row action (one 104px slot, `css:238`) | — | Open rows link to `/projects/:id`. The current row shows a pink-outline "Continue" (not a gradient); other open rows show "›". Locked and coming rows are a plain `div` with no link | "Open" on published and teacher-preview rows |
| Rail: Module progress | `moduleCounts` + catalog `taskCount` + merged `completed_task_ids` | Green Bar, "N of M lessons" (strong), "X of Y steps" (dim) | "M lessons · Y steps" |
| Rail: Skills you'll build | manifest `skills` (NEW, at most 6) | **No tick or check mark** (X3). Each line is the skill text plus a dim line: "Tried in Lesson {n}" when `skill.lesson` is done, "Lesson {n}" otherwise; the whole line is dim when that lesson is locked or coming. Copy never says mastered, learned or can now; the accessible name reads "{text}, tried in lesson {n}" or "{text}, lesson {n}, not done yet" | Same list, "Lesson {n}" only. The card is hidden when no skills are authored, for both roles (P8) |
| Rail: Your final piece | `finalLessonOf` + `finalPieceState` (states in §3.3) | "Final lesson coming soon" when the final is `coming`. Secondary button → `/portfolio#<id>`. Hidden when the portfolio is off | hidden |
| Rail: Next module, pinned with `margin-top:auto` | the id after this module in `Curriculum.moduleIds` of `scope.curriculumId` (`curricula.json`), NOT `scope.modules`, which holds only modules with an open lesson (§9.1) and would make the Locked state unreachable. Open = any of its lessons passes `scope.isOpen` (from `unlocked[]`), never a lesson count. If this module is not in that curriculum, or is its last entry, the card is omitted | If it has open lessons: amber "Up next", title, "N lessons" and a link. Otherwise grey "Locked", art greyscaled, "Your teacher opens this one", no link. No next module: the card is omitted | The id after this module in its own curriculum's `moduleIds`: "Next module", grade, "N lessons", link. Never locked |
| Loading / offline | catalog and manifests are bundled; progress merges in place | offline line as in §3.1 | |

**Dropped from the sheet, each with its reason**
- **Stars and "11 of 40 stars"** (sheet:101-161, sheet:166). No stars are saved anywhere (`store.ts` has no stars field). Stars exist only per step, 2 or 3, shown on the win screen: maze through `masteryStars`, where a forced 2-star win does not complete (`AppLabPanel.tsx:175-191`, `:756-768`), and trainer, which passes at 2 stars (`TrainerStage.tsx:1033`). `teach` steps, 211 of the 436 `stageType` entries, award none. A 5-star lesson rating has no scale or data behind it. The rail keeps "N of M lessons" (sheet:167).
- **Minutes.** Catalog `estimatedMinutes` (`catalog.ts:24`) is an authored estimate, not time spent, and all 48 paid lessons hold 45, so a per-row value carries no information. If a future surface shows it, the text must read "About N min" (an estimate), never "N mins".
- **Skills derived from concept chips.** Concepts are one per lesson (9-10 per module, including "Apply (combine)" and "Capstone (Draw)"), so they cannot give the sheet's 5 skills (sheet:168-173). Skills are authored (CT-1).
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
| Sharing switch | `MyWall.shareIntent`, `consent`, `state`, `publicNow`, `hiddenReason` (§9.3) | Rendered only when `portfolioPublic()` is true (the server's `public` flag; true on the DEV mock). Before PR-7 the child sees no switch, so nothing promises a link that does not work yet. `role="switch"` "Anyone with my link can see my wall", with a polite live state line: **private** "Only me and my teacher"; **asking** "Waiting for a grown-up. Your teacher will give you a paper for home."; **ready** "Your grown-up already said yes. Turn sharing on when you're ready."; **public** with `publicNow` "Anyone with your link can see it."; **public** with `hiddenReason: "report"` "Your wall is hidden for now. Your teacher is checking it."; **public** with `hiddenReason: "no_piece"` "Your wall goes public when your teacher says yes to a piece."; **public** with `hiddenReason: "link_retired"` "Your wall is private for now. Your teacher is getting you a new link.". `"report"` is set only by a wall-level report (§4.7 item 8); a piece report hides only that piece and does not change this line. `"flag_off"` never shows, because the switch is not rendered when the `public` flag is off. `"class_ended"` and `"student_deleted"` never show either, because a child cannot sign in to an ended class (§4.10) or as a deleted student (`playAuth.ts:73-74`); `"teacher_inactive"` (D34) can reach a signed-in child. For all three the line falls back to "Only me and my teacher". The child payload never says "declined" or "no": a recorded No turns intent off and is sent as private (P22, §9.3). Turning it on needs a wall name; turning it off is instant |
| My link | `MyWall.linkId` | The payload carries `linkId` only when `state === "public"` (B4, §9.3); the UI shows Copy, `WallQr` and "See it as others will" (`getMyWallPreview`, §9.3) only when `publicNow` is also true. Hidden otherwise |
| One-time banner | a status change on **any** submission of that module, not only `latest` | C-Yes "It's on your wall", C-Note "Your teacher sent a note", "Your teacher took this down: {reason}" (CT-9 copy). A take-down of an older live try while a newer try is pending still shows its banner. Seen key: `classlab_portfolio_seen:<studentId>:<submissionId>:<status>` (localStorage in try/catch; if the key is lost, the banner shows again) |
| Module cards | one per `scope.modules`, in scope order | P-18 bar "d of t lessons" (`moduleCounts`), state line (table below), and the piece preview (`PieceView`, audience `child`) once a submission exists (flow: shot:14; `MyWall3` is superseded) |
| Empty (nothing sent yet) | no submission in any scope module | Follows `Empty3` (C7) for flow only. One line above the cards: "Your wall is waiting. Finish the last lesson of a module and send it to your teacher. It goes up here." The module cards and bars stay, and each shows its state line and action. The screen's single gradient CTA is the first card's action ("Open Lesson {n}", or "Send to my teacher" when ready); if no card has an action, there is no gradient CTA and a secondary "Go to Projects" links to `/home`. Empty3's "Finish a project", "Go to my projects", the placeholder tile and the emoji are not used |
| Error | port read failed | "Your wall didn't load. Try again". Never a blank wall that looks real |
| DEV ribbon | mock | always shown on the mock |

**One gradient CTA on My wall.** Only the first card in scope order that has an action renders it as the gradient primary; every other card's action is secondary. This holds in every state, not only Empty (a Grades 6-8 child with both modules ready sees one gradient).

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

`latest` is the newest submission of the module. A take-down of an older live try never changes a newer try: if try 2 is `submitted` or `sent_back` when try 1 is taken down, the state stays `with_teacher` or `note`, the live piece is gone, and the banner above reports the take-down. `resend` is allowed only on `latest` (§4.5).

**C-NewTry copy** reads "Everything you made stays saved." The prototype's "You keep your stars and XP." (Proto:277) is not used (P7), and the WP5 check asserts that this DOM contains no "stars".

**Design sources.** `Note3` (C4) and `NewTry3` (C5) set the order of the flow only; their look is superseded by §7 and the §3 rules (no emoji). Note3's secondary "Start a new try instead" is **not** built: under D17 a note is fixed and resent within the same try, so C-Note's secondary is "Change the line only". C-NewTry is reached only from `on_wall`. It keeps NewTry3's try strip ("Try 1 kept · Try 2 this one · Try 3 last one") and the lines "Your first try is saved. Your teacher can still see it." and "Your wall piece stays up until your teacher says yes to the new one." (the wording follows the P-17 supersede in §4.4), plus "Everything you made stays saved."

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

**Tabs.** `RoomTabs` shows on paid rooms only, and only when the portfolio is on: **Class** (today's view) · **Work to check · N** (N = submissions in `submitted`) · **Walls · N** (N = open reports, hidden at 0). It deep-links with `?tab=check|walls` and follows the ARIA tabs pattern with arrow keys. The tab uses the room page's two-column shell (`RoomDetailPage.tsx:210`).

| Element | Data source | Behaviour |
|---|---|---|
| Queue rows | `listRoomQueue(roomId)` | First name · grade · module · Try {tryNo} of 3 · wall-state pill · "waiting 2 days". Grouped by module, oldest first within each group by the latest revision's `submittedAt`; chips only when the queued items span more than one module (§5, E23). A neutral pill marks a resend (revision > 1): "Fixed after your note" when `QueueItem.previousStatus` is `sent_back`, "Fixed after a take-down" when it is `taken_down` (§9.3) |
| Card header | roster name and grade (teacher only), `wallName` or "No wall name yet", module, final lesson, wall state pill | Pill text by `wallState`, `publicNow` and `consent`: private → "Private"; asking → "Waiting for a parent slip"; ready → "Parent said yes · sharing off"; public → "Public" only when `QueueItem.publicNow` is true, otherwise "Public · hidden: {reason}" from `hiddenReason`, the same text as the Walls "Now" column (§3.6, §4.7 item 8); declined → "Parent said no" when `consent` is `no`, "Withdrawn" when it is `withdrawn`, matching the Walls "Parent's answer" column (teacher only; the child sees private, P22). Sharing intent and slip state are one derived pill, not two badges, so they cannot disagree |
| Try line | `tryNo`, `revision`, `previousStatus` | "Try 2 of 3 · fixed once after your note" |
| Piece | `PieceView`, audience `teacher`, inside `<div data-theme={look?.theme ?? "light"} className="sd-root">` | Sheets: the `For` line is greyed with "not shown on the wall", each field has a "Hide this line" toggle, and there is a teacher-only "Original file" link (signed URL, attachment). In DEV it is marked "live file, not a frozen copy" |
| Teacher-only context | `QueueItem.originalUrl` today | Shown for judgement only and never part of any public projection. v1: the sheet's original PDF (above). When a maze-run or doodle-exhibit freezer is added, its frozen blocks or code snapshot renders here, under a "Not shown on the wall" label |
| As the public will see it | `projectPublicPiece(frozen, hiddenFields)` (`lib/portfolio/project.ts`, pure, WP4b), the same field projection the server's `toPublicPiece` mapper applies (§6 rows 5-6; an api copy with a parity test on shared fixtures, WP8), applied client-side to the current toggles | A toggle (default on, in the right column) renders `PieceView` audience `public` with the caption and the `wallNote` draft inside `WallView`'s piece frame, under the wall name or "No wall name yet". It is exactly the public card, and it updates live as lines are hidden. For a Grades 6-8 sheet it is the fields card (D19), never the PDF or a PNG |
| Caption | `submission.caption`, in quotes | Name warnings are highlighted, case-insensitively unless the name is also a common word (§6 row 9, B2); a classmate's name needs the confirm on Approve (§4.4). "Checked: no links, emails or long numbers" |
| Replaces | the module's live piece | "Replaces what's on the wall now" + a small preview |
| Earlier tries | `QueueItem.earlier`: every prior submission for this student and module, tries and revisions, newest first | collapsed, read-only; a purged try (`frozen: null`, `purgedAt` set) shows its try line, dates and status with "Piece removed after 90 days" (D24, §4.11) |
| Required tick | — | "No real names, faces, schools or contact details of anyone, including this child, in the piece, the caption or my note." Resets for every card (S3). The field stays `checks.noPersonalDetails` (§8.3) |
| Note for the wall | `wallNote`, optional, up to 140 | Approve only, with the hint "Anyone with the link can read it · No names, including yours". **Never pre-filled from a return note** (S2). Runs the §6 row 9 validator as the teacher types: the child's own name, the teacher's own name and the room name are refused; classmates' names are highlighted live in the field as the teacher types, with the same case-insensitive match as the caption (B2), and need the confirm on Approve (§4.4) |
| What to fix | `returnNote`, required to send back, up to 500 | Hint "Only the child sees this". May be pre-filled only from the previous *return* note |
| Approve (primary) | — | Disabled until the tick is set; the reason is linked with `aria-describedby`. When `QueueItem.publicNow` is true the label is "Approve · goes public now" with the line "This wall is public. Anyone with the link sees this piece as soon as you approve."; otherwise "Approve · on wall (private)". `publicNow` is false before PR-7 and whenever the flag is off, so the "public" label never shows before a public page exists. If the server answers `names_unconfirmed`, the card shows "This mentions a real name: {names}" (from `PortfolioError.details.names`, §9.3) with a "These are not real people / I've checked" confirm that resends with `namesSeen` |
| Send back (secondary) | — | Refuses an empty note |
| After an action | — | Focus and selection move to the next item. When the queue is empty: "Nothing to check right now" |
| Refresh | the room page's 9 s poll of visible tabs (`RoomDetailPage.tsx:61-67`) | No realtime; the draft tables have no teacher RLS policies |
| Stale | `frozenSha` | A 409 `stale_preview` shows "This piece changed. Reload it." |

There is **no bulk approve**. Each review call carries one id, and the ADR records why.

### 3.6 Teacher "Walls" tab, a roster with one row per child (WP6)

This replaces the prototype's "On walls" piece list (`OnWalls3` = G2, Proto:294, shot:12), a list of pieces that cannot say who is public or why (design README.md:72, REVIEW §1.3). Do not build from those screens. Only its per-piece **Take down** carries over, as the Live pieces cell. This tab answers "what of my class is public right now". Sort it so Public and Reported rows come first.

| Column or action | Data source | Behaviour |
|---|---|---|
| Child · wall name · wants to share | `RoomWall` | "Asked again after a no" when `askedAgainAfterNo` (§4.7 item 7, §9.3) |
| Parent's answer | `consent`, `consentExpiresAt` | No slip yet / Parent said yes (until {date}) / Parent said no / Withdrawn / "Slip expired {date}: print a new one" (for `consent: "expired"`: the §4.8 "Consent expires" row and D21; the label comes from the completeness pass, item 21) |
| Now | `state`, `publicNow`, `openReports` | Private / Waiting for a slip / Parent said yes · sharing off / Public (only when `publicNow`) / Public · hidden: {reason} (state public, `publicNow` false) / Reported |
| Live pieces | `RoomWall.livePieces` + `RoomWall.live` (§9.3) | One chip per live piece, "{module title}". Each chip has **Take down**, which opens the §4.6 reason picker (`personal_detail`, `not_finished`, `grown_up_asked`, `other`) and calls `takeDown`; the confirm states the latency (§4.13). 0 live pieces: "—" |
| **Print consent slips** | rendered only when `portfolioPublic()` is true (the server's `public` flag), like Slips returned and Print link cards; before PR-7 no slip goes home promising a page that does not exist. The flag is switched on only after the verify-release noindex assertion passes on prod (§4.13), so the slip's "not shown in search engines" line is never printed unverified. Client-only print (`ParentSlip.tsx`, the `window.print` + `@media print` pattern from `GhostMapModal.tsx:69,83`) | A class set for every child with no answer, or one child's slip. **Nothing is stored at print time** |
| **Slips returned** | `SlipsReturnedDialog` → `recordParentAnswers` | The teacher ticks children and picks Yes or No for each, re-enters their password **once per batch** (`signInWithPassword`, `AuthGate.tsx:239`), and confirms "I have these signed slips in my hand." |
| **Print link cards** | children whose `publicNow` is true | `LinkCard.tsx`. Enabled per child only when `publicNow`; otherwise the row note "Not public yet: {reason}" (sharing off, no approved piece, hidden by a report), so a family never gets a card that opens an empty page. Flagged "Print a new link card" after any rotation |
| Withdraw | `withdrawConsent` | Confirm. Consent is withdrawn (`withdrawn`), the link retired, the child's intent turned off, the wall private at once |
| Make wall private | `makeWallPrivate` | Turns the child's intent off only; the consent is kept (P13) |
| Make a new link | `rotateLink` | The old link becomes unavailable; the card is flagged for a reprint |
| See it as the public will | `/rooms/:id/walls/:studentId`, `getRoomWallPreview` → `{wall, publicNow}` (§9.3) | `WallView` of the field projection and the per-piece checks, skipping the wall-level visibility checks, so a not-yet-public wall still shows its content. Banner from `publicNow`: "Preview: not public yet" or "Public now" |
| Reported | `openReports`, `resolveReport` | Shows the reason. A piece report offers **Restore** (same link) or **Take down**; any other wall-level report (no `moduleId`) offers **Restore** or **Make wall private**. A `grown_up_stop` report is always wall-level but never offers **Make wall private**: it shows "A grown-up asked to stop sharing" with only **Confirm stop** (consent revoked, link retired, intent off) or **Restore** (consent and link both kept, no reprint) (B1, §4.8) |

**Mixed-grade line** in the room header (WP3b, layout): "This class has Grades 2 and 4. Every child sees the lessons you open here." It shows only when the roster's grades span more than one band.

### 3.7 Teacher room card: `RoomsListPage` `ClassroomCard` (`:232-270`), owned by portfolio

The title and count rows ship in **PR-0** (the PR-A1 hunk, folded in because removing the `RoomsListPage.tsx:16` import breaks `:234` and `:268`, §10.5). The pill and badge ship in PR-5; D10 in PR-A2.

| Element | Data source | Behaviour |
|---|---|---|
| Module title | PR-0: `paidModuleOf(room.projectId)` (the active lesson). PR-A2: `room.moduleId` | Never the hard-imported `coding-fundamentals.json` (`:16`, `:234`, `:268`) |
| Count | PR-0: "{completedLessons} opened". This number is the unlock count (`rooms.routes.ts:88-94`) | No denominator, never "/10" |
| D10 | PR-A2: `finishedByAll` | "5 opened · 3 finished by all 14". With 1 student: "5 opened · 3 finished". With 0: "5 opened" |
| Grades | `students[].grade`, already selected at `rooms.routes.ts:59` | "Grade 4" or "Grades 4-5" |
| Waiting pill | `summarizeRooms()` (portfolio on) | "1 reported · 3 to check · 2 waiting for a slip", reported first; each part hidden at 0, the pill hidden when all are 0. Links to `/rooms/:id?tab=walls` when anything is reported, else `?tab=check`. Rendered through a prop slot (E14) |
| Rooms nav badge | `useTeacherWaitingTotal()` (portfolio export; TopNav is a layout edit) | Sum of `toCheck + reported`. 0 when the portfolio is off. Fetched on mount and on `visibilitychange` |

### 3.8 Public wall, `/p/:linkId`

This is the separate public shell (§7), shipped in PR-7. In DEV it is reached at `/public-wall.html?l=<id>`. Flow: shot:20; `Main3` and `Phone3` are superseded.

| Element | Data source | Behaviour |
|---|---|---|
| Theme | `PublicWall.theme ?? "light"` (D2) | The visitor's storage is never read |
| Header | avatar `avatarId` 0-8 (`lib/profile.ts:7`) or a neutral ClassLab mark; "Hi, I'm {wallName}!"; the fixed line "Here's what I've built with code so far. Come and take a look!" (Suneet, 2026-10-29, `WallView.tsx:33`; replaces "My final pieces from ClassLab. My teacher checked each one.", Proto:415) | No bio, grade, count, teacher name or room name |
| Pieces | `pieces[]` in module order | Caption; "From my teacher" (a text label, no star emoji: sheet:584) + `wallNote` when present. No teacher name, signature or room name is ever added. `PieceView` with audience `public`; "See it" → the piece page |
| Footer | — | "Report a problem" (§3.11). "Not shown in search engines" appears only after the header is verified live (§4.13) |
| States | — | Loading skeleton. Any miss: §3.10. Network error: "This page didn't load." Rate limited (HTTP 429, §6 row 13): "Lots of visits from this network. Try again in a few minutes." |

### 3.9 Public piece, `/p/:linkId/:moduleId`

| Element | Data source |
|---|---|
| Module title · piece title ("My Exhibit", "My Agent Card", "My Results Sheet"; `FrozenPiece.title`, copied at freeze) · "Made in {Mon YYYY}" (`madeIn`, month precision only; the server takes it from the month of `frozen.frozenAt`, never `reviewedAt` or `submittedAt`, pinned in the mapper test) | public payload |
| Piece | `PieceView`, audience `public`. The Hatch exhibit card is rendered from frozen JSON. A sheet is a **card built from its fields**: `For` reads "a person I know" (rule) and hidden lines read "Left out by my teacher" |
| Stats | `FrozenPiece.stats`. Hatch: "Version N", "M of T matched". Sheets: none (no invented number) |
| Caption, "From my teacher" | public payload |
| No download, no "Watch it run" | No kind has a runner in v1 |

### 3.10 Unavailable

One page and one response serve every miss: private, asking, ready with sharing off, declined, empty (no approved live piece), taken down, unknown, retired link, archived room, deleted (soft-deleted) room, open report, expired consent, deleted student, malformed id, or a DB error.
- `/api/public/wall/:linkId` and `/api/public/piece/:linkId/:moduleId` answer HTTP 404 with the body exactly `{"status":"unavailable"}`. The `/p/*` document itself is the static `public-wall.html` shell, served by the PR-7 rewrite with the same status and bytes for a hit and a miss. Only the API result decides what it renders, so the document's status never reveals whether a wall exists. Both carry the §4.13 headers (`X-Robots-Tag: noindex, nofollow, noarchive, noimageindex`, `Cache-Control: no-store`, `Referrer-Policy: no-referrer`).
- The same headers on every miss.
- The same timing floor: at least 250 ms plus 0–50 ms of jitter.
- Page text: "There's nothing to see at this link." + "Go to ClassLab".
- Design source: `Private3` (P5), layout only. Its copy ("This wall is private right now… young maker… ask them", `Private3` and Proto:406-407) is replaced, because it says a wall exists and would be wrong for unknown, retired or malformed ids. No "private", "wall", "young maker", "teacher" or "ask them"; no lock, avatar or emoji.
- A rate-limit answer (429, §6 row 13) is not a miss and is decided before any lookup, for every link id alike. When an IP is over both the hit limit and the miss limit, the 429 wins (§6 row 13 gives the order).

### 3.11 Report a problem (public shell, PR-7)

A footer link on the wall and the piece page opens one small form. `PublicWallClient.report` posts it (§4.9).

| Element | Behaviour |
|---|---|
| Reason (required, radio) | `personal_info` "It shows someone's personal details" · `unkind` "Something on it is unkind" · `not_theirs` "This isn't this child's own work" · `grown_up_stop` "I'm this child's grown-up: stop sharing" · `other` "Something else". On the piece page the report names that piece's `moduleId`; on the wall page it names none (a wall-level report). `grown_up_stop` is always wall-level, from either page: the form sends no `moduleId` with it, and the server ignores one if sent (§4.9 item 2, B1) |
| Note (optional) | up to 300 characters, plain text, with a counter. Nothing else is asked: no name, email or phone |
| Send | one button. No CAPTCHA in v1; the §4.9 brakes apply |
| Confirmation | the same for every reason except `grown_up_stop`, and shown for an unknown or retired link too, because the endpoint always answers `{ok: true}`: "Thanks. A grown-up at ClassLab will look at it." For `grown_up_stop`: "Thanks. Anything shared at this link is hidden now. If it is your child's, their teacher will check with your family." Both are worded to be true for every link id, including an unknown or retired one (where nothing is shared, so nothing needs hiding), so neither reveals whether a wall exists |
| Copy approval | CT-9 (with the take-down reason copy) |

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

   The piece key is the module id, not the submission uuid. A uuid would break every piece link sent to family each time an approved resend supersedes a piece. The module id reveals nothing that the wall page does not already show (the module title). It is never a lesson slug. `moduleId` is checked against the catalog's module-id set before any DB call; any other value takes the single unavailable path (§3.10). A piece link after a take-down is unavailable until a new try in that module is approved, and it then shows that piece, which the standing consent covers (D21).
6. The link is never derived from the wall name, `profile.handle` or the play token. A play token is 22 base64url characters (`tokens.ts:16-18`), so it fails the regex on both length and alphabet. Consent Q7's "48-char token" is wrong. No route, query or log key is ever keyed by `wall_name`.

### 4.2 Wall name
1. The child picks a wall name on My wall (NamePick, the first time) or when turning sharing on.
2. `rollWallNames(n)` is a pure client function in `wordlists.ts`. It draws from about 40 curated adjectives and about 40 animals or objects. A unit test enumerates every pair against a pair blocklist.
3. `chooseWallName(name)` behaves as follows.
   - The server re-validates the name against its own copy of the lists, which has a parity test.
   - The database checks `^[A-Z][a-z]+ [A-Z][a-z]+$`, at most 32 characters, with a partial unique index on `(class_id, wall_name)`.
   - A clash returns `409 name_taken_in_class`. The client then offers the next candidate with "Someone in your class just took that one".
   - Uniqueness inside a class is for telling children apart on the Walls roster, on printed link cards and when classmates compare walls. It is not a security property, because the wall name never appears in a URL, a lookup or a public route parameter. The public API never looks up a wall by name. Across classes, names repeat freely.
4. Renaming is allowed at any time and never changes the link. A child can commit at most 10 names per day (`rateLimit`, keyed by student id). The 11th answers `429` with `PortfolioError` code `rate_limited`, and NamePick shows "You've picked enough names for today."
5. `profile.handle` is client-only, in the persisted browser store (`store.ts:49`, `:573`). It is seeded from the roster name by `sanitizeHandle(studentName)` (`store.ts:732-733`, `lib/profile.ts:130-133`), so it is usually the child's real first name in lower case. `profile.tag` is 4 digits from `Math.random` (`lib/profile.ts:125-127`, `store.ts:574`). The server stores neither. Neither is ever read, sent or shown by portfolio code or any portfolio surface; `scripts/check-portfolio-imports.mjs` enforces this (§6, row 5).

### 4.3 Submit and freeze

**DEV mock**
1. Tap Send. The adapter calls `previewPiece(moduleId)` through the injected `snapshot(moduleId)` (E10).
   - Hatch: `await useStore.getState().loadBlipCarry("blip-l9-drop-day")`, then `freezeHatchExhibit(hatchRows(projects, blipCarry), classes)`.
   - Sheets: read the last saved `*_final.json` output. That file exists only after CT-4, which lands after PR-S (§10.7). Until then the DEV sheet path, its freezer tests and the sheet fixtures use a **synthetic** `*_final.json` input, committed as a test fixture: the CT-4 shape (`json.dump(dict(sections))`) with made-up values and no real person, fed through the real freezer. It is replaced by a real lesson run once CT-4 merges. So the WP4b and WP5 sheet checks never block on PR-S.
   - A refusal is returned as listed in §3.4.
2. `submit({moduleId, caption, newTry?})` validates the caption (`text.ts`), enforces the try rules (§4.5), and deep-clones the piece plus its sha256 into `classlab_portfolio_mock_state`.
3. It writes **nothing** to `projects`, `profile` or `PUT /progress`. A spy test proves the adapter never calls `setState` or `saveProject`, and the harness counts 0 `PUT /progress` requests.

**Real flow (WP8, PR-6)**
1. The client calls the injected `flushSaves(moduleId)`, which awaits `saveProject` for the final lesson and its blip siblings. This is needed because the teach-final exit at `ProjectWorkspacePage.tsx:2458` does not await, and the server save is debounced by 500 ms (`store.ts:2447-2457`).
2. `POST /api/play/portfolio/submit {moduleId, caption, newTry?}`. Identity comes from `req.student`. The server's `FREEZERS` registry maps each module to its final lesson and kind, so the client never names a project.

   2a. **Source rule.** The submit request carries no piece content (no bytes, JSON or base64). The server reads everything it freezes from the student's own stored rows and files, keyed by `req.student` and the FREEZERS entry, and refuses any extra body field (Zod `.strict()`).
3. The final lesson must be in `unlockedProjects` and have `completed_at` set. Otherwise the server returns `409 not_saved_yet`, and the client retries once.
4. The freezer runs.
   - **Hatch:** select `extra->hatch` for the student's `blip-%` rows, then call the shared `freezeHatchExhibit` (a server copy with a parity test). The source is the latest `kind: "exhibit"` note of `blip-l9-drop-day` (`HatchStage.tsx:3283`). The freezer copies only the allowlisted fields in §9.3. It never copies `visitorArtist`, `visitorRunId`, `repairRunId` or `reportNoteId` into `frozen`. If the note's `modelId` is not the latest model, it refuses with `stale_exhibit`.
   - **Sheet:** read `<lesson>/outputs/*_final.json` (content task CT-4, which lands only after PR-S, B3). Keep only a per-lesson label allowlist, pinned in the freezer test. agent-l10-handover: For, Job, Not doing, Steps, Always asks, Runs alone, When wrong, If broken. m8-l10-ship-day: What it does, Tested on, Pass rate, How it is graded, How much it wobbles, What it costs, When it breaks, Where it fails. Cap each value at 300 characters. `hidden: "rule"` applies to the agent card's `For` only; the results sheet has no `For`, and every one of its lines is teacher-hideable. Copy the original PDF to the **private** bucket at `portfolio-frozen/<submissionId>/original.pdf`, teacher-only.
     - The copy is made server-side inside submit, from storage (`students/<id>/<project>/outputs/<file>`, `play.routes.ts:714-716`, `:816`), never from client-sent bytes. The source path is stable and upserted on every rerun (`storage.ts:22`), so a later copy would capture different bytes.
     - The copy uses a new helper that takes the bucket explicitly. It never calls `uploadToStorage`, which is hardcoded to `class-lab` (`api/_utils/storage.ts:5`). If `portfolio-frozen` is missing, the freezer returns 503 `PortfolioUnavailable`, and there is no fallback to `class-lab`. A freezer test asserts that no `class-lab` write happens.
     - Neither `QueueItem.originalUrl` nor any public payload ever carries a `students/…/outputs/…` URL. `originalUrl` is a 300 s signed URL of `portfolio-frozen/<submissionId>/original.pdf` only.
5. Insert the `portfolio_tries` row for a first try or a new try. Insert the submission with `frozen jsonb` and `frozen_sha256`, and return it, so the child sees exactly what the teacher will see.
6. The ADR states the limit honestly. A play-token holder can PUT any ledger (`play.routes.ts:174-177`) and upload any output bytes (`play.routes.ts:814-816`, stable path upserted per run, `:675-687`), so the freeze does not prove the lesson produced the content. It proves that the teacher reads exactly what gets published, through allowlisted fields with capped lengths.

### 4.4 Review, approve and supersede
1. Approve sends `review(roomId, id, {action: "approve", wallNote?, hiddenFields?, checks: {noPersonalDetails: true, namesSeen?}, frozenSha})`.
2. **Name check, in the route, before calling `portfolio_review`.** The route re-runs `api/_utils/portfolioText.ts` on `wallNote`; a refusal returns 422 `wall_note_name`. It then computes classmate-name matches in `caption` + `wallNote` from the roster (§6 row 9). If there are any, it requires `checks.namesSeen` to equal that set, or else returns 409 `names_unconfirmed` with the matches. The confirmed set goes into the audit row's `after`. There is no free-text override reason.
3. The SQL function `portfolio_review` does the following in one transaction:
   - checks `ownedActiveRoom`, meaning `teacher_id` matches and `archived_at` is null;
   - checks that `frozenSha` matches, else returns `409 stale_preview`;
   - checks the tick: the database requires that an `approved` row has `checked_no_personal_details_by` set;
   - moves the old approved row for that student and module to `superseded`;
   - sets the new row to `approved`;
   - writes `reviewed_by` and `reviewed_at`, plus an audit row.
4. If the wall is public, the piece is public on the next read. This is the accepted consequence of D8, and the slip says so.
5. Send back writes `returnNote` (required by a database check) and status `sent_back`, and keeps the same try.

### 4.5 Resend, new try and the 3-try limit (D9)
1. Opening or finishing the final lesson spends nothing. Try 1 is implicit.
2. A try is spent when its **first submission** is inserted, inside the submit transaction. A try that is started but never sent does not count.
3. `resend(id, caption?)` after `sent_back` or `taken_down` creates revision + 1 of the **same try**. It is allowed only when `id` is the module's latest submission; on an older one it returns `409 not_allowed`. It re-freezes the current live state, so fixing the piece takes effect, and uses the given caption or the previous one. Resends within a try have no cap on `revision`. They cannot flood the queue, because only one submission per (student, module) can be `submitted` at a time (partial unique, §8.3).
4. A new try is offered only from `on_wall` (D17). `submit({newTry: true})` sets `try_no = max + 1`. It is refused at 3 ("No new tries left") and while any submission is pending.
5. Approving the new try supersedes the old one (P-17). The old one stays visible to the teacher under Earlier tries until the D24 purge, 90 days after the supersede (§4.11). After the purge, the row keeps its try line, dates and status, and shows "Piece removed after 90 days" in place of the preview.
6. A try never resets the lesson. Completion stays "finished at least once" (portfolio PLAN B5) by construction.

### 4.6 Take-down
1. The teacher calls `takeDown(roomId, id, {reason, note?})` on a live piece, from the Walls tab's Live pieces cell (§3.6) or from a Reported row. The reason is one of `personal_detail`, `not_finished`, `grown_up_asked` or `other`.
2. The status becomes `taken_down`. The public read returns unavailable at once. The frozen copy is **kept**, privately, for the teacher (P-17), and the child sees a banner with the reason in plain words.
3. The child can fix the piece and resend it as a revision of the same try, which spends no try. There is no "put it back": republishing always needs a fresh approval.
4. An older superseded piece does not come back.
5. A take-down of the live piece never touches a newer try. If try 2 is `submitted` or `sent_back` when try 1 is taken down, try 2 keeps its status, the module has no live piece until try 2 is approved, and the child's banner reports the take-down (§3.3). Try 1 cannot be resent, because only the latest submission can (§4.5).
6. Hard deletion happens only through the audited C3 path (§4.11).

### 4.7 Going public: the parent's slip (D4, D8) and the link card
The prototype parent screens shot:17-19 and `Parent3` are not built (D4).

1. **Child.** The child picks a wall name and turns sharing on, which calls `setShareIntent(true, {theme, avatarId})` and captures the look for D2. `syncWallLook()` re-sends the look on later My wall visits if Settings changed it.
2. The derived state follows the §9.3 `WallState` table, computed on the server only: `asking` when intent is on with no active consent, `ready` or `public` when there is one. `public` is not the same as "anyone can see it": that is `publicNow` (item 8).
3. **Teacher:** Walls → **Print consent slips**, as a class set. `SLIP_VERSION` and the text live in `client/src/lib/portfolio/slip.ts`, mirrored in `docs/portfolio/consent-slip.md`. One sheet has two parts:
   - **The top part stays at home.** It says what sharing means and how to stop: tell the teacher, or on the wall page press Report a problem and choose "I'm this child's grown-up: stop sharing". It gives the ClassLab support address (D23), and says the teacher keeps the strip.
   - **The return strip** carries the child's first name, the room name, Yes/No boxes, the grown-up's signature and date, and the version. **No link, no QR, no code.**
4. Strips come back. The teacher opens **Slips returned**, ticks the children, picks Yes or No for each, re-enters the password once and confirms. `recordParentAnswers` then writes `portfolio_consents` rows: `decision`, `slip_version`, `recorded_by` (`req.userId`, never taken from the body), `recorded_at` and `expires_at`.
5. If the child's intent is on and the answer is yes, the state is `public`. The wall is visible on the next read once `publicNow` holds (item 8), and the child then gets a one-time "Your wall is shared!".
6. **Teacher: Print link cards** for the children whose `publicNow` is true (intent on, an active yes, an approved live piece and every other item 8 check; §3.6). A yes alone is not enough: until `publicNow` holds the row shows "Not public yet: {reason}" and no card prints, so a family never gets a card that opens an empty page. A card carries:
   - the wall name;
   - the QR and `/p/<linkId>`;
   - how to stop sharing.

   It carries **no real name, teacher name or room name** (S4). The first name is printed only on a cut-off margin, for handing the cards out.
7. A **No** answer looks to the child exactly like private (P22): recording it turns the child's intent off, the child payload sends `private` (§9.3), and the teacher's row says "Parent said no". If the child turns sharing on again after the No (`share_intent_changed_at` later than the No's `recorded_at`), the row says "Asked again after a no" (`RoomWall.askedAgainAfterNo`), and the teacher may print a new slip.
8. **Public is computed at read time and never stored.** `publicNow` (§9.3) is true only if all of these hold:
   - the child's intent is on;
   - consent is yes, not revoked and not expired;
   - the link is live;
   - the class is not archived and not soft-deleted (`classes.archived_at is null and classes.deleted_at is null`, `006a_org_projects_audit.sql:123-125`);
   - the student is not deleted;
   - if D34 is accepted, the room's teacher is active;
   - there is no open wall-level report on the wall (a report with no `moduleId`, which includes every `grown_up_stop`). A piece report does not fail this check; it hides only its piece (the per-piece rule below);
   - at least one approved live piece exists;
   - the `PORTFOLIO_PUBLIC` flag is on.

   The server sends `publicNow` (and `hiddenReason` when state is public but `publicNow` is false) on `MyWall`, `RoomWall` and `QueueItem`. Every surface that says or implies "public" reads it: the child's state line and My link (§3.3), the Approve label (§3.5), the Walls "Now" column and link cards (§3.6), and the slip and Slips returned controls, which also need the server `public` flag (§3.6).

   **A piece renders** (on the wall and at `/p/:linkId/:moduleId`) only if the wall passes every check above at that request, and also: the submission's `status = 'approved'` (so not `superseded`, `taken_down`, `sent_back` or `submitted`); `submission.student_id = wall.student_id` and `submission.class_id = wall.class_id`; `module_id` matches the URL; and there is no `open` report on that (wall, module). These checks are re-run on every request inside one query (`toPublicWall`/`toPublicPiece`). Nothing is cached and no `is_public` column exists. A piece that fails any check is a §3.10 miss.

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

Your child's teacher keeps this strip and enters your answer in ClassLab under their own account. ClassLab records who entered it and when.

To stop sharing at any time: tell the teacher, or open the wall, press Report a problem and choose 'I'm this child's grown-up: stop sharing'. It goes private straight away. ClassLab support: [address].

Return strip: [first name] · [room name] · [ ] Yes, the wall can be shared · [ ] No, keep it private · Grown-up's signature · Date · Version 2026-11-v1 · Please return this strip to your child's teacher."

### 4.8 Turn off, make private, withdraw, rotate

**A link never outlives the consent it was shared under.** Every way a consent ends retires the live link, and a new link is minted for the next Yes.

| Action | Who | Effect on intent | Effect on consent | Link |
|---|---|---|---|---|
| Switch off | child | off, instantly | kept | kept |
| Make wall private | teacher | off | kept; the child can turn it back on | kept |
| Withdraw | teacher (the parent asked) | **off** | revoked (`withdrawn`) | **retired** (`consent_withdrawn`) |
| Teacher records a No (no earlier Yes) | teacher | **off** | a `no` row | kept (nothing was ever released) |
| Teacher records No over an earlier Yes | teacher | **off** | revoked (`answer_changed`) | **retired** (`consent_withdrawn`) |
| Make a new link | teacher | — | kept | **retired** (`rotated`); the replacement is minted in the same transaction, so a public wall stays public on the new link at once; a link card reprint is flagged |
| Slip scope widened | system | — | revoked (`scope_changed`) | **retired** (`scope_changed`) |
| Consent expires (12 months, D21) | system | — | revoked (`expired`) when the next consent is recorded | **retired** (`consent_ended`), applied in `portfolio_record_consent` before a new Yes is written; until then the expired consent is already a read-time miss |
| Report "I'm this child's grown-up: stop sharing" | anyone holding the link | — | kept; the wall is hidden at once (open report, reason `grown_up_stop`) | kept |
| Teacher **Confirm stop** on that report | teacher | **off** | revoked (`report_grown_up`) | **retired** (`report_grown_up`) |
| Teacher **Restore** on that report | teacher | — | kept | kept (no reprint) |
| Room archived / student deleted | system | — | ended | **retired** (`archived` / `deleted`) |

The link rotates **only** on the rows marked "retired". It never rotates when the child flips the switch, and never on a report, including a `grown_up_stop` report before the teacher confirms (P10, P15, E2, B1). Every retirement sets the roster's "Print a new link card" flag.

- `portfolio_record_consent` with decision yes retires any live link that existed under an earlier, ended consent and mints a new one. The very first Yes keeps the lazily minted link, because no card or copy of it has been released yet (§3.3: My link is hidden before public; §3.6: cards print only after a yes).
- **A grown-up stop from the wall or piece page** (D26, B1) is always wall-level (§3.11) and hides the whole wall at once, through the open `grown_up_stop` report, and raises "A grown-up asked to stop sharing" in the Walls tab. It does not revoke consent and does not retire the link: an unverified claim from anyone holding the link must not trigger an action only the teacher and a parent can undo. The teacher checks with the family, then picks **Confirm stop** (consent revoked `report_grown_up`, link retired, intent off) or **Restore** (consent and link both kept, the same printed card still works). The slip's "It goes private straight away" stays true, because the hide is immediate. An unauthenticated report never costs the family a new slip or a new card.
- **Intent off on every No and every revocation by a teacher.** A recorded No, Withdraw, a No over an earlier Yes, and Confirm stop also set `share_intent = false`, so a child whose grown-up stopped sharing is never shown "Waiting for a grown-up…" and prompted to ask again (P22). The child sees plain private.
- **A retired link** answers exactly like every other miss (§3.10). It never redirects or points to the new link, because a redirect would hand the new link to anyone holding the old one. The child has no "Make a new link": rotating breaks the family's printed card, and only the teacher can reprint it. The child's "I shared it wrong" case is the instant switch-off, and the teacher rotates on request.
- **Student deleted:** no route sets `students.deleted_at` today (it is only read, at `playAuth.ts:73` and `rooms.routes.ts:230`). For a manual soft-delete, the read-time join is what hides the wall (§4.7 item 8), and C3 retires the link.

### 4.9 Report a problem
1. `POST /api/public/report {linkId, moduleId?, reason, note? (up to 300)}`. It uses Zod `safeParse` and always answers `{ok: true}`, even for an unknown link.
2. A valid report **hides the piece it names, or the whole wall if it names none, at once**, through an `open` report row. A `grown_up_stop` report is always wall-level: any `moduleId` sent with it is ignored and stored as null, so it hides the whole wall from either page (B1, §4.8). The hide is applied even when the storage caps are exhausted (S7); the caps limit how many rows and notifications are stored, never the hide.

   2a. A report never changes the child's intent, consent or link. It hides through the open report row only, so Restore returns the wall exactly as it was, with the same link. This includes `grown_up_stop`: only the teacher's Confirm stop revokes and retires (§4.8, B1).
3. Brakes:
   - 5 stored reports per IP per hour;
   - 1 stored report per `(ip_hash, wall)` per day;
   - 200 per hour globally.
4. The teacher's Walls tab resolves each report with `resolveReport` (§9.3): a piece report → **Restore** or **Take down**; any other wall-level report → **Restore** or **Make wall private**; a `grown_up_stop` report (always wall-level) → **Confirm stop** or **Restore** only, never **Make wall private** (§3.6, §4.8, D26). The report row records the outcome (`restored`, `taken_down`, `made_private`, `stop_confirmed`).
5. Notification in v1 is the Walls tab ("Walls · N") and the room-card count ("1 reported", §3.7), which `summarizeRooms().reported` feeds. Email to the room's teacher and to a ClassLab ops inbox, through Resend (`PORTFOLIO_REPORTS_TO`), is PR-7 wiring (D26). The `bug_reports` route proposed in Teacher Q8 is dropped (P15).

### 4.10 Archive
- The public read joins `classes` and refuses an archived room. That check alone is enough even if the next step fails.
- The archive route (`rooms.routes.ts:339-353`) also retires the wall's links and ends consent. This is a PR-6 route change.
- The work is kept privately (P-10).
- `Archived3` (C8, the read-only "Class has ended" screen) is **deferred with PLAN C1** (`docs/portfolio/PLAN.md:128`, §10.6): archived children cannot sign in at all (`playAuth.ts:81`), so nothing can reach it in this programme, and after archive nobody but the teacher sees the child's pieces. When PLAN C1 lands, Archived3's copy changes to match D25: "Your wall is still here" becomes "Everything you made is still saved", and "See it like a visitor" is removed, because the wall is private and its link is retired.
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
- `scripts/verify-release.mjs` gains a HEAD request to `/p/<dummy>` and `/api/public/wall/<dummy>` that asserts the header, run on the preview and on prod. The footer claim appears only after this passes. The slip's "It is not shown in search engines" line (§4.7) depends on it too: `PORTFOLIO_PUBLIC` is switched on in production only after this assertion passes on prod, and slips print only while that flag is on (§3.6), so no slip makes the claim before the header is verified.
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
  - Grouping and order: the queue is grouped by `submission.moduleId`. The room's single `module_id` (`012_paid_classrooms.sql:50`; `rooms.routes.ts:255-257`) is not used, because `unlocked_projects` (`:47`) can span modules. Groups follow the resolved curriculum's `moduleIds` order. Within a group, rows run oldest-waiting first by the latest revision's `submittedAt`. Auto-advance stays inside the current group, then moves to the next group.
  - Module filter chips appear only when the queued items span more than one module. This happens in Grades 1-2 (`coding-fundamentals`, `teach-the-machine`) as well as Grades 6-8 (`build-an-ai-agent`, `ai-inside-your-product`), per `catalog.generated.json`. A Grades 6-8 room with both modules open can hold two pending pieces per child (E23).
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
  - It ships alone as **PR-0** (X2), cut from production, with the card title and count hunk (§3.7). The grade map (D5) is not in it: on its own it changes nothing a child sees, so it ships in the `/home` PR (PR-4, D31).
- **Mixed grades and modules in one room.** One room runs one sequence. Children who need different modules go in separate rooms; per-child unlocks are not in v1. The room header warns when grades span bands (§3.6), and D29 covers the "finished by all" count.

**D10: how "finished by all" is counted** (owner: portfolio, PR-A2)
- A lesson counts as finished when `completed_at` is set on its row. That means the live row: Workstream B is not built, and only if it lands would "finished" become "any attempt".
- "All N" means every **non-deleted** student in the room. The list embed gains `.is("students.deleted_at", null)` (`rooms.routes.ts:59`); the detail view already filters at `:230`. Absent children are counted.
- The per-lesson "12 of 14" on the room page comes from a new `lessonFinished` map on `GET /api/rooms/:id`, passed into LessonSelector's `counts` prop. The selector itself stays a layout file.
- **API-gated.** Until PR-A2 merges, `finishedByAll` and `lessonFinished` exist only in devRoomsMock. Portfolio requests the seed fields via SYNC; layout owns `devRoomsMock.ts`. In production before PR-A2, the card shows only "{completedLessons} opened" (PR-0), and LessonSelector gets no `counts` prop, so no per-lesson number is shown. Never compute D10 on the client from `GET /api/rooms/:id` progress: it holds only the active lesson (`rooms.routes.ts:242`). The list holds only each room's active lesson too, and has no `completed_at` (`rooms.routes.ts:71`, `:94`).
- In a mixed-grade room the same rule applies. Under D12 every child in a room sees every lesson the teacher opens, so "all" is the honest denominator. D29 offers the band-aware alternative.

**Teacher view and child view serve different jobs**

| | Child: My wall | Teacher: room tabs |
|---|---|---|
| Job | collect, send, decide to share (making and owning: each final piece's state, progress, wall name, and the *request* to share; no favourite in v1, D16) | check, approve or send back, record slips, take down, rotate links |
| Sees | own pieces, statuses, tries, and the link only once public | every child's queue, real names, originals, consent state, reports |
| Shared code | `PieceView` and `WallView` only, never a screen | |

The teacher's `/portfolio` was a sandbox list showing dollars (`PortfolioPage.tsx:94,168`). It does neither job, so it goes (D15). The child's `/portfolio` stays (X1, §2); PR-1b removes its `$` early, second in the production-fix order after PR-S (§10.5, D31).

**Teacher `/modules`** (WP3) is a catalogue and preview, not a copy of `/home`.
- The header is "Modules" plus counts by curriculum. There is no greeting, no counters and no "things you ship" (`ModulesHomePage.tsx:42-51`).
- Lesson states are Ready, Teacher preview and Coming soon. Nothing is ever "Locked", and placeholder modules from the overlay are not shown.
- Counts are lessons. `ModulesHomePage.tsx:136` prints "{n} lessons", plus `classesLabel` when there is one; no count says "classes".
- No subtitle fallback (`ModulesHomePage.tsx:93`, `:176`); with no Ships line the card shows no description.
- Skills come from the authored list, without ticks (X3).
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
| 1 | Nothing goes public without a recorded parent yes (P-15, D4) | public read query (WP8); `state` and `publicNow` are derived on the server only (§9.3 table) and the client never derives them (no client `wallState()`); the DEV adapter implements the same table | WP4b adapter matrix; WP8 route tests |
| 2 | A child cannot approve their own sharing | consent is written only by the teacher route (`ownedActiveRoom` + `teacher_id`, password re-entry per batch); child routes can set intent only | WP8 tests; same in the DEV mock |
| 3 | The teacher approves exactly the bytes that get published | `frozen_sha256` checked in `portfolio_review` | 409 `stale_preview` test |
| 4 | The personal-details tick is required | Approve is disabled in the client; DB check `approved ⇒ checked_no_personal_details_by not null`; function argument | unit + SQL lint |
| 5 | No real name in any public payload | `toPublicWall` / `toPublicPiece` allowlist mappers. They never select `students.name`, `teachers.display_name` or the class name; `profile.handle` is never read. `scripts/check-portfolio-imports.mjs` fails on `profile.handle`, `studentSession` or `getStudentToken` under `lib/portfolio`, `components/portfolio`, `pages/portfolio` and `src/public` (no ESLint exists, `client/package.json:11`) | mapper test with fixture names: every roster name, the teacher's `display_name`, the email local part and the class name must be absent from the `/p/*` DOM, `<head>` and JSON |
| 6 | The Grades 6-8 `For` line is never published; the teacher can hide other lines | freezer (`hidden: "rule"`) + `toPublicPiece` | the fixture's `For` value is absent from every `/api/public/*` response |
| 7 | The portfolio never serves, links or embeds a PDF or PNG of a sheet; no blocks or code snapshot is ever in a public payload | no public file route at all in v1. The frozen original is copied to the private `portfolio-frozen` bucket and reached only through a 300 s teacher-only signed URL. The LIVE output the lesson wrote stays in the public `class-lab` bucket at `students/<id>/<project>/outputs/<file>` (`play.routes.ts:714-715`, `:816-819`); no portfolio surface ever links to it, and its existing exposure is row 24's. Note: the student's original `agent_card.pdf`, with the named `For` person, already sits at a stable world-readable URL there (the bucket is `public = true`, `004_library_and_states.sql:58-60`; `play.routes.ts:752`). That exposure is pre-existing. PR-S closes listing and the open writes (row 24, B3); fetch by a known URL stays until D33 | WP6: no public response has `Content-Type` `application/pdf` or `image/png`; no `/api/public/*` response, `/p/*` DOM or `<head>` contains `/storage/v1/object/public/` or any `students/<id>/` path; the mapper test asserts no `blocks`/`code` key in `/api/public/*` JSON |
| 8 | A classmate's drawing never appears on another child's wall | `freezeHatchExhibit` keeps only cards with `collection === "my-hatch"`, `intent === "teach"`, `source === "learner"`, artist unset or `"me"`, and not removed. It drops edit reasons and test-set names, keeps grid counts only (no pixels), and keeps "Partner N" text (`types.ts:74`) | unit test: no b64 from `partner-1..4`, `juno`, `vik`, `bo` or `town-set` |
| 9 | Caption and wall note (both public) | one validator, `client/src/lib/portfolio/text.ts` with an `api/_utils/portfolioText.ts` copy and shared vectors in `textVectors.json`. It **refuses** (never strips) Cc/Cf except U+200D, newlines, URLs, emails, `@handles` and runs of 5+ digits. It counts code points (1–140), matching Postgres `char_length`; no NFKC. Names use one guard for every name list (B2): a whole word of 3+ letters matches **case-insensitively** when the name is not on the common-word list; a name that is also a common word (Will, Hope, Joy) matches only when capitalised, which is the P21/E16 false-positive case. It **refuses** the child's own first or last name (`students.name`, `001_classroom.sql:43`). In the wall note it also **refuses** the teacher's `display_name` tokens (`001_classroom.sql:22`; may be empty), their email local-part tokens, and the room's name: the teacher wrote the note, so refusing has no false-positive cost for a child. Error copy: "Leave your name and the class name off. The wall says From my teacher." Classmates' names (non-deleted `students.name` in the same class, split on whitespace) are matched with the same guard. They are **highlighted** on the review card, in the caption and live in the `wall_note` field as the teacher types, and on approve the server requires the teacher to confirm them (§4.4 step 2) (P21, E16, S3, B2) | vector tests in both packages, including: "me and aarav made it" is refused for a child named Aarav; a lowercase classmate name is matched; lowercase "will" is not matched when Will is on the roster, capitalised "Will" is; DB `check (char_length(caption) between 1 and 140)`; WP6: a wall note containing the fixture teacher's `display_name` or surname, in any case, is refused; a caption or wall note naming a classmate cannot be approved without `namesSeen` |
| 10 | Private notes are never public | separate `return_note` and `wall_note` columns; the mapper ships only `wall_note`; the UI never pre-fills one from the other | WP6: approve a resend whose earlier `return_note` named a classmate, then assert that name is absent from the DOM and JSON (S2) |
| 11 | Unguessable link that does not outlive consent | base58×12 (about 70 bits), DB check + regex parity; rotation rules in §4.8 | 10,000-id test; rotation tests; expired-then-renewed and scope-changed fixtures: the old link stays unavailable |
| 12 | Misses are indistinguishable | own router, link-id regex and moduleId catalog-set check before the DB, one 404 body and header set, timing floor, own error handler (so `err.message` from `api/index.ts:77` never leaks) | byte-identical responses for every §3.10 miss case |
| 13 | Public routes are rate-limited | new `LIMITS`: `publicWallPerIpPerHour` 60, `publicPiecePerIpPerHour` 180, `publicMissPerIpPerHour` 20 (after which every link id answers unavailable, so a miss never reveals a 429 of its own; an IP that is also over the hit limit gets the 429, which is decided first, §3.10), and a global 20× bucket (the `hello:global` pattern, `play.routes.ts:50-59`). Over the wall or piece limit, the IP gets HTTP 429 and the §3.8 "Lots of visits from this network" page for **every** link id, decided before any lookup, so the 429 never tells a hit from a miss; it is never the unavailable body. Every request counts toward both per-IP counters. Order, all before any lookup: the global bucket (429, as `play.routes.ts:50-54` checks it first), then the wall or piece limit (429), then the miss limit (unavailable), then the lookup. So an IP over both the hit limit and the miss limit gets the 429. Inferred, not measured: a whole school behind one NAT address could pass 60 an hour in one lesson; PR-7 revisits the numbers | unit tests, including: over the hit limit, a known and an unknown link id give identical 429 responses; an IP over both limits gets the 429. In-memory per instance is accepted, because the 70-bit id, not the limiter, is what stops guessing |
| 14 | A public view cannot be tied to a child | separate shell with no `store`, `studentSession`, `api` or Supabase import (checked from the module graph by `scripts/check-public-shell.mjs`); `publicFetch` uses `credentials: "omit"` and `referrerPolicy: "no-referrer"`; the server strips `X-Student-Token`, `Authorization` and cookies first, and never calls `touchLastSeen` | server test: a valid student token changes no `last_seen_at` and the body is the same |
| 15 | Not in search engines | `vercel.json` headers, static meta, verify-release HEAD assertion | §4.13 |
| 16 | No cached child data | `no-store` on `/p/*` and the public API; frozen files never at a public URL | headers test; a mapper/route test asserting that no `/api/public/*` or queue response contains the substring `/outputs/` |
| 17 | A report hides at once, even when flooded | public router and the read query | test: caps exhausted, then a report on a fresh link still hides it |
| 18 | A parent can stop sharing without the teacher | the `grown_up_stop` reason hides the wall at once; consent is revoked and the link retired only when the teacher picks Confirm stop, and Restore keeps both (§4.8, D26, B1) | tests: a `grown_up_stop` report hides at once and leaves consent and link unchanged; Confirm stop revokes, retires and turns intent off; Restore returns the same link |
| 19 | Operator kill switches | platform flags `PORTFOLIO_PUBLIC` and `PORTFOLIO_ENABLED`, both defaulting off (`FLAG_DEFAULTS`, flipped only by `scripts/flip.mjs`); `POST /api/admin/portfolio/walls/:linkId/private` gated by `isAdminEmail` (`auth.ts:27-29`), with an **awaited** audit insert (the `logPolicy` pattern, not fire-and-forget `audit()`, `audit.ts:1-7`) | PR-7 preconditions |
| 20 | Archive, deletion and expiry end visibility | the read joins `students.deleted_at is null`, `classes.archived_at is null`, `classes.deleted_at is null` and an unexpired consent, plus the per-piece checks in §4.7 item 8; links are retired per §4.8 by the archive route and by C3 (expiry retires the link when the next consent is recorded) | archived, deleted, class soft-deleted and orphan fixtures; fixtures for a superseded piece, a taken-down piece, and a piece whose `student_id` belongs to another wall: each answers byte-identical unavailable |
| 21 | Portfolio writes refuse ended classes | `ownedActiveRoom` adds `.is("archived_at", null)`. Today's `ownedRoom` selects `archived_at` but never filters on it (`rooms.routes.ts:41-51`) | `409 class_ended` test |
| 22 | The mock never ships | fences in §8.4; `check-dist-no-mocks.mjs` in CI from PR-CI | CI |
| 23 | A play token never reaches a slip or link card | `WallLinkId` brand + `wallUrl()` regex; `ParentSlip` and `LinkCard` props are explicit picks, never `RoomDetailStudent` (which carries `token`, `api.ts:752`) | the slip and wall DOM contain no `/play/` and none of the fixture tokens |
| 24 | Existing storage exposure, live today: any signed-in user can overwrite any child's file (`004_library_and_states.sql:71-81`, `auth.role() = 'authenticated'` only), and every lesson output, including Grades 6-8 sheet PDFs that name a real person, is world-readable at a stable URL (`storage.ts:5`, `:29-30`; `play.routes.ts:816-819`). The anon SELECT policy `"class-lab public read"` (`004:67-69`, no role condition) very likely lets anyone with the shipped anon key **list** every object (Likely, B3) | **PR-S** (Gate C, its own PR off production, first in §10.5; B3, R44 as corrected): (1) a read-only staging listing probe with the anon key, run on Suneet's Mac because `.env.staging` is not in the cloud container; (2) one migration that drops `"class-lab public read"` and the three auth write/update/delete policies (`004:67-81`), dry-run on staging, with a written rollback that recreates them; (3) on staging after the drop: the listing probe returns nothing, a known public URL still downloads, and a lesson output upload through the api (service role) still works. The bucket stays `public = true`, so fetch by a known URL keeps working (the client reads `public_url`, `play.routes.ts:752`, `:886`; it never calls storage directly). Moving outputs to signed URLs is D33. CT-4 lands only after PR-S | probe output before and after, pasted in the PR and in STATUS.md; Suneet approves |
| 25 | The dev loop never touches prod | harness: root `.env.check`, scrubbed env, blocked hosts, console self-test (§10.2) | harness self-test |
| 26 | Client gate vs server gate, stated correctly | the client gate is unlocked and published; **the server enforces unlocked only** (`play.routes.ts:185`, `:776-781`; `catalog.ts:99-108`). Validating unlock ids against the catalog stays on the api wait list (E30) | — |
| 27 | A teacher can record a Yes without a real slip. Accepted residual risk (REVIEW-S9): ClassLab cannot verify paper | accountability: `recorded_by`/`recorded_at` + the awaited `portfolio.consent.record` audit, the "I have these signed slips in my hand" confirm, the password per batch, the slip line saying who enters the answer (§4.7), and the parent's own stop path (row 18) | an audit row is present for every consent row (test) |
| 28 | The link id never reaches the child's device before the wall is public (B4) | the child payload (`MyWall.linkId`) is non-null only when `state === "public"`, enforced in the local adapter and in `GET/PUT /api/play/portfolio/wall`; the teacher's `RoomWall.linkId` is unchanged | adapter test and route test: for each of private, asking, ready and a No, the child JSON has `linkId: null` and no 12-character base58 string anywhere |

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
10. **TopNav bar.** `TopNav.tsx:77` changes from `#ffffff` / `#ece9f4` to `background: var(--ctp-mantle); border-bottom: 1px solid var(--ctp-surface0)` (PLAN.md:74), for every role and every theme (PLAN.md:229). This is a deliberate departure from the sheet's white `surface-light` top bar (sheet:461-462) and from today's production white, made under the theme rule (SYNC.md, 2026-10-29). In light theme the bar is Latte mantle, not white. WP1's contrast matrix covers nav text on mantle in all three themes. It is recorded in DECISIONS with the "dark on purpose" reversal, and Suneet confirms it with D28.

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

These are a starting point, not the gate. WP1's matrix check is the gate: every text token on every surface, in each of light, dark and vibe, and in each of the 9 frame-in-app pairs, at 4.5:1, or 3:1 for large bold text. Glass surfaces are measured over the band art and over the curriculum-tinted fallback block, not over a flat colour (a WP1 acceptance item; not yet measured).
- Measured passing in dark: `overlay1` on crust, 5.07:1.
- Measured passing in vibe: `overlay1` on crust, 5.20:1.
- `--text-on-accent` stays `#11111b`. `--grad-cta` is `var(--snap-pink)` → `var(--snap-yellow)`, so its hue changes by theme (light yellow is `#f5c518`, `index.css:100`; the sheet's `#FFFC00`, sheet:466, holds only in dark and vibe). Computed on both stops: dark 5.34:1 (pink `#FF2D87`) and 17.12:1 (yellow `#FFFC00`); vibe 5.12:1 (pink `#FF1F7A`) and 17.12:1; light 5.34:1 (pink) and 11.5:1 (yellow `#f5c518`). The WP1 matrix includes these 6 pairs for every element that paints `--grad-cta` under text (`.sd-btn.primary`, `studioDashboard.css:168`; `.sd-num.is-current`, `:149`).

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
  - adds `skills?: {text, lesson}[]`: at most 6, no emoji or em-dash, and `skills[].text` must not contain "master";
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

### 8.3 NEW server data: drafts only on this branch, `docs/portfolio/drafts/023_portfolio.sql` (WP4c)
PR-S takes the next free number in `api/migrations/` (022 today), so the portfolio draft is numbered 023; WP8 re-checks the number when it promotes the file. The migration is expand-only, with RLS on and **no policies**. Its functions are granted to `service_role` only (the `021:117-118` pattern), and a written rollback sits at the bottom. Columns still marked OPEN are drafted as commented alternatives, never as defaults (S17).

| Table / object | Columns and constraints |
|---|---|
| `portfolio_walls` | `id`, `student_id` unique (FK restrict, OPEN D24), `class_id`, `wall_name` (check, nullable; partial unique `(class_id, wall_name)`), `avatar_id` smallint 0-8, `theme` in (light, dark, vibe), `share_intent` bool default false, `share_intent_changed_at` (set whenever `share_intent` changes; feeds `askedAgainAfterNo`), `created_at`, `updated_at` |
| `portfolio_links` | `link_id` pk (base58 check), `wall_id`, `created_at`, `retired_at`, `retired_reason` in (rotated, consent_withdrawn, consent_ended, scope_changed, report_grown_up, archived, deleted); partial unique `(wall_id) where retired_at is null` |
| `portfolio_consents` | `id`, `wall_id`, `student_id`, `class_id`, `decision` in (yes, no), `slip_version` not null, `scope` smallint default 1, `recorded_by` not null (from `req.userId`), `recorded_at`, `expires_at` (OPEN D21: recorded_at + 12 months), `revoked_at`, `revoked_by` (nullable), `revoked_reason` in (withdrawn, answer_changed, expired, report_grown_up, archived, deleted, scope_changed); partial unique `(wall_id) where revoked_at is null`, so every new row (including No → Yes) first revokes the active one. No parent data (name, contact, signature image), no tokens or codes, and no free-text column. The paper strip stays with the school (D23). Written only by `portfolio_record_consent` / `portfolio_withdraw`, each with an awaited audit insert, not fire-and-forget `audit()` (`audit.ts:1-7`) |
| `portfolio_tries` | pk `(student_id, module_id, try_no)`, `try_no` 1-3, `created_at` |
| `portfolio_submissions` | `id`, `student_id`, `class_id`, `module_id`, `project_id`, `try_no`, `revision`, `caption` (char_length 1-140), `frozen` jsonb (nullable; `check (status not in ('submitted','approved') or frozen is not null)`), `purged_at` (set by the D24 purge, which nulls `frozen`), `frozen_sha256`, `status` in (submitted, sent_back, approved, superseded, taken_down), `return_note` (500; required when sent_back), `wall_note` (140), `take_down_reason`, `take_down_note`, `hidden_fields` text[], `checked_no_personal_details_by`/`_at` (required when approved), `submitted_at`, `reviewed_at`, `reviewed_by`; partial unique on `submitted` and on `approved` per `(student_id, module_id)`; index `(class_id, status, submitted_at desc)` |
| `portfolio_reports` | `id`, `wall_id`, `module_id` (nullable), `reason` in (personal_info, unkind, not_theirs, grown_up_stop, other), `note` (300), `ip_hash` (sha256 of ip + salt), `status` in (open, restored, taken_down, made_private, stop_confirmed); `taken_down` only when `module_id` is set; `made_private` only when `module_id` is null and `reason <> grown_up_stop`; `stop_confirmed` only when `reason = grown_up_stop`; `resolved_by`, `resolved_at`, `created_at` |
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
| `/api/play/portfolio/*` | GET wall, PUT wall (name / look / intent), GET wall/preview, GET preview/:moduleId, POST submit, POST resend/:id | `requireStudent`, identity from `req.student`. The wall payload carries `linkId` only when `state === "public"` (B4, §6 row 28), maps `no`/`withdrawn`/`expired` to `consent: "none"` and `declined` to `private` (§9.3) |
| `/api/rooms/:id/portfolio/*` | GET queue, POST review/:id, POST take-down/:id, GET walls, POST consents (batch, password-recency check, inferred), POST withdraw/:studentId, POST private/:studentId, POST rotate/:studentId, POST reports/:id/resolve, GET preview/:studentId | `ownedActiveRoom` + `teacher_id` |
| `GET /api/rooms` summary | per-room `portfolio: {toCheck, asking, reported}`, plus top-level `portfolio: {enabled, public}` (the two platform flags) | |
| `POST /api/play/hello` (`play.routes.ts:44`) | gains `portfolio: {enabled, public}` (the two platform flags) | feeds `portfolioEnabled()` / `portfolioPublic()` (§9.3) |
| `/api/public/*` | GET wall/:linkId, GET piece/:linkId/:moduleId, POST report | own router, per §6 rows 12-17 |
| `/api/admin/portfolio/walls/:linkId/private` | — | `isAdminEmail`, awaited audit |
| ESM | — | the `.js` import rule (`scripts/check-api-esm-imports.mjs`) applies to every file |

### 8.4 What stays stubbed locally, and how it is fenced
The stubs are the `localAdapter`, which holds all portfolio state, and the DEV public-mock reader for the public shell. Eight fences keep them out of production:
1. The adapter is reached **only** through `if (import.meta.env.DEV) await import("./localAdapter")`. There is no static import: a static import with module-scope state is exactly how devRoomsMock's seed leaked into the production chunk.
2. The sentinel `__CL_DEV_PORTFOLIO_MOCK__` is a **live** string (the DEV ribbon's data attribute), so its presence means the code survived. `check-dist-no-mocks.mjs` greps `.js`, `.css`, `.html` and `.map` in CI from PR-CI.
3. In production builds the `httpAdapter`'s reads return empty, and its writes throw `PortfolioUnavailable`.
4. The DEV ribbon shows on every mock-backed screen.
5. There are no `/p/*` routes in the app, and the public shell is not a build input until PR-7. The dist check fails if `dist/public-wall.html` exists, and asserts that `dist/index.html` exists.
6. No server code and no applied migration live on this branch. The SQL lives in `docs/portfolio/drafts/`, never in `api/migrations/`.
7. `portfolioEnabled()` is false in production builds, which hides chips, counters, tabs, the badge and the final-lesson send CTA (design screen C1). `portfolioPublic()` is false too, which also hides the sharing switch, My link, slips, Slips returned and link cards.
8. `check-portfolio-imports.mjs` and `check-public-shell.mjs` run.

Design-canvas files and screenshots are not fixtures: no check script, preview entry, fixture or test loads `docs/portfolio/design/` (header, Design sources).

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
 *  Order: the resolved curriculum's moduleIds first, then other modules in catalog order.
 *  voice = gradeVoice(grade) ?? bandVoice(band) ?? "middle": the grade decides the voice, the band only when grade is null (§3.1). */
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

Also:
- `isFinalLesson("tiny-l9-synthesis") === false`, and `studentScope({grade: 2, activeProjectId: "tiny-l1-signal", unlocked: ["tiny-l1-signal"]}).modules` equals `["coding-fundamentals"]`.
- `studentScope({grade: 4, activeProjectId: "tiny-l1-signal", unlocked: ["tiny-l1-signal"]})` gives curriculumId `coding-g1-2-paid` and modules `["coding-fundamentals"]`, and `isOpen("tiny-l1-signal")` is true. A mixed-grade room follows its opened lessons, never the child's grade. Its `voice` is `"middle"` (from grade 4), not `"young"`. (Today `gradeToBand` returns `"1-2"` or null only, `lib/grade.ts:33-36`.)
- `studentScope({grade: null, activeProjectId: "tiny-l1-signal", unlocked: ["tiny-l1-signal"]}).voice === "young"` (from the band), and with no open lesson and a null grade it is `"middle"`.
- With a test copy of each manifest whose last entry is flipped to `"status": "open"`: teach-the-machine → `coming`, `doodle-l10-expo`, `not-published` (catalog `teacher-preview`, `catalog.test.ts:146`); coding-fundamentals → `coming`, `tiny-l10-capstone`, `missing-file` (no `data/projects/tiny-l10-capstone.json`).
- `isFinalLesson("doodle-l10-expo") === false` and `isFinalLesson("tiny-l10-capstone") === false` on today's data. A `coming` final never throws, and `finalPieceState()` maps it to `coming_soon` ("Final lesson coming soon", §3.3).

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
export type Consent = "none" | "yes" | "no" | "withdrawn" | "expired";              // teacher payloads; the child sees ChildConsent
export type ChildConsent = "none" | "yes";                                          // no / withdrawn / expired map to "none" on the server (P22)
export type WallState = "private" | "asking" | "ready" | "public" | "declined";      // derived on the server, never stored (table below)
export type ChildWallState = Exclude<WallState, "declined">;                        // the server sends declined as private (intent is already off)
export type HiddenReason = "flag_off" | "class_ended" | "student_deleted" | "teacher_inactive" | "link_retired" | "report" | "no_piece";   // why state is public but publicNow is false; one value per §4.7 item 8 check, in check order (below)
export type SubStatus = "submitted" | "sent_back" | "approved" | "superseded" | "taken_down";
export type TakeDownReason = "personal_detail" | "not_finished" | "grown_up_asked" | "other";
export type ReportReason = "personal_info" | "unkind" | "not_theirs" | "grown_up_stop" | "other";

type FrozenBase = { v: 1; moduleId: string; lessonId: string; title: string; lessonTitle: string; frozenAt: string; stats?: string[] };
export type HatchExhibitPiece = FrozenBase & { kind: "hatch-exhibit";
  classes: { id: string; label: string; emoji: string }[];                        // snapshotted; never read from today's JSON at render
  exhibit: { version: number; matched: number; tested: number; tray: string; watchOuts: string[]; visitor: string;
             visitorSource: "solo-practice" | "partner" | "none";                  // computed with exhibitVisitorSource (recap.ts:39)
             repairCheck: string | null; decision: string; observation: string; explanation: string };   // strings capped at 200
             // explanation = the child's chosen honest limit (recap.ts:88); never derive visitorSource from the visitor sentence
  grid: { rows: string[]; cols: string[]; counts: Record<string, number>; unclear: number } | null;       // counts only, no pixels
  ownCards?: { b64: string; label: string }[] };                                    // <= 12, the child's own teaching cards (§6 row 8)
export type SheetPiece = FrozenBase & { kind: "sheet";
  fields: { label: string; value: string; hidden?: "rule" | "teacher" }[] };        // the public projection replaces hidden values
export type FrozenPiece = HatchExhibitPiece | SheetPiece;
// maze-run / doodle-exhibit have no freezer in v1. Adding one is a SYNC-acked contract change. A kind whose renderer
// REPLAYS a program must freeze the stageConfig it ran on (or the run's recorded trace) inside frozen, never a reference
// or hash to today's lesson JSON, because a later lesson edit would change the replay. (No lesson or catalog content hash
// exists today; contentHash is per card, hatch/types.ts:62, and per output file, runOutputs.ts:46.)

export interface Submission { id: string; moduleId: string; projectId: string; tryNo: 1 | 2 | 3; revision: number;
  caption: string; frozen: FrozenPiece | null /* null only after the D24 purge */; purgedAt: string | null; frozenSha: string; status: SubStatus;
  returnNote: string | null; wallNote: string | null; takeDown: { reason: TakeDownReason; note: string | null } | null;
  hiddenFields: string[]; submittedAt: string; reviewedAt: string | null }
export interface ModuleRecord { triesUsed: 0 | 1 | 2 | 3; latest: Submission | null; live: Submission | null }   // latest = newest submission of the module
export interface MyWall { wallName: string | null;
  linkId: WallLinkId | null;            // non-null ONLY when state === "public" (B4); enforced in the adapter and the route (§6 row 28)
  look: WallLook | null; shareIntent: boolean; consent: ChildConsent; state: ChildWallState;
  publicNow: boolean; hiddenReason: HiddenReason | null;
  modules: Record<string, ModuleRecord> }  // client composes cards from studentScope().modules
export interface QueueItem { submission: Submission; studentId: string; studentName: string; grade: number | null;
  wallName: string | null; wallState: WallState; consent: Consent; publicNow: boolean; hiddenReason: HiddenReason | null;
  look: WallLook | null; live: Submission | null;
  previousStatus: SubStatus | null;     // status of the previous revision of this try; null for revision 1
  earlier: Submission[];                // every prior submission for this student and module, tries and revisions, newest first
  originalUrl: string | null }
export interface RoomWall { studentId: string; studentName: string; grade: number | null; wallName: string | null;
  linkId: WallLinkId | null; shareIntent: boolean; askedAgainAfterNo: boolean;   // intent turned on after the latest No's recorded_at
  consent: Consent; consentExpiresAt: string | null; state: WallState; publicNow: boolean; hiddenReason: HiddenReason | null;
  livePieces: number; live: { submissionId: string; moduleId: string; title: string }[]; openReports: { id: string; reason: ReportReason; moduleId: string | null }[]; needsLinkCard: boolean }
export type ReportResolution = "restore" | "take_down" | "make_private" | "confirm_stop";
// take_down only when the report names a moduleId; make_private only for a wall-level report whose reason is not grown_up_stop; a grown_up_stop report takes only confirm_stop or restore (B1, §3.6, §4.9)
export type ReviewAction =
  | { action: "approve"; wallNote?: string; hiddenFields?: string[]; checks: { noPersonalDetails: true; namesSeen?: string[] }; frozenSha: string }
  | { action: "send_back"; returnNote: string; frozenSha: string };
export type Refusal = { refused: "not_finished" | "not_saved_yet" | "missing_rows" | "stale_exhibit" | "no_wall_copy" | "caption"; message: string };
export type Unavailable = { unavailable: true };
export class PortfolioUnavailable extends Error {}
export class PortfolioError extends Error {
  constructor(public code: "name_taken_in_class" | "no_tries_left" | "pending_exists" | "stale_preview" | "class_ended" | "not_allowed"
    | "names_unconfirmed" | "wall_note_name" | "rate_limited",
    m?: string, public details?: { names?: string[] }) { super(m); } }   // details.names: the matches behind names_unconfirmed

export interface PortfolioPort {
  // child: identity from the play token only
  getMyWall(): Promise<MyWall>;
  getMyWallPreview(): Promise<{ wall: PublicWall; publicNow: boolean }>;   // the child's "See it as others will"; only offered when publicNow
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
  resolveReport(roomId: string, reportId: string, action: ReportResolution): Promise<RoomWall>;
  getRoomWallPreview(roomId: string, studentId: string): Promise<{ wall: PublicWall; publicNow: boolean }>;
    // field projection + per-piece checks, but NOT the wall-level visibility checks, so a not-yet-public wall still previews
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
export function portfolioEnabled(): boolean;          // DEV: mock not opted out. Prod: false until PR-6, then the server's PORTFOLIO_ENABLED (via /hello and GET /api/rooms `portfolio.enabled`)
export function portfolioPublic(): boolean;           // DEV: as portfolioEnabled. Prod: false until PR-7, then PORTFOLIO_PUBLIC (`portfolio.public`)
export function pickAdapter(env: { dev: boolean; optOut: boolean }): "local" | "http";   // pure, tested
export function getPortfolio(): Promise<PortfolioPort>;
// localAdapter.ts: dependencies are injected by index.ts, so it runs under node:test
export function createLocalAdapter(deps: { snapshot(moduleId: string): Promise<FrozenPiece | Refusal>;
  flushSaves(moduleId: string): Promise<void>; now(): number; storage: Storage | null }): PortfolioPort;
export function useTeacherWaitingTotal(): number;     // toCheck + reported over all rooms; 0 when !portfolioEnabled()
// project.ts (pure; the client half of the public field projection, with an api copy and a parity test in WP8)
export function projectPublicPiece(piece: FrozenPiece, hiddenFields: string[]): FrozenPiece;
```

**`WallState`, derived on the server only** (the DEV adapter implements the same table; the client never derives it). "Active yes" = a consent row with decision yes, not revoked, not expired.

| State | Condition | Child sees |
|---|---|---|
| `private` | intent off, no active yes, and the latest answer is not a No or a teacher revocation. This includes no answer yet, an expired yes (`expired`) and a `scope_changed` revocation | private |
| `declined` | intent off, no active yes, and the latest answer is a No (including a No over an earlier Yes, `answer_changed`) or a yes revoked by the teacher: Withdraw (`withdrawn`) or Confirm stop (`report_grown_up`). Teacher payloads only | private (P22): every recorded No and every teacher revocation turns intent off (§4.8), so the child sees exactly what private shows |
| `asking` | intent on, no active yes (after a No, the teacher row adds "Asked again after a no") | asking |
| `ready` | active yes, intent off | ready |
| `public` | active yes, intent on | public, with `publicNow` and `hiddenReason` |

An expired or scope-changed yes with intent still on is `asking` (intent on, no active yes); the teacher row shows "Slip expired {date}: print a new one" for an expiry (§3.6).

The teacher payload's `consent` comes from the latest consent row: `yes` (active), `no` (a No row, including `answer_changed`), `withdrawn` (a yes revoked as `withdrawn` or `report_grown_up`), `expired` (a yes past `expires_at`, or revoked as `expired`), and `none` otherwise (no row, or `scope_changed`, `archived`, `deleted`). The §3.5 pill and the §3.6 "Parent's answer" column both read it, so they show the same word.

`publicNow` is the full §4.7 item 8 predicate. It is `false` whenever `state !== "public"`, and `hiddenReason` names the first failing check when `state === "public"` (null otherwise). Intent and an active yes are implied by `state === "public"`, so the remaining checks map one to one, in this order: the `PORTFOLIO_PUBLIC` flag off → `flag_off`; class archived or soft-deleted → `class_ended`; student deleted → `student_deleted`; the room teacher not active (only if D34 is accepted) → `teacher_inactive`; no live link → `link_retired`; an open wall-level report → `report`; no approved live piece → `no_piece`. `link_retired` is defensive: every consent-ending retirement already drops `state` out of `public`, and `rotateLink` mints the replacement link in the same transaction (§4.8), so it fires only if a public wall is somehow left with no live link (a manual edit, or a C3 run that stopped part-way). The `consent` field on `QueueItem` and `RoomWall` is the teacher value defined above.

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
  - The three production fixes (PR-S, PR-1b, PR-0, §10.5) are cut from production directly. Work for PR-1b and PR-0 done on this branch is tagged `[PR-1b]` or `[PR-0]` and touches nothing else, so it cherry-picks cleanly. **PR-S is never worked on this branch:** its migration and probe script live only on its own `agent/*` branch cut from production, because §1 and §8.4 fence 6 keep every `api/` change and migration off the shared branch.
  - Every WP3 hunk that imports `@/lib/portfolio/*` (the final-piece chip, the wall counter, band CTA step 3, the rail card, `useTeacherWaitingTotal` in TopNav) is committed separately and tagged `[PR-5]`, never `[PR-4]`. PR-4 then builds on production without `lib/portfolio/`, which does not exist there yet (`App.tsx:150` still routes `/portfolio` to PortfolioPage). The PR-4 gate includes `pnpm build` on the cherry-picked slice.
- **Never push the production branch.** CLAUDE.md §3's pre-push hook is absent in this checkout. WP0 adds `scripts/install-hooks.mjs`, which writes `.git/hooks/pre-push` refusing `claude/relaxed-galileo-vspgn` and `main`. Both sessions run it and paste `ls -l .git/hooks/pre-push` into SYNC (E28).
- **Gates before every push:** `pnpm typecheck`, `pnpm build`, `pnpm validate:lessons` and `pnpm test:client`. Once PR-CI is on the branch, add `node scripts/check-dist-no-mocks.mjs`. Paste the output.
- **Tests use `node:test` + tsx.** There is no Vitest anywhere (E29).

| Shared file | Owner | The other session |
|---|---|---|
| `client/src/App.tsx` | layout | Portfolio sends route lines via SYNC: `/portfolio` → `pages/portfolio/PortfolioRoute.tsx`, and `/rooms/:id/walls/:studentId` → `pages/portfolio/TeacherWallPreviewPage.tsx`. Layout adds them in its next commit after the SYNC (tagged `[PR-5]`), independent of WP3's progress. Until then, WP5 and WP6 may mount their pages through dev-only `client/preview-portfolio-*.html` entries, following the existing preview pattern (`client/preview-invites.html` → `src/preview-invites.tsx`: real component, `MemoryRouter`, injected local adapter). These are never built (`vite.config.ts:29` has no `input`). `/p/*` is never an App route: the public pages use `client/public-wall.html` (§3.8, P14) |
| `client/src/components/TopNav.tsx` | layout (WP1 colours; WP3 items) | portfolio supplies `useTeacherWaitingTotal` |
| `client/src/pages/RoomDetailPage.tsx` | layout until WP3b's extraction lands (`:638-825` moved out, `:18` import gone, `:364` badge, header info line); then portfolio owns one tab hunk between `:188` and `:190` | — |
| `client/src/pages/RoomsListPage.tsx` | portfolio (ClassroomCard) | layout supplies `paidModuleOf`. The card title and count hunk is tagged `[PR-0]` and layout cuts it into PR-0 (§10.5) |
| `client/src/components/profile/ProjectCompletionCelebration.tsx` | portfolio | layout supplies `moduleCounts` and `isFinalLesson` |
| `client/src/lib/devRoomsMock.ts` | layout (WP0) | portfolio requests seed changes via SYNC |
| `package.json` | layout (the PR-CI glob, once) | nobody edits it after that |
| `client/package.json` | portfolio (the QR dependency, exact version, WP5) | announced in SYNC |
| `.github/workflows/ci.yml` | layout (PR-CI) | — |
| `scripts/check-dist-no-mocks.mjs` | layout | portfolio adds its sentinel line with a SYNC note |
| `client/src/index.css`, `client/src/styles/*`, `client/src/main.tsx` | layout | — |
| `client/src/data/modules/*.json`, `data/tracks/*` | layout | portfolio requests `finalPiece` values via SYNC |
| `agent-l10-handover.json`, `m8-l10-ship-day.json` | portfolio (CT-4) | — |
| `docs/portfolio/DECISIONS.md` | portfolio (single writer, P-19 onward) | layout supplies the wording of its own entries in SYNC |
| `client/vite.config.ts`, `vercel.json`, `client/public/og/wall.png` | portfolio, in PR-7 only | announced; Suneet approves the preview image |
| `api/migrations/027_storage_lockdown.sql` (the PR-S storage migration) | portfolio, in PR-S only, on PR-S's own branch off production; never on this shared branch (§1, §8.4 fence 6) | Suneet runs the staging probe and approves |
| `client/src/store.ts`, `client/src/lib/api.ts` | nobody | portfolio wrappers live in `lib/portfolio/` |
| this SPEC | both | changes only through a SYNC entry plus an ack |

### 10.2 WP0 deliverables, first (layout)
1. `scripts/install-hooks.mjs`, run in both checkouts.
2. **PR-CI infrastructure** (this PR was called PR-0 in the v1 draft; PR-0 is now the Grades 3-8 picker, §10.5):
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
| **WP0** Foundation | layout | §10.2 | §10.2 | SPEC v2 acked | PR-CI (infra); `roomLessonGroups`, `paidModuleOf` (the card hunk's title, §3.7) and their unit tests go with PR-0, tagged `[PR-0]`; the harness, the two new mock rooms and `check-teacher-picker.mjs` are test tooling, not the picker, so they stay out of PR-0 and ship with the rest of WP0 in PR-2/PR-4, after PR-CI |
| **WP4a** Contract + docs re-issue (docs and types only, the first portfolio commit) | portfolio | `lib/portfolio/{types,state,wallLink}.ts`; a banner as the first line of PLAN.md: "Superseded by SPEC.md wherever they differ. §4 types and draft SQL, §6.6 (caption) and §6.9 (parent channel) are replaced by SPEC §8.3, §9.3 and §4.7; do not build from them." Also inline strike notes at PLAN.md:136, :179, :188, :232 and :235; SYNC.md fixes (`:51` path, `:133`, `:172`, `:247-249`, `:265-267`); DECISIONS.md P-19+ (D1-D10, then D11+ as answered, with D11's `ModulePage.tsx:148-150` reversal recorded explicitly, plus the layout-supplied entries); the §12.3 design-README, RESEARCH and BACKLOG.md annotations | layout ack in SYNC; `state.ts` unit tests cover every FinalPieceState transition, including a take-down of an older live try while a newer try is `submitted` or `sent_back` (the state stays `with_teacher` or `note`, C8); typecheck green | SPEC acked | PR-5 |
| **WP1** Theme + chrome | layout | `styles/studio-tokens.css`, `styles/studio-kit.css` (NEW); `studioDashboard.css`; `main.tsx` (one import); `index.css` (selector widening + `:20-23` comment); `DashboardKit.tsx` (`valueText`, the CSS import, "Finished"); `SettingsModal.tsx:198`; `TopNav.tsx` colours only (`:77` bar, `:257-258` active badge; the `:320` "+" menu button keeps its CTA gradient); `RoomDetailPage.tsx:364` badge | `check-theme.mjs --port 5181`: 3 themes × 3 densities; computed `--page-bg` differs per theme; the contrast matrix passes (3 themes, glass included, nav text on mantle); both `--grad-cta` stops × 3 themes at 4.5:1 or better against `--text-on-accent`; no literal hex below the token block; a frame `data-theme` inside another theme resolves `--ctp-base` to the frame's value for all 9 pairs; screenshots saved | WP0 | PR-1 |
| **WP2** Student data core | layout | `lib/studentProgress.ts` + test (old LandingPage closures kept as a frozen oracle); `hooks/useStudentProgress.ts`, `hooks/useStudentInfo.ts`; `lib/modules.ts` view model (`moduleView` states, `unlockAfter` and student `classesLabel` removed; `classesTotal` and `classesDone` (`lib/modules.ts:183`, `:196`) removed, so every count is `moduleCounts` done/total in lessons and the overlay classes range is only a label, never a denominator; the `shipped` field of TrackView/HomeView (`lib/modules.ts:215`, the homeView sum) removed, since no screen renders "products shipped" after §5; `moduleCounts` everywhere, featured selection, pictograph helper); `data/modules/schema.ts` + `index.ts`; manifests (CT-1, CT-2, CT-5); `data/tracks/*` (glob, refine, new G6-8 overlay); `lesson-consistency-check.mjs` C2-C5; `LandingPage.tsx`: commit 1 calls the extracted functions (no behaviour change), commit 3 deletes the dead paid code and narrows `mode` to demo or teacher | parity oracle on the fixtures; the `/projects` DOM for the demo and teacher fixtures is identical before and after commit 1; `moduleCounts` gives 9/9/9/10/10; `validate:lessons` passes with the new rules; a test asserts no emoji in rendered `.sd` text, except the waving hand in the home greeting and text inside `[data-piece]` (the PieceView root) | WP0 | PR-2 (commit 1); PR-4 (the rest) |
| **WP3b** Teacher lesson picker (D1 prerequisite; X2) | layout | `components/rooms/LessonSelector.tsx` (moved unchanged in commit 1, generalised in commit 2, with an optional `counts` prop); `RoomDetailPage.tsx` (remove the block and the `:18` import; header info line); `roomLessonGroups` | `check-teacher-picker.mjs --port 5185`: the G4 How AI Works room lists `blip-l1..l9` as selectable, with doodle-l10 and tiny-l10 disabled; the mixed room shows grouped modules with grade tags; picking calls `apiSetRoomLesson`; no "Completed" badge; `counts` renders "12 of 14 finished"; the card shows the G4 room as "How AI Works" with "N opened", never "Coding Fundamentals" or "/10" | WP0 (`roomLessonGroups`, harness, mock rooms) | **PR-0**, cut from production (with the `[PR-0]` card hunk). Its check runs on the shared branch, where the harness and mock rooms live, and its output is pasted in PR-0 (§10.5) |
| **WP3** Student home, module page, routes, nav | layout | `pages/StudentHomePage.tsx` (NEW), `ModulePage.tsx` (rewrite), `ModulesHomePage.tsx` (teacher fixes), `App.tsx` (all routes), `TopNav.tsx` (all items, active states, badge), `ProjectWorkspacePage.tsx` (`?step=` applied after `loadProject` settles so the server merge cannot overwrite it; the `:211-221` comment; no lesson exit is edited, X1), `lib/grade.ts:33-36` (D5 + test), `lib/lessonArt.ts`; retire `dashboard-check.mjs` and `preview-dashboard.tsx` (PLAN.md:257) | `check-student-home.mjs --port 5182` and `check-module-page.mjs --port 5186`, covering: every fixture; voice assertions (header word count, no counters for the young voice); exactly one gradient CTA; locked rows have no href and contain no "Teacher preview"; back links; the teach-final exit (`:2458`) lands on `/home` with the same `data-theme`; the `:1569`, `:1582` and `:2490` exits land on `/portfolio` (X1, §2 table); paid `/projects` → `/home`; demo `/home` → `/projects`; teacher `/modules` shows 5 modules and 0 placeholders; the Grades 1-2 fixture with only tiny-l1-signal unlocked shows "Next module · teach-the-machine · Locked", with no href. In `--prod`: no chip, no wall counter, no ribbon | WP0, WP2, WP3b. For the portfolio hunks only (final-piece chip, wall counter, band CTA step 3, rail card, TopNav Rooms badge): WP4a's `types.ts`/`state.ts` (compile) and WP4b's `index.ts` + `localAdapter.ts` (run). Until the WP4b pull point, WP3 renders those hunks as if `portfolioEnabled()` were false (hidden), which is their PR-4 production behaviour, so WP3 never blocks. The `getMyWall` signature is frozen by WP4a (§9 freeze protocol), not WP0 (W2) | PR-4 (portfolio hunks: PR-5, §10.1) |
| **WP4b** Data layer | portfolio | `lib/portfolio/{localAdapter,httpAdapter,index,wordlists,text,slip,project}.ts` (`project.ts` = `projectPublicPiece`, §9.3), `freeze/{hatchExhibit,sheet}.ts` (relative imports only, like `blipCarry.ts:28-29`), `textVectors.json`, tests; extends `check-portfolio-imports.mjs`; adds its sentinel line to the dist check | node:test (sheet cases on the synthetic `*_final.json` fixture until CT-4, §4.3): tries, one pending and one live, supersede, take-down → unavailable, a take-down of try 1 while try 2 is pending (try 2 unchanged, banner shown, try 1 not resendable), the consent and WallState matrix (the §9.3 table, plus `publicNow`/`hiddenReason`), intent off after a No, Withdraw and Confirm stop, `linkId` null in every non-public child payload (B4), a `grown_up_stop` report that leaves consent and link unchanged until Confirm stop (B1), the case-insensitive name vectors (B2), link-rotation rules, `name_taken_in_class`, report hide with the caps exhausted, archived/deleted/orphan, caption vectors, freezer filters (no partner pixels), 10,000 ids pass `wallUrl`, the adapter never calls `setState` or `saveProject`; a build with no sentinel in `dist` | WP4a. Not CT-4: the sheet freezer runs on the synthetic `*_final.json` fixture until CT-4 lands (§4.3) | PR-5 |
| **WP4c** Drafts | portfolio | `docs/portfolio/drafts/023_portfolio.sql`, `drafts/API.md`, `docs/portfolio/ADR-portfolio-data-model.md`, `docs/portfolio/consent-slip.md` | the SQL parses (lint only, no DB); every open column is drafted as a commented alternative; rollback written | **D18-D26 answered** (S17) | docs |
| **WP5** Child screens + renderers | portfolio | `pages/portfolio/{MyWallPage,PortfolioRoute}.tsx` (NEW); `PortfolioPage.tsx` (the `$` removal at `:94` and `:168` is its own commit tagged `[PR-1b]`; the rest, local plus `/api/play/progress/all` and "Finished {date}", is `[PR-5]`); `components/portfolio/{wall,submit,pieces}/*`, `WallView`, `WallQr`; `ProjectCompletionCelebration.tsx`; `client/package.json` (QR) | `check-portfolio-child.mjs --port 5183`, dev and `--prod`: submit → with teacher → mock approve → C-Yes → on wall; send back → C-Note → fix → resend; a new try only from on_wall; "No new tries left" at 3; no `$`; no "stars"; the ribbon is visible; exactly one gradient CTA on My wall with both Grades 6-8 modules ready; G1-2 fixture → no Portfolio nav and `/portfolio` → `/home` (dev, portfolio on), while in `--prod` the G1-2 fixture keeps the Portfolio nav and sees the list without `$` (D14); each `/portfolio` exit lands on the §2 X1 destination for paid, demo and teacher fixtures; a demo fixture finishing candy-shop-combos sees its card; no `<img>` inside a piece card has a `src` under `/tiny/`, `/robo/` or `/demo/`. Precondition of the `G1-2 → /portfolio → /home` assertion: the `/portfolio` → PortfolioRoute App line is in. In `--prod`: no chip, the CTA hidden, "isn't switched on yet" as a fallback only | WP0, WP1 names, WP2 hook (stub until it lands), WP4b; the `/portfolio` → PortfolioRoute App line (or its preview entry until then, §10.1). Not CT-4: the Grades 6-8 sheet fixtures use the synthetic `*_final.json` input until CT-4 lands (§4.3) | PR-5; the `$` commit ships alone as PR-1b |
| **WP6** Teacher tabs + public shell | portfolio | `components/portfolio/teacher/*` (RoomTabs, WorkToCheckTab, WallsTab, ParentSlip, LinkCard, SlipsReturnedDialog); `pages/portfolio/TeacherWallPreviewPage.tsx`; the RoomDetailPage tab hunk (after WP3b); ClassroomCard pill slot; `client/public-wall.html` + `client/src/public/*` (dev-only entry); `scripts/check-public-shell.mjs` | `check-portfolio-teacher-public.mjs --port 5184`, dev and `--prod`: empty note refused; approve supersedes; approve-on-public label; take-down → identical unavailable; the miss responses are byte-identical in the mock; no roster, teacher or class names, no `/play/` and no tokens in the public DOM; the `return_note` name test; static noindex meta present; a slip prints for a child with no prior wall; a link card prints only once that child's `publicNow` is true (intent on, a recorded yes, an approved piece); batch consent records only after the password step; the review card's public view and `/p/<link>/<module>` for the same approved fixture render identical text content; a wall note containing the fixture teacher's `display_name` or surname is refused; a caption naming a classmate cannot be approved without `namesSeen`; a take-down from the Live pieces cell of an unreported piece → identical unavailable; a `grown_up_stop` report, filed from the wall page or from a piece page, hides the whole wall and shows "A grown-up asked to stop sharing"; a piece report of any other reason hides only that piece and leaves the wall public; Confirm stop retires the link and Restore keeps it (B1); the report form shows the §3.11 labels and the same confirmation for an unknown link; link cards are disabled with "Not public yet: {reason}" when `publicNow` is false; slips, Slips returned and link cards are absent in `--prod` (no `public` flag); "Walls · N" counts open reports | WP5 `pieces/` and `WallView`, WP3b merged; the `/rooms/:id/walls/:studentId` App line (or its preview entry until then, §10.1) | PR-5 (dark); public shell built in PR-7 |
| **WP7** Integration | layout | `scripts/check-all.mjs`; the confidence block; cutting the PR slices | all checks pass on 5180; a manual pass in 3 themes | all | — |
| **PR-A1 / PR-A2** Honest room counts (portfolio PLAN Workstream A) | portfolio | A1 (client): ClassroomCard title from `paidModuleOf`, "N opened"; **folded into PR-0** (§3.7, §10.5). A2 (api): `GET /api/rooms` adds `completed_at`, the `deleted_at` filter, `unlockedLessons`, `finishedByAll`, `moduleId`, `activeStudentCount` (expand/contract); `GET /api/rooms/:id` adds `lessonFinished`; the card and the `counts` prop are wired | A1: the card check (in PR-0). A2: Class B, deploy-affecting; `verify-release.mjs` green on the preview before merge and on prod after | WP0 | its own PRs |
| **WP8** Portfolio server | portfolio | §8.3 promoted from drafts after review; routes, freezers, flags (and their `portfolio: {enabled, public}` field on `/hello` and `GET /api/rooms`), admin route, report endpoint; archive-route change; purge and C3 scripts; the api copy of `projectPublicPiece` with a parity test on shared fixtures; the open-reports age check (§10.6); later `vercel.json`, the `vite.config.ts` input map (`{main: "index.html", publicWall: "public-wall.html"}`, E27), `client/public/og/wall.png` plus the og/title meta in `public-wall.html` (D27; Suneet approves the image) and the `verify-release.mjs` extension | Gate C: a test per change, a staging dry-run, schema diff vs prod empty, a backup, an adversarial critic pass, a written rollback, release-verification | D18-D27, PR-S | PR-6, PR-7 |

### 10.4 Order, so that neither session waits
0. **Production fixes, off production, ahead of the train** (§10.5): PR-S, then PR-1b, then PR-0. None waits for a train PR, and none blocks the portfolio branch. PR-S and PR-1b depend on nothing below and do not wait for the SPEC acks. PR-0 does wait on shared-branch work: it ships WP3b plus WP0's `roomLessonGroups` and `paidModuleOf` with their unit tests, so it needs "SPEC v2 acked" (WP0's start condition) and the WP3b commits, which come after WP1 and WP2 commit 1 in the layout sequence (item 2). PR-0 does not wait for PR-CI: the harness, the two new mock rooms and `check-teacher-picker.mjs` stay on the shared branch, so PR-0 adds no mock data to the production chunk (§10.5). The wait costs nothing, because PR-0 is a launch prerequisite, not an urgent fix (header owner facts). The portfolio session prepares PR-S and PR-1b; the layout session prepares PR-0.
1. **Day 0, both sessions, docs only:** SPEC v2 acked. Suneet answers the *code* rows. Portfolio commits WP4a. Layout starts WP0. WP4a's PLAN.md banner is pushed before WP0's first code commit. `types.ts` is written only from SPEC §9.3, never from PLAN.md §4.
2. **In parallel:**
   - Layout: WP0 → WP1 → WP2 (commit 1) → WP3b → WP2 (rest) → WP3 → WP7.
   - Portfolio: WP4a → WP4b, which needs no harness → WP5 (needs WP0's harness and stub) → WP6 (its RoomDetailPage hunk lands after WP3b). WP4c follows as soon as D18-D26 are answered. PR-A2 can run at any time off production. CT-4 starts only after PR-S has merged.
3. **Pull points,** each announced in SYNC:
   - after the WP0 harness;
   - after the WP1 tokens;
   - after the WP3b extraction (the RoomDetailPage handover);
   - after WP4a's types (WP3 compiles against `MyWall`/`FinalPieceState`);
   - after WP4b's `index.ts` + local adapter (WP3's chip and badge checks run; the `check-student-home.mjs` chip assertions are skipped until then, and the skip is logged).

### 10.5 Production PR train
Every PR is cut from production, carries the commits tagged for its slice, has its own gate and a revert ready, and is merged by Suneet.

**First: three production fixes, in this order** (proposed by the portfolio session on 2026-10-29 and relayed by Suneet; Suneet confirms the order with D31 and gives the go on each PR). They fix problems that exist in production today, so none of them waits for a train PR. PR-0 alone waits on the shared branch, for the SPEC v2 acks and its WP3b commits (its Needs cell, §10.4 item 0).

| Order | PR | Owner | Class | Content | Needs |
|---|---|---|---|---|---|
| 1 | **PR-S** Storage lock-down | portfolio | C | One migration (`api/migrations/027_storage_lockdown.sql`, applied by hand; 022-024 are Buddy and 025/026 are reserved for live AI) that drops `"class-lab public read"` (`004_library_and_states.sql:67-69`) and the three auth write/update/delete policies (`:71-81`); the bucket stays public, so known-URL reads keep working. A read-only listing probe script that takes `--staging` (§6 row 24). Why first: live exposure of the bucket (listing, Likely) and open writes over every stored file, including demo children's outputs; any Grades 6-8 PDF naming a real person there probably comes from teacher testing, since no paid student flow is live (owner fact, header Confidence); the one real child-safety problem must not wait behind a cosmetic fix (B3) | the staging listing probe, read-only, run on Suneet's Mac (`.env.staging` is not in the cloud container), before and after a staging dry-run; Gate C in full (test, dry-run, schema diff, the policies' recreate SQL as backup and rollback, an adversarial critic pass); Suneet's approval |
| 2 | **PR-1b** No dollar figures ([#166](https://github.com/loadingpeacefully/class-lab/pull/166)) | layout (opened #166); verified on staging and merged by the G6-8 session with #165, #167 and #168 | A | `PortfolioPage.tsx:94` ("Spent so far $") and `:168` ("Cost $") removed; nothing else. Two lines, a revert ready. It breaks the product's own rule (`TopNav.tsx:147-149`) on a page every child reaches at a lesson end. The easiest fix, not the most important, so it goes second (B5). The `/api/play/progress/all` merge follows in PR-5 | typecheck, build, local check; Suneet's go |
| 3 | **PR-0** Grades 3-8 classrooms | layout | B | The teacher lesson picker only, plus the one card hunk the picker's import removal forces: `RoomDetailPage.tsx:18` import and `:640-642` `MODULE_LESSONS` replaced by the grouped multi-module picker (WP3b, with `roomLessonGroups` and its tests from WP0), plus the ClassroomCard title and count hunk that removes `RoomsListPage.tsx:16` (`:234`, `:268`; the former PR-A1, portfolio-written), with `paidModuleOf` and its test from WP0, which that hunk calls (§3.7). That hunk changes only the card's title and count, nothing else on the card. The two helpers' unit tests are added to `test:client`'s file list (`package.json:29`). **No test tooling:** the harness, the two new devRoomsMock rooms and `check-teacher-picker.mjs` stay on the shared branch (WP0), so nothing but the picker, the card hunk, the two helpers and their tests reaches production. **No grade map:** D5 alone changes nothing a child sees, because the LandingPage paid mode that reads it is never rendered (§2), so it ships in PR-4 (D31). A **launch prerequisite, not an urgent fix**: Suneet confirms no paid student room or flow is live for any grade (paid modules are shared with teachers for testing), so no Grades 3-8 teacher is blocked today. It can follow PR-S | SPEC v2 acked and the WP3b commits made (it carries WP0 and WP3b work, §10.4 item 0); not PR-CI, because PR-0 adds no mock rooms; the helpers' unit tests; `check-teacher-picker.mjs` run on the shared branch with the `[PR-0]` commits, output pasted; a grep of the PR-0 build for `Grade 4 · How AI Works` and `Mixed 1:1s` returns nothing, pasted (the existing devRoomsMock seed is in the production main chunk until PR-CI, §6 row 22); preview review; Suneet's go |

**Then the train:**

| PR | Owner | Class | Content |
|---|---|---|---|
| PR-CI | layout | deploy-affecting (`ci.yml`): full release-verification ladder | the test glob, the dist check + self-test, the devRoomsMock lazy seed, the CI step (called PR-0 in the v1 draft). Must merge before the WP0 harness, mock rooms and checks ship (PR-2) and before any PR-5 work is opened against production. PR-0 does not need it, because PR-0 adds no mock rooms (§10.5) |
| PR-1 | layout | A | WP1 theme and chrome; screenshots in 3 themes |
| PR-2 | layout | B | the WP2 pure extraction + parity test; no behaviour change |
| PR-4 | layout | B | WP3 + the rest of WP2: `/home`, the module page, the redirects, the nav, **D5 inside this PR** (P17, E11, D31) |
| PR-A2 | portfolio | B, deploy-affecting | D10 api + client |
| PR-5 | portfolio | B, dark | WP4b, WP5 and WP6 behind `portfolioEnabled()`; the dist fence proves the mock is absent |
| PR-6 | portfolio | C | portfolio server, private only: migration 023 (applied by hand), the private bucket, child and teacher routes, `PORTFOLIO_ENABLED` (off; flipped on staging first) and the `portfolio: {enabled, public}` field on `/hello` and `GET /api/rooms`, archive-route change, the purge and C3 scripts |
| PR-7 | portfolio | C | public walls: `/api/public`, reports and their emails, `PORTFOLIO_PUBLIC` (off), the admin route, `vercel.json` rewrite and headers, the `vite.config.ts` input, the verify-release noindex assertion, the link-preview asset `client/public/og/wall.png` and the og/title meta in `public-wall.html` (D27; Suneet approves the image). **Preconditions:** PR-S merged with the probe recorded (it ships long before, first in the train); slip text approved (D23); retention and C3 scripts exist; the open-reports age check exists (§10.6) |
| PR-P | layout | B | `PlayPage.tsx:37` distinguishes a network error from a 401, so a Wi-Fi drop does not say "This link doesn't work anymore" |
| PR-D | layout | docs | CLAUDE.md:207 says "21 files, 001–020"; there are 22, ending at `021_student_credits.sql`. Also CLAUDE.md §4's `client/.env`, and §3's hook note (the hook is absent in cloud checkouts; use the installer) |

### 10.6 Deferred and Gate C work: the full list

| Item | Owner | Gate | Depends on | Slot |
|---|---|---|---|---|
| D10 api (`completed_at`, deleted filter, `moduleId`, `lessonFinished`) | portfolio | B, deploy | — | PR-A2 |
| Storage lock-down: drop the anon list/select policy and the three auth write policies (`004:67-81`); the read-only staging listing probe, run on Suneet's Mac | portfolio (Suneet runs the probe and approves) | C | — | PR-S, first (§10.5) |
| Migration 023, private bucket, functions | portfolio | C | D18-D26, WP4c | PR-6 |
| `/api/play/portfolio/*`, `/api/rooms/:id/portfolio/*`, freezers | portfolio | C | 023 | PR-6 |
| `PORTFOLIO_ENABLED` / `PORTFOLIO_PUBLIC` platform flags | portfolio | C | 023 | PR-6 / PR-7 |
| Archive route retires links and ends consent | portfolio | C | 023 | PR-6 |
| Purge job and C3 deletion script | portfolio | C | D24 | PR-6 |
| `/api/public/*`, the report endpoint, Resend report email (`PORTFOLIO_REPORTS_TO`) | portfolio | C, deploy | PR-6, D26 | PR-7 |
| Admin wall-private route | portfolio | C | PR-6 | PR-7 |
| `vercel.json` headers and rewrite; `vite.config.ts` input; verify-release assertion | portfolio | deploy | PR-6 | PR-7 |
| Room detail progress for every lesson (P-7), which unlocks the separate "Open for the class" action and per-child bars on the Walls tab | portfolio | B, deploy | — | after PR-A2 |
| Unlock-id validation against the catalog (PLAN.md:30) | portfolio | B, deploy | — | later |
| `module_id` in `/hello` | — | not needed: `studentScope` resolves the curriculum from opened lessons. `classes.module_id` is optional and null for teacher-created rooms (`rooms.routes.ts:117-118`, `:171`), holds one module while the 6-8 curriculum has two, and is not returned by `/hello` (`play.routes.ts:107-125`) | — | dropped |
| Signed URLs for existing lesson outputs. After PR-S the bucket can no longer be listed or written by any signed-in user, but each output, including Grades 6-8 PDFs naming a real person, stays fetchable by anyone who has its stable URL (the bucket is `public = true`, `004_library_and_states.sql:58-60`; `storage.ts:5`, `:29-30`; `play.routes.ts:714-716`, `:752`, `:816-819`). Pre-existing, not caused by the portfolio. Signed URLs need an api change, because the client reads `public_url` (`play.routes.ts:752`, `:886`) | unassigned until D33 | C | D33, PR-S | BACKLOG.md entry written in WP4a |
| Open-reports age check: a read-only script (or the Resend digest to `PORTFOLIO_REPORTS_TO`) listing open reports older than 2 school days, plus an ops runbook entry, so D26's ops follow-up has an owner | portfolio | C | PR-6 | PR-7 precondition |
| Link-preview asset: `client/public/og/wall.png` and the og/title meta in `public-wall.html` (D27) | portfolio (Suneet approves the image) | deploy | — | PR-7 |
| maze-run / doodle-exhibit freezers: frozen blocks snapshot plus the stageConfig used (or the run trace); teacher-audience render of the blocks only (§3.5 Teacher-only context, §9.3) | portfolio | C | a G1-2 final shipping (D14) | later |
| PlayPage network vs 401 | layout | B | — | PR-P |
| Workstream B (a real new attempt), PLAN C1 (read-only archive, with `Archived3`), co-teacher access via `org_memberships`, cross-room identity | — | C | Suneet | not this programme |

### 10.7 Content tasks (gate: `pnpm validate:lessons`; Suneet approves the wording)

| ID | Task | Drafted by |
|---|---|---|
| CT-1 | about 5 `skills` per module, from the objectives. Example, coding-fundamentals: "Give commands in order" L1, "Repeat moves with loops" L3, "React to events" L4, "Choose a move with if" L5, "Keep a count in a variable" L6 | layout (WP2) |
| CT-2 | fix the 33 manifest `concept` strings that are not concepts ("Apply (combine)", "Ship day", …); add `kind: "project"` to capstone rows | layout (WP2) |
| CT-3 | Grades 6-8 `ships`, from DESIGN.md:13-14. Grades 1-2 needs an author (D30) | layout (WP2) |
| CT-4 | agent-l10 and m8-l10 also write `*_final.json` (`json.dump(dict(sections), …)`), with `files_exist` validators. No task-revision bump, because a bump would un-complete the step. Lands only **after PR-S** merges: the new file is a machine-readable copy of the named `For` person in the same bucket (B3) | portfolio, after PR-S and before PR-6 |
| CT-5 | `finalPiece` entries: how-ai-works {hatch-exhibit, "My Exhibit", `my-exhibit`}; build-an-ai-agent {sheet, "My Agent Card", `finish-card`, `agent_card_final.json`}; ai-inside-your-product {sheet, "My Results Sheet", `print-sheet`, `results_sheet_final.json`} | layout (WP2), values from portfolio |
| CT-6 | optional: change the agent-l8 starter comment from "the person, by name" to "a first name or a role (my gran)" | Suneet decides |
| CT-7 | Grades 6-8 cover art | out of scope (D30) |
| CT-8 | the wall-name word lists (about 40 adjectives, about 40 animals or objects) and the pair blocklist in `wordlists.ts` (§4.2); Suneet approves, because children pick from them | portfolio (WP4b) |
| CT-9 | child-facing plain words for each `TakeDownReason` (the banner, §3.3), and the §3.11 report labels and confirmations. The teacher's `take_down_note` shows to the child only, after the §6 row 9 validator; it is never public | portfolio (WP5/WP6) |

---

## 11. Decisions for Suneet

**First, confirm D1–D10** (the agreed answer set, SYNC.md:272-277). Five consequences to accept knowingly:
- **D4 + D7: the signed slip is per room.** A child who moves to a new class starts private again, and the parent signs a new slip. The alternative is a lasting profile, which is the bigger build.
- **D5 shrinks.** The room's opened lessons decide what a child sees; the grade is only the curriculum fallback when nothing is open. The grade still decides the copy's voice, with the band only when the grade is null (§3.1). D5 ships inside PR-4, not PR-0 (D31).
- **D1 + D5 carry less risk than SYNC assumed.** SYNC called D5 "a Class B change to the live paid student entry". Suneet confirms no paid student flow is live for any grade, so PR-0 and PR-4 change what teachers test with, not what children see today. They stay Class B.
- **D2 follows the child.** The wall's theme follows the child's current theme, re-synced whenever My wall is opened.
- **D6 narrows.** `/projects` stays dark only for demo children and teachers. Paid children never reach it (D11). If D11 is declined, D6 applies to paid children again, and their home flips between a themed `/home` and a dark `/projects`.

Every row below is a genuine open choice with a recommended default. Points the two reviews settled between themselves are not repeated here; they are in §12 and §13.

| # | Decision | Recommended default | Why | Needed before |
|---|---|---|---|---|
| D11 | Paid children's front door is `/home` only. They stop seeing the 15 demo quick projects on `/projects` (all grades, `LandingPage.tsx:484`; once paid rooms go live, a Grade 1 paid child would see the Grades 7-8 hero-comic-studio. No paid child uses `/projects` today: owner fact, header). This lifts 980f932d's "paid off the dashboard until the paid flow ships". **It also reverses the rule recorded at `ModulePage.tsx:148-150`** (from 70f79422): "Paid curriculum modules are teacher + admin only, students reach paid lessons via a backend-scheduled room, never by browsing the module page" (B6). Paid students may open `/modules/:id` only for modules in `studentScope().modules`; anything else → `/home`. (This row absorbs the v1 draft's D11a.) | Yes, both parts | One page, in the child's theme, grade-appropriate (REVIEW §4 item 2). On the module page the room still decides what is open: scope comes only from the room's unlocked lessons (D12), locked rows have no link, and the workspace gate is unchanged (`ProjectWorkspacePage.tsx:205-232`). The child sees the room's schedule and does not browse the catalogue, so the recorded rule's intent holds (REVIEW §4 item 4) | code |
| D12 | A child sees only the modules that hold at least one lesson the teacher opened. Band modules with nothing open are not shown. The rail's single "Next module" teaser on the module page is the one place a module with nothing open is named: greyed, "Your teacher opens this one", no link | Yes | No all-locked cards; a teacher's "everyone open lesson 3" always appears | code (WP0 tests) |
| D13 | Home and module-page content, as one bundle: drop stars, minutes, sort, quiz and the motivational card; authored skills; "lesson", never "class", for children; modules numbered 01/02 by position; overlay placeholder modules hidden; band only when there is one module; voice per grade (band when grade is null); no tick on skills, "Tried in Lesson {n}" (X3); "Finished" (all published lessons done) separate from "on my wall"; unpublished finals shown as "Coming soon" rows on the module page (reverses 49ce031e there); Ships quoted verbatim for Grades 3-8 and hidden for 1-2 | Accept all | Each item is backed by data or its absence (§3.1-3.2). Persisting per-step stars (maze and trainer only, at most 3 per step, never a 5-star lesson rating) would be its own owner-approved change, with a store field and a server column; it is not in this programme | code |
| D14 | When the portfolio is on, Grades 1-2 have no Portfolio nav, and `/portfolio` → `/home`, until a Grades 1-2 final is ready. With the portfolio off (production until PR-6) they keep the nav and the list without `$` (§2) | Yes | Derived from data, so it appears automatically when doodle-l10 or tiny-l10 ships. WP5 asserts both halves: dev for the redirect, `--prod` for the list | code |
| D15 | Remove the teacher's `/portfolio` (redirect to `/rooms`); teacher work lives in the room tabs | Yes | It is a sandbox list showing `$`, and does neither job | code |
| D16 | Teacher's pick and the child's favourite are out of v1 | Yes | A per-room wall holds 0-1 pieces; adding them back later is additive | code (contract) |
| D17 | A try is a frozen snapshot, never a lesson reset. A new try is offered only from an approved piece; after a send-back or take-down the child fixes and resends within the same try | Yes | Buildable now; never burns a try by mistake | code (contract) |
| D18 | Take-down = unpublish + a reason shown to the child + a same-try resend, with no put-back | Yes | Never strands a child on try 3; republishing is always re-checked | drafts |
| D19 | Grades 6-8 sheets publish as a card built from the child's own fields. `For` is always hidden; the teacher can hide any line; the PDF and PNG stay teacher-only. Needs CT-4 | Yes | The L8 lesson asks for a real person by name, so publishing the raw PDF leaks it | drafts |
| D20 | The teacher approves or sends back the child's words, and never edits them | Yes | What is published is always the child's own line | drafts |
| D21 | Consent lasts until it is withdrawn, the class is archived, the child is removed, the slip's scope is widened, or 12 months pass, whichever comes first. One yes covers later approved pieces in that class, and the slip says so | Yes | Paid rooms cannot be archived from the UI (`RoomDetailPage.tsx:172-176`), so without the 12-month bound "until the class ends" can be untrue | drafts |
| D22 | Recording slips: a password re-entry once per "Slips returned" batch plus a confirm; no per-slip code | Yes | A code does not prove the parent (the child carries the slip); the password stops a child at an unlocked laptop. Accepts REVIEW-S9 knowingly: a teacher can record a Yes with no slip, and ClassLab cannot detect it; the mitigation is accountability (§6 row 27) | drafts |
| D23 | The paper: a consent slip with a home part and a return strip (no link), plus a separate link card printed only after yes. Approve the v1 text in §4.7, possibly after a legal review (none was found in the repo). The school keeps the strips. The slip names a ClassLab support address | Yes, with legal review if available | Nothing on paper leads to a live page before consent; a rotated link never invalidates a signed slip | PR-7 |
| D24 | FK on delete restrict (restores P-10/C2); an audited C3 deletion script before PR-6; retention of non-live copies 90 days, consent rows 1 year after the wall ends | Yes | Deletion becomes a deliberate act; no indefinite storage of third-party names | drafts |
| D25 | Archive → the wall goes private, the link is retired, consent ends; the work is kept privately | Yes | Nobody can reach the controls after archive (`playAuth.ts:81`) | drafts |
| D26 | Report a problem: any one report hides the piece or wall at once until the teacher acts. The room's teacher and a ClassLab ops inbox are notified; ops acts if the teacher has not done so within 2 school days (the open-reports age check, §10.6). "I'm this child's grown-up: stop sharing" hides the wall at once and raises "A grown-up asked to stop sharing" in the Walls tab. It changes neither consent nor link. The teacher checks with the family: **Confirm stop** revokes consent and retires the link; **Restore** keeps both (§4.8, B1) | Yes, including the teacher-confirm step | A family showcase, not a feed. Because no report touches consent or the link, the worst a griefer can do is hide a wall until the teacher restores it: no new slip, no new link card. (The v1 draft's rationale was untrue for `grown_up_stop`, which retired the link at once, B1.) The parent still gets an immediate stop, because the hide is instant (§6 row 18) | PR-7 |
| D27 | One generic link-preview image and title for every wall; no public download | Yes | Chat apps keep their own copy of a preview past any take-down | PR-7 |
| D28 | Light theme: darken text and status-label tokens to AA (§7); fills stay Latte. The TopNav bar follows the theme too (§7 item 10): in light theme it becomes Latte mantle, not today's white, a departure from the sheet (sheet:461-462) | Yes | 5 of today's light text tokens fail (2.31–4.37:1); a hard-coded white bar breaks the theme rule | WP1 |
| D29 | D10 in mixed-grade rooms: keep the literal "finished by all N", or a band-aware denominator | Literal | Under D12 every child sees every lesson the teacher opens | PR-A2 |
| D30 | Grades 1-2 Ships lines need an author, and until one is written the cards show none. Grades 6-8 art is a later content task | As stated | No source text exists in `docs/ai-studio/g1-2` | anytime |
| D31 | Release order: PR-S, then PR-1b, then PR-0 (picker only), each off production and ahead of the train, waiting for no train PR; PR-0 waits only for the SPEC v2 acks and its WP3b commits on the shared branch, and carries no mock rooms or test tooling (§10.4 item 0, §10.5); then the §10.5 train, with D5 shipped inside the `/home` PR (PR-4), not PR-0 | Yes (proposed by the portfolio session, 2026-10-29) | PR-S first: live exposure of the bucket (listing, Likely) and open writes, Gate C, and its staging probe is read-only. The files at risk today are demo children's outputs and teacher-testing outputs; any Grades 6-8 PDF naming a real person probably comes from teacher testing, since no paid student flow is live (owner fact, header). PR-1b is the easiest and the least important. PR-0 is a launch prerequisite, since no paid student flow is live. D5 on its own changes nothing a child can see | PR-S |
| D32 | The review tab uses the room page's native look, with the piece preview in the child's wall theme | Yes | The teacher approves the exact public look without a second chrome | PR-5 |
| D33 | After PR-S closes listing and the open writes (B3), existing lesson outputs (Grades 6-8 PDFs naming a real person, the agent card's `For`) stay fetchable by anyone holding their stable public URL in the `class-lab` bucket. This predates the portfolio (§6 rows 7, 24; §10.6). Move outputs to signed URLs now, or later? | Later: a BACKLOG entry, as a separate Gate C api change, because the client reads `public_url` (`play.routes.ts:752`, `:886`). CT-6 (a first name or a role in the starter) lowers the harm meanwhile | The portfolio never links to these files, and once PR-S lands nobody can list them, so a URL must already have been shared. Still, a stable URL to a third party's real name is the same leak D19 prevents on the wall | PR-7 (R1 had PR-S. Moved because B3 makes PR-S's listing drop unconditional, so PR-S no longer depends on this answer; the open question is only signed URLs, which must be settled before the public wall ships) |
| D34 | The public read also requires the room teacher's `user_profiles.status` to be active (`006a_org_projects_audit.sql:131-136`), so a removed or suspended teacher's walls go private | Yes | Nobody can take down or Restore without `ownedActiveRoom`, so such a wall could not be moderated. Inferred: whether `user_profiles` is reliably present on prod is unverified (CLAUDE.md §7: it lives only in the legacy migration dir), so PR-6 verifies it on staging first, and a missing row must not hide every wall | PR-7 |

---

## 12. Flaws raised, and how each was resolved

The ids here (P, E, S) are the three critics'. REVIEW-portfolio.md's own safety list S1-S16 (REVIEW §1.5) is a separate list: it is cited as `REVIEW-S1` … `REVIEW-S16` (for example, REVIEW-S13 is not this section's S13). Every REVIEW finding has its own row in §13.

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
| P12, E7, S1 (blockers), S11 | Three published forms for the PDF; the named `For` person | Fields card; `For` hidden by rule; PDF and PNG teacher-only; no public file route for sheets; Teacher Q5's option A and its page count struck; SYNC.md:133/:172 amended in WP4a. REVIEW-portfolio §1.5 REVIEW-S7's "page-1 PNG" fix is superseded too: page 1 draws `For:` first (`agent-l8-real-task.json:82`, starter `FOR_WHO  # the person, by name`), so any page-1 raster publishes the named person. The personal-details tick (§6 row 4) is kept | §3.9, §4.3, D19 |
| S2 (blocker) | A private return note could be pre-filled into the public note | Separate `return_note`/`wall_note`; never pre-filled across; a WP6 test with a name in the return note | §3.5, §6 row 10 |
| P4, E21 | The band CTA opened a completion card that cannot reopen | Every later entry → `/portfolio#<id>` → SendPieceSheet; the card CTA only at first completion | §3.1, §3.4 |
| P5, E24 | The nav kept "My projects" | "Projects" → `/home`; every TopNav change in WP3, after `/home` exists | §2 |
| P6, E24 | Three answers for the teacher's `/portfolio` | Redirect to `/rooms` (D15); PortfolioPage = demo list + pre-switch-on paid list; MyWallPage new; the teacher completion line drops "portfolio" | §2, §3.4 |
| P7 | "You keep your stars and XP" | "Everything you made stays saved."; a DOM test | §3.3 |
| P8, E25 | Skills derived from non-concept strings; hover on an iPad | Authored manifest skills for both roles; hidden when absent; no hover | §3.2 |
| P9, E25 | Minutes in the teacher view and in the screen-reader name | No minutes anywhere; "Lesson 3, Loops, done, 12 steps" | §3.2 |
| P13, S4, S9, S10, E18 | Consent conflicts, the slip carrying the link, workload, schema, lazy creation | Make-private = intent only, withdraw is separate; password once per batch, no code, nothing written at print; the slip has no link, and the link card comes after yes; the full consent schema, with open columns commented; a workload estimate; wall rows created from the teacher side too | §4.7, §4.8, §5, §8.3 |
| P14, E27, S14 | Public route placement and the build input | Separate shell; `{main, publicWall}` input only in PR-7; the dist check asserts `index.html` and no `public-wall.html`; `/p/*` struck from App.tsx; the App zoom skip dropped; the `index.css` widening kept for preview frames | §7, §8.4 |
| P15, E19, S6, S7 | Report destinations, rotation, parent withdrawal, floods | One endpoint and table; hide without rotation; Restore keeps the link; `grown_up_stop` hides at once and only the teacher's Confirm stop withdraws (B1); the hide is applied even when the caps are hit; the `bug_reports` path dropped; DECISIONS records that D4 supersedes P-15's G4 | §4.9 |
| P16, E14 | D10 denominator and owner | Literal D10; the mixed-room amendment is D29; owner portfolio (the card hunk in PR-0, the former PR-A1; PR-A2; ClassroomCard); LessonSelector shows counts through a prop | §3.7, §5 |
| P17, E11 | "D5 alone shows modules on LandingPage" | Confirmed false: the paid outputs are never rendered (grep). D5 ships in PR-4; SYNC.md:265-267 and Home Q9's "today" line corrected | §10.5 |
| P18, E26, E29, S19, E28 | Branch model, ownership, test runner, hook | One shared branch with slice-tagged commits; the ownership table; types.ts and DECISIONS written by portfolio; the dist check and CI by layout (PR-CI); one glob with `node:test`; the hook installer | §10.1 |
| P19, E20, S5 | Contradictory decision lists; consent lifetime | One deduplicated table, D11–D34 (the v1 D11a is merged into D11, B6); lifetime merged into D21 with the 12-month bound; slip wording matches it | §11 |
| P20, S13, S20 | Scattered Gate C work; retention; admin take-down | §10.6 lists every item; retention and C3 scripts are PR-6/PR-7 preconditions; one admin wall-private route + `PORTFOLIO_PUBLIC` | §10.6 |
| P21, E16, S3, B2 | Name filters: false positives vs leaving out the child's own name, and lowercase names | Whole word, 3+ letters, matched case-insensitively unless the name is also a common word, which then matches only when capitalised (B2). The child's own name is refused; classmates are highlighted on the caption and live on the teacher's wall note, and need the `namesSeen` confirm; the teacher's own name and the room name are refused in the wall note; one tick label ("including this child") and one field name | §6 row 9, §3.5, §4.4 |
| P22 | "Your grown-up said not now" disclosed in class | A "no" renders as plain private | §3.3 |
| E15, S16, REVIEW-S16 | Two caption validators; the teacher's own name in the wall note | One validator: code points, refuse rather than strip, no NFKC, shared vectors, matching the DB check. The wall note also refuses the teacher's own name and the room name; "From my teacher" has no star emoji and no signature | §6 row 9, §3.8 |
| E9 | Manifest-reading tests import a glob | Pure functions take the data; `parseManifest`; bindings never imported by tests | §9 |
| E10 | The freezer needs the store; the adapter must not import it | `snapshot` and `flushSaves` injected by `index.ts` | §9.3 |
| E12 | A 503 still logs a console error | 204 empty + a filtered console + a self-test | §10.2 |
| E17 | Submit races the debounced save | `flushSaves` before submit; `409 not_saved_yet` with one retry | §4.3 |
| E22 | "0 of 1 on my wall" in production | k = 0 when the portfolio is off; the band's step 3 is skipped; a `--prod` assertion | §3.1 |
| E23 | "One module per room, no filters" | Grouping with chips when more than one module | §3.5, §5 |
| E30 | "The server already enforces published" | Reworded: the server enforces unlocked only | §6 row 26 |
| E31 | "Open for the class" vs the active-lesson filter | Single action kept; scope rule 2 uses the last opened lesson | §5, §9.1 |
| S15, REVIEW B3 | The existing public storage exposure, live today | PR-S, its own Gate C PR off production and **first** in §10.5: drops the anon list/select policy and the three write policies after a read-only staging listing probe; CT-4 only after it; probe output in STATUS.md | §6 row 24, §10.5 |
| S17 | WP4 starting on "confirmed" | WP4a is docs and types only; the SQL waits for D18-D26 | §10.3 |
| REVIEW §0.1, REVIEW-S1/S2 | Frozen copies in the public bucket; existing outputs world-readable | Private `portfolio-frozen` bucket, no public file route in v1 (stricter than the review's API-served file); the copy never goes through `uploadToStorage`; the live-output exposure is named in row 24 and D33 | §4.3, §6 rows 7, 24, D33 |
| REVIEW §0.3, §2.1 | Grade picks the curriculum while the room holds one module | Opened lessons decide the curriculum and the modules; grade is a fallback only (D5 shrinks, D12). The room's `module_id` is not used, for the reasons in §10.6 | §9.1, §11 |
| REVIEW §0.5, §2.2 | Invented 5-star lesson rating | Dropped; lessons fraction kept; persisting stars is a separate owner decision (D13) | §3.2 |
| REVIEW §0.6, W1 | PLAN.md still holds the rejected D3/D4 designs | `types.ts` is portfolio's and comes from §9.3 (D3: starter plus own words, 140 characters; D4: teacher-recorded signed slip, `portfolio_consents`, no token); PLAN.md bannered and struck in WP4a; errata in §12.3 | §9.3, §10.3, §12.3 |
| REVIEW §2.1 single home / §4 item 2 | One home for paid children | Adopted as D11: `/home` only, `/projects` → `/home` on the route, the dead paid mode deleted. The nav label stays "Projects" (sheet:9; `TopNav.tsx:135`), pointed at `/home`, and Library and Concepts stay. The review's "Home, Portfolio" nav is not taken, because it silently removes two student destinations | §2, D11 |
| REVIEW §2.2 / §4 item 8 | "Shipped = final piece approved" | Adopted in meaning (counted from `ModuleRecord.live`), worded "on my wall". "Finished" = lessons done. Settled under D13; no separate decision | §3.1, D13 |
| W3 (REVIEW §3) | WP3's chip depends on WP4b, not only WP4a; PR-4 would not build without `lib/portfolio` | WP4b pull point; chip hunks tagged `[PR-5]`; PR-4 gate builds the cherry-picked slice | §10.1, §10.3, §10.4 |
| REVIEW §1.3 "favourite" on My wall | A favourite on My wall | Superseded by D16 | §3.3, §5 |
| Pass-3 screen status (design README.md:57-74) | The SPEC did not say which design files to build from | "Design sources and precedence" block and the pass-3 table under the citation conventions | top of file |

**REVIEW-portfolio §4 → this SPEC.** The review's §4 is now numbered 1-9 in order (REVIEW-portfolio.md:340-349, fixed in `fe73c69e`); this crosswalk uses those numbers.

| REVIEW §4 item | Where it lives here |
|---|---|
| 1 private bucket | §10.6 PR-6 (Gate C, owner-applied); the live-output exposure is D33 |
| 2 single home | D11 |
| 3 the room decides the curriculum | the "D5 shrinks" bullet + D12 |
| 4 students on `/modules/:id` | §3.2 Guard (`ModulePage.tsx:148-150`) + D11 (reversal clause, B6) |
| 5 stars | D13 |
| 6 Shipped / Finished | D13 + §9.5 `stateLabel` "Finished" |
| 7 lock copy | §3 rules ("Your teacher opens this one") and §3.2 "Dropped from the sheet" |
| 8 link preview | D27 |
| 9 private on archive and on report | D25 + D26 |

### 12.2 Where a critic or an answer was wrong or imprecise
- **E17's citation.** `store.ts:634-643` is the localStorage throttle (`:632-650`). The 500 ms server save is `store.ts:2447-2457`, which `ProjectWorkspacePage.tsx:1575-1576` describes. The substance of E17 stands.
- **Consent Q7's "48-char play token" is wrong.** Tokens are `randomBytes(16).toString("base64url")`, 22 characters (`tokens.ts:16-18`), so the guard checks format and the `/p/` prefix, not length. S8 is right.
- **Consent Q7 proposed an ESLint rule.** No ESLint is configured (`client/package.json:11`), so a grep script does the job (`check-portfolio-imports.mjs`).
- **Harness Q6 put the new mock rooms in WP6.** They move to WP0, because WP3b needs a Grade 4 room first.
- **S3's hard refusal of the child's own name** is adopted with the common-word guard: names match case-insensitively, and only names that are also common words need a capital (B2). Without the guard, the P21 and E16 false positives (Will, Hope, Joy) would refuse ordinary sentences; with a capital-only rule, a child typing "me and aarav" would pass (REVIEW B2).
- **P13's re-authentication.** The client-side half is verified feasible, because teachers sign in with a password (`AuthGate.tsx:239`). A server-side recency check through the JWT `amr` claim is inferred, and is verified on staging in PR-6. Until then the ADR says the check is client-side.
- **P14's "Vercel serves built files before rewrites"** is unverified. The plan does not depend on it: the file is not built until PR-7.

**Where REVIEW-portfolio.md was wrong, imprecise or not adopted** (each also has a §13 row)
- **REVIEW §0.3** cited `012_paid_classrooms.sql:49`; the column is at `:50`. Fixed in REVIEW-portfolio.md in `fe73c69e` (R3).
- **REVIEW §0.4** says `/projects` "already has a paid mode". The mode is computed (`LandingPage.tsx:313-318`, `:446-461`) but never rendered: `groups` is drawn only for teachers (`:865`), and a paid child sees only the demo quick projects (`:484`). The duplicate would have come from PLAN.md:90, not from today's page.
- **REVIEW §1.2 item 1 and §1.1 table (a page-1 PNG published)** are superseded by D19. The review's "same component as the public page" rule is kept, through the "As the public will see it" toggle (§3.5).
- **REVIEW §1.2 item 5's server-side roster-name block with a free-text override reason** is adopted in a lighter form: the server requires a `namesSeen` confirm for classmates' names and refuses the teacher's own name in the wall note (§4.4 step 2, §6 row 9). No free-text override reason, because it would be one more free-text field and adds nothing the tick does not give.
- **REVIEW §1.4 row 2(b) and "Page 1 only"** (a published page-1 PNG; pdf.js in the child's browser) are struck. The agent card is one page with `For` (a named person) at the top (`agent-l8-real-task.json`, `FOR_WHO … # the person, by name`), so the PNG would publish the name (D19). A browser-rendered PNG is also client-sent bytes, against the review's own rule (REVIEW §1.4). No PDF rasteriser is added on either side. What the teacher approves and what is published is the fields card from `frozen`, checked by `frozen_sha256`.
- **REVIEW §1.4 "a try is consumed when started"** is not adopted. A try is spent when its first submission is inserted (§4.5 item 2). Starting a try is only navigation, so a mistaken tap cannot burn one of the 3 tries (D17, P-16). Same `portfolio_tries` shape.
- **REVIEW §1.4 "the child keeps read-only access (PLAN C1)"** describes a planned change, not current behaviour. `playAuth.ts:81` refuses archived rooms outright, and PLAN C1 is a non-goal here (§1, §10.6). After archive, the wall is private and the child cannot reach it. The work is kept privately (P-10), and the teacher still sees it.
- **REVIEW §1.4 deletion** reasons from PLAN.md §6.11's no-FK default (PLAN.md:237). D24 picks FK restrict instead. The read-time joins are kept as defence in depth, and `classes.deleted_at` is added to them (§4.7 item 8).
- **REVIEW §2.2 "fall back to `subtitle`"** is rejected. The subtitles carry emoji and "classes". The line is omitted instead (§3.1).
- **W4 (REVIEW §3)** said D10 had no owner. It does: portfolio, the PR-0 card hunk (the former PR-A1) and PR-A2 (§5). Moving it to layout would put two writers on ClassroomCard. The API-gated and mock-only parts are adopted (§5).
- **W9 (REVIEW §3)** proposed `{projectId, available}`. The §9.1 union already covers both cases with reasons; the review's two lessons become explicit test cases (§9.1).
- **Provenance.** REVIEW-portfolio.md:3-4 says it was written "at `ef54c98`", but it cites `sheet-text.txt`, which first exists in aa1de398. Its real base is `8388e226` (ef54c98 plus the design-system sheet and built renders). The §4 renumbering to 1-9 landed in `fe73c69e`. The base-commit line (REVIEW-portfolio.md:4) still says `ef54c98`; the portfolio session corrects it before it acks v2.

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
  - PLAN.md:47's single `html[data-theme="light"] .sd-root{}` block is replaced by theme-scoped variables (§7 item 3), so the light values do not leak into dark preview frames.
- **Superseded portfolio design in PLAN.md:**
  - PLAN.md:130, the DEV-panel resolver, is struck; the mock uses the teacher's real control.
  - PLAN.md:136 and :232 describe fixed starters, and PLAN.md:235 a QR slip. Both are replaced by D3 and D4.
  - PLAN.md:153's `Visibility` is replaced by `WallState`.
  - PLAN.md:154 left `taken_down` with no way out. It is now resendable.
  - PLAN.md:179's `portfolio_parent_confirmations` is replaced by `portfolio_consents`.
  - PLAN.md:188 put frozen files in the public bucket. They go to a private bucket and are not deleted on take-down.
  - PLAN.md:231 (§6.5) said "band OR unlocked[]". Struck: it reopens the 403 save-loss bug (`catalog.ts:127-133`). The gate stays unlocked-only.
  - PLAN.md:16, :26, :143, :147 and :215 route `/p/:handle` and `/p/:handle/:pieceId`, and PLAN.md:157-176 describe them with no rotation (REVIEW-S4); PLAN.md:233's "server-owned slug" is the `link_id`. All are replaced by `/p/<linkId>` and `/p/<linkId>/<moduleId>` (§4.1) and the §4.8 retirement rules.
- **Prototype:** Proto.dc.html:522 builds the link from the wall name (`brave-otter-17`, shown at :164, :391, MyWall3:95, Parent3:64). That form can be enumerated (about 40×40 names × 100 suffixes) and is superseded by §4.1. The wall name is never in a URL.
- **DECISIONS.md:** D24 amends P-17. Earlier tries are kept for the teacher for 90 days after a supersede or take-down, not indefinitely (§4.5, §4.11).
- **Design hand-off** (`docs/portfolio/design/`), annotated in the WP4a docs commit:
  - README.md:27 "current for flow and behaviour": add "except where SPEC.md differs (SPEC header, Design sources and precedence)".
  - README.md:48-53 (the REVIEW proposals "not yet in any screen") are now specified in §4.1, §4.13/D27, §3.6, §3.5/§6 rows 4 and 9, and §4.10/D25.
  - README.md:61 `Private3` (P5) current → "current as the single unavailable page (layout); copy superseded by SPEC §3.10".
  - README.md:62: Note3's "Start a new try instead" button is superseded by D17.
  - README.md:65 `Archived3` (C8) current → deferred with PLAN C1, because archived children cannot sign in (`playAuth.ts:81`, §4.10). REVIEW-portfolio.md:216 "The child keeps read-only access" is deferred the same way.
  - `canvas/canvas.json:23` labels pass 2 "current"; it is superseded (README.md:76-78).
  - RESEARCH-references.md:113 and :117 name "Watch it run" and "My favourite" as landed. Both are out of v1 (§3.9, D16).
- **REVIEW-portfolio.md:** :270 and :344 cited `ModulePage.tsx:147-148`; both now cite `:148-150` (fixed in `fe73c69e`, R80). REVIEW-portfolio.md:4's base commit is still open (§12.2 Provenance).
- **RULINGS.md** (superseded where v2 differs; RULINGS stays as history):
  - R44 item 2 ("PR-S does not remove public read … if the probe shows listing, that blocks PR-7 and goes to Suneet") and its "Owner: Suneet / later" §10.6 row are replaced by B3: PR-S drops the anon list/select policy, first and alone (§6 row 24, §10.5).
  - R1 item 2's "if the probe lists objects, drop the anon SELECT policy too" is replaced the same way: the drop is unconditional; the probe proves the exposure and the fix.
  - R22 item 1's "as a capitalised whole word" is replaced by B2's case-insensitive match. R22's `namesSeen` confirm stays.
  - R49's "grown_up_stop … retired" row and "Checked with the family: keep sharing (new link)" are replaced by B1: hide only; Confirm stop revokes and retires; Restore keeps both.
  - R41's "D33 (OPEN)" for the active-teacher check is D34 here (R1 took D33).
  - X2's "and the grade map" is replaced by D31: the grade map ships in PR-4.
- **BACKLOG.md** (WP4a): add the pre-existing exposure as its own Gate C item. Grades 6-8 output PDFs, including the named `For` person, are world-readable at stable URLs in the public `class-lab` bucket (`public = true`, `004_library_and_states.sql:58-60`; `storage.ts:5`, `:29-30`; `play.routes.ts:714-716`, `:752`, `:816-819`). BACKLOG.md:92 mentions the output routes but not this exposure (D33, §10.6).
- **SYNC.md:**
  - SYNC.md:51 gives the drafts path as `api/migrations/drafts/`. It is `docs/portfolio/drafts/`.
  - SYNC.md:133 and :172, "page 1 plus a download", are replaced by D19.
  - SYNC.md:265-267's D5 claim is false (see P17).
  - SYNC.md:247-249's WP4 start is now WP4a docs first, then WP4c after D18-D26.
  - The "Three production fixes" table (layout response to Differences, `6a3d4ba8`) lists PR-1b, PR-0, PR-S in that order, and PR-0 with "and the grade map". The order is now PR-S, PR-1b, PR-0, and PR-0 is the picker only (§10.5, D31). Its "PR-0" is the Grades 3-8 picker; the v1 draft's infra PR is renamed PR-CI.
  - "Layout session: review process change" says the lesson-end exits "keep landing" on `/portfolio`, while the v1 draft re-pointed `:2490` to `/home`. v2 follows SYNC and X1: no exit is re-pointed (§2).
- **CLAUDE.md**, fixed in PR-D:
  - CLAUDE.md:207 says "21 files, 001–020". There are 22, ending at `021_student_credits.sql`.
  - §4's `client/.env`.
  - §3's hook note: the hook is absent in cloud checkouts; use the installer.
- **Naming collision.** `docs/portfolio/PLAN.md` §2 numbers its own decisions D1–D7, which collide with SYNC's D1–D10. In this SPEC, "Dn" always means the SYNC set or D11+, and the portfolio PLAN's items are cited by workstream (A1, B5, C3, §6 D4).

---

## 13. Reconciliation with REVIEW-portfolio.md

The portfolio session wrote [REVIEW-portfolio.md](REVIEW-portfolio.md) before it saw this SPEC; R82-R108 come from the design hand-off it points to (`docs/portfolio/design/README.md`). Each finding was checked against the code and against this SPEC.

Verdicts:
- **same**: the SPEC already said it; at most a citation or a word was tightened.
- **adopted from review**: the review's version is now the SPEC's.
- **kept SPEC**: the SPEC's version stands; the reason is in the cited section, and the review's error, if any, is in §12.2.
- **merged**: both contributed.
- **owner decides**: a §11 row for Suneet.

**Contest outcome.** The portfolio session checked all 22 *Rejected* rulings against the code they cite and contests none (SYNC.md "Contested rulings", `fe73c69e`). Two *Changed (merged)* rulings contradicted B-items the layout session had already accepted; v2 takes the B wording: R44 follows B3, R22 follows B2. R49 is brought in line with B1 the same way. The rows after R108 cover the points sent through Suneet (X1-X3, RULINGS.md §0) and REVIEW-portfolio.md "Differences from SPEC.md" (A1-A9 conceded, B1-B6 accepted).

| R | Finding (REVIEW ref) | Verdict | Where it now lives |
|---|---|---|---|
| R1 | Outputs already world-readable; frozen copies planned in the public bucket (§0.1, REVIEW-S1) | merged; the conditional SELECT drop replaced by B3; owner decides D33 (signed URLs) | §4.3 step 4, §6 rows 7 and 24, §10.5 PR-S, §10.6, §11 D33, §12.1, §12.3 |
| R2 | Public URL derived from the wall name, guessable (§0.2, REVIEW-S3) | same (§6 row 13 "slug" → "link id") | §4.1, §6 rows 11-13, §12.3 |
| R3 | Grade picks the curriculum, but a room has one module (§0.3) | kept SPEC (not contested; REVIEW's `:49` cite fixed in `fe73c69e`) | §9.1 tests, §10.6, §12.1, §12.2 |
| R4 | `/home` duplicates `/projects`' paid mode (§0.4) | same | §2, D11, §12.2 |
| R5 | The sheet's stars do not exist (§0.5) | same (reason corrected: trainer passes at 2 stars) | §1, §3.2, D13, §12.1 |
| R6 | PLAN.md still holds the rejected D3/D4 (§0.6, W1) | kept SPEC | §10.3 WP4a, §10.4, §12.1 |
| R7 | `profile.handle` is the real first name (§1.1) | same (citations corrected) | §2, §4.2 item 5 |
| R8 | Link id separate from the wall name; name need not be unique (§1.1) | merged | §4.1 item 6, §4.2 item 3 |
| R9 | Piece URL keyed by piece id (§1.1) | kept SPEC (module id) | §4.1 item 5, §6 row 12 |
| R10 | Rename never changes the link (§1.1) | same | §4.2 item 4 |
| R11 | Child or teacher can make a new link; old link private (§1.1) | kept SPEC (teacher only, no redirect) | §4.8 |
| R12 | Rotate the link on revocation (§1.1, REVIEW-S4) | merged | §4.8, §8.3, §6 rows 11 and 20, §12.3 |
| R13 | `Private3` as the one miss page (§1.1) | kept SPEC (neutral copy; only the API returns 404) | §3.10, §12.3 |
| R14 | Generic link preview (§1.1, REVIEW-S5) | same | §4.13, D27 |
| R15 | Review per room on RoomDetailPage (§1.2) | same | §3.5, §5 |
| R16 | Mixed modules: group by module, oldest first (§1.2) | merged | §3.5, §5 |
| R17 | Badges per row (§1.2) | merged (one derived pill) | §3.5 |
| R18 | Teacher sees exactly the public card (§1.2 item 1) | merged (public-view toggle; no PNG) | §3.5, §10.3 WP6, §12.2 |
| R19 | Blocks or code snapshot for judgement (§1.2 item 2) | merged | §3.5, §6 row 7, §10.6 |
| R20 | The teacher note is public too (§1.2 item 3) | merged | §3.5, §6 row 9 |
| R21 | Required personal-details checkbox (§1.2 item 4) | merged (SPEC scope, review's "in the piece, caption or note") | §3.5 |
| R22 | Server-side name check before Approve (§1.2 item 5, REVIEW-S6) | merged (`namesSeen`, no free-text reason); **corrected by B2**: names match case-insensitively unless also a common word; the teacher-confirms-classmates step stays | §4.4 step 2, §6 row 9, §9.3, §3.5, §10.3 WP4b and WP6, §12.1, §12.2, §12.3 |
| R23 | Earlier tries, collapsed (§1.2 item 6) | same | §3.5, §4.5 |
| R24 | Consent row schema (§1.2) | kept SPEC (no `note` column) | §8.3 |
| R25 | Slip controls vs the student-row badge (§1.2, W5) | same | §3.6, §10.1 |
| R26 | Consent and the child's switch in either order (§1.2) | same | §3.3, §4.7 |
| R27 | My wall and the teacher view are different jobs; favourite (§1.3) | kept SPEC (no favourite, D16) | §5, §12.1 |
| R28 | Teacher view answers "what is public now" (§1.3) | merged (Live pieces cell) | §3.6, §9.3 |
| R29 | `OnWalls3` superseded (§1.3) | same (with R103) | §3.6, header |
| R30 | Freeze server-side, never client bytes (§1.4) | same | §4.3 |
| R31 | Hatch exhibit subset of the ledger (§1.4) | merged | §9.3, §4.3 |
| R32 | Sheet: page-1 PNG from the stored PDF (§1.4) | kept SPEC (D19) | §4.3, §12.2 |
| R33 | Content version for replayed kinds (§1.4) | merged | §9.3 |
| R34 | PDFs at overwritten paths (§1.4) | merged | §4.3, §6 row 16, §10.6, §12.3 |
| R35 | Page 1 only, pdf.js in the browser (§1.4) | kept SPEC (D19) | §12.2 |
| R36 | Resend = same try, revision + 1 (§1.4) | same | §4.5 |
| R37 | A try is consumed when started (§1.4) | kept SPEC (spent at first send) | §4.5, §12.2 |
| R38 | Superseded pieces kept for the teacher (§1.4) | merged (90-day purge stated) | §3.5, §4.5, §12.3 |
| R39 | Take-down keeps the files (§1.4) | same | §4.6 |
| R40 | Archive: private; child keeps read-only access (§1.4) | kept SPEC (no child access) | §4.10, §12.2 |
| R41 | Deletion: read-time joins and a purge (§1.4, REVIEW-S11) | merged; owner decides D34 | §4.7 item 8, §4.8, §6 row 20, §3.10, D34, §12.2 |
| R42 | A child in two rooms (§1.4) | same | §4.12 |
| R43 | Public computed at read time, per piece (§1.5) | merged | §4.7 item 8, §6 row 20 |
| R44 | Existing outputs world-readable (REVIEW-S2) | adopted from review; **corrected by B3**: item 2 ("PR-S does not remove public read … goes to Suneet") and the "Suneet / later" row are struck; PR-S drops the anon list/select policy, ships first and alone; CT-4 after it | §6 rows 7 and 24, §10.5, §10.6, §10.7 CT-4, §12.3, D33 |
| R45 | Names in 6-8 PDFs: page-1 PNG plus checkbox (REVIEW-S7) | kept SPEC (D19) | §12.1 |
| R46 | Child approves for the parent (REVIEW-S8) | same | §6 row 2 |
| R47 | Teacher records consent with no slip (REVIEW-S9) | merged | §6 row 27, §4.7 slip text, D22 |
| R48 | Search engines (REVIEW-S12) | same | §4.13 |
| R49 | "Report a problem" with no destination (REVIEW-S13) | merged; **brought in line with B1** (no report touches consent or link; Confirm stop or Restore); owner decides the D26 confirm step | §3.6, §3.11, §4.8, §4.9, §6 row 18, D26, §12.3 |
| R50 | Mock shipped to prod (REVIEW-S14) | same | §6 row 22, §8.4 |
| R51 | `profile.handle` in the public DOM (REVIEW-S15) | same | §6 row 5 |
| R52 | Teacher or room name on the public page (REVIEW-S16) | merged | §3.8, §6 row 9, §3.5, §10.3 WP6, §12.1 |
| R53 | One student home; nav "Home, Portfolio" (§2.1, §4 item 2) | kept SPEC (nav label stays "Projects") | §2, D11, §12.1 |
| R54 | `ModulePage` student bounce reversed without saying so (§2.1, §4 item 4) | adopted from review; owner decides D11 (D11a merged into it, B6) | §3.2 Guard, D11, §12.3 |
| R55 | `gradeToBand` citation (§2.1) | same | §12.3 |
| R56 | Minutes are real data (§2.2) | kept SPEC (dropped) | §3.2 |
| R57 | Skills from concept chips; no "mastered" (§2.2) | merged (authored skills, review's meaning guard); the tick removed by X3 | §1, §3.2, §8.2 |
| R58 | Module quiz (§2.2) | same | §3.2 |
| R59 | Sort control (§2.2) | same | §3.2 |
| R60 | Classes vs lessons (§2.2) | merged | §3.2, §5, §10.3 WP2 |
| R61 | Ships line falls back to the subtitle (§2.2) | kept SPEC (omitted) | §3.1, §12.2 |
| R62 | "Shipped" = final piece approved (§2.2, §4 item 8) | kept SPEC (worded "on my wall") | §3.1, §10.3 WP2, §12.1 |
| R63 | Lock copy (§2.2, §4 item 9) | same | §3 rules, §3.2 |
| R64 | Next-module teaser from the curriculum (§2.2) | adopted from review | §3.2, D12, §10.3 WP3 |
| R65 | Motivational card (§2.2) | same | §3.2 |
| R66 | Nav: real items; white bar (§2.3) | merged | §1, §2, §7 item 10, §10.3 WP1, D28 |
| R67 | Test every theme (§2.3) | merged | §7, §10.3 WP1, §12.3 |
| R68 | CTA contrast per theme (§2.3) | merged | §7, §10.3 WP1 |
| R69 | Emoji in the manifests and pieces (§2.3) | merged | §3 rules, §5, §10.3 WP2 |
| R70 | D6 disappears for paid children (§2.3) | merged | §1, §11 |
| R71 | `/projects` vs `/home` vs `/modules` (§2.4) | same | §2 |
| R72 | `types.ts` owned by layout (W2) | same | §9.3, §10.3 |
| R73 | WP3's chip needs the portfolio port (W3) | merged | §10.1, §10.3 WP3, §10.4, §12.1 |
| R74 | D10 has no owner (W4) | kept SPEC (portfolio owns it) | §5, §12.2 |
| R75 | WP6 blocked on WP3's App routes (W6) | merged | §10.1, §10.3 WP5 and WP6 |
| R76 | Two writers on DECISIONS.md (W7) | same | §10.1 |
| R77 | Harness env names (W8) | same | §10.2 |
| R78 | `isFinalLesson` edge cases (W9) | kept SPEC (union + test cases) | §9.1, §12.2 |
| R79 | One frozen-piece renderer (W10) | same | §9.4 |
| R80 | §4 items numbered out of order | kept SPEC (crosswalk added); REVIEW renumbered 1-9 and its `ModulePage` cite fixed in `fe73c69e` | §12.1 crosswalk, §12.2, §12.3 |
| R81 | "Differences from SPEC.md" placeholder; review base commit | merged; the section is filled (A, B, C) and the contest round closed; the base-commit line is still open | header, §12.2 |
| R82 | Canvas provenance (design README:3-6) | adopted from review | header, citation conventions |
| R83 | 22 screenshots by role (design README:10-16) | adopted from review | header, §3.3, §3.8, §4.7 |
| R84 | Canvas files need `support.js`; blob images (design README:17-21) | adopted from review | header, §8.4 |
| R85 | RESEARCH-references.md (design README:22-23) | adopted from review | header, §12.3 |
| R86 | Proto current for flow, P-15 to P-18 (design README:27-32) | merged (SPEC wins on flow) | header, §12.3 |
| R87 | Not current for the look (design README:34-39) | merged | §3 rules, header |
| R88 | Theme rule; prototype dark only (design README:40-41) | same | §7, header |
| R89 | D4: no parent phone approval (design README:44-47) | same ("Parent said yes" labels) | §3.6 |
| R90 | REVIEW proposals not yet in any screen (design README:48-53) | merged | §3.5, §12.2, §12.3 |
| R91 | Robo's Big Day Out is not the CF final (design README:54-55) | same | header |
| R92 | `Private3` current (design README:61) | kept SPEC (layout only) | §3.10, §12.3 |
| R93 | `Note3`, `NewTry3` current for flow (design README:62) | kept SPEC (no "Start a new try instead") | §3.3, §12.3 |
| R94 | `NamePick3` (design README:63) | same | §4.2 |
| R95 | `Empty3` current for flow (design README:64) | merged | §3.3 |
| R96 | `Archived3` current (design README:65) | kept SPEC (deferred with PLAN C1) | §4.10, §1, §10.6, §12.3 |
| R97 | `Submit3`, `Celebrate3` on the final lesson only (design README:66) | same | header pass-3 table |
| R98 | `Piece3`, `PiecePhone3` layout current (design README:67) | merged | header pass-3 table |
| R99 | `Review3` partly current (design README:68) | same | header pass-3 table |
| R100 | `Rooms3` wording superseded (design README:69) | same | header pass-3 table |
| R101 | `Main3`, `Phone3` superseded (design README:70) | same | header pass-3 table |
| R102 | `MyWall3` superseded (design README:71) | same | header pass-3 table |
| R103 | `OnWalls3` superseded (design README:72) | merged | §3.6, §4.6 |
| R104 | `Parent3` superseded by D4 (design README:73) | same | §4.7, header |
| R105 | `LinkCard3` superseded (design README:74) | same | §4.13, header |
| R106 | Passes 1-2 and A/B/C are history (design README:76-78) | adopted from review | header, §12.3 |
| R107 | `/_blob/` map to repo assets (design README:80-92) | adopted from review | header, §10.3 WP5 |
| R108 | Drawn maze, doodles and maths answers are mockups (design README:94-95) | same | header |
| X1 | `/portfolio` is a child page; every lesson-end exit needs a named destination (RULINGS §0) | adopted | §2 overlaps (destination table), §3.4, §5, §10.3 WP3 and WP5 |
| X2 | Grades 3-8 lesson picker ships as its own PR (RULINGS §0) | adopted; "and the grade map" replaced by D31 (the map ships in PR-4); PR-0 ships third, after PR-S and PR-1b, as a launch prerequisite, not first (production-fix order, 2026-10-29; no paid student flow is live) | §1 item 4, §5, §10.3 WP3b, §10.5 PR-0, D31, §12.3 |
| X3 | No tick on "Skills you'll build" (RULINGS §0) | adopted ("Tried in Lesson {n}") | §1, §3.2, §5, D13 |
| A1-A9 | REVIEW "Differences" A: subtitle never a Ships fallback; minutes dropped; authored skills, at most 6; Grades 6-8 card from the child's fields with `For` hidden; a try spent at first submission; archived children cannot sign in; piece URL `/p/<linkId>/<moduleId>`; teacher-only rotation; D10 owned by portfolio | conceded by the review; SPEC unchanged | §3.1, §3.2, §4.3, §4.5, §4.1, §4.8, §4.10, §5 |
| B1 | Anyone holding the link could permanently revoke consent | accepted (`6a3d4ba8`): a grown-up stop hides at once and raises "A grown-up asked to stop sharing"; only Confirm stop revokes and retires; Restore keeps both; D26 rationale corrected | §3.6, §3.11, §4.8, §4.9, §6 row 18, §9.3 `ReportResolution`, §8.3 reports, D26 |
| B2 | The own-name check missed lowercase names; the wall note was never checked against classmates | accepted: case-insensitive unless also a common word; the same live highlight on `wall_note` | §3.5, §6 row 9, §10.3 WP4b and WP6, §12.1, §12.2 |
| B3 | Storage exposure wider than PR-S fixed, and live today | accepted: PR-S drops "class-lab public read" (`004:67-69`) and the three write policies, its own Gate C PR, first, after a staging listing probe; CT-4 only after PR-S | header Confidence, §6 rows 7 and 24, §10.5, §10.6, §10.7, D31, D33 |
| B4 | The link id reached the child before it was public | accepted: `linkId` only when `state === "public"`, in the adapter and the route, tested | §1, §3.3, §6 row 28, §8.3 API.md, §9.3 `MyWall`, §10.3 WP4b |
| B5 | PR-1b fixes a live breach and should ship early | accepted: the `$` removal (`PortfolioPage.tsx:94`, `:168`) ships alone, class A; second in the order, after PR-S (D31) | §2, §10.3 WP5, §10.5, D31 |
| B6 | A recorded decision (`ModulePage.tsx:148-150`) reversed with no decision row | accepted: D11 gains the reversal clause (D11a merged in) | §3.2 Guard, D11, §12.1 crosswalk |