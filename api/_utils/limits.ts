// Cost caps + rate limits for student-facing AI endpoints. All knobs are
// env vars (NOT Vercel-specific — they live wherever the API runs):
//
//   STUDENT_AI_CALLS_PER_HOUR     default 30   per student token
//   STUDENT_SPEND_CAP_CENTS       default 50   lifetime per student row
//   TEACHER_DAILY_SPEND_CAP_CENTS default 600  ONE combined daily bucket:
//                                              the teacher's OWN generations
//                                              (tools/*) + ALL their students'
//                                              (play/*). $6/day. This is the
//                                              real money control — the client
//                                              credit wallet is refillable and
//                                              only a UX budget, so the server
//                                              cap is what actually stops abuse.
//   TEACHER_AI_CALLS_PER_HOUR     default 60   per teacher account (loop brake)
//   STUDENT_UPLOADS_PER_HOUR      default 20   per student token — file uploads
//                                              are $0 (no AI) but not free disk;
//                                              this is the storage-abuse brake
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
  /** A lesson's own `ai.ask` calls (Quiz Master). Its own bucket so a lesson
   *  never uses up Concy's, and set high: it is a runaway brake for a looping
   *  program or a leaked play link, not an allowance (a whole lesson is ~20). */
  studentLessonAiCallsPerHour: () => envInt("STUDENT_LESSON_AI_CALLS_PER_HOUR", 120),
  studentSpendCapCents: () => envInt("STUDENT_SPEND_CAP_CENTS", 50),
  teacherDailySpendCapCents: () => envInt("TEACHER_DAILY_SPEND_CAP_CENTS", 600),
  teacherAiCallsPerHour: () => envInt("TEACHER_AI_CALLS_PER_HOUR", 60),
  studentUploadsPerHour: () => envInt("STUDENT_UPLOADS_PER_HOUR", 20),
  /** Code outputs a student's own program saved. Its own bucket so saving a
   *  comic page cannot exhaust the upload or AI allowance. No AI cost is
   *  charged for these; this is a storage brake only. */
  studentOutputsPerHour: () => envInt("STUDENT_OUTPUTS_PER_HOUR", 60),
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

/** ONE combined 24h bucket per teacher account: their students' spend
 *  (student_events from the play path) PLUS the teacher's OWN generations
 *  (library_assets.cost_cents — written only by the tools/* teacher paths;
 *  the play path never writes library_assets, so the two sources are disjoint
 *  and never double-count). A teacher with zero classes still has their own
 *  spend counted, which is the whole point — it's what stops a classless
 *  teacher from refilling the client wallet and burning FAL money. */
export async function getTeacherDailySpendCents(teacherId: string): Promise<number> {
  const cached = teacherSpendCache.get(teacherId);
  if (cached && Date.now() - cached.at < SPEND_CACHE_MS) return cached.cents;

  const since = new Date(Date.now() - 24 * 60 * 60 * 1000).toISOString();

  // (1) Students' spend — only if this teacher has classes + students.
  let studentCents = 0;
  const { data: classes } = await supabaseAdmin
    .from("classes")
    .select("id")
    .eq("teacher_id", teacherId);
  const classIds = (classes ?? []).map((c) => c.id);
  if (classIds.length > 0) {
    const { data: students } = await supabaseAdmin
      .from("students")
      .select("id")
      .in("class_id", classIds);
    const studentIds = (students ?? []).map((s) => s.id);
    if (studentIds.length > 0) {
      const { data: events } = await supabaseAdmin
        .from("student_events")
        .select("payload")
        .in("student_id", studentIds)
        .eq("type", "ai_call")
        .gte("created_at", since);
      studentCents = sumCostCents(events);
    }
  }

  // (2) Teacher's OWN generations in the last 24h.
  const { data: own } = await supabaseAdmin
    .from("library_assets")
    .select("cost_cents")
    .eq("user_id", teacherId)
    .gte("created_at", since);
  let ownCents = 0;
  for (const r of own ?? []) {
    const c = Number((r as { cost_cents?: unknown }).cost_cents);
    if (Number.isFinite(c) && c > 0) ownCents += c;
  }

  const cents = studentCents + ownCents;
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

// ── Teacher-own spend (no studentId; bumps only the teacher bucket) ───
export function noteTeacherSpend(teacherId: string, costCents: number): void {
  const t = teacherSpendCache.get(teacherId);
  const now = Date.now();
  if (t) t.cents = Math.max(0, t.cents + costCents);
  else teacherSpendCache.set(teacherId, { cents: Math.max(0, costCents), at: now });
}

/**
 * Gate a teacher AI call: per-hour rate limit + the combined daily $ cap.
 * Reserves `estCents` so concurrent calls see the inflated counter. Returns a
 * `settle(actualCents)` the caller MUST invoke (refunds the estimate, books the
 * actual) on both success and failure (pass 0 on failure / for free calls).
 * This is the server-side money control that makes the refillable client
 * wallet harmless.
 */
export async function reserveTeacherAi(
  teacherId: string,
  estCents: number,
): Promise<
  | { ok: true; settle: (actualCents: number) => void }
  | { ok: false; status: number; error: string; reason: string; retryAfterSec?: number }
> {
  const rl = rateLimit(`teacher-ai:${teacherId}`, LIMITS.teacherAiCallsPerHour(), 60 * 60 * 1000);
  if (!rl.ok) {
    return {
      ok: false,
      status: 429,
      error: "Too many AI requests this hour — please slow down and try again soon.",
      reason: "teacher_rate_capped",
      retryAfterSec: rl.retryAfterSec,
    };
  }
  const spent = await getTeacherDailySpendCents(teacherId);
  if (spent + estCents > LIMITS.teacherDailySpendCapCents()) {
    return {
      ok: false,
      status: 429,
      error: "This account has reached its daily AI budget. It resets tomorrow.",
      reason: "teacher_spend_capped",
    };
  }
  noteTeacherSpend(teacherId, estCents);
  let settled = false;
  return {
    ok: true,
    settle: (actualCents: number) => {
      if (settled) return;
      settled = true;
      noteTeacherSpend(teacherId, -estCents + Math.max(0, actualCents));
    },
  };
}
