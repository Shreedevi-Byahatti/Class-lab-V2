// Shared, lightweight read-state for the What's New bulletin, so the TopNav
// unread badge and the (lazy) WhatsNewPage agree WITHOUT TopNav importing the
// heavy page module (articles + scoped CSS) into the eager entry chunk.

export const WHATS_NEW_ACK_KEY = "classlab-whatsnew-acked-v1";
// Fired after an acknowledgement is written, so the nav badge can refresh live
// (same tab; the storage event only fires cross-tab).
export const WHATS_NEW_ACKED_EVENT = "classlab-whatsnew-acked";

// Slugs of every live bulletin post. KEEP IN SYNC with POSTS in
// pages/WhatsNewPage.tsx — that page is the rich source; this is just the
// badge's denominator. Three posts today.
export const WHATS_NEW_SLUGS = ["world-cup-shootout", "robo-big-day-out", "fraction-pizzeria"] as const;

export function readWhatsNewAcked(): Record<string, number> {
  try {
    const v = JSON.parse(localStorage.getItem(WHATS_NEW_ACK_KEY) || "{}");
    return v && typeof v === "object" ? v : {};
  } catch { return {}; }
}

/** Unread = live posts the teacher hasn't acknowledged yet. Drives the nav badge. */
export function unreadWhatsNewCount(): number {
  const acked = readWhatsNewAcked();
  return WHATS_NEW_SLUGS.filter((s) => !acked[s]).length;
}

/** Call after writing an ack so live listeners (the TopNav badge) refresh. */
export function notifyWhatsNewAcked(): void {
  try { window.dispatchEvent(new Event(WHATS_NEW_ACKED_EVENT)); } catch { /* non-browser */ }
}
