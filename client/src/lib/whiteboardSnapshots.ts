// Whiteboard snapshots are saved as `{ url, ts, taskId }` refs. The project
// merge used `Array.from(new Set([...local, ...server]))`, and a Set compares
// OBJECTS by reference, so the two copies of every snapshot (one parsed from
// localStorage, one from the server) never matched: the list DOUBLED on every
// project open (1, 2, 4 … 18,436 entries on one prod row). At about 5 MB the
// browser's storage is full, and on that device:
//   - the Supabase sign-in token can't be rewritten, so the teacher is logged out;
//   - a student's play link can't save its session, so the app said "This link
//     doesn't work anymore" for a VALID link (seen on prod, 2026-10-29).
// A snapshot IS its url, so everything here dedupes by url.

export type WhiteboardSnapshot = { url: string; ts: number; taskId?: string };

/** Unique snapshots by url, oldest first. Entries without a url are dropped
 *  (the old dataUrl variant; never synced). */
export function dedupeSnapshots(list: readonly unknown[] | null | undefined): WhiteboardSnapshot[] {
  const byUrl = new Map<string, WhiteboardSnapshot>();
  for (const s of list ?? []) {
    const snap = s as Partial<WhiteboardSnapshot> | null;
    if (!snap || typeof snap.url !== "string" || snap.url.length === 0) continue;
    const prev = byUrl.get(snap.url);
    const ts = typeof snap.ts === "number" ? snap.ts : 0;
    // keep the earliest time a snapshot was taken, and its step if either copy knows it
    const taskId = (prev && prev.ts <= ts ? prev.taskId : snap.taskId) ?? prev?.taskId ?? snap.taskId;
    const earliest = prev ? Math.min(prev.ts, ts) : ts;
    byUrl.set(snap.url, taskId ? { url: snap.url, ts: earliest, taskId } : { url: snap.url, ts: earliest });
  }
  return [...byUrl.values()].sort((a, b) => a.ts - b.ts);
}

/** The local and server lists, merged. Never longer than the unique urls. */
export function mergeSnapshots(local?: readonly unknown[] | null, server?: readonly unknown[] | null): WhiteboardSnapshot[] {
  return dedupeSnapshots([...(local ?? []), ...(server ?? [])]);
}

/** True when a storage write failed because the browser's storage is full. */
export function isQuotaError(e: unknown): boolean {
  const err = e as { name?: string; code?: number } | null;
  return !!err && (err.name === "QuotaExceededError" || err.name === "NS_ERROR_DOM_QUOTA_REACHED" || err.code === 22 || err.code === 1014);
}

type StorageLike = Pick<Storage, "length" | "key" | "getItem" | "setItem">;

/**
 * Frees space a doubled snapshot list took, in every ClassLab project bucket
 * this browser keeps (`class-lab-v1`, `class-lab-v1:room-…`, `class-lab-v1:stu-…`).
 * Nothing is lost: only exact duplicates of the same snapshot url go.
 * Returns how many characters were freed.
 */
export function compactStoredSnapshots(storage: StorageLike): number {
  let freed = 0;
  const keys: string[] = [];
  for (let i = 0; i < storage.length; i++) {
    const k = storage.key(i);
    if (k && (k === "class-lab-v1" || k.startsWith("class-lab-v1:"))) keys.push(k);
  }
  for (const k of keys) {
    const raw = storage.getItem(k);
    if (!raw || !raw.includes("whiteboardSnapshots")) continue;
    let parsed: { state?: { projects?: Record<string, { whiteboardSnapshots?: unknown[] } | null> } };
    try {
      parsed = JSON.parse(raw);
    } catch {
      continue;
    }
    const projects = parsed.state?.projects;
    if (!projects) continue;
    let changed = false;
    for (const p of Object.values(projects)) {
      if (!p || !Array.isArray(p.whiteboardSnapshots)) continue;
      const deduped = dedupeSnapshots(p.whiteboardSnapshots);
      if (deduped.length !== p.whiteboardSnapshots.length) {
        p.whiteboardSnapshots = deduped;
        changed = true;
      }
    }
    if (!changed) continue;
    const next = JSON.stringify(parsed);
    try {
      storage.setItem(k, next);
      freed += raw.length - next.length;
    } catch {
      /* still full: try the next bucket */
    }
  }
  return freed;
}
