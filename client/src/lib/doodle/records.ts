/**
 * doodleRecords — structured puzzle evidence for the paid Doodle Lesson 1
 * (build contract rev 13): what the child named, the ACTUAL card the prepared
 * model matched (captured when the run happened), their judgment, their
 * correction. One record per completed action, written by the lesson's puzzle
 * component through `onEvidence`.
 *
 * WHY A SIDECAR, NOT THE LEDGER. Every ledger item schema is `.strict()`
 * (schema.ts) and `sanitizeLedger` rebuilds only the arrays it knows
 * (fold.ts), so a client one deploy older than a new trial field would drop
 * that whole trial, and the server stores `extra` wholesale (play.routes.ts),
 * so the loss would stick. This list lives beside `doodle` at the project
 * level, where every hydrate keeps what it does not understand (`...serverState`
 * in the student and room paths, an explicit merge in the account path).
 *
 * The same rule holds inside: a record is kept by its envelope (id, at,
 * taskId, kind) and its `evidence` is opaque here, so a newer client's record
 * kind survives an older client untouched. The puzzle component owns the
 * evidence shape (lib/doodle/l1Puzzles.ts).
 */

export type DoodleRecord = {
  /** the evidence's own id: saving the same action again reuses it */
  id: string;
  at: number;
  taskId: string;
  kind: string;
  /** the project's reset counter when it was made (see `doodleRecordsEpoch`) */
  epoch?: number;
  evidence: unknown;
};

const epochOf = (x: unknown): number => (typeof x === "number" && Number.isInteger(x) && x >= 0 ? x : 0);

/** Plenty for one lesson (each action is one record); refuse, never evict. */
export const RECORDS_CAP = 200;

/** One record's JSON size limit. The largest kind is Puzzle D's pair with
 *  both simplified drawings; at its contract bound (2 drawings x 12 strokes x
 *  48 points, 3 dp) it measures about 16.7K characters (records.test.ts), so
 *  24K leaves margin. A bigger record is a bug, refused at the slot rather
 *  than shipped in every progress save. */
export const RECORD_MAX_CHARS = 24_576;

const isStr = (x: unknown, max: number): x is string => typeof x === "string" && x.length > 0 && x.length <= max;

const tooBig = (r: unknown): boolean => { try { return JSON.stringify(r).length > RECORD_MAX_CHARS; } catch { return true; } };

/** Keep every well-formed envelope, whatever its evidence; drop only junk. */
export function sanitizeRecords(raw: unknown): DoodleRecord[] {
  if (!Array.isArray(raw)) return [];
  const out: DoodleRecord[] = [];
  for (const r of raw) {
    if (!r || typeof r !== "object") continue;
    const { id, at, taskId, kind } = r as Record<string, unknown>;
    if (!isStr(id, 128) || typeof at !== "number" || !Number.isFinite(at) || !isStr(taskId, 64) || !isStr(kind, 32)) continue;
    if (tooBig(r)) continue;
    out.push(r as DoodleRecord);
  }
  return out;
}

/** Union by id; on a clash the later `at` wins (a re-saved action), a tie keeps
 *  local. Records made before reset number `epoch` are dropped. The server
 *  applies the same rule on every save (api/_utils/doodleRecords.ts). */
export function mergeDoodleRecords(server: unknown, local: unknown, epoch = 0): DoodleRecord[] | undefined {
  const s = sanitizeRecords(server);
  const l = sanitizeRecords(local);
  if (!s.length && !l.length) return Array.isArray(local) || Array.isArray(server) ? [] : undefined;
  const byId = new Map<string, DoodleRecord>();
  for (const r of s) byId.set(r.id, r);
  for (const r of l) {
    const prev = byId.get(r.id);
    if (!prev || r.at >= prev.at) byId.set(r.id, r);
  }
  return [...byId.values()].filter((r) => epochOf(r.epoch) >= epoch).sort((a, b) => a.at - b.at);
}

type RecordsState = { doodleRecords?: unknown; doodleRecordsEpoch?: unknown } | null | undefined;
/** The two record keys of a hydrated project: the higher reset counter either
 *  side knows, and the records that survive it. No keys when neither has any. */
export function mergeRecordsState(server: RecordsState, local: RecordsState): { doodleRecords?: DoodleRecord[]; doodleRecordsEpoch?: number } {
  const has = (x: RecordsState) => x != null && (x.doodleRecords != null || x.doodleRecordsEpoch != null);
  if (!has(server) && !has(local)) return {};
  const epoch = Math.max(epochOf(server?.doodleRecordsEpoch), epochOf(local?.doodleRecordsEpoch));
  return { doodleRecords: mergeDoodleRecords(server?.doodleRecords, local?.doodleRecords, epoch) ?? [], doodleRecordsEpoch: epoch };
}

/** Whose PROGRESS a hydrate keeps. Same epoch: merge as usual. Different: a
 *  reset happened on one side, and only the newer side's progress counts, or
 *  a union would bring the cleared steps back (the server applies the same
 *  rule on save, api/_utils/doodleRecords.ts preserveDoodleProgress). */
export function progressSide(server: RecordsState, local: RecordsState): "server" | "local" | "merge" {
  const s = epochOf(server?.doodleRecordsEpoch), l = epochOf(local?.doodleRecordsEpoch);
  return s > l ? "server" : l > s ? "local" : "merge";
}

/** The envelope for one evidence item, or a reason it cannot be stored. */
export function toRecord(taskId: string, evidence: unknown, epoch = 0): DoodleRecord | { error: string } {
  if (!evidence || typeof evidence !== "object") return { error: "evidence is not an object" };
  const { id, at, kind } = evidence as Record<string, unknown>;
  const rec = { id, at, taskId, kind, epoch, evidence } as DoodleRecord;
  if (tooBig(rec)) return { error: `evidence is larger than ${RECORD_MAX_CHARS} characters` };
  return sanitizeRecords([rec]).length ? rec : { error: "evidence needs a string id, a number at and a kind" };
}

/** Add or replace (same id) one record. */
export function upsertRecord(list: DoodleRecord[] | undefined, rec: DoodleRecord): { ok: true; list: DoodleRecord[] } | { ok: false; reason: string } {
  const cur = list ?? [];
  const i = cur.findIndex((r) => r.id === rec.id);
  if (i >= 0) return { ok: true, list: cur.map((r, j) => (j === i ? rec : r)) };
  if (cur.length >= RECORDS_CAP) return { ok: false, reason: "records_full" };
  return { ok: true, list: [...cur, rec] };
}

/** The ids whose latest save was refused, after one more save. A later
 *  successful save of the same id clears it; an id-less item is one key. */
export function nextRefused(refused: ReadonlySet<string>, evidence: unknown, why: string | null): Set<string> {
  const id = evidence && typeof evidence === "object" ? (evidence as { id?: unknown }).id : undefined;
  const key = typeof id === "string" && id ? id : "(no id)";
  const next = new Set(refused);
  if (why) next.add(key); else next.delete(key);
  return next;
}

/** Every task's evidence for one lesson, oldest first (the Summary's recap). */
export function evidenceForLesson(list: DoodleRecord[] | undefined): unknown[] {
  return [...(list ?? [])].sort((a, b) => a.at - b.at).map((r) => r.evidence);
}

/** What a puzzle gets back after a reload: its own evidence, oldest first. */
export function evidenceForTask(list: DoodleRecord[] | undefined, taskId: string): unknown[] {
  return (list ?? []).filter((r) => r.taskId === taskId).sort((a, b) => a.at - b.at).map((r) => r.evidence);
}
