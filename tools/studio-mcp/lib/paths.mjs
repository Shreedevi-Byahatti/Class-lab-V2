// Where everything lives, and the guards every write goes through.
import { dirname, isAbsolute, join, resolve, relative } from "node:path";
import { fileURLToPath } from "node:url";

export const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), "../../..");
export const CURRICULUM = join(ROOT, "docs/curriculum-v2");
export const BENCHMARK_DECKS = join(ROOT, "docs/ai-studio/g1-2/teach-the-machine-decks");
/** Studio PRs go here for Suneet's review, never to production. */
export const REVIEW_BASE = process.env.STUDIO_REVIEW_BASE || "agent/studio-mcp";
export const PROTECTED_BRANCHES = ["claude/relaxed-galileo-vspgn", "main", "staging"];

export function checkModuleId(moduleId) {
  if (!/^[A-Z]{2,5}\d{2}$/.test(String(moduleId))) throw new Error(`Not a Curriculum V2 module id: ${moduleId} (for example AI02, PY01)`);
  return moduleId;
}
/** Studio output per module. Tests point STUDIO_MODULES_DIR at a temp folder so they never write into the repo. */
export const MODULES = process.env.STUDIO_MODULES_DIR || join(CURRICULUM, "modules");
export const moduleDir = (moduleId) => join(MODULES, checkModuleId(moduleId));

/** "AI02-N03", "N03", "PY01-L03", "L3" or 3 -> 3. Grades 1-2 number lessons N01.., Grades 3-8 L01..
 *  (docs/curriculum-v2/README.md), so tools take either and folders use the number alone: decks/03. */
export function lessonNumber(lesson) {
  const m = String(lesson ?? "").match(/(?:^|-)[NnLl]?0*(\d{1,2})$/);
  if (!m || Number(m[1]) < 1 || Number(m[1]) > 20) throw new Error(`Not a lesson: ${lesson} (use a number, or an id like AI02-N01 or PY01-L01)`);
  return Number(m[1]);
}
export const lessonKey = (lesson) => String(lessonNumber(lesson)).padStart(2, "0");

/** Resolve a path under base, refusing anything that climbs out of it. */
export function inside(base, ...parts) {
  const p = resolve(base, ...parts);
  const rel = relative(resolve(base), p);
  if (rel.startsWith("..") || isAbsolute(rel)) throw new Error(`Refused: ${parts.join("/")} is outside ${relative(ROOT, base) || "."}`);
  return p;
}
export const SLIDE_ID = /^[a-z0-9][a-z0-9-]{0,47}$/;
