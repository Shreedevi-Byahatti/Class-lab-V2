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
 * Fix round 1 (critic C1/C1b): the lists a child adds to while cloud saves are
 * paused are no longer taken whole from the server. They are combined, the way
 * the sandbox merge in store.ts already does:
 *   - assetIds, outputIds, checkpointsSeen: unions (assetIds is how a reload
 *     restores the child's AI pictures and uploads, playLibraryRestore);
 *   - whiteboardSnapshots: deduplicated by url (lib/whiteboardSnapshots);
 *   - taskAttempts: the larger count per step.
 * And when the read is a MID-SESSION reconcile (studentSaves.readStarted
 * says so: after a failed read, a failed save or a 409 in this tab, AND this
 * tab either once had an authoritative copy or the child picked the step
 * here), the device in the child's hands owns its position: currentTaskId
 * stays local. On an ordinary page-load read the server's step wins, as
 * before R0, so a stale device catches up with the newer one.
 *
 * Fix round 2 (critic CRIT-A/B): chat is never replaced by either side.
 * chatMessages is a union keyed on (ts, role, content), sorted by ts, on
 * every read. An empty local placeholder ([] from ensureProject) used to
 * replace the server's chat on a mid-session read and that blob was PUT.
 * A deliberate clear (clearChat, resetProject) records chatClearedAt, and
 * messages at or before the later of the two sides' clear time are dropped,
 * so the union does not bring a cleared chat back. introSeen is an OR on
 * every read (once dismissed, it stays dismissed).
 *
 * Fix round 3 (critic X4, chat clock):
 *   - every list/count combiner here is null-safe (a server blob holding
 *     `taskAttempts: null` or `checkpointsSeen: null` used to throw, which
 *     left the read stuck); runStudentRead also catches a merge that throws;
 *   - `chatClearedAt` is capped at `opts.serverTime`, the server-clock time
 *     of the row this read returned (its updated_at). A clear cannot have
 *     happened after the write that carried it, so a device whose clock runs
 *     ahead can no longer erase other devices' newer messages until real
 *     time catches up. The store also caps its own value at the ACK time of
 *     the PUT that carried it (clampClearToServer), so the skewed value is
 *     not re-asserted by the next max().
 *
 * Every other rule is unchanged: completedTaskIds unioned, per-key maps with
 * local winning, totalElapsedMs = max. No heavy imports (no DOM, no Blockly,
 * no store runtime).
 */
import type { ProjectStateLocal } from "../store";
import { mergeStoredHashes, reconcileOutputHashes } from "./runOutputs";
import { mergeLatest } from "./teacherTrace";
import { mergeAppLabProjects } from "./appLabMerge";
import { mergeBlipCardSlots, mergeTrainerSlots, type BlipSlots } from "./blipCarry";
import { mergeDoodleLedger } from "./doodle/merge";
import { mergeHatchLedger } from "./hatch/merge";
import { mergeTaskRevisions } from "./taskRevision";
import { mergeSnapshots } from "./whiteboardSnapshots";

export type StudentMergeOptions = {
  /** true when this read reconciles a session already in progress in this tab
   *  (studentSaves.readStarted says so): local keeps its position. */
  midSession?: boolean;
  /** ms, server clock: the updated_at of the row this read returned. The
   *  merged chatClearedAt is capped at it (fix round 3). */
  serverTime?: number | null;
};

type ChatLike = { role?: unknown; content?: unknown; ts?: unknown };

function chatKey(m: ChatLike): string {
  return typeof m.content === "string" ? `${String(m.ts)}|${String(m.role)}|${m.content}` : JSON.stringify(m);
}

/** Union of both sides' chat, no duplicates, oldest first; drops what a
 *  deliberate clear on either side removed. Exported for the tests. */
export function mergeChat<T extends ChatLike>(
  local: T[] | undefined,
  server: T[] | undefined,
  clearedAt: number | null | undefined,
): T[] {
  const seen = new Set<string>();
  const out: T[] = [];
  for (const m of [...asList<T>(local), ...asList<T>(server)]) {
    if (!m || typeof m !== "object") continue;
    if (typeof clearedAt === "number" && typeof m.ts === "number" && m.ts <= clearedAt) continue;
    const k = chatKey(m);
    if (seen.has(k)) continue;
    seen.add(k);
    out.push(m);
  }
  // Array.prototype.sort is stable, so equal or missing timestamps keep their order.
  if (out.every((m) => typeof m.ts === "number")) out.sort((a, b) => (a.ts as number) - (b.ts as number));
  return out;
}

/** A list, or [] for null / undefined / anything that is not an array (a
 *  malformed server blob must not throw the merge, fix round 3 X4). */
function asList<T>(x: T[] | null | undefined | unknown): T[] {
  return Array.isArray(x) ? (x as T[]) : [];
}
function asMap(x: unknown): Record<string, unknown> {
  return x && typeof x === "object" && !Array.isArray(x) ? (x as Record<string, unknown>) : {};
}

const laterClear = (a: unknown, b: unknown): number | null => {
  const xs = [a, b].filter((x): x is number => typeof x === "number" && Number.isFinite(x));
  return xs.length ? Math.max(...xs) : null;
};

/** Cap a chat-clear time at a server-clock time (ms) known to be at or after
 *  the write that carried the clear: a read row's updated_at, or the ACK of
 *  the PUT that sent it. Returns the value unchanged when either is unknown.
 *  Exported for the store's ACK glue and the tests. */
export function clampClearToServer(clearedAt: number | null | undefined, serverTime: number | string | null | undefined): number | null {
  if (typeof clearedAt !== "number" || !Number.isFinite(clearedAt)) return null;
  const t = typeof serverTime === "string" ? Date.parse(serverTime) : serverTime;
  if (typeof t !== "number" || !Number.isFinite(t)) return clearedAt;
  return Math.min(clearedAt, t);
}

function maxPerKey(a: unknown, b: unknown): Record<string, number> {
  const out: Record<string, number> = {};
  for (const [k, v] of Object.entries(asMap(a))) if (typeof v === "number") out[k] = v;
  for (const [k, v] of Object.entries(asMap(b))) {
    if (typeof v !== "number") continue;
    out[k] = typeof out[k] === "number" ? Math.max(out[k], v) : v;
  }
  return out;
}

export function mergeStudentServerState(
  local: ProjectStateLocal | undefined,
  fresh: ProjectStateLocal,
  serverState: Partial<ProjectStateLocal>,
  projectId: string,
  assets: Record<string, { filename: string } | undefined>,
  opts: StudentMergeOptions = {},
): ProjectStateLocal {
  // null-safe: a server blob may hold null (or junk) where a list belongs
  const union = <T,>(a?: T[] | null, b?: T[] | null): T[] => Array.from(new Set([...asList<T>(a), ...asList<T>(b)]));
  const mid = !!opts.midSession && !!local;
  const chatClearedAt = clampClearToServer(laterClear(local?.chatClearedAt, serverState.chatClearedAt), opts.serverTime);
  return {
    ...(local ?? fresh),
    ...serverState,
    projectId,
    // Lists the child adds to: combined, never replaced by the server copy.
    assetIds: union(local?.assetIds, serverState.assetIds),
    outputIds: union(local?.outputIds, serverState.outputIds),
    checkpointsSeen: union(local?.checkpointsSeen, serverState.checkpointsSeen),
    whiteboardSnapshots: mergeSnapshots(asList(local?.whiteboardSnapshots), asList(serverState.whiteboardSnapshots)),
    taskAttempts: maxPerKey(local?.taskAttempts, serverState.taskAttempts),
    // Mid-session the device in the child's hands owns where they are; on a
    // page-load read the server's step wins as before.
    ...(mid ? { currentTaskId: local!.currentTaskId ?? serverState.currentTaskId } : {}),
    // Neither side's chat replaces the other's (fix round 2, CRIT-A).
    chatMessages: mergeChat(local?.chatMessages, serverState.chatMessages, chatClearedAt),
    chatClearedAt,
    introSeen: !!(local?.introSeen || serverState.introSeen),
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
