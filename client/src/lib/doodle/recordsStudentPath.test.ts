/**
 * The paid Lesson 1 records on the REAL student path, beyond the pure merge
 * test: the real store's saveDoodleRecord → debounced full-blob save →
 * PUT /api/play/progress → a server that stores `extra` WHOLESALE (as
 * api/_routes/play.routes.ts does) → a fresh-device reload through the real
 * student hydrate → the teacher's DoodlePeek rendering that saved row.
 * Run: `node --import tsx --test`. No network: fetch is a local fake.
 */
import { test, after } from "node:test";
import assert from "node:assert/strict";
import { register } from "node:module";
import { installDom } from "../testDom.mjs";

installDom("https://offline.invalid/play");
// markTaskComplete dispatches a CustomEvent: it must be jsdom's, not node's
(globalThis as { CustomEvent?: unknown }).CustomEvent = window.CustomEvent;
// The teacher's components import through Vite's `@/` alias; map it to
// client/src for this test only (tsx then resolves the extension).
const SRC = new URL("../../", import.meta.url).href;
register(`data:text/javascript,${encodeURIComponent(`export async function resolve(s, c, n) { return n(s.startsWith("@/") ? ${JSON.stringify(SRC)} + s.slice(2) : s, c); }`)}`);
// a student session (lib/studentSession.ts keys)
localStorage.setItem("classlab_student_token", "tok");
localStorage.setItem("classlab_student_info", JSON.stringify({ id: "s1", name: "Ava", classId: "c1", projectId: "doodle-l1-name-check" }));

// The play API, as the server behaves: one row per lesson, `extra` replaced
// whole EXCEPT a doodle lesson's puzzle records, which go through the REAL
// server rule (api/_utils/doodleRecords.ts; a computed path so the client's
// typecheck never follows it out of client/src).
const serverRule = await import(new URL("../../../../api/_utils/doodleRecords.ts", import.meta.url).href) as {
  isDoodleLesson: (id: string) => boolean;
  preserveDoodleProgress: (incoming: Record<string, unknown>, stored: Record<string, unknown> | null) => { extra: Record<string, unknown> };
};
const rows = new Map<string, Record<string, unknown>>();
let puts = 0;
let failNextPut = false;
const json = (body: unknown, status = 200) => new Response(JSON.stringify(body), { status, headers: { "Content-Type": "application/json" } });
globalThis.fetch = (async (input: RequestInfo | URL, init?: RequestInit) => {
  const url = new URL(String(input), "https://offline.invalid");
  const method = init?.method ?? "GET";
  if (url.pathname === "/api/play/progress" && method === "GET") {
    const id = url.searchParams.get("projectId") ?? "";
    const extra = rows.get(id);
    return json({ progress: extra ? { project_id: id, extra } : null });
  }
  if (url.pathname === "/api/play/progress" && method === "PUT") {
    if (failNextPut) { failNextPut = false; return json({ error: "progress save failed" }, 500); }
    const body = JSON.parse(String(init?.body));
    const prev = rows.get(body.projectId);
    // the same aliased fields the route selects (play.routes.ts saveDoodleRow)
    const state = serverRule.isDoodleLesson(body.projectId)
      ? serverRule.preserveDoodleProgress(body.state, prev ? {
        records: prev.doodleRecords, epoch: prev.doodleRecordsEpoch, completed: prev.completedTaskIds, won: prev.wonTaskIds,
        xp: prev.xpAwardedTaskIds, revisions: prev.taskRevisions, ledger: prev.doodle, elapsed: prev.totalElapsedMs,
      } : null).extra
      : body.state;
    rows.set(body.projectId, JSON.parse(JSON.stringify(state)));
    puts++;
    return json({ ok: true });
  }
  return json({ error: "not in this fake" }, 404);
}) as typeof fetch;
// jsdom has no 2-D canvas; the thumbnails only need to not throw
(window.HTMLCanvasElement.prototype as unknown as { getContext: () => unknown }).getContext = () => ({
  createImageData: (w: number, h: number) => ({ data: new Uint8ClampedArray(w * h * 4) }),
  putImageData: () => {},
});

const { useStore } = await import("../../store");
const { evidenceForTask, sanitizeRecords } = await import("./records");
const React = await import("react");
// tsx compiles these .tsx files with the classic runtime under node
(globalThis as { React?: unknown }).React = React;
const { createElement, act } = React;
const { createRoot } = await import("react-dom/client");
const { DoodlePeek } = await import("../../components/rooms/DoodlePeek");

const P = "doodle-l1-name-check";
const run = (inputId: string, matchedCardId: string) => ({ runId: `r-${matchedCardId}`, inputId, inputSource: "fixture", modelId: "doodle-l1-teacher", modelVersion: "1", lessonVersion: "1", returned: "circle", matchedCardId, at: 1 });
const compare = { id: "compare-two:compare:main", at: 1_000, kind: "compare", taskId: "compare-two", runs: [run("doodle-l1-tray/l1tray-circle-1", "l1teach-circle-1"), run("doodle-l1-tray/l1tray-oval-1", "l1teach-circle-2")], judgments: ["fits", "unsure"], moreAlike: "doodle-l1-tray/l1tray-circle-1" };
const debounce = () => new Promise((r) => setTimeout(r, 650)); // store saves 500 ms after a change
after(() => { useStore.persist?.clearStorage?.(); });

test("a record reaches the server row through the real debounced full-blob save", async () => {
  await useStore.getState().loadProject(P); // nothing on the server yet: hydrates empty
  assert.equal(useStore.getState().saveDoodleRecord(P, "compare-two", compare), null);
  await debounce();
  assert.ok(puts >= 1, "the store PUT the project");
  const kept = sanitizeRecords(rows.get(P)?.doodleRecords);
  assert.deepEqual(kept.map((r) => [r.id, r.taskId, r.kind]), [["compare-two:compare:main", "compare-two", "compare"]]);
});

test("a refused record is not stored and says why (the caller must not advance)", () => {
  const why = useStore.getState().saveDoodleRecord(P, "compare-two", { kind: "compare", at: 2 });
  assert.match(why ?? "", /needs a string id/);
  assert.equal(useStore.getState().projects[P]?.doodleRecords?.length, 1);
});

test("an oversize record is refused at the slot with a reason; the saved records are untouched", async () => {
  const bloated = { id: "pair-big", at: 3, kind: "pair", drawings: ["x".repeat(30_000)] };
  assert.match(useStore.getState().saveDoodleRecord(P, "same-name", bloated) ?? "", /larger than/);
  assert.deepEqual(useStore.getState().projects[P]?.doodleRecords?.map((r) => r.id), ["compare-two:compare:main"]);
  await debounce();
  assert.deepEqual(sanitizeRecords(rows.get(P)?.doodleRecords).map((r) => r.id), ["compare-two:compare:main"], "the server row never sees it");
});

test("a fresh device (nothing local) gets the records back through the real student hydrate", async () => {
  useStore.setState({ projects: {} } as never);
  await useStore.getState().loadProject(P);
  const back = evidenceForTask(useStore.getState().projects[P]?.doodleRecords, "compare-two") as typeof compare[];
  assert.equal(back.length, 1);
  assert.deepEqual(back[0].runs.map((r) => r.matchedCardId), ["l1teach-circle-1", "l1teach-circle-2"], "the matched cards survive the round trip");
});

test("a later change re-saves the whole blob and the records stay on the server", async () => {
  useStore.getState().setCurrentTask(P, "debug-check");
  await debounce();
  assert.equal(sanitizeRecords(rows.get(P)?.doodleRecords).length, 1);
});

test("the teacher's peek renders the SAVED row: kind, Concy's name, the child's checks", () => {
  const el = document.createElement("div");
  document.body.appendChild(el);
  const root = createRoot(el);
  act(() => root.render(createElement(DoodlePeek, { extra: rows.get(P) ?? null, taskId: "compare-two" })));
  const text = el.textContent ?? "";
  assert.match(text, /Compared two guesses/);
  assert.match(text, /Concy said circle/);
  assert.match(text, /Check 1: fits/);
  assert.match(text, /Check 2: not sure/);
  assert.equal(el.querySelectorAll('[data-testid="peek-puzzle-records"]').length, 1);
  act(() => root.unmount());
  el.remove();
});

const serverIds = () => sanitizeRecords(rows.get(P)?.doodleRecords).map((r) => r.id);
const debugEv = { id: "debug-check:debug:main", at: 2_000, kind: "debug", taskId: "debug-check", seededTick: "doesnt-fit", correctedTick: "fits", sameResult: true };

test("a STALE tab (loaded before the record existed) saves: the record survives on the server", async () => {
  const current = useStore.getState().projects[P]!;
  // tab A's in-memory project: everything but the record another tab saved
  useStore.setState({ projects: { [P]: { ...current, doodleRecords: [] } } } as never);
  useStore.getState().setCurrentTask(P, "pair-check");
  await debounce();
  assert.deepEqual(serverIds(), ["compare-two:compare:main"]);
  assert.equal(rows.get(P)?.currentTaskId, "pair-check", "the stale tab's other fields still win, as before");
});

test("retry: a failed PUT loses nothing; the next visit's save delivers the record", async () => {
  failNextPut = true;
  assert.equal(useStore.getState().saveDoodleRecord(P, "debug-check", debugEv), null);
  await debounce();
  assert.deepEqual(serverIds(), ["compare-two:compare:main"], "the failed save wrote nothing");
  await useStore.getState().loadProject(P); // next visit: hydrate merges local + server, then saves
  await debounce();
  assert.deepEqual(serverIds(), ["compare-two:compare:main", "debug-check:debug:main"]);
});

test("a STALE tab keeps the other tab's finished steps on the server (not just records)", async () => {
  // tab B finished two steps; the server row has them
  useStore.getState().markTaskComplete(P, "learn-2");
  useStore.getState().markTaskComplete(P, "namer");
  await debounce();
  const done = () => [...((rows.get(P)?.completedTaskIds as string[] | undefined) ?? [])].sort();
  assert.deepEqual(done(), ["learn-2", "namer"]);
  // tab A loaded before either step: its blob has none of them
  const current = useStore.getState().projects[P]!;
  useStore.setState({ projects: { [P]: { ...current, completedTaskIds: [], wonTaskIds: [] } } } as never);
  useStore.getState().setCurrentTask(P, "learn-2");
  await debounce();
  assert.deepEqual(done(), ["learn-2", "namer"], "the stale tab's save does not un-finish them");
});

test("reset (the real resetProject) clears the records, and a stale tab cannot bring them back", async () => {
  const before = useStore.getState().projects[P]!;
  useStore.getState().resetProject(P);
  await debounce();
  assert.deepEqual(serverIds(), []);
  assert.equal(rows.get(P)?.doodleRecordsEpoch, 1);
  // a tab from before the reset still holds both records at epoch 0
  useStore.setState({ projects: { [P]: { ...before, currentTaskId: "stale-step" } } } as never);
  useStore.getState().setCurrentTask(P, "stale-step-2");
  await debounce();
  assert.deepEqual(serverIds(), [], "the stale tab cannot resurrect them");
  assert.deepEqual(rows.get(P)?.completedTaskIds ?? [], [], "nor its finished steps");
  // that tab reloads: it now agrees with the server, and its next save keeps it that way
  await useStore.getState().loadProject(P);
  assert.deepEqual(useStore.getState().projects[P]?.doodleRecords ?? [], []);
  assert.equal(useStore.getState().projects[P]?.doodleRecordsEpoch, 1);
  assert.deepEqual(useStore.getState().projects[P]?.completedTaskIds, [], "the reload takes the newer (reset) side, no union");
  await debounce();
  assert.deepEqual(rows.get(P)?.completedTaskIds ?? [], []);
  // new work after the reset is kept, stamped with the new epoch
  assert.equal(useStore.getState().saveDoodleRecord(P, "compare-two", { ...compare, at: 3_000 }), null);
  await debounce();
  assert.deepEqual(serverIds(), ["compare-two:compare:main"]);
  assert.equal(sanitizeRecords(rows.get(P)?.doodleRecords)[0].epoch, 1);
});
