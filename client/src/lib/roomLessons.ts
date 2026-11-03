// A classroom's lessons, as the teacher's picker, the room card and a paid
// child's Home see them. The room's course + grade (its paid curriculum,
// `curriculumId`) is decided by the server (api/_utils/lessonPolicy.ts
// roomCurriculum) and sent with the room; everything here reads the catalog.
// The server's allowlist is GENERATED from the same catalog
// (scripts/gen-catalog.mjs -> api/_generated/paidPolicy.generated.ts), so a
// lesson's `status` moves both; roomLessons.test.ts checks they agree.
import { getCurricula, getCurriculum, getLesson, getModule, canonicalId, type Curriculum } from "./catalog";
import { gradeToBand } from "./grade";

export type RoomLessonChoice = { n: number; title: string; projectId: string };

const isPublished = (id: string): boolean => getLesson(id)?.status === "published";

/** Every paid module in a classroom's scope that has a published lesson. A
 *  module with only drafts is not offered until one of its lessons is published. */
export function curriculumModules(curriculumId: string | null | undefined): { id: string; title: string }[] {
  const cur = curriculumId ? getCurriculum(curriculumId) : undefined;
  if (!cur || cur.audience !== "paid") return [];
  return cur.moduleIds
    .map(getModule)
    .filter((m): m is NonNullable<typeof m> => !!m && m.lessonIds.some(isPublished))
    .map((m) => ({ id: m.id, title: m.title }));
}

/** A module's PUBLISHED lessons in order. A draft or teacher-preview lesson
 *  is not listed; `n` keeps the lesson's place in the module, so hiding one
 *  never renumbers the others. */
export function moduleLessonChoices(moduleId: string): RoomLessonChoice[] {
  return (getModule(moduleId)?.lessonIds ?? []).flatMap((id, i) => (isPublished(id)
    ? [{
      n: i + 1,
      // catalog titles mostly carry their own "Lesson 1 · " and the picker adds one
      title: (getLesson(id)?.title ?? id).replace(/^Lesson \d+\s*·\s*/, ""),
      projectId: id,
    }]
    : []));
}

/** The teacher picker: every module in the room's course + grade that has a
 *  published lesson, each with all of its published lessons, at once. */
export function roomPickerGroups(curriculumId: string | null | undefined): { module: { id: string; title: string }; lessons: RoomLessonChoice[] }[] {
  return curriculumModules(curriculumId).map((module) => ({ module, lessons: moduleLessonChoices(module.id) }));
}

export type LessonStatus = "active" | "completed" | "paused" | "locked";

/** A lesson's state in this room. A lesson the teacher has not unlocked is
 *  "locked" even when it is the room's project_id: a new classroom starts
 *  with nothing unlocked, and its required project_id is only an anchor. */
export function lessonStatus(
  l: RoomLessonChoice,
  room: { activeId: string; unlocked: Iterable<string>; completed: Iterable<string> },
): LessonStatus {
  if (!new Set(room.unlocked).has(l.projectId)) return "locked";
  if (l.projectId === room.activeId) return "active";
  return new Set(room.completed).has(l.projectId) ? "completed" : "paused";
}

/** The room is live on a lesson outside its own course + grade (set before
 *  lessons were checked). The teacher is warned and picks a valid one; the old
 *  unlock stays in the room's history. */
export function activeOutsideCurriculum(curriculumId: string | null | undefined, projectId: string | null | undefined): boolean {
  const cur = curriculumId ? getCurriculum(curriculumId) : undefined;
  if (!cur || cur.audience !== "paid" || !projectId) return false;
  const active = canonicalId(projectId);
  return !cur.moduleIds.some((m) => getModule(m)?.lessonIds.includes(active));
}

/** The room card: the course + grade title, and how many of its published
 *  lessons the teacher has unlocked (what the room opened, not what children
 *  finished; unlocks from another curriculum are not counted). */
export function curriculumSummary(curriculumId: string | null | undefined, unlocked: string[] | undefined): { title: string; total: number; unlocked: number } | null {
  const cur = curriculumId ? getCurriculum(curriculumId) : undefined;
  if (!cur || cur.audience !== "paid") return null;
  const lessons = cur.moduleIds.flatMap((id) => getModule(id)?.lessonIds ?? []).filter(isPublished);
  const opened = new Set((unlocked ?? []).map(canonicalId));
  return { title: cur.title, total: lessons.length, unlocked: lessons.filter((id) => opened.has(id)).length };
}

/** Does a grade fall inside a band ("K-2", "3-5", "3")? */
function bandIncludes(band: string, grade: number): boolean {
  const parts = band.split("-").map((p) => p.trim());
  const parse = (s: string) => (s.toUpperCase() === "K" ? 0 : Number(s));
  const lo = parse(parts[0]);
  const hi = parts.length > 1 ? parse(parts[parts.length - 1]) : lo;
  return !Number.isNaN(lo) && !Number.isNaN(hi) && grade >= lo && grade <= hi;
}

/** A child's recorded grade is outside the room's band: worth telling the
 *  teacher, never a reason to show the child another curriculum. */
export function gradeOutsideCurriculum(grade: number | null | undefined, curriculumId: string | null | undefined): boolean {
  const cur = curriculumId ? getCurriculum(curriculumId) : undefined;
  return grade != null && !!cur && !bandIncludes(cur.gradeBand, grade);
}

/** The paid curriculum a child's Home lists: the ROOM's. A session saved
 *  before the server sent it (no curriculumId) keeps the old grade rule until
 *  Home's next /play/hello refresh fills it in. */
export function paidHomeCurriculum(curriculumId: string | null | undefined, grade: number | null): Curriculum | undefined {
  const paid = getCurricula().filter((c) => c.audience === "paid");
  const room = curriculumId ? paid.find((c) => c.id === curriculumId) : undefined;
  if (room) return room;
  const band = gradeToBand(grade);
  const byGrade = band == null ? undefined : paid.find((c) => c.gradeBand === band);
  if (!byGrade && grade == null) return paid[0];
  return byGrade;
}
