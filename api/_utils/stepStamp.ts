// Which step a saved block canvas belongs to (student_progress.blocks_by_task,
// the teacher's per-step review). A save that only MOVED the child to another
// step still carries the canvas they left; stamping it under the live step
// copied that program onto every step passed and overwrote real work
// (G1-5 stress test, 2026-10-29).

export type StampInput = {
  /** the row as stored before this save (null: first save) */
  existing: { blocks_by_task?: unknown; blocks_json?: unknown; current_task_id?: string | null } | null;
  blocks: unknown;
  /** the step the app says this canvas belongs to (per-step canvases) */
  ownStep: string | null;
  currentTaskId: string | null;
};

/** The step to stamp `blocks` under, or null to leave the map as it is.
 *  - Per-step canvases: exactly the step the app names.
 *  - One shared canvas (older lessons): the live step, only when the blocks
 *    changed while the child stayed on it, or the step has nothing yet. */
export function stepToStamp({ existing, blocks, ownStep, currentTaskId }: StampInput): string | null {
  if (blocks == null) return null;
  if (ownStep) return ownStep;
  if (!currentTaskId) return null;
  const prevMap = (existing?.blocks_by_task as Record<string, unknown> | null | undefined) ?? {};
  const changed = !existing || JSON.stringify(existing.blocks_json ?? null) !== JSON.stringify(blocks);
  const stayed = existing?.current_task_id === currentTaskId;
  return changed && (stayed || prevMap[currentTaskId] == null) ? currentTaskId : null;
}

/** The app's own step name for its canvas, if it sent a sane one. */
export function ownStepOf(appLab: unknown): string | null {
  const v = (appLab as { blocksTaskId?: unknown } | null)?.blocksTaskId;
  return typeof v === "string" && v.length > 0 && v.length <= 120 ? v : null;
}
