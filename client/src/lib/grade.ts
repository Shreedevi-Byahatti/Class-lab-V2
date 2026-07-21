// Grade representation used by the room flows.
//
// Stored as a small integer so the existing `grade: number | null` types on
// the client + API + DB don't need to change. Kindergarten is 0; 1+ are the
// standard numeric grades. We currently only OFFER 0, 1, 2 (Kindergarten,
// Grade 1, Grade 2) — that's the product surface we support today. Existing
// rows with grade 3/4/5 (created earlier when the dropdown allowed them) keep
// rendering correctly via `gradeLabel`; they just can't be re-selected.

/** The grades a user can pick in any dropdown today. */
export const GRADE_OPTIONS = [0, 1, 2, 3, 4, 5] as const;

/** Human-readable label for a grade value. Used by every UI that displays a
 *  grade — dropdowns, roster cards, peek panels — so "Kindergarten" vs
 *  "Grade N" is never inconsistent. */
export function gradeLabel(g: number | null | undefined): string {
  if (g === null || g === undefined) return "";
  if (g === 0) return "Kindergarten";
  return `Grade ${g}`;
}
