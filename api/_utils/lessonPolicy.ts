// Which lessons the server lets a paid classroom take, read from the GENERATED
// policy (api/_generated/paidPolicy.generated.ts). scripts/gen-catalog.mjs
// writes it from the same catalog artifact the teacher picker reads, so a
// lesson's `status` in its project JSON is the one switch: change it,
// regenerate, push and deploy, and the picker and this check move together.
// There is no runtime toggle: a change takes effect with the deployment.
//
// This is the ONLY reader of the generated file (gen-catalog.mjs enforces it).
import { PAID_POLICY } from "../_generated/paidPolicy.generated.js";
import { canonicalProjectId } from "./projectAlias.js";

export type LessonPolicy = {
  curricula: Record<string, readonly string[]>;
  modules: Record<string, { curriculum: string; published: readonly string[] }>;
  published: readonly string[];
};

let policy: LessonPolicy = PAID_POLICY;
let publishedSet = new Set<string>(policy.published);
/** Tests stand in a publish or unpublish (null = the generated policy). */
export function setLessonPolicyForTests(p: LessonPolicy | null): void {
  policy = p ?? PAID_POLICY;
  publishedSet = new Set(policy.published);
}

/** Published in the catalog, any audience. A draft or teacher-preview lesson
 *  is never served to a paid child, even one the teacher unlocked before it
 *  was unpublished (the unlock and the child's saved work are kept). */
export function isPublishedLesson(projectId: string): boolean {
  return publishedSet.has(canonicalProjectId(projectId));
}

/** Every published lesson of every module in a paid curriculum, in order. */
export function curriculumLessons(curriculumId: string): string[] {
  return (policy.curricula[curriculumId] ?? []).flatMap((m) => policy.modules[m]?.published ?? []);
}

/** The modules a teacher can pick from: those with a published lesson. */
export function selectableModules(curriculumId: string): string[] {
  return (policy.curricula[curriculumId] ?? []).filter((m) => (policy.modules[m]?.published.length ?? 0) > 0);
}

/** Does `moduleId` name a paid module, and is `projectId` a published lesson of it? */
export function isPublishedLessonOfModule(moduleId: string, projectId: string): boolean {
  return policy.modules[moduleId]?.published.includes(canonicalProjectId(projectId)) ?? false;
}

/**
 * A classroom's course + grade: its paid curriculum, or null when it cannot
 * be told (the caller then refuses every lesson write).
 *
 * A `module_id` naming a known paid module anchors it, even when the active
 * lesson sits elsewhere (an older row set before lessons were checked): the
 * teacher is warned and picks a valid lesson, and past unlocks are kept. No
 * route writes module_id, so the anchor never moves. Older rows carry no
 * module, or a non-module id such as 'coding-g1-2'
 * (docs/platform-foundations/00-db-ground-truth.md): for those, the ONE paid
 * curriculum whose published lessons include the active lesson.
 */
export function roomCurriculum(room: { module_id?: string | null; project_id?: string | null }): { id: string; source: "module" | "active-lesson" } | null {
  const byModule = room.module_id ? policy.modules[room.module_id]?.curriculum : undefined;
  if (byModule) return { id: byModule, source: "module" };
  const active = canonicalProjectId(room.project_id);
  const owners = Object.keys(policy.curricula).filter((c) => curriculumLessons(c).includes(active));
  return owners.length === 1 ? { id: owners[0], source: "active-lesson" } : null;
}
