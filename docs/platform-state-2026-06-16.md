# ClassLab — Platform State & Criticality

**Author:** Architecture review (Claude, paired with Suneet)
**Date:** 2026-06-16
**Deploying branch:** `claude/relaxed-galileo-vspgn` → Vercel → `classlab-brightchamps.vercel.app`
**Purpose:** One authoritative, complete snapshot of what the platform is, what
state it's in, and what is critical vs. deferred. Nothing intentionally omitted.

---

## 0. TL;DR

ClassLab is a **single-environment, single-branch** production app: every change
is developed on the same branch that deploys straight to live students, with **no
staging, no CI, and no preview that is safe to share** (previews run against
production data). The application code is in good shape and this session cleared
the acute cross-device breakages (Safari emoji, animation vibration). **The
biggest risk is not a bug — it's the delivery pipeline.** A single bad push
reaches children instantly with no gate and no clean rollback. Everything below
is ranked against that reality.

**Single most important next investment:** the staging + branch-flow migration
already drafted in `docs/deploy-flow-migration.md`. It is the thing that turns
"every fix is a gamble" into "every fix is verified first."

---

## 1. Architecture overview

### 1.1 Shape
- **Client** — React + Vite SPA (`client/`). Routed SPA, Catppuccin/Discord-style
  theme, self-hosted fonts. Talks to the API and to Supabase directly.
- **API** — Express on Vercel serverless (`api/`), one function (`api/index.ts`,
  `maxDuration: 300`). Routes under `api/_routes/`:
  `ai`, `applab` (disabled), `auth`, `library`, `play`, `rooms`, `settings`,
  `state`, `tools`.
- **Database / auth / storage** — Supabase (Postgres + Auth + Storage).
- **In-browser Python** — Pyodide (CDN), warmed on app boot.
- **Block coding** — Blockly ("BlockLab"), the core K-2 interaction.
- **AI** — OpenAI (chat/judge), Anthropic, FAL (image/video). Teacher path uses
  `tools/*` (Supabase-auth); student path uses `play/*` (token auth, server keys,
  per-student spend caps).

### 1.2 Two distinct user/auth models
- **Teachers** — Supabase email/password, **invite-only**. Invites are minted as
  email-free **activation links** via `supabaseAdmin.auth.admin.generateLink()`
  (`api/_routes/auth.routes.ts`), shared manually. The `whoami` gate
  (`requireAuth` → `teachers` table) returns 403 for non-invited emails.
- **Students** — **no Supabase account**. A `/play/<token>` link stores a student
  token + info in localStorage; the browser then *is* that student. Progress
  rides `play/progress`; their library is disjoint from teacher `library_assets`.

### 1.3 Deploy pipeline (the weak point)
- Production deploys from **`claude/relaxed-galileo-vspgn`** (a feature-style
  branch name, not `main`).
- **`main` is 214 commits stale** and does not represent production.
- Vercel builds a **preview per branch**, but previews are **protected by Vercel
  Authentication** (login wall) and **share production env/data** (no staging
  Supabase). So previews are awkward to share with testers and unsafe for any
  data-affecting change.
- **No CI** (no typecheck/build gate), **no branch protection**, **no `develop`**.

### 1.4 Data / migrations (a correctness hazard)
- **TWO migration directories exist**, and it is not obvious which is authoritative:
  - `migrations/` → `001_class_lab_schema.sql`, `002_user_profiles.sql`
  - `api/migrations/` → `001_classroom` … `006d_role_backfill` (10 files)
- Inside `api/migrations/` two files share the **`002_` prefix**
  (`002_rooms`, `002_slug_rename_robo`) — applied-order ambiguity.
- Migrations are applied **by hand** in the Supabase SQL editor (no CLI/config in
  repo). A fresh environment (e.g. staging) could easily be set up wrong.

### 1.5 Config surface (env vars in use)
`SUPABASE_URL`, `SUPABASE_ANON_KEY`, `SUPABASE_SERVICE_ROLE_KEY`,
`VITE_SUPABASE_URL`, `VITE_SUPABASE_ANON_KEY`, `APP_ORIGIN`, `ADMIN_EMAILS`,
`OPENAI_API_KEY`, `OPENAI_MODEL`, `ANTHROPIC_API_KEY`, `FAL_KEY`,
`CLASSLAB_BYPASS_USER_ID` (must stay UNSET in prod), plus student/teacher spend
caps. `APP_ORIGIN` must be the deployed URL or invite links break.

---

## 2. Criticality matrix

Legend: 🔴 P0 (systemic / blocks core) · 🟠 P1 (high, fix soon) ·
🟡 P2 (medium) · ⚪ P3 (deferred) · ✅ fixed this session.

| # | Item | Sev | Status | Impact if untouched |
|---|------|-----|--------|---------------------|
| A | **No staging + develop-on-deploy-branch + no CI + prod-data previews** | 🔴 | OPEN | Every change is one unguarded push from live kids; no safe test; no clean rollback. This is the platform's defining risk. |
| B | Windows DPI viewport cramping (rail stretched/cramped at 100%; 80% zoom fixes it) | 🟠 | OPEN (fix designed, not built) | Degraded UX on a common school device class. Auto-fit fix carries a Blockly-drag risk (see §5). |
| C | Teacher email flows (confirm/reset) blocked by Supabase built-in email rate limit | 🟠 | WORKAROUND | Self-service password reset unreliable. Mitigated by email-free mint-links; real fix = custom SMTP (needs a domain). |
| D | **Markdown `**bold**` leak** in step instructions + hints (renders raw) | 🟠 | OPEN | Kids see literal `**loop**` etc. Fix half-done: `renderInline` was extended for italic (`11527cb`) but call sites (`SproutSidebar.tsx:420,724`, `LessonSidebar.tsx:402`) still render raw. |
| E | Two migration directories + `002_` prefix collision | 🟡 | OPEN | New-environment setup (incl. staging) likely to be applied wrong/incomplete. |
| F | Cross-device emoji **consistency** (each OS shows its own emoji art) | 🟡 | ACCEPTED | Cosmetic only — "visibility > consistency" chosen deliberately. Real fix = SVG icons for critical UI (Move arrows). |
| G | `main` 214 commits stale | 🟡 | OPEN | Anyone treating `main` as truth is wrong; future GitHub default-branch flows are blocked. |
| H | No GitHub branch protection / required checks | 🟡 | OPEN | Force-push / direct-push / broken-build can hit the deploy branch. |
| I | Project **sharing disabled** (`/api/applab` → 404); copy softened around it | ⚪ | DEFERRED | "Shipping" concept reframed to "finishing." Restore when sharing ships (see `BACKLOG.md`). |
| J | Clickable project chips in concept bodies | ⚪ | DEFERRED | Minor nicety (`BACKLOG.md`). |
| K | Fluid-typography refactor (true cross-device proportional fix) | 🟡 | DEFERRED | The proper fix for B; bigger rem-conversion effort, needs real-device testing. |

### Fixed this session ✅
| Commit | Fix |
|--------|-----|
| `28589c4` | Step-1 events vocabulary + `▶`→`▶️` Play tofu (content) |
| `db881e2` | Level 10 objective clarity ("use loops to wait for the right moment") |
| `9ef25ec` | Student 401 — skip teacher-only library fetch for student sessions |
| `9398cb1` | Self-host Inter + JetBrains Mono — kill the dead Discord font hotlink + Google CDN dependency |
| `da84266` | Sprout rail fluid width + height-responsive chrome (Windows un-crush, iter 1) |
| `ce45978` | **Safari emoji visibility** — remove self-hosted Noto from the stack (was the maze/chips/icons-invisible bug; P0-level, now resolved & Safari-confirmed) |
| `12ef396` | Onboarding flash — wait for loaded state, only-ever-open |
| `37ed7f3` | Reduced-motion vibration — drop the blanket `prefers-reduced-motion` reset (robot/beats/finale calm AND present) |

---

## 3. What to fix immediately vs. not

### Fix now (this week)
1. **D — finish the markdown bold-leak fix.** Small, safe, kid-visible quality
   bug. Wire `renderInline` into instruction/hint/caption render sites. ~30 min.
2. **C — unblock teacher onboarding.** No code needed today: use email-free
   mint-links (2 at a time, manual) — already the chosen path. Decide on custom
   SMTP + a domain before wider rollout.
3. **B — decide the Windows stopgap.** Build auto-fit behind the preview and gate
   it on the BlockLab drag test (§5). If drag breaks under CSS zoom, ship the
   hint-banner fallback instead. Do NOT ship auto-fit unverified.

### Fix soon (this month)
4. **A — execute `docs/deploy-flow-migration.md`** at least to: a `develop`
   branch + a shareable, data-safe preview (needs **E + staging Supabase**), and
   a minimal CI (`typecheck && build` on PR). This retires the platform's #1 risk.
5. **E — consolidate migrations.** Pick the authoritative set, fix the `002_`
   collision, document apply-order. Prerequisite for safe staging.
6. **H/G — branch protection on the deploy branch; fast-forward `main`.**

### Deliberately later
7. **K — fluid typography** (the real Windows fix) once there's a safe preview to
   test it on real devices.
8. **F — SVG icons** for the few critical emoji affordances (cross-device parity).
9. **I/J — sharing + clickable chips** (product features, `BACKLOG.md`).

---

## 4. Systemic / process risks (the part that isn't a "bug")

- **One branch is dev, integration, and prod.** No isolation between "I'm trying
  something" and "children are using this." Every push is live.
- **No automated gate.** A type error or broken build can deploy.
- **No safe preview.** Previews are walled (friction for testers) and run on prod
  data (unsafe for data changes). This repeatedly slowed verification this session.
- **No rollback discipline.** Recovery is "push a revert and hope," not "flip to
  the last good deploy."
- **Auth depends on email for self-service.** Confirm/reset need working SMTP;
  the built-in sender is rate-limited to a few/hour. Email-free mint-links cover
  onboarding but not self-service reset.
- **Emoji = OS-native by deliberate choice.** Consistent art across devices is
  explicitly traded away for guaranteed visibility (Safari was rendering our
  bundled Noto as blank). Re-adding any bundled emoji font to the stack will
  re-break Safari — documented in `client/src/index.css` and
  `client/tailwind.config.ts` so it isn't undone.

---

## 5. Open architectural decisions (need a call)

1. **Windows auto-fit via CSS `zoom`.** Mechanism is proven (density already uses
   root `zoom`) but only ever scales *up* in practice. Scaling *down* risks
   **Blockly drag-and-drop coordinate mismatch** — the core K-2 interaction.
   Browser zoom (Ctrl−, what the user tested) is safe; CSS zoom may not be.
   **Decision gate:** build behind preview → drag a block in BlockLab on a real
   Windows machine with auto-fit on → lands correctly = ship; offset = fall back
   to a "press Ctrl−" hint banner.
2. **Staging Supabase now, or keep prod-data previews?** Staging unblocks safe
   previews and safe data-migration testing but is ~30 min + ongoing care.
3. **Custom SMTP + domain, or stay email-free (mint-links) indefinitely?**
   Email-free works for invite + admin-driven reset; only self-service reset needs
   SMTP.
4. **When to invest in fluid typography (K)** vs. living with the auto-fit/zoom
   stopgap for Windows.

---

## 6. Pointers
- Deploy/staging plan: `docs/deploy-flow-migration.md`
- Prod-hardening plan: `plans/2026-06-14-agent-os-and-prod-hardening.md`
- Deferred product work: `BACKLOG.md`
- Font/emoji decision rationale: comments in `client/src/index.css`,
  `client/tailwind.config.ts`
- Platform brief: `docs/classlab-platform-brief.html`
