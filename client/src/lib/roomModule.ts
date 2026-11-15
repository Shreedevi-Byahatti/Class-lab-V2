/**
 * Which module a classroom teaches (Suneet 2026-11-15: the room's lesson picker listed Coding Fundamentals in
 * every paid room, so a Teach the Machine teacher could not move the room past Lesson 1).
 *
 * In order: the module the room was assigned (the room detail sends it), else the module whose lesson list holds
 * the room's active lesson (the room list does not send the module), else nothing. Older paid rooms predate
 * module_id, but their Tiny lessons are still in Coding Fundamentals' list, so the second rule finds them. There is
 * no fallback module: a room whose lesson is in no module (one removed from the build) used to be labelled Coding
 * Fundamentals, which is wrong and, since 2026-11-15, unpublished. Callers say "no live lesson" instead.
 *
 * Pure (no import.meta.glob) so node tests can load it; callers pass lib/moduleManifests' MODULES.
 */
export type ModuleLike = { id: string; ageBand?: string; lessons: { projectId?: string; status?: string }[] };

export function pickRoomModule<M extends ModuleLike>(
  modules: Record<string, M>,
  moduleIds: string[] | undefined,
  projectId: string | undefined,
): M | undefined {
  const assigned = moduleIds?.map((id) => modules[id]).find(Boolean);
  if (assigned) return assigned;
  const holding = projectId ? Object.values(modules).find((m) => m.lessons.some((l) => l.projectId === projectId)) : undefined;
  return holding;
}

/**
 * The modules a classroom's teacher can pick from, the first level of the lesson picker (Suneet 2026-11-15: pick a
 * module, then its lesson; one live module means one row). A module is pickable when it is in the room's grade
 * group, is not unpublished, and has at least one open lesson a student can open. A room whose grade group can't be
 * told (its lesson is in no module, and it has no module_id) gets every live module instead of none, so its teacher
 * is never left with an empty picker and no way to start the class (pre-release review 2026-11-16).
 */
export function pickableModules<M extends ModuleLike>(
  modules: Record<string, M>,
  band: string | undefined,
  moduleLive: (id: string) => boolean,
  lessonLive: (projectId: string) => boolean,
): M[] {
  return Object.values(modules).filter(
    (m) =>
      (!band || m.ageBand === band) &&
      moduleLive(m.id) &&
      m.lessons.some((l) => l.status === "open" && !!l.projectId && lessonLive(l.projectId)),
  );
}
