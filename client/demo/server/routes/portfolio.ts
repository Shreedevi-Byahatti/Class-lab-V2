// LOCAL DEMO ONLY. client/demo/server/routes/portfolio.ts, OWNED BY THE
// PORTFOLIO SESSION (layout's contract: SYNC 33444fab). The fake server answers the same routes and
// shapes as the real api will (SYNC f491540a); every rule lives in
// lib/portfolio/engine.ts, so this file only wires requests to it.
//
// DEMO ONLY: in-memory state in ctx.db.ext.portfolio, no Supabase, no AI.

import { createHash, randomBytes, randomUUID } from "node:crypto";
import { readFileSync } from "node:fs";
import path from "node:path";
import { Router, json, err, asStudent, asTeacher, type Ctx, type StudentCtx } from "../router";
import * as E from "../../../src/lib/portfolio/engine";
import { wallOfferFor, markerOf } from "../../../src/lib/portfolio/pieces";
import { freezeMazeRun, freezePythonOutput, freezeSheet, projectSheetForPublic, type LessonForFreeze } from "../../../src/lib/portfolio/freeze";
import type { FrozenPiece } from "../../../src/lib/portfolio/types";
import { getLesson, getModule } from "../../../src/lib/catalog";

const B58 = "123456789ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnopqrstuvwxyz";
const LINK_RE = /^[1-9A-HJ-NP-Za-km-z]{12}$/;

function base58(n: number): string {
  let out = "";
  while (out.length < n) {
    for (const b of randomBytes(n * 2)) {
      if (b < 232 && out.length < n) out += B58[b % 58]; // rejection sampling: 232 = 4 × 58
    }
  }
  return out;
}

const deps: E.Deps = {
  now: () => new Date().toISOString(),
  newId: () => randomUUID(),
  mintLinkId: () => base58(12),
  mintParentCode: () => randomBytes(16).toString("base64url"),
  sha256: (s) => createHash("sha256").update(s).digest("hex"),
};

const state = (ctx: Ctx): E.PortfolioState => {
  const ext = ((ctx.db as { ext: Record<string, unknown> }).ext ??= {});
  return (ext.portfolio ??= E.emptyState()) as E.PortfolioState;
};
const saved = <T>(ctx: Ctx, v: T) => {
  ctx.store.dirty();
  return v;
};

// Lesson files and the concept registry, read from the app's data folder (the
// store's dataDir: this file runs inside the bundled Vite config, so
// import.meta.url does not point at the source tree).
type LessonFile = LessonForFreeze & { outcomes?: { skills?: string[] } };
const lessonCache = new Map<string, LessonFile>();
const lessonFile = (ctx: Ctx, id: string): LessonFile => {
  let l = lessonCache.get(id);
  if (!l) {
    l = JSON.parse(readFileSync(path.join(ctx.store.opts.dataDir, "projects", `${id}.json`), "utf8")) as LessonFile;
    lessonCache.set(id, l);
  }
  return l;
};
let registry: { id: string; title: string }[] | null = null;
const conceptTitleFor = (ctx: Ctx) => {
  registry ??= (JSON.parse(readFileSync(path.join(ctx.store.opts.dataDir, "concepts", "registry.json"), "utf8")) as {
    concepts: { id: string; title: string }[];
  }).concepts;
  return (id: string) => registry!.find((c) => c.id === id)?.title;
};

const info = (s: StudentCtx): E.StudentInfo => ({ id: s.id, classId: s.classId, name: s.name, grade: s.grade ?? null });
const roomActive = (ctx: Ctx, classId: string) => {
  const r = ctx.db.rooms.find((x) => x.id === classId);
  return !!r && !r.archived_at;
};
const rosterOf = (ctx: Ctx, classId: string): E.StudentInfo[] =>
  ctx.db.students
    .filter((s) => s.class_id === classId && !s.deleted_at)
    .map((s) => ({ id: s.id, classId: s.class_id, name: s.name, grade: s.grade ?? null }));

/** What this child may put on the wall: the demo lesson for a demo child, the
 *  capstones of the paid modules they have lessons open in for a paid child.
 *  (Layout's studentScope() replaces the module list once WP2 lands.) */
function offersFor(s: StudentCtx) {
  if (s.type === "demo") {
    const o = wallOfferFor(s.projectId, { type: "demo", scopeModules: [] }, getLesson);
    return o ? [o] : [];
  }
  const modules = [...new Set(s.unlockedProjects.flatMap((id) => (getLesson(id)?.memberships ?? []).filter((m) => m.audience === "paid").map((m) => m.module)))];
  return modules.flatMap((m) =>
    (getModule(m)?.lessonIds ?? [])
      .map((id) => wallOfferFor(id, { type: "paid", scopeModules: modules }, getLesson))
      .filter((o): o is NonNullable<typeof o> => !!o),
  );
}

/** A demo child's one lesson is always open; a paid child's only once the
 *  teacher opened it (the real server's unlocked-only gate, SPEC §6 row 26). */
const isOpenFor = (s: StudentCtx) => (projectId: string) => s.type === "demo" || s.unlockedProjects.includes(projectId);
const mine = (ctx: Ctx, s: StudentCtx) => E.myPortfolio(state(ctx), info(s), offersFor(s), roomActive(ctx, s.classId), isOpenFor(s));

/** Freeze the child's saved work for one offered lesson (never invented). */
function freeze(ctx: Ctx, s: StudentCtx, projectId: string): FrozenPiece | { refused: string; message: string } {
  const lesson = lessonFile(ctx, projectId);
  const conceptTitle = conceptTitleFor(ctx);
  const marker = markerOf(getLesson(projectId));
  if (!marker) return { refused: "not_a_piece", message: "This lesson isn't a wall piece." };
  const row = ctx.db.progress.find((p) => p.student_id === s.id && p.project_id === projectId);
  const completed: string[] = row?.completed_task_ids ?? [];
  const now = deps.now();
  if (marker.piece === "maze-run" || marker.piece === "game-run") {
    const programs: Record<string, unknown> = { ...((row?.blocks_by_task as Record<string, unknown>) ?? {}) };
    // Robo keeps one shared canvas: the last program saved belongs to the step it was on.
    if (row?.blocks_json && row.current_task_id && !programs[row.current_task_id]) programs[row.current_task_id] = row.blocks_json;
    return freezeMazeRun(lesson, marker, completed, programs, now, conceptTitle);
  }
  if (marker.piece === "python-output") {
    // The saved state blob (`extra`, as the real api stores it) holds codeBuffers and codeRuns.
    return freezePythonOutput(lesson, marker, completed, (row?.extra as never) ?? null, now, conceptTitle);
  }
  if (marker.piece === "sheet") {
    const name = marker.source?.output ?? "";
    const file = ctx.db.files.find((f) => f.path.startsWith(`students/${s.id}/${projectId}/`) && f.path.endsWith(`/${name}`));
    let copy: unknown = null;
    const bytes = file ? ctx.store.readFile(file.id) : null;
    if (bytes) {
      try {
        copy = JSON.parse(bytes.data.toString("utf8"));
      } catch {
        copy = []; // unreadable: freezeSheet answers "bad_wall_copy"
      }
    }
    return freezeSheet(lesson, marker, completed, copy, now, conceptTitle);
  }
  return { refused: "not_a_piece", message: "This piece can't go on the wall yet." };
}

const sha = (f: FrozenPiece) => deps.sha256(JSON.stringify(f));
const project = (f: FrozenPiece, hidden: string[]) => (f.kind === "sheet" ? projectSheetForPublic(f, hidden) : f);
const order = (projectId: string) => getLesson(projectId)?.memberships[0]?.order ?? 0;

/** PortfolioError → the same {error, message, details} the real api answers. */
function guard<T>(fn: () => T) {
  try {
    return fn();
  } catch (e) {
    if (e instanceof E.PortfolioError) {
      const status = e.code === "not_found" ? 404 : e.code === "stale_preview" || e.code === "name_taken_in_class" ? 409 : 422;
      return err(status, e.code, { message: e.message, details: e.details });
    }
    throw e;
  }
}

const UNAVAILABLE = { status: 404, body: { status: "unavailable" }, headers: { "Cache-Control": "no-store", "X-Robots-Tag": "noindex, nofollow, noarchive, noimageindex", "Referrer-Policy": "no-referrer" } };

export function registerPortfolio(r: Router): void {
  // ── child ────────────────────────────────────────────────────────────────
  r.get("/api/play/portfolio", (ctx) =>
    asStudent(ctx, (s) => json(mine(ctx, s))));

  r.put("/api/play/portfolio/wall", (ctx) =>
    asStudent(ctx, (s) => guard(() => {
      E.setWall(state(ctx), info(s), { wallName: ctx.body?.wallName, look: ctx.body?.look }, deps);
      return saved(ctx, json(mine(ctx, s)));
    })));

  r.get("/api/play/portfolio/pieces/:projectId/preview", (ctx) =>
    asStudent(ctx, (s) => {
      if (!offersFor(s).some((o) => o.projectId === ctx.params.projectId)) return err(404, "not_offered");
      if (!isOpenFor(s)(ctx.params.projectId)) return err(403, "lesson_locked");
      const f = freeze(ctx, s, ctx.params.projectId);
      return json("refused" in f ? f : { frozen: f });
    }));

  r.post("/api/play/portfolio/pieces/:projectId/send", (ctx) =>
    asStudent(ctx, (s) => guard(() => {
      const offer = offersFor(s).find((o) => o.projectId === ctx.params.projectId);
      if (!offer) return err(404, "not_offered");
      if (!isOpenFor(s)(offer.projectId)) return err(403, "lesson_locked");
      const f = freeze(ctx, s, offer.projectId);
      if ("refused" in f) return json(f, 422);
      const v = E.send(state(ctx), info(s), offer, { caption: String(ctx.body?.caption ?? ""), frozen: f, frozenSha: sha(f) }, deps);
      return saved(ctx, json(v));
    })));

  r.post("/api/play/portfolio/pieces/:projectId/visibility", (ctx) =>
    asStudent(ctx, (s) => guard(() => {
      E.setHidden(state(ctx), s.id, ctx.params.projectId, !!ctx.body?.hidden);
      return saved(ctx, json(mine(ctx, s)));
    })));

  // ── teacher ──────────────────────────────────────────────────────────────
  const ownRoom = (ctx: Ctx, teacherId: string) => ctx.db.rooms.find((x) => x.id === ctx.params.id && x.teacher_id === teacherId && !x.archived_at);

  r.get("/api/rooms/:id/portfolio/queue", (ctx) =>
    asTeacher(ctx, (t) => (ownRoom(ctx, t) ? json(E.queue(state(ctx), ctx.params.id, rosterOf(ctx, ctx.params.id))) : err(404, "room_not_found"))));

  r.post("/api/rooms/:id/portfolio/versions/:vid/review", (ctx) =>
    asTeacher(ctx, (t) => guard(() => {
      if (!ownRoom(ctx, t)) return err(404, "room_not_found");
      const v = E.review(state(ctx), ctx.params.id, ctx.params.vid, ctx.body, { roster: rosterOf(ctx, ctx.params.id), teacherName: "Demo Teacher" }, deps);
      return saved(ctx, json(v));
    })));

  r.post("/api/rooms/:id/portfolio/versions/:vid/take-down", (ctx) =>
    asTeacher(ctx, (t) => guard(() => {
      if (!ownRoom(ctx, t)) return err(404, "room_not_found");
      return saved(ctx, json(E.takeDown(state(ctx), ctx.params.id, ctx.params.vid, ctx.body)));
    })));

  r.get("/api/rooms/:id/portfolio/walls", (ctx) =>
    asTeacher(ctx, (t) => (ownRoom(ctx, t) ? json(E.roomWalls(state(ctx), ctx.params.id, rosterOf(ctx, ctx.params.id))) : err(404, "room_not_found"))));

  r.post("/api/rooms/:id/portfolio/walls/:studentId/parent-link", (ctx) =>
    asTeacher(ctx, (t) => {
      if (!ownRoom(ctx, t)) return err(404, "room_not_found");
      const s = rosterOf(ctx, ctx.params.id).find((x) => x.id === ctx.params.studentId);
      if (!s) return err(404, "student_not_found");
      return saved(ctx, json({ code: E.mintParentLink(state(ctx), s, deps) }));
    }));

  r.post("/api/rooms/:id/portfolio/walls/:studentId/public-link", (ctx) =>
    asTeacher(ctx, (t) => guard(() => {
      if (!ownRoom(ctx, t)) return err(404, "room_not_found");
      E.rotatePublicLink(state(ctx), ctx.params.studentId, deps);
      return saved(ctx, json({ ok: true }));
    })));

  r.post("/api/rooms/:id/portfolio/reports/:rid/resolve", (ctx) =>
    asTeacher(ctx, (t) => guard(() => {
      if (!ownRoom(ctx, t)) return err(404, "room_not_found");
      E.resolveReport(state(ctx), ctx.params.id, ctx.params.rid, ctx.body?.action === "take_down" ? "take_down" : "restore");
      return saved(ctx, json({ ok: true }));
    })));

  // Not under /api/rooms/: rooms.ts registers GET /api/rooms/:id first and would
  // read "portfolio-summary" as a room id.
  r.get("/api/portfolio/summary", (ctx) =>
    asTeacher(ctx, (t) => {
      const out: Record<string, { toCheck: number; awaitingParent: number; reported: number }> = {};
      for (const room of ctx.db.rooms.filter((x) => x.teacher_id === t && !x.archived_at)) {
        const rows = E.roomWalls(state(ctx), room.id, rosterOf(ctx, room.id));
        out[room.id] = {
          toCheck: rows.reduce((n, r) => n + r.withTeacher, 0),
          awaitingParent: rows.reduce((n, r) => n + r.awaitingParent, 0),
          reported: rows.reduce((n, r) => n + r.openReports.length, 0),
        };
      }
      return json(out);
    }));

  // ── parent (the code from the parent link, in X-Parent-Token) ─────────────
  const parentStudent = (ctx: Ctx): E.StudentInfo | null => {
    const id = E.studentByParentCode(state(ctx), String(ctx.headers["x-parent-token"] ?? ""), deps);
    const s = id ? ctx.db.students.find((x) => x.id === id && !x.deleted_at) : null;
    return s ? { id: s.id, classId: s.class_id, name: s.name, grade: s.grade ?? null } : null;
  };
  const skillsOf = (ctx: Ctx) => (projectId: string) => lessonFile(ctx, projectId).outcomes?.skills?.slice(0, 4) ?? [];

  r.get("/api/family/portfolio", (ctx) => {
    const s = parentStudent(ctx);
    return s ? json(E.familyView(state(ctx), s, skillsOf(ctx), roomActive(ctx, s.classId))) : err(401, "invalid_parent_link");
  });
  r.post("/api/family/portfolio/versions/:vid/approve", (ctx) => {
    const s = parentStudent(ctx);
    if (!s) return err(401, "invalid_parent_link");
    return guard(() => saved(ctx, json(E.parentApprove(state(ctx), s.id, ctx.params.vid, String(ctx.body?.frozenSha ?? ""), deps))));
  });
  r.post("/api/family/portfolio/versions/:vid/not-now", (ctx) => {
    const s = parentStudent(ctx);
    if (!s) return err(401, "invalid_parent_link");
    return guard(() => saved(ctx, json(E.parentNotNow(state(ctx), s.id, ctx.params.vid, deps))));
  });
  r.post("/api/family/portfolio/stop", (ctx) => {
    const s = parentStudent(ctx);
    if (!s) return err(401, "invalid_parent_link");
    E.parentStop(state(ctx), s.id, deps);
    return saved(ctx, json({ ok: true }));
  });

  // ── public ───────────────────────────────────────────────────────────────
  r.get("/api/public/wall/:linkId", (ctx) => {
    if (!LINK_RE.test(ctx.params.linkId)) return UNAVAILABLE;
    const w = E.publicWall(state(ctx), ctx.params.linkId, (c) => roomActive(ctx, c), project, order);
    return w ? { status: 200, body: w, headers: UNAVAILABLE.headers } : UNAVAILABLE;
  });
  r.get("/api/public/piece/:linkId/:projectId", (ctx) => {
    if (!LINK_RE.test(ctx.params.linkId)) return UNAVAILABLE;
    const w = E.publicWall(state(ctx), ctx.params.linkId, (c) => roomActive(ctx, c), project, order);
    const p = w?.pieces.find((x) => x.projectId === ctx.params.projectId);
    return p ? { status: 200, body: p, headers: UNAVAILABLE.headers } : UNAVAILABLE;
  });
  r.post("/api/public/report", (ctx) => {
    const b = ctx.body ?? {};
    if (typeof b.linkId === "string" && LINK_RE.test(b.linkId)) {
      E.report(state(ctx), b.linkId, { projectId: b.projectId ?? null, reason: b.reason, note: b.note }, deps);
      ctx.store.dirty();
    }
    return json({ ok: true });
  });
}
