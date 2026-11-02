// The real portfolio API (PR-6): the same routes and shapes as the demo server
// (client/demo/server/routes/portfolio.ts, which the local showcase proved),
// over a PortfolioDb. Every rule is the engine's (core/engine.ts, generated
// from client/src/lib/portfolio, P-27); a route loads one child's rows (or a
// room's), lets the engine decide, and saves that child's changed rows in one
// portfolio_commit (P-26), retrying once if another save landed in between.
//
// Mounted only when PORTFOLIO_API=1 (api/index.ts). Needs the NNN_portfolio
// migration applied first; with the flag off nothing here is reachable.
import { createHash, randomBytes, randomUUID } from "node:crypto";
import { Router, type Request, type Response, type RequestHandler } from "express";
import * as E from "./core/engine.js";
import { projectSheetForPublic } from "./core/freeze.js";
import type { FrozenPiece, ReviewAction } from "./core/types.js";
import { offersFor, isOpenFor, eyebrow, order, skillsOf, type OfferStudent } from "./catalog.js";
import { freezeFor } from "./freezeServer.js";
import { changes, snapshot, stateFromRows, type Rows } from "./rows.js";
import { CommitConflict, NameTaken, type PortfolioDb, type StudentRef } from "./db.js";
import { rateLimit } from "../_utils/limits.js";

const B58 = "123456789ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnopqrstuvwxyz";
const LINK_RE = /^[1-9A-HJ-NP-Za-km-z]{12}$/;
const REF_RE = /^[0-9a-f]{64}$/;
const REPORT_REASONS = new Set(["personal_info", "unkind", "not_theirs", "grown_up_stop", "other"]);

function base58(n: number): string {
  let out = "";
  while (out.length < n) {
    for (const b of randomBytes(n * 2)) {
      if (b < 232 && out.length < n) out += B58[b % 58]; // rejection sampling: 232 = 4 × 58
    }
  }
  return out;
}

export const deps: E.Deps = {
  now: () => new Date().toISOString(),
  newId: () => randomUUID(),
  mintLinkId: () => base58(12),
  mintParentCode: () => randomBytes(16).toString("base64url"),
  sha256: (s) => createHash("sha256").update(s).digest("hex"),
};

const sha = (f: FrozenPiece) => deps.sha256(JSON.stringify(f));
const project = (f: FrozenPiece, hidden: string[]) => (f.kind === "sheet" ? projectSheetForPublic(f, hidden) : f);

/** A miss, a hidden piece, a retired link: one indistinguishable answer. */
const UNAVAILABLE_HEADERS = {
  "Cache-Control": "no-store",
  "X-Robots-Tag": "noindex, nofollow, noarchive, noimageindex",
  "Referrer-Policy": "no-referrer",
};
const unavailable = (res: Response) => res.status(404).set(UNAVAILABLE_HEADERS).json({ status: "unavailable" });

/** The engine's refusals (and the save's) as the demo answers them. */
class HttpError extends Error {
  constructor(public status: number, public code: string, message?: string, public details?: unknown) {
    super(message ?? code);
  }
}

type Handler = (req: Request, res: Response) => Promise<unknown>;
const h = (fn: Handler): RequestHandler => (req, res) => {
  fn(req, res).catch((e: unknown) => {
    if (res.headersSent) return;
    if (e instanceof E.PortfolioError) {
      const status = e.code === "not_found" ? 404 : e.code === "stale_preview" || e.code === "name_taken_in_class" ? 409 : 422;
      return res.status(status).json({ error: e.code, message: e.message, details: e.details });
    }
    if (e instanceof NameTaken) return res.status(409).json({ error: "name_taken_in_class", message: "Someone in your class just took that one." });
    if (e instanceof CommitConflict) return res.status(409).json({ error: "busy", message: "Someone else just changed this. Try again." });
    if (e instanceof HttpError) return res.status(e.status).json({ error: e.code, ...(e.message !== e.code ? { message: e.message } : {}), ...(e.details ? { details: e.details } : {}) });
    console.error("[portfolio]", e instanceof Error ? e.message : String(e));
    return res.status(500).json({ error: "portfolio_failed" });
  });
};

/** The child as the engine and the offer rules see them (requireStudent's req.student). */
const childOf = (req: Request): StudentRef & OfferStudent => {
  const s = req.student!;
  return { id: s.id, classId: s.classId, name: s.name, grade: s.grade, type: s.type, projectId: s.projectId, unlockedProjects: s.unlockedProjects };
};
const info = (s: StudentRef): E.StudentInfo => ({ id: s.id, classId: s.classId, name: s.name, grade: s.grade });

export interface PortfolioAuth {
  /** Resolves req.student from the play token (playAuth.requireStudent). */
  student: RequestHandler;
  /** Resolves req.userId for an invited teacher (auth.requireAuth). */
  teacher: RequestHandler;
}

export function portfolioRouter(db: PortfolioDb, auth: PortfolioAuth): Router {
  const r = Router();

  /** Load rows, let the engine change them, save the one child they belong
   *  to. On a conflict (another save landed first) it reloads and runs once more. */
  async function mutate<T>(load: () => Promise<Rows>, fn: (st: E.PortfolioState) => T): Promise<T> {
    for (let attempt = 0; ; attempt++) {
      const { state, revs } = stateFromRows(await load());
      const before = snapshot(state);
      const out = fn(state);
      const c = changes(before, state, revs);
      if (!c) return out;
      try {
        await db.commit(c);
        return out;
      } catch (e) {
        if (e instanceof CommitConflict && attempt === 0) continue;
        throw e;
      }
    }
  }
  async function read(load: () => Promise<Rows>): Promise<E.PortfolioState> {
    return stateFromRows(await load()).state;
  }
  /** A child's rows, plus their class's walls (taken wall names). */
  const childRows = (s: StudentRef) => async (): Promise<Rows> => {
    const [own, classWalls] = await Promise.all([db.rowsFor([s.id]), db.wallsOfClass(s.classId)]);
    const seen = new Set(own.walls.map((w) => w.student_id));
    return { ...own, walls: [...own.walls, ...classWalls.filter((w) => !seen.has(w.student_id)).map((w) => ({ ...w, rev: undefined }))] };
  };
  const roomRows = (roster: StudentRef[]) => () => db.rowsFor(roster.map((s) => s.id));

  /** My wall, with each unsent piece's "not ready yet" reason (QA1-14). */
  async function mine(s: StudentRef & OfferStudent, st?: E.PortfolioState) {
    const state = st ?? (await read(childRows(s)));
    const out = E.myPortfolio(state, info(s), offersFor(s), await db.roomActive(s.classId), isOpenFor(s));
    for (const p of out.pieces) {
      if (!p.open || p.pending || p.live) continue;
      const f = await freezeFor(db, s, p.projectId, { store: false });
      if ("refused" in f) p.notReady = f.message;
    }
    return out;
  }

  // ── child ────────────────────────────────────────────────────────────────
  r.get("/api/play/portfolio", auth.student, h(async (req, res) => res.json(await mine(childOf(req)))));

  r.put("/api/play/portfolio/wall", auth.student, h(async (req, res) => {
    const s = childOf(req);
    const st = await mutate(childRows(s), (state) => {
      E.setWall(state, info(s), { wallName: req.body?.wallName, look: req.body?.look }, deps);
      return state;
    });
    res.json(await mine(s, st));
  }));

  r.get("/api/play/portfolio/pieces/:projectId/preview", auth.student, h(async (req, res) => {
    const s = childOf(req);
    const pid = req.params.projectId;
    if (!offersFor(s).some((o) => o.projectId === pid)) throw new HttpError(404, "not_offered");
    if (!isOpenFor(s)(pid)) throw new HttpError(403, "lesson_locked");
    const f = await freezeFor(db, s, pid, { store: true });
    res.json("refused" in f ? f : { frozen: f });
  }));

  r.post("/api/play/portfolio/pieces/:projectId/send", auth.student, h(async (req, res) => {
    const s = childOf(req);
    const offer = offersFor(s).find((o) => o.projectId === req.params.projectId);
    if (!offer) throw new HttpError(404, "not_offered");
    if (!isOpenFor(s)(offer.projectId)) throw new HttpError(403, "lesson_locked");
    const f = await freezeFor(db, s, offer.projectId, { store: true });
    if ("refused" in f) return res.status(422).json(f);
    const v = await mutate(childRows(s), (state) =>
      E.send(state, info(s), offer, { caption: String(req.body?.caption ?? ""), frozen: f, frozenSha: sha(f) }, deps));
    res.json(v);
  }));

  r.post("/api/play/portfolio/favourite", auth.student, h(async (req, res) => {
    const s = childOf(req);
    const pid = req.body?.projectId;
    const st = await mutate(childRows(s), (state) => {
      E.setFavourite(state, info(s), typeof pid === "string" ? pid : null, deps);
      return state;
    });
    res.json(await mine(s, st));
  }));

  r.post("/api/play/portfolio/pieces/:projectId/visibility", auth.student, h(async (req, res) => {
    const s = childOf(req);
    const st = await mutate(childRows(s), (state) => {
      E.setHidden(state, s.id, req.params.projectId, !!req.body?.hidden);
      return state;
    });
    res.json(await mine(s, st));
  }));

  // A child sees only images frozen from their own work (filed under them).
  r.get("/api/play/portfolio/frozen/:ref", auth.student, h(async (req, res) => {
    if (!REF_RE.test(req.params.ref)) return unavailable(res);
    const f = await db.readFrozen(req.student!.id, req.params.ref);
    return f ? res.status(200).set({ ...UNAVAILABLE_HEADERS, "Content-Type": f.mime }).send(f.data) : unavailable(res);
  }));

  // ── teacher ──────────────────────────────────────────────────────────────
  async function room(req: Request): Promise<StudentRef[]> {
    if (!(await db.ownRoom(req.userId!, req.params.id))) throw new HttpError(404, "room_not_found");
    return db.roster(req.params.id);
  }

  r.get("/api/rooms/:id/portfolio/queue", auth.teacher, h(async (req, res) => {
    const roster = await room(req);
    res.json(E.queue(await read(roomRows(roster)), req.params.id, roster.map(info)));
  }));

  r.post("/api/rooms/:id/portfolio/versions/:vid/review", auth.teacher, h(async (req, res) => {
    const roster = await room(req);
    const teacherName = await db.teacherName(req.userId!);
    const v = await mutate(roomRows(roster), (state) =>
      E.review(state, req.params.id, req.params.vid, req.body as ReviewAction & { hiddenFields?: string[] }, { roster: roster.map(info), teacherName }, deps));
    res.json(v);
  }));

  r.post("/api/rooms/:id/portfolio/versions/:vid/take-down", auth.teacher, h(async (req, res) => {
    const roster = await room(req);
    res.json(await mutate(roomRows(roster), (state) => E.takeDown(state, req.params.id, req.params.vid, req.body)));
  }));

  r.get("/api/rooms/:id/portfolio/frozen/:ref", auth.teacher, h(async (req, res) => {
    const roster = await room(req);
    if (!REF_RE.test(req.params.ref)) return unavailable(res);
    const st = await read(roomRows(roster));
    const v = Object.values(st.versions).find((x) => x.classId === req.params.id && x.frozen.kind === "comic" && x.frozen.image.ref === req.params.ref);
    const f = v ? await db.readFrozen(v.studentId, req.params.ref) : null;
    return f ? res.status(200).set({ ...UNAVAILABLE_HEADERS, "Content-Type": f.mime }).send(f.data) : unavailable(res);
  }));

  r.get("/api/rooms/:id/portfolio/walls", auth.teacher, h(async (req, res) => {
    const roster = await room(req);
    res.json(E.roomWalls(await read(roomRows(roster)), req.params.id, roster.map(info)));
  }));

  r.post("/api/rooms/:id/portfolio/walls/:studentId/parent-link", auth.teacher, h(async (req, res) => {
    const roster = await room(req);
    const s = roster.find((x) => x.id === req.params.studentId);
    if (!s) throw new HttpError(404, "student_not_found");
    // The code is returned this once; only its hash is saved.
    const code = await mutate(childRows(s), (state) => E.mintParentLink(state, info(s), deps));
    res.json({ code });
  }));

  r.post("/api/rooms/:id/portfolio/walls/:studentId/public-link", auth.teacher, h(async (req, res) => {
    const roster = await room(req);
    const s = roster.find((x) => x.id === req.params.studentId);
    if (!s) throw new HttpError(404, "student_not_found");
    await mutate(childRows(s), (state) => E.rotatePublicLink(state, s.id, deps));
    res.json({ ok: true });
  }));

  r.post("/api/rooms/:id/portfolio/reports/:rid/resolve", auth.teacher, h(async (req, res) => {
    const roster = await room(req);
    await mutate(roomRows(roster), (state) =>
      E.resolveReport(state, req.params.id, req.params.rid, req.body?.action === "take_down" ? "take_down" : "restore"));
    res.json({ ok: true });
  }));

  // Not under /api/rooms/: rooms.routes.ts serves GET /api/rooms/:id.
  r.get("/api/portfolio/summary", auth.teacher, h(async (req, res) => {
    const out: Record<string, { toCheck: number; awaitingParent: number; reported: number }> = {};
    for (const roomId of await db.activeRoomsOf(req.userId!)) {
      const roster = await db.roster(roomId);
      const rows = E.roomWalls(await read(roomRows(roster)), roomId, roster.map(info));
      out[roomId] = {
        toCheck: rows.reduce((n, w) => n + w.withTeacher, 0),
        awaitingParent: rows.reduce((n, w) => n + w.awaitingParent, 0),
        reported: rows.reduce((n, w) => n + w.openReports.length, 0),
      };
    }
    res.json(out);
  }));

  // ── parent (the parent link's code, in X-Parent-Token) ────────────────────
  async function parent(req: Request): Promise<StudentRef | null> {
    const code = String(req.headers["x-parent-token"] ?? "");
    if (!code || code.length > 64) return null;
    const id = await db.studentByParentHash(deps.sha256(code));
    return id ? db.student(id) : null;
  }
  const noParent = (res: Response) => res.status(401).json({ error: "invalid_parent_link" });

  r.get("/api/family/portfolio", h(async (req, res) => {
    const s = await parent(req);
    if (!s) return noParent(res);
    res.json(E.familyView(await read(() => db.rowsFor([s.id])), info(s), skillsOf, await db.roomActive(s.classId)));
  }));
  r.post("/api/family/portfolio/versions/:vid/approve", h(async (req, res) => {
    const s = await parent(req);
    if (!s) return noParent(res);
    res.json(await mutate(() => db.rowsFor([s.id]), (state) => E.parentApprove(state, s.id, req.params.vid, String(req.body?.frozenSha ?? ""), deps)));
  }));
  r.post("/api/family/portfolio/versions/:vid/not-now", h(async (req, res) => {
    const s = await parent(req);
    if (!s) return noParent(res);
    res.json(await mutate(() => db.rowsFor([s.id]), (state) => E.parentNotNow(state, s.id, req.params.vid, deps)));
  }));
  r.get("/api/family/portfolio/frozen/:ref", h(async (req, res) => {
    const s = await parent(req);
    if (!s || !REF_RE.test(req.params.ref)) return unavailable(res);
    const st = await read(() => db.rowsFor([s.id]));
    const ok = Object.values(st.versions).some((v) => v.studentId === s.id && v.frozen.kind === "comic" && v.frozen.image.ref === req.params.ref);
    const f = ok ? await db.readFrozen(s.id, req.params.ref) : null;
    return f ? res.status(200).set({ ...UNAVAILABLE_HEADERS, "Content-Type": f.mime }).send(f.data) : unavailable(res);
  }));
  r.post("/api/family/portfolio/stop", h(async (req, res) => {
    const s = await parent(req);
    if (!s) return noParent(res);
    await mutate(() => db.rowsFor([s.id]), (state) => E.parentStop(state, s.id, deps));
    res.json({ ok: true });
  }));

  // ── public (no login; every miss looks the same) ─────────────────────────
  async function publicWall(linkId: string) {
    if (!LINK_RE.test(linkId)) return null;
    const id = await db.studentByLink(linkId);
    if (!id) return null;
    const st = await read(() => db.rowsFor([id]));
    const active = await db.roomActive(st.walls[id]?.classId ?? "");
    return { id, wall: E.publicWall(st, linkId, () => active, project, order, eyebrow) };
  }

  r.get("/api/public/wall/:linkId", h(async (req, res) => {
    const w = (await publicWall(req.params.linkId))?.wall;
    return w ? res.status(200).set(UNAVAILABLE_HEADERS).json(w) : unavailable(res);
  }));
  r.get("/api/public/piece/:linkId/:projectId", h(async (req, res) => {
    const w = (await publicWall(req.params.linkId))?.wall;
    const p = w?.pieces.find((x) => x.projectId === req.params.projectId);
    // The wall's look rides along, so a piece link matches its wall (R8).
    return p ? res.status(200).set(UNAVAILABLE_HEADERS).json({ ...p, theme: w!.theme }) : unavailable(res);
  }));
  // Only a piece the public may see right now: the same check as the piece page.
  r.get("/api/public/piece/:linkId/:projectId/image", h(async (req, res) => {
    const pw = await publicWall(req.params.linkId);
    const p = pw?.wall?.pieces.find((x) => x.projectId === req.params.projectId);
    const f = p && p.frozen.kind === "comic" ? await db.readFrozen(pw!.id, p.frozen.image.ref) : null;
    return f ? res.status(200).set({ ...UNAVAILABLE_HEADERS, "Content-Type": f.mime }).send(f.data) : unavailable(res);
  }));
  // Always {ok:true}, so a report never tells whether a link is live. A basic
  // per-address and per-link brake here; PR-7 adds the edge rate limits.
  r.post("/api/public/report", h(async (req, res) => {
    const b = req.body ?? {};
    const ip = String(req.headers["x-forwarded-for"] ?? req.socket.remoteAddress ?? "?").split(",")[0].trim();
    if (typeof b.linkId === "string" && LINK_RE.test(b.linkId) && REPORT_REASONS.has(b.reason)
      && rateLimit(`pf-report-ip:${ip}`, 10, 3_600_000).ok && rateLimit(`pf-report-link:${b.linkId}`, 30, 3_600_000).ok) {
      const id = await db.studentByLink(b.linkId);
      if (id) {
        await mutate(() => db.rowsFor([id]), (state) =>
          E.report(state, b.linkId, { projectId: typeof b.projectId === "string" ? b.projectId : null, reason: b.reason, note: typeof b.note === "string" ? b.note : undefined }, deps));
      }
    }
    res.json({ ok: true });
  }));

  return r;
}
