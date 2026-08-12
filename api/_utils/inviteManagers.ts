/**
 * invite_managers reader — the per-user grant list for the Invites page
 * (migration 020). Mirrors the platform_flags reader (platformFlags.ts):
 * a short per-instance TTL cache, one query per window, safe before the
 * migration is applied.
 *
 * TWO load-bearing differences from platformFlags:
 *
 * 1. FAIL CLOSED. platform_flags fails to "nothing newly enforced". This
 *    is a PERMISSION list, so a read error must grant NOBODY extra access
 *    — canManageInvites() then falls back to admins-only (ADMIN_EMAILS).
 *    On error we reuse the last-known-good cache if present, else empty.
 *
 * 2. BUSTABLE. When an admin grants/revokes a manager we clear the cache
 *    so the change takes effect immediately, not after the TTL.
 *
 * The list is expected to be tiny (a handful of trusted operators), so a
 * full select each window is trivially cheap.
 */
import { supabaseAdmin } from "./supabase.js";

const TTL_MS = 30_000;

let cache: { at: number; set: Set<string> } | null = null;
let inflight: Promise<Set<string>> | null = null;
let lastWarnAt = 0;
// Bumped by every bust. A fetch snapshots it at START and only publishes its
// result if the generation is unchanged — so a grant/revoke that lands while a
// read is in flight is never clobbered by that read's stale result.
let generation = 0;

async function fetchManagers(): Promise<Set<string>> {
  const { data, error } = await supabaseAdmin.from("invite_managers").select("email");
  if (error) throw error;
  return new Set((data ?? []).map((r) => String(r.email).toLowerCase()));
}

/** Lowercased emails currently granted invite-management access. Cached
 *  ~30s per instance; fail-closed (empty / last-known-good on error). */
export async function inviteManagerSet(): Promise<Set<string>> {
  const now = Date.now();
  if (cache && now - cache.at < TTL_MS) return cache.set;
  if (!inflight) {
    const gen = generation; // snapshot; a concurrent bust bumps `generation`
    inflight = fetchManagers()
      .then((set) => {
        // Don't publish a read that a bust superseded mid-flight.
        if (gen === generation) cache = { at: Date.now(), set };
        return set;
      })
      .catch((e) => {
        // Table absent (pre-020) or transient failure → admins-only.
        const t = Date.now();
        if (t - lastWarnAt > TTL_MS) {
          lastWarnAt = t;
          console.warn("[inviteManagers] read failed → admins-only:", (e as Error)?.message ?? e);
        }
        // Negative-cache: throttle a persistent failure (e.g. missing table
        // before 020 is applied) to one query per TTL instead of one per
        // request on the hot whoami/me path; keep last-known-good on a
        // transient blip. Fails CLOSED (empty set ⇒ admins-only).
        const fallback = cache?.set ?? new Set<string>();
        if (gen === generation) cache = { at: Date.now(), set: fallback };
        return fallback;
      })
      .finally(() => {
        inflight = null;
      });
  }
  return inflight;
}

/** Force the next read to refetch — call after a grant/revoke so the change
 *  is live on THIS instance without waiting out the TTL. Bumping `generation`
 *  also invalidates any read that started before the bust. */
export function bustInviteManagerCache(): void {
  cache = null;
  inflight = null;
  generation++;
}
