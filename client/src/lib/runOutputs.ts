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
 * A UNION of two independent signals, because neither is complete on its own —
 * measured in Pyodide 0.26.4, not assumed:
 *
 *   `written`   paths the write funnel reported AFTER a successful write. Sees a
 *               byte-identical rewrite (even within one millisecond), which
 *               content comparison cannot. Does NOT see mutations that bypass
 *               FS.write: `open(f,'w').close()` truncating a file to empty, or
 *               `os.replace(src, f)`. Recording only after the call returns is
 *               what keeps a FAILED write (e.g. writing to a read-only fd) out
 *               of the set.
 *   content     bytes differ from the snapshot, or the timestamp advanced. Sees
 *               truncation and replacement; cannot see an identical rewrite.
 *
 * Together they cover every case observed. What neither covers — and this is a
 * real remaining gap, not a rounding error — is a mutation that bypasses
 * FS.write AND leaves both the bytes and the mtime identical. That is
 * indistinguishable from no mutation at all by any means available here.
 *
 * `written` may be null if the hook could not be installed; the content signal
 * then stands alone, with its documented same-millisecond blind spot.
 */
export async function classifyProduced(
  snapshot: RunSnapshot,
  after: PostRunFile[],
  written: Set<string> | null,
): Promise<ProducedFile[]> {
  const produced: ProducedFile[] = [];
  for (const f of after) {
    const prev = snapshot.get(f.name);
    const hash = await hashBytes(f.bytes);
    const isNew = !prev;
    const contentMoved = !isNew && (hash !== prev.hash || f.mtimeMs > prev.mtimeMs);
    const observedWrite = written ? written.has(f.name) : false;
    if (isNew || observedWrite || contentMoved) {
      produced.push({ name: f.name, bytes: f.bytes, contentHash: hash });
    }
  }
  return produced;
}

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

/**
 * Keep only stored-content evidence whose subject can still be shown to exist.
 *
 * A hash asserts "these bytes are stored under this filename". Hydration merges
 * two devices' claims, and one of them may name an output the other has since
 * deleted. An entry survives when some surviving output id resolves to an asset
 * with that filename; it is dropped when every surviving id resolves and none
 * matches. If ids cannot be resolved yet (the asset cache has not loaded), the
 * entry is KEPT rather than guessed away — the run-time gate re-checks presence
 * anyway, so a stale entry there costs at most one extra upload, whereas
 * discarding a valid one costs a duplicate on every reload.
 */
export function reconcileOutputHashes(
  hashes: Record<string, string> | undefined,
  outputIds: string[],
  assets: Record<string, { filename: string } | undefined>,
): Record<string, string> | undefined {
  if (!hashes || Object.keys(hashes).length === 0) return undefined;
  const anyUnresolved = outputIds.some((id) => !assets[id]);
  const names = new Set(outputIds.map((id) => assets[id]?.filename).filter((n): n is string => !!n));
  const out: Record<string, string> = {};
  for (const [filename, hash] of Object.entries(hashes)) {
    if (names.has(filename) || anyUnresolved) out[filename] = hash;
  }
  return Object.keys(out).length ? out : undefined;
}

/**
 * Merge stored-content evidence across hydration.
 *
 * Deleting a key is not a tombstone. `{...server, ...local}` therefore lets an
 * older server blob resurrect a hash that a local deletion or a failed save had
 * just invalidated, and the gate then reads the resurrected value as proof and
 * skips the save the invalidation existed to force.
 *
 * Absence of a local key cannot be told apart from deliberate invalidation, so
 * it is treated as invalidation whenever this device HAS state for the project.
 * Only a device with no local record at all — nothing that could have
 * invalidated anything — adopts the server's map wholesale, which is what stops
 * a fresh login re-uploading every artifact it loads.
 *
 * Cost of being wrong in the safe direction: a device that simply never saved a
 * file re-saves it once. Cost of being wrong the other way is a learner's
 * corrected work never reaching storage.
 */
export function mergeStoredHashes(
  localHashes: Record<string, string> | undefined,
  serverHashes: Record<string, string> | undefined,
  hasLocalProject: boolean,
): Record<string, string> | undefined {
  const chosen = hasLocalProject ? localHashes : serverHashes;
  if (!chosen || Object.keys(chosen).length === 0) return undefined;
  return { ...chosen };
}
