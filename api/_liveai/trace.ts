// One AI turn's TRACE (docs/ai-studio/live-ai/ARCHITECTURE-REVIEW.md §3.1).
//
// Suneet, 2026-10-29: the trace is the ONE place a turn is logged, and it is
// kept as lesson data (no deletion window), so it can show how a lesson, a
// step and a child's attempts really go. For now a trace is a `student_events`
// row (type CONCY_TRACE_TYPE): that table already keeps rows for good, is read
// only through the server (service role, owner-filtered), and is deleted with
// the student. Dedicated trace tables can come later without changing callers.
//
// What a trace holds: who / which lesson and step, the versions that produced
// the answer, the child's question and the reply they saw, every safety
// verdict, timings and cost. Private details (email, phone, address) are
// replaced by a tag before anything is stored, so a forever-kept record never
// holds them; everything else is kept as the child typed it.
import { redactPersonal, type SafetyCategory } from "./safety.js";
import { chatModelName } from "../_generation/aiAssist.js";

export const CONCY_TRACE_TYPE = "ai_trace";
/** Bump when Concy's instructions change, so a trace says which wrote it. */
export const CONCY_PROMPT_VERSION = "concy-2026-10-29b";
/** Long texts are kept to this length (a pasted wall of code is not insight). */
const MAX_TRACE_TEXT = 2_000;

export type ConcyOutcome = "answered" | "withheld" | "blocked" | "no_credit" | "model_failed" | "unavailable";
/** Where the turn happened: Concy's chat, a lesson's own `ai.ask` (Quiz
 *  Master), or the console's "Explain this error". The teacher's alert names
 *  it, so they know where to look. */
export type TraceSurface = "concy" | "quiz-master" | "explain";
export type ConcyTrace = {
  v: 1;
  surface: TraceSurface;
  projectId?: string;
  task?: string;
  mode: "monitor" | "enforce";
  audience: string;
  promptVersion: string;
  model: string;
  deploy?: string;
  question: string;
  /** What the child saw (help line included), or nothing if they saw nothing. */
  reply?: string;
  /** The model's own words, kept only when they were NOT shown (withheld). */
  modelReply?: string;
  input?: { flag: SafetyCategory | null; disclosure?: true; vendorOk: boolean };
  replyCheck?: { flag: SafetyCategory | null; byVendor?: boolean; withheld?: boolean; vendorOk: boolean };
  /** True when what the CHILD typed was flagged: the room's teacher sees it. */
  alert: boolean;
  outcome?: ConcyOutcome;
  costCents?: number;
  ms: { check?: number; model?: number; replyCheck?: number; total?: number };
};

/** One alert per child per message, newest first in, newest kept: a flagged
 *  prompt that sits in a child's code is re-sent on every Run (three times a
 *  Run in a loop), and those copies must not push another child's alert off
 *  the teacher's list. */
export function collapseRepeatAlerts<R extends { student_id: string; payload: { surface?: string; question?: string } }>(rows: R[]): R[] {
  const seen = new Set<string>();
  return rows.filter((r) => {
    const k = `${r.student_id}\u0000${r.payload.surface ?? "concy"}\u0000${r.payload.question ?? ""}`;
    if (seen.has(k)) return false;
    seen.add(k);
    return true;
  });
}

const keep = (t: string | undefined) => (t === undefined ? undefined : redactPersonal(t).slice(0, MAX_TRACE_TEXT));

export function newConcyTrace(a: { projectId?: string; task?: string; mode: "monitor" | "enforce"; audience: string; question: string; surface?: TraceSurface; promptVersion?: string; model?: string }): ConcyTrace {
  return {
    v: 1,
    surface: a.surface ?? "concy",
    ...(a.projectId ? { projectId: a.projectId } : {}),
    ...(a.task ? { task: a.task.slice(0, 200) } : {}),
    mode: a.mode,
    audience: a.audience,
    promptVersion: a.promptVersion ?? CONCY_PROMPT_VERSION,
    model: a.model ?? chatModelName(),
    ...(process.env.VERCEL_GIT_COMMIT_SHA ? { deploy: process.env.VERCEL_GIT_COMMIT_SHA.slice(0, 12) } : {}),
    question: keep(a.question) ?? "",
    alert: false,
    ms: {},
  };
}

export function finishConcyTrace(
  t: ConcyTrace,
  a: { outcome: ConcyOutcome; started: number; reply?: string; modelReply?: string; modelStarted?: number },
): ConcyTrace {
  return {
    ...t,
    outcome: a.outcome,
    ...(a.reply !== undefined ? { reply: keep(a.reply) } : {}),
    ...(a.modelReply !== undefined ? { modelReply: keep(a.modelReply) } : {}),
    alert: !!t.input?.flag,
    ms: { ...t.ms, ...(a.modelStarted && t.ms.model === undefined ? { model: Date.now() - a.modelStarted } : {}), total: Date.now() - a.started },
  };
}
