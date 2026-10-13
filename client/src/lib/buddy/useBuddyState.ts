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

export function useBuddyState(): { load: BuddyLoad; refresh: () => Promise<BuddyLoad> } {
  const [load, setLoad] = useState<BuddyLoad>(() => (!canReachBuddy() ? { kind: "no-session" } : last ? { kind: "ok", state: last } : { kind: "loading" }));
  const refresh = useCallback(async (): Promise<BuddyLoad> => {
    if (!canReachBuddy()) { const l: BuddyLoad = { kind: "no-session" }; setLoad(l); return l; }
    const r = await getBuddyState();
    const code = (r.body as { code?: string } | null)?.code;
    const l: BuddyLoad = r.status === 200 && r.body ? { kind: "ok", state: r.body as BuddyServerState }
      : r.status === 503 && code === "BUDDY_STORAGE_UNAVAILABLE" ? { kind: "storage" }
      : r.status === 503 ? { kind: "off" }
      : { kind: "error", status: r.status };
    if (l.kind === "ok") publishBuddyState(l.state);
    setLoad(l);
    return l;
  }, []);
  useEffect(() => {
    const on = (s: BuddyServerState) => setLoad({ kind: "ok", state: s });
    listeners.add(on);
    void refresh();
    return () => { listeners.delete(on); };
  }, [refresh]);
  return { load, refresh };
}
