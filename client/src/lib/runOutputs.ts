/**
 * Which files did THIS run actually produce?
 *
 * The shipped rule was "every post-run file whose name is not an input"
 * (pyodide.ts). That is wrong in both directions, and both directions were
 * observed:
 *
 *  - A learner who fixes their code and re-runs rewrites a file that was fed
 *    back in as an input, so the corrected bytes were dropped and the SAVED
 *    artifact stayed broken while grading (which reads the whole post-run FS)
 *    reported success.
 *  - The Pyodide interpreter is a process-wide singleton (pyodide.ts
 *    getPyodide), so its filesystem is never cleared. A file written by an
 *    EARLIER run is still on disk, is not an input of this run, and was
 *    therefore re-emitted and re-persisted as if this run had produced it.
 *
 * Detecting "changed bytes" alone does not fix it: correct code re-run twice
 * writes identical bytes, which must still count as produced. So the snapshot
 * carries BOTH a content hash and the modification time, and a file counts as
 * produced when it is new, OR its bytes changed, OR its mtime advanced.
 *
 * Mechanism chosen from measurement, not preference (Pyodide 0.26.4, Chromium):
 *   FS.trackingDelegate            undefined  -> explicit write tracking unavailable
 *   FS.stat().mtime                Date, ms
 *   rewrite with IDENTICAL bytes   mtime advances   -> the re-run case is detectable
 *   two writes in the same ms      mtime identical  -> see the limitation below
 *   FS.readFile()                  mtime unchanged  -> reading an input cannot look like a write
 *
 * Known limitation: a file rewritten with byte-identical content inside the
 * same millisecond as the snapshot is indistinguishable from an untouched one.
 * The snapshot is taken after inputs are staged and before user code runs, so
 * this needs a program to rewrite a staged input identically within ~1ms of
 * staging. For the image work these lessons do it is not reachable, and the
 * consequence is bounded: the artifact is already correct and byte-identical,
 * only its attribution to the current run is missed.
 */

export type SnapshotEntry = { mtimeMs: number; hash: string };
/** name -> {mtime, hash}, captured AFTER inputs are staged, BEFORE user code runs. */
export type RunSnapshot = Map<string, SnapshotEntry>;

export type PostRunFile = { name: string; bytes: Uint8Array; mtimeMs: number };

export type ProducedFile = {
  name: string;
  bytes: Uint8Array;
  /** false for a byte-identical rewrite: show it, but do not store it again. */
  contentChanged: boolean;
};

/** SHA-256 where available (browser + Node 18), else a deterministic FNV-1a
 *  fallback so the pure logic stays runnable anywhere the checks run. */
export async function hashBytes(bytes: Uint8Array): Promise<string> {
  const subtle = (globalThis as { crypto?: { subtle?: SubtleCrypto } }).crypto?.subtle;
  if (subtle) {
    const view = new Uint8Array(bytes); // detach-safe copy for the digest call
    const digest = await subtle.digest("SHA-256", view);
    const out = new Uint8Array(digest);
    let hex = "";
    for (let i = 0; i < out.length; i++) hex += out[i].toString(16).padStart(2, "0");
    return hex;
  }
  let h1 = 0x811c9dc5, h2 = 0x01000193;
  for (let i = 0; i < bytes.length; i++) {
    h1 = Math.imul(h1 ^ bytes[i], 0x01000193) >>> 0;
    h2 = Math.imul(h2 + bytes[i] + i, 0x85ebca6b) >>> 0;
  }
  return `fnv-${h1.toString(16)}${h2.toString(16)}-${bytes.length}`;
}

export async function snapshotEntry(bytes: Uint8Array, mtimeMs: number): Promise<SnapshotEntry> {
  return { mtimeMs, hash: await hashBytes(bytes) };
}

/**
 * Files attributable to the current execution.
 *
 * `contentChanged` separates the two things the caller needs to do
 * independently: a produced file is always shown to the learner as this run's
 * result, but only a changed or new one is worth storing again.
 */
export async function classifyProduced(
  snapshot: RunSnapshot,
  after: PostRunFile[],
): Promise<ProducedFile[]> {
  const produced: ProducedFile[] = [];
  for (const f of after) {
    const prev = snapshot.get(f.name);
    if (!prev) {
      produced.push({ name: f.name, bytes: f.bytes, contentChanged: true });
      continue;
    }
    const changed = (await hashBytes(f.bytes)) !== prev.hash;
    const touched = f.mtimeMs > prev.mtimeMs;
    if (changed || touched) {
      produced.push({ name: f.name, bytes: f.bytes, contentChanged: changed });
    }
  }
  return produced;
}
