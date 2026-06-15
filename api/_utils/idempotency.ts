// Express middleware: dedupe POST/PUT autosaves via Idempotency-Key.
//
// Wired only on the two routes that autosave every 500ms:
//   • PUT /api/state/:projectId            (teacher sandbox)
//   • PUT /api/rooms/:id/me/progress       (teacher in-room)
//
// Why these two:
//   • A flaky network turns one click into N retries; without dedupe, an
//     additive update (the moment we add credit deltas instead of absolute
//     totals) double-charges.
//   • Both upsert blobs that the client overwrites on every save — making
//     "same key → cached response" semantically safe (a winning retry sees
//     the same response the first call would have produced).
//
// The client opt-in: send X-Idempotency-Key on autosaves. If absent, the
// middleware is a no-op so existing clients keep working.
//
// Key format: client-generated UUIDv4 per save attempt (the SAME key
// across retries of the same logical save). We scope by user_id so two
// users can't ever collide.
//
// Retention: 24h TTL. Sweep is opportunistic — see cleanupExpired().
import type { Request, Response, NextFunction } from "express";
import { supabaseAdmin } from "./supabase.js";

const HEADER = "x-idempotency-key";
const TTL_HOURS = 24;
const KEY_MAX = 128;

let lastSweep = 0;
const SWEEP_INTERVAL_MS = 60 * 60 * 1000; // hourly opportunistic sweep

function maybeSweep(): void {
  const now = Date.now();
  if (now - lastSweep < SWEEP_INTERVAL_MS) return;
  lastSweep = now;
  void supabaseAdmin
    .from("idempotency_keys")
    .delete()
    .lt("expires_at", new Date().toISOString())
    .then(({ error }) => {
      if (error) console.warn("[idempotency] sweep failed:", error.message);
    });
}

/** Look up an existing response for this key + user. */
async function lookup(key: string, userId: string | undefined): Promise<{
  status: number;
  body: unknown;
} | null> {
  const { data, error } = await supabaseAdmin
    .from("idempotency_keys")
    .select("response, status_code, expires_at, user_id")
    .eq("key", key)
    .maybeSingle();
  if (error || !data) return null;
  if (new Date(data.expires_at).getTime() < Date.now()) return null;
  // Defence: if a key collides across users, treat as miss + don't leak.
  if (userId && data.user_id && data.user_id !== userId) return null;
  return { status: data.status_code as number, body: data.response };
}

/** Persist the response so a retry returns the same payload. */
async function persist(
  key: string,
  userId: string | undefined,
  status: number,
  body: unknown,
): Promise<void> {
  const expires = new Date(Date.now() + TTL_HOURS * 60 * 60 * 1000).toISOString();
  const { error } = await supabaseAdmin
    .from("idempotency_keys")
    .upsert({
      key,
      user_id: userId ?? null,
      response: body,
      status_code: status,
      expires_at: expires,
    });
  if (error) console.warn("[idempotency] persist failed:", error.message);
}

/**
 * Middleware: dedupe by Idempotency-Key header.
 * - No header → pass through (current behaviour, no overhead).
 * - Header + previous response within TTL → return cached.
 * - Header + no previous → wrap res.json to capture and persist.
 */
export function idempotency() {
  return async (req: Request, res: Response, next: NextFunction) => {
    const raw = req.headers[HEADER];
    const key = Array.isArray(raw) ? raw[0] : raw;
    if (!key || typeof key !== "string" || key.length === 0 || key.length > KEY_MAX) {
      return next();
    }

    maybeSweep();

    const cached = await lookup(key, req.userId);
    if (cached) {
      res.status(cached.status).json(cached.body);
      return;
    }

    // Capture the eventual response so retries get the same payload.
    const originalJson = res.json.bind(res);
    res.json = (body: unknown) => {
      // Only cache success-ish responses; let 5xx be retryable.
      if (res.statusCode < 500) {
        void persist(key, req.userId, res.statusCode || 200, body);
      }
      return originalJson(body);
    };
    next();
  };
}
