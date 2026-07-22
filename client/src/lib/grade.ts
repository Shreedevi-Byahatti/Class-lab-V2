// Grade representation used by the room flows.
//
// Stored as a small integer so the existing `grade: number | null` types on
// the client + API + DB don't need to change. Kindergarten is 0; 1+ are the
// standard numeric grades. We OFFER 0-3 (Kindergarten, Grade 1, Grade 2,
// Grade 3), the product surface we support today. Grade 3 unlocks the
// Fraction Pizzeria demo (a Grade-3-only project) in the New Room dialog.
// Existing rows with grade 4/5 keep rendering correctly via `gradeLabel`;
// they just can't be re-selected.

/** The grades a user can pick in any dropdown today. */
export const GRADE_OPTIONS = [0, 1, 2, 3] as const;

/** Human-readable label for a grade value. Used by every UI that displays a
 *  grade, dropdowns, roster cards, peek panels, so "Kindergarten" vs
 *  "Grade N" is never inconsistent. */
export function gradeLabel(g: number | null | undefined): string {
  if (g === null || g === undefined) return "";
  if (g === 0) return "Kindergarten";
  return `Grade ${g}`;
}
