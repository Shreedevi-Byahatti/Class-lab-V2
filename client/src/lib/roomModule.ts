/**
 * Which module a classroom teaches (Suneet 2026-11-15: the room's lesson picker listed Coding Fundamentals in
 * every paid room, so a Teach the Machine teacher could not move her room past Lesson 1).
 *
 * In order: the module the room was assigned (the room detail sends it), else the module whose lesson list holds
 * the room's active lesson (the room list does not send the module), else the fallback. Older paid rooms predate
 * module_id and are all Coding Fundamentals, so that is the fallback.
 *
 * Pure (no import.meta.glob) so node tests can load it; callers pass lib/moduleManifests' MODULES.
 */
export type ModuleLike = { id: string; lessons: { projectId?: string }[] };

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
