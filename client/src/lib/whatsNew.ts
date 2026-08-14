// Shared, lightweight read-state for the What's New bulletin, so the TopNav
// unread badge and the (lazy) WhatsNewPage agree WITHOUT TopNav importing the
// heavy page module (articles + scoped CSS) into the eager entry chunk.

export const WHATS_NEW_ACK_KEY = "classlab-whatsnew-acked-v1";
// Fired after an acknowledgement is written, so the nav badge can refresh live
// (same tab; the storage event only fires cross-tab).
export const WHATS_NEW_ACKED_EVENT = "classlab-whatsnew-acked";

// Slugs of every live bulletin post. KEEP IN SYNC with POSTS in
// pages/WhatsNewPage.tsx — that page is the rich source; this is just the
// badge's denominator.
export const WHATS_NEW_SLUGS = [
  "hawkeye-save-the-city",
  "fix-robos-rocket",
  "robos-big-day-out",
  "world-cup-shootout",
  "fraction-pizzeria",
] as const;

// Which posts a teacher has already answered the 3-question read-check for, so
// she is not re-quizzed on a revisit. Device-local (the server has the team-wide
// record); a plain set of slugs, independent of the ack state above.
export const WHATS_NEW_ANSWERED_KEY = "classlab-whatsnew-answered-v1";

export function readWhatsNewAcked(): Record<string, number> {
  try {
    const v = JSON.parse(localStorage.getItem(WHATS_NEW_ACK_KEY) || "{}");
    return v && typeof v === "object" ? v : {};
  } catch { return {}; }
}

/** Slugs the teacher has already answered the read-check for (device-local). */
export function readWhatsNewAnswered(): Record<string, number> {
  try {
    const v = JSON.parse(localStorage.getItem(WHATS_NEW_ANSWERED_KEY) || "{}");
    return v && typeof v === "object" ? v : {};
  } catch { return {}; }
}

/** Mark a post's read-check as answered so we don't re-ask on revisit. */
export function markWhatsNewAnswered(slug: string): void {
  try {
    const a = readWhatsNewAnswered(); a[slug] = Date.now();
    localStorage.setItem(WHATS_NEW_ANSWERED_KEY, JSON.stringify(a));
  } catch { /* quota / private-mode: the server beacon still records the answers */ }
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
