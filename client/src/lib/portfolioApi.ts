// The child's and the teacher's portfolio calls (SYNC f491540a, the reset-model
// API). In `pnpm demo` the fake server answers them; in production the real
// api will, with the same shapes.
//
// Deliberately outside lib/portfolio/: it reads the play token and the teacher
// session, which nothing under lib/portfolio, components/portfolio,
// pages/portfolio or src/public may import (SPEC §6 row 5). The parent's and
// the public's calls live in src/public/publicClient.ts, with no session at all.

import { supabase } from "./supabase";
import { getStudentToken } from "./studentSession";
import type {
  MyPortfolio, PieceVersion, QueueItem, ReviewAction, RoomWallRow, TakeDownReason, WallLook,
} from "./portfolio/types";
import type { FrozenPiece } from "./portfolio/types";

/** A refusal or rule the server explains (its `error` code, message, details). */
export class PortfolioApiError extends Error {
  constructor(public status: number, public code: string, message: string, public details?: Record<string, unknown>) {
    super(message);
  }
}

async function call<T>(method: string, path: string, headers: Record<string, string>, body?: unknown): Promise<T> {
  const r = await fetch(path, {
    method,
    headers: { "Content-Type": "application/json", ...headers },
    body: body !== undefined ? JSON.stringify(body) : undefined,
  });
  const text = await r.text();
  let json: any = null;
  try {
    json = text ? JSON.parse(text) : null;
  } catch {
    /* leave as text */
  }
  if (!r.ok) {
    throw new PortfolioApiError(r.status, json?.error ?? `http_${r.status}`, json?.message ?? json?.error ?? `${r.status} ${r.statusText}`, json?.details);
  }
  return json as T;
}

const childHeaders = (): Record<string, string> => {
  const t = getStudentToken();
  return t ? { "X-Student-Token": t } : {};
};

async function teacherHeaders(): Promise<Record<string, string>> {
  // Same rule as api.ts authHeader(): the bypass header, else the session JWT.
  // In `pnpm demo` a call with no play token is the demo teacher.
  if (typeof window !== "undefined" && window.localStorage.getItem("classlab_bypass") === "1") {
    return { "X-Classlab-Bypass": "1" };
  }
  const { data } = await supabase.auth.getSession();
  const jwt = data.session?.access_token;
  return jwt ? { Authorization: `Bearer ${jwt}` } : {};
}

const enc = encodeURIComponent;

// ── Child ───────────────────────────────────────────────────────────────────

export type FreezeRefusal = { refused: string; message: string };

export const getMyPortfolio = () => call<MyPortfolio>("GET", "/api/play/portfolio", childHeaders());

export const setMyWall = (patch: { wallName?: string; look?: WallLook }) =>
  call<MyPortfolio>("PUT", "/api/play/portfolio/wall", childHeaders(), patch);

/** Freeze now without saving: exactly what the teacher would see. */
export const previewPiece = (projectId: string) =>
  call<{ frozen: FrozenPiece } | FreezeRefusal>("GET", `/api/play/portfolio/pieces/${enc(projectId)}/preview`, childHeaders());

export const sendPiece = (projectId: string, caption: string) =>
  call<PieceVersion | FreezeRefusal>("POST", `/api/play/portfolio/pieces/${enc(projectId)}/send`, childHeaders(), { caption });

export const setPieceHidden = (projectId: string, hidden: boolean) =>
  call<MyPortfolio>("POST", `/api/play/portfolio/pieces/${enc(projectId)}/visibility`, childHeaders(), { hidden });

/** Make a piece on the wall the child's favourite (null clears it). */
export const setFavourite = (projectId: string | null) =>
  call<MyPortfolio>("POST", "/api/play/portfolio/favourite", childHeaders(), { projectId });

// ── Teacher ─────────────────────────────────────────────────────────────────

export const getRoomQueue = async (roomId: string) =>
  call<QueueItem[]>("GET", `/api/rooms/${enc(roomId)}/portfolio/queue`, await teacherHeaders());

export const reviewVersion = async (roomId: string, versionId: string, a: ReviewAction & { hiddenFields?: string[] }) =>
  call<PieceVersion>("POST", `/api/rooms/${enc(roomId)}/portfolio/versions/${enc(versionId)}/review`, await teacherHeaders(), a);

export const takeDownVersion = async (roomId: string, versionId: string, r: { reason: TakeDownReason; note?: string }) =>
  call<PieceVersion>("POST", `/api/rooms/${enc(roomId)}/portfolio/versions/${enc(versionId)}/take-down`, await teacherHeaders(), r);

export const getRoomWalls = async (roomId: string) =>
  call<RoomWallRow[]>("GET", `/api/rooms/${enc(roomId)}/portfolio/walls`, await teacherHeaders());

/** Returns the parent link's code once; only its hash is kept on the server. */
export const makeParentLink = async (roomId: string, studentId: string) =>
  call<{ code: string }>("POST", `/api/rooms/${enc(roomId)}/portfolio/walls/${enc(studentId)}/parent-link`, await teacherHeaders());

export const newPublicLink = async (roomId: string, studentId: string) =>
  call<{ ok: true }>("POST", `/api/rooms/${enc(roomId)}/portfolio/walls/${enc(studentId)}/public-link`, await teacherHeaders());

export const resolveReport = async (roomId: string, reportId: string, action: "restore" | "take_down") =>
  call<{ ok: true }>("POST", `/api/rooms/${enc(roomId)}/portfolio/reports/${enc(reportId)}/resolve`, await teacherHeaders(), { action });

export const getPortfolioSummary = async () =>
  call<Record<string, { toCheck: number; awaitingParent: number; reported: number }>>("GET", "/api/portfolio/summary", await teacherHeaders());

async function blobUrl(path: string, headers: Record<string, string>): Promise<string> {
  const r = await fetch(path, { headers });
  if (!r.ok) throw new PortfolioApiError(r.status, `http_${r.status}`, "The picture didn't load.");
  return URL.createObjectURL(await r.blob());
}
/** A frozen image of the child's own work (their header can't ride on an <img>). */
export const childFrozenImage = (ref: string) => blobUrl(`/api/play/portfolio/frozen/${enc(ref)}`, childHeaders());
export const teacherFrozenImage = async (roomId: string, ref: string) =>
  blobUrl(`/api/rooms/${enc(roomId)}/portfolio/frozen/${enc(ref)}`, await teacherHeaders());

/** The parent link the teacher copies. The code sits after `#`, so it never
 *  reaches a server log or a Referer header. */
export const parentLinkUrl = (code: string) => `${location.origin}/public-wall.html#f=${enc(code)}`;
