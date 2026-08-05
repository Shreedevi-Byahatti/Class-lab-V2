# Teacher invites at scale (5-10k) — diagnosis + runbook

**Date:** 2026-08-04 · **Branch:** `agent/teacher-invite-scale`
**Goal:** unblock inviting teachers in bulk (waves up to 5-10k total), with email
delivery, and confirm the student-link flow has no equivalent blocker.

---

## 1. Why you could only "generate 1-2 invites" — the grounded diagnosis

There were two separate ceilings, and neither was the app's invite endpoint:

1. **The app's own flow is deliberately email-free and one-at-a-time.**
   `POST /api/auth/invite` (`api/_routes/auth.routes.ts:45`) mints a Supabase
   `generateLink` activation link and returns it — *"the admin copies it into a
   sheet/chat themselves"* (`:30-33`). The Settings dialog accepts one email per
   submit (`SettingsModal.tsx`, "No email is sent"). Nothing about Supabase caps
   this path — but hand-delivering links does not scale past a handful.

2. **Everything Supabase itself emails rides the built-in mailer.** The
   dashboard's "Invite user" button and — more importantly — the **live
   self-serve "Forgot password"** in our login screen
   (`client/src/components/auth/AuthGate.tsx:255`,
   `supabase.auth.resetPasswordForEmail`) send through Supabase's default email
   service: **best-effort, hard-capped at roughly 2 emails/hour, not for
   production**. That is the "1-2 then blocked" wall. At 5-10k teachers,
   password-reset volume alone will exceed it every single day.

**Student links have no such blocker** — students never touch Supabase auth or
email: `/play/<token>` with a server-minted token (`api/_utils/playAuth.ts`),
created at room creation and re-mintable per student. See §5 for the one scale
knob that does exist.

## 2. What this branch ships (code, done)

| Piece | Where | What it does |
|---|---|---|
| Bulk mint endpoint | `POST /api/auth/invite-batch` (`auth.routes.ts`) | Admin-only. Up to 50 emails/call (client chunks bigger lists). New user → invite link (`invited`). Existing but **never signed in** → recovery link (`reinvited`) — this is the wave-2 resend path. Already active → **skipped** (re-issue for live accounts stays in the single flow behind its takeover confirm). |
| Email delivery | `api/_utils/inviteEmail.ts` | Resend HTTP API, zero new deps, one batch call per chunk. **Optional**: unconfigured → everything still mints and links come back for manual delivery / CSV. Provider outage degrades to the manual flow, never a 500. |
| Delivery tracking | `api/migrations/015_invite_delivery.sql` | `teacher_invites.sent_at` / `send_error` (additive, idempotent). Code tolerates the migration not being applied (fire-and-forget stamp). |
| Bulk UI | Settings → Admin → Manage teacher invites | Paste emails → progress (`Inviting 150 of 480…`) → per-email status + copy link → **Download results CSV**. "Email each teacher their link" checkbox appears only when the server is configured. |
| Roster at scale | `GET /api/auth/invites` | Now capped at latest 500 rows + `totalCount` (a 10k-row roster would have hung the dialog). |

## 3. What is required from YOUR end (the once-and-for-all checklist)

### A. Email provider (for invite delivery) — ~30 min + DNS propagation
1. Create a **Resend** account (recommended: simplest API, good deliverability;
   free tier 3k emails/month, $20/mo for 50k — one 10k wave fits in one paid
   month, or split waves across months on free).
2. Verify your sending domain in Resend. Use a **subdomain** dedicated to mail,
   e.g. `mail.classlab.yourdomain.com` — protects your root domain's
   reputation. Resend gives you the exact DNS records: **SPF (TXT) + DKIM
   (TXT/CNAME)**. Add them where your DNS lives. Add a **DMARC** record
   (`p=none` to start).
3. In **Vercel → Project → Settings → Environment Variables** add:
   - `RESEND_API_KEY` = the API key
   - `INVITE_EMAIL_FROM` = `ClassLab <invites@mail.classlab.yourdomain.com>`
   Redeploy. The "Email each teacher their link" checkbox lights up on its own.

### B. Supabase dashboard (for the password-reset path — required regardless)
1. **Auth → SMTP Settings → enable Custom SMTP**, using the same provider
   (Resend gives SMTP credentials too). This moves *forgot-password* (and any
   dashboard-sent mail) off the 2/hour built-in mailer.
2. **Auth → Rate Limits → "Rate limit for sending emails"**: raise from the
   default (30/hr with custom SMTP) to your expected reset volume — e.g.
   200/hour is generous headroom at 10k teachers.
3. **Auth → Email Templates → "Reset password"**: make the copy yours (this
   template is what teachers see on forgot-password; our invite email is ours
   and does not use Supabase templates).
4. **Auth → URL Configuration**: confirm `https://<app-domain>/auth/welcome` is
   in Redirect URLs (it already works today, so it should be — just don't
   remove it).
5. **Auth → Email OTP expiration**: action links (invite/recovery) expire per
   this setting. Default is 24h — fine if you send waves the day before
   onboarding. If waves go out earlier, either raise it (max 24h on most
   plans — then plan waves accordingly) or rely on the `reinvited` resend path.

### C. Database (one paste)
Run `api/migrations/015_invite_delivery.sql` in Supabase → SQL Editor. Additive,
idempotent, rollback documented in the file header. (Without it, everything
works; sends are just untracked.)

### D. Rollout hygiene for 5-10k
- **Warm up**: first day 200-500, then 1-2k/day waves. A brand-new domain
  blasting 10k on day one is how you land in spam.
- **Send waves close to onboarding** (link expiry, §B5). Anyone whose link
  expired: re-paste their emails — never-signed-in teachers get a fresh link
  automatically (`reinvited`), already-active ones are skipped.
- The CSV from each run is your rollout tracker (email, status, link).

## 4. Deliberate design choices (so review is fast)

- **Kept `generateLink`, did not switch to `inviteUserByEmail`.** The existing
  architecture is email-free minting with the app in control of the artifact
  (`auth.routes.ts:29-33`). Own delivery keeps that, gives per-invite funnel
  state, our own template/branding, and decouples invite volume from Supabase
  email rate settings. Supabase custom SMTP is still needed — but only for the
  reset path it already owns.
- **Batch never re-mints for activated accounts.** The single flow's 409 +
  confirm exists because a recovery link for a live account is an
  account-takeover vector (`auth.routes.ts:73-92`). Bulk silently skipping them
  preserves that; bulk re-mint is allowed only where `claimed_by` is null
  (never authenticated — no account state to take over, and the second-wave
  resend case the rollout needs).
- **50 per request, client loops.** `api/index.ts` has `maxDuration: 300`
  (vercel.json), so 50 sequential `generateLink` calls (~10s worst case) are
  comfortable; chunking keeps each request small, keeps progress honest, and a
  mid-run failure loses nothing already minted.

## 5. Student-side verdict (checked, no email blocker)

- Students are tokens, not accounts: `/play/<token>`, minted at room creation,
  regenerable per student (`rooms.routes.ts`). No SMTP anywhere in the path.
- The one scale knob: **`PLAY_HELLO_PER_IP_PER_HOUR`, default 120** per IP
  (`api/_utils/limits.ts:32`, enforced `play.routes.ts:39-47`, global bucket
  ×10). One school = usually one NAT IP; many classrooms onboarding in the same
  hour could 429 ("too_many_attempts"). If a big campus onboarding is planned,
  set `PLAY_HELLO_PER_IP_PER_HOUR=600` (Vercel env) for that week. Note the
  limiter is per-serverless-instance memory, so enforcement is approximate —
  the knob is a brake, not a meter.

## 6. Blast radius / reversibility

- **Code**: additive endpoint + optional util + admin-only UI; the single-invite
  flow is untouched. Class B (auth-adjacent, no auth-model change). Revert =
  revert the merge commit.
- **Migration 015**: additive columns, rollback in the file header. A code
  rollback does NOT undo it — it is harmless to leave in place.
- **No RLS or role changes.** The batch endpoint sits behind the same
  `requireAuth` + `isAdminEmail` gate as the existing invite endpoint.
