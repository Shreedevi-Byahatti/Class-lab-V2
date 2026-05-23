// Middleware that resolves req.userId from a Supabase JWT in the Authorization header.
import type { Request, Response, NextFunction } from "express";
import { supabaseAuth } from "./supabase.js";

declare global {
  // eslint-disable-next-line @typescript-eslint/no-namespace
  namespace Express {
    interface Request {
      userId?: string;
      userJwt?: string;
    }
  }
}

export async function requireAuth(req: Request, res: Response, next: NextFunction) {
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
    req.userId = data.user.id;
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
    if (data?.user) {
      req.userId = data.user.id;
      req.userJwt = jwt;
    }
  } catch {
    /* swallow */
  }
  next();
}
