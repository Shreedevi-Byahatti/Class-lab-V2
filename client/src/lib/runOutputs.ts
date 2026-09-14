/**
 * Which files did THIS run actually produce, and which of them need storing?
 *
 * Two separate questions, and conflating them has now caused two defects:
 *
 *  1. PRODUCED. The shipped rule was "every post-run file whose name is not an
 *     input", which was wrong both ways: a learner's corrected rewrite matched an
 *     input name and was silently dropped, while files left behind by earlier runs
 *     (the interpreter is a session-wide singleton whose filesystem is never
 *     cleared) were re-emitted as if this run had made them.
 *
 *  2. STORED. The first correction gated the upload on "did the bytes change since
 *     the run started", then on "is there an output with this name". Neither
 *     establishes that the CURRENT bytes are the stored bytes. Codex's review
 *     reproduced the hole: the input loader prefers a source asset over an output
 *     of the same name, so a program can rewrite source content A while output B
 *     sits in storage — same name, unchanged since staging, and the save is
 *     skipped, leaving B stored while the learner is shown A.
 *
 * So the two questions get two independent sources of truth:
 *
 *  - produced  = the set of paths actually WRITTEN during execution, captured by
 *    wrapping the filesystem's write funnel (see pyodide.ts). Measured, not
 *    inferred: on Pyodide 0.26.4 this captures PIL saves and plain open().write()
 *    alike, registers nothing for reads, and — unlike the previous mtime
 *    heuristic — captures byte-identical rewrites inside the same millisecond.
 *  - needs storing = the produced bytes' hash differs from the hash recorded when
 *    this filename was last SUCCESSFULLY uploaded, or we have no such record, or
 *    the stored record is gone. Unknown equality always permits recovery.
 *
 * The snapshot is kept only as a fallback for the case where the write hook
 * cannot be installed, so a hook failure degrades to the old heuristic instead of
 * emitting nothing at all.
 */

export type SnapshotEntry = { mtimeMs: number; hash: string };
/** name -> {mtime, hash}, captured AFTER inputs are staged, BEFORE user code runs. */
export type RunSnapshot = Map<string, SnapshotEntry>;

export type PostRunFile = { name: string; bytes: Uint8Array; mtimeMs: number };

export type ProducedFile = {
  name: string;
  bytes: Uint8Array;
  /** hash of these exact bytes; the caller compares it against what it stored. */
  contentHash: string;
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
 * `written` is the authoritative set of basenames the runtime observed being
 * written. Pass `null` ONLY when the write hook could not be installed; the
 * snapshot heuristic then stands in, with its documented same-millisecond gap.
 * A file absent from the snapshot counts as produced either way — it did not
 * exist when the run began, so this run created it.
 */
export async function classifyProduced(
  snapshot: RunSnapshot,
  after: PostRunFile[],
  written: Set<string> | null,
): Promise<ProducedFile[]> {
  const produced: ProducedFile[] = [];
  for (const f of after) {
    const prev = snapshot.get(f.name);
    const isNew = !prev;
    let didProduce: boolean;
    if (written) {
      didProduce = isNew || written.has(f.name);
    } else {
      // fallback only: bytes differ, or the timestamp moved
      didProduce = isNew || (await hashBytes(f.bytes)) !== prev.hash || f.mtimeMs > prev.mtimeMs;
    }
    if (didProduce) {
      produced.push({ name: f.name, bytes: f.bytes, contentHash: await hashBytes(f.bytes) });
    }
  }
  return produced;
}

/**
 * Should this produced file be uploaded to the Output folder?
 *
 * Skip ONLY when we can positively establish that these exact bytes are the ones
 * already stored under this name: a recorded hash from a SUCCESSFUL upload that
 * equals the produced bytes, and a stored record that still exists. Anything
 * else — no record, a different record, a record whose asset has since gone —
 * permits recovery, because the alternative is silently losing a learner's work.
 *
 * The paths this must survive, each of which leaves correct bytes in the
 * interpreter and the wrong thing (or nothing) in storage:
 *   - the upload failed; it is caught and only console.warn'd, so the learner is
 *     still told the step is complete;
 *   - a source asset and an output share a filename, the loader stages the source,
 *     and the program rewrites it (Codex's collision);
 *   - a replacement upload failed while an older same-name output remains;
 *   - the learner or teacher deleted the asset from the Files panel;
 *   - the teacher used Reset project, which empties the project without reloading
 *     the page, so the interpreter's files survive.
 */
export function shouldPersist(args: {
  producedHash: string;
  /** hash recorded when this filename was last uploaded SUCCESSFULLY, if ever. */
  storedHash?: string;
  /** an output record with this filename is still present on the project. */
  storedPresent: boolean;
}): boolean {
  if (!args.storedPresent) return true;
  if (args.storedHash === undefined) return true;
  return args.storedHash !== args.producedHash;
}
