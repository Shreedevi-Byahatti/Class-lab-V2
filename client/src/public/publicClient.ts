// The parent's and the public's calls. No session, store, Supabase or play
// token is imported here or anywhere under src/public (SPEC §6 rows 5, 14):
// cookies are never sent and no referrer leaves the page.
import type { FamilyView, PieceVersion, PublicPiece, PublicWall, ReportReason, Unavailable } from "../lib/portfolio/types";

async function call<T>(method: string, path: string, headers: Record<string, string> = {}, body?: unknown): Promise<{ status: number; body: T }> {
  const r = await fetch(path, {
    method,
    credentials: "omit",
    referrerPolicy: "no-referrer",
    headers: { "Content-Type": "application/json", ...headers },
    body: body === undefined ? undefined : JSON.stringify(body),
  });
  let json: any = null;
  try { json = await r.json(); } catch { json = null; }
  return { status: r.status, body: json as T };
}

export async function getWall(linkId: string): Promise<PublicWall | Unavailable> {
  const r = await call<PublicWall>("GET", `/api/public/wall/${encodeURIComponent(linkId)}`);
  return r.status === 200 ? r.body : { unavailable: true };
}
export async function getPiece(linkId: string, projectId: string): Promise<PublicPiece | Unavailable> {
  const r = await call<PublicPiece>("GET", `/api/public/piece/${encodeURIComponent(linkId)}/${encodeURIComponent(projectId)}`);
  return r.status === 200 ? r.body : { unavailable: true };
}
export async function report(r: { linkId: string; projectId?: string | null; reason: ReportReason; note?: string }) {
  await call("POST", "/api/public/report", {}, r);
}

// ── parent (the code from the parent link, never in a URL a server sees) ──
const P = (code: string) => ({ "X-Parent-Token": code });
export async function getFamily(code: string): Promise<FamilyView | null> {
  const r = await call<FamilyView>("GET", "/api/family/portfolio", P(code));
  return r.status === 200 ? r.body : null;
}
export async function approve(code: string, v: PieceVersion) {
  return call<PieceVersion & { error?: string; message?: string }>("POST", `/api/family/portfolio/versions/${encodeURIComponent(v.id)}/approve`, P(code), { frozenSha: v.frozenSha });
}
export async function notNow(code: string, v: PieceVersion) {
  return call("POST", `/api/family/portfolio/versions/${encodeURIComponent(v.id)}/not-now`, P(code));
}
export async function stopSharing(code: string) {
  return call("POST", "/api/family/portfolio/stop", P(code));
}
