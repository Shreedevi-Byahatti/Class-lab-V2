/**
 * D8: the localStorage quota fallback must keep the LATEST state. Uses zustand's
 * real createJSONStorage over a fake localStorage with a byte cap, so the throw
 * is the same synchronous setItem throw a browser raises when the quota is full.
 */
import { test } from "node:test";
import assert from "node:assert/strict";
import { createJSONStorage } from "zustand/middleware";
import { makeThrottledStorage, slimPersistedValue } from "./throttledStorage";

function cappedLocalStorage(capBytes: number) {
  const data = new Map<string, string>();
  const used = () => Array.from(data.entries()).reduce((n, [k, v]) => n + k.length + v.length, 0);
  return {
    data,
    getItem: (k: string) => data.get(k) ?? null,
    setItem: (k: string, v: string) => {
      const before = data.get(k);
      const next = used() - (before ? k.length + before.length : 0) + k.length + v.length;
      if (next > capBytes) {
        const e = new Error("The quota has been exceeded.");
        e.name = "QuotaExceededError";
        throw e;
      }
      data.set(k, v);
    },
    removeItem: (k: string) => { data.delete(k); },
    clear: () => data.clear(),
    key: () => null,
    length: 0,
  };
}

function manualTimers() {
  const fns = new Map<number, () => void>();
  let id = 0;
  return {
    setTimer: (fn: () => void) => { const i = ++id; fns.set(i, fn); return i; },
    clearTimer: (t: unknown) => { fns.delete(t as number); },
    fire: () => { for (const [i, fn] of Array.from(fns.entries())) { fns.delete(i); fn(); } },
  };
}

const PDF = "data:application/pdf;base64," + "A".repeat(60_000);
/** The REAL persisted shape (store.ts partialize): appLabProjects lives under each project. */
function persisted(completed: string[], opts: { chat?: number; pdf?: boolean } = {}) {
  return {
    state: {
      studentName: "Kid",
      profile: {},
      costCents: 0,
      projects: {
        L1: {
          projectId: "L1",
          completedTaskIds: completed,
          completedAt: completed.length >= 3 ? 42 : null,
          codeBuffers: { "main.py": "print('hi')" },
          chatMessages: Array.from({ length: opts.chat ?? 2 }, (_, i) => ({ role: "user", text: "x".repeat(400) + i })),
          designCanvases: {},
          appLabProjects: opts.pdf === false ? {} : { L1: { lastSaved: 1, lastPdf: { name: "story.pdf", ts: 7, dataUrl: PDF } } },
        },
      },
    },
    version: 0,
  };
}

function setup(cap: number) {
  const ls = cappedLocalStorage(cap);
  const base = createJSONStorage<any>(() => ls as unknown as Storage)!;
  const timers = manualTimers();
  const failures: string[] = [];
  const store = makeThrottledStorage<any>(base, 400, { ...timers, onQuotaFailure: (n) => failures.push(n) });
  const read = () => JSON.parse(ls.data.get("bucket") ?? "null");
  return { ls, store, timers, failures, read };
}

test("D8 baseline: the pre-R0 retry checked state.appLabProjects, which the real persisted shape never has", () => {
  const v = persisted(["t1"]);
  // store.ts:687 at db3eebd0: `if (st?.appLabProjects) { ...slim... }` -- so no slim retry ever ran
  assert.equal((v.state as Record<string, unknown>).appLabProjects, undefined);
  assert.ok(v.state.projects.L1.appLabProjects.L1.lastPdf.dataUrl, "the dataUrl lives one level down");
});

test("D8: quota full on the full blob -> the PDF-stripped copy is written, with the LATEST progress", () => {
  const { store, timers, read, failures } = setup(30_000); // fits the old small blob, not one with a 60 KB PDF
  store.setItem("bucket", persisted(["t1"], { pdf: false }) as any);
  timers.fire();
  assert.deepEqual(read().state.projects.L1.completedTaskIds, ["t1"]);
  // the child finishes the lesson; a PDF export makes the blob too big
  store.setItem("bucket", persisted(["t1", "t2", "t3"]) as any);
  timers.fire();
  const saved = read();
  assert.deepEqual(saved.state.projects.L1.completedTaskIds, ["t1", "t2", "t3"], "latest progress, not the stale copy");
  assert.equal(saved.state.projects.L1.completedAt, 42);
  assert.deepEqual(saved.state.projects.L1.appLabProjects.L1.lastPdf, { name: "story.pdf", ts: 7 }, "only the dataUrl was dropped");
  assert.equal(saved.state.projects.L1.codeBuffers["main.py"], "print('hi')");
  assert.deepEqual(failures, []);
});

test("D8: still too big after the PDF strip -> chat is capped at 30 and the latest progress still lands", () => {
  const { store, timers, read, failures } = setup(20_000);
  store.setItem("bucket", persisted(["t1", "t2"], { chat: 60 }) as any); // ~24 KB of chat
  timers.fire();
  const saved = read();
  assert.deepEqual(saved.state.projects.L1.completedTaskIds, ["t1", "t2"]);
  assert.equal(saved.state.projects.L1.chatMessages.length, 30);
  assert.equal(saved.state.projects.L1.chatMessages[29].text.endsWith("59"), true, "the newest turns are kept");
  assert.deepEqual(failures, []);
});

test("D8: nothing fits -> no throw, the failure is reported, and the next write works once space frees", () => {
  const { ls, store, timers, read, failures } = setup(100);
  store.setItem("bucket", persisted(["t1"]) as any);
  assert.doesNotThrow(() => timers.fire());
  assert.deepEqual(failures, ["bucket"]);
  assert.equal(read(), null);
  // space frees (another bucket removed): the backup is not stalled forever
  (ls as any).setItem = (k: string, v: string) => ls.data.set(k, v);
  store.setItem("bucket", persisted(["t1", "t2"]) as any);
  timers.fire();
  assert.deepEqual(read().state.projects.L1.completedTaskIds, ["t1", "t2"]);
});

test("D8: the throttle writes only the last value, and slimming never touches progress fields", () => {
  const { store, timers, read } = setup(1_000_000);
  store.setItem("bucket", persisted(["t1"]) as any);
  store.setItem("bucket", persisted(["t1", "t2"]) as any);
  timers.fire();
  assert.deepEqual(read().state.projects.L1.completedTaskIds, ["t1", "t2"]);
  const slim = slimPersistedValue(persisted(["t1", "t2", "t3"], { chat: 50 }), 2) as any;
  assert.deepEqual(slim.state.projects.L1.completedTaskIds, ["t1", "t2", "t3"]);
  assert.equal(slim.state.projects.L1.completedAt, 42);
  assert.equal(slim.state.projects.L1.codeBuffers["main.py"], "print('hi')");
});

test("D8 accepted limit (fix round 1): bloat the ladder does not slim (aiStudioDrawings) keeps the OLDER copy, and it is reported", () => {
  const { store, timers, read, failures } = setup(50_000);
  store.setItem("bucket", persisted(["t1"], { pdf: false }) as any);
  timers.fire();
  assert.deepEqual(read().state.projects.L1.completedTaskIds, ["t1"]);
  const big = persisted(["t1", "t2", "t3"], { pdf: false }) as any;
  big.state.projects.L1.aiStudioDrawings = { slot1: "data:image/png;base64," + "B".repeat(60_000) };
  store.setItem("bucket", big);
  assert.doesNotThrow(() => timers.fire());
  // Nothing authored is thrown away to make room; the older backup stays and
  // the failure reaches onQuotaFailure (store.ts logs it). The cloud copy and
  // the read gate + merge are what keep t2/t3 after a reload.
  assert.deepEqual(read().state.projects.L1.completedTaskIds, ["t1"]);
  assert.deepEqual(failures, ["bucket"]);
});
