# RCA — teacher invite and password-reset links "expire" within hours

**Date:** 2026-10-14 · **Severity:** SEV-2 (teachers can't get into their accounts; no data loss) · **Status:** Fix verified on staging, PR raised · **Author:** Claude

Blameless. The goal is to fix the system, not to find who clicked what.

## Symptom (as reported)
- Teacher invite emails "expire instantly, like in 2-3 hours". Resend is set up, and the Supabase project is configured.
- "Reset password doesn't work every time."

## What we proved (staging, 2026-10-14, throwaway `@example.com` users, no email sent)
Each test mints a real link with `auth.admin.generateLink`, then opens it the way a mail scanner would: one GET, no redirect follow.

| Test | Result |
|---|---|
| Scanner opens an invite link once, then the teacher clicks | scanner: **session** · teacher: **`otp_expired`** |
| Admin resends (2nd invite), teacher clicks the FIRST email | newest works · older: **`otp_expired`** |
| Teacher taps Forgot password twice, uses the first email | first: **`otp_expired`** · second works |
| Link whose `redirect_to` is not in Supabase's allow-list | lands on the **site root, signed in, with no set-password form** |
| New design: page opened twice, then the form is submitted | page loads spend nothing · submit: **session** · reuse: `otp_expired` |

## Root causes
1. **The emailed link is spent by the first GET (primary).** We sent Supabase's `action_link` (`…/auth/v1/verify?token=…`). Verifying happens on GET, and the token is single-use. School and Outlook mailboxes (Safe Links, Defender, Mimecast…) and chat link-previews open every link to scan it, so the teacher's own later click is the second use, and `/auth/welcome` shows "This link has expired". The delay between the email arriving and the teacher clicking is why it feels like it "expires after 2-3 hours".
2. **Every new link cancels the older ones.** A resend or a second Forgot-password replaces the token, so only the newest email works. Teachers naturally click the first email in the thread.
3. **The reset path depended on Supabase's own mailer.** `resetPasswordForEmail` sends through the Supabase project's SMTP, using Supabase's template and the same spend-on-GET link, under Supabase's email rate limits. Our Resend setup only covered invites (`inviteEmail.ts` said so in a comment). Unless Supabase Auth itself has custom SMTP pointed at Resend, resets go through the default mailer. That mailer is heavily rate-limited and only delivers to project-team addresses.
4. **The UI hid the real reason.** `/auth/welcome` ignored the error Supabase puts in the URL and showed "expired" for every failure. It also offered no way out except "ask your admin".
5. **(To confirm in the dashboard) link lifetime.** Supabase's *Email OTP Expiration* also bounds these links. Its hosted default is 1 hour (3600 s).

## Fix (branch `agent/auth-links-rca`)
- **Scanner-proof links.** Emails and the Invites page now carry `APP_ORIGIN/auth/welcome?token_hash=…&type=invite|recovery` (`api/_utils/authLinks.ts`). Opening the page spends nothing. The token is redeemed with `supabase.auth.verifyOtp` only when the teacher submits the set-password form, which scanners never do. The token is then removed from the address bar.
- **"Email me a new link", self-serve.** New public `POST /api/auth/send-link`:
  - It emails a fresh link through ClassLab's own Resend sender. It sends an invite link if the teacher hasn't activated yet, and a reset link if they have.
  - It sends only to an invited teacher's or an admin's own inbox. The link is never returned to the caller.
  - The answer is the same for unknown emails.
  - Sends to one address are at least 60 s apart, so double taps can't keep cancelling the link.
  - Both the Forgot-password button and the expired page use it. Supabase's mailer is now only a fallback, for when Resend isn't configured.
- **Abuse guards on send-link** (from the adversarial review):
  - a per-IP cap (5 per 10 min) and a per-instance cap (60 per hour), to protect the Resend quota;
  - the per-address 60 s gap is claimed in `teacher_invites.sent_at` *before* minting, so two serverless instances can't both mint;
  - every answer takes at least 2.5 s, so response time can't reveal who is invited;
  - every error returns the same answer;
  - existing teachers without an invite row are still served.
  - Residual risk: someone who knows a teacher's address can still trigger at most one email a minute per address, and each one cancels the previous link.
- **Sign out** now goes to the sign-in screen. Since June it went to `/auth/welcome`, which showed "This link has expired" to everyone who signed out (part of the "weird" experience).
- **Expired page.** It now reads the real error at once instead of after a 4 s guess. It explains the reason in plain words and has the new-link form inline.
- **Email copy.** "This link works once, and only the newest ClassLab email works. If it has expired, open ClassLab and tap 'Email me a new link'."
- **Unchanged:** the admin-only rule for re-issuing a link to an existing account from the Invites page. That rule is about a link handed to the *admin*. `send-link` only ever mails the account owner, which is the standard forgot-password trust model.
- Old links already sitting in inboxes keep working exactly as before. They are just as scanner-fragile.

## Dashboard changes made by Suneet on 2026-10-14 (prod + staging unless noted)
- **Email OTP Expiration:** 3600 → **86400**.
- **Redirect URLs:** prod gained `https://classlab-brightchamps.com/**` (only the bare domain was listed, so `/auth/welcome` redirects fell back to the site root with no password form); staging gained `https://class-lab-staging.vercel.app/**`.
- **Allow new users to sign up:** **off**. Verified from the API: `disable_signup = true`; a public `signUp` gets `422 signup_disabled`; an admin invite plus set-password and a reset plus redeem still work.
- **Custom SMTP:** set to Resend (`smtp.resend.com`), with an email rate limit of 30/hour.
- **Staging Vercel:** `APP_ORIGIN`, `INVITE_EMAIL_FROM` and `RESEND_API_KEY` added (Production env only).
- **Staging only:** the Reset Password template now uses the `token_hash` link. **Prod: change it only AFTER this PR is deployed.**

## Original dashboard checklist (Supabase → Authentication; not in code)
1. **Email OTP Expiration:** raise to **86400** (24 h, the maximum). It is probably 3600 now.
2. **Redirect URLs:** must include the production origin's `/auth/welcome`. Also add any other domain teachers sign in from (custom domain, `*.vercel.app`).
3. **SMTP Settings:** point at Resend (`smtp.resend.com`, port 465, user `resend`, password = a Resend API key, sender on the verified domain). This is now only the fallback path, but it should not be the default mailer.
4. **Email Templates → Reset password:** optionally change the link to `{{ .SiteURL }}/auth/welcome?token_hash={{ .TokenHash }}&type=recovery`, so even the fallback email is scanner-proof.
5. Separately noticed: **`disable_signup` is false**, so anyone can create a Supabase auth user with the public key. They still can't get in (the API refuses anyone not invited), but turning sign-ups off would close it.

## Verification
- `api` unit tests (incl. new `authLinks.test.ts`), typecheck, build, ESM-import guard, and nodenext compile all pass.
- Staging (`e48be6af`):
  - the token link opens on the form, and two page loads leave it unspent;
  - the expired screen shows the new-link form;
  - `/api/auth/send-link` answers `{ok:true}` for unknown emails and 400 for a bad address.
- **End-to-end in a real browser on staging, with real Resend emails** (Claude-in-Chrome, 14 checks, all PASS):
  - **Invite:** an invite email carries the token_hash link; opening it, closing it unsubmitted, then reopening it in a private window shows the form both times; setting the password lands in /rooms as the new teacher.
  - **Reuse:** opening the same link again ends on the expired page with "Email me a new link", which delivers a working recovery link.
  - **Newest only:** with two forgot-password emails, only the newest works.
  - **Throttle and unknown email:** two taps within 10 s send one email; an unknown address gets the same message and nothing is sent.
  - **Sign out and phone width:** sign out lands on the sign-in screen, and the forms fit a 412px screen.
- **Prod domain:** `https://classlab-brightchamps.com` (prod `APP_ORIGIN`, read from a prod email's redirect_to) serves the prod bundle, `/auth/welcome` and `/api/health` 200.

## Rollback
Revert the merge commit. There is no migration. Links minted after the deploy point at `/auth/welcome?token_hash=…`, so a rollback must keep the route (it does — the old page simply shows "expired" for them). Re-send any invites minted during the window.
