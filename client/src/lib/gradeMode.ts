// Single source of truth for "is this a K-2 lesson?" — every chrome decision
// for grade 1-2 students flows from deriveGradeMode(lesson).
//
// The signal is `lesson.ageBand` in the project JSON ("1-3", "1-2", "K-2"…).
// We match the same pattern LessonSidebar already used inline for its
// 🔊 Read aloud surfacing, just consolidated.

import type { LessonProject } from "@/components/workspace/LessonSidebar";

export type GradeMode = "k2" | "standard";

/** "1-3", "1-2", "2-3", "K-2" → "k2".  Everything else → "standard". */
export function isK2AgeBand(ageBand: string | undefined | null): boolean {
  if (!ageBand) return false;
  return /^[12K](\D|$)/i.test(ageBand);
}

export function deriveGradeMode(lesson: Pick<LessonProject, "ageBand"> | null | undefined): GradeMode {
  return isK2AgeBand(lesson?.ageBand) ? "k2" : "standard";
}
