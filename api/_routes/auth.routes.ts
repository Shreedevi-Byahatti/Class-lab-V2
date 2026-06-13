// Auth-adjacent endpoints: whoami (teacher gate check used by the client
// after login) and teacher invites (admin-only).
import { Router } from "express";
import { z } from "zod";
import { requireAuth, isAdminEmail } from "../_utils/auth.js";
import { supabaseAdmin } from "../_utils/supabase.js";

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
// request after sign-in, so "claimed" === the account is live. ───────
router.get("/invites", requireAuth, async (req, res) => {
  if (!isAdminEmail(req.userEmail)) {
    return res.status(403).json({ error: "admin only" });
  }
  const { data, error } = await supabaseAdmin
    .from("teacher_invites")
    .select("email, invited_at, claimed_by")
    .order("invited_at", { ascending: false });
  if (error) return res.status(500).json({ error: error.message });
  res.json({
    invites: (data ?? []).map((r) => ({
      email: r.email,
      invitedAt: r.invited_at,
      activated: r.claimed_by != null,
    })),
  });
});

export default router;
