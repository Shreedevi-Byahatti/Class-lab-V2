/**
 * Lesson stars for the CodeAI Studio sheet (frame 02's star column and the
 * rail's "★ 11 of 40 stars"). Pure, with type-only imports, so the store can use the
 * best-run rule without pulling in the catalog; lib/moduleSheet re-exports
 * everything here.
 *
 * Where the numbers come from: AppLabPanel `masteryStars` scores a winning run
 * 3 (within the lesson's forcing budget, or no forcing declared) or 2 (a
 * brute-force win); `onWin(stars)` reaches ProjectWorkspacePage
 * `handleMazeWin`, which calls the store's `recordTaskStars`, which keeps the
 * best run in `appLabProjects[projectId].starsByTask[taskId]`. That map rides
 * the normal project save to the server (`student_progress.extra`) and merges
 * per step, best run wins (lib/appLabMerge).
 */
import type { LessonProgress } from "./studentProgress";

/** The sheet's star row: five stars a lesson ("★★★★★", "★ 11 of 40 stars"). */
export const LESSON_STAR_SCALE = 5;
/** What a won step can record: AppLabPanel `masteryStars` gives 3 (within the
 *  forcing budget, or no forcing declared) or 2 (a brute-force win). */
export const MASTERY_STAR_MAX = 3;

/** Mastery stars per step id, as `appLabProjects[pid].starsByTask` holds them. */
export type StarsByTask = Readonly<Record<string, number>>;

const clampMastery = (s: unknown): number | null =>
  typeof s === "number" && Number.isFinite(s) ? Math.max(0, Math.min(MASTERY_STAR_MAX, Math.round(s))) : null;

/** The value the store keeps when a step is won again: the BEST run (a replay
 *  never takes stars away), clamped to 0..3. */
export function bestStars(prev: number | undefined, next: number): number {
  const a = clampMastery(prev) ?? 0;
  const b = clampMastery(next) ?? 0;
  return Math.max(a, b);
}

/** The local store's `starsByTask` for a lesson ({} when none). Takes the
 *  store row structurally so this file never imports the store. */
export function readStarsByTask(
  row: { appLabProjects?: Record<string, { starsByTask?: Record<string, number> } | undefined> } | null | undefined,
  projectId: string,
): StarsByTask {
  return row?.appLabProjects?.[projectId]?.starsByTask ?? {};
}

/** A lesson's stars on the sheet's 0..5 scale.
 *
 *  - Not done: 0. The sheet draws stars only on Completed rows (in-progress,
 *    up-next and not-started rows are all dim), and the row's ring or status
 *    already says the progress; stars would say it twice.
 *  - Done: 5 x (mastery earned / mastery possible), rounded, where every step
 *    is worth 3. A step with a recorded `starsByTask` value counts that value
 *    (best run); a step without one counts 3. That is masteryStars' own rule
 *    ("no forcing declared => 3"): steps with no judged run (story, quick
 *    check, theory) and steps finished on another device, before this field
 *    existed, or on a stage that calls onWin() with no stars all completed
 *    with nothing to mark down.
 *
 *  HONEST NOTE: forcing is strict today (AppLabPanel: a forced level won
 *  below 3 stars does NOT complete), so every recorded value is 3 and every
 *  done lesson reads 5 of 5. The scale only moves if a 2-star completion is
 *  ever allowed. `n` is max(taskCount, recorded steps), so a stale recorded
 *  step id can never push a lesson over 5. */
export function lessonStars(
  p: Pick<LessonProgress, "done" | "taskCount">,
  starsByTask?: StarsByTask | null,
): number {
  if (!p.done) return 0;
  const recorded = Object.values(starsByTask ?? {})
    .map(clampMastery)
    .filter((s): s is number => s != null);
  const n = Math.max(p.taskCount, recorded.length);
  if (n === 0) return LESSON_STAR_SCALE;
  const earned = recorded.reduce((a, b) => a + b, 0) + MASTERY_STAR_MAX * (n - recorded.length);
  const stars = Math.round((LESSON_STAR_SCALE * earned) / (MASTERY_STAR_MAX * n));
  return Math.max(0, Math.min(LESSON_STAR_SCALE, stars));
}

