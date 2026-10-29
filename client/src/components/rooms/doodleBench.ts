// The Teach the Machine bench in plain numbers for the teacher's panel
// (DoodlePeek). Kept free of React and canvas code so it can be tested in node.
import type { DoodleCard, DoodleLedger } from "../../lib/doodle/types";

/** Tells the child's own work from Concy's: "taught" only when the child taught
 *  a model (not the prepared one), test drawings are the child's own (practice
 *  cards and guest drawings apart), and Concy's ready-made cards are never shown
 *  as the child's trays. */
export function doodleBench(
  ledger: DoodleLedger | undefined,
  taskId: string | null,
  /** the child's other Teach the Machine lessons (lessonId → ledger) */
  earlier?: Record<string, { doodle?: unknown } | undefined>,
) {
  if (!ledger) return null;
  const taughtEarlier = Object.values(earlier ?? {}).some((r) =>
    ((r?.doodle as DoodleLedger | undefined)?.modelVersions ?? []).some((m) => m.source === "child"));
  const live = (ledger.cards ?? []).filter((c) => !c.retiredAt);
  const group = (cards: DoodleCard[]) => {
    const groups = new Map<string, DoodleCard[]>();
    for (const c of cards) {
      const k = c.intendedClassId ?? "—";
      groups.set(k, [...(groups.get(k) ?? []), c]);
    }
    return groups;
  };
  const own = live.filter((c) => c.source === "child");
  const trained = own.filter((c) => c.drawnAs === "train");
  const prepared = live.filter((c) => c.source === "prepared" && c.drawnAs === "train");
  const models = ledger.modelVersions ?? [];
  const taught: "child" | "earlier" | "prepared" | null = models.some((m) => m.source === "child")
    ? "child"
    : taughtEarlier ? "earlier"
    : models.length > 0 ? "prepared" : null;
  return {
    groups: group(trained),
    preparedGroups: group(prepared),
    trials: (ledger.trials ?? []).filter((t) => !taskId || t.taskId === taskId),
    byId: new Map(live.map((c) => [c.id, c])),
    taught,
    trained: trained.length,
    // "10 drawings saved" beside trays reading 4 and 4 makes a teacher hunt for
    // two she cannot see: test drawings never enter a tray, so count them apart
    tests: own.filter((c) => c.drawnAs === "test" || c.drawnAs === "outside" || c.drawnAs === "composite").length,
    guests: live.filter((c) => c.source === "teacher-guest" || c.source === "family-guest").length,
    saved: live.length,
  };
}
