/**
 * Teach the Machine (Grades 1–2) — the ONE place the module's names live.
 *
 * The mentor is the platform mentor for now. The name appears only in copy
 * (beats, slides, scenes, bench chrome) through this constant — never in ids,
 * filenames, pack ids, scene keys or schema fields — so a rename is a
 * one-line change caught by the build (scripts/validate-lessons.ts bans any
 * other mentor name in doodle copy). The Blip→Hatch rename hurt only because
 * the name had leaked into ids.
 *
 * The classifier is a separate, neutral TOOL with its own name. The mentor
 * asks questions; the tool guesses. They are never the same character.
 */
import projectIndex from "../data/projects/index.json";

export const MENTOR_NAME = "Concy";
export const LEARNER_TOOL_NAME = "My Picture Learner";

/** Lessons whose slides carry teacher holds: reward pop-ups (XP, level,
 *  badge toasts and confetti) are held back while they are open, so nothing
 *  covers a held visual (rubric 22). Rewards are still earned and saved. */
// doodle-l1-meet-ai and doodle-l2-make-examples: confetti and "Level up!" fired on wrong drops, on the "AI was wrong" reveal
// and on a wrong answer to a privacy question (played audit 2026-11-11)
export const HELD_REWARD_LESSONS: ReadonlySet<string> = new Set(["doodle-l1-name-check", "doodle-l1-meet-ai", "doodle-l2-make-examples", "doodle-l3-how-it-answers", "doodle-l4-find-where", "doodle-l5-make-better", "ai02-n01-guessing-machine", "ai02-n02-teach-your-own-ai", "ai02-n03-test-new-drawings"]);

/** Where a lesson's reward toasts go (store `toastCorner`), in priority order:
 *  - "held": a lesson with teacher holds shows none (decided from the route
 *    id alone, so it holds before the lesson JSON has loaded);
 *  - "left": a web lesson (bottom-right is the phone preview) or a machine
 *    lesson (bottom-right is the rail's nav and Anya);
 *  - "raised": a strict-order lesson, above its bottom nav;
 *  - "right": everything else. */
export function toastCornerFor(
  projectId: string | undefined,
  lesson: { runtime?: string; pyMachine?: unknown; strictOrder?: boolean } | null | undefined,
): "right" | "left" | "raised" | "held" {
  if (projectId && HELD_REWARD_LESSONS.has(projectId)) return "held";
  if (lesson?.runtime === "web" || lesson?.pyMachine) return "left";
  if (lesson?.strictOrder) return "raised";
  return "right";
}
export const MODULE_TITLE = "Teach the Machine";
export const CAPSTONE_TITLE = "My Doodle Worlds";
export const DOODLE_PREFIX = "doodle-";

export function isDoodleProject(id: string | undefined | null): boolean {
  return !!id && id.startsWith(DOODLE_PREFIX);
}

/** AI02 (Curriculum V2) keeps the same picture-AI ledger as Teach the Machine, as its own module. */
export const AI02_PREFIX = "ai02-";
/** Do two lessons share one picture AI? The bench folds a lesson's ledger with its siblings': Teach the Machine's
 *  lessons with each other, AI02's with each other, never one module's AI inside the other's. */
export function sharesDoodleWorld(a: string | undefined | null, b: string | undefined | null): boolean {
  if (!a || !b) return false;
  if (isDoodleProject(a)) return isDoodleProject(b);
  return a.startsWith(AI02_PREFIX) && b.startsWith(AI02_PREFIX);
}

/** The module's lesson ids in order — the fold sorts ledgers by it. Relative
 *  import (not "@/") so headless scripts can load this module too. */
export const DOODLE_LESSON_ORDER: string[] = (projectIndex as string[]).filter(isDoodleProject);
