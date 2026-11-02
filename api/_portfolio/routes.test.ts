/**
 * The real portfolio routes (PR-6), over HTTP, against the in-memory
 * PortfolioDb (memoryDb.ts keeps portfolio_commit's promises; the SQL itself is
 * proven by scripts/portfolio-migration-dryrun.sh). Auth is stubbed: the
 * student and the teacher come from test headers.
 *
 *   pnpm -F @class-lab/api exec node --import tsx --test _portfolio/routes.test.ts
 */
import { test } from "node:test";
import assert from "node:assert/strict";
import express, { type RequestHandler } from "express";
import type { AddressInfo } from "node:net";
import { portfolioRouter } from "./routes.js";
import { MemoryDb } from "./memoryDb.js";
import { PORTFOLIO_LESSONS } from "./lessons.generated.js";
import type { StudentCtx } from "../_utils/playAuth.js";

const ROOM = "00000000-0000-4000-8000-0000000000c1";
const OTHER_ROOM = "00000000-0000-4000-8000-0000000000c2";
const AANYA = "00000000-0000-4000-8000-0000000000a1";
const RAVI = "00000000-0000-4000-8000-0000000000a2";
const ZOYA = "00000000-0000-4000-8000-0000000000a3";
const T1 = "00000000-0000-4000-8000-0000000000e1";
const T2 = "00000000-0000-4000-8000-0000000000e2";

function ctxOf(id: string, projectId: string, classId = ROOM): StudentCtx {
  const name = id === AANYA ? "Aanya Rao" : id === RAVI ? "Ravi" : "Zoya Khan";
  return { id, name, classId, teacherId: T1, projectId, type: "demo", classType: "demo", unlockedProjects: [], grade: 1 };
}

async function start() {
  const db = new MemoryDb({
    rooms: [{ id: ROOM, teacherId: T1 }, { id: OTHER_ROOM, teacherId: T2 }],
    students: [
      { id: AANYA, classId: ROOM, name: "Aanya Rao", grade: 1 },
      { id: RAVI, classId: ROOM, name: "Ravi", grade: 1 },
      { id: ZOYA, classId: OTHER_ROOM, name: "Zoya Khan", grade: 7 },
    ],
    teachers: { [T1]: "Ms Rao", [T2]: "Mr Shah" },
  });
  // Stub auth: X-Test-Student "<id>:<project>", X-Test-Teacher "<id>".
  const student: RequestHandler = (req, res, next) => {
    const [id, project] = String(req.headers["x-test-student"] ?? "").split(":");
    if (!id) return res.status(401).json({ error: "unauthenticated" });
    req.student = ctxOf(id, project, id === ZOYA ? OTHER_ROOM : ROOM);
    next();
  };
  const teacher: RequestHandler = (req, res, next) => {
    const id = String(req.headers["x-test-teacher"] ?? "");
    if (!id) return res.status(401).json({ error: "unauthenticated" });
    req.userId = id;
    next();
  };
  const app = express();
  app.use(express.json());
  app.use(portfolioRouter(db, { student, teacher }));
  const server = app.listen(0);
  const base = `http://127.0.0.1:${(server.address() as AddressInfo).port}`;
  const call = async (method: string, path: string, o: { kid?: string; project?: string; teacher?: string; parent?: string; body?: unknown } = {}) => {
    const r = await fetch(base + path, {
      method,
      headers: {
        "Content-Type": "application/json",
        ...(o.kid ? { "X-Test-Student": `${o.kid}:${o.project ?? "robo-junior"}` } : {}),
        ...(o.teacher ? { "X-Test-Teacher": o.teacher } : {}),
        ...(o.parent ? { "X-Parent-Token": o.parent } : {}),
      },
      body: o.body === undefined ? undefined : JSON.stringify(o.body),
    });
    const type = r.headers.get("content-type") ?? "";
    return { status: r.status, headers: r.headers, body: type.includes("json") ? await r.json() : Buffer.from(await r.arrayBuffer()) } as { status: number; headers: Headers; body: any };
  };
  return { db, call, close: () => server.close() };
}

const robo = PORTFOLIO_LESSONS["robo-junior"];
const prog = (...types: string[]) => {
  let next: unknown;
  for (const t of [...types].reverse()) next = { block: { type: t, ...(next ? { next } : {}) } };
  return { blocks: { languageVersion: 0, blocks: [{ type: "event_when_flag_clicked", ...(next ? { next } : {}) }] } };
};
const loop5 = { blocks: { languageVersion: 0, blocks: [{ type: "event_when_flag_clicked", next: { block: { type: "controls_repeat_ext", inputs: { TIMES: { shadow: { type: "math_number", fields: { NUM: 5 } } }, DO: { block: { type: "movement_up" } } } } } }] } };

test("the whole story: send → teacher → parent → public, then favourite, hide and show", async () => {
  const { db, call, close } = await start();
  try {
    let my = await call("GET", "/api/play/portfolio", { kid: AANYA });
    assert.equal(my.status, 200);
    assert.equal(my.body.pieces[0].projectId, "robo-junior");
    assert.match(my.body.pieces[0].notReady, /Finish/, "not finished: the reason shows before any send");

    db.setProgress(AANYA, "robo-junior", {
      completed_task_ids: robo.tasks.map((t) => t.id), blocks_by_task: { "climb-loop": prog("movement_up", "movement_up") },
      extra: { appLabProjects: { "robo-junior": { solvedByTask: { "wake-up": prog("movement_up"), "climb-loop": loop5 } } } },
    });
    const pre = await call("GET", "/api/play/portfolio/pieces/robo-junior/preview", { kid: AANYA });
    const last = pre.body.frozen.levels.at(-1);
    assert.equal(last.blocks, 2, "the solving program (stamped on the win), not the later canvas");
    assert.ok(last.replay?.reached, "its replay reaches the goal");

    assert.equal((await call("POST", "/api/play/portfolio/pieces/robo-junior/send", { kid: AANYA, body: { caption: "I fixed it" } })).body.error, "no_wall_name");
    assert.equal((await call("PUT", "/api/play/portfolio/wall", { kid: AANYA, body: { wallName: "Brave Otter" } })).status, 200);
    assert.equal((await call("POST", "/api/play/portfolio/pieces/robo-junior/send", { kid: AANYA, body: { caption: "aanya made this" } })).body.error, "caption", "her own name is refused");
    const v = (await call("POST", "/api/play/portfolio/pieces/robo-junior/send", { kid: AANYA, body: { caption: "I fixed the rocket" } })).body;
    assert.equal(v.status, "with_teacher");

    assert.equal((await call("GET", `/api/rooms/${ROOM}/portfolio/queue`, { teacher: T2 })).status, 404, "another teacher's room: not found");
    const q = await call("GET", `/api/rooms/${ROOM}/portfolio/queue`, { teacher: T1 });
    assert.equal(q.body.length, 1);
    assert.equal((await call("GET", "/api/portfolio/summary", { teacher: T1 })).body[ROOM].toCheck, 1);
    const named = await call("POST", `/api/rooms/${ROOM}/portfolio/versions/${v.id}/review`, { teacher: T1, body: { action: "approve", checks: { noPersonalDetails: true }, frozenSha: v.frozenSha, wallNote: "Great work, Ms Rao" } });
    assert.equal(named.status, 422, "the teacher's own name in the wall note is refused");
    const ok = await call("POST", `/api/rooms/${ROOM}/portfolio/versions/${v.id}/review`, { teacher: T1, body: { action: "approve", checks: { noPersonalDetails: true }, frozenSha: v.frozenSha, wallNote: "You found the loop!" } });
    assert.equal(ok.body.status, "teacher_approved");

    assert.equal((await call("GET", "/api/family/portfolio", { parent: "wrong-code" })).status, 401);
    const code = (await call("POST", `/api/rooms/${ROOM}/portfolio/walls/${AANYA}/parent-link`, { teacher: T1 })).body.code;
    assert.ok(![...db.walls.values()].some((w) => w.parent_token_hash === code), "only the hash is saved");
    const fam = await call("GET", "/api/family/portfolio", { parent: code });
    assert.equal(fam.body.childFirstName, "Aanya");
    assert.equal(fam.body.awaiting.length, 1);
    assert.equal((await call("POST", `/api/family/portfolio/versions/${v.id}/approve`, { parent: code, body: { frozenSha: "0".repeat(64) } })).status, 409, "a stale preview is refused");
    assert.equal((await call("POST", `/api/family/portfolio/versions/${v.id}/approve`, { parent: code, body: { frozenSha: v.frozenSha } })).body.status, "published");

    my = await call("GET", "/api/play/portfolio", { kid: AANYA });
    const link = my.body.linkId;
    const wall = await call("GET", `/api/public/wall/${link}`);
    assert.equal(wall.status, 200);
    assert.equal(wall.headers.get("cache-control"), "no-store");
    assert.equal(wall.body.pieces[0].wallNote, "You found the loop!");
    assert.ok(wall.body.pieces[0].eyebrow, "the card names its lesson");
    assert.ok(!JSON.stringify(wall.body).includes("Aanya"), "no real name in public");

    assert.equal((await call("POST", "/api/play/portfolio/favourite", { kid: AANYA, body: { projectId: "robo-junior" } })).body.favourite, "robo-junior");
    assert.equal((await call("GET", `/api/public/wall/${link}`)).body.pieces[0].favourite, true);

    await call("POST", "/api/play/portfolio/pieces/robo-junior/visibility", { kid: AANYA, body: { hidden: true } });
    const gone = await call("GET", `/api/public/wall/${link}`);
    assert.deepEqual([gone.status, gone.body], [404, { status: "unavailable" }], "hidden: the same miss as an unknown link");
    await call("POST", "/api/play/portfolio/pieces/robo-junior/visibility", { kid: AANYA, body: { hidden: false } });
    assert.equal((await call("GET", `/api/public/wall/${link}`)).status, 200, "shown again without a new approval");
  } finally {
    close();
  }
});

test("misses look the same; reports are counted, never confirmed", async () => {
  const { db, call, close } = await start();
  try {
    for (const path of ["/api/public/wall/short", "/api/public/wall/AbCdEfGh1234", "/api/public/piece/AbCdEfGh1234/robo-junior"]) {
      const r = await call("GET", path);
      assert.deepEqual([r.status, r.body], [404, { status: "unavailable" }], path);
      assert.equal(r.headers.get("x-robots-tag"), "noindex, nofollow, noarchive, noimageindex");
    }
    assert.deepEqual((await call("POST", "/api/public/report", { body: { linkId: "AbCdEfGh1234", reason: "unkind" } })).body, { ok: true });
    // A real wall, then reports: a bad reason is dropped, a good one reaches the teacher.
    await call("PUT", "/api/play/portfolio/wall", { kid: AANYA, body: { wallName: "Brave Otter" } });
    const link = [...db.walls.values()][0].link_id;
    await call("POST", "/api/public/report", { body: { linkId: link, reason: "made_up" } });
    assert.equal(db.reports.size, 0, "an unknown reason is not saved");
    await call("POST", "/api/public/report", { body: { linkId: link, reason: "unkind", note: "mean words" } });
    assert.equal((await call("GET", "/api/portfolio/summary", { teacher: T1 })).body[ROOM].reported, 1);
  } finally {
    close();
  }
});

test("saves: a conflict is retried once; a second one says try again; names are unique per class", async () => {
  const { db, call, close } = await start();
  try {
    db.failNextCommits = 1;
    assert.equal((await call("PUT", "/api/play/portfolio/wall", { kid: AANYA, body: { wallName: "Brave Otter" } })).status, 200, "one conflict: reloaded and saved");
    db.failNextCommits = 2;
    const busy = await call("PUT", "/api/play/portfolio/wall", { kid: AANYA, body: { wallName: "Calm Walrus" } });
    assert.deepEqual([busy.status, busy.body.error], [409, "busy"]);
    const taken = await call("PUT", "/api/play/portfolio/wall", { kid: RAVI, body: { wallName: "Brave Otter" } });
    assert.deepEqual([taken.status, taken.body.error], [409, "name_taken_in_class"]);
    assert.equal((await call("PUT", "/api/play/portfolio/wall", { kid: ZOYA, project: "hero-comic-studio", body: { wallName: "Brave Otter" } })).status, 200, "another class may use it");
  } finally {
    close();
  }
});

test("frozen images: filed under the child, readable only by who may see them", async () => {
  const { db, call, close } = await start();
  try {
    const comic = PORTFOLIO_LESSONS["hero-comic-studio"];
    const png = Buffer.from("89504e470d0a1a0a0000000d49484452", "hex");
    db.setOutput(ZOYA, "hero-comic-studio", comic.portfolio.source?.output ?? "comic_page.png", { data: png, mime: "image/png" });
    db.setProgress(ZOYA, "hero-comic-studio", { completed_task_ids: comic.tasks.map((t) => t.id), blocks_by_task: null, extra: { characterSheet: { hero_name: "Captain Frost" } } });
    const me = { kid: ZOYA, project: "hero-comic-studio" };
    const pre = await call("GET", "/api/play/portfolio/pieces/hero-comic-studio/preview", me);
    const ref = pre.body.frozen.image.ref;
    assert.ok(db.frozen.has(`${ZOYA}/${ref}`), "copied into frozen storage under the child");
    const mine = await call("GET", `/api/play/portfolio/frozen/${ref}`, me);
    assert.deepEqual([mine.status, mine.headers.get("content-type")], [200, "image/png"]);
    assert.equal((await call("GET", `/api/play/portfolio/frozen/${ref}`, { kid: AANYA })).status, 404, "another child: not theirs");
    assert.equal((await call("GET", `/api/rooms/${OTHER_ROOM}/portfolio/frozen/${ref}`, { teacher: T2 })).status, 404, "the teacher sees it only once it is sent");
    await call("PUT", "/api/play/portfolio/wall", { ...me, body: { wallName: "Bold Narwhal" } });
    await call("POST", "/api/play/portfolio/pieces/hero-comic-studio/send", { ...me, body: { caption: "My hero freezes the storm" } });
    assert.equal((await call("GET", `/api/rooms/${OTHER_ROOM}/portfolio/frozen/${ref}`, { teacher: T2 })).status, 200);
    assert.equal((await call("GET", `/api/rooms/${OTHER_ROOM}/portfolio/frozen/${ref}`, { teacher: T1 })).status, 404, "not this teacher's room");
  } finally {
    close();
  }
});

test("a new public link retires the old one: it misses like any unknown link", async () => {
  const { db, call, close } = await start();
  try {
    db.setProgress(AANYA, "robo-junior", { completed_task_ids: robo.tasks.map((t) => t.id), blocks_by_task: null, extra: { appLabProjects: { "robo-junior": { solvedByTask: { "climb-loop": loop5 } } } } });
    await call("PUT", "/api/play/portfolio/wall", { kid: AANYA, body: { wallName: "Brave Otter" } });
    const v = (await call("POST", "/api/play/portfolio/pieces/robo-junior/send", { kid: AANYA, body: { caption: "I fixed the rocket" } })).body;
    await call("POST", `/api/rooms/${ROOM}/portfolio/versions/${v.id}/review`, { teacher: T1, body: { action: "approve", checks: { noPersonalDetails: true }, frozenSha: v.frozenSha } });
    const code = (await call("POST", `/api/rooms/${ROOM}/portfolio/walls/${AANYA}/parent-link`, { teacher: T1 })).body.code;
    await call("POST", `/api/family/portfolio/versions/${v.id}/approve`, { parent: code, body: { frozenSha: v.frozenSha } });
    const old = (await call("GET", "/api/play/portfolio", { kid: AANYA })).body.linkId;
    assert.equal((await call("GET", `/api/public/wall/${old}`)).status, 200);
    assert.deepEqual((await call("POST", `/api/rooms/${ROOM}/portfolio/walls/${AANYA}/public-link`, { teacher: T1 })).body, { ok: true });
    assert.equal((await call("GET", `/api/public/wall/${old}`)).status, 404, "the old link is dead");
    assert.ok(db.retired.get(old)?.student_id === AANYA, "the retired link is saved under her");
    const fresh = (await call("GET", "/api/play/portfolio", { kid: AANYA })).body.linkId;
    assert.ok(fresh && fresh !== old && (await call("GET", `/api/public/wall/${fresh}`)).status === 200, "the new link works");
    // The parent's stop takes everything down and retires the link too.
    assert.deepEqual((await call("POST", "/api/family/portfolio/stop", { parent: code })).body, { ok: true });
    assert.equal((await call("GET", `/api/public/wall/${fresh}`)).status, 404);
  } finally {
    close();
  }
});
