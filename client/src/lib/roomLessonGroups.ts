/**
 * The teacher's lesson picker for a paid room, as data (SPEC §5 "The lesson
 * picker (WP3b)", contract §9.1). Pure: no store, no network, no
 * `import.meta.glob`, so it runs headless under `node --import tsx --test`.
 *
 * Which modules a room's picker shows: every module of every PAID curriculum
 * touched by any of
 *   - `room.modules` (the backend-assigned modules),
 *   - the paid module of each opened lesson (`room.unlocked`, plus the active
 *     `room.projectId`),
 *   - the grade band of each child on the roster.
 * A Grade 4 How AI Works room therefore lists How AI Works only; a room that
 * mixes Grade 4 and Grade 7 children lists the Grades 3-5 and 6-8 modules,
 * each group tagged with its band.
 *
 * Only a published lesson can be picked. A placeholder row (no lesson file
 * yet) or a teacher-preview lesson is listed but disabled, as
 * "not-for-students". Ids the catalog does not know are dropped silently.
 *
 * Relative imports only: this module is loaded by its test, which resolves no
 * vite alias.
 */
import { getCurricula, getCurriculum, getLesson, getModule, type Module } from "./catalog";
import type { ModuleManifest } from "./modules";
import codingFundamentals from "../data/modules/coding-fundamentals.json";
import teachTheMachine from "../data/modules/teach-the-machine.json";
import howAiWorks from "../data/modules/how-ai-works.json";
import buildAnAiAgent from "../data/modules/build-an-ai-agent.json";
import aiInsideYourProduct from "../data/modules/ai-inside-your-product.json";

export type RoomLessonGroup = {
  moduleId: string;
  title: string;
  /** The catalog band, e.g. "3-5". The picker renders it as "Grades 3-5". */
  gradeBand: string;
  lessons: {
    n: number;
    title: string;
    projectId: string | null;
    selectable: boolean;
    status: "active" | "opened" | "not-opened" | "not-for-students";
  }[];
};

/** Static, not globbed (see the header). A new paid module's manifest is added
 *  here too; until it is, its group falls back to the catalog's lesson list. */
const MANIFESTS: Record<string, ModuleManifest> = Object.fromEntries(
  ([codingFundamentals, teachTheMachine, howAiWorks, buildAnAiAgent, aiInsideYourProduct] as unknown as ModuleManifest[])
    .map((m) => [m.id, m]),
);

/** The lesson's paid module. Never `memberships[0]`: tiny-l1-signal's first
 *  membership is the demo coding-taster. Private on purpose; `lib/modules.ts`
 *  owns the shared `paidModuleOf` (§9.1), and this mirrors its rule. */
function paidModuleOfLesson(projectId: string): string | null {
  return getLesson(projectId)?.memberships.find((m) => m.audience === "paid")?.module ?? null;
}

/** The paid band a grade enrols into. Kindergarten and unknown grades have no
 *  paid band today, so they add no modules (the room's opened lessons still do).
 *  Private: `lib/grade.ts` `gradeToBand` is the shared mapping and still only
 *  knows "1-2" until D5 widens it. */
function paidBandOfGrade(grade: number | null): string | null {
  if (grade === null || !Number.isFinite(grade)) return null;
  if (grade >= 1 && grade <= 2) return "1-2";
  if (grade >= 3 && grade <= 5) return "3-5";
  if (grade >= 6 && grade <= 8) return "6-8";
  return null;
}

function paidModule(moduleId: string): Module | null {
  const m = getModule(moduleId);
  return m && m.audience === "paid" ? m : null;
}

/** "Can a child in this room be given this lesson?" Published in the catalog
 *  AND a paid member of this very module. */
function isSelectableIn(moduleId: string, projectId: string): boolean {
  const lesson = getLesson(projectId);
  if (!lesson || lesson.status !== "published") return false;
  return lesson.memberships.some((m) => m.audience === "paid" && m.module === moduleId);
}

export function roomLessonGroups(
  room: { projectId: string; unlocked: string[]; modules: string[] },
  grades: (number | null)[],
): RoomLessonGroup[] {
  const unlocked = new Set(room.unlocked);

  // 1. Which paid curricula does this room touch? The active lesson's first,
  //    so the teacher sees where the room is now at the top.
  const touched: string[] = [];
  const touch = (curriculumId: string | undefined) => {
    if (curriculumId && !touched.includes(curriculumId)) touched.push(curriculumId);
  };
  const touchModule = (moduleId: string | null) => {
    if (moduleId) touch(paidModule(moduleId)?.curriculum);
  };
  touchModule(paidModuleOfLesson(room.projectId));
  for (const id of room.unlocked) touchModule(paidModuleOfLesson(id));
  for (const id of room.modules) touchModule(id);
  const bands = new Set(grades.map(paidBandOfGrade).filter((b): b is string => b !== null));
  for (const c of getCurricula()) {
    if (c.audience === "paid" && bands.has(c.gradeBand)) touch(c.id);
  }

  // 2. Every module of each touched curriculum, in the curriculum's order.
  const groups: RoomLessonGroup[] = [];
  for (const curriculumId of touched) {
    const curriculum = getCurriculum(curriculumId);
    if (!curriculum || curriculum.audience !== "paid") continue;
    for (const moduleId of curriculum.moduleIds) {
      const mod = paidModule(moduleId);
      if (!mod) continue;
      groups.push(groupOf(mod, room.projectId, unlocked));
    }
  }
  return groups;
}

function groupOf(mod: Module, activeId: string, unlocked: Set<string>): RoomLessonGroup {
  const manifest = MANIFESTS[mod.id];
  const statusOf = (projectId: string | null, open: boolean): RoomLessonGroup["lessons"][number] => {
    const selectable = open && projectId !== null && isSelectableIn(mod.id, projectId);
    let status: RoomLessonGroup["lessons"][number]["status"];
    if (projectId !== null && projectId === activeId) status = "active";
    else if (!selectable) status = "not-for-students";
    else if (unlocked.has(projectId!)) status = "opened";
    else status = "not-opened";
    return { n: 0, title: "", projectId, selectable, status };
  };

  // The manifest is what the module promises, placeholders included; the
  // catalog is what exists. Rows come from the manifest, then any catalog
  // lesson the manifest does not mention (none today) is appended.
  const lessons: RoomLessonGroup["lessons"] = [];
  const seen = new Set<string>();
  for (const row of manifest?.lessons ?? []) {
    const projectId = row.projectId ?? null;
    if (projectId) seen.add(projectId);
    lessons.push({ ...statusOf(projectId, row.status === "open"), n: row.n, title: row.title });
  }
  for (const projectId of mod.lessonIds) {
    if (seen.has(projectId)) continue;
    lessons.push({
      ...statusOf(projectId, true),
      n: lessons.length + 1,
      title: getLesson(projectId)?.title ?? projectId,
    });
  }

  return { moduleId: mod.id, title: manifest?.title ?? mod.title, gradeBand: mod.gradeBand, lessons };
}
