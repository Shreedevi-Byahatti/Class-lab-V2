/**
 * Which module a classroom teaches (Suneet 2026-11-15: the room's lesson picker listed Coding Fundamentals in
 * every paid room, so a Teach the Machine teacher could not move the room past Lesson 1).
 *
 * In order: the module the room was assigned (the room detail sends it), else the module whose lesson list holds
 * the room's active lesson (the room list does not send the module), else the fallback. Older paid rooms predate
 * module_id and are all Coding Fundamentals, so that is the fallback.
 *
 * Pure (no import.meta.glob) so node tests can load it; callers pass lib/moduleManifests' MODULES.
 */
export type ModuleLike = { id: string; ageBand?: string; lessons: { projectId?: string; status?: string }[] };

export const FALLBACK_MODULE_ID = "coding-fundamentals";

export function pickRoomModule<M extends ModuleLike>(
  modules: Record<string, M>,
  moduleIds: string[] | undefined,
  projectId: string | undefined,
): M | undefined {
  const assigned = moduleIds?.map((id) => modules[id]).find(Boolean);
  if (assigned) return assigned;
  const holding = projectId ? Object.values(modules).find((m) => m.lessons.some((l) => l.projectId === projectId)) : undefined;
  return holding ?? modules[FALLBACK_MODULE_ID];
}

/**
 * The modules a classroom's teacher can pick from, the first level of the lesson picker (Suneet 2026-11-15: pick a
 * module, then its lesson; one live module means one row). A module is pickable when it is in the room's grade
 * group, is not unpublished, and has at least one open lesson a student can open.
 */
export function pickableModules<M extends ModuleLike>(
  modules: Record<string, M>,
  band: string | undefined,
  moduleLive: (id: string) => boolean,
  lessonLive: (projectId: string) => boolean,
): M[] {
  if (!band) return [];
  return Object.values(modules).filter(
    (m) =>
      m.ageBand === band &&
      moduleLive(m.id) &&
      m.lessons.some((l) => l.status === "open" && !!l.projectId && lessonLive(l.projectId)),
  );
}
