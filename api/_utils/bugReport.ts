// Shared builder + writer for in-app bug reports. Two routes feed it:
//   • /api/report       (teacher/admin — identity from the Supabase JWT)
//   • /api/play/report  (student — identity from the play token)
// They differ only in WHO is attached; the payload shaping + insert is common.
import { supabaseAdmin } from "./supabase.js";

// Area taxonomy — tuned to what actually breaks in a ClassLab lesson.
const CATEGORIES = new Set(["content", "visual", "blocks", "tech", "other"]);
const str = (v: unknown, max: number) =>
  typeof v === "string" && v.trim() ? v.trim().slice(0, max) : null;

const MAX_CONTEXT = 60_000;

/** Common columns from the request body (no reporter identity). */
export function buildBugReportRow(b: Record<string, unknown>, userAgent: string | undefined) {
  // Cap the context blob, but preserve the HIGH-VALUE diagnostics (device, open
  // beat, run result). Shed in order, biggest-and-least-diagnostic first, and
  // stop as soon as it fits — each rung leaves a marker saying what went and
  // how big it was, so triage is never blinded by a silently missing field.
  //
  // Order matters. The Blockly `program` is the usual bloat. `code` and
  // `run_output` are already capped client-side (lib/reportContext.ts), so
  // their rungs are backstops against a hand-rolled or stale client. Recent
  // console errors are the last thing worth losing.
  const SHED_ORDER = ["program", "code", "run_output", "console_errors"] as const;
  const marker = (v: unknown) =>
    Array.isArray(v)
      ? { dropped: true, count: v.length }
      : { dropped: true, bytes: JSON.stringify(v ?? null).length };
  let context: unknown = null;
  try {
    if (b.context && typeof b.context === "object") {
      const ctx = b.context as Record<string, unknown>;
      let working: Record<string, unknown> = ctx;
      for (const key of SHED_ORDER) {
        if (JSON.stringify(working).length <= MAX_CONTEXT) break;
        // Only shed a key that is actually THERE. Marking an absent one added
        // ~35 bytes to a blob we are trying to shrink, and told triage a field
        // had been dropped when it was never sent — a Blockly lesson has no
        // `code`, a report filed before any Run has no `run_output`.
        if (!(key in working)) continue;
        working = { ...working, [key]: marker(ctx[key]) };
      }
      // Still over after every rung: store it anyway rather than losing the
      // report — the previous behaviour, and better than nothing to look at.
      context = working;
    }
  } catch { context = null; }
  return {
    category: CATEGORIES.has(b.category as string) ? (b.category as string) : "other",
    reason: str(b.reason, 80),
    message: str(b.message, 2000),
    project_id: str(b.projectId, 200),
    task_id: str(b.taskId, 200),
    step_label: str(b.stepLabel, 300),
    url: str(b.url, 500),
    user_agent: str(userAgent, 300),
    context,
  };
}

/** Insert a report, never throwing: a learner reporting a problem must never
 *  see an error, and if the table isn't migrated yet we log the row. */
export async function persistBugReport(row: Record<string, unknown>): Promise<void> {
  try {
    const { error } = await supabaseAdmin.from("bug_reports").insert(row);
    if (error) console.error("[report] insert failed (table migrated?):", error.message, JSON.stringify(row));
  } catch (e) {
    console.error("[report] error:", (e as Error)?.message, JSON.stringify(row));
  }
}
