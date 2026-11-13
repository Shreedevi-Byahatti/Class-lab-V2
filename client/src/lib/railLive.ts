/**
 * The right rail, borrowed by one activity (Suneet 2026-11-13, "What does a wrong name do?": the picture AI's
 * TV in the rail, only for that activity). The rail is the step list unless it hosts live output
 * (rail-and-pattern rule): a board that needs the rail CLAIMS it while it is on screen, and renders its live
 * part there through a portal. Unmount = the step list is back. One claimant at a time; nothing else changes.
 */
import { useEffect, useSyncExternalStore } from "react";

let host: HTMLElement | null = null;
let claims = 0;
const subs = new Set<() => void>();
const emit = () => subs.forEach((f) => f());
const subscribe = (f: () => void) => { subs.add(f); return () => { subs.delete(f); }; };

/** The rail's element for the claimant to portal into (SproutSidebar renders it while claimed). */
export function setRailHost(el: HTMLElement | null) {
  if (host === el) return;
  host = el;
  emit();
}

/** The sidebar: is an activity holding the rail right now? */
export function useRailClaimed(): boolean {
  return useSyncExternalStore(subscribe, () => claims > 0, () => false);
}

/** A board: hold the rail while mounted (and `on`); returns the element to portal into once it exists. */
export function useRailClaim(on = true): HTMLElement | null {
  useEffect(() => {
    if (!on) return;
    claims += 1;
    emit();
    return () => { claims -= 1; emit(); };
  }, [on]);
  return useSyncExternalStore(subscribe, () => (on ? host : null), () => null);
}
