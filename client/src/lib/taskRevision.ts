/**
 * Historical credit vs current validity.
 *
 * `completedTaskIds` is a record of what a child once finished (and pays XP
 * once, via xpAwardedTaskIds). When a step's content changes under the same
 * id, that record must stay, but it must not certify work the child never saw
 * (review of 998bc29e: the rewritten big-check inherited old completions).
 * A task with a `revision` counts as complete NOW only if it was completed at
 * that revision.
 */
export type RevisedTask = { id: string; revision?: string };

export function currentlyComplete(
  completedIds: readonly string[] | undefined,
  revisions: Readonly<Record<string, string>> | undefined,
  tasks: readonly RevisedTask[],
): Set<string> {
  const byId = new Map(tasks.map((t) => [t.id, t.revision]));
  const out = new Set<string>();
  for (const id of completedIds ?? []) {
    const want = byId.get(id);
    if (!want || revisions?.[id] === want) out.add(id);
  }
  return out;
}

/** Merge two devices' revision records: per step, the later revision string
 *  wins (revisions are dated, "hatch-2026-10"), so a stale copy never
 *  downgrades a step the child re-did at the new revision. */
export function mergeTaskRevisions(
  a: Readonly<Record<string, string>> | undefined,
  b: Readonly<Record<string, string>> | undefined,
): Record<string, string> | undefined {
  if (!a && !b) return undefined;
  const out: Record<string, string> = { ...(a ?? {}) };
  for (const [k, v] of Object.entries(b ?? {})) if (!out[k] || v > out[k]) out[k] = v;
  return out;
}

/** projectId → taskId → revision, for the lessons this tab has loaded. The
 *  store's markTaskComplete reads it, so EVERY completion path (there are
 *  more than a dozen in the workspace) records the revision without each one
 *  having to remember to. */
const registry = new Map<string, Map<string, string>>();
export function registerLessonRevisions(projectId: string, tasks: readonly RevisedTask[]): void {
  registry.set(projectId, new Map(tasks.filter((t) => t.revision).map((t) => [t.id, t.revision!])));
}
export function taskRevisionOf(projectId: string, taskId: string): string | undefined {
  return registry.get(projectId)?.get(taskId);
}
