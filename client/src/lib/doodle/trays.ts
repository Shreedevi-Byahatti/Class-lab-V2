/**
 * What is in the child's trays right now, across the module.
 *
 * Until Lesson 6 a card's tray is the name it was drawn with
 * (`intendedClassId`). Lesson 6 lets the child move or take out cards that
 * have ALREADY taught the AI. A taught card can't be edited or retired (a card
 * is intent at creation, and lives in another lesson's ledger), so the check
 * is saved the way the types say: a new dataset version ("relabel" or
 * "remove-card"). From then on that dataset IS the trays: its cards in its
 * trays, plus any teaching card drawn after it. Without this, the next Teach
 * would rebuild from the old names and quietly undo the child's fix.
 */
import type { DoodleCard } from "./types";
import type { DoodleWorld } from "./fold";

/** Prepared cards a child can put in their own trays: Concy's new kinds (Lesson 5)
 *  and Sam's drawing (Lesson 9, "Teach it one more"). */
export const KIND_PACKS = new Set(["doodle-l5-kinds", "doodle-l9-friend"]);

const CHECKED: ReadonlySet<string> = new Set(["relabel", "remove-card"]);

/** The teaching cards in the child's trays, each with the tray it is in now
 *  as its `intendedClassId` (a copy when a check moved it). */
export function trayCards(world: Pick<DoodleWorld, "cards" | "ledgers">): DoodleCard[] {
  const all = [...world.cards.values()].filter((c) => c.drawnAs === "train" && !c.retiredAt
    && (c.source === "child" || (c.source === "prepared" && !!c.pack && KIND_PACKS.has(c.pack.id))));
  const checks = world.ledgers.flatMap((l) => l.datasetVersions).filter((d) => CHECKED.has(d.reason))
    .sort((x, y) => x.createdAt - y.createdAt);
  const checked = checks[checks.length - 1];
  if (!checked) return all;
  return all.flatMap((c) => {
    const tray = checked.labels[c.id];
    if (checked.cardIds.includes(c.id)) return tray && tray !== c.intendedClassId ? [{ ...c, intendedClassId: tray }] : [c];
    // not in the checked trays: taken out, unless it was drawn after the check
    return c.createdAt > checked.createdAt ? [c] : [];
  });
}

/** An explicit add-examples investigation keeps the baseline collection, including a borrowed practice AI. */
export function teachingCards(world: DoodleWorld, extendCurrent = false): DoodleCard[] {
  const active = trayCards(world);
  if (!extendCurrent || !world.currentDataset) return active;
  const previous = world.currentDataset.cardIds.flatMap(id => {
    const card = world.cards.get(id);
    const label = world.currentDataset!.labels[id];
    return card && card.drawnAs === "train" && !card.retiredAt && label ? [{...card, intendedClassId: label}] : [];
  });
  return [...new Map([...previous, ...active].map(card => [card.id, card])).values()];
}
