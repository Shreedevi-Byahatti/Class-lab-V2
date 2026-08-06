/**
 * youngestPowers — the collectible CODING-POWER badges for the youngest tier
 * (experience:"youngest", robo-junior). One power per level, indexed by task
 * order. This is the child's visible, cumulative learning: each win EARNS a
 * power onto the "My coding powers" shelf (TopNav), the win splash announces
 * it, and the finale shows the full shelf as "look what you learned".
 * Youngest-only data — no other lesson reads this.
 */
export type RjPower = {
  /** OS-native emoji badge icon (never a bundled emoji font). */
  icon: string;
  /** One kid-word name the teacher says aloud ("the Loop power!"). */
  label: string;
  /** The real CS concept name, for the watching parent. */
  concept: string;
  /** Accent color — matches the level's teach-card tint. */
  tint: string;
};

export const RJ_POWERS: RjPower[] = [
  { icon: "⚡", label: "Start", concept: "Events", tint: "#f59e0b" },
  { icon: "📋", label: "Order", concept: "Sequencing", tint: "#2563eb" },
  { icon: "🧭", label: "Path", concept: "Turns", tint: "#0891b2" },
  { icon: "🔁", label: "Loop", concept: "Loops", tint: "#7c3aed" },
  { icon: "⭐", label: "Coder", concept: "All powers", tint: "#db2777" },
];
