// Auth-adjacent endpoints: whoami (teacher gate check used by the client
// after login) and teacher invites (admin-only), single + bulk.
import { Router } from "express";
import { z } from "zod";
import { requireAuth, isAdminEmail } from "../_utils/auth.js";
import { supabaseAdmin } from "../_utils/supabase.js";
import { inviteEmailConfigured, sendInviteEmails } from "../_utils/inviteEmail.js";

const router = Router();

// ── GET /api/auth/whoami ──────────────────────────────────────────────
// requireAuth already resolves teacher status (403 not_invited if the
// email has no invite), so reaching the handler means: valid teacher.
router.get("/whoami", requireAuth, async (req, res) => {
  const { data } = await supabaseAdmin
    .from("teachers")
    .select("display_name, email")
    .eq("id", req.userId!)
    .maybeSingle();
  res.json({
    userId: req.userId,
    email: req.userEmail,
    role: "teacher",
    displayName: data?.display_name ?? "",
    isAdmin: isAdminEmail(req.userEmail),
  });
});

// ── POST /api/auth/invite { email } ──────────────────────────────────
// Admin-only (ADMIN_EMAILS env). Records the invite and GENERATES the
// activation link without sending any email — the admin copies it into
// a sheet/chat themselves. New auth users get an invite-type link; if
// the auth user already exists (re-invite / expired link), we mint a
// recovery-type link instead — both land on /auth/welcome to set a
// password.
const InviteBody = z.object({
  email: z.string().email(),
  /** Required when re-minting a link for a teacher whose account is
   *  already activated — server forces this confirmation so an admin
   *  can't silently mint a password-reset link for an existing teacher
   *  (account-takeover vector). The client UI shows a confirm dialog
   *  and sets confirmReissue=true on the second click. */
  confirmReissue: z.boolean().optional(),
});

router.post("/invite", requireAuth, async (req, res) => {
  if (!isAdminEmail(req.userEmail)) {
    return res.status(403).json({ error: "admin only" });
  }
  const { email, confirmReissue } = InviteBody.parse(req.body);
  const lower = email.trim().toLowerCase();

  // The activation link's redirect MUST point at the deployed site. Falling
  // back to localhost in production silently breaks every invite (teachers
  // click the link and land nowhere), so refuse to mint a broken one.
  const appOrigin = process.env.APP_ORIGIN ?? "http://localhost:5173";
  if (process.env.NODE_ENV === "production" && (!process.env.APP_ORIGIN || appOrigin.includes("localhost"))) {
    return res.status(500).json({
      error: "Server misconfigured: APP_ORIGIN must be set to the deployed site URL (not localhost) before invites can be minted.",
    });
  }
  const redirectTo = `${appOrigin}/auth/welcome`;

  // Record the invite (idempotent) so it shows up in the admin roster.
  const { error: upsertErr } = await supabaseAdmin
    .from("teacher_invites")
    .upsert({ email: lower }, { onConflict: "email" });
  if (upsertErr) {
    return res.status(500).json({ error: `invite record failed: ${upsertErr.message}` });
  }

  // Try to mint a fresh INVITE link. For a brand-new email this creates the
  // auth user and returns the link. If the auth user ALREADY EXISTS, this
  // fails with "already registered" — and re-issuing a link for an existing
  // account is an account-takeover vector (the recovery link lets whoever
  // holds it set a new password). Gate that behind an explicit confirm
  // BEFORE minting the recovery link. We key the gate on real auth-user
  // existence, NOT the lazily-stamped teacher_invites.claimed_by (which
  // stays null until the teacher's first authenticated request — leaving a
  // window where an activated teacher could be re-issued with no confirm).
  let { data: linkData, error: linkErr } = await supabaseAdmin.auth.admin.generateLink({
    type: "invite",
    email: lower,
    options: { redirectTo },
  });
  const userExists = !!linkErr && /already.*(registered|exists)/i.test(linkErr.message);
  if (userExists && !confirmReissue) {
    return res.status(409).json({
      error: "already_activated",
      message: "This teacher already has an account. Re-issuing a link sends them through the set-password flow again, which lets anyone with the link take over the account. Confirm if you really mean to re-issue.",
      needsConfirm: true,
    });
  }
  if (userExists) {
    ({ data: linkData, error: linkErr } = await supabaseAdmin.auth.admin.generateLink({
      type: "recovery",
      email: lower,
      options: { redirectTo },
    }));
  }
  if (linkErr || !linkData?.properties?.action_link) {
    return res.status(500).json({
      error: `link generation failed: ${linkErr?.message ?? "no link returned"}`,
    });
  }

  res.json({ ok: true, email: lower, inviteLink: linkData.properties.action_link });
});

// ── GET /api/auth/invites — admin-only invite roster with activation
// status. claimed_by is stamped on the teacher's first authenticated
// request after sign-in, so "claimed" === the account is live.
// Capped at the latest 500 rows (the bulk tool makes 10k-row rosters
// real; rendering them all in the dialog would hang it). totalCount
// still reports the full size. emailConfigured tells the dialog
// whether the "email them now" option can be offered. ────────────────
router.get("/invites", requireAuth, async (req, res) => {
  if (!isAdminEmail(req.userEmail)) {
    return res.status(403).json({ error: "admin only" });
  }
  const { data, error, count } = await supabaseAdmin
    .from("teacher_invites")
    .select("email, invited_at, claimed_by", { count: "exact" })
    .order("invited_at", { ascending: false })
    .limit(500);
  if (error) return res.status(500).json({ error: error.message });
  res.json({
    invites: (data ?? []).map((r) => ({
      email: r.email,
      invitedAt: r.invited_at,
      activated: r.claimed_by != null,
    })),
    totalCount: count ?? (data ?? []).length,
    emailConfigured: inviteEmailConfigured(),
  });
});

// ── POST /api/auth/invite-batch — admin-only bulk minting ────────────
// Accepts up to 50 emails per call (the client chunks bigger lists and
// loops). Per email:
//   • new auth user            → mint INVITE link          → "invited"
//   • exists, never signed in  → mint RECOVERY link        → "reinvited"
//   • exists, already active   → SKIPPED                   → "already_activated"
//   • anything else            → "error"
//
// Security note on "reinvited": the single-invite flow gates EVERY
// existing-user re-mint behind an explicit admin confirm, because a
// recovery link in an admin's copy-paste buffer is an account-takeover
// vector for a LIVE account. In batch, re-mints are allowed ONLY for
// accounts that have never authenticated (teacher_invites.claimed_by is
// null — stamped on first authenticated request, see _utils/auth.ts):
// there is no account state to take over, and this is exactly the
// second-wave resend case a 5-10k rollout needs. Activated accounts are
// never re-minted here — that stays in the single flow with its confirm.
//
// With sendEmail=true (and RESEND configured), all minted links go out
// in one provider batch call; delivery state lands on teacher_invites
// (sent_at / send_error, migration 015) fire-and-forget so a missing
// migration degrades to untracked sends, never a failed request.
const InviteBatchBody = z.object({
  emails: z.array(z.string().email()).min(1).max(50),
  sendEmail: z.boolean().optional(),
});

type BatchResult = {
  email: string;
  status: "invited" | "reinvited" | "already_activated" | "error";
  link?: string;
  error?: string;
};

router.post("/invite-batch", requireAuth, async (req, res) => {
  if (!isAdminEmail(req.userEmail)) {
    return res.status(403).json({ error: "admin only" });
  }
  const { emails, sendEmail } = InviteBatchBody.parse(req.body);

  const appOrigin = process.env.APP_ORIGIN ?? "http://localhost:5173";
  if (process.env.NODE_ENV === "production" && (!process.env.APP_ORIGIN || appOrigin.includes("localhost"))) {
    return res.status(500).json({
      error: "Server misconfigured: APP_ORIGIN must be set to the deployed site URL (not localhost) before invites can be minted.",
    });
  }
  const redirectTo = `${appOrigin}/auth/welcome`;

  // Normalize + dedupe within the request; preserve first-seen order so
  // the UI's results line up with what the admin pasted.
  const targets = [...new Set(emails.map((e) => e.trim().toLowerCase()))];

  const results: BatchResult[] = [];
  for (const email of targets) {
    // Record (idempotent — on conflict the original invited_at survives).
    const { error: upsertErr } = await supabaseAdmin
      .from("teacher_invites")
      .upsert({ email }, { onConflict: "email" });
    if (upsertErr) {
      results.push({ email, status: "error", error: `invite record failed: ${upsertErr.message}` });
      continue;
    }

    let { data: linkData, error: linkErr } = await supabaseAdmin.auth.admin.generateLink({
      type: "invite",
      email,
      options: { redirectTo },
    });
    let status: BatchResult["status"] = "invited";

    if (linkErr && /already.*(registered|exists)/i.test(linkErr.message)) {
      // Existing auth user. Re-mint only if they have never signed in.
      const { data: inviteRow } = await supabaseAdmin
        .from("teacher_invites")
        .select("claimed_by")
        .eq("email", email)
        .maybeSingle();
      if (inviteRow?.claimed_by != null) {
        results.push({ email, status: "already_activated" });
        continue;
      }
      ({ data: linkData, error: linkErr } = await supabaseAdmin.auth.admin.generateLink({
        type: "recovery",
        email,
        options: { redirectTo },
      }));
      status = "reinvited";
    }

    if (linkErr || !linkData?.properties?.action_link) {
      results.push({ email, status: "error", error: linkErr?.message ?? "no link returned" });
      continue;
    }
    results.push({ email, status, link: linkData.properties.action_link });
  }

  // Optional delivery: one provider batch call for every minted link.
  let emailed = false;
  let emailError: string | undefined;
  const minted = results.filter((r) => r.link) as (BatchResult & { link: string })[];
  if (sendEmail && minted.length > 0) {
    const sendRes = await sendInviteEmails(minted.map((r) => ({ email: r.email, link: r.link })));
    emailed = sendRes.ok;
    emailError = sendRes.error;
    // Delivery bookkeeping (015). Fire-and-forget: a missing column or a
    // failed update must never fail the request — the admin still holds
    // every link in the response.
    const stamp = emailed ? { sent_at: new Date().toISOString(), send_error: null } : { send_error: sendRes.error ?? "send failed" };
    void supabaseAdmin
      .from("teacher_invites")
      .update(stamp)
      .in("email", minted.map((r) => r.email))
      .then(({ error }) => {
        if (error) console.warn("[invite-batch] delivery stamp failed (015 applied?):", error.message);
      });
  }

  res.json({
    results,
    emailed,
    emailConfigured: inviteEmailConfigured(),
    ...(emailError ? { emailError } : {}),
  });
});

export default router;
