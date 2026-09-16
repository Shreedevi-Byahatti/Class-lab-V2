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
export const MODULE_TITLE = "Teach the Machine";
export const CAPSTONE_TITLE = "My Doodle Worlds";
export const DOODLE_PREFIX = "doodle-";

export function isDoodleProject(id: string | undefined | null): boolean {
  return !!id && id.startsWith(DOODLE_PREFIX);
}

/** The module's lesson ids in order — the fold sorts ledgers by it. Relative
 *  import (not "@/") so headless scripts can load this module too. */
export const DOODLE_LESSON_ORDER: string[] = (projectIndex as string[]).filter(isDoodleProject);
