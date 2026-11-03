// A paid student's Home: what their OWN classroom gives them.
//
// The Home page used to hide every paid lesson (a kill switch from 2026-08-15,
// when paid students were five test rows), so a paid child landed on fifteen
// demo projects and never saw the lesson their teacher opened.
//
// The product rule (Suneet, 2026-11-03): a classroom is not bound to one module.
// Every published paid module for the classroom's course and grade is available,
// and the teacher may move between them; but every LESSON is locked to the
// students until the teacher unlocks it for that classroom. So:
//   • a child can ENTER only an unlocked lesson (the server refuses every save on
//     any other: play.routes.ts lessonLocked). Unlocks are one-way, so a lesson
//     from an earlier module stays here after a switch, with its progress;
//   • a child can SEE the classroom's available modules as an outline, every
//     lesson in them marked open or locked, never entered from here when locked.
//
// The session contract (G6-8, play/hello): `curriculumId` is the room's course
// + grade, decided by the server from classes.module_id, a FIXED anchor
// (api/_utils/lessonPolicy.ts roomCurriculum). Choosing another module in the
// teacher's picker moves the ACTIVE lesson (`projectId`) and unlocks, never the
// anchor. So the module the class is "on" is the cohort module holding the
// active lesson; it decides the ORDER only and never hides anything.
import {
  canonicalId,
  getCurriculum,
  getLesson,
  getModules,
  isPaidContent,
  isStudentVisible,
  type Curriculum,
  type Lesson,
  type Module,
} from "./catalog";

export type ClassLesson = { lesson: Lesson; gradeBand: string; course: string };
export type OutlineModule = { module: Module; current: boolean; lessons: { lesson: Lesson; open: boolean }[] };
type Status = "new" | "in-progress" | "done";
type ClassStudent = { curriculumId?: string | null; projectId?: string | null; unlocked?: readonly string[] | null };

const paidCurriculaOf = (lesson: Lesson | undefined): Set<string> =>
  new Set((lesson?.memberships ?? []).filter((m) => m.audience === "paid").map((m) => m.curriculum));

/** The classroom's cohort (one paid curriculum = one course + grade band): the
 *  server's `curriculumId` for the room. Only a session without one (saved by
 *  an older build, or a room the server cannot place) falls back, stopping at
 *  the first that names exactly one paid curriculum: the active lesson
 *  (`projectId`), then the unlocked lessons together. Anything ambiguous or
 *  empty is unknown (null): no outline, never another course or grade's. */
export function classCohort(student: ClassStudent): Curriculum | null {
  const one = (ids: Set<string>) => (ids.size === 1 ? (getCurriculum([...ids][0]) ?? null) : null);
  if (student.curriculumId) {
    const c = getCurriculum(student.curriculumId);
    if (c?.audience === "paid") return c;
  }
  const fromActive = one(paidCurriculaOf(student.projectId ? getLesson(student.projectId) : undefined));
  if (fromActive) return fromActive;
  const all = new Set<string>();
  for (const id of student.unlocked ?? []) for (const c of paidCurriculaOf(getLesson(id))) all.add(c);
  return one(all);
}

/** The cohort module the class is on: the one holding the active lesson.
 *  Ordering only. */
function currentModuleId(student: ClassStudent, mods: Module[]): string | null {
  const active = student.projectId ? canonicalId(student.projectId) : null;
  return (active ? mods.find((m) => m.lessonIds.map(canonicalId).includes(active))?.id : undefined) ?? null;
}

/** The cohort's modules in catalog order, the module the class is on first. */
function cohortModules(student: ClassStudent, cohort: Curriculum | null): { mods: Module[]; current: string | null } {
  if (!cohort) return { mods: [], current: null };
  const mods = getModules(cohort.id);
  const current = currentModuleId(student, mods);
  const i = mods.findIndex((m) => m.id === current);
  return { mods: i > 0 ? [mods[i], ...mods.slice(0, i), ...mods.slice(i + 1)] : mods, current };
}

/** May a PAID child open this lesson at all? Only paid content their room has
 *  unlocked: the same rule the server applies to every save (play.routes.ts
 *  lessonLocked), so the app never lets a paid child into a lesson whose work
 *  would be refused. A demo-only lesson is a no: a typed demo URL used to open,
 *  charge credits for a non-K-2 demo (unlockToll.ts), then lose every save
 *  (H-02). Publication is checked separately (isStudentVisible). Keeping a
 *  converted learner's OWN earlier demo grant needs that grant to exist first. */
export function paidMayEnter(projectId: string, unlocked: readonly string[] | null | undefined): boolean {
  const id = canonicalId(projectId);
  return isPaidContent(id) && (unlocked ?? []).some((u) => canonicalId(u) === id);
}

/** Every lesson this child may ENTER: the room's unlocked, published, paid
 *  lessons, whichever module they came from. Ordered by the cohort's modules
 *  (current first), then any unlocked lesson outside the cohort, as unlocked. */
export function classLessons(student: ClassStudent): ClassLesson[] {
  const open = new Set((student.unlocked ?? []).map(canonicalId));
  const order = cohortModules(student, classCohort(student)).mods.flatMap((m) => m.lessonIds.map(canonicalId));
  const ids = [...order.filter((id) => open.has(id)), ...[...open].filter((id) => !order.includes(id))];
  const out: ClassLesson[] = [];
  const seen = new Set<string>();
  for (const id of ids) {
    const lesson = getLesson(id);
    if (!lesson || seen.has(lesson.id) || !isStudentVisible(lesson.id)) continue;
    const m = lesson.memberships.find((x) => x.audience === "paid");
    if (!m) continue;
    seen.add(lesson.id);
    out.push({ lesson, gradeBand: m.gradeBand, course: m.course });
  }
  return out;
}

/** The classroom's available modules, as an outline: every published lesson,
 *  open (unlocked) or locked. Empty when the cohort is unknown. */
export function classOutline(student: ClassStudent): OutlineModule[] {
  const open = new Set((student.unlocked ?? []).map(canonicalId));
  const { mods, current } = cohortModules(student, classCohort(student));
  return mods
    .map((module) => ({
      module,
      current: module.id === current,
      lessons: module.lessonIds
        .map((id) => getLesson(id))
        .filter((l): l is Lesson => Boolean(l) && isStudentVisible(l!.id))
        .map((lesson) => ({ lesson, open: open.has(lesson.id) })),
    }))
    .filter((m) => m.lessons.length > 0);
}

/** What the class hero offers: the class lesson the child is in the middle of
 *  (most recent first), else the first unlocked one not started yet. A finished
 *  class never leads, so a returning child is not sent on a victory lap. */
export function classHero(
  lessons: ClassLesson[],
  statusOf: (id: string) => Status,
  recency: (id: string) => number,
): { entry: ClassLesson; start: boolean } | undefined {
  const going = lessons
    .filter((l) => statusOf(l.lesson.id) === "in-progress")
    .sort((a, b) => recency(b.lesson.id) - recency(a.lesson.id))[0];
  if (going) return { entry: going, start: false };
  const next = lessons.find((l) => statusOf(l.lesson.id) === "new");
  return next ? { entry: next, start: true } : undefined;
}
