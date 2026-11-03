// Pure decision logic for the rooms routes, unit-testable without a DB
// (mirrors the whatsnew.logic.ts convention — the repo has no route harness,
// so the DB/route path is verified by review, the DECISION is verified here).
import { canonicalProjectId } from "../_utils/projectAlias.js";
import { curriculumLessons, isPublishedLessonOfModule, roomCurriculum } from "../_utils/lessonPolicy.js";

/**
 * P1.2 (CF-8, D4): classroom creation is admin-only.
 *
 * The teacher UI only ever creates DEMO rooms (it omits `type`, which defaults
 * to 'demo'); classrooms are provisioned by an admin/backend passing
 * `type='classroom'`. So a non-admin caller asking for a classroom is either a
 * crafted request or a future admin tool — never the normal teacher flow.
 *
 * Warn → enforce via the `CLASSROOM_CREATE_ADMIN_ONLY` flag:
 *   - `warn`  = this is an offending attempt worth logging (always, for the soak).
 *   - `block` = additionally return 403 — only once the flag is ON.
 * Seeded OFF (016), so today this is log-only and changes behavior for no one;
 * flipping the flag makes it a hard 403 (D4: permanent once on).
 *
 * Admin callers and demo creation are never affected.
 */
export function classroomCreateGate(
  roomType: string,
  isAdmin: boolean,
  enforce: boolean,
): { warn: boolean; block: boolean } {
  const offending = roomType === "classroom" && !isAdmin;
  return { warn: offending, block: offending && enforce };
}

/**
 * May this room make `projectId` live, or unlock it? A classroom: any
 * published lesson of any module in its curriculum (the generated policy,
 * _utils/lessonPolicy.ts), decided before any write. Demo rooms are not gated,
 * as before: unlocked_projects does nothing for a demo student (play.routes.ts
 * lessonLocked), and their teacher can already start a demo room on any lesson.
 */
export function roomLessonGate(
  room: { type?: string | null; module_id?: string | null; project_id?: string | null },
  projectId: string,
): { ok: true } | { ok: false; error: "room_curriculum_unresolved" | "lesson_not_in_room_curriculum" } {
  if (room.type !== "classroom") return { ok: true };
  const cur = roomCurriculum(room);
  if (!cur) return { ok: false, error: "room_curriculum_unresolved" };
  return curriculumLessons(cur.id).includes(canonicalProjectId(projectId))
    ? { ok: true }
    : { ok: false, error: "lesson_not_in_room_curriculum" };
}

/** A new classroom names a known paid module and a published lesson of it
 *  (its anchor: the room's required project_id, which starts LOCKED). */
export function classroomCreateCheck(moduleId: string | undefined, projectId: string): boolean {
  return !!moduleId && isPublishedLessonOfModule(moduleId, projectId);
}

/** A Postgres text[] literal with every element quoted and escaped, so an
 *  update can be made conditional on the array being exactly what was read. */
export function pgArrayLiteral(items: readonly string[]): string {
  return `{${items.map((s) => `"${s.replace(/\\/g, "\\\\").replace(/"/g, '\\"')}"`).join(",")}}`;
}
