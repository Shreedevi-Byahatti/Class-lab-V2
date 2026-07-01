// Report-a-problem (teacher/admin path). `optionalAuth` resolves the reporter's
// teacher identity from the Bearer JWT when present, but NEVER blocks — an
// unauthenticated report is still captured (just untagged). Students report via
// /api/play/report instead (identity from the play token). Always returns 200.
import { Router } from "express";
import { optionalAuth } from "../_utils/auth.js";
import { buildBugReportRow, persistBugReport } from "../_utils/bugReport.js";

const router = Router();

router.post("/", optionalAuth, async (req, res) => {
  const b = (req.body ?? {}) as Record<string, unknown>;
  await persistBugReport({
    ...buildBugReportRow(b, req.headers["user-agent"]),
    // Who reported — resolved from the teacher's Supabase JWT (null if the
    // report came in unauthenticated).
    teacher_id: req.userId ?? null,
    reporter_email: req.userEmail ?? null,
  });
  res.json({ ok: true });
});

export default router;
