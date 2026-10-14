// Auth-adjacent endpoints: whoami (teacher gate check used by the client
// after login) and teacher invites (admin-only), single + bulk.
import { Router } from "express";
import { z } from "zod";
import { requireAuth, isAdminEmail, canManageInvites } from "../_utils/auth.js";
import { supabaseAdmin } from "../_utils/supabase.js";
import { inviteEmailConfigured, sendInviteEmails } from "../_utils/inviteEmail.js";
import { bustInviteManagerCache } from "../_utils/inviteManagers.js";
import { welcomeLink, sentTooRecently } from "../_utils/authLinks.js";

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
    // Whether this user may reach the Invites page. Admins always can;
    // others only if granted (invite_managers, migration 020). The page
    // reads this to decide visibility; the routes enforce it server-side.
    canManageInvites: await canManageInvites(req.userEmail),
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
  /** When true (and email delivery is configured), also email the activation
   *  link to the teacher — not just return it for manual sharing. */
  sendEmail: z.boolean().optional(),
});

router.post("/invite", requireAuth, async (req, res) => {
  if (!(await canManageInvites(req.userEmail))) {
    return res.status(403).json({ error: "not permitted to manage invites" });
  }
  const parsed = InviteBody.safeParse(req.body);
  if (!parsed.success) return res.status(400).json({ error: "invalid request body: a valid email is required" });
  const { email, confirmReissue, sendEmail } = parsed.data;
  const lower = email.trim().toLowerCase();

  // SECURITY: a non-admin invite-manager must NEVER mint a link for an admin
  // email — even a brand-new one that hasn't signed up. Minting an invite link
  // for an unregistered ADMIN_EMAILS address would let the manager create that
  // account, set its password, and log in as an admin. Admin targets are
  // admins-only (this also covers the existing-admin-account case below).
  if (!isAdminEmail(req.userEmail) && isAdminEmail(lower)) {
    return res.status(403).json({
      error: "admin_target_admin_only",
      message: "Only an admin can create an invite link for an admin email.",
    });
  }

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
  // SECURITY: re-issuing a link for an EXISTING account mints a recovery
  // (password-reset) link — an account-takeover vector. Restrict that branch
  // to full ADMINS (isAdminEmail), NOT the broader canManageInvites set. A
  // granted invite-manager may invite brand-new teachers, but must never be
  // able to mint a recovery link for any pre-existing account (which could be
  // an admin) — otherwise the manager grant becomes a full privilege escalation.
  if (userExists && !isAdminEmail(req.userEmail)) {
    return res.status(403).json({
      error: "existing_account_admin_only",
      message: "This teacher already has an account. Only an admin can re-issue an activation link for an existing account.",
    });
  }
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
  if (linkErr || !linkData?.properties?.hashed_token) {
    return res.status(500).json({
      error: `link generation failed: ${linkErr?.message ?? "no link returned"}`,
    });
  }
  // Our /auth/welcome link, not Supabase's action_link: a mail scanner
  // opening the action_link spends it before the teacher clicks (authLinks.ts).
  const link = welcomeLink(appOrigin, linkData.properties.hashed_token, linkData.properties.verification_type);

  // Optional delivery: when the admin asked to email it AND delivery is
  // configured, send the activation link and stamp sent_at/send_error
  // (fire-and-forget, mirroring invite-batch, so a bookkeeping failure never
  // fails the request — the link is always returned for manual sharing too).
  const configured = inviteEmailConfigured();
  let emailed = false;
  let emailError: string | undefined;
  if (sendEmail && configured) {
    const sendRes = await sendInviteEmails([{ email: lower, link, kind: userExists ? "reset" : "invite" }]);
    emailed = sendRes.ok;
    emailError = sendRes.error;
    const stamp = emailed
      ? { sent_at: new Date().toISOString(), send_error: null }
      : { send_error: sendRes.error ?? "send failed" };
    void supabaseAdmin
      .from("teacher_invites")
      .update(stamp)
      .eq("email", lower)
      .then(({ error }) => {
        if (error) console.warn("[invite] delivery stamp failed (015 applied?):", error.message);
      });
  }

  res.json({
    ok: true,
    email: lower,
    inviteLink: link,
    emailed,
    emailConfigured: configured,
    ...(emailError ? { emailError } : {}),
  });
});

// ── GET /api/auth/invites — invite roster (canManageInvites), with
// search / status filter / pagination. claimed_by is stamped on the
// teacher's first authenticated request after sign-in, so "claimed" ===
// the account is live. sent_at / send_error (migration 015) surface
// delivery: who we emailed and who bounced (needs a resend). Filtered +
// paginated server-side so a 10k-row roster stays fast. totalCount is the
// count AFTER filters (for pagination); emailConfigured tells the page
// whether the "email / remind" options can be offered. ───────────────
//   query: ?q=<email substring>&status=pending|activated|emailed|needs_resend
//          &limit=<1..500>&offset=<n>&dir=asc|desc (by invited_at)
router.get("/invites", requireAuth, async (req, res) => {
  if (!(await canManageInvites(req.userEmail))) {
    return res.status(403).json({ error: "not permitted to manage invites" });
  }
  const q = String(req.query.q ?? "").trim().toLowerCase();
  const status = String(req.query.status ?? "all");
  const limit = Math.min(Math.max(parseInt(String(req.query.limit ?? "100"), 10) || 100, 1), 500);
  const offset = Math.max(parseInt(String(req.query.offset ?? "0"), 10) || 0, 0);
  const ascending = String(req.query.dir ?? "desc") === "asc"; // sort by invited_at

  let query = supabaseAdmin
    .from("teacher_invites")
    .select("email, invited_at, claimed_by, sent_at, send_error", { count: "exact" });

  // Escape LIKE metacharacters (\ % _) so a literal '_' in an email searches
  // literally instead of acting as a single-char wildcard (Postgres LIKE
  // default escape is backslash).
  if (q) query = query.ilike("email", `%${q.replace(/[\\%_]/g, (c) => `\\${c}`)}%`);
  if (status === "pending") query = query.is("claimed_by", null);
  else if (status === "activated") query = query.not("claimed_by", "is", null);
  else if (status === "emailed") query = query.not("sent_at", "is", null);
  else if (status === "needs_resend") query = query.not("send_error", "is", null);

  const { data, error, count } = await query
    .order("invited_at", { ascending })
    .range(offset, offset + limit - 1);
  if (error) {
    // Paging past the end (offset >= filtered count, e.g. the roster shrank
    // between loads) yields PostgREST PGRST103 "Requested range not
    // satisfiable". Return an empty page + the real count instead of a 500 so
    // the client recovers gracefully.
    if ((error as { code?: string }).code === "PGRST103") {
      return res.json({ invites: [], totalCount: count ?? 0, limit, offset, emailConfigured: inviteEmailConfigured() });
    }
    return res.status(500).json({ error: error.message });
  }
  res.json({
    invites: (data ?? []).map((r) => ({
      email: r.email,
      invitedAt: r.invited_at,
      activated: r.claimed_by != null,
      sentAt: r.sent_at ?? null,
      sendError: r.send_error ?? null,
    })),
    totalCount: count ?? (data ?? []).length,
    limit,
    offset,
    emailConfigured: inviteEmailConfigured(),
  });
});

// ── DELETE /api/auth/invite { email } — revoke a PENDING invite
// (canManageInvites). Removes the teacher_invites row so its activation
// link stops resolving (a non-admin whose invite row is gone fails the
// requireAuth gate). Refuses for an ALREADY-ACTIVATED teacher: they hold
// a teachers row, so deleting the invite would NOT remove their access —
// deactivating a live teacher is a separate, heavier flow. ────────────
const RevokeBody = z.object({ email: z.string().email() });
router.delete("/invite", requireAuth, async (req, res) => {
  if (!(await canManageInvites(req.userEmail))) {
    return res.status(403).json({ error: "not permitted to manage invites" });
  }
  const parsed = RevokeBody.safeParse(req.body);
  if (!parsed.success) return res.status(400).json({ error: "invalid request body: a valid email is required" });
  const lower = parsed.data.email.trim().toLowerCase();
  const { data: row } = await supabaseAdmin
    .from("teacher_invites")
    .select("claimed_by")
    .eq("email", lower)
    .maybeSingle();
  if (!row) return res.status(404).json({ error: "no such invite" });
  if (row.claimed_by != null) {
    return res.status(409).json({
      error: "already_activated",
      message:
        "This teacher has already activated their account, so revoking the invite would not remove their access. Deactivating a live teacher is a separate action.",
    });
  }
  // Guarded delete (still scoped to pending rows). Inspect the deleted rows so
  // that if the invite was CLAIMED between the read above and this delete
  // (TOCTOU), we report the truth (409) instead of a misleading { ok: true }.
  const { data: deleted, error } = await supabaseAdmin
    .from("teacher_invites")
    .delete()
    .eq("email", lower)
    .is("claimed_by", null)
    .select("email");
  if (error) return res.status(500).json({ error: error.message });
  if (!deleted || deleted.length === 0) {
    return res.status(409).json({
      error: "already_activated",
      message: "This teacher activated their account just now, so the invite can no longer be revoked.",
    });
  }
  res.json({ ok: true, email: lower });
});

// ── POST /api/auth/invite-batch — bulk minting (canManageInvites) ────
// Accepts up to 50 emails per call (the client chunks bigger lists and
// loops). Per email:
//   • new auth user            → mint INVITE link          → "invited"
//   • exists, never signed in  → mint RECOVERY link (ADMIN)→ "reinvited"
//   • exists, non-admin caller → SKIPPED (no recovery link)→ "exists_admin_only"
//   • exists, already active   → SKIPPED                   → "already_activated"
//   • anything else            → "error"
//
// SECURITY: minting a RECOVERY link for an existing account is an
// account-takeover vector, so it is restricted to full ADMINS here
// (requesterIsAdmin). A granted non-admin invite-manager can bulk-invite
// brand-new teachers, but for any existing account gets "exists_admin_only"
// and NO link — otherwise the manager grant would be a privilege escalation
// (mirror of the single /invite route's admin-only recovery branch). For
// admins, re-mints are allowed ONLY for accounts that have never
// authenticated (teacher_invites.claimed_by null); activated accounts are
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
  status: "invited" | "reinvited" | "already_activated" | "exists_admin_only" | "error";
  link?: string;
  error?: string;
};

router.post("/invite-batch", requireAuth, async (req, res) => {
  if (!(await canManageInvites(req.userEmail))) {
    return res.status(403).json({ error: "not permitted to manage invites" });
  }
  const parsedBatch = InviteBatchBody.safeParse(req.body);
  if (!parsedBatch.success) return res.status(400).json({ error: "invalid request body: emails[] (1-50 valid emails) required" });
  const { emails, sendEmail } = parsedBatch.data;
  const requesterIsAdmin = isAdminEmail(req.userEmail);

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
    // SECURITY (see /invite): a non-admin may not mint a link for an admin
    // email (even an unregistered one). Skip before creating any invite row.
    if (!requesterIsAdmin && isAdminEmail(email)) {
      results.push({ email, status: "exists_admin_only" });
      continue;
    }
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
      // Existing auth user. Re-issuing mints a RECOVERY (password-reset) link
      // — an account-takeover vector — so restrict it to ADMINS. A non-admin
      // invite-manager can only create links for brand-new emails; for an
      // existing account they get a no-op result, never a recovery link.
      if (!requesterIsAdmin) {
        results.push({ email, status: "exists_admin_only" });
        continue;
      }
      // Admin path: re-mint only if they have never signed in.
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

    if (linkErr || !linkData?.properties?.hashed_token) {
      results.push({ email, status: "error", error: linkErr?.message ?? "no link returned" });
      continue;
    }
    results.push({ email, status, link: welcomeLink(appOrigin, linkData.properties.hashed_token, linkData.properties.verification_type) });
  }

  // Optional delivery: one provider batch call for every minted link.
  let emailed = false;
  let emailError: string | undefined;
  const minted = results.filter((r) => r.link) as (BatchResult & { link: string })[];
  if (sendEmail && minted.length > 0) {
    const sendRes = await sendInviteEmails(minted.map((r) => ({ email: r.email, link: r.link, kind: r.status === "reinvited" ? "reset" as const : "invite" as const })));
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

// ── POST /api/auth/send-link { email } — "Email me a new link" ────────
// PUBLIC (no auth): the forgot-password button and the expired-link page.
// Mints a fresh link for an invited teacher (or an admin) and EMAILS it to
// that address only; the link is never returned, so this is the standard
// forgot-password trust model: whoever reads that inbox owns the account.
// The answer is identical whether or not the email is known, throttled or
// sent, so it can't be used to discover who has an account.
// Not activated yet -> an invite link; already has an account -> recovery.
// Every new link cancels the older ones, so sends are spaced (authLinks.ts),
// and requests are capped per IP and per instance (no inbox flooding).
// Replaces Supabase's resetPasswordForEmail, which sent the reset email
// through the Supabase project's own mailer (rate limits, its template, and
// the scanner-spendable action link). When Resend isn't configured the
// client falls back to that path (emailConfigured:false).
const SendLinkBody = z.object({ email: z.string().email().max(320) });
// This instance's memory: last send per address, and request times per IP and
// overall. Serverless instances don't share it; the shared per-address gap is
// teacher_invites.sent_at, stamped BEFORE the link is minted.
const lastSendHere = new Map<string, number>();
const ipHits = new Map<string, number[]>();
let allHits: number[] = [];
const IP_MAX = 5, IP_WINDOW_MS = 10 * 60_000; // per IP
const ALL_MAX = 60, ALL_WINDOW_MS = 60 * 60_000; // per instance, protects the Resend quota
// Every answer takes at least this long, so the time taken can't tell a known
// address (mint + send) from an unknown one (one lookup).
const SEND_LINK_MIN_MS = 2500;

function overLimit(ip: string, now: number): boolean {
  allHits = allHits.filter((t) => now - t < ALL_WINDOW_MS);
  const mine = (ipHits.get(ip) ?? []).filter((t) => now - t < IP_WINDOW_MS);
  if (ipHits.size > 5000) ipHits.clear(); // bounded memory
  const over = mine.length >= IP_MAX || allHits.length >= ALL_MAX;
  if (!over) { mine.push(now); allHits.push(now); }
  ipHits.set(ip, mine);
  return over;
}

router.post("/send-link", async (req, res) => {
  const started = Date.now();
  const parsed = SendLinkBody.safeParse(req.body);
  if (!parsed.success) return res.status(400).json({ error: "a valid email is required" });
  const email = parsed.data.email.trim().toLowerCase();
  const configured = inviteEmailConfigured();
  const reply = async () => {
    const wait = SEND_LINK_MIN_MS - (Date.now() - started);
    if (wait > 0) await new Promise((r) => setTimeout(r, wait));
    res.json({ ok: true, emailConfigured: configured });
  };
  if (!configured) return reply();
  if (overLimit(req.ip ?? "unknown", started)) return reply();

  const appOrigin = process.env.APP_ORIGIN ?? "http://localhost:5173";
  if (process.env.NODE_ENV === "production" && (!process.env.APP_ORIGIN || appOrigin.includes("localhost"))) {
    console.error("[send-link] APP_ORIGIN unset or localhost in production; no link sent");
    return reply();
  }

  try {
    // Only people ClassLab let in get mail: an invite row, an existing
    // teacher, or an admin. Anyone else gets the same answer and nothing is
    // sent or created.
    const [{ data: row, error: rowErr }, { data: teacher }] = await Promise.all([
      supabaseAdmin.from("teacher_invites").select("email, sent_at").eq("email", email).maybeSingle(),
      supabaseAdmin.from("teachers").select("id").eq("email", email).limit(1),
    ]);
    if (rowErr) console.warn("[send-link] invite lookup failed:", rowErr.message);
    if (!row && !teacher?.length && !isAdminEmail(email)) return reply();
    if (sentTooRecently([row?.sent_at, lastSendHere.get(email)], started)) return reply();
    lastSendHere.set(email, started);
    if (lastSendHere.size > 5000) lastSendHere.clear();
    // Claim the slot for every instance before minting (a new link cancels
    // the old one, so two instances must not both mint).
    if (row) await supabaseAdmin.from("teacher_invites").update({ sent_at: new Date(started).toISOString() }).eq("email", email);

    const redirectTo = `${appOrigin}/auth/welcome`;
    let kind: "invite" | "reset" = "invite";
    let { data: linkData, error: linkErr } = await supabaseAdmin.auth.admin.generateLink({
      type: "invite",
      email,
      options: { redirectTo },
    });
    if (linkErr && /already.*(registered|exists)/i.test(linkErr.message)) {
      kind = "reset";
      ({ data: linkData, error: linkErr } = await supabaseAdmin.auth.admin.generateLink({
        type: "recovery",
        email,
        options: { redirectTo },
      }));
    }
    if (linkErr || !linkData?.properties?.hashed_token) {
      console.error("[send-link] link generation failed:", linkErr?.message ?? "no token");
      return reply();
    }
    const link = welcomeLink(appOrigin, linkData.properties.hashed_token, linkData.properties.verification_type);
    const sendRes = await sendInviteEmails([{ email, link, kind }]);
    if (!sendRes.ok) console.error("[send-link] delivery failed:", sendRes.error);
    if (row) {
      const stamp = sendRes.ok ? { send_error: null } : { send_error: sendRes.error ?? "send failed" };
      const { error } = await supabaseAdmin.from("teacher_invites").update(stamp).eq("email", email);
      if (error) console.warn("[send-link] delivery stamp failed:", error.message);
    }
  } catch (e) {
    // Same answer as every other path: an error must not reveal the address is known.
    console.error("[send-link] failed:", e instanceof Error ? e.message : String(e));
  }
  return reply();
});

// ── invite_managers — who (besides full admins) may use the Invites
// page. ADMIN-ONLY to read/edit (isAdminEmail, NOT canManageInvites): an
// invite-manager can send invites but must not be able to grant others
// access (no privilege escalation). A mutation busts THIS instance's
// reader cache; other warm serverless instances pick the change up on
// their own ~30s TTL, so a grant/revoke takes full effect within ~30s
// across instances (per-instance in-memory cache). (Migration 020.) ───
router.get("/invite-managers", requireAuth, async (req, res) => {
  if (!isAdminEmail(req.userEmail)) {
    return res.status(403).json({ error: "admin only" });
  }
  const { data, error } = await supabaseAdmin
    .from("invite_managers")
    .select("email, granted_at")
    .order("granted_at", { ascending: false });
  if (error) return res.status(500).json({ error: error.message });
  res.json({
    managers: (data ?? []).map((r) => ({ email: r.email, grantedAt: r.granted_at })),
  });
});

const ManagerBody = z.object({ email: z.string().email() });

router.post("/invite-managers", requireAuth, async (req, res) => {
  if (!isAdminEmail(req.userEmail)) {
    return res.status(403).json({ error: "admin only" });
  }
  const mb = ManagerBody.safeParse(req.body);
  if (!mb.success) return res.status(400).json({ error: "invalid request body: a valid email is required" });
  const lower = mb.data.email.trim().toLowerCase();
  const { error } = await supabaseAdmin
    .from("invite_managers")
    .upsert({ email: lower, granted_by: req.userId }, { onConflict: "email" });
  if (error) return res.status(500).json({ error: error.message });
  bustInviteManagerCache();
  res.json({ ok: true, email: lower });
});

router.delete("/invite-managers", requireAuth, async (req, res) => {
  if (!isAdminEmail(req.userEmail)) {
    return res.status(403).json({ error: "admin only" });
  }
  const mb = ManagerBody.safeParse(req.body);
  if (!mb.success) return res.status(400).json({ error: "invalid request body: a valid email is required" });
  const lower = mb.data.email.trim().toLowerCase();
  const { error } = await supabaseAdmin.from("invite_managers").delete().eq("email", lower);
  if (error) return res.status(500).json({ error: error.message });
  bustInviteManagerCache();
  res.json({ ok: true, email: lower });
});

export default router;
