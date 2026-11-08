/**
 * A classroom's lessons, through the real /api/rooms router on express with
 * the database replaced by an in-memory stand-in that records every write.
 *
 *  - A classroom's course + grade is its paid curriculum: the curriculum of a
 *    known `module_id`, else of its active lesson. No route ever writes
 *    module_id, so that scope never moves.
 *  - The teacher may make live / unlock any PUBLISHED lesson of ANY module in
 *    that curriculum, checked before anything is written. Unlocks only grow.
 *  - A new classroom starts with nothing unlocked.
 *  - Two overlapping unlocks never lose one (compare-and-swap on the array).
 *  - Demo rooms behave as before.
 *  - What counts as published comes from the GENERATED policy, so a status
 *    change (publish / unpublish) moves these routes with no other edit.
 */
import { test, before, after, beforeEach } from "node:test";
import assert from "node:assert/strict";
import express from "express";
import type { AddressInfo } from "node:net";
import type { Server } from "node:http";
import { installNoNetwork } from "../_utils/testNoNetwork.js";
import supabaseAdmin from "../_utils/supabase.js";
import catalog from "../../client/src/data/catalog.generated.json" with { type: "json" };
import { buildPaidPolicy } from "../../scripts/lib/paid-policy.mjs";
import { pgArrayLiteral } from "./rooms.logic.js";
import { roomCurriculum, setLessonPolicyForTests } from "../_utils/lessonPolicy.js";
import router from "./rooms.routes.js";

const net = installNoNetwork();
const policyWith = (changes: Record<string, string>) => {
  const cat = catalog as unknown as Parameters<typeof buildPaidPolicy>[0];
  return buildPaidPolicy({ ...cat, lessons: cat.lessons.map((l) => (l.id in changes ? { ...l, status: changes[l.id] } : l)) });
};

const TEACHER = "11111111-1111-1111-1111-111111111111";
type Room = { id: string; teacher_id: string; name: string; kind: string; project_id: string; created_at: string; archived_at: null; type: string; unlocked_projects: string[] | null; module_id: string | null };
const room = (id: string, type: string, module_id: string | null, project_id: string, unlocked: string[] | null): Room =>
  ({ id, teacher_id: TEACHER, name: id, kind: "group", project_id, created_at: "2026-11-01T00:00:00Z", archived_at: null, type, unlocked_projects: unlocked, module_id });

let rooms: Room[] = [];
type Write = { table: string; op: string; payload: unknown; filters: [string, string, unknown][]; matched: number };
let writes: Write[] = [];
/** Runs just before a `classes` update is matched: stands in for another request landing in between. */
let beforeClassesUpdate: (() => void) | null = null;

function seed() {
  rooms = [
    // the two staging QA rooms, as root read them on 2026-11-03
    room("ava", "classroom", "teach-the-machine", "doodle-l1-two-jobs", ["doodle-l1-two-jobs"]),
    room("gus", "classroom", "how-ai-works", "blip-l1-hatch", ["blip-l1-hatch"]),
    // D1: a known module whose active lesson sits in another curriculum
    room("hatch-mis", "classroom", "how-ai-works", "tiny-l2-kitchen", ["blip-l1-hatch", "tiny-l2-kitchen"]),
    // older rows: no module, a non-module id, nothing to go on
    room("legacy-null", "classroom", null, "tiny-l3-loops", ["tiny-l1-signal", "tiny-l2-kitchen", "tiny-l3-loops"]),
    room("legacy-course", "classroom", "coding-g1-2", "tiny-l1-signal", ["tiny-l1-signal"]),
    room("unresolved", "classroom", null, "robo-big-day-out", ["robo-big-day-out"]),
    room("g68", "classroom", "build-an-ai-agent", "agent-l1-full-command", ["agent-l1-full-command"]),
    // a row from before unlocked_projects had a value
    room("null-array", "classroom", "how-ai-works", "blip-l1-hatch", null),
    room("demo", "demo", null, "candy-shop-combos", []),
  ];
  writes = [];
  beforeClassesUpdate = null;
}

function install() {
  (supabaseAdmin as { from: unknown }).from = (table: string) => {
    const filters: [string, string, unknown][] = [];
    let op = "select";
    let payload: unknown = null;
    const matches = (r: Room) => filters.every(([k, o, v]) => {
      const cell = (r as Record<string, unknown>)[k];
      if (o === "eq" && k === "unlocked_projects") return Array.isArray(cell) && pgArrayLiteral(cell) === v;
      if (o === "eq") return cell === v;
      if (o === "is") return cell === v;
      return true;
    });
    const rows = (): unknown[] => (table === "classes" ? rooms.filter(matches) : []);
    const q: Record<string, unknown> = {};
    for (const m of ["select", "in", "order", "limit", "like", "neq", "gte"]) q[m] = () => q;
    q.update = (p: unknown) => { op = "update"; payload = p; return q; };
    q.insert = (p: unknown) => { op = "insert"; payload = p; return q; };
    q.eq = (k: string, v: unknown) => { filters.push([k, "eq", v]); return q; };
    q.is = (k: string, v: unknown) => { filters.push([k, "is", v]); return q; };
    q.filter = (k: string, o: string, v: unknown) => { filters.push([k, o, v]); return q; };
    const run = (): { data: unknown; error: null } => {
      if (op === "select") return { data: rows(), error: null };
      if (op === "update" && table === "classes") {
        beforeClassesUpdate?.();
        const hit = rooms.filter(matches);
        for (const r of hit) Object.assign(r, payload as Partial<Room>);
        writes.push({ table, op, payload, filters: [...filters], matched: hit.length });
        return { data: hit.map((r) => ({ id: r.id })), error: null };
      }
      if (op === "insert" && table === "classes") {
        const r = { ...(payload as Room), id: "new-room", created_at: "2026-11-03T00:00:00Z", archived_at: null };
        rooms.push(r);
        writes.push({ table, op, payload, filters: [], matched: 1 });
        return { data: r, error: null };
      }
      if (op === "insert" && table === "students") {
        writes.push({ table, op, payload, filters: [], matched: 1 });
        const list = payload as { name: string; grade: number | null }[];
        return { data: list.map((s, i) => ({ id: `s${i}`, name: s.name, grade: s.grade, token_prefix: "x", created_at: "" })), error: null };
      }
      writes.push({ table, op, payload, filters: [...filters], matched: 0 });
      return { data: null, error: null };
    };
    const one = async () => { const r = run(); return { data: Array.isArray(r.data) ? r.data[0] ?? null : r.data, error: null }; };
    q.maybeSingle = one;
    q.single = one;
    q.then = (resolve: (v: { data: unknown; error: null }) => unknown) => resolve(run());
    return q;
  };
}

let server: Server;
let base = "";
before(async () => {
  process.env.CLASSLAB_BYPASS_USER_ID = TEACHER;
  install();
  const app = express();
  app.use(express.json());
  app.use("/api/rooms", router);
  server = app.listen(0);
  await new Promise((r) => server.once("listening", r));
  base = `http://127.0.0.1:${(server.address() as AddressInfo).port}`;
});
after(() => { server.close(); delete process.env.CLASSLAB_BYPASS_USER_ID; });
beforeEach(() => { seed(); setLessonPolicyForTests(null); });

async function call(method: string, path: string, body?: unknown) {
  const r = await fetch(`${base}/api/rooms${path}`, {
    method,
    headers: { "content-type": "application/json", "x-classlab-bypass": "1" },
    body: body === undefined ? undefined : JSON.stringify(body),
  });
  return { status: r.status, body: await r.json() as Record<string, unknown> };
}
const post = (path: string, body: unknown) => call("POST", path, body);
const classUpdates = () => writes.filter((w) => w.table === "classes" && w.op === "update");
const landed = () => classUpdates().filter((w) => w.matched > 0);
const nothingWritten = () => assert.deepEqual(writes, [], "no write of any kind");
const roomRow = (id: string) => rooms.find((r) => r.id === id)!;

/** Every classes write the routes make touches only the active lesson and the
 *  unlock list: never module_id, never another column. */
function onlyLessonColumns() {
  for (const w of classUpdates()) {
    for (const k of Object.keys(w.payload as object)) assert.ok(["project_id", "unlocked_projects"].includes(k), `unexpected column ${k}`);
  }
  for (const w of writes) assert.ok(!["student_progress", "room_teacher_progress", "students"].includes(w.table) || w.op === "insert" && w.table === "students", `unexpected ${w.op} on ${w.table}`);
}

// ── publish / unpublish: a status change in the generated policy ─────────

test("unpublished: a lesson the room already unlocked can't be made live or unlocked again; history kept", async () => {
  setLessonPolicyForTests(policyWith({ "blip-l1-hatch": "draft" }));
  assert.equal((await post("/gus/lesson", { projectId: "blip-l1-hatch" })).body.error, "lesson_not_in_room_curriculum");
  assert.equal((await post("/gus/unlock", { projectId: "blip-l1-hatch" })).body.error, "lesson_not_in_room_curriculum");
  nothingWritten();
  assert.deepEqual(roomRow("gus").unlocked_projects, ["blip-l1-hatch"]);
  // its siblings are untouched
  assert.equal((await post("/gus/lesson", { projectId: "blip-l2-feed-it" })).status, 200);
});

test("draft -> published: a newly published lesson is accepted with no other edit", async () => {
  assert.equal((await post("/g68/lesson", { projectId: "agent-l2-structure" })).status, 409);
  setLessonPolicyForTests(policyWith({ "agent-l2-structure": "published" }));
  assert.equal((await post("/g68/lesson", { projectId: "agent-l2-structure" })).status, 200);
  assert.deepEqual(roomRow("g68").unlocked_projects, ["agent-l1-full-command", "agent-l2-structure"]);
});

test("a module whose first lesson is published is reachable; held drafts beside it are not", async () => {
  setLessonPolicyForTests(policyWith({ "m8-l1-where-ai-helps": "published" }));
  assert.equal((await post("/g68/unlock", { projectId: "m8-l1-where-ai-helps" })).status, 200);
  assert.equal((await post("/g68/unlock", { projectId: "m8-l2-interaction" })).status, 409);
});

test("array literal: every element quoted and escaped, so the compare-and-swap matches exactly", () => {
  assert.equal(pgArrayLiteral([]), "{}");
  assert.equal(pgArrayLiteral(["blip-l1-hatch", "tiny-l2-kitchen"]), '{"blip-l1-hatch","tiny-l2-kitchen"}');
  assert.equal(pgArrayLiteral(['a,b', 'say "hi"', "back\\slash"]), '{"a,b","say \\"hi\\"","back\\\\slash"}');
});

// ── scope ───────────────────────────────────────────────────────────────

test("scope: a known module_id wins; otherwise the active lesson's one paid curriculum; else none", () => {
  const cur = (id: string) => roomCurriculum(roomRow(id))?.id ?? null;
  assert.equal(cur("ava"), "coding-g1-2-paid");
  assert.equal(cur("gus"), "coding-g3-5-paid");
  assert.equal(cur("hatch-mis"), "coding-g3-5-paid", "D1: module_id anchors the cohort");
  assert.equal(cur("legacy-null"), "coding-g1-2-paid");
  assert.equal(cur("legacy-course"), "coding-g1-2-paid");
  assert.equal(cur("unresolved"), null);
  assert.equal(cur("g68"), "coding-g6-8-paid");
});

// ── POST /:id/lesson ────────────────────────────────────────────────────

test("lesson: Ava's Grade 1-2 room can make a lesson of its OTHER module live; Doodle unlock kept", async () => {
  const r = await post("/ava/lesson", { projectId: "tiny-l2-kitchen" });
  assert.equal(r.status, 200);
  assert.deepEqual(r.body, { ok: true, projectId: "tiny-l2-kitchen", unlocked: ["doodle-l1-two-jobs", "tiny-l2-kitchen"] });
  assert.equal(roomRow("ava").module_id, "teach-the-machine", "module_id never written");
  assert.equal(landed().length, 1);
  assert.deepEqual(landed()[0].filters.slice(0, 2), [["id", "eq", "ava"], ["teacher_id", "eq", TEACHER]]);
  onlyLessonColumns();
});

test("lesson: Ava's room refuses a Grade 3-5 Hatch lesson; nothing is written", async () => {
  const r = await post("/ava/lesson", { projectId: "blip-l1-hatch" });
  assert.equal(r.status, 409);
  assert.equal(r.body.error, "lesson_not_in_room_curriculum");
  nothingWritten();
  assert.deepEqual(roomRow("ava").unlocked_projects, ["doodle-l1-two-jobs"]);
});

test("lesson: Gus's Grade 3-5 room refuses Tiny and Doodle; takes the next Hatch lesson", async () => {
  assert.equal((await post("/gus/lesson", { projectId: "tiny-l2-kitchen" })).status, 409);
  assert.equal((await post("/gus/lesson", { projectId: "doodle-l1-two-jobs" })).status, 409);
  nothingWritten();
  const r = await post("/gus/lesson", { projectId: "blip-l2-feed-it" });
  assert.equal(r.status, 200);
  assert.deepEqual(roomRow("gus").unlocked_projects, ["blip-l1-hatch", "blip-l2-feed-it"]);
  onlyLessonColumns();
});

test("lesson: an unpublished lesson of the room's own curriculum is refused", async () => {
  assert.equal((await post("/ava/lesson", { projectId: "doodle-l10-expo" })).body.error, "lesson_not_in_room_curriculum");
  assert.equal((await post("/g68/lesson", { projectId: "agent-l2-structure" })).body.error, "lesson_not_in_room_curriculum");
  nothingWritten();
});

test("lesson (D1): a misplaced Tiny lesson in a Hatch room stays in history; Tiny is refused, Hatch accepted", async () => {
  assert.equal((await post("/hatch-mis/lesson", { projectId: "tiny-l3-loops" })).status, 409);
  assert.equal((await post("/hatch-mis/lesson", { projectId: "tiny-l2-kitchen" })).status, 409, "even though already unlocked");
  nothingWritten();
  assert.equal((await post("/hatch-mis/lesson", { projectId: "blip-l1-hatch" })).status, 200);
  assert.deepEqual(roomRow("hatch-mis").unlocked_projects, ["blip-l1-hatch", "tiny-l2-kitchen"]);
  assert.equal(roomRow("hatch-mis").project_id, "blip-l1-hatch");
});

test("lesson: older rows resolve from their active lesson; an unresolvable room refuses everything", async () => {
  assert.equal((await post("/legacy-null/lesson", { projectId: "doodle-l1-two-jobs" })).status, 200);
  assert.equal((await post("/legacy-null/lesson", { projectId: "blip-l1-hatch" })).status, 409);
  assert.equal((await post("/legacy-course/lesson", { projectId: "doodle-l2-teach-it" })).status, 200);
  seed();
  const r = await post("/unresolved/lesson", { projectId: "tiny-l1-signal" });
  assert.equal(r.status, 409);
  assert.equal(r.body.error, "room_curriculum_unresolved");
  nothingWritten();
});

test("lesson: a demo room behaves exactly as before", async () => {
  const r = await post("/demo/lesson", { projectId: "pizza-fractions" });
  assert.equal(r.status, 200);
  assert.deepEqual(r.body, { ok: true, projectId: "pizza-fractions", unlocked: ["pizza-fractions"] });
});

test("lesson: unknown room 404, bad body 400, as before, with no writes", async () => {
  assert.equal((await post("/nope/lesson", { projectId: "blip-l1-hatch" })).status, 404);
  assert.equal((await post("/gus/lesson", { projectId: "" })).status, 400);
  nothingWritten();
});

// ── POST /:id/unlock ────────────────────────────────────────────────────

test("unlock: same curriculum rule; the active lesson does not change", async () => {
  assert.equal((await post("/gus/unlock", { projectId: "tiny-l2-kitchen" })).body.error, "lesson_not_in_room_curriculum");
  assert.equal((await post("/unresolved/unlock", { projectId: "tiny-l1-signal" })).body.error, "room_curriculum_unresolved");
  nothingWritten();
  const r = await post("/ava/unlock", { projectId: "tiny-l3-loops" });
  assert.equal(r.status, 200);
  assert.deepEqual(r.body, { ok: true, unlocked: ["doodle-l1-two-jobs", "tiny-l3-loops"] });
  assert.equal(roomRow("ava").project_id, "doodle-l1-two-jobs");
  onlyLessonColumns();
});

test("unlock: an already-unlocked lesson is a no-op (no write), as before", async () => {
  const r = await post("/gus/unlock", { projectId: "blip-l1-hatch" });
  assert.deepEqual(r.body, { ok: true, unlocked: ["blip-l1-hatch"] });
  nothingWritten();
});

test("unlock: a demo room behaves exactly as before", async () => {
  const r = await post("/demo/unlock", { projectId: "pizza-fractions" });
  assert.deepEqual(r.body, { ok: true, unlocked: ["pizza-fractions"] });
});

test("unlock: a row whose unlock list was never set takes its first unlock", async () => {
  const r = await post("/null-array/unlock", { projectId: "blip-l2-feed-it" });
  assert.equal(r.status, 200);
  assert.deepEqual(roomRow("null-array").unlocked_projects, ["blip-l2-feed-it"]);
  assert.deepEqual(landed()[0].filters.at(-1), ["unlocked_projects", "is", null]);
});

// ── two requests at once ────────────────────────────────────────────────

test("race: another unlock lands between read and write; both survive, nothing is lost", async () => {
  let once = true;
  beforeClassesUpdate = () => {
    if (!once) return;
    once = false;
    roomRow("ava").unlocked_projects = [...roomRow("ava").unlocked_projects!, "doodle-l2-teach-it"];
  };
  const r = await post("/ava/unlock", { projectId: "tiny-l1-signal" });
  assert.equal(r.status, 200);
  assert.deepEqual(roomRow("ava").unlocked_projects, ["doodle-l1-two-jobs", "doodle-l2-teach-it", "tiny-l1-signal"]);
  assert.deepEqual(r.body.unlocked, ["doodle-l1-two-jobs", "doodle-l2-teach-it", "tiny-l1-signal"]);
  assert.deepEqual(classUpdates().map((w) => w.matched), [0, 1], "first write refused, retry landed");
});

test("race: /lesson keeps an unlock that landed in between, and still sets the active lesson", async () => {
  let once = true;
  beforeClassesUpdate = () => {
    if (!once) return;
    once = false;
    roomRow("gus").unlocked_projects = ["blip-l1-hatch", "blip-l3-train-test"];
  };
  const r = await post("/gus/lesson", { projectId: "blip-l2-feed-it" });
  assert.equal(r.status, 200);
  assert.deepEqual(roomRow("gus").unlocked_projects, ["blip-l1-hatch", "blip-l3-train-test", "blip-l2-feed-it"]);
  assert.equal(roomRow("gus").project_id, "blip-l2-feed-it");
});

test("race: when the list keeps changing, the route gives up with 409 and writes nothing of its own", async () => {
  let n = 0;
  beforeClassesUpdate = () => { roomRow("gus").unlocked_projects = [...roomRow("gus").unlocked_projects!, `blip-x${n++}`]; };
  const r = await post("/gus/unlock", { projectId: "blip-l2-feed-it" });
  assert.equal(r.status, 409);
  assert.equal(r.body.error, "unlock_conflict");
  assert.equal(landed().length, 0);
  assert.ok(!roomRow("gus").unlocked_projects!.includes("blip-l2-feed-it"));
  assert.ok(classUpdates().length <= 3, "bounded retries");
});

// ── POST / (create) ─────────────────────────────────────────────────────

test("create: a new classroom starts with ZERO unlocks; its anchor lesson is stored, not unlocked", async () => {
  const r = await post("/", { name: "Hatch class", type: "classroom", moduleId: "how-ai-works", projectId: "blip-l1-hatch", students: [{ name: "Kid", grade: 4 }] });
  assert.equal(r.status, 200);
  const ins = writes.find((w) => w.table === "classes" && w.op === "insert")!;
  assert.deepEqual((ins.payload as Room).unlocked_projects, []);
  assert.equal((ins.payload as Room).module_id, "how-ai-works");
  assert.equal((ins.payload as Room).project_id, "blip-l1-hatch");
  assert.equal((ins.payload as Room).type, "classroom");
});

test("create: a classroom needs a known paid module and a published anchor lesson in it; refusals insert nothing", async () => {
  const base = { name: "C", type: "classroom", students: [{ name: "Kid" }] };
  for (const body of [
    { ...base, projectId: "blip-l1-hatch" },                                     // no module
    { ...base, moduleId: "coding-g1-2", projectId: "tiny-l1-signal" },           // not a module
    { ...base, moduleId: "how-ai-works", projectId: "tiny-l1-signal" },          // lesson of another module
    { ...base, moduleId: "teach-the-machine", projectId: "doodle-l10-expo" },    // unpublished
    { ...base, moduleId: "ai-inside-your-product", projectId: "m8-l1-where-ai-helps" }, // module with nothing published
  ]) {
    const r = await post("/", body);
    assert.equal(r.status, 400, JSON.stringify(body));
    assert.equal(r.body.error, "invalid_classroom_lesson");
  }
  assert.deepEqual(writes.filter((w) => w.table === "classes" || w.table === "students"), []);
});

test("create: a demo room is created exactly as before", async () => {
  const r = await post("/", { name: "Demo", projectId: "candy-shop-combos", students: [{ name: "Kid" }] });
  assert.equal(r.status, 200);
  const ins = writes.find((w) => w.table === "classes" && w.op === "insert")!.payload as Room;
  assert.deepEqual(ins.unlocked_projects, []);
  assert.equal(ins.module_id, null);
  assert.equal(ins.type, "demo");
});

// ── reads ───────────────────────────────────────────────────────────────

test("list: each room carries its curriculum, module ids and unlocks; read-only", async () => {
  const r = await call("GET", "");
  assert.equal(r.status, 200);
  const by = Object.fromEntries((r.body.rooms as { id: string }[]).map((x) => [x.id, x as Record<string, unknown>]));
  assert.equal(by.ava.curriculumId, "coding-g1-2-paid");
  assert.equal(by.gus.curriculumId, "coding-g3-5-paid");
  assert.equal(by["hatch-mis"].curriculumId, "coding-g3-5-paid");
  assert.equal(by.unresolved.curriculumId, null);
  assert.equal(by.demo.curriculumId, null);
  assert.deepEqual(by.gus.modules, ["how-ai-works"]);
  assert.deepEqual(by["hatch-mis"].unlocked, ["blip-l1-hatch", "tiny-l2-kitchen"]);
  assert.deepEqual(by["null-array"].unlocked, []);
  nothingWritten();
});

test("detail: the room carries its curriculum; read-only", async () => {
  const r = await call("GET", "/gus");
  assert.equal(r.status, 200);
  const room = r.body.room as Record<string, unknown>;
  assert.equal(room.curriculumId, "coding-g3-5-paid");
  assert.deepEqual(room.modules, ["how-ai-works"]);
  assert.equal(((await call("GET", "/demo")).body.room as Record<string, unknown>).curriculumId, null);
  nothingWritten();
});

test("no test in this file tried the network", () => {
  assert.equal(net.refused(), 0);
});
