/**
 * PR-R0 student save safety, headless (node --test via tsx, see root
 * package.json test:client). Drives the REAL read classifier, the REAL save
 * queue and the REAL student merge (lib/studentMerge.ts) with fake timers and a
 * scripted server. The same queue against the real Express route over real HTTP
 * is in api/_routes/playProgress.test.ts.
 */
import { test } from "node:test";
import assert from "node:assert/strict";
import {
  classifyProgressRead,
  runStudentRead,
  createStudentSync,
  parseRetryAfter,
  failureKind,
  SYNC_LIMITS,
  hasLocalProgress,
  type Outcome,
} from "./studentSync";
import { mergeStudentServerState, mergeChat, clampClearToServer } from "./studentMerge";

const tick = () => new Promise<void>((r) => setImmediate(r));
async function settle(n = 5) { for (let i = 0; i < n; i++) await tick(); }

function fakeClock() {
  let now = 0;
  let id = 0;
  const timers = new Map<number, { at: number; fn: () => void }>();
  return {
    setTimer: (fn: () => void, ms: number) => { const i = ++id; timers.set(i, { at: now + ms, fn }); return i; },
    clearTimer: (t: unknown) => { timers.delete(t as number); },
    pending: () => timers.size,
    async advance(ms: number) {
      const target = now + ms;
      for (;;) {
        const next = Array.from(timers.entries()).filter(([, t]) => t.at <= target).sort((a, b) => a[1].at - b[1].at)[0];
        if (!next) break;
        now = next[1].at;
        timers.delete(next[0]);
        next[1].fn();
        await settle();
      }
      now = target;
    },
  };
}

/** A device: a local project, a scripted server, and the real queue. */
function device(opts: {
  local?: Record<string, unknown>;
  send?: (body: Record<string, unknown>, base: string | null | undefined) => Promise<Outcome>;
  read?: () => Promise<unknown>;
} = {}) {
  const clock = fakeClock();
  const state = { local: (opts.local ?? { projectId: "L1", completedTaskIds: [], completedAt: null }) as Record<string, any> };
  const sent: { body: Record<string, unknown>; base: string | null | undefined }[] = [];
  let reads = 0;
  let forced = false;
  const sync = createStudentSync({
    send: async (_id, base) => {
      const body = JSON.parse(JSON.stringify(state.local)); // synchronous snapshot, like the store
      sent.push({ body, base });
      return opts.send ? opts.send(body, base) : { ok: true, updatedAt: `rev-${sent.length}` };
    },
    read: async (id) => {
      reads += 1;
      sync.readStarted(id);
      const r = await runStudentRead(id, {
        fetchProgress: opts.read ?? (async () => ({ progress: null })),
        apply: (server, meta) => {
          // as the store (fix round 3): the plan is decided when the merge applies
          const plan = sync.mergePlan(id);
          if (!plan.apply) return;
          state.local = mergeStudentServerState(state.local as any, { projectId: id } as any, server as any, id, {},
            { midSession: plan.midSession, serverTime: meta.updatedAt ? Date.parse(meta.updatedAt) : null }) as any;
          sync.markDirty(id); // the store's set() makes the subscription do this
        },
      });
      if (r.ok) sync.readSucceeded(id, r.base);
      else sync.readFailed(id, r.failure);
    },
    isForced: () => forced,
    setTimer: clock.setTimer,
    clearTimer: clock.clearTimer,
    random: () => 0.5, // no jitter: exact delays
  });
  const edit = (patch: Record<string, unknown>) => { state.local = { ...state.local, ...patch }; sync.markDirty("L1"); };
  return { clock, state, sent, sync, edit, reads: () => reads, setForced: (v: boolean) => { forced = v; } };
}

const httpError = (status: number, retryAfterMs: number | null = null) =>
  Object.assign(new Error(`play api ${status}`), { status, retryAfterMs });

// ── the read classifier ───────────────────────────────────────────────

test("classifyProgressRead: only { progress: null } is a real no-row", () => {
  assert.deepEqual(classifyProgressRead({ progress: null }, "L1"), { kind: "none" });
  assert.equal(classifyProgressRead(null, "L1").kind, "ambiguous"); // non-JSON 200 (playRequest returns null)
  assert.equal(classifyProgressRead("<!doctype html>", "L1").kind, "ambiguous");
  assert.equal(classifyProgressRead({}, "L1").kind, "ambiguous");
  assert.equal(classifyProgressRead({ error: "x" }, "L1").kind, "ambiguous");
  assert.equal(classifyProgressRead({ progress: [] }, "L1").kind, "ambiguous");
  assert.equal(classifyProgressRead({ progress: { project_id: "OTHER", updated_at: "t" } }, "L1").kind, "ambiguous");
  assert.deepEqual(classifyProgressRead({ progress: { project_id: "L1", updated_at: "t1" } }, "L1"), { kind: "row", updatedAt: "t1" });
  // a legacy alias resolves through the same canonical map the client uses
  const canon = (id: string) => (id === "old" ? "new" : id);
  assert.equal(classifyProgressRead({ progress: { project_id: "new", updated_at: "t" } }, "old", canon).kind, "row");
});

test("runStudentRead: a thrown 503 or timeout never applies anything and reports the failure", async () => {
  let applied = 0;
  const r503 = await runStudentRead("L1", { fetchProgress: async () => { throw httpError(503); }, apply: () => { applied++; } });
  assert.deepEqual(r503, { ok: false, failure: { ok: false, status: 503, retryAfterMs: null } });
  const rTimeout = await runStudentRead("L1", { fetchProgress: async () => { throw Object.assign(new Error("took too long"), { status: 0, timeout: true }); }, apply: () => { applied++; } });
  assert.equal(rTimeout.ok, false);
  const rNet = await runStudentRead("L1", { fetchProgress: async () => { throw new TypeError("Failed to fetch"); }, apply: () => { applied++; } });
  assert.deepEqual(rNet, { ok: false, failure: { ok: false, status: 0, retryAfterMs: null } });
  const rHtml = await runStudentRead("L1", { fetchProgress: async () => null, apply: () => { applied++; } });
  assert.equal(rHtml.ok, false);
  assert.equal(applied, 0);
});

// ── (a) failed read, fresh device: no PUT ─────────────────────────────

test("(a) failed read on a FRESH device: the empty placeholder is never PUT", async () => {
  const d = device({ read: async () => { throw httpError(503); } });
  d.sync.markDirty("L1"); // ensureProject's placeholder
  // the store's loadProject: readStarted -> runStudentRead -> readFailed
  d.sync.readStarted("L1");
  const r = await runStudentRead("L1", { fetchProgress: async () => { throw httpError(503); }, apply: () => assert.fail("must not merge") });
  assert.equal(r.ok, false);
  if (!r.ok) d.sync.readFailed("L1", r.failure);
  assert.equal(await d.sync.save("L1"), false); // takePendingFlush / debounce / completion exit
  d.sync.flushAll(); // tab hidden / closing
  d.sync.retryAll({ manual: false }); // 'online': retries the READ, not a write
  await settle();
  await d.clock.advance(10 * 60_000); // every read retry fails too
  assert.equal(d.sent.length, 0, "no PUT may leave before an authoritative read");
  assert.ok(d.reads() >= 2, "the read is retried");
  assert.equal(d.sync.getSnapshot().unsynced, true, "the child sees Not saved yet");
});

// ── (b) failed read, stale-local device: no PUT, local work kept ──────

test("(b) failed read on a STALE-LOCAL device: no PUT, local work kept and editable, then reconciled", async () => {
  const server = { project_id: "L1", updated_at: "srv-2", extra: { completedTaskIds: ["t1", "t2", "t3"], completedAt: 111, currentTaskId: "t4" } };
  let up = false;
  const d = device({
    local: { projectId: "L1", completedTaskIds: ["t1"], completedAt: null, codeBuffers: { "a.py": "print(1)" } },
    read: async () => { if (!up) throw httpError(500); return { progress: server }; },
  });
  d.sync.markDirty("L1"); // the persisted local copy echoed on boot
  d.sync.readStarted("L1");
  const r = await runStudentRead("L1", { fetchProgress: async () => { throw httpError(500); }, apply: () => assert.fail("must not merge") });
  if (!r.ok) d.sync.readFailed("L1", r.failure);
  // the child keeps working locally while the cloud is unreachable
  d.edit({ codeBuffers: { "a.py": "print(2)" } });
  assert.equal(await d.sync.save("L1"), false);
  await d.clock.advance(1_000);
  assert.equal(d.sent.length, 0, "stale local [t1] must not overwrite the server's [t1,t2,t3]");
  assert.deepEqual(d.state.local.codeBuffers, { "a.py": "print(2)" }, "local work kept");
  // the server comes back: the next retry reads, merges, then saves the union
  up = true;
  await d.clock.advance(SYNC_LIMITS.readMaxMs);
  await settle();
  assert.equal(d.sent.length >= 1, true);
  const last = d.sent[d.sent.length - 1];
  assert.deepEqual(last.body.completedTaskIds, ["t1", "t2", "t3"]);
  assert.equal(last.body.completedAt, 111);
  assert.deepEqual(last.body.codeBuffers, { "a.py": "print(2)" });
  assert.equal(last.base, "srv-2", "the save carries the revision it reconciled against");
  assert.equal(d.sync.getSnapshot().unsynced, false);
});

// ── (c) legitimate no-row: a brand-new lesson initialises ─────────────

test("(c) authoritative no-row: the new lesson initialises and saves with base null", async () => {
  const d = device({ read: async () => ({ progress: null }) });
  d.sync.markDirty("L1");
  d.sync.readStarted("L1");
  const r = await runStudentRead("L1", { fetchProgress: async () => ({ progress: null }), apply: () => assert.fail("nothing to merge") });
  assert.deepEqual(r, { ok: true, base: null });
  if (r.ok) d.sync.readSucceeded("L1", r.base);
  await settle();
  assert.equal(d.sent.length, 1);
  assert.equal(d.sent[0].base, null, "base null = insert only, never overwrite a row that appeared since");
  assert.equal(d.sync.inspect("L1").dirty, false);
  assert.equal(d.sync.inspect("L1").base, "rev-1");
});

// ── (d) offline, then recovery ────────────────────────────────────────

test("(d) offline then 'online': the read reconciles first, then the save goes", async () => {
  let online = false;
  const order: string[] = [];
  const d = device({
    read: async () => { order.push("read"); if (!online) throw new TypeError("Failed to fetch"); return { progress: { project_id: "L1", updated_at: "srv-1", extra: { completedTaskIds: ["t1"] } } }; },
    send: async () => { order.push("put"); return { ok: true, updatedAt: "srv-2" }; },
  });
  d.edit({ completedTaskIds: ["t2"] });
  d.sync.readStarted("L1");
  const r = await runStudentRead("L1", { fetchProgress: async () => { throw new TypeError("Failed to fetch"); }, apply: () => {} });
  if (!r.ok) d.sync.readFailed("L1", r.failure);
  assert.equal(d.sync.getSnapshot().unsynced, true);
  online = true;
  d.sync.retryAll({ manual: false }); // window 'online'
  await settle();
  assert.deepEqual(order.slice(-2), ["read", "put"]);
  assert.deepEqual(d.sent[0].body.completedTaskIds, ["t2", "t1"], "local and server both kept");
  assert.equal(d.sync.getSnapshot().unsynced, false);
});

// ── (e) edits during an in-flight save are sent after ─────────────────

test("(e) an edit made while a PUT is in flight is kept and sent next; dirty until that revision is acked", async () => {
  const gates: ((o: Outcome) => void)[] = [];
  const d = device({ send: () => new Promise<Outcome>((res) => gates.push(res)) });
  d.sync.readSucceeded("L1", null);
  d.edit({ completedTaskIds: ["t1"] });
  void d.sync.save("L1");
  await settle();
  assert.equal(d.sent.length, 1);
  d.edit({ completedTaskIds: ["t1", "t2"] }); // child keeps going while the PUT is out
  void d.sync.save("L1"); // the debounce fires again: must NOT start a second, parallel PUT
  await settle();
  assert.equal(d.sent.length, 1, "one PUT in flight per project");
  gates[0]({ ok: true, updatedAt: "r1" });
  await settle();
  assert.equal(d.sync.inspect("L1").dirty, true, "the ack covers the OLD revision only");
  assert.equal(d.sent.length, 2, "the newer edit goes next");
  assert.deepEqual(d.sent[1].body.completedTaskIds, ["t1", "t2"]);
  assert.equal(d.sent[1].base, "r1", "chained on the revision the first PUT produced");
  gates[1]({ ok: true, updatedAt: "r2" });
  await settle();
  assert.equal(d.sync.inspect("L1").dirty, false);
});

// ── (f) completion before ACK survives a failed PUT ───────────────────

test("(f) a completion whose PUT fails stays dirty and is retried until it lands", async () => {
  let fail = true;
  const d = device({ send: async () => (fail ? { ok: false, status: 503 } : { ok: true, updatedAt: "r9" }) });
  d.sync.readSucceeded("L1", "r0");
  d.edit({ completedTaskIds: ["t1", "t2", "t3"], completedAt: 1234 });
  const first = await d.sync.save("L1"); // the lesson-end exit awaits this, then navigates
  assert.equal(first, false);
  assert.equal(d.sync.inspect("L1").dirty, true, "NOT cleared on failure (pre-R0 deleted it before the save finished)");
  assert.equal(d.sync.getSnapshot().unsynced, true);
  fail = false;
  await d.clock.advance(SYNC_LIMITS.sendBaseMs); // first backoff step
  assert.equal(d.sent.length, 2);
  assert.equal(d.sent[1].body.completedAt, 1234);
  assert.equal(d.sync.inspect("L1").dirty, false);
  assert.equal(d.sync.getSnapshot().unsynced, false);
});

test("(f) the merge never un-completes: a completion on either side survives a read", () => {
  const local = { projectId: "L1", completedTaskIds: ["t1", "t2", "t3"], completedAt: 1234, wonTaskIds: ["t3"], xpAwardedTaskIds: ["t3"] } as any;
  const server = { completedTaskIds: ["t1"], completedAt: null, wonTaskIds: ["t1"], xpAwardedTaskIds: ["t1"], currentTaskId: "t2" } as any;
  const m = mergeStudentServerState(local, { projectId: "L1" } as any, server, "L1", {});
  assert.equal(m.completedAt, 1234);
  assert.deepEqual(m.completedTaskIds, ["t1", "t2", "t3"]);
  assert.deepEqual(m.wonTaskIds, ["t3", "t1"]);
  assert.deepEqual(m.xpAwardedTaskIds, ["t3", "t1"]);
  const m2 = mergeStudentServerState({ ...local, completedAt: null } as any, { projectId: "L1" } as any, { ...server, completedAt: 99 }, "L1", {});
  assert.equal(m2.completedAt, 99);
});

// ── (g) two devices, stale save: the queue side of the 409 ────────────

test("(g) a 409 stale_progress closes the gate, re-reads, merges the newer copy, then resends", async () => {
  let rev = "B-2";
  const serverBlob = { completedTaskIds: ["t1", "t2", "t3"], completedAt: 555 };
  const d = device({
    local: { projectId: "L1", completedTaskIds: ["t1"], completedAt: null },
    send: async (body, base) => {
      if (base !== rev) return { ok: false, status: 409 };
      rev = "A-3";
      return { ok: true, updatedAt: rev };
    },
    read: async () => ({ progress: { project_id: "L1", updated_at: rev, extra: serverBlob } }),
  });
  d.sync.readSucceeded("L1", "A-1"); // device A hydrated long ago
  d.edit({ codeBuffers: { "x.py": "A's edit" } });
  await d.sync.save("L1");
  await settle(10);
  assert.equal(d.sent[0].base, "A-1");
  assert.equal(d.reads(), 1, "409 triggers a re-read, not a blind resend");
  const last = d.sent[d.sent.length - 1];
  assert.equal(last.base, "B-2");
  assert.deepEqual(last.body.completedTaskIds, ["t1", "t2", "t3"], "B's progress is kept");
  assert.equal(last.body.completedAt, 555);
  assert.deepEqual(last.body.codeBuffers, { "x.py": "A's edit" }, "A's edit is kept");
  assert.equal(d.sync.inspect("L1").dirty, false);
  assert.equal(d.sync.getSnapshot().unsynced, false);
});

test("(g) repeated 409s are bounded: the queue gives up visibly instead of spinning", async () => {
  const d = device({
    send: async () => ({ ok: false, status: 409 }),
    read: async () => ({ progress: { project_id: "L1", updated_at: "x", extra: {} } }),
  });
  d.sync.readSucceeded("L1", "old");
  d.edit({ a: 1 });
  await d.sync.save("L1");
  await settle(40);
  assert.equal(d.sent.length, SYNC_LIMITS.staleMaxRounds + 1);
  assert.equal(d.sync.getSnapshot().unsynced, true);
});

// ── (j) Retry-After honoured; no blind retry on 401/403/400/413 ───────

test("(j) 429 with Retry-After: no resend before it elapses, one resend after", async () => {
  let n = 0;
  const d = device({ send: async () => (++n === 1 ? { ok: false, status: 429, retryAfterMs: 7_000 } : { ok: true, updatedAt: "r" }) });
  d.sync.readSucceeded("L1", "r0");
  d.edit({ a: 1 });
  await d.sync.save("L1");
  await d.clock.advance(6_999);
  assert.equal(d.sent.length, 1);
  d.sync.flushAll(); // tab hidden: must still respect the server's Retry-After
  d.sync.retryAll({ manual: false }); // visible: same
  await settle();
  assert.equal(d.sent.length, 1);
  await d.clock.advance(1);
  assert.equal(d.sent.length, 2);
  assert.equal(d.sync.inspect("L1").dirty, false);
});

test("(j) 503 backoff grows exponentially and is capped in attempts", async () => {
  const d = device({ send: async () => ({ ok: false, status: 503 }) });
  d.sync.readSucceeded("L1", "r0");
  d.edit({ a: 1 });
  await d.sync.save("L1");
  await d.clock.advance(SYNC_LIMITS.sendBaseMs - 1);
  assert.equal(d.sent.length, 1);
  await d.clock.advance(1);
  assert.equal(d.sent.length, 2);
  await d.clock.advance(2 * SYNC_LIMITS.sendBaseMs);
  assert.equal(d.sent.length, 3);
  await d.clock.advance(24 * 60 * 60_000);
  assert.equal(d.sent.length, SYNC_LIMITS.sendMaxAttempts, "capped");
  assert.equal(d.sync.inspect("L1").dirty, true);
  assert.equal(d.sync.getSnapshot().unsynced, true);
  d.sync.retryAll({ manual: false }); // 'online' re-arms a transient failure
  await settle();
  assert.equal(d.sent.length, SYNC_LIMITS.sendMaxAttempts + 1);
});

for (const status of [401, 403]) {
  test(`(j) ${status}: no automatic retry (timers, online, visible); only a tap retries`, async () => {
    const d = device({ send: async () => ({ ok: false, status }) });
    d.sync.readSucceeded("L1", "r0");
    d.edit({ a: 1 });
    await d.sync.save("L1");
    await d.clock.advance(60 * 60_000);
    d.sync.retryAll({ manual: false });
    d.sync.flushAll();
    d.edit({ a: 2 }); // a new edit does not re-arm an auth refusal either
    await d.sync.save("L1");
    await settle();
    assert.equal(d.sent.length, 1, "no blind retry");
    assert.equal(d.sync.getSnapshot().unsynced, true, "kept visible as unsynced");
    d.sync.retryAll({ manual: true });
    await settle();
    assert.equal(d.sent.length, 2, "the child's tap retries");
  });
}

for (const status of [400, 413]) {
  test(`(j) ${status}: no automatic retry; the next edit (a new payload) re-arms one attempt`, async () => {
    const d = device({ send: async () => ({ ok: false, status }) });
    d.sync.readSucceeded("L1", "r0");
    d.edit({ a: 1 });
    await d.sync.save("L1");
    await d.clock.advance(60 * 60_000);
    d.sync.retryAll({ manual: false });
    await settle();
    assert.equal(d.sent.length, 1);
    assert.equal(d.sync.getSnapshot().unsynced, true);
    d.edit({ a: 2 });
    await d.sync.save("L1");
    assert.equal(d.sent.length, 2);
  });
}

test("(j) Retry-After parsing: seconds and HTTP dates", () => {
  assert.equal(parseRetryAfter("7"), 7_000);
  assert.equal(parseRetryAfter(null), null);
  assert.equal(parseRetryAfter("soon"), null);
  assert.equal(parseRetryAfter(new Date(10_000).toUTCString(), 4_000), 6_000);
  assert.equal(failureKind(0), "transient");
  assert.equal(failureKind(408), "transient");
  assert.equal(failureKind(429), "transient");
  assert.equal(failureKind(502), "transient");
  assert.equal(failureKind(401), "auth");
  assert.equal(failureKind(403), "auth");
  assert.equal(failureKind(409), "stale");
  assert.equal(failureKind(413), "rejected");
});

// ── chip + reset ──────────────────────────────────────────────────────

test("the chip stays hidden on an ordinary autosave (no failure, nothing to show)", async () => {
  let release: (o: Outcome) => void = () => {};
  const d = device({ send: () => new Promise<Outcome>((r) => { release = r; }) });
  d.sync.readSucceeded("L1", null);
  d.edit({ a: 1 });
  void d.sync.save("L1");
  await settle();
  assert.equal(d.sync.getSnapshot().unsynced, false, "dirty and in flight is normal, not a failure");
  release({ ok: true, updatedAt: "r1" });
  await settle();
  assert.equal(d.sync.getSnapshot().unsynced, false);
});

test("a deliberate reset may write before any read, without a base, and then opens the gate", async () => {
  const d = device();
  d.setForced(true);
  d.edit({ completedTaskIds: [], completedAt: null });
  assert.equal(await d.sync.save("L1"), true);
  assert.equal(d.sent[0].base, undefined, "reset = legacy unconditional write");
  d.setForced(false);
  d.edit({ completedTaskIds: ["t1"] });
  assert.equal(await d.sync.save("L1"), true, "after the reset landed, local is authoritative");
});

// ── fix round 1 (critic) ──────────────────────────────────────────────

test("C1 merge: lists the child adds to are combined, never replaced by the server copy", () => {
  const local = { projectId: "L1", completedTaskIds: ["t1"], assetIds: ["img-1", "img-NEW"], outputIds: ["o1"],
    checkpointsSeen: ["c1", "c2"], whiteboardSnapshots: [{ url: "u1", ts: 1 }, { url: "u2", ts: 2 }],
    taskAttempts: { t1: 3, t2: 1 }, currentTaskId: "t4", chatMessages: [{ role: "user", text: "a" }, { role: "user", text: "b" }], introSeen: true };
  const server = { completedTaskIds: ["t1"], assetIds: ["img-1", "img-S"], outputIds: ["o2"], checkpointsSeen: ["c1"],
    whiteboardSnapshots: [{ url: "u1", ts: 1 }, { url: "uS", ts: 3 }], taskAttempts: { t1: 2, t2: 5 },
    currentTaskId: "t3", chatMessages: [{ role: "user", text: "a" }], introSeen: false };
  for (const midSession of [false, true]) {
    const m = mergeStudentServerState(local as any, { projectId: "L1" } as any, server as any, "L1", {}, { midSession }) as any;
    assert.deepEqual([...m.assetIds].sort(), ["img-1", "img-NEW", "img-S"]);
    assert.deepEqual([...m.outputIds].sort(), ["o1", "o2"]);
    assert.deepEqual([...m.checkpointsSeen].sort(), ["c1", "c2"]);
    assert.deepEqual(m.whiteboardSnapshots.map((w: { url: string }) => w.url), ["u1", "u2", "uS"]);
    assert.deepEqual(m.taskAttempts, { t1: 3, t2: 5 });
    // fix round 2: chat is a union and introSeen an OR on EVERY read
    assert.equal(m.chatMessages.length, 2, "chat kept (union)");
    assert.equal(m.introSeen, true);
    if (midSession) {
      assert.equal(m.currentTaskId, "t4", "mid-session: the child stays on their step");
    } else {
      assert.equal(m.currentTaskId, "t3", "page load: the server's step, as before R0");
    }
  }
});

test("C1 the queue marks a read as mid-session only after a failed read or a 409 in this tab", async () => {
  const d = device({ read: async () => ({ progress: null }) });
  assert.equal(d.sync.readStarted("L1"), false, "the first page-load read is not a reconcile");
  d.sync.readFailed("L1", { ok: false, status: 503 });
  // fix round 2 (CRIT-A2): a tab that never had a good read keeps its step
  // only if the child picked it here
  assert.equal(d.sync.readStarted("L1"), false, "after a failure, a never-read placeholder takes the server's step");
  d.sync.notePosition("L1");
  assert.equal(d.sync.readStarted("L1"), true, "unless the child picked the step in this tab");
  d.sync.readSucceeded("L1", null);
  assert.equal(d.sync.readStarted("L1"), false, "a success clears it");
  d.sync.readSucceeded("L1", null);
  d.sync.readFailed("L1", { ok: false, status: 503 });
  assert.equal(d.sync.readStarted("L1"), true, "after a good read in this tab, a later failure makes the next read mid-session");
  d.sync.readSucceeded("L1", null);
  let n = 0;
  const e = device({ send: async () => (++n === 1 ? { ok: false, status: 409 } : { ok: true, updatedAt: "r2" }),
    read: async () => ({ progress: { project_id: "L1", updated_at: "r1", extra: {} } }) });
  e.sync.readSucceeded("L1", "r0");
  assert.equal(e.sync.inspect("L1").reconcile, false);
  e.edit({ a: 1 });
  await e.sync.save("L1");
  await settle(10);
  assert.equal(e.reads(), 1, "the 409 re-read ran (as a reconcile, see playProgress C1 409 variant)");
  assert.equal(e.sync.inspect("L1").reconcile, false, "and cleared once it succeeded");
});

test("C1 overlap, exact: the GET is served before an ACK and answers after it; the older base is ignored", async () => {
  let ackGate!: () => void;
  const ackReady = new Promise<void>((r) => { ackGate = r; });
  const d = device({ send: async () => { await ackReady; return { ok: true, updatedAt: "r2" }; } });
  d.sync.readSucceeded("L1", "r1");
  d.edit({ a: 1 });
  const saved = d.sync.save("L1"); // PUT in flight (base r1)
  await settle();
  d.sync.readStarted("L1"); // a re-entry read starts while the PUT is in flight
  ackGate(); // the PUT acks r2 ...
  assert.equal(await saved, true);
  assert.equal(d.sync.inspect("L1").base, "r2");
  d.sync.readSucceeded("L1", "r1"); // ... then the read answers with what it saw before the ACK
  assert.equal(d.sync.inspect("L1").base, "r2", "an older base must not replace the acked one");
});

test("C2 after a 409 give-up, a fresh edit re-reads and saves without a tap; so do online/visible", async () => {
  let rev = "srv-0";
  let storm = SYNC_LIMITS.staleMaxRounds + 1; // another writer bumps the row before each of A's first PUTs
  const d = device({
    send: async (_b, base) => {
      if (storm > 0) { storm -= 1; rev = `srv-bump-${storm}`; }
      if (base !== rev) return { ok: false, status: 409 };
      rev = `srv-A-${Math.random()}`;
      return { ok: true, updatedAt: rev };
    },
    read: async () => ({ progress: { project_id: "L1", updated_at: rev, extra: {} } }),
  });
  d.sync.readSucceeded("L1", rev);
  d.edit({ codeBuffers: { a: "1" } });
  await d.sync.save("L1");
  await settle(40);
  assert.equal(d.sync.inspect("L1").lastError?.kind, "rejected", "gave up visibly");
  assert.equal(d.sync.getSnapshot().unsynced, true);
  const readsBefore = d.reads();
  d.edit({ codeBuffers: { a: "2" } });
  await d.sync.save("L1");
  await settle(20);
  assert.ok(d.reads() > readsBefore, "the edit re-read to refresh the stale base");
  assert.equal(d.sync.inspect("L1").dirty, false, "and saved without a tap");
  assert.equal(d.sync.getSnapshot().unsynced, false);

  // same storm, then only 'online'/visible (no edit): it recovers too
  storm = SYNC_LIMITS.staleMaxRounds + 1;
  d.edit({ codeBuffers: { a: "3" } });
  await d.sync.save("L1");
  await settle(40);
  assert.equal(d.sync.inspect("L1").lastError?.kind, "rejected");
  d.sync.retryAll({ manual: false });
  await settle(20);
  assert.equal(d.sync.inspect("L1").dirty, false, "online/visible re-read and saved");
});

test("C5 a 503 (not only 429) with Retry-After is not jumped by online/visible; a tap still retries", async () => {
  let n = 0;
  const d = device({ send: async () => (++n === 1 ? { ok: false, status: 503, retryAfterMs: 30_000 } : { ok: true, updatedAt: "r" }) });
  d.sync.readSucceeded("L1", "r0");
  d.edit({ a: 1 });
  await d.sync.save("L1");
  d.sync.retryAll({ manual: false });
  d.sync.retryAll({ manual: false });
  await settle();
  assert.equal(d.sent.length, 1, "visible/online must wait out the server's Retry-After");
  await d.clock.advance(30_000);
  assert.equal(d.sent.length, 2);
  assert.equal(d.sync.inspect("L1").dirty, false);
  // a plain backoff (no Retry-After) is still skipped ahead by online/visible
  let m = 0;
  const e = device({ send: async () => (++m === 1 ? { ok: false, status: 503 } : { ok: true, updatedAt: "r" }) });
  e.sync.readSucceeded("L1", "r0");
  e.edit({ a: 1 });
  await e.sync.save("L1");
  e.sync.retryAll({ manual: false });
  await settle();
  assert.equal(e.sent.length, 2, "no server hint: back online means try now");
  // and a tap always retries, even inside a Retry-After
  let k = 0;
  const f = device({ send: async () => (++k === 1 ? { ok: false, status: 503, retryAfterMs: 30_000 } : { ok: true, updatedAt: "r" }) });
  f.sync.readSucceeded("L1", "r0");
  f.edit({ a: 1 });
  await f.sync.save("L1");
  f.sync.retryAll({ manual: true });
  await settle();
  assert.equal(f.sent.length, 2);
});

test("C5 a failed READ with Retry-After is not jumped by online/visible either", async () => {
  let n = 0;
  const d = device({ read: async () => { n += 1; if (n === 1) throw httpError(503, 20_000); return { progress: null }; } });
  await (async () => {
    d.sync.readStarted("L1");
    const r = await runStudentRead("L1", { fetchProgress: async () => { throw httpError(503, 20_000); }, apply: () => {} });
    if (!r.ok) d.sync.readFailed("L1", r.failure);
  })();
  d.sync.retryAll({ manual: false });
  await settle();
  assert.equal(d.reads(), 0, "held by Retry-After");
  await d.clock.advance(20_000);
  assert.equal(d.reads(), 1);
});

// ── fix round 2 (critic CRIT-A..D, chip) ──────────────────────────────

test("CRIT-A merge: an empty local chat never replaces the server's chat, mid-session or on load", () => {
  const chat = (n: number) => Array.from({ length: n }, (_, i) => ({ role: i % 2 ? "assistant" : "user", content: `m${i}`, ts: 1000 + i }));
  for (const midSession of [false, true]) {
    const m = mergeStudentServerState({ projectId: "L1", completedTaskIds: [], chatMessages: [] } as any, { projectId: "L1" } as any,
      { chatMessages: chat(6) } as any, "L1", {}, { midSession }) as any;
    assert.equal(m.chatMessages.length, 6, `midSession=${midSession}`);
  }
  // both sides' messages, no duplicates, oldest first
  const local = [...chat(4), { role: "user", content: "offline", ts: 5000 }];
  const m = mergeChat(local, chat(6), null);
  assert.deepEqual(m.map((x: { content: string }) => x.content), ["m0", "m1", "m2", "m3", "m4", "m5", "offline"]);
});

test("CRIT-A merge: a deliberate clear (chatClearedAt) is not undone by the union", () => {
  const old = [{ role: "user", content: "a", ts: 10 }, { role: "assistant", content: "b", ts: 11 }];
  const m = mergeStudentServerState({ projectId: "L1", completedTaskIds: [], chatMessages: [{ role: "user", content: "new", ts: 30 }], chatClearedAt: 20 } as any,
    { projectId: "L1" } as any, { chatMessages: old } as any, "L1", {}, {}) as any;
  assert.deepEqual(m.chatMessages.map((x: { content: string }) => x.content), ["new"]);
  assert.equal(m.chatClearedAt, 20);
  // and the clear on the OTHER device wins too
  const n = mergeStudentServerState({ projectId: "L1", completedTaskIds: [], chatMessages: old } as any,
    { projectId: "L1" } as any, { chatMessages: [], chatClearedAt: 20 } as any, "L1", {}, {}) as any;
  assert.deepEqual(n.chatMessages, []);
});

test("CRIT-B a re-read in the same tab after a failed save keeps the unsaved step", async () => {
  const d = device({ send: async () => ({ ok: false, status: 500 }) });
  d.sync.readSucceeded("L1", "r0");
  d.edit({ currentTaskId: "t3" });
  await d.sync.save("L1");
  assert.equal(d.sync.inspect("L1").lastError?.kind, "transient");
  assert.equal(d.sync.readStarted("L1"), true, "unacked local work: the re-open is mid-session");
});

test("CRIT-B a good read sends a plain transient backoff now (the server answers); a Retry-After is still honoured", async () => {
  let n = 0;
  const d = device({ send: async () => (++n === 1 ? { ok: false, status: 500 } : { ok: true, updatedAt: "r2" }) });
  d.sync.readSucceeded("L1", "r0");
  d.edit({ a: 1 });
  await d.sync.save("L1");
  assert.equal(d.sync.inspect("L1").pendingSendTimer, true);
  d.sync.readStarted("L1");
  d.sync.readSucceeded("L1", "r0");
  await settle();
  assert.equal(d.sent.length, 2);
  assert.equal(d.sync.inspect("L1").dirty, false);
  let m = 0;
  const e = device({ send: async () => (++m === 1 ? { ok: false, status: 503, retryAfterMs: 30_000 } : { ok: true, updatedAt: "r2" }) });
  e.sync.readSucceeded("L1", "r0");
  e.edit({ a: 1 });
  await e.sync.save("L1");
  e.sync.readStarted("L1");
  e.sync.readSucceeded("L1", "r0");
  await settle();
  assert.equal(e.sent.length, 1, "Retry-After not jumped by a read");
});

test("CRIT-C a reset made while a backoff is pending goes now, without a base; a later retry stays base-less", async () => {
  let n = 0;
  const d = device({ send: async () => (++n <= 2 ? { ok: false, status: 500 } : { ok: true, updatedAt: "r9" }) });
  d.sync.readSucceeded("L1", "r0");
  d.edit({ completedTaskIds: ["t1", "t2", "t3"] });
  await d.sync.save("L1"); // fails, backoff pending
  assert.equal(d.sync.inspect("L1").pendingSendTimer, true);
  // store.resetProject: set() (markDirty, intent not begun yet), beginResetIntent, save, endResetIntent
  d.edit({ completedTaskIds: [] });
  d.setForced(true);
  const ok = await d.sync.save("L1");
  d.setForced(false);
  assert.equal(ok, false, "the reset PUT failed too");
  assert.equal(d.sent.length, 2, "it went at once, not after the old backoff");
  assert.equal(d.sent[1].base, undefined, "without a base");
  await d.clock.advance(60_000);
  assert.equal(d.sent.length, 3);
  assert.equal(d.sent[2].base, undefined, "the retry after the intent ended is still base-less (forcedRev)");
  assert.deepEqual(d.sent[2].body.completedTaskIds, []);
  assert.equal(d.reads(), 0, "no re-read merged the reset steps back");
  assert.equal(d.sync.inspect("L1").dirty, false);
});

test("CRIT-C a 409 on a PUT that was in flight when the child reset resends the reset, no merge", async () => {
  let gate!: () => void;
  const g = new Promise<void>((r) => { gate = r; });
  let n = 0;
  const d = device({
    send: async (_b, base) => { n += 1; if (n === 1) { await g; return { ok: false, status: 409 }; } return base === undefined ? { ok: true, updatedAt: "r5" } : { ok: false, status: 409 }; },
    read: async () => ({ progress: { project_id: "L1", updated_at: "r4", extra: { completedTaskIds: ["t1", "t2"] } } }),
  });
  d.sync.readSucceeded("L1", "r0");
  d.edit({ completedTaskIds: ["t1"] });
  const first = d.sync.save("L1");
  await settle();
  d.edit({ completedTaskIds: [] });
  d.setForced(true);
  const reset = d.sync.save("L1");
  gate();
  await first;
  assert.equal(await reset, true);
  d.setForced(false);
  assert.equal(d.reads(), 0);
  assert.deepEqual(d.state.local.completedTaskIds, []);
  assert.equal(d.sent.at(-1)!.base, undefined);
});

test("CRIT-D a real no-row with completed local work inserts it without another edit; an empty placeholder does not", async () => {
  const d = device({ local: { projectId: "L1", completedTaskIds: ["t1", "t2", "t3"], completedAt: 123 } });
  assert.equal(hasLocalProgress(d.state.local), true);
  d.sync.readStarted("L1");
  d.sync.readSucceeded("L1", null, { pushLocal: hasLocalProgress(d.state.local) });
  await settle();
  assert.equal(d.sent.length, 1);
  assert.equal(d.sent[0].base, null, "as an insert");
  assert.deepEqual(d.sent[0].body.completedTaskIds, ["t1", "t2", "t3"]);
  const e = device();
  assert.equal(hasLocalProgress(e.state.local), false);
  e.sync.readSucceeded("L1", null, { pushLocal: hasLocalProgress(e.state.local) });
  await settle();
  assert.equal(e.sent.length, 0, "a placeholder still waits for the first edit");
  // a row (base is a string) never pushes by itself
  const f = device({ local: { projectId: "L1", completedTaskIds: ["t1"], completedAt: null } });
  f.sync.readSucceeded("L1", "r1", { pushLocal: true });
  await settle();
  assert.equal(f.sent.length, 0);
});

test("chip: a read retry after a failure stays unsynced and busy (no flicker); a 409 re-read is not shown", async () => {
  let n = 0;
  let release!: () => void;
  const hold = new Promise<void>((r) => { release = r; });
  const d = device({ read: async () => { n += 1; await hold; return { progress: null }; } });
  d.sync.readStarted("L1");
  d.sync.readFailed("L1", { ok: false, status: 503 });
  assert.deepEqual([d.sync.getSnapshot().unsynced, d.sync.getSnapshot().busy], [true, false]);
  d.sync.retryAll({ manual: false }); // read retry starts and is held in flight
  assert.equal(d.sync.inspect("L1").read, "reading");
  assert.deepEqual([d.sync.getSnapshot().unsynced, d.sync.getSnapshot().busy], [true, true], "chip stays, shows Saving");
  release();
  await settle();
  assert.equal(d.sync.getSnapshot().unsynced, false, "cleared by the good read");
  // the store's loadProject path (readStarted) while retrying is shown the same way
  d.sync.readFailed("L1", { ok: false, status: 503 });
  d.sync.readStarted("L1");
  assert.deepEqual([d.sync.getSnapshot().unsynced, d.sync.getSnapshot().busy], [true, true]);
  // a routine 409 re-read (no failure) is not a chip
  let k = 0;
  const e = device({ send: async () => (++k === 1 ? { ok: false, status: 409 } : { ok: true, updatedAt: "r2" }),
    read: async () => ({ progress: { project_id: "L1", updated_at: "r1", extra: {} } }) });
  e.sync.readSucceeded("L1", "r0");
  const seen: boolean[] = [];
  e.sync.subscribe(() => seen.push(e.sync.getSnapshot().unsynced));
  e.edit({ a: 1 });
  await e.sync.save("L1");
  await settle(10);
  assert.equal(seen.includes(true), false);
});

// ── fix round 3 (critic X4, X8, X6, chat clock, reset race) ───────────

test("R3-X4 merge: null (or junk) lists in a server blob do not throw and keep local progress", () => {
  const local = { projectId: "L1", completedTaskIds: ["t1"], wonTaskIds: ["t1"], taskAttempts: { t1: 2 }, checkpointsSeen: ["c1"],
    assetIds: ["img-1"], whiteboardSnapshots: [{ url: "u1", ts: 1 }], chatMessages: [{ role: "user", content: "hi", ts: 5 }] } as any;
  const server = { completedTaskIds: null, wonTaskIds: null, xpAwardedTaskIds: null, taskAttempts: null, checkpointsSeen: null,
    assetIds: null, outputIds: null, whiteboardSnapshots: null, chatMessages: null } as any;
  const m = mergeStudentServerState(local, { projectId: "L1" } as any, server, "L1", {}) as any;
  assert.deepEqual(m.completedTaskIds, ["t1"]);
  assert.deepEqual(m.wonTaskIds, ["t1"]);
  assert.deepEqual(m.taskAttempts, { t1: 2 });
  assert.deepEqual(m.checkpointsSeen, ["c1"]);
  assert.deepEqual(m.assetIds, ["img-1"]);
  assert.equal(m.whiteboardSnapshots.length, 1);
  assert.equal(m.chatMessages.length, 1);
  // and junk where a list or a map belongs
  const j = mergeStudentServerState(local, { projectId: "L1" } as any, { taskAttempts: 7, checkpointsSeen: "x", chatMessages: {} } as any, "L1", {}) as any;
  assert.deepEqual(j.taskAttempts, { t1: 2 });
  assert.deepEqual(j.checkpointsSeen, ["c1"]);
  assert.equal(j.chatMessages.length, 1);
});

test("R3-X4 a merge that THROWS is a failed read: retried, chip shown, nothing PUT, local kept; recovery saves", async () => {
  // runStudentRead resolves (never rejects) with a failure when apply throws
  const r0 = await runStudentRead("L1", {
    fetchProgress: async () => ({ progress: { project_id: "L1", updated_at: "s1", extra: { completedTaskIds: ["t1"] } } }),
    apply: () => { throw new TypeError("(list ?? []) is not iterable"); },
  });
  assert.deepEqual(r0, { ok: false, failure: { ok: false, status: 0 } });
  // the store's flow on a device with local work: readStarted, the throwing merge, readFailed
  const good = { progress: { project_id: "L1", updated_at: "s2", extra: { completedTaskIds: ["t1", "t2"] } } };
  const d = device({ local: { projectId: "L1", completedTaskIds: ["t3"], completedAt: null }, read: async () => good });
  d.sync.markDirty("L1");
  d.sync.readStarted("L1");
  const r = await runStudentRead("L1", { fetchProgress: async () => good, apply: () => { throw new TypeError("boom"); } });
  assert.equal(r.ok, false);
  if (!r.ok) d.sync.readFailed("L1", r.failure);
  const i = d.sync.inspect("L1");
  assert.equal(i.read, "failed", "not stuck in 'reading'");
  assert.equal(i.pendingReadTimer, true, "a retry is scheduled");
  assert.equal(d.sync.getSnapshot().unsynced, true, "the chip shows");
  d.edit({ codeBuffers: { a: "work" } });
  assert.equal(await d.sync.save("L1"), false);
  d.sync.flushAll();
  await settle();
  assert.equal(d.sent.length, 0, "nothing is PUT until a good read");
  assert.deepEqual(d.state.local.completedTaskIds, ["t3"], "local work kept");
  // the retry reads a blob that merges: the union goes out
  await d.clock.advance(SYNC_LIMITS.readMaxMs);
  await settle();
  assert.ok(d.sent.length >= 1);
  assert.deepEqual([...(d.sent.at(-1)!.body.completedTaskIds as string[])].sort(), ["t1", "t2", "t3"]);
  assert.equal(d.sync.getSnapshot().unsynced, false);
});

test("R3-X8 a step the child picks WHILE a slow retry read is in flight is kept (decided when the merge applies)", async () => {
  for (const childPicks of [true, false]) {
    let release!: () => void;
    const hold = new Promise<void>((r) => { release = r; });
    const d = device({
      local: { projectId: "L1", completedTaskIds: [], completedAt: null },
      read: async () => { await hold; return { progress: { project_id: "L1", updated_at: "s1", extra: { completedTaskIds: ["t1", "t2"], currentTaskId: "t9" } } }; },
    });
    d.sync.markDirty("L1"); // placeholder
    d.sync.readStarted("L1");
    d.sync.readFailed("L1", { ok: false, status: 503 }); // the load read failed
    d.edit({ currentTaskId: "t1" }); // the page's mount fallback (auto: no notePosition)
    d.sync.retryAll({ manual: false }); // the retry read starts and is held in flight
    await settle();
    assert.equal(d.sync.inspect("L1").read, "reading");
    if (childPicks) d.sync.notePosition("L1"); // setCurrentTask without auto
    d.edit({ currentTaskId: "t3" });
    release();
    await settle(10);
    assert.equal(d.state.local.currentTaskId, childPicks ? "t3" : "t9",
      childPicks ? "the child's pick during the read stays" : "an automatic step still takes the server's (CRIT-A2)");
    assert.deepEqual([...(d.state.local.completedTaskIds as string[])].sort(), ["t1", "t2"]);
  }
});

test("R3-X6 after an ACK, edits not yet debounced wait the 500 ms follow-up; a save()/flush/reset still goes at once", async () => {
  const gates: ((o: Outcome) => void)[] = [];
  const d = device({ send: () => new Promise<Outcome>((res) => gates.push(res)) });
  d.sync.readSucceeded("L1", null);
  d.edit({ a: 0 });
  void d.sync.save("L1");
  await settle();
  d.edit({ a: 1 }); // during the PUT, and the store's debounce has NOT fired for it yet
  gates[0]({ ok: true, updatedAt: "r1" });
  await settle();
  assert.equal(d.sent.length, 1, "not sent straight after the ACK");
  assert.equal(d.sync.inspect("L1").pendingFollowUp, true);
  d.edit({ a: 2 }); // a later edit does not re-arm it (no starvation)
  await d.clock.advance(SYNC_LIMITS.followUpMs - 1);
  assert.equal(d.sent.length, 1);
  await d.clock.advance(1);
  assert.equal(d.sent.length, 2, "the follow-up sends");
  assert.equal(d.sent[1].body.a, 2, "with everything up to now");
  assert.equal(d.sent[1].base, "r1");
  gates[1]({ ok: true, updatedAt: "r2" });
  await settle();
  assert.equal(d.sync.inspect("L1").dirty, false);
  // the store's debounce (save) jumps a pending follow-up
  d.edit({ a: 3 });
  void d.sync.save("L1");
  await settle();
  d.edit({ a: 4 });
  gates[2]({ ok: true, updatedAt: "r3" });
  await settle();
  assert.equal(d.sync.inspect("L1").pendingFollowUp, true);
  void d.sync.save("L1");
  await settle();
  assert.equal(d.sent.length, 4, "save() sends at once");
  assert.equal(d.sync.inspect("L1").pendingFollowUp, false);
  gates[3]({ ok: true, updatedAt: "r4" });
  await settle();
  // pagehide (flushAll) jumps it too
  d.edit({ a: 5 });
  void d.sync.save("L1");
  await settle();
  d.edit({ a: 6 });
  gates[4]({ ok: true, updatedAt: "r5" });
  await settle();
  d.sync.flushAll();
  await settle();
  assert.equal(d.sent.length, 6, "flushAll sends at once");
  assert.equal(d.sent[5].body.a, 6);
});

test("R3-X6 continuous editing during saves is about one PUT per RTT + 500 ms, not one per RTT", async () => {
  const RTT = 150; // every PUT has an edit land while it is in flight
  let clockRef!: ReturnType<typeof fakeClock>;
  const d = device({ send: () => new Promise<Outcome>((res) => { clockRef.setTimer(() => res({ ok: true, updatedAt: `r${Math.random()}` }), RTT); }) });
  clockRef = d.clock;
  d.sync.readSucceeded("L1", null);
  d.edit({ n: 0 });
  void d.sync.save("L1");
  // a child typing: an edit every 100 ms for 5 s, the store debounce never fires in between
  // (pre-fix: a PUT straight after every ACK, ~33 here)
  for (let t = 1; t <= 50; t++) { await d.clock.advance(100); d.edit({ n: t }); }
  const during = d.sent.length;
  assert.ok(during <= Math.ceil(5_000 / (RTT + SYNC_LIMITS.followUpMs)) + 1, `PUTs while editing: ${during}`);
  assert.ok(during >= 5, `but the follow-up keeps saving while editing: ${during}`);
  await d.clock.advance(2_000);
  assert.equal(d.sent.at(-1)!.body.n, 50, "the last edit lands");
  assert.equal(d.sync.inspect("L1").dirty, false);
});

test("R3 chat clock: a clear time from a clock running ahead is capped at the server time of the row that carried it", () => {
  const T = 1_793_613_600_000; // the real (server) time of the clear and of the row's write
  const ahead = T + 86_400_000; // device A's clock is a day fast
  const before = { role: "user", content: "before the clear", ts: T - 5_000 };
  const after = { role: "user", content: "typed on B after the clear", ts: T + 5_000 };
  // device B (right clock) reads A's row: the cap keeps B's newer message
  const m = mergeStudentServerState({ projectId: "L1", completedTaskIds: [], chatMessages: [before, after] } as any, { projectId: "L1" } as any,
    { chatMessages: [], chatClearedAt: ahead } as any, "L1", {}, { serverTime: T }) as any;
  assert.deepEqual(m.chatMessages.map((x: { content: string }) => x.content), ["typed on B after the clear"]);
  assert.equal(m.chatClearedAt, T, "stored capped, so B does not re-assert the skewed time");
  // device A: the store caps its own value at the ACK of the PUT that carried
  // the clear (T), so a later read (row moved on to T + 10 s) keeps B's message
  const local = (c: number) => ({ projectId: "L1", completedTaskIds: [], chatMessages: [], chatClearedAt: c }) as any;
  const a = mergeStudentServerState(local(clampClearToServer(ahead, T)!), { projectId: "L1" } as any,
    { chatMessages: [after], chatClearedAt: T } as any, "L1", {}, { serverTime: T + 10_000 }) as any;
  assert.equal(a.chatClearedAt, T);
  assert.deepEqual(a.chatMessages.map((x: { content: string }) => x.content), ["typed on B after the clear"]);
  // the read cap alone would not be enough: A still holding the raw value drops it
  const raw = mergeStudentServerState(local(ahead), { projectId: "L1" } as any,
    { chatMessages: [after], chatClearedAt: T } as any, "L1", {}, { serverTime: T + 10_000 }) as any;
  assert.deepEqual(raw.chatMessages, [], "why the ACK cap exists (documented window)");
  // the ACK glue's helper
  assert.equal(clampClearToServer(ahead, new Date(T).toISOString()), T);
  assert.equal(clampClearToServer(T - 1, new Date(T).toISOString()), T - 1, "a right clock is unchanged");
  assert.equal(clampClearToServer(ahead, "2026-11-02T10:00:00.000001+00:00"), Date.parse("2026-11-02T10:00:00.000+00:00"), "postgres microseconds parse");
  assert.equal(clampClearToServer(ahead, null), ahead, "no server time: unchanged");
  assert.equal(clampClearToServer(null, T), null);
});

test("R3 reset race: a read that started before a reset is not merged into the reset copy (answering after or before its ACK)", async () => {
  for (const ackFirst of [true, false]) {
    let ack!: () => void;
    const acked = new Promise<void>((r) => { ack = r; });
    const d = device({
      local: { projectId: "L1", completedTaskIds: ["t1", "t2"], completedAt: null },
      send: async (_b, base) => { if (base === undefined) await acked; return { ok: true, updatedAt: base === undefined ? "reset-rev" : "r1" }; },
    });
    d.sync.readSucceeded("L1", "r0");
    d.sync.readStarted("L1"); // a re-entry read is in flight ...
    const row = { progress: { project_id: "L1", updated_at: "r0", extra: { completedTaskIds: ["t1", "t2", "t3"], completedAt: 77 } } };
    let releaseRead!: () => void;
    const readHeld = new Promise<void>((r) => { releaseRead = r; });
    const reading = runStudentRead("L1", {
      fetchProgress: async () => { await readHeld; return row; },
      apply: (server, meta) => {
        const plan = d.sync.mergePlan("L1");
        if (!plan.apply) return;
        d.state.local = mergeStudentServerState(d.state.local as any, { projectId: "L1" } as any, server as any, "L1", {},
          { midSession: plan.midSession, serverTime: meta.updatedAt ? Date.parse(meta.updatedAt) : null }) as any;
        d.sync.markDirty("L1");
      },
    });
    // ... when the reset happens (store.resetProject: set(), intent, save)
    d.edit({ completedTaskIds: [], completedAt: null });
    d.setForced(true);
    const reset = d.sync.save("L1");
    d.setForced(false);
    if (ackFirst) { ack(); assert.equal(await reset, true); }
    releaseRead();
    const r = await reading;
    if (r.ok) d.sync.readSucceeded("L1", r.base);
    if (!ackFirst) { ack(); assert.equal(await reset, true); }
    await settle(10);
    assert.deepEqual(d.state.local.completedTaskIds, [], `ackFirst=${ackFirst}: the reset copy is not merged back`);
    assert.equal(d.state.local.completedAt, null);
    assert.equal(d.sync.inspect("L1").dirty, false);
    assert.deepEqual(d.sent.at(-1)!.body.completedTaskIds, []);
  }
});
