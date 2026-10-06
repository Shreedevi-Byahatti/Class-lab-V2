import { isPaidContent } from "./catalog";
import { isK2AgeBand } from "./gradeMode";

/**
 * Does opening this lesson for the first time cost the "project-unlock" toll?
 *
 * Pure, so the rule is unit-tested (unlockToll.test.ts) rather than living only
 * inside ProjectWorkspacePage's effect.
 *
 * FREE when:
 *   • "k2"    — a K-2 lesson. Credits are an abstract idea first-graders cannot
 *               recover from, so their lessons never charged.
 *   • "owned" — a PAID (classroom) student opening paid-curriculum content their
 *               room has unlocked. The module is already paid for; charging per
 *               lesson against a 25-credit lifetime wallet emptied it at lesson
 *               6 of a G3-5 module (5 credits × 5 lessons), locking a paying
 *               student out of the rest of what they bought.
 * Everything else still charges: demo students, teachers, and any lesson
 * outside a module the student owns (Suneet, 2026-10-05: option 1).
 *
 * "owned" mirrors the workspace access gate exactly (isPaidContent + the
 * room's `unlocked` list, ProjectWorkspacePage `projectVisible`) and the
 * server's (play.routes.ts PUT /progress → lesson_locked), so a lesson the
 * student cannot open can never be the one that is free.
 */
/** The student session (studentSession.ts StudentInfo), or null for a teacher /
 *  sandbox. `type` is optional there: an older cached session predates it, and
 *  reads as not-paid, so it keeps the old charge. */
export type UnlockStudent = { type?: "demo" | "paid"; unlocked?: string[] } | null;
export type UnlockVerdict = { free: true; reason: "k2" | "owned" } | { free: false };

export function unlockToll(projectId: string, ageBand: string | undefined, student: UnlockStudent): UnlockVerdict {
  if (isK2AgeBand(ageBand)) return { free: true, reason: "k2" };
  if (student?.type === "paid" && isPaidContent(projectId) && (student.unlocked ?? []).includes(projectId)) {
    return { free: true, reason: "owned" };
  }
  return { free: false };
}
