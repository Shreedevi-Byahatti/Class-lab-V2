// One shared copy of GET /api/portfolio/summary for the room cards and the
// Rooms nav badge (SPEC §3.7). Fetched on mount and when the tab becomes
// visible again; the teacher's portfolio tabs refresh it after every action,
// so the badge drops as soon as a piece is checked.
//
// Outside lib/portfolio/ because it reads the teacher session (portfolioApi).
// Off (null, no request) when the portfolio is off or for a child.

import { useEffect, useSyncExternalStore } from "react";
import { getPortfolioSummary } from "./portfolioApi";
import { portfolioEnabled } from "./portfolio/enabled";
import { isStudentSession } from "./studentSession";
import { waitingTotal, type PortfolioSummary } from "./portfolio/summary";

let current: PortfolioSummary | null = null;
let inflight: Promise<void> | null = null;
const listeners = new Set<() => void>();

const active = () => portfolioEnabled() && !isStudentSession();

export function refreshPortfolioSummary(): Promise<void> {
  if (!active()) return Promise.resolve();
  inflight ??= getPortfolioSummary()
    .then((s) => {
      current = s;
      listeners.forEach((l) => l());
    })
    // A miss (signed out, offline) keeps the last counts; nothing to show the teacher.
    .catch(() => {})
    .finally(() => {
      inflight = null;
    });
  return inflight;
}

function subscribe(l: () => void) {
  listeners.add(l);
  return () => listeners.delete(l);
}

export function usePortfolioSummary(): PortfolioSummary | null {
  const s = useSyncExternalStore(subscribe, () => current);
  useEffect(() => {
    if (!active()) return;
    void refreshPortfolioSummary();
    const onVisible = () => {
      if (document.visibilityState === "visible") void refreshPortfolioSummary();
    };
    document.addEventListener("visibilitychange", onVisible);
    return () => document.removeEventListener("visibilitychange", onVisible);
  }, []);
  return active() ? s : null;
}

/** The Rooms nav badge: pieces to check + open reports, across the teacher's rooms. */
export function useTeacherWaitingTotal(): number {
  return waitingTotal(usePortfolioSummary());
}
