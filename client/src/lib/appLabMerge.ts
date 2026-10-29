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
 *
 * `starsByTask` (mastery stars per won step) merges step by step too, keeping
 * the higher value from either side.
 */
import { bestStars } from "./lessonStars";

type AppLabEntry = {
  blocks?: unknown;
  blocksByTask?: Record<string, unknown>;
  solvedByTask?: Record<string, unknown>;
  starsByTask?: Record<string, number>;
} & Record<string, unknown>;

/** The per-step maps: merged step by step, never one whole map over the other
 *  (a level solved on another iPad must survive this browser's next save). */
const PER_STEP = ["blocksByTask", "solvedByTask"] as const;
export type AppLabMap = Record<string, AppLabEntry>;

/** Steps the server has as completed and this browser's copy does not: there the
 *  local copy is provably older (the step was finished elsewhere, or after the
 *  last local backup reached disk). */
export function serverAheadSteps(localDone: readonly string[] | undefined, serverDone: readonly string[] | undefined): Set<string> {
  const mine = new Set(localDone ?? []);
  return new Set((serverDone ?? []).filter((id) => !mine.has(id)));
}

export function mergeAppLabProjects<T extends AppLabMap>(
  local: T | undefined,
  server: T | undefined,
  /** Steps whose saved program comes from the server even when local has one
   *  (serverAheadSteps). A stale local copy otherwise put an empty canvas back
   *  over a solved level's program, and the next save erased it on the server
   *  too (QA1-02: the Robo loop level froze as "0 blocks"). */
  serverAhead: ReadonlySet<string> = new Set(),
): T {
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
    for (const key of PER_STEP) {
      const t = theirs[key];
      const m = mine[key];
      if (!t && !m) continue;
      const byTask: Record<string, unknown> = { ...(t ?? {}), ...(m ?? {}) };
      for (const step of serverAhead) {
        if (t && step in t) byTask[step] = t[step];
      }
      merged[key] = byTask;
    }
    // Mastery stars (lib/lessonStars): per step, the BEST run on any device.
    // Stars only ever go up, so neither copy is "older" here.
    if (theirs.starsByTask || mine.starsByTask) {
      const best: Record<string, number> = { ...(theirs.starsByTask ?? {}) };
      for (const [step, s] of Object.entries(mine.starsByTask ?? {})) {
        best[step] = bestStars(best[step], s);
      }
      merged.starsByTask = best;
    }
    out[id] = merged;
  }
  return out as T;
}
