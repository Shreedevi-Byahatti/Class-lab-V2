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

/** Map a student's grade → the curriculum `gradeBand` it enrols into.
 *
 *  PINNED, deliberately NOT fuzzy: grades 1 and 2 → the "1-2" band; EVERY other
 *  grade (Kindergarten, 3-6, or null) → null. This is intentional because the
 *  only paid curriculum authored today is `coding-g1-2-paid` (gradeBand "1-2");
 *  no other grade has paid content, so any other grade must resolve to null →
 *  the caller renders a "coming soon" state rather than the wrong band's course.
 *  Widen this ONLY when a paid curriculum for another band is actually authored. */
export function gradeToBand(grade: number | null): string | null {
  if (grade === 1 || grade === 2) return "1-2";
  return null;
}
