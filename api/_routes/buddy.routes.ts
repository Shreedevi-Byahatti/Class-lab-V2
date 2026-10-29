// Module 8 study buddy routes (batch 8.0). DARK unless BUDDY_MODE=simulation;
// see docs/ai-studio/hatch-m8/batch-8.0-design.md. The logic is in
// _buddy/service.ts; these routers only authenticate and map results.
import { Router, type Request, type Response } from "express";
import { requireStudent } from "../_utils/playAuth.js";
import { requireAuth } from "../_utils/auth.js";
import {
  baseDeps, handleFacts, handleSaveCard, handleState, handleTeacherChecks, handleTeacherDelete, handleTeacherReview, handleTurn, setDefaultBuddyDeps,
  type Result, type Student,
} from "../_buddy/service.js";
import { BuddyStorageUnavailable, SupabaseBuddyStore, teacherOwnsStudent } from "../_buddy/supabaseStore.js";

setDefaultBuddyDeps(() => baseDeps(new SupabaseBuddyStore(), teacherOwnsStudent));

async function send(res: Response, work: () => Promise<Result>) {
  try {
    const out = await work();
    res.status(out.status).json(out.body);
  } catch (e) {
    if (e instanceof BuddyStorageUnavailable) {
      res.status(503).json({ code: "BUDDY_STORAGE_UNAVAILABLE" });
      return;
    }
    console.error("[buddy] route error:", (e as Error)?.message);
    res.status(500).json({ code: "INTERNAL" });
  }
}

const who = (req: Request): Student => ({ id: req.student!.id, classId: req.student!.classId, teacherId: req.student!.teacherId });

/** Mounted at /api/play/buddy (student play token). */
export const studentBuddyRouter = Router();
studentBuddyRouter.use(requireStudent);
studentBuddyRouter.get("/state", (req, res) => send(res, () => handleState(who(req))));
studentBuddyRouter.post("/card", (req, res) => send(res, () => handleSaveCard(who(req), req.body)));
studentBuddyRouter.post("/turn", (req, res) => send(res, () => handleTurn(who(req), req.body)));
studentBuddyRouter.post("/facts", (req, res) => send(res, () => handleFacts(who(req), req.body)));

/** Mounted at /api/buddy-teacher (teacher session). Deletion works whatever
 *  BUDDY_MODE is: removing a child's text is never switched off. */
export const teacherBuddyRouter = Router();
teacherBuddyRouter.use(requireAuth);
teacherBuddyRouter.delete("/students/:studentId/text", (req, res) =>
  send(res, () => handleTeacherDelete(req.userId!, String(req.params.studentId), req.body)));
// D9 (migration 024): the room page's submitted checks and the teacher's mark.
teacherBuddyRouter.get("/rooms/:roomId/checks", (req, res) =>
  send(res, () => handleTeacherChecks(req.userId!, String(req.params.roomId))));
teacherBuddyRouter.put("/checks/:factId/review", (req, res) =>
  send(res, () => handleTeacherReview(req.userId!, String(req.params.factId), req.body)));
