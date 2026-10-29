/**
 * platform_flags reader — the runtime kill-switch lever (platform plan P0.3).
 *
 * WHY NOT ENV VARS: Vercel applies env changes only to NEW deployments, so an
 * env "flip" is actually flip+redeploy (minutes). This table + a short TTL
 * cache gives seconds-grade flips that also rehearse identically on staging.
 * (Expert-review amendment A2.)
 *
 * DESIGN CONSTRAINTS, each load-bearing:
 *
 * 1. TTL-CACHED PER INSTANCE, NOT MODULE-FROZEN. The tempting house
 *    precedent is ADMIN_EMAILS in auth.ts — a module-scope Set computed once
 *    at cold start. Copied here, that would freeze every flag until an
 *    instance recycles, silently defeating the entire point of the lever.
 *    The cache below expires every FLAG_TTL_MS and refetches.
 *
 * 2. FAILS TO THE SAFE DEFAULT, LOUDLY. If the table does not exist yet
 *    (this code can deploy before 016 is hand-applied — the 012 pattern), or
 *    the query errors, every flag reads as its DEFAULT (off) and one warn is
 *    logged per TTL window. An unreachable flag store must degrade to
 *    "nothing newly enforced", never to a crash in a child's request path.
 *
 * 3. ONE QUERY FOR ALL FLAGS per TTL window, not one per flag per request.
 *    Four rows; the amortized cost is ~zero against the requests the API
 *    already makes to Supabase.
 *
 * Flips: scripts/flip.mjs ONLY (records policy.flag.flip + runs smoke).
 */
import supabaseAdmin from "./supabase.js";

/** The flags this cycle defines. Adding one = add here + insert row in a
 *  migration. Reading an unlisted key is a type error, not a silent false. */
export const FLAG_DEFAULTS = {
  CLASSROOM_CREATE_ADMIN_ONLY: false,
  WIPE_GUARD_ENFORCE: false,
  PROJECTID_ENFORCE: false,
  ENTITLEMENT_ENFORCE: false,
  /** Kill switch for a lesson's own live AI (Quiz Master's `ai.ask`). Off =
   *  the AI works; flipping it on refuses every lesson AI call within ~30s.
   *  Needs its row inserted before flip.mjs can flip it (flip only updates). */
  LESSON_AI_OFF: false,
} as const;

export type FlagKey = keyof typeof FLAG_DEFAULTS;

const FLAG_TTL_MS = 30_000;

let cache: { at: number; values: Record<FlagKey, boolean> } | null = null;
let inflight: Promise<Record<FlagKey, boolean>> | null = null;
let lastWarnAt = 0;

async function fetchFlags(): Promise<Record<FlagKey, boolean>> {
  const values: Record<FlagKey, boolean> = { ...FLAG_DEFAULTS };
  try {
    const { data, error } = await supabaseAdmin
      .from("platform_flags")
      .select("key, enabled");
    if (error) throw error;
    for (const row of data ?? []) {
      if (row.key in values) values[row.key as FlagKey] = !!row.enabled;
    }
  } catch (e) {
    // Table absent (pre-016) or transient failure → defaults, one warn per window.
    const now = Date.now();
    if (now - lastWarnAt > FLAG_TTL_MS) {
      lastWarnAt = now;
      console.warn("[platformFlags] falling back to defaults:", (e as Error)?.message ?? e);
    }
  }
  return values;
}

/** Current value of one flag. Cached ~30s per instance; safe before 016. */
export async function flag(key: FlagKey): Promise<boolean> {
  const now = Date.now();
  if (cache && now - cache.at < FLAG_TTL_MS) return cache.values[key];
  // Collapse concurrent cold reads into one query.
  if (!inflight) {
    inflight = fetchFlags().then((values) => {
      cache = { at: Date.now(), values };
      inflight = null;
      return values;
    });
  }
  const values = await inflight.catch(() => cache?.values ?? { ...FLAG_DEFAULTS });
  return values[key];
}

/** All flags at once (whoami/debug surfaces). Same cache. */
export async function allFlags(): Promise<Record<FlagKey, boolean>> {
  await flag("PROJECTID_ENFORCE");
  return cache?.values ?? { ...FLAG_DEFAULTS };
}

/** Test hook: reset the cache (unit tests re-stub the client between cases). */
export function __resetFlagCacheForTests(): void {
  cache = null;
  inflight = null;
  lastWarnAt = 0;
}
