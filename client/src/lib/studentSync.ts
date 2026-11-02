/**
 * Student cloud-save safety (PR-R0). Pure state machine, no DOM, no store, so
 * it runs headless under `node --import tsx --test` (studentSync.test.ts).
 *
 * Three jobs, all per project:
 *
 * 1. READ GATE. A project may write to the server only after a read this
 *    session gave an AUTHORITATIVE answer: a row (merged into local), or a
 *    successful "no row" (`{ progress: null }`, a brand-new lesson). A failed
 *    or ambiguous read (network error, timeout, 5xx, non-JSON, a reply that is
 *    not the expected shape) never opens the gate, on a fresh device AND on a
 *    device with stale local work. Local work stays editable; only the cloud
 *    write waits. The read is retried with backoff, on `online` and on the tab
 *    becoming visible, and the first good read reconciles and releases the save.
 *    Before R0 the store marked a project hydrated even when its read threw,
 *    and the server answered a DB error with 200 `{ progress: null }`, so the
 *    empty placeholder overwrote the child's real progress.
 *
 * 2. SAVE QUEUE. One PUT in flight per project. Every local change bumps a
 *    revision number; a project stays dirty until the EXACT revision that was
 *    sent is acknowledged. Edits made while a PUT is in flight are kept and sent
 *    next. A failed save stays dirty (before R0 the dirty flag was deleted
 *    before the save finished and the error was swallowed).
 *    Retry policy:
 *      - transient (status 0 = network/timeout, 408, 429, 5xx): capped
 *        exponential backoff, honouring Retry-After (a server Retry-After, on
 *        any status, is not jumped by online/visible; only a tap overrides it);
 *      - 409 stale_progress (another device saved first): re-read, merge, resend
 *        (bounded so it can never spin; after the give-up the next edit,
 *        online/visible or a tap re-reads first, so it is not sticky);
 *      - 401 / 403: no automatic retry (401 keeps playRequest's re-auth bounce);
 *        only a tap on the chip retries;
 *      - 400 / 413 / other 4xx: no automatic retry; the next edit (a different
 *        payload) or a tap re-arms one attempt.
 *
 * 3. VISIBLE STATE. `getSnapshot()` says whether any project is unsynced after
 *    a failure, for the "Not saved yet · Retry" chip.
 *
 * The base revision (`updated_at`) each project last read or wrote rides on
 * every PUT so the server can refuse a stale full-blob overwrite (D7).
 *
 * Fix round 2 (critic):
 *   - CRIT-A: a read after a failure keeps this tab's step (midSession) only
 *     if this tab once had an authoritative copy (everOk) or the child picked
 *     the step here (notePosition). A placeholder that never saw a good read
 *     takes the server's step. Chat is unioned in the merge, always.
 *   - CRIT-B: a re-read while a save has failed (unacked revisions) is also
 *     mid-session, so a same-tab re-open keeps the unsaved step. A good read
 *     proves the server is reachable, so a plain transient backoff is sent now.
 *   - CRIT-C: a deliberate reset is remembered by revision (forcedRev) and is
 *     sent without a base until it is acked, even after the reset intent has
 *     ended, so a 409 merge cannot bring back the steps the child reset.
 *   - CRIT-D: an authoritative no-row with real local progress (a reload
 *     after failed saves) marks the project dirty so the insert goes out.
 *   - chip: a read retry after a failure counts as unsynced and busy, so the
 *     chip shows "Saving" instead of flickering away.
 *
 * Fix round 3 (critic):
 *   - X4: a merge that throws (a malformed server blob) is a FAILED read, not
 *     a stuck one: runStudentRead catches it, the gate stays shut, the read is
 *     retried and the chip shows. Local work is untouched and nothing is PUT.
 *   - X8: whether a read is mid-session is decided when its merge is APPLIED
 *     (mergePlan), not when it started, so a step the child picks while a slow
 *     retry read is in flight is kept.
 *   - X6: after an ACK, edits made during the PUT are sent next only once the
 *     500 ms trailing debounce has been satisfied (the store's debounce called
 *     save() after the last edit); otherwise a 500 ms follow-up timer sends
 *     them. Continuous editing is one PUT per RTT + 500 ms, not one per RTT.
 *     A reset, flushAll (pagehide) and a tap still send at once.
 *   - reset race: a read that started before a reset's revision (or answers
 *     while a reset is unacked) is not merged (mergePlan.apply = false), so it
 *     cannot bring back what was reset.
 */

export type ReadVerdict =
  | { kind: "row"; updatedAt: string | null }
  | { kind: "none" }
  | { kind: "ambiguous"; why: string };

/** Classify a GET /api/play/progress reply. Only `{ progress: null }` is a
 *  real "no row". Anything that is not the documented shape is ambiguous and
 *  must not open the write gate. */
export function classifyProgressRead(
  res: unknown,
  projectId: string,
  canonical: (id: string) => string = (id) => id,
): ReadVerdict {
  if (!res || typeof res !== "object" || Array.isArray(res)) return { kind: "ambiguous", why: "body is not an object" };
  if (!("progress" in res)) return { kind: "ambiguous", why: "body has no progress key" };
  const progress = (res as { progress: unknown }).progress;
  if (progress === null) return { kind: "none" };
  if (!progress || typeof progress !== "object" || Array.isArray(progress)) {
    return { kind: "ambiguous", why: "progress is not an object" };
  }
  const row = progress as { project_id?: unknown; updated_at?: unknown };
  if (typeof row.project_id !== "string" || canonical(row.project_id) !== canonical(projectId)) {
    return { kind: "ambiguous", why: "row is for a different project" };
  }
  return { kind: "row", updatedAt: typeof row.updated_at === "string" ? row.updated_at : null };
}

/** The student branch of the store's loadProject, minus the store: fetch the
 *  row, classify it, hand an authoritative row's blob to `apply` (the merge),
 *  and report whether the write gate may open. Shared by store.ts and the
 *  tests, so the tests drive the same decision the app makes. */
export async function runStudentRead(
  projectId: string,
  io: {
    fetchProgress: () => Promise<unknown>;
    /** `meta.updatedAt`: the row's revision (server clock), for capping chatClearedAt. May throw: that is a failed read. */
    apply: (serverState: Record<string, unknown>, meta: { updatedAt: string | null }) => void;
    canonical?: (id: string) => string;
    warn?: (msg: string, e?: unknown) => void;
  },
): Promise<{ ok: true; base: string | null | undefined } | { ok: false; failure: Outcome }> {
  let res: unknown;
  try {
    res = await io.fetchProgress();
  } catch (e) {
    io.warn?.("[store] student loadProject failed; local work kept, cloud saves paused until a read succeeds:", e);
    return { ok: false, failure: outcomeFromError(e) };
  }
  const verdict = classifyProgressRead(res, projectId, io.canonical);
  if (verdict.kind === "ambiguous") {
    io.warn?.(`[store] student progress read was ambiguous (${verdict.why}); cloud saves stay paused`);
    return { ok: false, failure: { ok: false, status: 0 } };
  }
  if (verdict.kind === "none") return { ok: true, base: null };
  const extra = (res as { progress: { extra?: unknown } }).progress.extra;
  if (extra && typeof extra === "object" && !Array.isArray(extra)) {
    try {
      io.apply(extra as Record<string, unknown>, { updatedAt: verdict.updatedAt });
    } catch (e) {
      // A merge that throws (e.g. a malformed server blob) must not leave the
      // read stuck in "reading" with no retry and no chip (critic X4). It is
      // a failed read: local work stays (the store's set() threw before it
      // changed anything), the gate stays shut, the queue retries and shows it.
      io.warn?.("[store] student progress merge failed; local work kept, cloud saves stay paused:", e);
      return { ok: false, failure: { ok: false, status: 0 } };
    }
  }
  // a row with no revision: still authoritative, but the next PUT goes unconditionally
  return { ok: true, base: verdict.updatedAt ?? undefined };
}

/** What a send or read attempt came back with. status 0 = no HTTP answer. */
export type Outcome =
  | { ok: true; updatedAt?: string | null }
  | { ok: false; status: number; retryAfterMs?: number | null };

/** Map a thrown playRequest error (err.status, err.retryAfterMs) to an Outcome. */
export function outcomeFromError(e: unknown): Outcome {
  const err = e as { status?: unknown; retryAfterMs?: unknown } | null;
  const status = typeof err?.status === "number" ? err.status : 0;
  const retryAfterMs = typeof err?.retryAfterMs === "number" ? err.retryAfterMs : null;
  return { ok: false, status, retryAfterMs };
}

/** Parse a Retry-After header (delta-seconds or an HTTP date) to ms. */
export function parseRetryAfter(v: string | null | undefined, now = Date.now()): number | null {
  if (!v) return null;
  const s = v.trim();
  if (/^\d+$/.test(s)) return Number(s) * 1000;
  const t = Date.parse(s);
  if (Number.isNaN(t)) return null;
  return Math.max(0, t - now);
}

export type FailureKind = "transient" | "auth" | "rejected" | "stale";
export function failureKind(status: number): FailureKind {
  if (status === 0 || status === 408 || status === 429 || status >= 500) return "transient";
  if (status === 401 || status === 403) return "auth";
  if (status === 409) return "stale";
  return "rejected";
}

export type ReadState = "idle" | "reading" | "ok" | "failed";

type ProjectSync = {
  rev: number;
  ackedRev: number;
  inFlight: boolean;
  /** last known server updated_at: string = existing row, null = no row, undefined = unknown (send without a base) */
  base: string | null | undefined;
  read: ReadState;
  readAttempts: number;
  readTimer: unknown;
  readAuthBlocked: boolean;
  sendAttempts: number;
  sendTimer: unknown;
  lastError: { kind: FailureKind; status: number } | null;
  staleRounds: number;
  /** the pending sendTimer / readTimer came from a server Retry-After: online/visible must not jump it */
  sendHeld: boolean;
  readHeld: boolean;
  /** a failed read or a 409 happened in this tab: the next read is a mid-session reconcile */
  reconcile: boolean;
  /** 409 give-up: the next edit or online/visible re-reads instead of resending the stale base */
  needsReread: boolean;
  /** successful acks so far, and the count when the current read started */
  ackSeq: number;
  readStartAckSeq: number;
  /** this tab has had an authoritative copy (a good read, or a reset acked) */
  everOk: boolean;
  /** the child picked a step in this tab (store setCurrentTask, not the page's auto pick) */
  positionChosen: boolean;
  /** a read failed and no read has succeeded since (the chip counts a retry as unsynced) */
  readRetry: boolean;
  /** the revision a deliberate reset produced: sent without a base until acked */
  forcedRev: number;
  /** p.rev when the current read started: a reset after it makes that read stale */
  readStartRev: number;
  /** highest revision a save() asked for: the store's 500 ms debounce fired after it */
  saveReqRev: number;
  /** the post-ACK follow-up send (500 ms trailing debounce, fix round 3 X6) */
  followTimer: unknown;
  waiters: { rev: number; resolve: (ok: boolean) => void }[];
};

export type SyncSnapshot = {
  /** true when any project failed to read or failed to save and is still unsynced */
  unsynced: boolean;
  /** true while a read or a save is in flight for an unsynced project (chip shows "Saving") */
  busy: boolean;
  projects: { projectId: string; dirty: boolean; read: ReadState; error: FailureKind | null; inFlight: boolean }[];
};

export type SyncDeps = {
  /** Send the CURRENT local state of the project. Must snapshot synchronously before its first await. */
  send(projectId: string, base: string | null | undefined): Promise<Outcome>;
  /** Re-run the authoritative read (the store's loadProject). It reports back via readSucceeded / readFailed. */
  read(projectId: string): Promise<void>;
  /** A deliberate reset may write before any read (and always without a base). */
  isForced(projectId: string): boolean;
  setTimer(fn: () => void, ms: number): unknown;
  clearTimer(t: unknown): void;
  random?: () => number;
};

export const SYNC_LIMITS = {
  sendBaseMs: 1_000,
  sendMaxMs: 60_000,
  sendMaxAttempts: 8,
  readBaseMs: 2_000,
  readMaxMs: 60_000,
  readMaxAttempts: 10,
  /** a Retry-After longer than this is clamped, so a bad header cannot park saves for hours */
  retryAfterMaxMs: 5 * 60_000,
  /** consecutive 409 rounds before giving up and showing the chip */
  staleMaxRounds: 3,
  /** after an ACK, edits not yet debounced by a save() wait this long (the store's debounce) */
  followUpMs: 500,
};

/** True when a local copy holds progress worth inserting on a real no-row
 *  (CRIT-D): a completed step or a completion. */
export function hasLocalProgress(p: { completedTaskIds?: unknown[]; completedAt?: unknown } | undefined | null): boolean {
  return !!p && ((p.completedTaskIds?.length ?? 0) > 0 || p.completedAt != null);
}

export function backoffMs(attempt: number, baseMs: number, maxMs: number, random: () => number = Math.random): number {
  const exp = Math.min(maxMs, baseMs * 2 ** Math.max(0, attempt - 1));
  // +/- 20% jitter so a classroom of tablets coming back online does not retry in lockstep
  return Math.round(exp * (0.8 + 0.4 * random()));
}

export function createStudentSync(deps: SyncDeps) {
  const projects = new Map<string, ProjectSync>();
  const listeners = new Set<() => void>();
  const random = deps.random ?? Math.random;
  let snapshot: SyncSnapshot = { unsynced: false, busy: false, projects: [] };

  function get(id: string): ProjectSync {
    let p = projects.get(id);
    if (!p) {
      p = {
        rev: 0, ackedRev: 0, inFlight: false, base: undefined, read: "idle",
        readAttempts: 0, readTimer: null, readAuthBlocked: false,
        sendAttempts: 0, sendTimer: null, lastError: null, staleRounds: 0,
        sendHeld: false, readHeld: false, reconcile: false, needsReread: false,
        ackSeq: 0, readStartAckSeq: 0, waiters: [],
        everOk: false, positionChosen: false, readRetry: false, forcedRev: 0,
        readStartRev: 0, saveReqRev: 0, followTimer: null,
      };
      projects.set(id, p);
    }
    return p;
  }
  const dirty = (p: ProjectSync) => p.rev > p.ackedRev;

  function notify() {
    const list = Array.from(projects.entries()).map(([projectId, p]) => ({
      projectId, dirty: dirty(p), read: p.read, error: p.lastError?.kind ?? null, inFlight: p.inFlight,
    }));
    // A 409 being reconciled is routine (another device saved first), not a
    // failure to show. A read RETRY after a failure is still unsynced (and
    // busy), so the chip does not vanish while it is in flight.
    const failing = list.filter((x) => {
      const p = projects.get(x.projectId)!;
      return x.read === "failed" || (x.read === "reading" && p.readRetry) ||
        (x.dirty && x.error !== null && x.error !== "stale");
    });
    const next: SyncSnapshot = {
      unsynced: failing.length > 0,
      busy: failing.some((x) => x.inFlight || x.read === "reading"),
      projects: list,
    };
    if (
      next.unsynced === snapshot.unsynced && next.busy === snapshot.busy &&
      JSON.stringify(next.projects) === JSON.stringify(snapshot.projects)
    ) return;
    snapshot = next;
    for (const l of Array.from(listeners)) l();
  }

  function settleWaiters(p: ProjectSync, ok: boolean) {
    const keep: ProjectSync["waiters"] = [];
    for (const w of p.waiters) {
      if (ok && w.rev > p.ackedRev) { keep.push(w); continue; }
      w.resolve(ok);
    }
    p.waiters = keep;
  }

  /** a deliberate reset is in progress, or its revision has not been acked yet */
  function forcedNow(id: string, p: ProjectSync): boolean {
    return deps.isForced(id) || p.ackedRev < p.forcedRev;
  }
  /** a read after a failure, a failed save with unacked work or a 409 in this
   *  tab, AND the local step means something (CRIT-A2) */
  function midSessionNow(p: ProjectSync): boolean {
    const inProgress = p.reconcile || (p.lastError != null && dirty(p));
    return inProgress && (p.everOk || p.positionChosen);
  }
  function mayWrite(id: string, p: ProjectSync): boolean {
    return forcedNow(id, p) || p.read === "ok";
  }

  function clearSendTimer(p: ProjectSync) {
    if (p.sendTimer != null) { deps.clearTimer(p.sendTimer); p.sendTimer = null; }
    p.sendHeld = false;
  }
  function clearFollowTimer(p: ProjectSync) {
    if (p.followTimer != null) { deps.clearTimer(p.followTimer); p.followTimer = null; }
  }
  function clearReadTimer(p: ProjectSync) {
    if (p.readTimer != null) { deps.clearTimer(p.readTimer); p.readTimer = null; }
    p.readHeld = false;
  }

  function scheduleSend(id: string, p: ProjectSync, ms: number, held = false) {
    clearSendTimer(p);
    p.sendHeld = held;
    p.sendTimer = deps.setTimer(() => { p.sendTimer = null; p.sendHeld = false; void trySend(id); }, ms);
  }

  /** Close the gate and re-read (which merges the newer server copy INTO local); the read's success resends. */
  function startReread(id: string, p: ProjectSync, status: number) {
    p.needsReread = false;
    p.reconcile = true;
    p.lastError = { kind: "stale", status };
    p.read = "reading";
    notify();
    void deps.read(id);
  }

  async function trySend(id: string): Promise<void> {
    const p = get(id);
    if (p.inFlight || p.sendTimer != null) return;
    if (!dirty(p)) { settleWaiters(p, true); return; }
    if (!mayWrite(id, p)) return; // stays dirty; released by readSucceeded
    // After a 409 give-up our base is known stale: refresh it instead of resending it.
    if (p.needsReread && !forcedNow(id, p)) { p.staleRounds = 0; startReread(id, p, 409); return; }
    if (p.lastError && (p.lastError.kind === "auth" || p.lastError.kind === "rejected")) return; // needs a tap or a new edit
    const sentRev = p.rev;
    const forced = forcedNow(id, p);
    const base = forced ? undefined : p.base;
    clearFollowTimer(p); // this PUT carries everything up to now
    p.inFlight = true;
    notify();
    let out: Outcome;
    try {
      out = await deps.send(id, base);
    } catch (e) {
      out = outcomeFromError(e);
    }
    p.inFlight = false;
    if (out.ok) {
      p.ackedRev = Math.max(p.ackedRev, sentRev);
      p.ackSeq += 1;
      // A reply without a revision (older server) means "unknown": the next
      // PUT goes without a base, i.e. the legacy unconditional upsert.
      p.base = typeof out.updatedAt === "string" ? out.updatedAt : undefined;
      p.sendAttempts = 0;
      p.staleRounds = 0;
      p.needsReread = false;
      p.lastError = null;
      if (forced && p.read !== "ok") {
        // A deliberate reset landed: the server now holds exactly this local
        // state, so local is authoritative and later edits may save.
        clearReadTimer(p);
        p.read = "ok";
        p.readAttempts = 0;
        p.readRetry = false;
      }
      if (forced) p.everOk = true;
      settleWaiters(p, true);
      notify();
      // Edits made while this PUT was in flight go next, but not as one PUT
      // per round trip during continuous editing (critic X6): at once only if
      // the store's 500 ms debounce already asked for this revision (save()
      // after the last edit) or a reset is pending; otherwise after a 500 ms
      // follow-up (not re-armed by later edits, so it cannot starve).
      if (dirty(p)) {
        if (p.saveReqRev >= p.rev || forcedNow(id, p)) void trySend(id);
        else if (p.followTimer == null) {
          p.followTimer = deps.setTimer(() => { p.followTimer = null; void trySend(id); }, SYNC_LIMITS.followUpMs);
        }
      }
      return;
    }
    const kind = failureKind(out.status);
    if (kind === "stale" && forcedNow(id, p)) {
      // a PUT with the OLD base was in flight when the child reset: do not
      // merge the server copy back in, send the reset (no base) instead
      p.staleRounds = 0;
      void trySend(id);
      return;
    }
    if (kind === "stale") {
      p.staleRounds += 1;
      if (p.staleRounds > SYNC_LIMITS.staleMaxRounds) {
        // Give up for now, visibly. Not sticky: the next edit, `online`, the
        // tab becoming visible or a tap re-reads first (needsReread), so the
        // stale base is refreshed rather than resent.
        p.lastError = { kind: "rejected", status: out.status };
        p.needsReread = true;
        p.staleRounds = 0;
        settleWaiters(p, false);
        notify();
        return;
      }
      // Another device saved first. Close the gate, re-read (which merges the
      // newer server copy INTO local), and the read's success resends.
      startReread(id, p, out.status);
      return;
    }
    p.lastError = { kind, status: out.status };
    if (kind === "transient") {
      p.sendAttempts += 1;
      if (p.sendAttempts < SYNC_LIMITS.sendMaxAttempts) {
        const held = out.retryAfterMs != null;
        const wait = held
          ? Math.min(SYNC_LIMITS.retryAfterMaxMs, Math.max(0, out.retryAfterMs as number))
          : backoffMs(p.sendAttempts, SYNC_LIMITS.sendBaseMs, SYNC_LIMITS.sendMaxMs, random);
        scheduleSend(id, p, wait, held);
      }
    }
    settleWaiters(p, false);
    notify();
  }

  function scheduleRead(id: string, p: ProjectSync, ms: number, held = false) {
    clearReadTimer(p);
    p.readHeld = held;
    p.readTimer = deps.setTimer(() => {
      p.readTimer = null;
      p.readHeld = false;
      if (p.read === "failed") { p.read = "reading"; notify(); void deps.read(id); }
    }, ms);
  }

  return {
    /** A local change happened (the store subscription). Does not send by itself. */
    markDirty(id: string) {
      const p = get(id);
      p.rev += 1;
      if (deps.isForced(id)) p.forcedRev = p.rev;
      // a new payload re-arms a 400/413 refusal (not 401/403); after a 409
      // give-up, needsReread stays set so that attempt re-reads first
      if (p.lastError?.kind === "rejected") p.lastError = null;
      notify();
    },
    /** Send now if allowed; resolves true once the current revision is acked, false if this attempt failed or is gated. */
    save(id: string): Promise<boolean> {
      const p = get(id);
      if (!dirty(p)) return Promise.resolve(true);
      p.saveReqRev = Math.max(p.saveReqRev, p.rev);
      if (deps.isForced(id)) {
        // A deliberate reset goes now, not after a pending backoff, and is
        // remembered by revision so a later retry still sends it without a
        // base (CRIT-C). A 401/403 still waits for a tap.
        p.forcedRev = Math.max(p.forcedRev, p.rev);
        clearSendTimer(p);
        p.sendAttempts = 0;
        p.needsReread = false;
        if (p.lastError && p.lastError.kind !== "auth") p.lastError = null;
      }
      if (!mayWrite(id, p)) return Promise.resolve(false);
      const done = new Promise<boolean>((resolve) => p.waiters.push({ rev: p.rev, resolve }));
      if (p.sendTimer != null || (p.lastError && (p.lastError.kind === "auth" || p.lastError.kind === "rejected"))) {
        settleWaiters(p, false); // backing off or refused: do not jump the queue
      } else {
        void trySend(id);
      }
      return done;
    },
    /** A read is starting. Returns true when it is a MID-SESSION reconcile,
     *  so the merge keeps this tab's step (studentMerge midSession): a read
     *  failed, a save failed with unacked work, or a 409 came back in this
     *  tab, AND the local step means something: this tab once had an
     *  authoritative copy, or the child picked the step here. A placeholder
     *  that never saw a good read takes the server's step (CRIT-A2). */
    readStarted(id: string): boolean {
      const p = get(id);
      clearReadTimer(p);
      p.read = "reading";
      p.readStartAckSeq = p.ackSeq;
      p.readStartRev = p.rev;
      notify();
      return midSessionNow(p);
    },
    /** Call when the read's merge is APPLIED (fix round 3). `apply: false`:
     *  a reset happened after this read started, or one is still unacked,
     *  so the server copy it carries is older than the reset and must not
     *  be merged back in. `midSession`: decided now, not at read start, so a
     *  step the child picked while the read was in flight counts (X8). */
    mergePlan(id: string): { apply: boolean; midSession: boolean } {
      const p = get(id);
      const outrunByReset = forcedNow(id, p) || p.forcedRev > p.readStartRev;
      return { apply: !outrunByReset, midSession: midSessionNow(p) };
    },
    /** The child picked a step in this tab (not the page's own fallback pick). */
    notePosition(id: string) {
      get(id).positionChosen = true;
    },
    /** The read was authoritative (a row merged into local, or a real no-row). Opens the write gate.
     *  `pushLocal`: on a real no-row, the local copy holds progress the server
     *  has never seen (a reload after failed saves): mark it dirty so the
     *  insert goes out without waiting for another edit (CRIT-D). */
    readSucceeded(id: string, base: string | null | undefined, opts: { pushLocal?: boolean } = {}) {
      const p = get(id);
      clearReadTimer(p);
      if (base === null && opts.pushLocal) p.rev += 1;
      p.read = "ok";
      p.everOk = true;
      p.readRetry = false;
      // A PUT acked while this read was in flight carries a revision at least
      // as new as the one this read saw; keep it (worst case one more 409).
      if (p.ackSeq === p.readStartAckSeq) p.base = base;
      p.readAttempts = 0;
      p.readAuthBlocked = false;
      p.reconcile = false;
      if (p.lastError?.kind === "stale") p.lastError = null;
      // A good read proves the server answers: a plain transient backoff (not
      // a server Retry-After) is sent now rather than after its timer.
      if (p.sendTimer != null && !p.sendHeld && p.lastError?.kind === "transient") {
        clearSendTimer(p);
        p.sendAttempts = 0;
      }
      notify();
      if (dirty(p)) void trySend(id);
    },
    /** The read failed or was ambiguous. The gate stays shut; retry with backoff. */
    readFailed(id: string, out: Outcome) {
      const p = get(id);
      p.read = "failed";
      p.reconcile = true;
      p.readRetry = true;
      const status = out.ok ? 0 : out.status;
      const kind = failureKind(status);
      if (kind === "auth") {
        p.readAuthBlocked = true; // 401 re-auth bounce owns this; no blind retry
      } else {
        p.readAttempts += 1;
        if (p.readAttempts < SYNC_LIMITS.readMaxAttempts) {
          const ra = !out.ok ? out.retryAfterMs : null;
          scheduleRead(id, p, ra != null
            ? Math.min(SYNC_LIMITS.retryAfterMaxMs, Math.max(0, ra))
            : backoffMs(p.readAttempts, SYNC_LIMITS.readBaseMs, SYNC_LIMITS.readMaxMs, random), ra != null);
        }
      }
      settleWaiters(p, false);
      notify();
    },
    /** `online`, tab visible (manual=false) or a tap on the chip (manual=true). */
    retryAll(opts: { manual: boolean }) {
      for (const [id, p] of Array.from(projects.entries())) {
        if (p.read === "failed" && (opts.manual || !p.readAuthBlocked)) {
          if (!opts.manual && p.readHeld && p.readTimer != null) continue; // honour the server's Retry-After
          clearReadTimer(p);
          p.readAttempts = 0;
          p.read = "reading";
          notify();
          void deps.read(id);
          continue;
        }
        if (!dirty(p) || p.inFlight || !mayWrite(id, p)) continue;
        if (p.needsReread && !forcedNow(id, p)) {
          // 409 give-up: refresh the base by re-reading, on a tap AND on online/visible
          clearSendTimer(p);
          p.sendAttempts = 0;
          p.staleRounds = 0;
          startReread(id, p, 409);
          continue;
        }
        if (!opts.manual && p.lastError && (p.lastError.kind === "auth" || p.lastError.kind === "rejected")) continue;
        if (!opts.manual && !p.lastError) continue; // a normal pending edit: the debounce owns it
        if (!opts.manual && p.sendHeld && p.sendTimer != null) continue; // honour the server's Retry-After (429 or 5xx)
        clearSendTimer(p);
        clearFollowTimer(p);
        p.sendAttempts = 0;
        p.staleRounds = 0;
        p.lastError = null;
        void trySend(id);
      }
      notify();
    },
    /** Best-effort send of every dirty, writable project (tab hide / close). Skips in-flight and refused ones. */
    flushAll() {
      for (const [id, p] of Array.from(projects.entries())) {
        if (!dirty(p) || p.inFlight || !mayWrite(id, p)) continue;
        if (p.lastError && (p.lastError.kind === "auth" || p.lastError.kind === "rejected")) continue;
        // a pending follow-up is jumped (the tab is going away); a pending
        // backoff timer (Retry-After) is respected: trySend returns early
        void trySend(id);
      }
    },
    getSnapshot(): SyncSnapshot { return snapshot; },
    subscribe(fn: () => void): () => void {
      listeners.add(fn);
      return () => { listeners.delete(fn); };
    },
    /** test/debug: the internal view of one project */
    inspect(id: string) {
      const p = get(id);
      return { rev: p.rev, ackedRev: p.ackedRev, dirty: dirty(p), inFlight: p.inFlight, base: p.base, read: p.read, lastError: p.lastError, sendAttempts: p.sendAttempts, readAttempts: p.readAttempts, pendingSendTimer: p.sendTimer != null, pendingReadTimer: p.readTimer != null, pendingFollowUp: p.followTimer != null, needsReread: p.needsReread, reconcile: p.reconcile, everOk: p.everOk, forcedRev: p.forcedRev };
    },
  };
}

export type StudentSync = ReturnType<typeof createStudentSync>;
