// Pure decision logic for the rooms routes, unit-testable without a DB
// (mirrors the whatsnew.logic.ts convention — the repo has no route harness,
// so the DB/route path is verified by review, the DECISION is verified here).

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
