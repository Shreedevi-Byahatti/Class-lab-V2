/**
 * Strict step order (project flag `strictOrder`, Teach the Machine first).
 *
 * The audit (M-03): the → arrow, the step list and the dots moved a child past
 * unfinished boards and unanswered quizzes, and the lesson then celebrated work
 * never done. With `strictOrder` a STUDENT can reach every step up to and
 * including the first one they have not finished, and nothing after it:
 *   - a board (any non-"teach" stage) is finished when won or completed;
 *   - a step with questions is finished when EVERY question has an answer
 *     (redesign Part A "Quick checks": all must be answered), or when the
 *     server already records it as completed;
 *   - other slides never block.
 * Teachers keep free browsing: they preview and teach from any step.
 *
 * One rule, used twice: ProjectWorkspacePage.selectTask refuses a move past
 * it, and the rail draws those steps locked.
 */
type TaskLike = { id: string; stageType?: string; theory?: { beats?: { options?: unknown[] }[] } };
export type Answered = (taskId: string, beatIndex: number) => boolean;

/** A board step: it has a stage the child must finish ("teach" is slides). */
export function isBoardStep(t: TaskLike): boolean {
  return !!t.stageType && t.stageType !== "teach";
}

/** Indices of the question beats in a step (a beat with answer options). */
export function questionBeats(t: TaskLike): number[] {
  return (t.theory?.beats ?? []).flatMap((b, i) => (Array.isArray(b.options) && b.options.length ? [i] : []));
}

export function stepFinished(t: TaskLike, done: ReadonlySet<string>, won: ReadonlySet<string>, answered?: Answered): boolean {
  // A completed step is finished on every device. Quiz answers live only in
  // this browser (quizProgress.ts), so a child on a new device, another
  // browser or cleared storage was stuck behind a quick check they had already
  // passed: Next and the rail silently did nothing (2026-11-02). Finishing a
  // strictOrder slide step already needed every answer (LabConceptsPanel
  // requireAllAnswers), and callers pass `done` revision-filtered
  // (currentlyComplete), so a re-written step still blocks until it is redone.
  if (done.has(t.id)) return true;
  if (isBoardStep(t)) return won.has(t.id);
  const qs = answered ? questionBeats(t) : [];
  return qs.every((i) => answered!(t.id, i));
}

/** Index of the furthest step the child may open. */
export function reachableIndex(tasks: TaskLike[], done: ReadonlySet<string>, won: ReadonlySet<string>, answered?: Answered): number {
  for (let i = 0; i < tasks.length; i++) {
    if (!stepFinished(tasks[i], done, won, answered)) return i;
  }
  return Math.max(0, tasks.length - 1);
}

export function canOpenStep(tasks: TaskLike[], targetId: string, done: ReadonlySet<string>, won: ReadonlySet<string>, answered?: Answered): boolean {
  const i = tasks.findIndex((t) => t.id === targetId);
  return i >= 0 && i <= reachableIndex(tasks, done, won, answered);
}
