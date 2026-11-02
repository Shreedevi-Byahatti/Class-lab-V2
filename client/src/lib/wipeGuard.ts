/**
 * wipe-guard (P1.1) — never let the client overwrite a project's SERVER row
 * before this session has HYDRATED it from the server.
 *
 * The bug it closes (phase2 gap-audit "P4"): the workspace mount calls
 * `ensureProject()` — which creates an EMPTY local project row when this
 * device/session has none — and THEN, asynchronously, `loadProject()`, which
 * merges the real server state in. The autosave is a 500ms debounce that
 * FULL-OVERWRITES the server row with local state (`store.ts` saveProject). On a
 * fresh device, cleared storage, or slow classroom wifi, the debounce can fire
 * in the gap and write the empty placeholder over the child's real saved
 * blocks — a permanent, cross-device wipe. Classroom RTT routinely exceeds
 * 500ms, so this is reachable in exactly the environment that matters.
 *
 * The guard: a project may be persisted to the server only once it is either
 *   (a) HYDRATED — `loadProject()` has settled for it this session, so local now
 *       reflects the merged truth; or
 *   (b) under RESET INTENT — `resetProject()` is deliberately clearing it and
 *       wants the empty state written through.
 * Every other save — the app-boot persist-rehydrate echo, the pre-load window —
 * is a would-be clobber and is skipped.
 *
 * Why enforce immediately (no warn-soak, unlike the server guards): the only
 * saves this blocks happen before the user has even seen their loaded state, so
 * no legitimate user-authored save can exist in that window. A warn-mode here
 * would merely permit continued data loss. Any edit a user somehow makes before
 * hydration is retained in the local store and persisted by the first
 * post-hydration save (loadProject unions local+server; it never drops local).
 *
 * Session-scoped and in-memory by design — a reload re-hydrates from the server,
 * so these flags reset with it. No heavy imports, so it is unit-testable headless.
 */

const hydrated = new Set<string>();
const resetIntent = new Set<string>();
// Projects whose save was blocked while un-hydrated. Drained once by
// takePendingFlush() after hydration, so a pre-hydration edit still reaches the
// server this session instead of waiting for the child's next mutation
// (adversarial review W1).
const blockedPending = new Set<string>();
let blockedCount = 0;

/**
 * Mark a project hydrated. Call when `loadProject()` settles with an
 * AUTHORITATIVE answer. For a student session (PR-R0) that means a successful
 * read only: a failed or ambiguous read must NOT call this, because local state
 * on a fresh device is an empty placeholder and on a stale device is behind the
 * server; the student branch keeps the write gate shut and retries the read
 * (lib/studentSync.ts). The teacher-room and sandbox branches are unchanged and
 * still mark hydrated on their network-failure fallback.
 */
export function markHydrated(projectId: string): void {
  hydrated.add(projectId);
}

/**
 * `resetProject()` is deliberately clearing the row — allow the empty write, and
 * treat the project as hydrated (local is now the authoritative fresh slice, so
 * the child's subsequent work must save). Pair with `endResetIntent()` once the
 * immediate save settles.
 */
export function beginResetIntent(projectId: string): void {
  resetIntent.add(projectId);
  hydrated.add(projectId);
}

export function endResetIntent(projectId: string): void {
  resetIntent.delete(projectId);
}

/** True while resetProject() is deliberately clearing this project. */
export function hasResetIntent(projectId: string): boolean {
  return resetIntent.has(projectId);
}

/** The gate `saveProject()` consults before writing to the server. */
export function mayPersist(projectId: string): boolean {
  return hydrated.has(projectId) || resetIntent.has(projectId);
}

/**
 * Telemetry for a blocked (would-clobber) save. Console-only for now; a durable
 * audit-sink signal rides the P4 client-config/event seam (the client has no
 * flag/event delivery yet).
 */
export function noteBlocked(projectId: string): void {
  blockedCount += 1;
  blockedPending.add(projectId);
  if (typeof console !== "undefined") {
    console.warn(
      `[wipe-guard] skipped a pre-hydration save for ${projectId} (would clobber server state)`,
    );
  }
}

/**
 * If a save for this project was blocked before it hydrated, return true ONCE
 * (and clear the flag) so the caller can flush that pending local edit now that
 * the project is hydrated. Closes the "brand-new project, edit made in the
 * sub-second pre-hydration window" deferred-sync gap (W1) — without adding a
 * write on the common path (returns false when nothing was ever blocked).
 */
export function takePendingFlush(projectId: string): boolean {
  if (!blockedPending.has(projectId)) return false;
  blockedPending.delete(projectId);
  return true;
}

export function wipeGuardBlockedCount(): number {
  return blockedCount;
}

/** test-only: reset module state between cases. */
export function __resetWipeGuardForTests(): void {
  hydrated.clear();
  resetIntent.clear();
  blockedPending.clear();
  blockedCount = 0;
}
