/**
 * Strict step order (project flag `strictOrder`, Teach the Machine first).
 *
 * The audit (M-03): the → arrow, the step list and the dots moved a child past
 * unfinished boards, and the lesson then celebrated work never done. With
 * `strictOrder` a STUDENT can reach every step up to and including the first
 * board they have not finished; nothing after it. Teach steps (slides) never
 * block. Teachers keep free browsing: they preview and teach from any step.
 *
 * One rule, used twice: ProjectWorkspacePage.selectTask refuses a move past
 * it, and the rail draws those steps locked.
 */
type TaskLike = { id: string; stageType?: string };

/** A board step: it has a stage the child must finish ("teach" is slides). */
export function isBoardStep(t: TaskLike): boolean {
  return !!t.stageType && t.stageType !== "teach";
}

/** Index of the furthest step the child may open. */
export function reachableIndex(tasks: TaskLike[], done: ReadonlySet<string>, won: ReadonlySet<string>): number {
  for (let i = 0; i < tasks.length; i++) {
    const t = tasks[i];
    if (isBoardStep(t) && !done.has(t.id) && !won.has(t.id)) return i;
  }
  return Math.max(0, tasks.length - 1);
}

export function canOpenStep(tasks: TaskLike[], targetId: string, done: ReadonlySet<string>, won: ReadonlySet<string>): boolean {
  const i = tasks.findIndex((t) => t.id === targetId);
  return i >= 0 && i <= reachableIndex(tasks, done, won);
}
