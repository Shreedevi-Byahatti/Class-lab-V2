# ClassLab — Paid Student Architecture: Teardown + Winning Strategy

**Date:** 2026-08-05
**Method:** three parallel code-grounded hunts (student lifecycle · credits/economy
plumbing · acquisition/cross-sell surfaces) + live production counts + the paper
design (`docs/paid-experience/adr-001-paid-classrooms.md`). Every claim cites
`file:line`. Read-only — no code was changed.
**Companion:** `docs/projects-page-phase2-gap-audit.md` (the UI-layer audit; this
document is the business layer beneath it).

---

## 0. TL;DR

**Production today: the business converts ~11% of trial students (61 of 550, per
BrightChamps' own systems) — and the product recorded none of it.** The 5 rows
marked `type='paid'` are development test data ("Test Kid 1/2", all created
2026-07-06); the paid track has never run in production. See
`01-production-reality.md` §0 for the correction and §4 for what replaces the
bogus conversion metric.

The teardown found four structural truths:

1. **Your founding assumption is inverted.** A demo student's dashboard is not
   empty — demo students roam and play the *entire* demo catalog regardless of
   their room (`LandingPage.tsx:92` never reads their room's project). The empty
   dashboard belongs to the **paid** student: a fresh classroom renders nine
   grey padlocked cards and nothing else. The showcase problem is real but it
   is aimed at the wrong audience — and the roaming that could sell has a
   poisonous twin: **a demo kid who clicks a second lesson destroys their first
   lesson's progress row and vanishes from the teacher's live dashboard
   mid-class** (single-row PK, `001_classroom.sql:52` + bare upsert,
   `play.routes.ts:217-232`). The teacher watching that dashboard is the buyer.
2. **The credits economy is a stage prop.** Balances live in the child's
   localStorage, editable in devtools, never read by any server code — `grep -i
   credit api/` returns comments only. The server has a *separate* real
   money-control system (cents, caps, reservations in `limits.ts`) that shares
   no vocabulary with credits, and it has two live holes today: any student can
   forge an `ai_call` event that instantly exhausts the teacher's shared $6/day
   cap for the whole class (`play.routes.ts:253-274` + `limits.ts:126-131`),
   and teacher text-AI is never booked against any cap at all
   (`ai.routes.ts:16` — the settle handle is discarded).
3. **The growth loops are built and switched off.** A public share player
   exists with "Made with ClassLab" hooks already in its footer — behind a
   commented-out button and a deliberate 404 (`AppLabPanel.tsx:1072`,
   `applab.routes.ts:20`). A parent-facing lesson brief exists — routed to
   nothing (`ProjectBriefPage.tsx`). The completion celebration the code itself
   calls *"the screenshot parents send to grandma"* (`SproutSidebar.tsx:267`)
   auto-dismisses in 6.5 seconds with no capture. A parent who opens their
   kid's play link **becomes the kid** — there is no parent view, entity,
   email, or report anywhere (repo-wide grep). And the one live parent-shaped
   page, Portfolio, leads with **"Spent so far: $X"** — AI COGS shown to the
   exact audience a product comment says must never see cost
   (`PortfolioPage.tsx:88` vs `ProjectCompletionCelebration.tsx:186`).
4. **Cross-sell is structurally impossible and the business is flying blind.**
   A paid coding student can never learn math exists (`LandingPage.tsx:92`
   filters to `tiny-*` only; the phase-2 board hardcodes it further). The only
   human who ever sees both subjects is the unpaid demo kid — unlabeled. And of
   the 10 analytics event types declared, the client emits **one**; 7 have
   never produced a row. Demo→paid conversion, drop-off, retention: none of it
   is measurable.

**The strategy in one line:** add exactly two missing concepts — a **Learner**
(a person who survives across rooms and courses) and a **server-side Wallet**
(balance + append-only ledger + idempotent debit) — then re-point the pieces
that already exist (entitlement array, unlock gate, cost table, idempotency
middleware, share player, brief page, celebration cards, Resend pipeline) at
those two. Nearly everything the business wants is a wiring problem, not a
build problem.

---

## 1. Production reality (queried live, 2026-08-05)

| Metric | Value |
|---|---|
| Rooms | 724 (154 archived) |
| Rooms `type=classroom` | **3 — all named "Test Classroom", created 2026-07-06** |
| Student rows | 952 (≈707 distinct children — see `01` §0) |
| Students `type=paid` | **5 — all named "Test Kid 1/2", 4 never opened a link** |
| `student_progress` rows | 783 — *≤1 per student, consistent with the single-row PK* |
| Progress rows with `completed_at` | 109 |
| `student_events` rows | 4,639 (session-opens + quiz answers + ai calls; nothing else ever emitted) |

**The paid track has never run in production.** Those 5 rows are development
test data from the day the feature was built, so no conversion rate can be
computed from this database at all. The real number — **61 of 550 unique
students, ~11%** — comes from BrightChamps' sales systems, and the product
holds no record of a single one of those conversions: no trial outcome, no
link from a trial room to a paid one, no cross-teacher ops view.

---

## 2. The student lifecycle as it actually is

Both INSERT sites for `students` are teacher-authenticated room routes
(`rooms.routes.ts:153-166`, `:258-270`); `class_id` is NOT NULL with cascade
delete (`001_classroom.sql:40-47`). **No self-serve signup, no class-code join,
no parent-facing creation, no email capture anywhere.** A student is a byproduct
of a teacher typing a name into a dialog — and identity is a permanent bearer
token in localStorage (`studentSession.ts:21-22`; `token_expires_at` exists but
nothing sets it, `playAuth.ts:71-72`).

| Stage | Demo student | Paid student |
|---|---|---|
| **Born** | teacher types name; `type='demo'` | same insert; **no UI can create this** (`api.ts:576-586` omits `type`; the 3 prod classrooms were hand-provisioned) |
| **First open** | `/play/:token` → localStorage → `/projects` | same |
| **Browsing** | **the whole demo catalog, all open**, room's own lesson not even highlighted | 9 `tiny-*` cards; locked = dimmed 🔒 "your teacher will unlock this in class"; `unlocked=[]` → **fully dead board** |
| **Playing** | anything, incl. by-URL access to the Grades 7-8 Python lesson with AI spend (`ProjectWorkspacePage.tsx:81-88` has no comic clause) | unlocked lessons; off-curriculum by URL plays fine but **saves silently 403** (`store.ts:1496` swallows it) |
| **Cross-device** | everything reads `✨ New` — `/hello` returns progress, `PlayPage.tsx:21-31` discards it | same |
| **Done** | confetti (6.5s, uncaptured) → four green cards → **silence**; no next step, no waitlist, no upsell | confetti → 🔒 wall |
| **Churn** | archive/regenerate → "This link doesn't work anymore" — terminal; no unarchive route, no student delete route, no contact channel | same |

**The P0 inside this map:** demo roaming + single-row progress PK. The moment a
kid opens a second lesson, the upsert flips their one row's `project_id`; every
teacher read is scoped to the room's active lesson (`rooms.routes.ts:215, :93,
:409`), so the child disappears from the live class view. This fires most often
*during sales demos*, because that is when kids explore.

---

## 3. The economy: what is real and what is theater

**Client (theater):** cost table `credits.ts:40-52` (image 4, video 6-24,
chat 1, `project-unlock` 5), wallets `STUDENT_LIFETIME_CREDITS = 25` /
`TEACHER_DAILY_CREDITS = 600` (`credits.ts:16-17`), balance in Zustand
localStorage (`store.ts:1508-1529`), debit is a client `set()`
(`store.ts:660-682`). Devtools-editable three ways (edit key / delete key →
auto-refill `store.ts:1562-1564` / call `resetCredits` from console). A student
at 0 is permanently stuck — the UI says "refresh in the 💎 menu" and the menu
deliberately has no refresh (`worker.ts:733` vs `CreditCounter.tsx:65-66`).

**Server (real, but separate):** per-student 30 AI calls/hour (in-process Map —
resets per instance, `limits.ts:36`), per-student **lifetime 50¢** and
per-teacher **$6/day shared bucket** recomputed from `student_events`/
`library_assets` with a 60s cache (`limits.ts:73-150`). No wallet, ledger,
transactions, or payment code exists anywhere (full table list verified; no
stripe/razorpay in any package.json).

**Live money holes, today, before credits are ever real:**
- **#F1 Forgeable spend events.** `POST /api/play/event` accepts
  `type:"ai_call"` with arbitrary payload; the teacher cap sums
  `payload.costCents` from those rows. One student posts `{costCents:999999}` →
  the whole class's AI is dead for 24h. (`play.routes.ts:253-274`,
  `limits.ts:126-131`)
- **#F2 Teacher text-AI unmetered.** `reserveTeacherAi(userId, 0)` and the
  settle handle is never called in `ai.routes.ts` — chat/code/explain book $0.
- **#F3 AI endpoints have no lesson/entitlement gate** — a paid student on a
  locked lesson can't *save* but can *spend* (`play.routes.ts:307,:409` never
  see a projectId). The comment claiming otherwise
  (`ProjectWorkspacePage.tsx:74-78`) is false.
- **#F4 Video spend can vanish** — submit reserves in memory, booking happens
  only if the client polls; poll has no guard (`tools.routes.ts:127-199`).

**Distance to "credits gate lessons":** the surprising amount that EXISTS —
per-op price table incl. `project-unlock`; `canAfford/spend/refund` API shape;
a lesson-unlock gate already wired at workspace mount with a K-2 free carve-out
(`ProjectWorkspacePage.tsx:152-177`); server entitlement array +
one enforced check (`unlocked_projects` + `play.routes.ts:146`); a generic
idempotency middleware whose own header comment anticipates credit deltas
(`idempotency.ts:8-10`); durable spend event stream. What's MISSING, in build
order: wallet table → append-only ledger → idempotent debit mounted on spend
endpoints → price on catalog content → entitlement checks on the AI endpoints →
top-up path (admin-granted first; Stripe later — the cohort doc itself
recommends exactly this staging, `cohort-experience-concept.md:106`).

---

## 4. Growth loops: built, dark

| Loop | State | Evidence |
|---|---|---|
| Public share player `/u/:handle/a/:slug` | routed, auth-free, "Visit ClassLab →" hooks in footer — **mint button commented out, API 404s**, renders only sprite-stage apps (no maze/shootout/pizza) | `App.tsx:92`, `AppLabPanel.tsx:1072-1108`, `applab.routes.ts:20`, `AppPlayerPage.tsx:125-178` |
| Link previews | **no og/twitter meta at all** → shared links preview blank | `client/index.html:1-18` |
| Parent lesson brief | **fully built, referenced by nothing** | `ProjectBriefPage.tsx:9-12` |
| The "grandma screenshot" | named in a comment, **no capture button anywhere**; no `toDataURL`/`html2canvas` render path exists | `SproutSidebar.tsx:267` |
| Completion celebration | *"Big, bold, shareable feel"* — auto-dismisses 6.5s, only CTA sets state to null | `ProjectCompletionCelebration.tsx:10,:71,:209` |
| Portfolio | sealed inside the session; **leads with "Spent so far: $"** (COGS to parents); titles are raw slugs | `PortfolioPage.tsx:88,:152,:159` |
| Parent identity | **zero** — no entity, route, email, report; parent opening play link becomes the child; share copy hardcodes "coding" even for math rooms | repo grep; `PlayPage.tsx:35`; `playLink.ts:11` |
| Cross-sell | paid coding student can never see math (`LandingPage.tsx:92`); phase-2 board hardcodes Tiny's World (`ProjectsBoardPage.tsx:98`); the ONLY cross-course copy in the product is teacher-only (`COMING_SOON_COPY`) | quoted |
| Re-engagement | no email/push/notification channel to any student or parent, ever | repo grep |
| Analytics | 10 event types declared, client emits 1 (`ConceptBeats.tsx:144`); `session_open` written on every `/hello`, read by nothing; zero third-party tooling | `play.routes.ts:253-264` |

---

## 5. The winning strategy

### The two missing concepts

Everything the business asked for — credits per lesson, top-ups, both-courses
enrollment, cross-sell, parent showcase — decomposes onto two entities the
schema has never had:

**1. The Learner** — a person, not a roster row. Today "student" = (room ×
token); the same child in coding + math is two unrelated identities whose
sessions evict each other (`students.class_id` NOT NULL scalar,
`studentSession.ts:44-47`). Add `learners` (id, name, grade, parent contact,
created once) and turn `students` rows into **enrollments** (learner × class ×
course). Progress, XP, portfolio, and the wallet hang off the learner; rooms
stay exactly as they are. This single move unlocks: both-courses side by side,
cross-sell targeting ("this learner has coding, not math"), parent linkage,
churn-proof history (archive a room without orphaning the child), and the
share/showcase identity.

**2. The Wallet** — server-authoritative: `wallets` (learner_id, balance) +
`wallet_ledger` (append-only: delta, reason, op ref, idempotency key). The
client's credit UI becomes a *view* of it; grants (25 starter, per-enrollment
packs) become ledger rows; `project-unlock` becomes a server debit behind the
already-existing idempotency middleware; prices move onto catalog data (which
is the Phase-2 D2 decision — same artifact, one build).

### The phases

**Phase 0 — stop the live bleeding (days, no product change):**
1. Apply 012 Phase C by hand (per-lesson PK) — kills the demo-overwrite P0 and
   the paid second-lesson data loss in one migration that is already written.
2. Close #F1 (reject client-written `ai_call` events — one Zod change).
3. Close #F2 (settle teacher text-AI reservations).
4. Add the `comic-` clause to the workspace route gate (child-safety + spend).
5. Entitlement check on the two student AI endpoints (#F3).

**Phase 1 — flip the showcase (the acquisition quarter):**
- Make demo roaming a *labeled* feature: course-tagged demo cards ("Coding ·
  Grades K-2", "Math · Grade 3") + locked-preview teaser cards for the paid
  modules ("9-lesson course — ask about ClassLab Coding") — the exact pattern
  the phase-2 board's TeacherBoard already renders, extended to students.
- Ship the capture primitive once, reuse everywhere: completion celebration,
  finale card ("grandma screenshot"), World Cup score → a share card with
  og-tagged public URL. The player, the hooks, and the celebration DOM all
  exist; what's missing is one render-to-image path and un-commenting a button.
- Route `ProjectBriefPage`; make the play link's *first* open show a 10-second
  parent framing ("Here's what {name} is learning — see their work") before
  entering the kid session; fix Portfolio (art + titles, COGS removed).
- Wave-2 of the invite pipeline: parent email capture at share moments →
  Resend (infrastructure already live).

**Phase 2 — identity + wallet (the monetization quarter):**
- `learners` + enrollments migration (expand-only; existing students backfill
  as one-learner-one-enrollment).
- `wallets` + `wallet_ledger` + idempotent debit; client credits become a view;
  admin-granted top-ups first, payment provider later (per cohort doc).
- Catalog-as-data with `course`, `order`, `price` (merges with Phase-2 D2) —
  the paid board reads enrollments, killing the dead-board state with a real
  "your course starts here" surface.
- A classroom-creation UI (the paid product currently cannot be sold without
  curl).

**Phase 3 — see the funnel (parallel, cheap):**
- Emit the 7 dead event types from the engine (enum + endpoint already exist).
- Nightly rollup + a one-page admin funnel: link-open → first-run → first-win →
  completion → paid. The 11% that currently lives only in sales systems becomes
  a number the product can attribute to a lesson, a teacher, and a trial length.

### How this resolves the Phase-2 board decisions

D1 (course tagging) → lives on **enrollments** (learner × course), with
teacher_courses as the teaching-assignment layer — supersedes the earlier
teacher-only recommendation. D2 (catalog-as-data) → confirmed, now also carries
`price`. D3 (per-lesson PK) → Phase 0, this week. D4 (room-aware board) → the
board reads enrollments, not rooms. D5 (learner identity) → no longer deferred;
it is the cornerstone.

---

## 6. What already exists to build on (don't rebuild these)

Entitlement array + enforced 403 · lesson-unlock gate with free-tier carve-out ·
per-op price table · idempotency middleware built for credit deltas · durable
spend stream · public share player + footer hooks · parent brief page ·
celebration/finale cards · og-ready static hosting · Resend pipeline with 50k/mo
headroom · ~707 children already inside the product · a teacher fleet of 100+34+86
being activated this week.

## 7. First moves (my recommendation, in order)

1. Suneet runs the PK check + applies Phase C (SQL already written in `012`).
2. I ship Phase 0 items 2-5 as one small security/correctness PR.
3. I draft the `learners`/`wallets` ADR (ADR-002) so Phase 2 has a reviewable
   contract before any SQL.
4. Phase 1 begins with the capture primitive + share re-enable — the highest
   leverage-per-line in the codebase.
