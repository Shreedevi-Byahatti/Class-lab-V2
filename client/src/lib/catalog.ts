// The catalog accessor — THE frozen seam (ADR-002). Everything that needs the
// course › curriculum › module › lesson taxonomy reads it HERE, never from the
// generated artifact or the project JSONs directly. Getters run over a swappable
// snapshot, so the seam can go async / DB-overlay later WITHOUT a signature change.
//
// Import-rule (enforced by scripts/gen-catalog.mjs): `catalog.generated.json` may be
// imported ONLY by this file. Everything else calls these getters.
//
// Terminology (B3, docs/platform-foundations/B3-taxonomy.md):
//   course      — subject/discipline; the TEACHER entitlement unit (`coding`, `math`)
//   curriculum  — a grade-band program, demo | paid; the STUDENT mapping layer
//   module      — an ordered group of lessons inside a curriculum
//   lesson      — one playable project (id == the project JSON filename)
import catalog from "../data/catalog.generated.json";

export type Audience = "demo" | "paid";

export interface Course { id: string; title: string; curriculumIds: string[]; }
export interface Curriculum { id: string; course: string; gradeBand: string; audience: Audience; title: string; moduleIds: string[]; }
export interface Module { id: string; curriculum: string; course: string; gradeBand: string; audience: Audience; title: string; lessonIds: string[]; }
export interface Membership { course: string; curriculum: string; module: string; audience: Audience; gradeBand: string; order: number; }
export interface Lesson {
  id: string; title: string; subtitle: string | null; ageBand: string | null;
  estimatedMinutes: number | null; thumbnail: string | null; stage: string | null;
  sidebarMode: string | null; status: string; taskCount: number; concepts: string[]; memberships: Membership[];
}
export interface ConceptRef { title: string; category: string; level: string; }
export interface Catalog {
  version: number; courses: Course[]; curricula: Curriculum[]; modules: Module[];
  lessons: Lesson[]; conceptsUsed: Record<string, ConceptRef>;
}

// ── Slug aliases (ADR-001). The alias table lives in the accessor, not scattered;
//    it mirrors the server's api/_utils/projectAlias.ts (P4 will make the server delegate here).
const SLUG_ALIASES: Record<string, string> = {
  "robo-big-day-out-v2": "robo-big-day-out",
};
export const canonicalId = (id: string): string => SLUG_ALIASES[id] ?? id;

// ── Swappable snapshot: sync today; an overlay/DB-backed snapshot can replace it
//    later (publish/unpublish without deploy, per-org visibility) with no API change.
let snapshot: Catalog = catalog as unknown as Catalog;
let courseById = new Map<string, Course>();
let currById = new Map<string, Curriculum>();
let modById = new Map<string, Module>();
let lessonById = new Map<string, Lesson>();
function reindex(): void {
  courseById = new Map(snapshot.courses.map((c) => [c.id, c]));
  currById = new Map(snapshot.curricula.map((c) => [c.id, c]));
  modById = new Map(snapshot.modules.map((m) => [m.id, m]));
  lessonById = new Map(snapshot.lessons.map((l) => [l.id, l]));
}
reindex();
/** Swap the catalog snapshot (e.g. a DB overlay merged onto the base). Test/seam hook. */
export function setCatalogSnapshot(next: Catalog): void { snapshot = next; reindex(); }

// ── Courses / curricula / modules
export const getCourses = (): Course[] => snapshot.courses;
export const getCourse = (id: string): Course | undefined => courseById.get(id);
export const getCurricula = (filter: { course?: string } = {}): Curriculum[] =>
  snapshot.curricula.filter((c) => !filter.course || c.course === filter.course);
export const getCurriculum = (id: string): Curriculum | undefined => currById.get(id);
export const getModules = (curriculumId?: string): Module[] =>
  snapshot.modules.filter((m) => !curriculumId || m.curriculum === curriculumId);
export const getModule = (id: string): Module | undefined => modById.get(id);

// ── Lessons
export const getLesson = (id: string): Lesson | undefined => lessonById.get(canonicalId(id));
export const listLessons = (): Lesson[] => snapshot.lessons;

export interface LessonFilter { course?: string; curriculum?: string; module?: string; audience?: Audience; gradeBand?: string; }
/** Lessons matching ANY membership that satisfies every provided filter key. */
export function lessonsFor(filter: LessonFilter = {}): Lesson[] {
  return snapshot.lessons.filter((l) =>
    l.memberships.some((m) =>
      (!filter.course || m.course === filter.course) &&
      (!filter.curriculum || m.curriculum === filter.curriculum) &&
      (!filter.module || m.module === filter.module) &&
      (!filter.audience || m.audience === filter.audience) &&
      (!filter.gradeBand || m.gradeBand === filter.gradeBand),
    ),
  );
}

// ── Reverse lookups (memberships[0] = primary placement)
export const courseOf = (projectId: string): Course | undefined => {
  const m = getLesson(projectId)?.memberships[0];
  return m ? courseById.get(m.course) : undefined;
};
export const curriculumOf = (projectId: string): Curriculum | undefined => {
  const m = getLesson(projectId)?.memberships[0];
  return m ? currById.get(m.curriculum) : undefined;
};

// ── Concepts (lesson → concept ids; kills LandingPage's hardcoded CONCEPT_BY_PROJECT in P3)
export const conceptsOf = (projectId: string): string[] => getLesson(projectId)?.concepts ?? [];
export const getConcept = (conceptId: string): ConceptRef | undefined => snapshot.conceptsUsed[conceptId];

// ── Content-safety (P2.1): a lesson is student-visible ONLY when published.
//    teacher-preview / draft lessons (e.g. comic-origin — Grade 7-8 Python with
//    real AI spend) must never open for a student, by grid OR deep-link. Enforced
//    client-side (ProjectWorkspacePage gate) and server-side (play.routes backstop).
export const isStudentVisible = (projectId: string): boolean =>
  getLesson(projectId)?.status === "published";

/** A lesson that lives ONLY in paid curricula. Published, so a paid student
 *  reaches it through their own grade band on the landing page and through a
 *  teacher-unlocked room — and a DEMO student never reaches it, by grid or by
 *  deep link.
 *
 *  This replaces a hardcoded `projectId.startsWith("tiny-")` test in the
 *  workspace gate, which is the same class of one-project hardcoding CLAUDE.md
 *  §6 asks to unwind: every paid module added after Tiny (the doodle lessons,
 *  the blip lessons) was invisible to it. A lesson that ALSO sits in a demo
 *  curriculum (tiny-l1-signal does) is deliberately not paid-only here; the
 *  prefix clause still covers that case, so no shipped lesson changes hands. */
export const isPaidOnly = (projectId: string): boolean => {
  const m = getLesson(projectId)?.memberships;
  return !!m && m.length > 0 && m.every((x) => x.audience === "paid");
};
