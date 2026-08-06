/**
 * youngestRunBus — a tiny youngest-tier-only pub/sub that lets the scene
 * (YoungestWorkspace) react to the run state that lives inside the control
 * console (AppLabPanel → YoungestBlockTray): "Robo is running YOUR program!"
 * while executing, "almost — fix your program" after a miss.
 *
 * Why a bus and not props: the tray is instantiated deep inside AppLabPanel
 * (shared by every lesson) and handed to YoungestWorkspace as an opaque
 * ReactNode; threading run-state props through AppLabPanel's public API just
 * for the youngest tier would widen a shared contract. This module is imported
 * ONLY by youngest components. useSyncExternalStore-compatible.
 */
export type RjRunStatus = "idle" | "running" | "error" | "notyet";
export type RjRunSnap = {
  status: RjRunStatus;
  /** Blocks (chips) in the child's program right now. */
  blocks: number;
};

let snap: RjRunSnap = { status: "idle", blocks: 0 };
const subs = new Set<() => void>();

export const youngestRunBus = {
  publish(next: RjRunSnap): void {
    if (next.status === snap.status && next.blocks === snap.blocks) return;
    snap = next;
    subs.forEach((fn) => fn());
  },
  subscribe(fn: () => void): () => void {
    subs.add(fn);
    return () => { subs.delete(fn); };
  },
  get: (): RjRunSnap => snap,
};
