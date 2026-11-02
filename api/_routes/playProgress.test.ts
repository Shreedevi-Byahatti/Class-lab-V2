/**
 * PR-R0 save safety at the ROUTES, over REAL HTTP: the real /api/play router
 * mounted on express exactly as index.ts mounts it (safeRouter + the 4mb JSON
 * parser), on an ephemeral port, with the Supabase admin client replaced by an
 * in-memory student_progress table. The table emulates what the route relies
 * on: the (student_id, project_id) primary key (006c_tighten.sql:57) and the
 * student_progress_touch trigger that moves updated_at on every UPDATE
 * (001_classroom.sql:70-73). An injectable fault makes a query return a
 * Supabase-style { data: null, error }.
 *
 * Part 2 drives two devices, each the REAL client save queue
 * (client/src/lib/studentSync.ts) + the REAL student merge
 * (client/src/lib/studentMerge.ts), against that server over HTTP (D7).
 */
import { test, before, after, beforeEach } from "node:test";
import assert from "node:assert/strict";
import express from "express";
import type { AddressInfo } from "node:net";
import type { Server } from "node:http";
import supabaseAdmin from "../_utils/supabase.js";
import { hashToken } from "../_utils/tokens.js";
import { safeRouter } from "../_utils/asyncRoute.js";
import router from "./play.routes.js";

// The client modules are loaded at RUNTIME by a computed specifier on purpose:
// api/tsconfig.json typechecks every **/*.ts including tests, and a static
// import would pull the browser client (window, import.meta.env, React types)
// into the api typecheck. tsx loads the .ts sources directly.
type Outcome = { ok: true; updatedAt?: string | null } | { ok: false; status: number; retryAfterMs?: number | null };
const clientLib = (name: string) => import(new URL(`../../client/src/lib/${name}`, import.meta.url).href);
const { createStudentSync, runStudentRead, outcomeFromError, hasLocalProgress } = await clientLib("studentSync.ts");
const { mergeStudentServerState, clampClearToServer } = await clientLib("studentMerge.ts");

const TOKEN = "progress-route-token-0123456789";
const STUDENT = "44444444-4444-4444-4444-444444444444";
const PROJECT = "candy-shop-combos";

type Row = Record<string, unknown> & { student_id: string; project_id: string; updated_at: string };
let table = new Map<string, Row>();
let seq = 0;
const fault = { progressSelect: null as null | string, progressWrite: null as null | string, casFilterNeverMatches: false };
const writes: { op: string; filters: [string, unknown][] }[] = [];
const keyOf = (r: { student_id: unknown; project_id: unknown }) => `${r.student_id}|${r.project_id}`;
const nextStamp = () => `2026-11-02T10:00:00.${String(++seq).padStart(6, "0")}+00:00`;

function install() {
  (supabaseAdmin as { from: unknown }).from = (tableName: string) => {
    const st = {
      op: "select" as "select" | "insert" | "upsert" | "update",
      payload: null as Record<string, unknown> | null,
      filters: [] as [string, unknown][],
    };
    const match = (r: Record<string, unknown>) => st.filters.every(([k, v]) => r[k] === v);
    const exec = (): { data: unknown[] | null; error: { message: string; code?: string } | null } => {
      if (tableName === "students") {
        if (st.op !== "select") return { data: [], error: null }; // last_seen ping
        if (st.filters.some(([k, v]) => k === "token_hash" && v === hashToken(TOKEN))) {
          return {
            data: [{
              id: STUDENT, name: "Progress Kid", type: "demo", grade: null, class_id: "c1",
              deleted_at: null, token_expires_at: null,
              classes: { teacher_id: "t1", project_id: PROJECT, archived_at: null, type: "demo", unlocked_projects: [] },
            }],
            error: null,
          };
        }
        return { data: [], error: null };
      }
      if (tableName !== "student_progress") return { data: [], error: null };
      if (st.op === "select") {
        if (fault.progressSelect) return { data: null, error: { message: fault.progressSelect } };
        return { data: Array.from(table.values()).filter(match).map((r) => ({ ...r })), error: null };
      }
      writes.push({ op: st.op, filters: [...st.filters] });
      if (fault.progressWrite) return { data: null, error: { message: fault.progressWrite } };
      const p = st.payload!;
      if (st.op === "insert") {
        if (table.has(keyOf(p as Row))) {
          return { data: null, error: { message: 'duplicate key value violates unique constraint "student_progress_pkey"', code: "23505" } };
        }
        const row = { ...p, updated_at: nextStamp() } as Row;
        table.set(keyOf(row), row);
        return { data: [{ updated_at: row.updated_at }], error: null };
      }
      if (st.op === "upsert") {
        const prev = table.get(keyOf(p as Row));
        const row = { ...(prev ?? {}), ...p, updated_at: nextStamp() } as Row; // insert default or the BEFORE UPDATE trigger
        table.set(keyOf(row), row);
        return { data: [{ updated_at: row.updated_at }], error: null };
      }
      // update ... where <filters>
      if (fault.casFilterNeverMatches && st.filters.some(([k]) => k === "updated_at")) return { data: [], error: null };
      const hit = Array.from(table.values()).filter(match);
      for (const r of hit) {
        Object.assign(r, p, { updated_at: nextStamp() }); // trigger
      }
      return { data: hit.map((r) => ({ updated_at: r.updated_at })), error: null };
    };
    const q: Record<string, unknown> = {};
    q.select = () => q;
    q.insert = (p: Record<string, unknown>) => { st.op = "insert"; st.payload = p; return q; };
    q.upsert = (p: Record<string, unknown>) => { st.op = "upsert"; st.payload = p; return q; };
    q.update = (p: Record<string, unknown>) => { st.op = "update"; st.payload = p; return q; };
    q.eq = (k: string, v: unknown) => { st.filters.push([k, v]); return q; };
    for (const m of ["gte", "in", "order", "limit"]) q[m] = () => q;
    q.maybeSingle = async () => {
      const r = exec();
      return r.error ? { data: null, error: r.error } : { data: r.data?.[0] ?? null, error: null };
    };
    q.then = (res: (v: unknown) => unknown, rej?: (e: unknown) => unknown) => Promise.resolve(exec()).then(res, rej);
    return q;
  };
}

let server: Server;
let base = "";
before(async () => {
  install();
  const app = express();
  app.use(express.json({ limit: "4mb" })); // as index.ts:36
  app.use("/api/play", safeRouter(router)); // as index.ts:54
  server = app.listen(0);
  base = `http://127.0.0.1:${(server.address() as AddressInfo).port}/api/play`;
});
after(() => { server?.close(); });
const settle = async () => { for (let i = 0; i < 20; i++) await new Promise((r) => setImmediate(r)); };
beforeEach(async () => {
  await settle(); // let a previous test's queued device saves finish before the reset
  table = new Map();
  seq = 0;
  fault.progressSelect = null;
  fault.progressWrite = null;
  fault.casFilterNeverMatches = false;
  writes.length = 0;
});

const H = { "Content-Type": "application/json", "X-Student-Token": TOKEN };
async function http(method: string, path: string, body?: unknown) {
  const r = await fetch(`${base}${path}`, { method, headers: H, body: body === undefined ? undefined : JSON.stringify(body) });
  const text = await r.text();
  let json: unknown = null;
  try { json = text ? JSON.parse(text) : null; } catch { /* non-JSON */ }
  return { status: r.status, json: json as any, retryAfter: r.headers.get("retry-after") };
}
function seed(extra: Record<string, unknown>, updated_at = nextStamp()) {
  const row: Row = {
    student_id: STUDENT, project_id: PROJECT, current_task_id: (extra.currentTaskId as string) ?? null,
    completed_task_ids: (extra.completedTaskIds as string[]) ?? [], total_elapsed_ms: 0, extra, updated_at,
  };
  table.set(keyOf(row), row);
  return row;
}

// ── Part 1: GET /api/play/progress, real HTTP status codes and bodies ──

test("(i) GET /progress: a Supabase error is a 503 JSON error, never 200 { progress: null }", async () => {
  seed({ completedTaskIds: ["t1", "t2", "t3"] });
  fault.progressSelect = "connection terminated unexpectedly";
  const r = await http("GET", `/progress?projectId=${PROJECT}`);
  assert.equal(r.status, 503);
  assert.deepEqual(r.json, { error: "progress_read_failed" });
});

test("(i) GET /progress: a successful query with no row is 200 { progress: null } (authoritative no-row)", async () => {
  const r = await http("GET", `/progress?projectId=${PROJECT}`);
  assert.equal(r.status, 200);
  assert.deepEqual(r.json, { progress: null });
});

test("(i) GET /progress: a row comes back in the unchanged success shape", async () => {
  const row = seed({ completedTaskIds: ["t1"], currentTaskId: "t2" });
  const r = await http("GET", `/progress?projectId=${PROJECT}`);
  assert.equal(r.status, 200);
  assert.equal(r.json.progress.project_id, PROJECT);
  assert.equal(r.json.progress.updated_at, row.updated_at);
  assert.deepEqual(r.json.progress.extra, { completedTaskIds: ["t1"], currentTaskId: "t2" });
  assert.deepEqual(Object.keys(r.json), ["progress"]);
});

test("(i) GET /progress/all: a Supabase error is already a 500 (unchanged), a success lists rows", async () => {
  seed({ completedTaskIds: ["t1"] });
  assert.equal((await http("GET", "/progress/all")).status, 200);
  fault.progressSelect = "boom";
  const r = await http("GET", "/progress/all");
  assert.equal(r.status, 500);
  assert.deepEqual(r.json, { error: "db_error" });
});

test("(i) GET /progress without a valid token is 401 (unchanged)", async () => {
  const r = await fetch(`${base}/progress`, { headers: { "X-Student-Token": "nope-nope-nope-nope-nope" } });
  assert.equal(r.status, 401);
});

// ── Part 1b: PUT /api/play/progress over HTTP ─────────────────────────

test("(i) PUT legacy (no baseUpdatedAt): unconditional upsert, 200 { ok, updatedAt }", async () => {
  const r = await http("PUT", "/progress", { projectId: PROJECT, state: { completedTaskIds: ["t1"], completedAt: null } });
  assert.equal(r.status, 200);
  assert.equal(r.json.ok, true);
  assert.equal(typeof r.json.updatedAt, "string");
  assert.equal(writes[0].op, "upsert");
});

test("(i) PUT baseUpdatedAt=null on no row inserts; on an existing row it is 409 stale_progress and writes nothing", async () => {
  const a = await http("PUT", "/progress", { projectId: PROJECT, baseUpdatedAt: null, state: { completedTaskIds: ["t1"] } });
  assert.equal(a.status, 200);
  assert.equal(writes[0].op, "insert");
  const before = JSON.stringify(table.get(`${STUDENT}|${PROJECT}`));
  const b = await http("PUT", "/progress", { projectId: PROJECT, baseUpdatedAt: null, state: { completedTaskIds: [] } });
  assert.equal(b.status, 409);
  assert.deepEqual(b.json, { error: "stale_progress" });
  assert.equal(JSON.stringify(table.get(`${STUDENT}|${PROJECT}`)), before, "row untouched");
});

test("(i) PUT with the current base updates and returns the new revision; with an old base it is 409 and writes nothing", async () => {
  const baseRev = seed({ completedTaskIds: ["t1"] }).updated_at;
  const ok = await http("PUT", "/progress", { projectId: PROJECT, baseUpdatedAt: baseRev, state: { completedTaskIds: ["t1", "t2"] } });
  assert.equal(ok.status, 200);
  assert.notEqual(ok.json.updatedAt, baseRev);
  assert.equal(ok.json.updatedAt, table.get(`${STUDENT}|${PROJECT}`)!.updated_at);
  const stale = await http("PUT", "/progress", { projectId: PROJECT, baseUpdatedAt: baseRev, state: { completedTaskIds: [] } });
  assert.equal(stale.status, 409);
  assert.deepEqual(table.get(`${STUDENT}|${PROJECT}`)!.completed_task_ids, ["t1", "t2"]);
  const last = writes[writes.length - 1];
  assert.equal(last.op, "update");
  assert.ok(last.filters.some(([k, v]) => k === "updated_at" && v === baseRev), "the WHERE carries the base revision");
});

test("(i) PUT guard: if the updated_at filter itself misses an UNCHANGED row, the save still lands (no 409 storm); a really stale base is still 409", async () => {
  const baseRev = seed({ completedTaskIds: ["t1"] }).updated_at;
  fault.casFilterNeverMatches = true; // e.g. a timestamp representation mismatch in PostgREST
  const ok = await http("PUT", "/progress", { projectId: PROJECT, baseUpdatedAt: baseRev, state: { completedTaskIds: ["t1", "t2"] } });
  assert.equal(ok.status, 200);
  assert.deepEqual(table.get(`${STUDENT}|${PROJECT}`)!.completed_task_ids, ["t1", "t2"]);
  const stale = await http("PUT", "/progress", { projectId: PROJECT, baseUpdatedAt: baseRev, state: { completedTaskIds: [] } });
  assert.equal(stale.status, 409, "the row moved on, so the fallback must not fire");
  assert.deepEqual(table.get(`${STUDENT}|${PROJECT}`)!.completed_task_ids, ["t1", "t2"]);
});

test("(i) PUT: a Supabase write error is a 500 JSON error; a bad body (or a non-string base) is 400", async () => {
  fault.progressWrite = "deadlock detected";
  const e = await http("PUT", "/progress", { projectId: PROJECT, baseUpdatedAt: null, state: {} });
  assert.equal(e.status, 500);
  assert.match(e.json.error, /progress save failed/);
  fault.progressWrite = null;
  const bad = await http("PUT", "/progress", { projectId: "", state: {} });
  assert.equal(bad.status, 400);
  const badBase = await http("PUT", "/progress", { projectId: PROJECT, baseUpdatedAt: 7, state: {} });
  assert.equal(badBase.status, 400);
});

// ── Part 2: two devices, real queue + real merge, over real HTTP (D7) ──

/** One tablet: its local copy of the lesson and the REAL client queue.
 *  opts.timers: real retry timers, fired one at a time by fire() (fix round 2).
 *  opts.forced: the store's reset intent (hasResetIntent). */
type Timer = { fn: () => void; ms: number; id: number };
function deviceOverHttp(name: string, local: Record<string, any>, opts: { timers?: boolean; forced?: () => boolean } = {}) {
  const st = { local };
  const timers: Timer[] = [];
  let tid = 0;
  const sync = createStudentSync({
    send: async (_id: string, b: string | null | undefined) => {
      const body = JSON.parse(JSON.stringify(st.local));
      try {
        const r = await http("PUT", "/progress", b === undefined ? { projectId: PROJECT, state: body } : { projectId: PROJECT, baseUpdatedAt: b, state: body });
        if (r.status !== 200) return { ok: false, status: r.status, retryAfterMs: r.retryAfter ? Number(r.retryAfter) * 1000 : null } as Outcome;
        // as the store's send (fix round 3): cap the clear time that was sent at the ACK's server time
        const capped = clampClearToServer(body.chatClearedAt, r.json.updatedAt);
        if (typeof body.chatClearedAt === "number" && capped !== null && capped < body.chatClearedAt && st.local.chatClearedAt === body.chatClearedAt) {
          st.local = { ...st.local, chatClearedAt: capped };
          sync.markDirty(PROJECT);
        }
        return { ok: true, updatedAt: r.json.updatedAt } as Outcome;
      } catch (e) { return outcomeFromError(e); }
    },
    read: async () => { await deviceRead(); },
    isForced: () => opts.forced?.() ?? false,
    // without opts.timers: no timer retries, every step is explicit
    setTimer: (fn: () => void, ms: number) => { if (!opts.timers) return 0; const t = { fn, ms, id: ++tid }; timers.push(t); return t.id; },
    clearTimer: (id: unknown) => { const i = timers.findIndex((t) => t.id === id); if (i >= 0) timers.splice(i, 1); },
  });
  return {
    name, st, sync, timers,
    open: deviceRead,
    /** like the store: setCurrentTask notes a child's own pick; the page's mount fallback passes auto */
    edit(patch: Record<string, unknown>, how: { auto?: boolean } = {}) {
      if ("currentTaskId" in patch && !how.auto) sync.notePosition(PROJECT);
      st.local = { ...st.local, ...patch };
      sync.markDirty(PROJECT);
    },
    save: () => sync.save(PROJECT),
    fire: async () => { const t = timers.shift(); if (t) t.fn(); await settle(); await settle(); },
  };
  async function deviceRead() {
    // the store's loadProject: readStarted + runStudentRead + readSucceeded/readFailed
    sync.readStarted(PROJECT);
    const res = await runStudentRead(PROJECT, {
      fetchProgress: async () => {
        const r = await http("GET", `/progress?projectId=${PROJECT}`);
        if (r.status !== 200) throw Object.assign(new Error(`play api ${r.status}`), { status: r.status });
        return r.json;
      },
      apply: (server: Record<string, unknown>, meta: { updatedAt: string | null }) => {
        // as the store (fix round 3): decided when the merge applies, not at read start
        const plan = sync.mergePlan(PROJECT);
        if (!plan.apply) return;
        st.local = mergeStudentServerState(st.local as any, { projectId: PROJECT } as any, server as any, PROJECT, {},
          { midSession: plan.midSession, serverTime: meta.updatedAt ? Date.parse(meta.updatedAt) : null }) as any;
        sync.markDirty(PROJECT);
      },
    });
    // as store.loadProject: a real no-row with completed local work is inserted (CRIT-D)
    if (res.ok) sync.readSucceeded(PROJECT, res.base, { pushLocal: hasLocalProgress(st.local) }); else sync.readFailed(PROJECT, res.failure);
    return res.ok;
  }
}
const serverExtra = () => table.get(`${STUDENT}|${PROJECT}`)?.extra as Record<string, any>;
const row = () => table.get(`${STUDENT}|${PROJECT}`)!;

test("(g) BASELINE (pre-R0 PUT, no base): an older device's full-blob save DOES overwrite newer progress", async () => {
  seed({ completedTaskIds: ["t1"], completedAt: null });
  // device B finishes the lesson
  await http("PUT", "/progress", { projectId: PROJECT, state: { completedTaskIds: ["t1", "t2", "t3"], completedAt: 999 } });
  // device A, hydrated before B's save, autosaves its stale copy the old way
  const r = await http("PUT", "/progress", { projectId: PROJECT, state: { completedTaskIds: ["t1"], completedAt: null } });
  assert.equal(r.status, 200);
  const row = table.get(`${STUDENT}|${PROJECT}`)!;
  assert.deepEqual(row.completed_task_ids, ["t1"], "D7 is real: B's t2, t3 are gone");
  assert.equal(row.completed_at, null, "and the completion is cleared");
});

test("(g) R0: device A (older) saves after device B (newer); B's progress survives and A's edit lands too", async () => {
  seed({ completedTaskIds: ["t1"], completedAt: null, currentTaskId: "t2" });
  const A = deviceOverHttp("A", { projectId: PROJECT, completedTaskIds: [], completedAt: null });
  const B = deviceOverHttp("B", { projectId: PROJECT, completedTaskIds: [], completedAt: null });
  assert.equal(await A.open(), true);
  assert.equal(await B.open(), true);
  await A.save(); await B.save(); await settle(); // the post-load echo saves
  // B (newer) completes the lesson and it lands
  B.edit({ completedTaskIds: ["t1", "t2", "t3"], completedAt: 999, currentTaskId: "t3" });
  assert.equal(await B.save(), true);
  // A (older) never saw that; it edits its own code and autosaves
  A.edit({ codeBuffers: { "main.py": "A was here" } });
  await A.save();
  await settle();
  const row = table.get(`${STUDENT}|${PROJECT}`)!;
  assert.deepEqual([...(row.completed_task_ids as string[])].sort(), ["t1", "t2", "t3"], "B's progress not overwritten");
  assert.equal(serverExtra().completedAt, 999, "B's completion kept in the blob devices hydrate from");
  assert.equal(serverExtra().codeBuffers?.["main.py"], "A was here", "A's edit is not lost either");
  assert.equal(A.sync.inspect(PROJECT).dirty, false);
  assert.equal(A.sync.getSnapshot().unsynced, false);
  // and a third, fresh device sees everything
  const C = deviceOverHttp("C", { projectId: PROJECT, completedTaskIds: [], completedAt: null });
  assert.equal(await C.open(), true);
  assert.deepEqual([...C.st.local.completedTaskIds].sort(), ["t1", "t2", "t3"]);
  assert.equal(C.st.local.completedAt, 999);
  await settle(); // C's post-read echo save
  assert.deepEqual([...(table.get(`${STUDENT}|${PROJECT}`)!.completed_task_ids as string[])].sort(), ["t1", "t2", "t3"]);
});

test("(a)+(i) over HTTP: GET 503 on a FRESH device -> no PUT reaches the server, the row is intact", async () => {
  seed({ completedTaskIds: ["t1", "t2", "t3"], completedAt: 111 });
  const before = JSON.stringify(table.get(`${STUDENT}|${PROJECT}`));
  fault.progressSelect = "connection reset";
  const A = deviceOverHttp("A", { projectId: PROJECT, completedTaskIds: [], completedAt: null }); // ensureProject placeholder
  assert.equal(await A.open(), false);
  A.edit({ currentTaskId: "t1" });
  assert.equal(await A.save(), false);
  A.sync.flushAll();
  await settle();
  assert.equal(writes.length, 0, "no write of any kind");
  assert.equal(JSON.stringify(table.get(`${STUDENT}|${PROJECT}`)), before);
  assert.equal(A.sync.getSnapshot().unsynced, true);
  // the DB recovers: a tap retries the read, which merges, then the save lands with the union
  fault.progressSelect = null;
  A.sync.retryAll({ manual: true });
  await settle();
  const row = table.get(`${STUDENT}|${PROJECT}`)!;
  assert.deepEqual(row.completed_task_ids, ["t1", "t2", "t3"]);
  assert.equal(serverExtra().completedAt, 111);
  assert.equal(A.sync.getSnapshot().unsynced, false);
});

test("(b)+(i) over HTTP: GET 503 on a STALE-LOCAL device -> no PUT, local kept; recovery saves the union", async () => {
  seed({ completedTaskIds: ["t1", "t2", "t3"], completedAt: 111 });
  fault.progressSelect = "timeout";
  const A = deviceOverHttp("A", { projectId: PROJECT, completedTaskIds: ["t1"], completedAt: null, codeBuffers: { "a.py": "old" } });
  assert.equal(await A.open(), false);
  A.edit({ codeBuffers: { "a.py": "new" } });
  await A.save();
  await settle();
  assert.equal(writes.length, 0);
  assert.equal(A.st.local.codeBuffers["a.py"], "new", "editable, kept locally");
  fault.progressSelect = null;
  A.sync.retryAll({ manual: false }); // 'online' / visible
  await settle();
  assert.deepEqual(table.get(`${STUDENT}|${PROJECT}`)!.completed_task_ids, ["t1", "t2", "t3"]);
  assert.equal(serverExtra().codeBuffers["a.py"], "new");
});

test("(c) over HTTP: an authoritative no-row lets a brand-new lesson initialise (insert)", async () => {
  const A = deviceOverHttp("A", { projectId: PROJECT, completedTaskIds: [], completedAt: null });
  assert.equal(await A.open(), true);
  A.edit({ completedTaskIds: ["t1"] });
  assert.equal(await A.save(), true);
  assert.equal(writes[0].op, "insert");
  assert.deepEqual(table.get(`${STUDENT}|${PROJECT}`)!.completed_task_ids, ["t1"]);
});

test("(c)+(g) over HTTP: two fresh devices both read no-row; the second insert is 409 and reconciles, nothing lost", async () => {
  const A = deviceOverHttp("A", { projectId: PROJECT, completedTaskIds: [], completedAt: null });
  const B = deviceOverHttp("B", { projectId: PROJECT, completedTaskIds: [], completedAt: null });
  await A.open(); await B.open();
  A.edit({ completedTaskIds: ["t1"] });
  assert.equal(await A.save(), true);
  B.edit({ completedTaskIds: ["t2"] });
  await B.save();
  await settle();
  assert.deepEqual([...(table.get(`${STUDENT}|${PROJECT}`)!.completed_task_ids as string[])].sort(), ["t1", "t2"]);
});

// ── fix round 1 (critic C1/C1b): a mid-session reconcile keeps what the
//    child did while cloud saves were paused. Real queue, real merge, real
//    router over HTTP.

const outageCommon = () => ({
  projectId: PROJECT, completedTaskIds: ["t1", "t2"], completedAt: null, currentTaskId: "t3",
  assetIds: ["img-1"], chatMessages: [{ role: "user", text: "hi" }], whiteboardSnapshots: [{ url: "u1", ts: 1 }],
  checkpointsSeen: ["c1"], taskAttempts: { t3: 1 }, introSeen: true,
});
const outageWork = {
  completedTaskIds: ["t1", "t2", "t3"], currentTaskId: "t4", assetIds: ["img-1", "img-NEW"],
  chatMessages: [{ role: "user", text: "hi" }, { role: "user", text: "make the cat red" }],
  whiteboardSnapshots: [{ url: "u1", ts: 1 }, { url: "u2", ts: 2 }], checkpointsSeen: ["c1", "c2"],
  taskAttempts: { t3: 1, t4: 2 }, acceptedArt: { "hero.png": "img-NEW" },
};

for (const how of ["online/visible", "a tap"] as const) {
  test(`C1 over HTTP: GET 503 at load, the child keeps working, the read recovers (${how}); nothing made during the outage is lost`, async () => {
    seed(outageCommon());
    fault.progressSelect = "blip";
    const A = deviceOverHttp("A", outageCommon());
    assert.equal(await A.open(), false);
    A.edit(outageWork);
    fault.progressSelect = null;
    A.sync.retryAll({ manual: how === "a tap" });
    await settle();
    const L = A.st.local;
    const S = serverExtra();
    for (const [where, v] of [["local", L], ["server", S]] as const) {
      assert.deepEqual([...v.assetIds].sort(), ["img-1", "img-NEW"], `${where}: the new picture's asset id survives`);
      assert.equal(v.chatMessages.length, 2, `${where}: chat kept`);
      assert.deepEqual(v.whiteboardSnapshots.map((w: { url: string }) => w.url), ["u1", "u2"], `${where}: snapshot kept`);
      assert.deepEqual([...v.checkpointsSeen].sort(), ["c1", "c2"], `${where}: checkpoint kept`);
      assert.deepEqual(v.taskAttempts, { t3: 1, t4: 2 }, `${where}: attempts kept`);
      assert.equal(v.currentTaskId, "t4", `${where}: the child is not moved back to t3`);
      assert.deepEqual([...v.completedTaskIds].sort(), ["t1", "t2", "t3"], `${where}: completion kept`);
      assert.equal(v.acceptedArt["hero.png"], "img-NEW");
    }
    assert.equal(A.sync.getSnapshot().unsynced, false);
  });
}

test("C1 409 variant over HTTP: B saves first, A's 409 reconcile keeps BOTH sides' pictures and A's own position and chat", async () => {
  seed(outageCommon());
  const A = deviceOverHttp("A", outageCommon());
  const B = deviceOverHttp("B", outageCommon());
  assert.equal(await A.open(), true);
  assert.equal(await B.open(), true);
  await A.save(); await B.save(); await settle(); // post-load echo saves
  B.edit({ assetIds: ["img-1", "img-B"], currentTaskId: "t5", checkpointsSeen: ["c1", "cB"], taskAttempts: { t3: 4 },
    whiteboardSnapshots: [{ url: "u1", ts: 1 }, { url: "uB", ts: 3 }], completedTaskIds: ["t1", "t2", "t3", "t4"] });
  assert.equal(await B.save(), true);
  A.edit(outageWork); // A never saw B's save
  await A.save();
  await settle();
  const S = serverExtra();
  assert.deepEqual([...S.assetIds].sort(), ["img-1", "img-B", "img-NEW"]);
  assert.deepEqual([...S.checkpointsSeen].sort(), ["c1", "c2", "cB"]);
  assert.deepEqual(S.whiteboardSnapshots.map((w: { url: string }) => w.url), ["u1", "u2", "uB"]);
  assert.deepEqual(S.taskAttempts, { t3: 4, t4: 2 });
  assert.deepEqual([...S.completedTaskIds].sort(), ["t1", "t2", "t3", "t4"]);
  assert.equal(A.st.local.currentTaskId, "t4", "A (the device in the child's hands) keeps its step");
  assert.equal(A.st.local.chatMessages.length, 2, "A's chat kept");
  assert.equal(A.sync.inspect(PROJECT).dirty, false);
});

test("C1 control: an ordinary page-load read on a stale device still takes the server's step (unchanged)", async () => {
  seed({ ...outageCommon(), currentTaskId: "t9", assetIds: ["img-9"] });
  const A = deviceOverHttp("A", outageCommon()); // older local copy, fresh page load
  assert.equal(await A.open(), true);
  assert.equal(A.st.local.currentTaskId, "t9", "the newer device's position wins on load");
  assert.deepEqual([...A.st.local.assetIds].sort(), ["img-1", "img-9"], "lists are still combined");
});

// ── fix round 2 (critic CRIT-A..D): the round-1 midSession merge must not
//    let an ensureProject placeholder initialise chat or position. Real
//    router over HTTP, real queue, real merge, with real retry timers.

/** store.newProject(projectId): what ensureProject creates before loadProject. */
const placeholder = () => ({
  projectId: PROJECT, currentTaskId: undefined, completedTaskIds: [], taskTimings: {}, totalElapsedMs: 0,
  assetIds: [], outputIds: [], codeBuffers: {}, designCanvases: {}, notesPerTask: {}, characterSheet: {},
  chatMessages: [], whiteboardSnapshots: [], xpAwardedTaskIds: [], checkpointsSeen: [], wonTaskIds: [],
  taskAttempts: {}, introSeen: false, appLabProjects: {}, startedAt: 1, completedAt: null,
  celebratedCompletionAt: null, totalCostCents: 0,
});
const chat = (n: number) => Array.from({ length: n }, (_, i) => ({ role: i % 2 ? "assistant" : "user", content: `msg${i}`, ts: 1000 + i }));
const seedFull = () => seed({ ...placeholder(), currentTaskId: "t5", completedTaskIds: ["t1", "t2", "t3", "t4"], chatMessages: chat(6), introSeen: true });

test("CRIT-A fresh device (placeholder), GET 503 at load, the backoff retry succeeds: server chat and step survive", async () => {
  seedFull();
  const d = deviceOverHttp("A", placeholder(), { timers: true });
  fault.progressSelect = "blip";
  assert.equal(await d.open(), false);
  fault.progressSelect = null;
  assert.equal(d.timers.length, 1, "a read retry is scheduled");
  await d.fire(); // the child does nothing; the read retry fires with the GET healthy
  const sx = serverExtra();
  assert.equal(sx.chatMessages.length, 6, "the placeholder's [] did not replace the chat");
  assert.equal(sx.currentTaskId, "t5", "nor its step");
  assert.deepEqual(sx.completedTaskIds, ["t1", "t2", "t3", "t4"]);
  assert.equal(d.st.local.chatMessages.length, 6, "the device shows the chat");
  assert.equal(d.st.local.currentTaskId, "t5");
});

test("CRIT-A2 same, with the mount effect's automatic first step (setCurrentTask auto): the server's step wins", async () => {
  seedFull();
  const d = deviceOverHttp("A", placeholder(), { timers: true });
  fault.progressSelect = "blip";
  await d.open();
  d.edit({ currentTaskId: "t1" }, { auto: true }); // ProjectWorkspacePage mount: nothing stored -> first step
  fault.progressSelect = null;
  await d.fire();
  const sx = serverExtra();
  assert.equal(sx.currentTaskId, "t5");
  assert.equal(sx.chatMessages.length, 6);
  assert.equal(d.st.local.currentTaskId, "t5");
});

test("CRIT-A2 control: a step the CHILD picked during the outage is kept (critic-1 C1 unchanged)", async () => {
  seedFull();
  const d = deviceOverHttp("A", placeholder(), { timers: true });
  fault.progressSelect = "blip";
  await d.open();
  d.edit({ currentTaskId: "t2" }); // the child tapped step 2
  fault.progressSelect = null;
  await d.fire();
  assert.equal(serverExtra().currentTaskId, "t2");
  assert.equal(serverExtra().chatMessages.length, 6, "chat still kept");
});

test("CRIT-B a failed PUT, then the child re-opens the lesson in the same tab: unsynced chat and step survive", async () => {
  seed({ ...placeholder(), currentTaskId: "t2", completedTaskIds: ["t1"], chatMessages: chat(2) });
  const d = deviceOverHttp("A", placeholder(), { timers: true });
  assert.equal(await d.open(), true);
  await settle();
  fault.progressWrite = "db down";
  d.edit({ chatMessages: chat(4), currentTaskId: "t3", completedTaskIds: ["t1", "t2"] });
  assert.equal(await d.save(), false);
  assert.equal(d.sync.inspect(PROJECT).lastError?.kind, "transient");
  fault.progressWrite = null;
  assert.equal(await d.open(), true); // Home -> lesson in the same tab, before the backoff fires
  await settle(); await settle();
  assert.equal(d.st.local.chatMessages.length, 4);
  assert.equal(d.st.local.currentTaskId, "t3");
  const sx = serverExtra();
  assert.equal(sx.chatMessages.length, 4, "sent once the read proved the server answers");
  assert.equal(sx.currentTaskId, "t3");
  assert.deepEqual(sx.completedTaskIds, ["t1", "t2"]);
  assert.equal(d.sync.getSnapshot().unsynced, false);
});

test("CRIT-C a reset while a save is in backoff, another device saved meanwhile: the reset survives", async () => {
  seed({ ...placeholder(), currentTaskId: "t3", completedTaskIds: ["t1", "t2"] });
  let forced = false;
  const a = deviceOverHttp("A", placeholder(), { timers: true, forced: () => forced });
  await a.open(); await settle(); await settle();
  fault.progressWrite = "db down";
  a.edit({ completedTaskIds: ["t1", "t2", "t3"] });
  await a.save(); await settle();
  fault.progressWrite = null;
  const b = deviceOverHttp("B", placeholder());
  await b.open(); await settle(); await settle(); // B's post-load save moves the row
  // A: store.resetProject: new slice, beginResetIntent, saveProject, endResetIntent when it resolves
  a.st.local = placeholder(); a.sync.markDirty(PROJECT);
  forced = true;
  assert.equal(await a.save(), true, "the reset went at once, not after the old backoff");
  forced = false;
  while (a.timers.length) await a.fire();
  assert.deepEqual(serverExtra().completedTaskIds, []);
  assert.deepEqual(table.get(`${STUDENT}|${PROJECT}`)!.completed_task_ids, []);
  assert.deepEqual(a.st.local.completedTaskIds, []);
});

test("CRIT-D reload after failed saves, server still has no row: the completed local work is inserted without an edit", async () => {
  const d = deviceOverHttp("A", { ...placeholder(), completedTaskIds: ["t1", "t2", "t3"], completedAt: 123, currentTaskId: "t3" });
  assert.equal(await d.open(), true);
  await settle(); await settle();
  assert.equal(writes[0]?.op, "insert");
  assert.deepEqual(serverExtra().completedTaskIds, ["t1", "t2", "t3"]);
  assert.equal(serverExtra().completedAt, 123);
  // control: an empty placeholder on a real no-row still writes nothing until the first edit
  table = new Map(); writes.length = 0;
  const e = deviceOverHttp("E", placeholder());
  assert.equal(await e.open(), true);
  await settle();
  assert.equal(writes.length, 0);
});

// ── fix round 3 (critic X4, X8, X6, chat clock) ───────────────────────

test("R3-X4 over HTTP: a row with null lists (taskAttempts/checkpointsSeen/wonTaskIds: null) reads, merges and saves", async () => {
  seed({ projectId: PROJECT, completedTaskIds: ["t1", "t2"], completedAt: null, taskAttempts: null, checkpointsSeen: null, wonTaskIds: null });
  const A = deviceOverHttp("A", { projectId: PROJECT, completedTaskIds: ["t3"], completedAt: null, taskAttempts: { t3: 1 }, checkpointsSeen: ["c1"] });
  assert.equal(await A.open(), true, "the read is authoritative, not stuck");
  assert.equal(A.sync.inspect(PROJECT).read, "ok");
  assert.equal(await A.save(), true);
  assert.deepEqual([...serverExtra().completedTaskIds].sort(), ["t1", "t2", "t3"]);
  assert.deepEqual(serverExtra().taskAttempts, { t3: 1 });
  assert.deepEqual(serverExtra().checkpointsSeen, ["c1"]);
});

test("R3-X4 over HTTP: a row whose merge THROWS (malformed ledger) is a failed read: retry + chip, no PUT, local kept; recovery saves", async () => {
  seed({ projectId: PROJECT, completedTaskIds: ["t1"], completedAt: null, aiStudioDrawings: {} }); // not a list: mergeBlipCardSlots throws
  const A = deviceOverHttp("A", { projectId: PROJECT, completedTaskIds: ["t2"], completedAt: null }, { timers: true });
  assert.equal(await A.open(), false, "resolves as a failed read (it used to reject and leave 'reading')");
  const i = A.sync.inspect(PROJECT);
  assert.equal(i.read, "failed");
  assert.equal(i.pendingReadTimer, true, "a retry is scheduled");
  assert.equal(A.sync.getSnapshot().unsynced, true, "the chip shows");
  A.edit({ codeBuffers: { a: "work" } });
  await A.save(); A.sync.flushAll(); A.sync.retryAll({ manual: false }); await settle();
  assert.equal(writes.length, 0, "nothing is PUT until a good read");
  assert.deepEqual(A.st.local.completedTaskIds, ["t2"], "local work kept");
  // the row is repaired (or another device rewrote it): the retry merges and saves
  seed({ projectId: PROJECT, completedTaskIds: ["t1"], completedAt: null });
  await A.fire();
  assert.equal(A.sync.inspect(PROJECT).read, "ok");
  assert.deepEqual([...(row().completed_task_ids as string[])].sort(), ["t1", "t2"]);
  assert.equal(serverExtra().codeBuffers.a, "work");
  assert.equal(A.sync.getSnapshot().unsynced, false);
});

test("R3-X8 over HTTP: the child picks a step while the recovery read is in flight: the step is kept, completions merged", async () => {
  seed({ projectId: PROJECT, completedTaskIds: ["t1", "t2"], completedAt: null, currentTaskId: "t9" });
  fault.progressSelect = "blip";
  const A = deviceOverHttp("A", { projectId: PROJECT, completedTaskIds: [], completedAt: null }, { timers: true });
  assert.equal(await A.open(), false);
  A.edit({ currentTaskId: "t1" }, { auto: true }); // the page's mount fallback
  fault.progressSelect = null;
  let release!: () => void;
  const gate = new Promise<void>((r) => { release = r; });
  const origFetch = globalThis.fetch;
  globalThis.fetch = (async (url: Parameters<typeof fetch>[0], init?: RequestInit) => {
    if (!init?.method || init.method === "GET") { const r = await origFetch(url, init); await gate; return r; }
    return origFetch(url, init);
  }) as typeof fetch;
  try {
    const t = A.timers.shift()!; t.fn(); await settle(); // the read retry is now in flight
    A.edit({ currentTaskId: "t3", completedTaskIds: ["t1"] }); // the child finishes t1 and picks t3
    release(); for (let k = 0; k < 10; k++) await settle();
  } finally { globalThis.fetch = origFetch; }
  assert.equal(A.st.local.currentTaskId, "t3", "not moved to the server's step");
  assert.equal(row().current_task_id, "t3");
  assert.deepEqual([...(row().completed_task_ids as string[])].sort(), ["t1", "t2"]);
});

test("R3-X6 over HTTP: edits during every PUT no longer send one PUT per round trip; the follow-up lands the last edit", async () => {
  seed({ projectId: PROJECT, completedTaskIds: [], completedAt: null });
  const A = deviceOverHttp("A", { projectId: PROJECT, completedTaskIds: [], completedAt: null }, { timers: true });
  await A.open(); await settle();
  const before = writes.length;
  let n = 0;
  const origFetch = globalThis.fetch;
  globalThis.fetch = (async (url: Parameters<typeof fetch>[0], init?: RequestInit) => {
    if (init?.method === "PUT" && n < 5) { n++; A.edit({ codeBuffers: { a: "v" + n } }); }
    return origFetch(url, init);
  }) as typeof fetch;
  try {
    A.edit({ codeBuffers: { a: "v0" } });
    await A.save(); for (let k = 0; k < 10; k++) await settle();
    assert.equal(writes.length - before, 1, "the ACK did not chain straight into the next PUT (was 6)");
    assert.equal(A.timers.length, 1, "a follow-up is pending");
    assert.equal(A.timers[0].ms, 500);
    while (A.timers.length) await A.fire();
  } finally { globalThis.fetch = origFetch; }
  assert.equal(serverExtra().codeBuffers.a, "v5");
  assert.equal(A.sync.inspect(PROJECT).dirty, false);
});

test("R3 chat clock over HTTP: a clear from a device whose clock is a day fast does not erase another device's newer message", async () => {
  const S = Date.parse(nextStamp()); // the fake server clock (all its stamps fall in this millisecond)
  seq = 0;
  seed({ projectId: PROJECT, completedTaskIds: [], completedAt: null, chatMessages: [{ role: "user", content: "old", ts: S - 5_000 }] });
  const A = deviceOverHttp("A", { projectId: PROJECT, completedTaskIds: [], completedAt: null, chatMessages: [] });
  const B = deviceOverHttp("B", { projectId: PROJECT, completedTaskIds: [], completedAt: null, chatMessages: [] });
  await A.open(); await settle(); await B.open(); await settle();
  await A.open(); await settle(); // A holds the current base (B's echo save moved the row)
  // A (clock +1 day) clears the chat; the PUT lands carrying the skewed time
  A.edit({ chatMessages: [], chatClearedAt: S + 86_400_000 });
  assert.equal(await A.save(), true);
  assert.equal(serverExtra().chatClearedAt, S + 86_400_000, "the raw value reached the server");
  assert.equal(A.st.local.chatClearedAt, S, "A capped its own clear at the ACK's server time");
  // B (right clock) types after the clear; its save 409s, re-reads the raw value and merges
  B.edit({ chatMessages: [...B.st.local.chatMessages, { role: "user", content: "new on B", ts: S + 5_000 }] });
  await B.save(); for (let k = 0; k < 10; k++) await settle();
  assert.deepEqual(B.st.local.chatMessages.map((m: { content: string }) => m.content), ["new on B"], "old cleared, new kept on B");
  assert.deepEqual(serverExtra().chatMessages.map((m: { content: string }) => m.content), ["new on B"]);
  assert.ok(serverExtra().chatClearedAt <= S);
  // A saves its capped value: 409, re-read, merge: B's message survives on A too
  assert.equal(await A.save(), true);
  for (let k = 0; k < 10; k++) await settle();
  assert.deepEqual(A.st.local.chatMessages.map((m: { content: string }) => m.content), ["new on B"]);
  assert.deepEqual(serverExtra().chatMessages.map((m: { content: string }) => m.content), ["new on B"]);
  assert.ok(serverExtra().chatClearedAt <= S);
});
