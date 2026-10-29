// LOCAL DEMO ONLY. Round-trip tests for the fake /api server, no Vite needed:
//   pnpm -F @class-lab/api exec node --import tsx --test ../client/demo/server/demo.test.ts
import { test, before, after } from "node:test";
import assert from "node:assert/strict";
import http from "node:http";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { createDemoServer } from "./index";
import { assertDemoEnv } from "./plugin";

const here = path.dirname(fileURLToPath(import.meta.url));
const tmp = fs.mkdtempSync(path.join(os.tmpdir(), "classlab-demo-test-"));
const logs: string[] = [];
const demo = createDemoServer({
  stateFile: path.join(tmp, ".state.json"),
  filesDir: path.join(tmp, ".files"),
  dataDir: path.resolve(here, "../../src/data"),
  teacherOrigin: "http://localhost:5174",
  childOrigin: "http://127.0.0.1:5174",
  log: (m) => logs.push(m),
});
const server = http.createServer((req, res) =>
  demo.middleware(req, res, () => {
    res.statusCode = 404;
    res.end("next");
  }),
);
let base = "";
before(async () => {
  await new Promise<void>((r) => server.listen(0, "127.0.0.1", () => r()));
  base = `http://127.0.0.1:${(server.address() as { port: number }).port}`;
});
after(() => {
  server.close();
  fs.rmSync(tmp, { recursive: true, force: true });
});

const ANIKA = "demo-g4-anika-play-link";
const G4 = "da000000-0000-4000-8000-000000000002";
async function call(method: string, p: string, body?: unknown, token?: string) {
  const r = await fetch(base + p, {
    method,
    headers: { "Content-Type": "application/json", ...(token ? { "X-Student-Token": token } : {}) },
    body: body === undefined ? undefined : JSON.stringify(body),
  });
  const text = await r.text();
  return { status: r.status, json: text ? JSON.parse(text) : null };
}

test("the seed only uses real lesson and task ids", () => {
  assert.deepEqual(logs.filter((l) => l.startsWith("SEED WARNING")), []);
});

test("hello returns the child with the room's open lessons", async () => {
  const r = await call("POST", "/api/play/hello", { token: ANIKA });
  assert.equal(r.status, 200);
  assert.equal(r.json.student.name, "Anika");
  assert.equal(r.json.studentType, "paid");
  assert.equal(r.json.grade, 4);
  assert.equal(r.json.unlocked.length, 5);
  assert.equal(r.json.progress.current_task_id, "junk-fault");
});

test("bad and unknown tokens answer like the real API", async () => {
  assert.equal((await call("POST", "/api/play/hello", { token: "short" })).status, 400);
  assert.equal((await call("POST", "/api/play/hello", { token: "x".repeat(20) })).status, 404);
  assert.equal((await call("GET", "/api/play/progress/all", undefined, "x".repeat(20))).status, 401);
});

test("teacher unlock reaches the child's next hello", async () => {
  const u = await call("POST", `/api/rooms/${G4}/unlock`, { projectId: "blip-l6-unfair" });
  assert.equal(u.status, 200);
  assert.ok(u.json.unlocked.includes("blip-l6-unfair"));
  const h = await call("POST", "/api/play/hello", { token: ANIKA });
  assert.ok(h.json.unlocked.includes("blip-l6-unfair"));
});

test("a locked lesson refuses the save; an open one is stored and shows in the room", async () => {
  const locked = await call("PUT", "/api/play/progress", { projectId: "blip-l9-drop-day", state: {} }, ANIKA);
  assert.equal(locked.status, 403);
  assert.equal(locked.json.error, "lesson_locked");
  const ok = await call("PUT", "/api/play/progress", {
    projectId: "blip-l5-break-it",
    state: { currentTaskId: "make-sense", completedTaskIds: ["paper-fault", "look-closely", "sandbox-sabotage", "crew-check", "junk-fault"], totalElapsedMs: 1 },
  }, ANIKA);
  assert.equal(ok.status, 200);
  const room = await call("GET", `/api/rooms/${G4}`);
  const sid = room.json.students.find((s: { name: string }) => s.name === "Anika").id;
  const row = room.json.progress.find((p: { student_id: string }) => p.student_id === sid);
  assert.equal(row.current_task_id, "make-sense");
  const list = await call("GET", "/api/rooms");
  const g4 = list.json.rooms.find((r: { id: string }) => r.id === G4);
  assert.equal(g4.type, "paid");
  assert.equal(g4.students.find((s: { name: string }) => s.name === "Anika").completedCount, 5);
});

test("teacher routes refuse a play token; play routes refuse no token", async () => {
  assert.equal((await call("GET", "/api/rooms", undefined, ANIKA)).status, 401);
  assert.equal((await call("GET", "/api/play/credits")).status, 401);
});

test("credits: paid child gets 25 per open lesson; a charged picture is a placeholder", async () => {
  const c = await call("GET", "/api/play/credits", undefined, ANIKA);
  assert.equal(c.json.balance, 6 * 25);
  const img = await call("POST", "/api/play/ai/image", { prompt: "a red rocket", filename: "rocket.png", credit: { key: "k1" } }, ANIKA);
  assert.equal(img.status, 200);
  assert.equal(img.json.credits.balance, 6 * 25 - 4);
  const file = await fetch(base + img.json.asset.public_url);
  assert.equal(file.headers.get("content-type"), "image/svg+xml");
  assert.match(await file.text(), /Demo picture/);
});

test("unknown routes answer 501, not a fake success", async () => {
  const r = await call("GET", "/api/play/portfolio/wall", undefined, ANIKA);
  assert.equal(r.status, 501);
  assert.equal(r.json.error, "demo: not implemented");
  assert.ok(logs.some((l) => l.includes("not implemented: GET /api/play/portfolio/wall")));
});

test("per-step programs are stamped like the real api: own step, never a moved canvas (QA1-02)", async () => {
  const AANYA = "demo-demo-aanya-play-link";
  const prog = (n: number) => {
    let next: unknown = undefined;
    for (let i = 0; i < n; i++) next = { block: { type: "movement_up", ...(next ? { next } : {}) } };
    return { blocks: { languageVersion: 0, blocks: [{ type: "event_when_flag_clicked", ...(next ? { next } : {}) }] } };
  };
  const put = (state: Record<string, unknown>) => call("PUT", "/api/play/progress", { projectId: "robo-junior", state }, AANYA);
  const l1 = prog(1);
  // Level 1's own canvas.
  assert.equal((await put({ currentTaskId: "wake-up", appLabProjects: { "robo-junior": { blocks: l1, blocksTaskId: "wake-up" } } })).status, 200);
  // The child moves on: the save carries level 1's canvas, now under level 2. Old shared-canvas client (no blocksTaskId).
  await put({ currentTaskId: "to-the-rocket", completedTaskIds: ["wake-up"], appLabProjects: { "robo-junior": { blocks: l1 } } });
  // A per-step client names the canvas's own step even when the live step differs.
  await put({ currentTaskId: "climb-loop", appLabProjects: { "robo-junior": { blocks: prog(4), blocksTaskId: "to-the-rocket" } } });
  const st = await call("GET", "/api/__demo/state");
  const row = st.json.progress.find((p: { project_id: string }) => p.project_id === "robo-junior");
  assert.deepEqual(Object.keys(row.blocks_by_task).sort(), ["to-the-rocket", "wake-up"]);
  assert.deepEqual(row.blocks_by_task["wake-up"], l1);
  assert.deepEqual(row.blocks_by_task["to-the-rocket"], prog(4));
});

test("state persists to disk and reset reseeds", async () => {
  demo.flush();
  const saved = JSON.parse(fs.readFileSync(path.join(tmp, ".state.json"), "utf8"));
  assert.ok(saved.rooms.find((r: { id: string }) => r.id === G4).unlocked_projects.includes("blip-l6-unfair"));
  await call("GET", "/api/__demo/reset");
  const h = await call("POST", "/api/play/hello", { token: ANIKA });
  assert.equal(h.json.unlocked.includes("blip-l6-unfair"), false);
});

test("the env guard refuses real services and a missing demo flag", () => {
  const ok = { VITE_SUPABASE_URL: "http://127.0.0.1:9", VITE_SUPABASE_ANON_KEY: "demo-not-a-key", VITE_CLASSLAB_DEMO: "1" };
  assert.doesNotThrow(() => assertDemoEnv(ok, "test"));
  assert.throws(() => assertDemoEnv({ ...ok, VITE_SUPABASE_URL: "https://abc.supabase.co" }, "test"), /REFUSING/);
  assert.throws(() => assertDemoEnv({ ...ok, VITE_CLASSLAB_DEMO: undefined }, "test"), /REFUSING/);
  assert.throws(() => assertDemoEnv({ ...ok, VITE_SUPABASE_ANON_KEY: "eyJhbGciOi" }, "test"), /REFUSING/);
});

test("teacher routes refuse a page on the child address (QA2-01)", async () => {
  const me = (referer?: string) =>
    fetch(base + "/api/settings/me", { headers: referer ? { Referer: referer } : {} }).then((r) => r.status);
  assert.equal(await me("http://127.0.0.1:5174/home"), 401);
  assert.equal(await me("http://localhost:5174/rooms"), 200);
  assert.equal(await me(), 200);
});
