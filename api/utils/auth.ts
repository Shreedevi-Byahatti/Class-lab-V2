// Middleware that resolves req.userId from a Supabase JWT in the Authorization header.
// Restricts auth to @brightchamps.com — defense in depth alongside the frontend check.
import type { Request, Response, NextFunction } from "express";
import { supabaseAuth } from "./supabase.js";

const ALLOWED_EMAIL_DOMAIN = "@brightchamps.com";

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

export async function requireAuth(req: Request, res: Response, next: NextFunction) {
  // ── Temporary bypass mode (only active when CLASSLAB_BYPASS_USER_ID is set
  // in the server env). Lets the owner skip magic-link auth while Supabase is
  // rate-limiting. Remove the env var to immediately turn this off. ──
  const bypassHeader = req.headers["x-classlab-bypass"];
  const bypassUserId = process.env.CLASSLAB_BYPASS_USER_ID;
  if (bypassHeader === "1" && bypassUserId) {
    req.userId = bypassUserId;
    req.userEmail = "bypass@brightchamps.com";
    req.userJwt = "";
    return next();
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
    if (!email.endsWith(ALLOWED_EMAIL_DOMAIN)) {
      return res.status(403).json({ error: `only ${ALLOWED_EMAIL_DOMAIN} accounts allowed` });
    }
    req.userId = data.user.id;
    req.userEmail = email;
    req.userJwt = jwt;
    next();
  } catch (e: any) {
    return res.status(401).json({ error: `auth failed: ${e?.message ?? "unknown"}` });
  }
}

// For routes that work for anonymous AND authenticated; doesn't 401 on missing token.
export async function optionalAuth(req: Request, _res: Response, next: NextFunction) {
  const authHeader = req.headers.authorization || "";
  const jwt = authHeader.startsWith("Bearer ") ? authHeader.slice(7) : "";
  if (!jwt || !supabaseAuth) return next();
  try {
    const { data } = await supabaseAuth.auth.getUser(jwt);
    const email = data?.user?.email ?? "";
    if (data?.user && email.endsWith(ALLOWED_EMAIL_DOMAIN)) {
      req.userId = data.user.id;
      req.userEmail = email;
      req.userJwt = jwt;
    }
  } catch {
    /* swallow */
  }
  next();
}
