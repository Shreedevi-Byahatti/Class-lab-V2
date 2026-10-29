// The portfolio's rules as pure functions over one plain state object: who can
// move a piece version where, and what each viewer is allowed to see. The demo
// fake server keeps this state in ctx.db.ext.portfolio; the real api will keep
// it in tables (migration drafts) and must behave the same, so the tests here
// are the behaviour both follow.
//
// Flow (Suneet's reset, SYNC 33375bfc): the child sends → the teacher approves
// or sends back → the parent approves on their own link → it is public. No try
// limit; one pending version per piece; hide is instant; a new or changed
// version goes through teacher then parent again, and the old one stays up
// until then.
//
// Relative imports only (the fake server runs this under Node).

import { checkPublicText, namesIn } from "./text";
import type {
  FamilyView, FrozenPiece, MyPiece, MyPortfolio, PieceRole, PieceVersion, PublicPiece, PublicWall,
  QueueItem, ReportReason, ReviewAction, RoomWallRow, TakeDownReason, WallLinkId, WallLook, WallOffer,
} from "./types";

// ── State ───────────────────────────────────────────────────────────────────

export interface WallRecord {
  studentId: string;
  classId: string;
  wallName: string | null;
  look: WallLook | null;
  linkId: string;
  /** sha256 of the parent link's code, never the code itself. */
  parentTokenHash: string | null;
  /** The child's one favourite piece (projectId), shown first and larger on
   *  the public wall (Suneet, 2026-10-29, back from D16). Kept while the piece
   *  is hidden or taken down; it shows again when the piece does. */
  favourite?: string | null;
}
export interface PieceRecord {
  studentId: string;
  projectId: string;
  role: PieceRole;
  moduleId: string;
  title: string;
  hidden: boolean;
  liveVersionId: string | null;
  pendingVersionId: string | null;
}
export interface VersionRecord extends PieceVersion {
  studentId: string;
  classId: string;
  /** Lines of a sheet the teacher chose to leave off the public card. */
  hiddenFields: string[];
  parentNotNowAt: string | null;
}
export interface ReportRecord {
  id: string;
  studentId: string;
  projectId: string | null;
  reason: ReportReason;
  note: string | null;
  status: "open" | "restored" | "taken_down";
  createdAt: string;
}
export interface PortfolioState {
  walls: Record<string, WallRecord>;
  pieces: Record<string, PieceRecord>;
  versions: Record<string, VersionRecord>;
  reports: Record<string, ReportRecord>;
  retiredLinks: string[];
}

export const emptyState = (): PortfolioState => ({ walls: {}, pieces: {}, versions: {}, reports: {}, retiredLinks: [] });

/** What the caller knows about a student (from its own tables, not stored here). */
export interface StudentInfo {
  id: string;
  classId: string;
  name: string;
  grade: number | null;
}

export interface Deps {
  now(): string;
  newId(): string;
  /** 12-char base58 public link id (SPEC §4.1). */
  mintLinkId(): string;
  /** Random parent-link code, returned to the teacher once. */
  mintParentCode(): string;
  sha256(s: string): string;
}

export class PortfolioError extends Error {
  constructor(public code: string, message?: string, public details?: Record<string, unknown>) {
    super(message ?? code);
  }
}

const pieceKey = (studentId: string, projectId: string) => `${studentId}:${projectId}`;
const firstName = (name: string) => name.trim().split(/\s+/)[0] ?? "";

// ── Writes ──────────────────────────────────────────────────────────────────

export function ensureWall(st: PortfolioState, s: StudentInfo, d: Deps): WallRecord {
  return (st.walls[s.id] ??= {
    studentId: s.id, classId: s.classId, wallName: null, look: null, linkId: d.mintLinkId(), parentTokenHash: null,
  });
}

export function setWall(st: PortfolioState, s: StudentInfo, patch: { wallName?: string; look?: WallLook }, d: Deps): WallRecord {
  const w = ensureWall(st, s, d);
  if (patch.wallName !== undefined) {
    if (!/^[A-Z][a-z]+ [A-Z][a-z]+$/.test(patch.wallName) || patch.wallName.length > 32) {
      throw new PortfolioError("bad_wall_name", "Pick a wall name from the list.");
    }
    const taken = Object.values(st.walls).some((o) => o.classId === s.classId && o.studentId !== s.id && o.wallName === patch.wallName);
    if (taken) throw new PortfolioError("name_taken_in_class", "Someone in your class just took that one.");
    w.wallName = patch.wallName;
  }
  if (patch.look !== undefined) {
    const l = patch.look as Partial<WallLook> | null;
    const okTheme = l && (l.theme === "light" || l.theme === "dark" || l.theme === "vibe");
    const okAvatar = l && (l.avatarId === null || (Number.isInteger(l.avatarId) && l.avatarId! >= 0 && l.avatarId! <= 8));
    if (!okTheme || !okAvatar) throw new PortfolioError("bad_look", "That look didn't save.");
    w.look = { theme: l!.theme!, avatarId: l!.avatarId ?? null };
  }
  return w;
}

/** The child sends (or re-sends) a piece. A pending version not yet public is
 *  replaced: the child can keep improving, and the teacher's queue holds at
 *  most one version per piece. */
export function send(
  st: PortfolioState, s: StudentInfo, offer: WallOffer,
  input: { caption: string; frozen: FrozenPiece; frozenSha: string }, d: Deps,
): VersionRecord {
  const text = checkPublicText(input.caption, { ownNames: [s.name] });
  if (!text.ok) throw new PortfolioError("caption", text.message, { reason: text.reason });
  if (!ensureWall(st, s, d).wallName) throw new PortfolioError("no_wall_name", "Pick a wall name first.");
  const key = pieceKey(s.id, offer.projectId);
  const piece = (st.pieces[key] ??= {
    studentId: s.id, projectId: offer.projectId, role: offer.role, moduleId: offer.moduleId,
    title: offer.title, hidden: false, liveVersionId: null, pendingVersionId: null,
  });
  if (piece.pendingVersionId) st.versions[piece.pendingVersionId].status = "superseded";
  const n = 1 + Math.max(0, ...Object.values(st.versions).filter((v) => v.studentId === s.id && v.projectId === offer.projectId).map((v) => v.n));
  const v: VersionRecord = {
    id: d.newId(), projectId: offer.projectId, n, caption: text.value, frozen: input.frozen, frozenSha: input.frozenSha,
    status: "with_teacher", returnNote: null, wallNote: null, takeDown: null, sentAt: d.now(),
    teacherApprovedAt: null, publishedAt: null, studentId: s.id, classId: s.classId, hiddenFields: [], parentNotNowAt: null,
  };
  st.versions[v.id] = v;
  piece.pendingVersionId = v.id;
  return v;
}

/** Teacher: approve (→ waits for the parent) or send back with a note.
 *  `roster` is the room's students, for the classmate-name confirm. */
export function review(
  st: PortfolioState, classId: string, versionId: string, a: ReviewAction & { hiddenFields?: string[] },
  ctx: { roster: StudentInfo[]; teacherName: string }, d: Deps,
): VersionRecord {
  const v = st.versions[versionId];
  if (!v || v.classId !== classId) throw new PortfolioError("not_found");
  if (v.status !== "with_teacher") throw new PortfolioError("not_waiting", "This one isn't waiting for you any more.");
  if (a.frozenSha !== v.frozenSha) throw new PortfolioError("stale_preview", "This piece changed. Reload it.");
  if (a.action === "send_back") {
    const note = a.returnNote?.trim() ?? "";
    if (!note || [...note].length > 500) throw new PortfolioError("return_note", "Write what to fix (up to 500 characters).");
    v.status = "sent_back";
    v.returnNote = note;
    return v;
  }
  if (a.checks?.noPersonalDetails !== true) throw new PortfolioError("checks", "Tick the personal-details check first.");
  const child = ctx.roster.find((r) => r.id === v.studentId);
  if (a.wallNote) {
    const t = checkPublicText(a.wallNote, { ownNames: [child?.name ?? "", ctx.teacherName], writer: "teacher" });
    if (!t.ok) throw new PortfolioError("wall_note", t.message, { reason: t.reason });
    v.wallNote = t.value;
  }
  const classmates = ctx.roster.filter((r) => r.id !== v.studentId).map((r) => r.name);
  const named = namesIn(`${v.caption} ${v.wallNote ?? ""}\n${frozenText(v.frozen, a.hiddenFields ?? [])}`, classmates);
  const seen = new Set(a.namesSeen ?? []);
  if (named.some((n) => !seen.has(n))) {
    throw new PortfolioError("names_unconfirmed", "This mentions a real name.", { names: named });
  }
  v.hiddenFields = a.hiddenFields ?? [];
  v.status = "teacher_approved";
  v.teacherApprovedAt = d.now();
  return v;
}

/** The child-made words inside a frozen piece that would be public, for the
 *  classmate-name check: an app's files, a program and what it printed, a
 *  hero's name, the sheet lines not hidden. */
export function frozenText(f: FrozenPiece, hiddenFields: readonly string[]): string {
  switch (f.kind) {
    case "web-app": return f.files.map((x) => x.text).join("\n");
    case "python-output": return `${f.code}\n${f.output}`;
    case "comic": return f.heroName ?? "";
    case "sheet": return f.fields.filter((x) => !x.hidden && !hiddenFields.includes(x.label)).map((x) => x.value).join("\n");
    default: return "";
  }
}

/** Parent approves on their own link: it goes up, and the version it replaces
 *  comes down in the same step. */
export function parentApprove(st: PortfolioState, studentId: string, versionId: string, frozenSha: string, d: Deps): VersionRecord {
  const v = st.versions[versionId];
  if (!v || v.studentId !== studentId) throw new PortfolioError("not_found");
  if (v.status !== "teacher_approved") throw new PortfolioError("not_waiting", "This one isn't waiting for you any more.");
  if (frozenSha !== v.frozenSha) throw new PortfolioError("stale_preview", "This changed. Reload the page.");
  const piece = st.pieces[pieceKey(studentId, v.projectId)];
  if (piece.liveVersionId) st.versions[piece.liveVersionId].status = "superseded";
  v.status = "published";
  v.publishedAt = d.now();
  piece.liveVersionId = v.id;
  piece.pendingVersionId = null;
  piece.hidden = false;
  return v;
}

export function parentNotNow(st: PortfolioState, studentId: string, versionId: string, d: Deps): VersionRecord {
  const v = st.versions[versionId];
  if (!v || v.studentId !== studentId || v.status !== "teacher_approved") throw new PortfolioError("not_waiting");
  v.parentNotNowAt = d.now();
  return v;
}

/** Parent: stop sharing everything. Every live piece comes down, and the public
 *  link is replaced so links already forwarded stop working. */
export function parentStop(st: PortfolioState, studentId: string, d: Deps): void {
  for (const p of Object.values(st.pieces)) {
    if (p.studentId !== studentId || !p.liveVersionId) continue;
    const v = st.versions[p.liveVersionId];
    v.status = "taken_down";
    v.takeDown = { reason: "grown_up_asked", note: null };
    p.liveVersionId = null;
  }
  rotatePublicLink(st, studentId, d);
}

/** The child hides or shows a piece. Showing the same approved version again
 *  needs no new approval: nothing about it changed. */
export function setHidden(st: PortfolioState, studentId: string, projectId: string, hidden: boolean): PieceRecord {
  const p = st.pieces[pieceKey(studentId, projectId)];
  if (!p) throw new PortfolioError("not_found");
  p.hidden = hidden;
  return p;
}

/** The child picks (or clears) their favourite: only a piece on their wall. */
export function setFavourite(st: PortfolioState, s: StudentInfo, projectId: string | null, d: Deps): WallRecord {
  const w = ensureWall(st, s, d);
  if (projectId !== null) {
    const p = st.pieces[pieceKey(s.id, projectId)];
    if (!p || !p.liveVersionId) throw new PortfolioError("not_on_wall", "Only a piece on your wall can be your favourite.");
  }
  w.favourite = projectId;
  return w;
}

export function takeDown(
  st: PortfolioState, classId: string, versionId: string, r: { reason: TakeDownReason; note?: string },
): VersionRecord {
  const v = st.versions[versionId];
  if (!v || v.classId !== classId) throw new PortfolioError("not_found");
  if (v.status !== "published") throw new PortfolioError("not_live", "This piece isn't on the wall.");
  v.status = "taken_down";
  v.takeDown = { reason: r.reason, note: r.note?.trim() || null };
  const p = st.pieces[pieceKey(v.studentId, v.projectId)];
  if (p.liveVersionId === v.id) p.liveVersionId = null;
  return v;
}

/** Teacher: make (or remake) the parent link. The code is returned once and
 *  only its hash is kept; a new code retires the old one. */
export function mintParentLink(st: PortfolioState, s: StudentInfo, d: Deps): string {
  const w = ensureWall(st, s, d);
  const code = d.mintParentCode();
  w.parentTokenHash = d.sha256(code);
  return code;
}

export function rotatePublicLink(st: PortfolioState, studentId: string, d: Deps): string {
  const w = st.walls[studentId];
  if (!w) throw new PortfolioError("not_found");
  st.retiredLinks.push(w.linkId);
  w.linkId = d.mintLinkId();
  return w.linkId;
}

export function studentByParentCode(st: PortfolioState, code: string, d: Deps): string | null {
  if (!code) return null;
  const h = d.sha256(code);
  return Object.values(st.walls).find((w) => w.parentTokenHash === h)?.studentId ?? null;
}

/** Anyone holding the link. Always "ok" to the caller (SPEC §4.9); a valid
 *  report hides the piece, or the whole wall, until the teacher acts. A
 *  grown-up stop is always wall-level and never revokes anything by itself (B1). */
export function report(
  st: PortfolioState, linkId: string, r: { projectId?: string | null; reason: ReportReason; note?: string }, d: Deps,
): void {
  const w = Object.values(st.walls).find((x) => x.linkId === linkId);
  if (!w) return;
  const projectId = r.reason === "grown_up_stop" ? null : r.projectId ?? null;
  const id = d.newId();
  st.reports[id] = {
    id, studentId: w.studentId, projectId, reason: r.reason,
    note: r.note ? [...r.note.trim()].slice(0, 300).join("") : null, status: "open", createdAt: d.now(),
  };
}

export function resolveReport(st: PortfolioState, classId: string, reportId: string, action: "restore" | "take_down"): void {
  const rep = st.reports[reportId];
  if (!rep || st.walls[rep.studentId]?.classId !== classId) throw new PortfolioError("not_found");
  if (action === "take_down") {
    for (const p of Object.values(st.pieces)) {
      if (p.studentId !== rep.studentId || !p.liveVersionId) continue;
      if (rep.projectId && p.projectId !== rep.projectId) continue;
      takeDown(st, classId, p.liveVersionId, { reason: rep.reason === "grown_up_stop" ? "grown_up_asked" : "other" });
    }
  }
  rep.status = action === "restore" ? "restored" : "taken_down";
}

// ── Reads ───────────────────────────────────────────────────────────────────

const openReports = (st: PortfolioState, studentId: string) =>
  Object.values(st.reports).filter((r) => r.studentId === studentId && r.status === "open");

/** Is this piece visible to the public right now? `roomActive` is the caller's
 *  check that the room is not archived or deleted and the student not deleted. */
function isPublic(st: PortfolioState, p: PieceRecord, roomActive: boolean): boolean {
  if (!roomActive || p.hidden || !p.liveVersionId) return false;
  const reps = openReports(st, p.studentId);
  if (reps.some((r) => r.projectId === null || r.projectId === p.projectId)) return false;
  return st.versions[p.liveVersionId].status === "published";
}

const piecesOf = (st: PortfolioState, studentId: string) => Object.values(st.pieces).filter((p) => p.studentId === studentId);
const ver = (st: PortfolioState, id: string | null): PieceVersion | null => (id ? strip(st.versions[id]) : null);
function strip(v: VersionRecord): PieceVersion {
  const { studentId: _s, classId: _c, hiddenFields: _h, parentNotNowAt: _p, ...rest } = v;
  return rest;
}

export function myPortfolio(
  st: PortfolioState, s: StudentInfo, offers: WallOffer[], roomActive: boolean,
  isOpen: (projectId: string) => boolean = () => true,
): MyPortfolio {
  const w = st.walls[s.id];
  const pieces: MyPiece[] = [];
  const seen = new Set<string>();
  for (const o of offers) {
    const p = st.pieces[pieceKey(s.id, o.projectId)];
    seen.add(o.projectId);
    pieces.push({
      projectId: o.projectId, role: o.role, moduleId: o.moduleId, title: o.title, open: isOpen(o.projectId), hidden: p?.hidden ?? false,
      live: ver(st, p?.liveVersionId ?? null), pending: ver(st, p?.pendingVersionId ?? null),
    });
  }
  for (const p of piecesOf(st, s.id)) {
    if (seen.has(p.projectId)) continue;
    pieces.push({ projectId: p.projectId, role: p.role, moduleId: p.moduleId, title: p.title, open: isOpen(p.projectId), hidden: p.hidden, live: ver(st, p.liveVersionId), pending: ver(st, p.pendingVersionId) });
  }
  const anyPublic = piecesOf(st, s.id).some((p) => isPublic(st, p, roomActive));
  return {
    wallName: w?.wallName ?? null,
    look: w?.look ?? null,
    linkId: anyPublic && w ? (w.linkId as WallLinkId) : null,
    favourite: w?.favourite ?? null,
    pieces,
  };
}

export function queue(st: PortfolioState, classId: string, roster: StudentInfo[]): QueueItem[] {
  const byId = new Map(roster.map((r) => [r.id, r]));
  return Object.values(st.versions)
    .filter((v) => v.classId === classId && v.status === "with_teacher" && byId.has(v.studentId))
    .sort((a, b) => a.sentAt.localeCompare(b.sentAt))
    .map((v) => {
      const s = byId.get(v.studentId)!;
      const p = st.pieces[pieceKey(v.studentId, v.projectId)];
      return {
        version: strip(v), studentId: s.id, studentName: s.name, grade: s.grade,
        wallName: st.walls[s.id]?.wallName ?? null, role: p.role, moduleId: p.moduleId, live: ver(st, p.liveVersionId),
      };
    });
}

export function roomWalls(st: PortfolioState, classId: string, roster: StudentInfo[]): RoomWallRow[] {
  return roster.map((s) => {
    const ps = piecesOf(st, s.id);
    const status = (id: string | null) => (id ? st.versions[id].status : null);
    return {
      studentId: s.id, studentName: s.name, grade: s.grade, wallName: st.walls[s.id]?.wallName ?? null,
      published: ps.filter((p) => p.liveVersionId && !p.hidden).length,
      awaitingParent: ps.filter((p) => status(p.pendingVersionId) === "teacher_approved").length,
      withTeacher: ps.filter((p) => status(p.pendingVersionId) === "with_teacher").length,
      hasParentLink: !!st.walls[s.id]?.parentTokenHash,
      openReports: openReports(st, s.id).map((r) => ({ id: r.id, projectId: r.projectId, reason: r.reason })),
    };
  });
}

export function familyView(
  st: PortfolioState, s: StudentInfo, skillsOf: (projectId: string) => string[], roomActive: boolean,
): FamilyView {
  const ps = piecesOf(st, s.id);
  const w = st.walls[s.id];
  const awaiting = ps
    .filter((p) => p.pendingVersionId && st.versions[p.pendingVersionId].status === "teacher_approved")
    .map((p) => ({ version: strip(st.versions[p.pendingVersionId!]), title: p.title, skills: skillsOf(p.projectId), replacesLive: !!p.liveVersionId }));
  const published = ps
    .filter((p) => p.liveVersionId)
    .map((p) => ({ version: strip(st.versions[p.liveVersionId!]), title: p.title, hidden: p.hidden }));
  const anyPublic = ps.some((p) => isPublic(st, p, roomActive));
  return {
    childFirstName: firstName(s.name), wallName: w?.wallName ?? null, theme: w?.look?.theme ?? null, awaiting, published,
    linkId: anyPublic && w ? (w.linkId as WallLinkId) : null,
  };
}

/** The public projection of a version: sheet lines the rule or the teacher hid
 *  keep their label only. */
export function toPublicPiece(v: VersionRecord, title: string, project: (f: FrozenPiece, hidden: string[]) => FrozenPiece): PublicPiece {
  return {
    projectId: v.projectId, title, lessonTitle: v.frozen.lessonTitle, kind: v.frozen.kind, caption: v.caption,
    madeIn: v.frozen.frozenAt.slice(0, 7), wallNote: v.wallNote, frozen: project(v.frozen, v.hiddenFields),
  };
}

/** `eyebrow`: the small line above a piece's title on the wall (a capstone's
 *  module title, a demo's lesson title); the caller reads the catalog. */
export function publicWall(
  st: PortfolioState, linkId: string, roomActive: (classId: string) => boolean,
  project: (f: FrozenPiece, hidden: string[]) => FrozenPiece, order: (projectId: string) => number,
  eyebrow: (p: PieceRecord) => string | null = () => null,
): PublicWall | null {
  const w = Object.values(st.walls).find((x) => x.linkId === linkId);
  if (!w || !w.wallName) return null;
  const active = roomActive(w.classId);
  const fav = w.favourite ?? null;
  // The favourite comes first; the rest keep their module order.
  const rank = (projectId: string) => (projectId === fav ? -1 : order(projectId));
  const pieces = piecesOf(st, w.studentId)
    .filter((p) => isPublic(st, p, active))
    .sort((a, b) => rank(a.projectId) - rank(b.projectId))
    .map((p) => ({
      ...toPublicPiece(st.versions[p.liveVersionId!], p.title, project),
      eyebrow: eyebrow(p),
      ...(p.projectId === fav ? { favourite: true as const } : {}),
    }));
  if (!pieces.length) return null;
  return { wallName: w.wallName, avatarId: w.look?.avatarId ?? null, theme: w.look?.theme ?? null, pieces };
}
