// Adapted from /Users/paul/Documents/new_ad_analyzer/server/src/utils/storage.ts
// Bucket renamed to 'class-lab'.
import supabase from "./supabase.js";

const BUCKET = "class-lab";

/**
 * Upload a file to Supabase Storage and return its public URL + storage path.
 */
export async function uploadToStorage(
  storagePath: string,
  buffer: Buffer | Uint8Array,
  contentType: string = "application/octet-stream",
  /** Optional Cache-Control for the stored object. Callers that REPLACE bytes at
   *  a stable path must pass "0": the public URL does not change on upsert, so
   *  the CDN would otherwise keep serving the previous version. Omitted =
   *  Supabase's default, so existing callers are unaffected. */
  cacheControl?: string,
): Promise<{ storagePath: string; publicUrl: string }> {
  const { error } = await supabase.storage
    .from(BUCKET)
    .upload(storagePath, buffer, { contentType, upsert: true, ...(cacheControl ? { cacheControl } : {}) });

  if (error) throw new Error(`Storage upload failed: ${error.message}`);

  return { storagePath, publicUrl: getPublicUrl(storagePath) };
}

export function getPublicUrl(storagePath: string): string {
  const { data } = supabase.storage.from(BUCKET).getPublicUrl(storagePath);
  return data.publicUrl;
}

/** List one folder's objects. Keeps the bucket name encapsulated here, like
 *  every other helper in this module. */
export async function listStorageFolder(
  prefix: string,
  limit = 200,
  /** "desc" = newest-named first (names starting with a timestamp), so a full
   *  page drops the OLDEST objects, not the newest. Omitted = Supabase default. */
  order?: "asc" | "desc",
  /** Skip this many objects (paging). Omitted = 0. */
  offset?: number,
): Promise<{ name: string; created_at?: string | null; updated_at?: string | null; metadata?: { mimetype?: string } | null }[]> {
  const { data, error } = await supabase.storage
    .from(BUCKET)
    .list(prefix, { limit, ...(offset ? { offset } : {}), ...(order ? { sortBy: { column: "name", order } } : {}) });
  if (error) throw new Error(`Storage list failed: ${error.message}`);
  return data ?? [];
}

/** Remove specific objects by full storage path. */
export async function removeStorageObjects(paths: string[]): Promise<void> {
  if (!paths.length) return;
  const { error } = await supabase.storage.from(BUCKET).remove(paths);
  if (error) throw new Error(`Storage remove failed: ${error.message}`);
}

export async function deleteStorageFolder(prefix: string): Promise<void> {
  const { data: files } = await supabase.storage.from(BUCKET).list(prefix);
  if (files && files.length > 0) {
    const paths = files.map((f) => `${prefix}/${f.name}`);
    await supabase.storage.from(BUCKET).remove(paths);
  }
}

export async function downloadFromStorage(storagePath: string): Promise<Buffer> {
  const { data, error } = await supabase.storage.from(BUCKET).download(storagePath);
  if (error || !data) throw new Error(`Storage download failed: ${error?.message}`);
  const ab = await data.arrayBuffer();
  return Buffer.from(ab);
}

/**
 * Standard path convention: users/{userId}/projects/{projectId}/{folder}/{filename}
 */
export function buildStoragePath(args: {
  userId: string;
  projectId: string;
  folder: "assets" | "output" | "design" | "snapshots";
  filename: string;
}): string {
  const safeFilename = args.filename.replace(/[^a-zA-Z0-9._-]/g, "_");
  return `users/${args.userId}/projects/${args.projectId}/${args.folder}/${safeFilename}`;
}
