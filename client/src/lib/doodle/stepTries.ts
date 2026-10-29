/**
 * Which saved tries a step shows. A step's tries were made on the AI the child
 * had THEN; a later lesson can teach a new one (Lesson 5, Lesson 9), and a
 * board that only read the current AI would show an empty notebook or guide
 * when the child comes back. So:
 *
 *   - with `need` (a board that is done at N tries): the current AI's tries if
 *     they are enough, else the newest complete set on any AI, else the
 *     current AI's (so new tries are counted where they are recorded);
 *   - without `need` (a page that reads them): the newest AI's tries.
 */
import type { Trial } from "./types";

export function stepTries(trialsByModel: ReadonlyMap<string, Trial[]>, currentModelId: string | undefined, lessonId: string, tasks: string[], need?: number): Trial[] {
  const pick = (id: string) => (trialsByModel.get(id) ?? []).filter((t) => t.lessonId === lessonId && tasks.includes(t.taskId ?? "")).sort((a, b) => a.at - b.at);
  const last = (ts: Trial[]) => ts[ts.length - 1].at;
  const sets = [...trialsByModel.keys()].map(pick).filter((ts) => ts.length > 0).sort((a, b) => last(b) - last(a));
  if (need === undefined) return sets[0] ?? [];
  const current = currentModelId ? pick(currentModelId) : [];
  if (current.length >= need) return current;
  return sets.find((ts) => ts.length >= need) ?? current;
}
