/** Module 8 (8.1): the child's buddy as the SERVER holds it, for the board and
 *  the recap. The server is the authority (8.0 design §1); this keeps the last
 *  snapshot in memory for the tab and refetches on mount. Nothing here is
 *  copied into the project progress blob. */
import { useCallback, useEffect, useState } from "react";
import { canReachBuddy, getBuddyState } from "./api";
import type { BuddyServerState } from "./mirror";

export type BuddyLoad =
  | { kind: "no-session" }
  | { kind: "loading" }
  | { kind: "ok"; state: BuddyServerState }
  | { kind: "off" } // 503 BUDDY_OFF / LIVE_NOT_CERTIFIED
  | { kind: "storage" } // 503 BUDDY_STORAGE_UNAVAILABLE
  | { kind: "error"; status: number };

let last: BuddyServerState | null = null;
const listeners = new Set<(s: BuddyServerState) => void>();
/** Board writes call this so the recap and other mounts see the same snapshot. */
export function publishBuddyState(s: BuddyServerState) { last = s; listeners.forEach((l) => l(s)); }

/** ONE read at a time for the whole tab. Every board, part and recap that
 *  mounts used to fetch on its own: opening one owned board fired about six
 *  identical reads at once, the browser queued them (six per host), and a
 *  child's question waited behind them for 10-16 s (L3 replay, 2026-10-15).
 *  A mount JOINS a read already in flight; an explicit refresh (after a write,
 *  or "Try again") always starts a fresh read, which later mounts then join. */
let inflight: Promise<BuddyLoad> | null = null;
function readState(): Promise<BuddyLoad> {
  const p = (async (): Promise<BuddyLoad> => {
    const r = await getBuddyState();
    const code = (r.body as { code?: string } | null)?.code;
    const l: BuddyLoad = r.status === 200 && r.body ? { kind: "ok", state: r.body as BuddyServerState }
      : r.status === 503 && code === "BUDDY_STORAGE_UNAVAILABLE" ? { kind: "storage" }
      : r.status === 503 ? { kind: "off" }
      : { kind: "error", status: r.status };
    if (l.kind === "ok") publishBuddyState(l.state);
    return l;
  })();
  inflight = p;
  void p.finally(() => { if (inflight === p) inflight = null; });
  return p;
}

export function useBuddyState(): { load: BuddyLoad; refresh: () => Promise<BuddyLoad> } {
  const [load, setLoad] = useState<BuddyLoad>(() => (!canReachBuddy() ? { kind: "no-session" } : last ? { kind: "ok", state: last } : { kind: "loading" }));
  const run = useCallback(async (fresh: boolean): Promise<BuddyLoad> => {
    if (!canReachBuddy()) { const l: BuddyLoad = { kind: "no-session" }; setLoad(l); return l; }
    const l = await (!fresh && inflight ? inflight : readState());
    setLoad(l);
    return l;
  }, []);
  /** Always a fresh read: use it after a write so the result includes it. */
  const refresh = useCallback(() => run(true), [run]);
  useEffect(() => {
    const on = (s: BuddyServerState) => setLoad({ kind: "ok", state: s });
    listeners.add(on);
    void run(false);
    return () => { listeners.delete(on); };
  }, [run]);
  return { load, refresh };
}
