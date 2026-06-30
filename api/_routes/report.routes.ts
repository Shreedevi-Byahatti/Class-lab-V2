// Report-a-problem — collects in-app bug/feedback reports from the workspace.
// Open (no auth) so BOTH teachers and token-only students can report. Always
// returns 200: a learner reporting a problem must never be shown an error, and
// if the `bug_reports` table isn't migrated yet we log the row instead of
// losing it.
import { Router } from "express";
import { supabaseAdmin } from "../_utils/supabase.js";

const router = Router();

const CATEGORIES = new Set(["visual", "content", "blocks", "tech", "other"]);
const str = (v: unknown, max: number) =>
  typeof v === "string" && v.trim() ? v.trim().slice(0, max) : null;

router.post("/", async (req, res) => {
  const b = (req.body ?? {}) as Record<string, unknown>;
  // Cap the context blob so a giant program/error list can't bloat the row.
  let context: unknown = null;
  try {
    if (b.context && typeof b.context === "object") {
      const json = JSON.stringify(b.context);
      context = json.length > 60_000 ? { truncated: true, bytes: json.length } : b.context;
    }
  } catch { context = null; }
  const row = {
    category: CATEGORIES.has(b.category as string) ? (b.category as string) : "other",
    message: str(b.message, 2000),
    project_id: str(b.projectId, 200),
    task_id: str(b.taskId, 200),
    step_label: str(b.stepLabel, 300),
    url: str(b.url, 500),
    user_agent: str(req.headers["user-agent"], 300),
    context,
  };
  try {
    const { error } = await supabaseAdmin.from("bug_reports").insert(row);
    if (error) console.error("[report] insert failed (table migrated?):", error.message, JSON.stringify(row));
  } catch (e) {
    console.error("[report] error:", (e as Error)?.message, JSON.stringify(row));
  }
  res.json({ ok: true });
});

export default router;
