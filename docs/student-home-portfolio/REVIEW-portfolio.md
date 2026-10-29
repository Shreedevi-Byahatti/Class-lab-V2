# Independent review: student home + portfolio plan (portfolio session)

Status: **REVIEW, 2026-10-29.** Written by the portfolio session before reading the
layout session's SPEC.md, on branch `agent/student-home-portfolio` at `ef54c98`.
Read: `docs/student-home-portfolio/PLAN.md`, `SYNC.md`, `docs/portfolio/PLAN.md`,
`docs/portfolio/DECISIONS.md` (P-1 to P-18), and the code cited below.

Design sheet: reviewed from `docs/student-home-portfolio/design-system/`
(`sheet-text.txt` line numbers cited as `sheet:N`; `sheet-00.webp` home,
`sheet-01.webp` module detail) and `design-system/built/` (what exists today).
The first draft of this file worked from a verbal description of the sheet;
every point that depended on it was re-checked against the sheet text.

Labels: **[Certain]** checked in code with `file:line` · **[Likely]** strong
inference · **[Guessing]** no evidence, needs a decision.

---

## 0. The six findings that change the plan

1. **[Certain] Children's outputs are already world-readable today, and the plan
   would put frozen pieces in the same place.** The `class-lab` bucket is
   public-read (`api/migrations/004_library_and_states.sql:56-67`; the comment says
   "public read so portfolio share URLs work"). Lesson outputs, including
   `agent_card.pdf` and `results_sheet.pdf`, live at stable paths
   `students/<studentId>/<project>/outputs/<file>`
   (`api/_routes/play.routes.ts:713-716`, written at `:816-819`). PLAN.md §4 puts
   frozen copies under `portfolio/<submissionId>/` in that bucket and deletes them
   on take-down (PLAN.md:188). As a result, every *submitted* piece (unapproved,
   sent back, superseded) is readable by anyone holding the URL from the moment
   it is sent. **Mechanism:** frozen copies go to a new **private** bucket, and
   are served only through the public API after the server checks (§1.5) pass.
   They are never shown as a raw bucket URL.
2. **[Certain] The public URL plan contradicts itself and is guessable.**
   PLAN.md §4 routes `/p/:handle`, while §6.7 says the slug is "server-owned,
   never derived from the handle". The prototype's
   `classlab.app/p/brave-otter-17` is adjective + animal + 2 digits: a few hundred
   thousand combinations, which can be enumerated. An "unlisted" page is only as
   private as its URL is unguessable. **Mechanism:** §1.1.
3. **[Certain] A child's modules come from their grade, but a room has one
   module.** `classes.module_id` is a single text column
   (`012_paid_classrooms.sql:49`). PLAN.md §3.2 picks the curriculum from
   `gradeToBand(grade)` and opens a lesson only if it is in that curriculum *and*
   in `unlocked[]`. A Grade 4 child seated in a Coding Fundamentals room (mixed
   grades are normal in small schools and tutoring) gets the Grades 3-5
   curriculum and every lesson locked. **Mechanism:** the room's `module_id` and
   `unlocked[]` decide what is open; grade only picks the curriculum when the room
   has none.
4. **[Certain] `/home` duplicates a page that already exists.** `/projects`
   (`LandingPage.tsx`) already has a paid mode: "a paid classroom student: their
   grade's curriculum, with locks" (`LandingPage.tsx:314-318`, `:446-459`). PLAN.md
   adds `/home` for the same child and keeps the Projects link (PLAN.md:90). That
   gives two lesson lists, in two looks (D6 keeps `/projects` dark), from two
   progress merges until WP2 lands. **Mechanism:** §2.1.
5. **[Certain] The sheet's star system does not exist in the product.** The
   sheet gives every lesson row a 5-star rating (`sheet:101-161`) and sums them
   in the rail: "★ 11 of 40 stars" = 8 lessons × 5 (`sheet:165-167`). The code
   has 2-3★ *per step*, computed on the win screen (`TrainerStage.tsx:1088`,
   `LevelCompleteSplash.tsx:31-40`; the 2★/3★ rules at
   `data/projects/schema.ts:102-104`) and never saved: `store.ts` has no stars
   field (grep: no matches). Only maze and trainer stages award them; `teach` steps,
   about half of all steps (211 of 436 `stageType` entries in
   `data/projects/*.json`), award none. A 5-star lesson rating has no scale,
   no data and no rule behind it. Showing it means inventing it.
   **Mechanism:** §2.2.
6. **[Certain] PLAN.md still describes the D3 and D4 answers it replaced.** §6.6
   "fixed starter + fixed endings, no free text", §6.9 "teacher-printed QR consent
   slip", and the draft table `portfolio_parent_confirmations` with a token hash
   (PLAN.md:179) all describe the rejected options. Both sessions agreed the
   replacements in SYNC.md (`80225cb`, `ef54c98`); PLAN.md and `types.ts` must be
   rewritten to them before WP0 writes `types.ts`.

---

## 1. Portfolio mechanisms, from the code

### 1.1 The link: handle, uniqueness, rename, old links, URL shape

**Today [Certain]:**
- The profile handle is client-only, stored in the browser's persisted store
  (`store.ts:49`, `:573`).
- It is seeded from the roster name: `sanitizeHandle(studentName)`
  (`store.ts:732-733`, `lib/profile.ts:130-133`). So it is usually the child's
  real first name.
- The tag is a client-generated 4 digits (`store.ts:50`, `:574`).
- Nothing on the server knows either. The only public route,
  `/u/:handle/a/:slug`, always returns 404 (`api/_routes/applab.routes.ts:15-21`).

**Mechanism:**
- **Two separate things.** The **link id** is a server-minted random 12-character
  base58 string (the `tokens.ts` minting pattern), unique by a DB constraint. The
  **wall name** ("Brave Otter") is display text from the word lists. It does not
  need to be unique, because it is never part of a URL. `profile.handle` is never
  read by any portfolio code.
- **URL shape:** `/p/<linkId>` for the wall, `/p/<linkId>/<pieceId>` for a piece.
  `pieceId` is the submission's uuid, not a lesson slug, so piece URLs don't
  reveal which lessons exist.
- **Rename** (roll a new wall name) changes only the display name. The link keeps
  working, so links already sent still open.
- **New link** rotates the link id. The old link then renders the private page.
  There is no redirect, because a redirect would leak the new link to anyone
  holding the old one.
  - The child or teacher can rotate on demand ("Make a new link").
  - The server rotates **automatically when consent is withdrawn** (§1.5), so
    links already forwarded to family groups die with the consent.
- **Private, empty or taken down:** one page, Private3, which says nothing about
  the child (no name, no avatar). The response is HTTP 404 with `X-Robots-Tag:
  noindex` and `Cache-Control: no-store`. A wall that is public but has zero live
  pieces renders this same page, so an empty wall does not confirm that the
  child exists.
- **Link preview (P6) — change.** WhatsApp and Facebook fetch `og:image` once
  and cache it on their own servers, so a child's work in the preview survives a
  take-down inside every chat it was sent to. Their crawler also does not run
  JavaScript, so an SPA cannot set per-wall tags without a server-rendered
  route. **Use a generic ClassLab card with no child work; drop P6 as
  designed.**

### 1.2 Teacher approval

**Where:** per room, on `RoomDetailPage.tsx` (869 lines), as a portfolio tab.
- The Rooms list shows "N to check" per room (screen G3), which is the
  cross-room entry point.
- No separate cross-room inbox in v1: a teacher works one class at a time, and
  per-room review keeps every query owner-scoped via `ownedRoom`.

**Mixed grades and modules in one room:**
- [Certain] A room has one `module_id`, but `unlocked_projects` is a free list
  (`012:46-49`), and the Grades 1-2 curriculum has two modules
  (`catalog.generated.json`: `coding-g1-2-paid` →
  `coding-fundamentals, teach-the-machine`).
- So the queue is **grouped by module**, and within a group sorted
  **oldest-waiting first** (fair, and nothing ages out of sight).

**Badges per row:**
- try N of 3;
- "re-sent after a note" (a later revision of the same try);
- the child's sharing state: private / asking / public;
- the parent-slip state (recorded or not).

**What the teacher sees before Approve, all of it frozen:**
1. **Exactly what the public card will show**, rendered by the same component
   the public page uses: the frozen piece (for the Grades 6-8 PDFs, the page-1
   image that will be published, not the live PDF), the child's caption and the
   wall name.
2. The child's blocks or code snapshot, for judgement only. It is never
   published.
3. The teacher-note field. **The note is public too**, so the personal-details
   check covers it.
4. **Required checkbox:** "No names or personal details of other people, in the
   piece, the caption or my note."
5. **A server-side name check:** on approve, the server compares caption and
   note against the room roster's `students.name` and the teacher's
   `display_name`. A match blocks Approve with "This mentions a real name", which
   the teacher can override with a reason. It is cheap, and it catches the
   commonest leak: a teacher writing "Great job, Aarav!".
6. Earlier tries, collapsed, for context.

**"Parent said yes" (D4), per child:**
- A new table, `portfolio_consents (student_id, class_id, recorded_by
  teacher_id, recorded_at, revoked_at, revoked_by, note)`, one active row per
  (student, class), written by `audit()`. It has no parent data and no tokens.
  This replaces the `portfolio_parent_confirmations` token design (PLAN.md:179).
- The UI lives **inside the portfolio tab's per-child roster** (§1.3), not on
  the existing student rows, to keep it out of WP1's `:364` region.
- **Order of events:** consent is *permission* and the child's switch is
  *intent*. Either can come first. The wall is public only when both hold (§1.5).
  If the child switches on before the slip is back, the child sees "Waiting for
  a grown-up" and the teacher sees "asking" with a "Slip returned" button.

### 1.3 The teacher's walls view vs the child's My wall: different jobs

They should not be the same screen in two skins.
- **The child's My wall is about making and owning:** what each module's final
  piece is doing (finish → send → with teacher → on wall), progress bars (P-18),
  favourite, wall name, and the *request* to share.
- **The teacher's view is about safety and control:**
  - **"Work to check"**: the queue (§1.2).
  - **"Walls"**: a **per-child roster**, not a list of pieces. Columns: child
    (real name), wall name, slip recorded?, child wants it shared?, **public right
    now?**, live pieces, actions (preview as a visitor, take a piece down, make
    the wall private, rotate the link, record or revoke the slip).
  - The question this answers is "what of my class is public right now", which
    no child screen needs.
- The prototype's "On walls" (a list of pieces) answers the wrong question.

### 1.4 Freezing a piece

**What is copied at submit**, server-side, from the student's own data and never
from client-sent bytes for PDFs:

| Final | Frozen content | Where |
|---|---|---|
| how-ai-works "My Exhibit" | the exhibit subset of the `hatch` ledger (`store.ts:190-192`): version on display, matching report, visitor test, honest limit | `portfolio_submissions.frozen jsonb` |
| agent card / results sheet | (a) the PDF bytes copied from `students/<id>/<project>/outputs/<file>` (`play.routes.ts:816`); (b) a **page-1 PNG** rendered at submit | private bucket `portfolio/<submissionId>/` |
| maze / doodle (when their finals exist) | the blocks or ledger snapshot **plus the lesson content version** (catalog hash or the stage config used), because a later lesson edit would otherwise change what a frozen program replays | `frozen jsonb` |

**Rules:**
- **PDFs at overwritten paths:** the source path is stable and is upserted on
  every re-run (`play.routes.ts:679-687`). So the copy must be taken at submit,
  and the public page must **never** reference the source URL.
- **Page 1 only:** the PNG is what the teacher approves and what is published.
  The PDF stays private (teacher download only). [Guessing] Rendering page 1
  server-side needs a PDF rasteriser in the serverless function. Doing it in the
  child's browser with pdf.js at submit is simpler, and is still safe because
  the teacher approves the PNG itself.
- **Re-sending after a note:** a new submission row, same try, `revision + 1`.
  The previous row stays `sent_back`.
- **New try:** consumed when started, not when sent (`portfolio_tries`, PK
  student + module + try_no, 1-3). Re-sends within a try are not limited.
- **Superseding:** approving a newer piece marks the old approved one
  `superseded`. It leaves the wall (P-17) and its files stay in the private
  bucket for the teacher's history.
- **Take-down:** status `taken_down`, off the wall at once. The files are kept
  privately, so the teacher can see what was removed.
- **Archived room:** the wall becomes private at archive (consent is per room
  under D7, and the class is over). The child keeps read-only access (PLAN C1).
- **Deletion:** a student soft-delete (`deleted_at`, checked in `playAuth.ts`)
  makes the wall private immediately, because the public read checks it (§1.5).
  A hard delete purges the rows and the private files in one job. PLAN.md picks
  no FK (§6.11), so **the public read must join `students` and `classes`**, and
  orphaned rows can never render.
- **A child in two rooms:** two `students` rows, so two walls, two link ids, two
  consents, and tries counted per (student row, module) (D7). [Likely] That is
  acceptable for v1. The cost is that a parent re-signs per class, so name it in
  the slip text.

### 1.5 Safety: every path to public without an adult, or a link that outlives consent

**Rule:** "public" is **computed at read time, never stored as a flag.** A wall
or piece renders only if *all* of these hold at that request:
- consent active (not revoked) for (student, class);
- the child's switch is on;
- `classes.archived_at` is null and `students.deleted_at` is null;
- the piece is `approved` (not superseded or taken down) and belongs to that
  wall.

| # | Path | Today / plan | Fix |
|---|---|---|---|
| S1 | Frozen files in the public-read bucket | plan (PLAN.md:188) | private bucket, served via the API (finding 1) |
| S2 | Existing outputs, incl. full 6-8 PDFs, world-readable at stable URLs | **today** (`play.routes.ts:713-716`) | pre-existing, out of scope; the public page must never link them. Log as a separate backlog item |
| S3 | Guessable `/p/brave-otter-17` | prototype | random link id (§1.1) |
| S4 | Link forwarded before consent was withdrawn | plan has no rotation | auto-rotate on revocation (§1.1) |
| S5 | Child's work in a cached WhatsApp preview | P6 design | generic card (§1.1) |
| S6 | Real names in the caption (D3 free text) or the teacher note | D3 | required checkbox + server name check (§1.2) |
| S7 | Other people's names in the 6-8 PDFs | D-list | page-1 PNG, teacher-approved, checkbox |
| S8 | Child approves for the parent | fixed by D4 | teacher-recorded slip |
| S9 | Teacher records consent with no slip | D4 | accepted: the teacher is accountable (id + time audited). State this in the slip text |
| S10 | Wall stays public after the class ends | plan silent | private at archive (§1.4) |
| S11 | Deleted student or teacher, orphaned rows or files | no FK (§6.11) | read-time joins + purge job (§1.4) |
| S12 | Search engines | meta tag only, in an SPA | crawlers that don't run JS see bare `index.html`, so the `X-Robots-Tag` header via `vercel.json` is required before switch-on (agreed in SYNC) |
| S13 | "Report a problem" with no destination | plan names the link only | a report makes the wall private immediately and lands in the teacher's tab. Hiding is the safe failure; a griefer can only make a wall private |
| S14 | Mock adapter shipped to prod | plan fences 1-6 | agreed; keep `check-dist-no-mocks.mjs` in CI |
| S15 | `profile.handle` (real first name) leaking into public DOM | possible by reuse | portfolio code never reads `profile.handle`; WP6's check asserts the roster names are absent (already in WP6 acceptance) |
| S16 | Teacher or room name on the public page | design risk | public pages show neither (the prototype says "From my teacher" with no name: keep it) |

---

## 2. The layout half of the plan

### 2.1 Student home (PLAN.md §3)
- **Duplicate entry (finding 4).** Proposal: **one student home.**
  - Paid students: `/home` replaces the paid mode of `LandingPage`, and
    `/projects` redirects paid students to `/home`.
  - `/projects` becomes demo-only, so D6's "`/projects` stays dark" never reaches
    a paid child.
  - TopNav for paid students: Home, Portfolio. No Projects link.
- **Grade vs room (finding 3).** Proposal: open-ness = `unlocked[]`; curriculum =
  the room's `module_id` → its curriculum; grade is the fallback only. This also
  shrinks D5: grade mapping matters only for rooms without a `module_id`.
- **Prior decision reversed without saying so.** `ModulePage.tsx:147-148`
  records: "Paid curriculum modules are teacher + admin only, students reach paid
  lessons via a backend-scheduled room, never by browsing the module page."
  PLAN.md §3 admits paid students to `/modules/:id`. That may well be right, but
  CLAUDE.md §1.4 requires it to be named and approved, as PLAN.md already does
  for "dark on purpose".
- **Citation fix:** `gradeToBand` is at `lib/grade.ts:33-36` (returns `"1-2"` or
  null), not `:98-101` (PLAN.md:230).

### 2.2 Module detail page: where each number comes from

| Element (design sheet) | Source in code | Verdict |
|---|---|---|
| Lesson rows: number, title, concept chip, description, status, "N mins" (`sheet:97-164`) | `data/modules/<id>.json` lessons (`n`, `title`, `concept`, `summary`); done = `completedAt` (`ModulePage.tsx:153-155`); minutes = catalog `estimatedMinutes` (`lib/catalog.ts:24`) | **real**. Minutes must be labelled as an estimate, not time spent |
| Per-row ★★★★★ and "★ 11 of 40 stars" (`sheet:101`, `:165-167`) | none (finding 5) | **invented.** Drop both, and keep the rail's honest line "3 / 8 lessons" (`sheet:167`), which the sheet already carries. Persisting stars is a separate, owner-approved change: only maze and trainer steps earn them, at 3 per step, not 5 per lesson |
| "Skills you'll build" with ticks (`sheet:168-173`, SkillCheckItem `:364`) | the sheet's 5 skills mirror the rows' concept chips (Commands, Sequencing, Loops, Decisions, Variables, `sheet:99-152`); lessons carry `concept` (and `objectives[]`) in every manifest | **real if** skills = the module's distinct `concept`s, ticked when a lesson with that concept is done. Ticks must mean "a lesson about it is done", never "mastered": nothing measures mastery |
| "Module Quiz · earn your badge" row (`sheet:157-161`) | no module has a quiz lesson (5 manifests checked); badges exist only as the profile's 9 achievement badges | **sample content**; do not build a quiz row |
| "Sort by · Recommended" (`sheet:94-96`, `:243`) | no second order exists | **drop**: a control with one option |
| "3 of 35 classes" / "3 of 9 classes" (`sheet:24`, `:32`) | `tracks/*.classes` only for `how-ai-works` (66-74, `ai-studio.json:12`); `coding-fundamentals` track has no `classes`; the 6-8 modules have no track file. `classesDone` is lessons done (`lib/modules.ts:196`) | **mislabelled**: the unit is lessons. Say "lessons" for every module, or add a lesson→class map to the overlay |
| "Ships:" line, quoted verbatim (`sheet:577`) | `ships` exists only for `how-ai-works` and the 3 placeholder modules (`ai-studio.json`); none for coding-fundamentals, teach-the-machine or the 6-8 modules | **missing for 4 of 5 real modules.** The copy rule cannot be met until the overlay gets a Ships line per module; until then fall back to `subtitle` (today's code, `ModulesHomePage.tsx:93`) |
| "0 of 4 products shipped" (`sheet:25`) and "✓ SHIPPED" (`sheet:281`) | modules whose lessons are all done (`lib/modules.ts:215`; `DashboardKit.tsx:16` labels a done module "Shipped") | **conflicts with P-18, and the sheet resolves it:** "Ships: <product>" is the module's product, i.e. its final piece. So **Shipped = the final piece is approved and on the wall**, counted from the portfolio port. A module whose lessons are all done but whose piece is not approved is "Finished", not "Shipped" |
| "Unlocks after Module 8", "5 more lessons to unlock" (`sheet:59`, `:181`, `:579`) | ClassLab locks are teacher unlocks (`classes.unlocked_projects`, `012:46-47`); nothing unlocks by sequence | **wrong mechanism.** Copy must say who opens it: "Your teacher opens this one" (PLAN.md §3 already has this). The sheet's sequence sentences cannot be true |
| "Next module" pinned in the rail (`sheet:176-181`) | track order; `tracks/coding-fundamentals.json` lists one module while the G1-2 paid curriculum has two (`coding-g1-2-paid`) | take "next" from the catalog curriculum's `moduleIds`; its state from `unlocked[]`, not a lesson count |
| "🌟 Small steps every day…" rail card (`sheet:174-175`) | — | **breaks the sheet's own rule** ("No emoji beyond the 👋", `sheet:584`) and is filler. Drop |
| Top bar with Rooms, credits "600/600", XP (`sheet:7-20`) | the student TopNav has no Rooms link (`App.tsx:136` redirects students); the white bar is `surface-light` (`sheet:461-462`) | use the real student nav; the bar's colour follows the theme rule (SYNC), not the sheet's white |

### 2.3 Theme approach (PLAN.md §2)
- **Sound:** one mechanism (`html[data-theme]` → `--ctp-*`/`--snap-*` →
  `.sd-*` tokens via `color-mix`), no new context, and DashboardKit has no
  colour literals.
- **Risks to test, not just in the light theme:**
  - the sheet's grad-cta ends in `#FFFC00`, but light-theme `--snap-yellow` is
    `#f5c518` (`index.css` light block). The CTA changes hue by theme, which is
    fine, but the 4.5:1 check must run on both stops in every theme;
  - the sheet bans emoji except 👋 (`sheet:584`), but every module manifest has
    an `emoji` field that production's module page renders (`ModulePage.tsx:183`,
    `:210`). DashboardKit has none. The new pages must not render `emoji`;
  - the sheet's top bar is white (`surface-light`, `sheet:462`), which conflicts
    with PLAN.md theming TopNav with `--ctp-mantle`. The theme rule (SYNC) wins;
    record it as a deliberate departure from the sheet.
- **D6 disappears for paid children** if §2.1's single entry is taken.

### 2.4 `/projects` vs `/home` vs `/modules`
- `/projects`: demo students and teachers browsing all projects.
- `/home`: paid students (replacing LandingPage's paid mode).
- `/modules`: teachers' curriculum view.
- Three pages, three audiences, no overlap. Today's plan has two paid-student
  pages.

---

## 3. The work split

| # | Flaw | Effect | Fix |
|---|---|---|---|
| W1 | PLAN.md still holds the rejected D3/D4 designs (finding 6); WP0 writes `types.ts` from it | WP4 would build the wrong data model | rewrite PLAN §4 types, §4 draft SQL and §6.6/§6.9 to the SYNC answers **before** WP0 |
| W2 | `lib/portfolio/types.ts` is owned by WP0 (layout) | the portfolio contract is written by the side that doesn't implement it | portfolio writes `types.ts`; layout reviews it |
| W3 | WP3's home "Final piece" chip needs the portfolio port (`getMyWall`), but WP3 lists only WP0 + WP2 | WP3 blocks on WP4, or invents chip states | add WP4 as a WP3 dependency, and freeze the `getMyWall` signature in WP0 |
| W4 | D10 ("3 finished by all 14", "12 of 14" per lesson) has **no owner**, and needs data the client doesn't get: room progress is filtered to the active lesson (`api/_routes/rooms.routes.ts:240`) | unbuildable on this branch without an API change | assign it to layout (Rooms list + room page) and mark it **API-gated**; mock data only until then |
| W5 | `RoomDetailPage.tsx`: WP1 owns `:364` (student-row badge); the D4 slip control would naturally sit on student rows too | collision in the same JSX region | slip control lives inside the portfolio tab's roster (§1.3); WP1 keeps the row |
| W6 | `App.tsx` routes: only WP3 edits; WP6 needs `/p/*` to run its check | WP6 blocked on WP3 | WP6 tests through its own `preview-portfolio-*.html` entries (the existing preview pattern, e.g. `client/preview-invites.html`), not via App routes |
| W7 | `docs/portfolio/DECISIONS.md`: WP0 (layout) "owns DECISIONS.md entries" | two writers on the decision log | portfolio session keeps writing it; layout appends only with a SYNC note first, as with shared code |
| W8 | The harness needs the Supabase env names, which PLAN.md:199 says it "could not read" | WP0 stalls | [Certain] they are `VITE_SUPABASE_URL` and `VITE_SUPABASE_ANON_KEY` (the only `import.meta.env.VITE_*` used in `client/src`). A local fetch-stub harness with dummy values and no outbound hosts was already run on this codebase in this session: 0 external requests |
| W9 | `isFinalLesson` must cover `doodle-l10-expo` (teacher-preview) and `tiny-l10-capstone` (missing) | submit offered on a non-student lesson, or a crash on a missing project | contract: `finalLessonOf` returns `{projectId, available:boolean}`; portfolio shows "Final lesson coming soon" when `available` is false |
| W10 | No contract for the frozen-piece renderers that the home (WP3) and the teacher tab (WP6) both show | three renderings of one piece | one `PieceView` component in `components/portfolio/pieces/` (WP5), used by My wall, the review tab, the public pages and any home preview |

---

## 4. Open items for Suneet raised by this review

1. **Private bucket for frozen pieces** (finding 1): needs a new storage bucket,
   which is Gate C and owner-applied. Without it, nothing frozen may be stored.
2. **Single student home**: should `/home` replace the paid mode of `/projects`?
3. **Room decides curriculum, grade is the fallback**: replaces most of D5.
4. **Students on `/modules/:id`**: approve reversing `ModulePage.tsx:147-148`.
5. **Stars**: drop the per-lesson ★★★★★ and "★ N of 40" for now, or fund persisting stars as its own change.
8. **"Shipped" = final piece approved and on the wall** (§2.2), and "Finished" for a module whose lessons are done.
9. **Lock copy**: "Your teacher opens this one" replaces the sheet's sequence-unlock sentences.
6. **Link preview**: generic card, no child work (replaces screen P6).
7. **Wall private when the room is archived** (and on report, pending teacher review).

---

## Differences from SPEC.md

Read `SPEC.md` at `adbc71a7` (the layout session's independent draft, pushed
unchanged) on 2026-10-29. `RULINGS.md` had not landed yet, so this section
audits the SPEC itself. When RULINGS.md lands, the portfolio session checks
each ruling on this review against the code it cites.

**Overall [Certain]:** the SPEC reaches the same answer independently on most of
this review's findings: private bucket, random 12-character link, no stars or
minutes, teacher-unlock lock copy, one `/home`, `portfolio_consents`, `types.ts`
and DECISIONS owned by portfolio, generic link preview, private at archive,
`finalLessonOf` as a union, one `PieceView`. Where we differ, the SPEC is right
more often than this review. Both directions are listed below.

### A. Where the SPEC is right and this review was wrong (conceded)

| # | This review said | SPEC says | Evidence | Verdict |
|---|---|---|---|---|
| A1 | Fall back to the manifest `subtitle` until Ships lines exist (§2.2) | Never fall back; omit the line | [Certain] all 5 manifest subtitles end in an emoji (📊 ⚙️ 🌙 📦 🎨), and the 6-8 ones say "Ten classes… You have called APIs for twelve classes" | SPEC wins |
| A2 | Minutes are real, label them as an estimate (§2.2) | Drop minutes | [Certain] all 48 paid lessons are 45 (`estimatedMinutes: 45`), so the number carries no information | SPEC wins |
| A3 | Skills = the module's distinct `concept`s (§2.2) | An authored `skills` list, at most 6 | SPEC CT-2: 33 `concept` strings are not concepts ("Apply (combine)", "Ship day") | SPEC wins. The "no tick" wording is already agreed in SYNC.md |
| A4 | Grades 6-8: publish a page-1 PNG of the PDF (§1.4, S7) | A card built from the child's own fields; `For` hidden by rule; PDF teacher-only | no rasteriser needed; the named person is removed structurally, not by eye | SPEC wins |
| A5 | A try is spent when started (§1.4) | Spent at its first submission | a started-but-unsent try can never be lost by mistake | SPEC wins |
| A6 | Archived room: "the child keeps read-only access (PLAN C1)" (§1.4) | C8 not built | [Certain] `api/_utils/playAuth.ts:81` returns null for an archived room, so archived children cannot sign in at all | SPEC wins; this review's sentence was false |
| A7 | Piece URL uses the submission uuid (§1.1) | `/p/<linkId>/<moduleId>` | the module title is shown on the page anyway, so the uuid hides nothing; the module key survives a supersede (P-17) | SPEC wins |
| A8 | Child or teacher can rotate the link (§1.1) | Teacher only; rotation only on the §4.8 "retired" rows | a child-side rotate adds a control with no safety gain; consent withdrawal already rotates | SPEC wins |
| A9 | D10 owned by layout (W4) | Owned by portfolio (PR-A1/A2) | ClassroomCard is a portfolio file in SPEC §10.1 | accept |

**Correction to what this session told Suneet on 2026-10-29:** it named
`lib/grade.ts:33-36` as "the gate" that blocks Grades 3-8. [Certain] The
blocker for teachers is the lesson picker: `RoomDetailPage.tsx:18` imports only
`coding-fundamentals.json` and builds `MODULE_LESSONS` from it (`:640-642`), as
the SPEC says (§1, item 4). `gradeToBand` is only the fallback in
`studentScope()`. The advice stands (ship the picker as its own PR first), but
the cited line was wrong.

### B. Where this review disagrees with the SPEC

**B1. [Certain] Anyone holding the link can permanently revoke consent.**
SPEC §4.8 (line 491) lets "anyone holding the link" choose "I'm this child's
grown-up: stop sharing", which **revokes consent and retires the link**, and
Restore "cannot republish it without a new slip" (§3.6 line 319, §4.9 line 503).
A link card goes home, and links get forwarded to family groups. A classmate or
a forwarded relative can, by ticking one option, force a new paper slip and a
new link card. D26's reason (line 1172), "the worst a griefer can do is hide a
wall", is therefore untrue for this one reason code.
- **I disagree because** a claim nobody can verify triggers an action only the
  teacher and a parent can undo.
- **Instead:** `grown_up_stop` **hides the wall at once** (the parent still
  gets an immediate stop, which is SPEC §6 row 18's goal), and appears in the
  Walls tab as "A grown-up asked to stop sharing". The teacher then confirms
  with the family: **Confirm stop** revokes consent and retires the link;
  **Restore** keeps both. The slip text keeps "It goes private straight away",
  which stays true.
- **The risk with the SPEC's approach** is that a classmate can repeatedly push
  a child's family through the slip cycle, and a teacher learns to treat real
  withdrawals as noise.

**B2. [Certain] The own-name check misses lowercase names, and the teacher's
note is never checked against classmates.** SPEC §6 row 9 (line 607) refuses
the child's own name only "as a capitalised whole word". Grades 3-5 children
often type in lowercase ("me and aarav made it"), and that passes. Classmates'
and the teacher's names are "highlighted on the review card". That covers the
caption. It does not cover the teacher's own `wall_note`, which is typed at
Approve time and is public (§3.5 line 295).
- **Instead:**
  - match **case-insensitively** for any roster name that is **not** on the
    common-word list;
  - require capitals only for names that are also common words (Will, Hope,
    Joy), which is the P21/E16 false-positive case the capital rule exists for;
  - run the same highlight live on the `wall_note` field as the teacher types.
- **The risk with the SPEC's approach** is that the commonest real leak, a
  young child typing a friend's or their own name in lowercase, passes the
  only automatic check, and the required tick becomes the only control.

**B3. [Likely] The storage exposure is wider than PR-S fixes, and it is live
today, so PR-S should not wait for the portfolio train.**
- `004_library_and_states.sql:67-69` creates `"class-lab public read"` as
  `for select using (bucket_id = 'class-lab')`, with **no role condition**. That
  policy is what Supabase's storage list API checks, so the anon key (shipped
  in every client bundle as `VITE_SUPABASE_ANON_KEY`) can very likely **list**
  every object, including `students/<uuid>/<project>/outputs/agent_card.pdf`.
  Those PDFs carry the named person from the Grades 6-8 L8 lesson. The SPEC
  lists this as "inferred, not checked" (line 40); the policy text makes it
  close to certain.
- SPEC row 24 (line 622) drops only the three write, update and delete
  policies. Listing stays open.
- [Certain] The client never calls Supabase storage directly: grep finds no
  `.storage.from` in `client/src`. The server reads with the service role
  (`api/_utils/storage.ts`), and children get public URLs for uuid paths
  (`play.routes.ts:752`, `:886`), which work without a select policy on a
  public bucket.
- **Instead:**
  - PR-S also drops `"class-lab public read"`, which closes listing while
    known-URL fetches keep working;
  - run the staging listing probe **now**, as its own Gate C fix, not as a
    portfolio precondition. It is the same class of problem as the Grades 3-8
    picker: real exposure today, unrelated to whether the portfolio ships;
  - CT-4 (the new `*_final.json`, a machine-readable copy of the named `For`
    person in the same bucket) must land **after** PR-S, not just before
    PR-6.
- **The risk with the SPEC's approach** is that a live child-data exposure
  waits behind eight other PRs because it was filed as portfolio work.

**B4. [Certain] The link id reaches the child before it is public.**
`MyWall.linkId` (§9.3 line 897) is returned in every state, and the wall
"hides" it in the UI (§3.3 line 236). The id exists from the first
`getMyWall()` (§4.1), long before consent, and is the same id that goes live
when the slip comes back. It then sits in the child's device JSON and devtools.
- **Instead:** the child-side payload carries `linkId` only when
  `state === "public"`, enforced in the adapter and the route, and tested.
  The teacher's `RoomWall.linkId` is unchanged.
- **The risk is low** (a shared iPad, a curious older sibling), but the fix is
  one line and makes the rule enforced in the payload rather than in CSS.

**B5. [Certain] PR-1b fixes a live breach of a stated rule and should ship
first.** `PortfolioPage.tsx:94` shows "Spent so far $…" and `:168` shows "Cost
$…" to children, who land on `/portfolio` at the end of every lesson
(`ProjectWorkspacePage.tsx:1569`, `:1582`, `:2490`). The product's own rule is
"We deliberately do NOT show a dollar figure (cost is internal-only)"
(`TopNav.tsx:149`). SPEC files PR-1b as class A with no position in the train
(§10.5).
- **Instead:** put PR-1b's `$` removal at the front, alone, today. The
  `progress/all` merge can follow later.

**B6. [Certain] A recorded prior decision is reversed without a decision
row.** `ModulePage.tsx:148-150` records "Paid curriculum modules are teacher +
admin only, students reach paid lessons via a backend-scheduled room, never by
browsing the module page", and bounces students. SPEC §3.2 (line 192) lifts the
bounce "in the same commit as the new page". §11 names other reversals (D11
lifts 980f932d; D13 reverses 49ce031e), but not this one.
- **Instead:** add it to D11 in one clause, so Suneet approves it knowingly
  (CLAUDE.md §1.4).

### C. Checked and agreed, no change

Each was compared with this review's position and the cited code:
- `/portfolio` stays a child page and only teachers are redirected (D15).
  SYNC.md's 2026-10-29 entry confirms the lesson-end exits keep landing there.
- `studentScope()` resolves the curriculum from the room's opened lessons with
  grade as the fallback, and D12 hides all-locked modules. This handles
  finding 3's Grade 4 child in a Coding Fundamentals room.
- The LandingPage paid mode is dead. Spot-checked: `heroPick` is computed at
  `LandingPage.tsx:586-608`; the SPEC's grep for later uses was not repeated.
- "Finished" for a module whose lessons are done and "On my wall" for the
  piece: the same split this review called Finished and Shipped.
- Review per room, oldest first, grouped by module, one card at a time, no
  bulk approve, a required tick reset per card, `frozenSha` checked: matches
  §1.2.
- Separate `return_note` and `wall_note`, never pre-filled across (S2): this
  review missed it.
- Fences against the mock shipping, the separate public shell, and the
  indistinguishable 404: they extend this review's S12 and S14.
