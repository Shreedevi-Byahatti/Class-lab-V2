// Teacher-sandbox state endpoints.
//
// History: the BrightChamps platform stored each teacher's per-project
// sandbox state in a `public.project_states` table. The standalone
// product doesn't ship that table — sandbox state lives in
// localStorage (the store's persist slice) and never needs to round-trip
// to the server, because:
//   • Room teacher progress has its own table (room_teacher_progress).
//   • Student progress has its own table (student_progress).
//   • The teacher sandbox is by definition local rehearsal that doesn't
//     need cross-device sync or analytics.
//
// So these endpoints now no-op safely instead of throwing 'table not
// found' on every save tick. If we ever add cross-device sync for the
// sandbox, add migration 004 with a project_states schema and put the
// real reads/writes back.
import { Router } from "express";
import { z } from "zod";
import { requireAuth } from "../_utils/auth.js";

const router = Router();

router.get("/", requireAuth, (_req, res) => {
  res.json({ projectStates: [] });
});

router.get("/:projectId", requireAuth, (_req, res) => {
  res.json({ projectState: null });
});

const UpsertBody = z.object({
  state: z.record(z.string(), z.any()),
  totalCostCents: z.number().int().min(0).optional(),
  completed: z.boolean().optional(),
});
router.put("/:projectId", requireAuth, (req, res) => {
  try {
    // Validate so the client gets a sensible 400 on a malformed body,
    // even though we don't persist anything.
    UpsertBody.parse(req.body);
    res.json({ projectState: null });
  } catch (e: any) {
    res.status(400).json({ error: e?.message ?? "failed" });
  }
});

export default router;
