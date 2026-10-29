// The whiteboard-snapshot doubling bug (lib/whiteboardSnapshots.ts): the old
// merge doubled the list on every project open until browser storage filled.
import { test } from "node:test";
import assert from "node:assert/strict";
import { dedupeSnapshots, mergeSnapshots, compactStoredSnapshots, isQuotaError, type WhiteboardSnapshot } from "./whiteboardSnapshots";

const snap = (n: number, taskId?: string): WhiteboardSnapshot => ({ url: `https://cdn.test/s${n}.png`, ts: 1000 + n, ...(taskId ? { taskId } : {}) });
/** What a reload does: every object is a fresh instance. */
const reparse = <T>(x: T): T => JSON.parse(JSON.stringify(x));

test("the OLD merge doubles on every open (the bug, reproduced)", () => {
  const oldUnion = <T,>(a: T[] = [], b: T[] = []): T[] => Array.from(new Set([...a, ...b]));
  let local: WhiteboardSnapshot[] = [snap(1)];
  const server = [snap(1)];
  for (let open = 0; open < 9; open++) local = oldUnion(reparse(local), reparse(server.length ? local : server));
  assert.equal(local.length, 512, "1 snapshot became 2^9 after 9 opens, as measured on prod (512 = 2^9)");
});

test("the NEW merge never grows past the unique snapshots, however often it runs", () => {
  let local: WhiteboardSnapshot[] = [snap(1), snap(2, "step-2")];
  for (let open = 0; open < 20; open++) local = mergeSnapshots(reparse(local), reparse(local));
  assert.equal(local.length, 2);
  assert.deepEqual(local.map((s) => s.url), [snap(1).url, snap(2).url]);
  assert.equal(local[1].taskId, "step-2");
});

test("merge keeps a snapshot that exists on only one side", () => {
  const merged = mergeSnapshots([snap(1)], [snap(1), snap(3)]);
  assert.deepEqual(merged.map((s) => s.ts), [1001, 1003]);
});

test("dedupe keeps the earliest time, keeps a known step, drops entries without a url, sorts by time", () => {
  const out = dedupeSnapshots([
    { url: "u", ts: 50 },
    { url: "u", ts: 20, taskId: "t" },
    { url: "", ts: 1 },
    { ts: 2 },
    null,
    { url: "v", ts: 10 },
  ]);
  assert.deepEqual(out, [{ url: "v", ts: 10 }, { url: "u", ts: 20, taskId: "t" }]);
  assert.deepEqual(dedupeSnapshots(undefined), []);
});

/** A minimal in-memory Storage, with an optional size cap like a browser. */
function fakeStorage(entries: Record<string, string>, cap = Infinity) {
  const m = new Map(Object.entries(entries));
  const size = () => [...m.entries()].reduce((n, [k, v]) => n + k.length + v.length, 0);
  return {
    get length() { return m.size; },
    key: (i: number) => [...m.keys()][i] ?? null,
    getItem: (k: string) => m.get(k) ?? null,
    setItem: (k: string, v: string) => {
      const before = m.get(k);
      m.set(k, v);
      if (size() > cap) {
        if (before === undefined) m.delete(k); else m.set(k, before);
        const e = new Error("full"); (e as Error & { name: string }).name = "QuotaExceededError"; throw e;
      }
    },
    map: m,
  };
}

test("compaction frees the space a doubled list took, in every ClassLab bucket, keeping everything else", () => {
  const doubled = Array.from({ length: 256 }, () => snap(1)).concat(Array.from({ length: 256 }, () => snap(2)));
  const sandbox = JSON.stringify({ state: { projects: { a: { whiteboardSnapshots: doubled, codeBuffers: { x: "print(1)" } } }, profile: { name: "T" } }, version: 3 });
  const room = JSON.stringify({ state: { projects: { b: { whiteboardSnapshots: [snap(5), snap(5)] } } } });
  const other = JSON.stringify({ unrelated: true, whiteboardSnapshots: doubled });
  const st = fakeStorage({ "class-lab-v1": sandbox, "class-lab-v1:room-r1": room, "someone-else": other });
  const freed = compactStoredSnapshots(st);
  assert.ok(freed > 10_000, `freed ${freed}`);
  const a = JSON.parse(st.getItem("class-lab-v1")!);
  assert.equal(a.state.projects.a.whiteboardSnapshots.length, 2);
  assert.deepEqual(a.state.projects.a.codeBuffers, { x: "print(1)" });
  assert.deepEqual(a.state.profile, { name: "T" });
  assert.equal(a.version, 3);
  assert.equal(JSON.parse(st.getItem("class-lab-v1:room-r1")!).state.projects.b.whiteboardSnapshots.length, 1);
  assert.equal(st.getItem("someone-else"), other, "never touches other apps' keys");
  assert.equal(compactStoredSnapshots(st), 0, "a second run has nothing to free");
});

test("on a FULL storage, compaction makes room for the student session to save", () => {
  const doubled = Array.from({ length: 2048 }, () => snap(1));
  const sandbox = JSON.stringify({ state: { projects: { a: { whiteboardSnapshots: doubled } } } });
  const st = fakeStorage({ "class-lab-v1": sandbox }, sandbox.length + 20);
  assert.throws(() => st.setItem("classlab_student_token", "x".repeat(200)), (e) => isQuotaError(e));
  compactStoredSnapshots(st);
  st.setItem("classlab_student_token", "x".repeat(200));
  assert.equal(st.getItem("classlab_student_token")?.length, 200);
});

test("isQuotaError recognises every browser's storage-full error, and nothing else", () => {
  assert.ok(isQuotaError({ name: "QuotaExceededError" }));
  assert.ok(isQuotaError({ name: "NS_ERROR_DOM_QUOTA_REACHED" }));
  assert.ok(isQuotaError({ code: 22 }));
  assert.ok(!isQuotaError(new Error("network")));
  assert.ok(!isQuotaError(null));
});
