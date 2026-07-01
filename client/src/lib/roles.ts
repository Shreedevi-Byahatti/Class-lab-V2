// Lightweight role model for the client. The session itself is the source of
// truth: a play-token session is a student; anything else is a teacher/admin
// (the server draws the finer teacher-vs-admin line where it matters, so on
// the client a non-student session resolves to "teacher").
import { isStudentSession } from "./studentSession";

export type AppRole = "student" | "teacher" | "admin";

export function currentRole(): AppRole {
  return isStudentSession() ? "student" : "teacher";
}

// ── Feature gating by role ───────────────────────────────────────────
// The in-app bug reporter is for TEACHERS and ADMINS — hidden from students.
// To change who sees it, edit this set (e.g. add "student" to open it up).
export const REPORT_ENABLED_ROLES: ReadonlySet<AppRole> = new Set<AppRole>(["teacher", "admin"]);

export function canReportBugs(): boolean {
  return REPORT_ENABLED_ROLES.has(currentRole());
}
