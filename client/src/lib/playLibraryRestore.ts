/**
 * Restore a /play student's AI pictures and uploads after a reload.
 *
 * A student's library assets have no DB row: the progress blob keeps only
 * their ids (`play-<student>-<stamp>`), and the assets cache is not persisted.
 * Before GET /api/play/outputs returned them, a reload left those ids
 * resolving to nothing, so a code lesson quietly ran on the lesson's SAMPLE
 * pictures instead of the child's own hero.
 *
 * Only ids the blob already holds are restored, so a picture the child threw
 * away ("make it again") stays gone. Each id is matched to a stored file by
 * its stamp:
 *  - exact: the server now uses one timestamp for the stored name and the id;
 *  - legacy: before that fix the id was stamped a moment AFTER the file
 *    (download + upload in between), so the nearest file stamped at most
 *    LEGACY_WINDOW_MS earlier is the one. A file is used for one id only.
 *
 * Dependency-free so it runs under `node --test` (no store, no DOM).
 */

export type LibraryListing = {
  id: string;
  stamp: number;
  public_url: string;
  filename: string;
  kind: string;
  mime_type: string;
  created_at: string;
};

export const LEGACY_WINDOW_MS = 60_000;

/** `play-<student uuid>-<stamp>` → stamp, or null for any other id shape
 *  (code outputs are `play-out-…`, teacher assets are row uuids). */
export function libraryStamp(id: string): number | null {
  if (!id.startsWith("play-") || id.startsWith("play-out-")) return null;
  const last = id.slice(id.lastIndexOf("-") + 1);
  return /^\d{12,}$/.test(last) ? Number(last) : null;
}

/** For each restorable id in `assetIds`, the stored file it refers to, keyed
 *  by THAT id (so acceptedArt / artDecisions keyed by it keep working).
 *  `nameOf` (id → filename, from the blob's acceptedArt) pins a legacy id to
 *  its own file name: two generations that overlapped (hero and strip started
 *  together) would otherwise let "nearest earlier" swap them. */
export function restoreLibraryAssets(
  assetIds: readonly string[],
  library: readonly LibraryListing[],
  nameOf: Readonly<Record<string, string>> = {},
): Map<string, LibraryListing> {
  const out = new Map<string, LibraryListing>();
  const byStamp = new Map(library.map((f) => [f.stamp, f]));
  const used = new Set<number>();
  const wanted = assetIds
    .map((id) => ({ id, n: libraryStamp(id) }))
    .filter((x): x is { id: string; n: number } => x.n !== null)
    .sort((a, b) => a.n - b.n);

  // Exact matches first, so a legacy match can never steal a file an exact id owns.
  for (const { id, n } of wanted) {
    const f = byStamp.get(n);
    if (f) { out.set(id, f); used.add(n); }
  }
  const sorted = [...library].sort((a, b) => a.stamp - b.stamp);
  const legacy = (pinned: boolean) => {
    for (const { id, n } of wanted) {
      if (out.has(id) || (id in nameOf) !== pinned) continue;
      const candidates = sorted.filter((f) =>
        !used.has(f.stamp) && (!pinned || f.filename === nameOf[id]) && f.stamp <= n && n - f.stamp <= LEGACY_WINDOW_MS);
      // Unpinned and more than one candidate (two generations overlapped): a
      // guess could hand the hero's verdict to the strip. Restore nothing; the
      // lesson falls back to its sample, which is what happened before.
      if (!pinned && candidates.length > 1) continue;
      const best = candidates[candidates.length - 1]; // ascending → the nearest
      if (best) { out.set(id, best); used.add(best.stamp); }
    }
  };
  legacy(true); // ids whose file name we know claim their own file first
  legacy(false);
  return out;
}
