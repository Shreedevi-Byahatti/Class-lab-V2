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
// Admin-only (ADMIN_EMAILS env). Records the invite and sends Supabase's
// built-in invite email; the link lands on /auth/welcome where the new
// teacher sets a password.
const InviteBody = z.object({ email: z.string().email() });

router.post("/invite", requireAuth, async (req, res) => {
  if (!isAdminEmail(req.userEmail)) {
    return res.status(403).json({ error: "admin only" });
  }
  const { email } = InviteBody.parse(req.body);
  const lower = email.trim().toLowerCase();

  const { error: upsertErr } = await supabaseAdmin
    .from("teacher_invites")
    .upsert({ email: lower }, { onConflict: "email" });
  if (upsertErr) {
    return res.status(500).json({ error: `invite record failed: ${upsertErr.message}` });
  }

  const appOrigin = process.env.APP_ORIGIN ?? "http://localhost:5173";
  const { error: inviteErr } = await supabaseAdmin.auth.admin.inviteUserByEmail(lower, {
    redirectTo: `${appOrigin}/auth/welcome`,
  });
  // "already registered" isn't fatal — the invite row above is what gates
  // access; an existing auth user just logs in (or uses forgot-password).
  if (inviteErr && !/already.*(registered|exists)/i.test(inviteErr.message)) {
    return res.status(500).json({ error: `invite email failed: ${inviteErr.message}` });
  }

  res.json({ ok: true, email: lower, emailSent: !inviteErr });
});

export default router;
