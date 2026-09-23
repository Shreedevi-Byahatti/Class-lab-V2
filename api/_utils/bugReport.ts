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
  // beat, run result, recent console errors). The bloat is almost always the
  // kid's Blockly `program`, so shed that first, then their `code` (already
  // capped client-side, so this is a backstop), then console_errors as a last
  // resort — never blind triage by dropping the whole blob.
  let context: unknown = null;
  try {
    if (b.context && typeof b.context === "object") {
      const ctx = b.context as Record<string, unknown>;
      if (JSON.stringify(ctx).length <= MAX_CONTEXT) {
        context = ctx;
      } else {
        const noProgram = {
          ...ctx,
          program: { dropped: true, bytes: JSON.stringify(ctx.program ?? null).length },
        };
        if (JSON.stringify(noProgram).length <= MAX_CONTEXT) {
          context = noProgram;
        } else {
          const noCode = {
            ...noProgram,
            code: { dropped: true, bytes: JSON.stringify(ctx.code ?? null).length },
          };
          if (JSON.stringify(noCode).length <= MAX_CONTEXT) {
            context = noCode;
          } else {
            context = {
              ...noCode,
              console_errors: {
                dropped: true,
                count: Array.isArray(ctx.console_errors) ? ctx.console_errors.length : 0,
              },
            };
          }
        }
      }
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
