// The room card's waiting pill and the Rooms nav badge (SPEC §3.7, reset
// model). Pure: the counts come from GET /api/portfolio/summary.

export interface RoomWaiting {
  toCheck: number;
  awaitingParent: number;
  reported: number;
}
export type PortfolioSummary = Record<string, RoomWaiting>;

/** "1 reported · 3 to check · 2 waiting for a parent": reported first, each
 *  part left out at 0. Empty when there is nothing (the pill is hidden). */
export function pillParts(w: RoomWaiting | undefined): string[] {
  if (!w) return [];
  const parts: string[] = [];
  if (w.reported > 0) parts.push(`${w.reported} reported`);
  if (w.toCheck > 0) parts.push(`${w.toCheck} to check`);
  if (w.awaitingParent > 0) parts.push(`${w.awaitingParent} waiting for a parent`);
  return parts;
}

/** A report is handled on Walls; everything else starts on Work to check. */
export function pillHref(roomId: string, w: RoomWaiting): string {
  return `/rooms/${encodeURIComponent(roomId)}?tab=${w.reported > 0 ? "walls" : "check"}`;
}

/** The Rooms badge: what needs the teacher (to check + reported). Waiting for
 *  a parent is not the teacher's to do, so it is not counted. */
export function waitingTotal(s: PortfolioSummary | null): number {
  if (!s) return 0;
  return Object.values(s).reduce((n, w) => n + w.toCheck + w.reported, 0);
}
