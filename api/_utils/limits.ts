// Cost caps + rate limits for student-facing AI endpoints. All knobs are
// env vars (NOT Vercel-specific — they live wherever the API runs):
//
//   STUDENT_AI_CALLS_PER_HOUR     default 30   per student token
//   STUDENT_SPEND_CAP_CENTS       default 50   lifetime per student row
//   TEACHER_DAILY_SPEND_CAP_CENTS default 1000 across all a teacher's students
//   PLAY_HELLO_PER_IP_PER_HOUR    default 120  token guessing brake
//
// Rate windows are in-memory (resets on server restart — acceptable: the
// caps they guard are recomputed from the DB). Spend is computed from
// student_events (type=ai_call, payload.costCents) with a 60s cache.
import { supabaseAdmin } from "./supabase.js";

function envInt(name: string, fallback: number): number {
  const v = Number(process.env[name]);
  return Number.isFinite(v) && v >= 0 ? v : fallback;
}

export const LIMITS = {
  studentAiCallsPerHour: () => envInt("STUDENT_AI_CALLS_PER_HOUR", 30),
  studentSpendCapCents: () => envInt("STUDENT_SPEND_CAP_CENTS", 50),
  teacherDailySpendCapCents: () => envInt("TEACHER_DAILY_SPEND_CAP_CENTS", 1000),
  helloPerIpPerHour: () => envInt("PLAY_HELLO_PER_IP_PER_HOUR", 120),
};

// ── Sliding-window rate limiter ───────────────────────────────────────
const windows = new Map<string, number[]>();

export function rateLimit(
  key: string,
  max: number,
  windowMs: number,
): { ok: boolean; retryAfterSec: number } {
  const now = Date.now();
  const cutoff = now - windowMs;
  let hits = windows.get(key);
  if (!hits) {
    hits = [];
    windows.set(key, hits);
  }
  // Drop expired entries in place.
  while (hits.length && hits[0] < cutoff) hits.shift();
  if (hits.length >= max) {
    const retryAfterSec = Math.ceil((hits[0] + windowMs - now) / 1000);
    return { ok: false, retryAfterSec };
  }
  hits.push(now);
  return { ok: true, retryAfterSec: 0 };
}

// Periodic sweep so idle keys don't accumulate forever.
setInterval(() => {
  const cutoff = Date.now() - 60 * 60 * 1000;
  for (const [key, hits] of windows) {
    while (hits.length && hits[0] < cutoff) hits.shift();
    if (hits.length === 0) windows.delete(key);
  }
}, 10 * 60 * 1000).unref?.();

// ── Spend tracking (from student_events) ─────────────────────────────
type SpendCache = { cents: number; at: number };
const studentSpendCache = new Map<string, SpendCache>();
const teacherSpendCache = new Map<string, SpendCache>();
const SPEND_CACHE_MS = 60 * 1000;

function sumCostCents(rows: { payload: unknown }[] | null): number {
  let total = 0;
  for (const r of rows ?? []) {
    const p = r.payload as { costCents?: unknown } | null;
    const c = Number(p?.costCents);
    if (Number.isFinite(c) && c > 0) total += c;
  }
  return total;
}

export async function getStudentSpendCents(studentId: string): Promise<number> {
  const cached = studentSpendCache.get(studentId);
  if (cached && Date.now() - cached.at < SPEND_CACHE_MS) return cached.cents;
  const { data } = await supabaseAdmin
    .from("student_events")
    .select("payload")
    .eq("student_id", studentId)
    .eq("type", "ai_call");
  const cents = sumCostCents(data);
  studentSpendCache.set(studentId, { cents, at: Date.now() });
  return cents;
}

export async function getTeacherDailySpendCents(teacherId: string): Promise<number> {
  const cached = teacherSpendCache.get(teacherId);
  if (cached && Date.now() - cached.at < SPEND_CACHE_MS) return cached.cents;

  const { data: classes } = await supabaseAdmin
    .from("classes")
    .select("id")
    .eq("teacher_id", teacherId);
  const classIds = (classes ?? []).map((c) => c.id);
  if (classIds.length === 0) {
    teacherSpendCache.set(teacherId, { cents: 0, at: Date.now() });
    return 0;
  }
  const { data: students } = await supabaseAdmin
    .from("students")
    .select("id")
    .in("class_id", classIds);
  const studentIds = (students ?? []).map((s) => s.id);
  if (studentIds.length === 0) {
    teacherSpendCache.set(teacherId, { cents: 0, at: Date.now() });
    return 0;
  }
  const since = new Date(Date.now() - 24 * 60 * 60 * 1000).toISOString();
  const { data: events } = await supabaseAdmin
    .from("student_events")
    .select("payload")
    .in("student_id", studentIds)
    .eq("type", "ai_call")
    .gte("created_at", since);
  const cents = sumCostCents(events);
  teacherSpendCache.set(teacherId, { cents, at: Date.now() });
  return cents;
}

/** Bump cached spend (positive = charge, negative = refund). Creates the
 *  cache entry if missing so a *reservation* before a paid call is visible
 *  to parallel requests immediately — closes the read-then-act race where
 *  N parallel requests all pass the cap check before any one updates. */
export function noteSpend(studentId: string, teacherId: string, costCents: number): void {
  const now = Date.now();
  const s = studentSpendCache.get(studentId);
  if (s) s.cents = Math.max(0, s.cents + costCents);
  else studentSpendCache.set(studentId, { cents: Math.max(0, costCents), at: now });
  const t = teacherSpendCache.get(teacherId);
  if (t) t.cents = Math.max(0, t.cents + costCents);
  else teacherSpendCache.set(teacherId, { cents: Math.max(0, costCents), at: now });
}

/** Reserve an estimated cost up-front so concurrent requests see the
 *  inflated counter. Returns a refund function for the caller to call
 *  on failure (so cancelled/failed calls don't burn quota). On success
 *  the caller should refund the estimate and noteSpend the actual. */
export function reserveSpend(
  studentId: string,
  teacherId: string,
  estCents: number,
): () => void {
  noteSpend(studentId, teacherId, estCents);
  let refunded = false;
  return () => {
    if (refunded) return;
    refunded = true;
    noteSpend(studentId, teacherId, -estCents);
  };
}
