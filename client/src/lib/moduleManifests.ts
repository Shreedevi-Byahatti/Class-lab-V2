import { getLesson } from "@/lib/catalog";

/** A module manifest in data/modules: the ordered lesson list a module page
 *  shows. "open" lessons point at a project JSON; placeholders carry metadata
 *  only (the real lesson content lands later). */
export type ModuleLesson = {
  n: number;
  title: string;
  concept: string;
  summary: string;
  objectives: string[];
  status: string; // "open" | "placeholder"
  projectId?: string;
};
export type ModuleData = {
  id: string;
  title: string;
  subtitle: string;
  ageBand: string;
  courseTitle: string;
  curriculumTitle: string;
  world: string;
  hero: string;
  emoji: string;
  estimatedWeeks: number;
  lessons: ModuleLesson[];
};

/** Every module manifest in data/modules, keyed by its own id.
 *
 *  This was three hand-written imports and a hand-written map. A module added
 *  to the catalogue but not to that map still rendered its card on /projects
 *  and then bounced to /projects when tapped, because `MODULES[id]` was
 *  undefined and the guard reads that as "no such module". The failure is
 *  silent: no error, no 404, just a redirect that looks like a dead tile.
 *  build-an-ai-agent shipped to staging that way.
 *
 *  A glob removes the step you can forget. Dropping a manifest in the folder
 *  is now the whole job. */
export const MODULES: Record<string, ModuleData> = Object.fromEntries(
  Object.values(
    import.meta.glob<{ default: ModuleData }>("../data/modules/*.json", { eager: true }),
  ).map((m) => [m.default.id, m.default]),
);

/** Ready vs total, as the module page counts them: a lesson is ready when it
 *  is "open" AND has a catalog lesson behind it. The Projects shelf used to
 *  count the catalog's module membership instead, which still holds retired
 *  lessons (Teach the Machine read "15 lessons" beside a 10-lesson page). */
export function moduleCounts(id: string): { ready: number; total: number } | null {
  const mod = MODULES[id];
  if (!mod) return null;
  const ready = mod.lessons.filter((l) => l.status === "open" && l.projectId && getLesson(l.projectId)).length;
  return { ready, total: mod.lessons.length };
}
