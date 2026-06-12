// End-to-end stress test for the rooms + play flow.
//
//   Against the mock:  node scripts/stress.mjs            (JWT=stress-teacher)
//   Against real dev:  BASE=http://localhost:3001 JWT=<supabase access_token> \
//                        node scripts/stress.mjs
//
// Exercises: whoami → create room (30 students) → all students hello →
// concurrent progress writes + events while the teacher polls the
// dashboard endpoints → cap behavior (rate cap, spend cap, hello flood)
// → final consistency verification. Prints latency stats per op.
const BASE = process.env.BASE ?? "http://127.0.0.1:3101";
const JWT = process.env.JWT ?? "stress-teacher";
const N_STUDENTS = Number(process.env.N_STUDENTS ?? 30);
const WRITES_PER_STUDENT = Number(process.env.WRITES ?? 15);

const lat = {}; // op → number[]
function rec(op, ms) { (lat[op] ??= []).push(ms); }
function stats(arr) {
  const s = arr.slice().sort((a, b) => a - b);
  const pct = (p) => s[Math.min(s.length - 1, Math.floor((p / 100) * s.length))];
  return {
    n: s.length,
    avg: Math.round(s.reduce((a, b) => a + b, 0) / s.length),
    p50: Math.round(pct(50)),
    p95: Math.round(pct(95)),
    max: Math.round(s[s.length - 1]),
  };
}

let failures = 0;
function fail(msg) { failures++; console.error(`  ✗ ${msg}`); }
function ok(msg) { console.log(`  ✓ ${msg}`); }

async function call(op, method, path, { jwt, token, body, expect } = {}) {
  const t0 = performance.now();
  const r = await fetch(`${BASE}${path}`, {
    method,
    headers: {
      "Content-Type": "application/json",
      ...(jwt ? { Authorization: `Bearer ${jwt}` } : {}),
      ...(token ? { "X-Student-Token": token } : {}),
    },
    body: body !== undefined ? JSON.stringify(body) : undefined,
  });
  rec(op, performance.now() - t0);
  const text = await r.text();
  let json = null;
  try { json = text ? JSON.parse(text) : null; } catch { /* */ }
  if (expect && r.status !== expect) {
    fail(`${op}: expected ${expect}, got ${r.status} ${text.slice(0, 120)}`);
  }
  return { status: r.status, json };
}

function fakeBlocks(nBlocks) {
  // Shape-compatible with Blockly serialization output, sized realistically.
  const blocks = [{ type: "event_when_flag_clicked", id: "hat", x: 24, y: 24 }];
  let prev = blocks[0];
  for (let i = 0; i < nBlocks; i++) {
    const b = { type: i % 2 ? "movement_up" : "movement_right", id: `b${i}` };
    prev.next = { block: b };
    prev = b;
  }
  return { blocks: { languageVersion: 0, blocks: [blocks[0]] } };
}

function fakeState(step, taskIds) {
  return {
    projectId: "robo-big-day-out-v2",
    currentTaskId: taskIds[Math.min(step, taskIds.length - 1)],
    completedTaskIds: taskIds.slice(0, step),
    totalElapsedMs: step * 90_000,
    rescuedFriends: step >= 5 ? ["whiskers", "beep"] : step >= 3 ? ["whiskers"] : [],
    appLab: fakeBlocks(10 + step * 4),
    notesPerTask: {},
    chatMessages: [],
  };
}

const TASK_IDS = [
  "wake-up", "front-door", "save-whiskers", "park-pain", "beeps-spring",
  "sparkys-cave", "sparkys-flashlight", "save-glimmer", "paint-rocket",
  "launch", "big-party", "wrap",
];

async function main() {
  console.log(`\n═══ ClassLab stress · ${BASE} · ${N_STUDENTS} students × ${WRITES_PER_STUDENT} writes ═══\n`);

  // 1. Teacher auth gate
  console.log("1) Teacher whoami (invite auto-claim)");
  const who = await call("whoami", "GET", "/api/auth/whoami", { jwt: JWT, expect: 200 });
  if (who.json?.role === "teacher") ok(`teacher recognised: ${who.json.email}`);
  else fail("whoami did not return teacher role");

  // 2. Create room with N students
  console.log("2) Create room");
  const students = Array.from({ length: N_STUDENTS }, (_, i) => ({
    name: `Stress Kid ${i + 1}`,
    grade: (i % 5) + 1,
  }));
  const created = await call("createRoom", "POST", "/api/rooms", {
    jwt: JWT, expect: 200,
    body: { name: "Stress Test Room", projectId: "robo-big-day-out-v2", students },
  });
  const roster = created.json?.students ?? [];
  if (roster.length === N_STUDENTS) ok(`room created, ${roster.length} tokens minted`);
  else fail(`expected ${N_STUDENTS} students, got ${roster.length}`);
  const roomId = created.json?.room?.id;
  const tokens = new Set(roster.map((s) => s.token));
  if (tokens.size !== roster.length) fail("duplicate tokens minted!");

  // 3. Hello for every student
  console.log("3) Student hellos");
  const hellos = await Promise.all(
    roster.map((s) => call("hello", "POST", "/api/play/hello", {
      body: { token: s.token }, expect: 200,
    })),
  );
  const helloOk = hellos.filter((h) => h.status === 200).length;
  if (helloOk === roster.length) ok(`all ${helloOk} hellos returned 200 with roster`);
  const sampleMembers = hellos[0]?.json?.members?.length ?? 0;
  if (sampleMembers !== N_STUDENTS) fail(`hello roster has ${sampleMembers} members, expected ${N_STUDENTS}`);
  else ok("hello payload includes full room roster (names only)");
  if (JSON.stringify(hellos[0]?.json ?? {}).includes(roster[1].token)) {
    fail("SECURITY: another student's token leaked in hello payload!");
  } else ok("no foreign tokens in hello payload");

  // 4. Bad token rejected
  const bad = await call("helloBad", "POST", "/api/play/hello", {
    body: { token: "x".repeat(22) }, expect: 404,
  });
  if (bad.status === 404) ok("invalid token rejected (404)");

  // 5. Concurrent progress writes + events, teacher polling in parallel
  console.log(`4) Concurrent load: ${N_STUDENTS} students × ${WRITES_PER_STUDENT} writes + teacher polling`);
  const t0 = performance.now();
  const studentWork = roster.map(async (s) => {
    for (let step = 1; step <= WRITES_PER_STUDENT; step++) {
      const writeStep = Math.min(step, TASK_IDS.length);
      await call("putProgress", "PUT", "/api/play/progress", {
        token: s.token, expect: 200,
        body: { projectId: "robo-big-day-out-v2", state: fakeState(writeStep, TASK_IDS) },
      });
      await call("postEvent", "POST", "/api/play/event", {
        token: s.token, expect: 200,
        body: { type: "task_complete", payload: { taskId: TASK_IDS[writeStep - 1] } },
      });
    }
  });
  const teacherWork = (async () => {
    for (let i = 0; i < 20; i++) {
      await call("listRooms", "GET", "/api/rooms", { jwt: JWT, expect: 200 });
      await call("roomDetail", "GET", `/api/rooms/${roomId}`, { jwt: JWT, expect: 200 });
      await call("studentPeek", "GET", `/api/rooms/${roomId}/students/${roster[i % roster.length].id}`, {
        jwt: JWT, expect: 200,
      });
    }
  })();
  await Promise.all([...studentWork, teacherWork]);
  const loadSecs = ((performance.now() - t0) / 1000).toFixed(1);
  ok(`load phase done in ${loadSecs}s (${N_STUDENTS * WRITES_PER_STUDENT * 2} writes + 60 teacher reads)`);

  // 6. Consistency: every student's final progress visible to teacher
  console.log("5) Consistency check");
  const detail = await call("roomDetailFinal", "GET", `/api/rooms/${roomId}`, { jwt: JWT, expect: 200 });
  const progressRows = detail.json?.progress ?? [];
  const wrongCounts = progressRows.filter(
    (p) => p.completed_task_ids.length !== Math.min(WRITES_PER_STUDENT, TASK_IDS.length),
  );
  if (progressRows.length === N_STUDENTS && wrongCounts.length === 0) {
    ok(`all ${N_STUDENTS} progress rows present with correct final completed counts`);
  } else {
    fail(`progress rows: ${progressRows.length}/${N_STUDENTS}, wrong counts: ${wrongCounts.length}`);
  }
  const withBlocks = progressRows.filter((p) => p.blocks_json != null).length;
  if (withBlocks === N_STUDENTS) ok("blocks_json captured for every student (live mirror source)");
  else fail(`blocks_json missing for ${N_STUDENTS - withBlocks} students`);

  // 7. Cap behavior (api must run with STUDENT_AI_CALLS_PER_HOUR=5,
  //    STUDENT_SPEND_CAP_CENTS=0 for these to be meaningful)
  console.log("6) Caps");
  const capKid = roster[0];
  const chatResults = [];
  for (let i = 0; i < 8; i++) {
    const r = await call("aiChat", "POST", "/api/play/ai/chat", {
      token: capKid.token,
      body: { messages: [{ role: "user", content: "hi" }] },
    });
    chatResults.push(r.status);
  }
  const under = chatResults.filter((s) => s === 400).length; // no OPENAI key → 400 after rate check
  const capped = chatResults.filter((s) => s === 429).length;
  if (capped >= 3) ok(`chat rate cap engaged: ${under}× pass-through, ${capped}× 429`);
  else fail(`chat rate cap NOT engaged (statuses: ${chatResults.join(",")})`);

  const img = await call("aiImage", "POST", "/api/play/ai/image", {
    token: roster[1].token,
    body: { prompt: "a tiger", filename: "t.png" },
  });
  if (img.status === 429 && img.json?.reason === "student_spend_capped") {
    ok("image spend cap blocks BEFORE the paid FAL call");
  } else {
    fail(`image cap expected 429/student_spend_capped, got ${img.status} ${JSON.stringify(img.json)}`);
  }

  // 8. Hello flood (token-guessing brake)
  const flood = await Promise.all(
    Array.from({ length: 120 }, () => call("helloFlood", "POST", "/api/play/hello", {
      body: { token: "y".repeat(22) },
    })),
  );
  const blocked = flood.filter((f) => f.status === 429).length;
  if (blocked > 0) ok(`hello flood throttled: ${blocked}/120 requests got 429`);
  else fail("hello flood was NOT throttled (check PLAY_HELLO_PER_IP_PER_HOUR)");

  // ── Report ──
  console.log("\n═══ Latency (ms) ═══");
  console.log("op".padEnd(16), "n".padStart(5), "avg".padStart(6), "p50".padStart(6), "p95".padStart(6), "max".padStart(6));
  for (const [op, arr] of Object.entries(lat)) {
    const s = stats(arr);
    console.log(op.padEnd(16), String(s.n).padStart(5), String(s.avg).padStart(6),
      String(s.p50).padStart(6), String(s.p95).padStart(6), String(s.max).padStart(6));
  }
  console.log(failures === 0 ? "\n✅ STRESS PASSED — 0 failures\n" : `\n❌ ${failures} FAILURES\n`);
  process.exit(failures === 0 ? 0 : 1);
}

main().catch((e) => { console.error(e); process.exit(1); });
