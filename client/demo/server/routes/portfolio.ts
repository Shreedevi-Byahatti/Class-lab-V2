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
import { freezeComic, freezeMazeRun, freezePythonOutput, freezeSheet, freezeWebApp, projectSheetForPublic, type LessonForFreeze } from "../../../src/lib/portfolio/freeze";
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
type LessonFile = LessonForFreeze & { outcomes?: { skills?: string[]; concepts?: string[] } };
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

// ── frozen images (the comic page) ────────────────────────────────────────
// Copied at freeze into their own file, named by the sha256 of the bytes, and
// served only through the routes below, which check who may see them. The
// lesson's own output file is never linked (it is overwritten on every re-run
// and lives in the bucket the public must not browse).
type FrozenOwners = Record<string, { studentId: string; mime: string; fileId: string }>;
const frozenOwners = (ctx: Ctx): FrozenOwners => {
  const ext = (ctx.db as { ext: Record<string, unknown> }).ext;
  return (ext.portfolioFrozenFiles ??= {}) as FrozenOwners;
};
function freezeImage(ctx: Ctx, studentId: string, projectId: string, name: string): { ref: string; mime: string } | null {
  const file = ctx.db.files.find((f) => f.path.startsWith(`students/${studentId}/${projectId}/`) && f.path.endsWith(`/${name}`));
  const bytes = file ? ctx.store.readFile(file.id) : null;
  if (!file || !bytes) return null;
  const ref = createHash("sha256").update(bytes.data).digest("hex");
  const owners = frozenOwners(ctx);
  if (!owners[ref]) {
    const fileId = `pf-frozen-${ref.slice(0, 32)}`;
    ctx.store.putFile(fileId, `portfolio-frozen/${ref}/${name}`, file.mime, bytes.data);
    owners[ref] = { studentId, mime: file.mime, fileId };
  }
  return { ref, mime: owners[ref].mime };
}
const imageReply = (ctx: Ctx, ref: string) => {
  const o = frozenOwners(ctx)[ref];
  const bytes = o ? ctx.store.readFile(o.fileId) : null;
  return bytes
    ? { status: 200, raw: bytes.data, headers: { "Content-Type": o!.mime, ...UNAVAILABLE.headers } }
    : UNAVAILABLE;
};
const versionRefs = (ctx: Ctx, keep: (v: E.VersionRecord) => boolean) =>
  new Set(Object.values(state(ctx).versions).filter(keep).flatMap((v) => (v.frozen.kind === "comic" ? [v.frozen.image.ref] : [])));

/** A demo child's one lesson is always open; a paid child's only once the
 *  teacher opened it (the real server's unlocked-only gate, SPEC §6 row 26). */
const isOpenFor = (s: StudentCtx) => (projectId: string) => s.type === "demo" || s.unlockedProjects.includes(projectId);
const mine = (ctx: Ctx, s: StudentCtx) => {
  const out = E.myPortfolio(state(ctx), info(s), offersFor(s), roomActive(ctx, s.classId), isOpenFor(s));
  // Say up front when a piece can't be sent yet (the lesson isn't finished),
  // instead of a Send button whose sheet then refuses (QA1-14). The same
  // freezer the send runs, so the two never disagree.
  for (const p of out.pieces) {
    if (!p.open || p.pending || p.live) continue;
    const f = freeze(ctx, s, p.projectId);
    if ("refused" in f) p.notReady = f.message;
  }
  return out;
};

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
    // The client's own per-step map (saved in the state blob, stamped by the
    // canvas that owns the step, and at solve time) wins over the server's
    // derived blocks_by_task, which only fills steps the client map lacks.
    const own = (row?.extra as { appLabProjects?: Record<string, { blocksByTask?: Record<string, unknown> }> } | undefined)
      ?.appLabProjects?.[projectId]?.blocksByTask;
    const programs: Record<string, unknown> = { ...((row?.blocks_by_task as Record<string, unknown>) ?? {}), ...(own ?? {}) };
    // The program that WON each level, stamped by the client only on a win
    // (SYNC "proposed solve-time program contract"): preferred over the canvas.
    const solved = (row?.extra as { appLabProjects?: Record<string, { solvedByTask?: Record<string, unknown> }> } | undefined)
      ?.appLabProjects?.[projectId]?.solvedByTask ?? {};
    return freezeMazeRun(lesson, marker, completed, programs, now, conceptTitle, solved);
  }
  if (marker.piece === "comic") {
    const page = freezeImage(ctx, s.id, projectId, marker.source?.output ?? "comic_page.png");
    const sheet = (row?.extra as { characterSheet?: Record<string, string> } | undefined)?.characterSheet;
    return freezeComic(lesson, marker, completed, { page, heroName: sheet?.hero_name ?? null, ownNames: [s.name] }, now, conceptTitle);
  }
  if (marker.piece === "python-output") {
    // The saved state blob (`extra`, as the real api stores it) holds codeBuffers and codeRuns.
    return freezePythonOutput(lesson, marker, completed, (row?.extra as never) ?? null, now, conceptTitle);
  }
  if (marker.piece === "web-app") {
    // runtime:"web": codeBuffers holds each file by name, characterSheet the picks.
    return freezeWebApp(lesson, marker, completed, (row?.extra as never) ?? null, [s.name], now, conceptTitle);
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

/** The line above a piece's title on the wall: a capstone's module, a demo's lesson. */
const eyebrow = (p: E.PieceRecord) =>
  p.role === "capstone"
    ? (getModule(p.moduleId)?.title ?? null)
    : (getLesson(p.projectId)?.title?.replace(/[\p{Extended_Pictographic}\u200D\uFE0F]/gu, "").replace(/\s+/g, " ").trim() ?? null);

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

  // The child's one favourite: a piece on their wall, or null to clear it.
  r.post("/api/play/portfolio/favourite", (ctx) =>
    asStudent(ctx, (s) => guard(() => {
      const pid = ctx.body?.projectId;
      E.setFavourite(state(ctx), info(s), typeof pid === "string" ? pid : null, deps);
      return saved(ctx, json(mine(ctx, s)));
    })));
  r.post("/api/play/portfolio/pieces/:projectId/visibility", (ctx) =>
    asStudent(ctx, (s) => guard(() => {
      E.setHidden(state(ctx), s.id, ctx.params.projectId, !!ctx.body?.hidden);
      return saved(ctx, json(mine(ctx, s)));
    })));

  // A child sees only images frozen from their own work (a preview included).
  r.get("/api/play/portfolio/frozen/:ref", (ctx) =>
    asStudent(ctx, (s) => (frozenOwners(ctx)[ctx.params.ref]?.studentId === s.id ? imageReply(ctx, ctx.params.ref) : UNAVAILABLE)));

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

  r.get("/api/rooms/:id/portfolio/frozen/:ref", (ctx) =>
    asTeacher(ctx, (t) => {
      if (!ownRoom(ctx, t)) return err(404, "room_not_found");
      const refs = versionRefs(ctx, (v) => v.classId === ctx.params.id);
      return refs.has(ctx.params.ref) ? imageReply(ctx, ctx.params.ref) : UNAVAILABLE;
    }));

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
  // "What <child> practised": the lesson's concepts, not its outcome checklist
  // ("Collect a report a week later" is a plan, not a skill shown; QA2-09).
  const skillsOf = (ctx: Ctx) => (projectId: string) => lessonFile(ctx, projectId).outcomes?.concepts?.slice(0, 6) ?? [];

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
  r.get("/api/family/portfolio/frozen/:ref", (ctx) => {
    const s = parentStudent(ctx);
    if (!s) return UNAVAILABLE;
    return versionRefs(ctx, (v) => v.studentId === s.id).has(ctx.params.ref) ? imageReply(ctx, ctx.params.ref) : UNAVAILABLE;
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
    const w = E.publicWall(state(ctx), ctx.params.linkId, (c) => roomActive(ctx, c), project, order, eyebrow);
    return w ? { status: 200, body: w, headers: UNAVAILABLE.headers } : UNAVAILABLE;
  });
  r.get("/api/public/piece/:linkId/:projectId", (ctx) => {
    if (!LINK_RE.test(ctx.params.linkId)) return UNAVAILABLE;
    const w = E.publicWall(state(ctx), ctx.params.linkId, (c) => roomActive(ctx, c), project, order, eyebrow);
    const p = w?.pieces.find((x) => x.projectId === ctx.params.projectId);
    // The wall's look rides along, so a piece link matches its wall (R8).
    return p ? { status: 200, body: { ...p, theme: w!.theme }, headers: UNAVAILABLE.headers } : UNAVAILABLE;
  });
  // Only a piece the public may see right now: the same check as the piece page.
  r.get("/api/public/piece/:linkId/:projectId/image", (ctx) => {
    if (!LINK_RE.test(ctx.params.linkId)) return UNAVAILABLE;
    const w = E.publicWall(state(ctx), ctx.params.linkId, (c) => roomActive(ctx, c), project, order, eyebrow);
    const p = w?.pieces.find((x) => x.projectId === ctx.params.projectId);
    return p && p.frozen.kind === "comic" ? imageReply(ctx, p.frozen.image.ref) : UNAVAILABLE;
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
