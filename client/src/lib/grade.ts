// Grade representation used by the room flows.
//
// Stored as a small integer so the existing `grade: number | null` types on
// the client + API + DB don't need to change. Kindergarten is 0; 1+ are the
// standard numeric grades. We OFFER 0-8 (Kindergarten through Grade 8), the
// demo surface we support today: Tiny's Candy Shop + Robo (K-1/K-2), Fraction
// Pizzeria (Grade 3), World Cup Shootout (Grades 3-5), Hawkeye (Grades 5-6),
// Build Your Planner (Grades 5-7), Code Your Hero Comic (Grades 7-8). The old
// 0-3 cap predated the World Cup demo and silently blocked teachers from
// tagging Grade 4/5 students; Grade 6 was added for the Hawkeye archery demo,
// and 7-8 for the comic demo (the server already accepts 0-12, rooms.routes.ts).

/** The grades a user can pick in any dropdown today. */
export const GRADE_OPTIONS = [0, 1, 2, 3, 4, 5, 6, 7, 8] as const;

/** Human-readable label for a grade value. Used by every UI that displays a
 *  grade, dropdowns, roster cards, peek panels, so "Kindergarten" vs
 *  "Grade N" is never inconsistent. */
export function gradeLabel(g: number | null | undefined): string {
  if (g === null || g === undefined) return "";
  if (g === 0) return "Kindergarten";
  return `Grade ${g}`;
}

/** The paid-curriculum grade bands (curricula.json `gradeBand` of every paid
 *  curriculum: coding-g1-2-paid, coding-g3-5-paid, coding-g6-8-paid). */
export type GradeBand = "1-2" | "3-5" | "6-8";

/** Map a student's grade to the paid curriculum `gradeBand` it falls back to
 *  (D5, SPEC §9.1). Grades 1-2 → "1-2", 3-5 → "3-5", 6-8 → "6-8"; every other
 *  value (Kindergarten, above 8, null) → null, because no paid curriculum
 *  exists for it.
 *
 *  D5 "shrinks": this is only the FALLBACK. A child's curriculum comes first
 *  from the lessons their room has opened (`studentScope` in lib/modules.ts);
 *  the grade decides it only when nothing is open. It used to return "1-2" or
 *  null only, so a Grade 4 or Grade 7 paid child resolved to no curriculum at
 *  all. Its one other caller is LandingPage's paid mode, which is computed but
 *  never rendered (SPEC §2), so widening it changes nothing on /projects. */
export function gradeToBand(grade: number | null): GradeBand | null {
  if (grade === null || !Number.isInteger(grade)) return null;
  if (grade >= 1 && grade <= 2) return "1-2";
  if (grade >= 3 && grade <= 5) return "3-5";
  if (grade >= 6 && grade <= 8) return "6-8";
  return null;
}
