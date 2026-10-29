/**
 * How a project's App Lab state (the child's block canvas) is merged when
 * loadProject() pulls the server copy in. Pure, so it runs headless under
 * `node --import tsx --test` (see appLabMerge.test.ts).
 *
 * Local still wins (it may hold an in-flight edit the debounced save has not
 * sent yet), but per project and per field, not as one whole map. The old
 * `local ?? server` let newProject()'s empty `{}` placeholder (left by
 * ensureProject() on a browser with no local copy of the lesson) beat the
 * server's saved blocks, so a reload showed the bare 3-hat seed and Check
 * failed on a step the child had already built (Planner step 5, QA 2026-10-29).
 */
type AppLabEntry = { blocks?: unknown; blocksByTask?: Record<string, unknown> } & Record<string, unknown>;
export type AppLabMap = Record<string, AppLabEntry>;

export function mergeAppLabProjects<T extends AppLabMap>(local: T | undefined, server: T | undefined): T {
  const out: AppLabMap = { ...(server ?? {}) };
  for (const [id, mine] of Object.entries(local ?? {})) {
    const theirs = out[id];
    if (!theirs || !mine) {
      out[id] = mine ?? theirs;
      continue;
    }
    // Local fields win only when they hold a value; an absent/undefined local
    // field (e.g. no blocks yet) falls through to the server's.
    const definedMine = Object.fromEntries(Object.entries(mine).filter(([, v]) => v !== undefined));
    const merged: AppLabEntry = { ...theirs, ...definedMine };
    if (theirs.blocksByTask || mine.blocksByTask) {
      merged.blocksByTask = { ...(theirs.blocksByTask ?? {}), ...(mine.blocksByTask ?? {}) };
    }
    out[id] = merged;
  }
  return out as T;
}
