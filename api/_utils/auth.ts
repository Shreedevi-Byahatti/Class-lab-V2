// Middleware that resolves req.userId from a Supabase JWT in the
// Authorization header. Access is INVITE-ONLY: the account's email must
// have a row in teacher_invites (claimed on first request) or appear in
// the ADMIN_EMAILS env (bootstrap for the owner — no invite row needed).
import type { Request, Response, NextFunction } from "express";
import { supabaseAuth, supabaseAdmin } from "./supabase.js";
import { inviteManagerSet } from "./inviteManagers.js";

declare global {
  // eslint-disable-next-line @typescript-eslint/no-namespace
  namespace Express {
    interface Request {
      userId?: string;
      userEmail?: string;
      userJwt?: string;
    }
  }
}

const ADMIN_EMAILS = new Set(
  (process.env.ADMIN_EMAILS ?? "")
    .split(",")
    .map((e) => e.trim().toLowerCase())
    .filter(Boolean),
);

export function isAdminEmail(email: string | undefined): boolean {
  return !!email && ADMIN_EMAILS.has(email.toLowerCase());
}

/**
 * May this email send/manage teacher invites? True for full admins
 * (ADMIN_EMAILS) OR anyone an admin has granted via the invite_managers
 * table (migration 020). Async because the grant list is read through a
 * short-TTL cache; fail-closed — a read error grants NO extra access, so
 * this only ever widens access when the DB confirms the grant.
 *
 * NOTE: this gates USING the Invites page. Editing WHO can manage (the
 * invite_managers list itself) stays admin-only — see auth.routes.ts, so
 * an invite-manager can't escalate.
 */
export async function canManageInvites(email: string | undefined): Promise<boolean> {
  if (isAdminEmail(email)) return true;
  if (!email) return false;
  const set = await inviteManagerSet();
  return set.has(email.toLowerCase());
}

// Teacher lookups hit the DB; cache positives briefly so every API call
// doesn't pay a roundtrip. Negative results are NOT cached (an invite can
// be created at any moment and should take effect immediately).
const teacherCache = new Map<string, number>(); // userId → cachedAt ms
const TEACHER_CACHE_MS = 5 * 60 * 1000;

/**
 * Returns true if this auth user is a recognised teacher, claiming a
 * pending invite (and creating the teachers row) on first contact.
 *
 * Side effect: stamps the canonical role on user_profiles so future
 * dashboards / queries can read role straight off the profile instead
 * of joining against teachers + ADMIN_EMAILS. Admin wins over teacher
 * if both apply (matches the 006d backfill order).
 */
async function resolveTeacher(userId: string, email: string): Promise<boolean> {
  const cached = teacherCache.get(userId);
  if (cached && Date.now() - cached < TEACHER_CACHE_MS) return true;

  const { data: existing } = await supabaseAdmin
    .from("teachers")
    .select("id")
    .eq("id", userId)
    .maybeSingle();
  if (existing) {
    // Already a teacher row — make sure user_profiles role is in sync.
    // (Fire-and-forget; a failed update is harmless and gets fixed by
    // 006d on the next run.)
    void stampProfileRole(userId, email);
    teacherCache.set(userId, Date.now());
    return true;
  }

  const lower = email.toLowerCase();
  let invited = isAdminEmail(lower);
  if (!invited) {
    const { data: invite } = await supabaseAdmin
      .from("teacher_invites")
      .select("email")
      .eq("email", lower)
      .maybeSingle();
    invited = !!invite;
  }
  if (!invited) return false;

  // Claim: create the teachers row + mark the invite (if one exists).
  const displayName = lower.split("@")[0].replace(/[._]/g, " ");
  const { error } = await supabaseAdmin
    .from("teachers")
    .upsert({ id: userId, email: lower, display_name: displayName });
  if (error) {
    console.error("[auth] failed to create teacher row:", error.message);
    return false;
  }
  await supabaseAdmin
    .from("teacher_invites")
    .update({ claimed_by: userId })
    .eq("email", lower);
  void stampProfileRole(userId, email);
  teacherCache.set(userId, Date.now());
  return true;
}

/** Stamp user_profiles.role = 'admin' or 'teacher' based on the email.
 *  No-op if user_profiles doesn't have a row yet (the handle_new_user
 *  trigger creates it on auth signup; if we beat the trigger somehow,
 *  the next call catches up). */
async function stampProfileRole(userId: string, email: string): Promise<void> {
  const role = isAdminEmail(email) ? "admin" : "teacher";
  const { error } = await supabaseAdmin
    .from("user_profiles")
    .update({ role })
    .eq("id", userId);
  if (error) {
    console.warn("[auth] user_profiles role stamp failed:", error.message);
  }
}

export async function requireAuth(req: Request, res: Response, next: NextFunction) {
  // Dev-only bypass — refuses to engage in production builds regardless
  // of env vars, so a leaked CLASSLAB_BYPASS_USER_ID can't open prod.
  if (process.env.NODE_ENV !== "production") {
    const bypassHeader = req.headers["x-classlab-bypass"];
    const bypassUserId = process.env.CLASSLAB_BYPASS_USER_ID;
    if (bypassHeader === "1" && bypassUserId) {
      req.userId = bypassUserId;
      req.userEmail = "bypass@local.dev";
      req.userJwt = "";
      return next();
    }
  }

  const authHeader = req.headers.authorization || "";
  const jwt = authHeader.startsWith("Bearer ") ? authHeader.slice(7) : "";

  if (!jwt) {
    return res.status(401).json({ error: "missing Bearer token" });
  }
  if (!supabaseAuth) {
    return res.status(500).json({ error: "auth client not configured (SUPABASE_ANON_KEY missing)" });
  }

  try {
    const { data, error } = await supabaseAuth.auth.getUser(jwt);
    if (error || !data.user) {
      return res.status(401).json({ error: "invalid token" });
    }
    const email = data.user.email ?? "";
    const ok = await resolveTeacher(data.user.id, email);
    if (!ok) {
      return res.status(403).json({ error: "not_invited" });
    }
    req.userId = data.user.id;
    req.userEmail = email;
    req.userJwt = jwt;
    next();
  } catch (e: any) {
    return res.status(401).json({ error: `auth failed: ${e?.message ?? "unknown"}` });
  }
}

// For routes that work for anonymous AND authenticated; doesn't 401 on
// missing token, and doesn't require teacher status.
export async function optionalAuth(req: Request, _res: Response, next: NextFunction) {
  const authHeader = req.headers.authorization || "";
  const jwt = authHeader.startsWith("Bearer ") ? authHeader.slice(7) : "";
  if (!jwt || !supabaseAuth) return next();
  try {
    const { data } = await supabaseAuth.auth.getUser(jwt);
    if (data?.user) {
      req.userId = data.user.id;
      req.userEmail = data.user.email ?? "";
      req.userJwt = jwt;
    }
  } catch {
    /* swallow */
  }
  next();
}
