/**
 * Merge a student's SERVER progress blob into this device's LOCAL copy of the
 * same lesson. Lifted verbatim out of store.ts loadProject (student branch) so
 * it can be exercised headless (studentSync.test.ts drives two devices through
 * it), with three monotonic fields added for PR-R0:
 *
 *   - completedAt: a completion on EITHER side survives. `...serverState` used
 *     to take the server's value whole, so a lesson completed on this device
 *     whose save had not landed yet was un-completed by the next read. A read
 *     now also happens mid-session (failed-read recovery, and the 409
 *     reconcile when another device saved first), so this matters.
 *   - wonTaskIds / xpAwardedTaskIds: unioned like completedTaskIds, so a step
 *     won (or paid out) on one device is not forgotten by the other.
 *
 * Every other rule is unchanged: completedTaskIds unioned, per-key maps with
 * local winning, totalElapsedMs = max, scalars such as currentTaskId from the
 * server. No heavy imports (no DOM, no Blockly, no store runtime).
 */
import type { ProjectStateLocal } from "../store";
import { mergeStoredHashes, reconcileOutputHashes } from "./runOutputs";
import { mergeLatest } from "./teacherTrace";
import { mergeAppLabProjects } from "./appLabMerge";
import { mergeBlipCardSlots, mergeTrainerSlots, type BlipSlots } from "./blipCarry";
import { mergeDoodleLedger } from "./doodle/merge";
import { mergeHatchLedger } from "./hatch/merge";
import { mergeTaskRevisions } from "./taskRevision";

export function mergeStudentServerState(
  local: ProjectStateLocal | undefined,
  fresh: ProjectStateLocal,
  serverState: Partial<ProjectStateLocal>,
  projectId: string,
  assets: Record<string, { filename: string } | undefined>,
): ProjectStateLocal {
  const union = <T,>(a: T[] = [], b: T[] = []): T[] => Array.from(new Set([...a, ...b]));
  return {
    ...(local ?? fresh),
    ...serverState,
    projectId,
    completedTaskIds: union(local?.completedTaskIds, serverState.completedTaskIds),
    // R0: monotonic, so neither device's progress is dropped by the other's read.
    wonTaskIds: union(local?.wonTaskIds, serverState.wonTaskIds),
    xpAwardedTaskIds: union(local?.xpAwardedTaskIds, serverState.xpAwardedTaskIds),
    completedAt: serverState.completedAt ?? local?.completedAt ?? null,
    codeBuffers: { ...(serverState.codeBuffers ?? {}), ...(local?.codeBuffers ?? {}) },
    taskTimings: { ...(serverState.taskTimings ?? {}), ...(local?.taskTimings ?? {}) },
    notesPerTask: { ...(serverState.notesPerTask ?? {}), ...(local?.notesPerTask ?? {}) },
    codeRuns: mergeLatest(serverState.codeRuns, local?.codeRuns),
    boardRecords: mergeLatest(serverState.boardRecords, local?.boardRecords),
    characterSheet: { ...(serverState.characterSheet ?? {}), ...(local?.characterSheet ?? {}) },
    // AI-picture decisions: local wins per key (see the sandbox merge).
    acceptedArt: { ...(serverState.acceptedArt ?? {}), ...(local?.acceptedArt ?? {}) },
    artDecisions: { ...(serverState.artDecisions ?? {}), ...(local?.artDecisions ?? {}) },
    artRequests: { ...(serverState.artRequests ?? {}), ...(local?.artRequests ?? {}) },
    aiStudioDrawings: mergeBlipCardSlots(serverState.aiStudioDrawings, local?.aiStudioDrawings),
    // Module 7's trainer slots (lib/blipCarry mergeTrainerSlots).
    ...mergeTrainerSlots(serverState as BlipSlots, local as BlipSlots | undefined),
    doodle: mergeDoodleLedger(serverState.doodle, local?.doodle, projectId),
    hatch: mergeHatchLedger(serverState.hatch, local?.hatch, projectId),
    taskRevisions: mergeTaskRevisions(serverState.taskRevisions, local?.taskRevisions),
    // `...serverState` above would take the server's map whole,
    // resurrecting evidence a local deletion or failed save had
    // invalidated. Absence of a local key is treated as
    // invalidation on any device that has state for this project.
    outputHashes: reconcileOutputHashes(
      mergeStoredHashes(local?.outputHashes, serverState.outputHashes, !!local),
      union(local?.outputIds, serverState.outputIds),
      assets,
    ),
    totalElapsedMs: Math.max(local?.totalElapsedMs ?? 0, serverState.totalElapsedMs ?? 0),
    appLabProjects: mergeAppLabProjects(local?.appLabProjects, serverState.appLabProjects),
  };
}
