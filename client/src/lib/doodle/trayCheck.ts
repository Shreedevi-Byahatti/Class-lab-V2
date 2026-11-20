/**
 * Lesson 2 "Check before you teach": what one named card does.
 *
 * The child taps a card in a tray and says what shape it is. Their answer is
 * the check, not a tray-level "All right" (QA F-02: a triangle in the Circle
 * tray passed "All right" and taught the AI the wrong name).
 *
 *   names its own tray   → keep (checked)
 *   names the other one  → move it (a retire plus a copy; nothing is edited)
 *   "not a clear shape"  → take it out
 *
 * A name that contradicts a CLEAR shape (`looks`, from lib/doodle/shapeLooks,
 * which only answers when sure) is not taken: the child looks again. So a
 * triangle in the Circle tray cannot be called a circle, and the step cannot
 * finish until it is named Triangle (moved) or taken out. Taking out a clear
 * shape of the tray's own kind gets one look again, as in Lesson 6; it is the
 * child's collection, so the second tap stands.
 */
import type { LooksLike } from "./shapeLooks";
import type { DoodleCard, TrayCheckEvent } from "./types";

export const OUT = "out";

export type TrayVerdict =
  | { kind: "keep" }
  | { kind: "move"; to: string }
  | { kind: "out" }
  | { kind: "look-again"; looks: LooksLike };

export function judgeTrayAnswer(o: { tray: string; answer: string; looks: LooksLike | null; classIds: readonly string[]; outAskedBefore?: boolean }): TrayVerdict {
  const clear = o.looks && o.classIds.includes(o.looks) ? o.looks : null;
  if (o.answer === OUT) {
    if (clear && clear === o.tray && !o.outAskedBefore) return { kind: "look-again", looks: clear };
    return { kind: "out" };
  }
  if (clear && clear !== o.answer) return { kind: "look-again", looks: clear };
  return o.answer === o.tray ? { kind: "keep" } : { kind: "move", to: o.answer };
}

/** A tray is checked when every card now in it was named and it is still full. */
export function trayChecked(cardIds: readonly string[], checked: Readonly<Record<string, boolean>>, min: number): boolean {
  return cardIds.length >= min && cardIds.every((id) => checked[id]);
}

/** One card as the child met it, followed through its moves and Undos: the
 *  first card is the root; a move's copy and an Undo's restored card belong
 *  to the same root, so its number and its first answer stay with it. */
export type CardStory = { root: string; n: number; was: string; picks: string[]; final: string | null; drawn: boolean };

export type TrayCheckView = {
  /** live card ids that count as named */
  checked: Record<string, boolean>;
  /** card id → its number (1, 2, …), the same for a card and its copies */
  numberOf: (cardId: string) => number | undefined;
  /** the newest move or take-out that Undo would reverse */
  undoable: Extract<TrayCheckEvent, { kind: "name" }> | null;
  stories: CardStory[];
  /** this task has events (a check made with this version of the step) */
  started: boolean;
};

/**
 * Fold the saved events of one task (append-only, so a first answer is never
 * rewritten). `cards` = this lesson's cards, retired ones included; `live` =
 * the cards now in the trays. Ids only: no display text is read back.
 */
export function trayCheckView(events: readonly TrayCheckEvent[], taskId: string, cards: readonly DoodleCard[], live: readonly DoodleCard[]): TrayCheckView {
  const evs = events.filter((e) => e.taskId === taskId).sort((x, y) => x.at - y.at || (x.id < y.id ? -1 : 1));
  const undone = new Set(evs.flatMap((e) => (e.kind === "undo" ? [e.ofId] : [])));
  const byId = new Map(evs.map((e) => [e.id, e]));
  const parent = new Map<string, string>();
  for (const e of evs) {
    if (e.kind === "name" && e.copyId) parent.set(e.copyId, e.cardId);
    if (e.kind === "undo" && e.restoredId) { const of = byId.get(e.ofId); if (of?.kind === "name") parent.set(e.restoredId, of.cardId); }
  }
  const rootOf = (id: string) => { let r = id; for (let i = 0; i < 64 && parent.has(r); i++) r = parent.get(r)!; return r; };

  const checked: Record<string, boolean> = {};
  const picks = new Map<string, string[]>();
  const drawn = new Set<string>();
  // Undo is one step deep, as before: only the newest move or take-out, and
  // only while nothing has been undone since
  let latest: TrayCheckView["undoable"] = null;
  for (const e of evs) {
    if (e.kind === "name") {
      const r = rootOf(e.cardId);
      picks.set(r, [...(picks.get(r) ?? []), e.answer]);
      if (e.result === "move" || e.result === "out") latest = e;
      if (undone.has(e.id)) continue;
      if (e.result === "keep") checked[e.cardId] = true;
      if (e.result === "move" && e.copyId) checked[e.copyId] = true;
    } else if (e.kind === "drawn") { checked[e.cardId] = true; drawn.add(e.cardId); }
  }
  const undoable = latest && !undone.has(latest.id) ? latest : null;

  const created = new Map(cards.map((c) => [c.id, c]));
  const liveRoot = new Map(live.map((c) => [rootOf(c.id), c]));
  const roots = [...new Set([...live.map((c) => rootOf(c.id)), ...picks.keys()])]
    .sort((x, y) => (created.get(x)?.createdAt ?? 0) - (created.get(y)?.createdAt ?? 0) || (x < y ? -1 : 1));
  const num = new Map(roots.map((r, i) => [r, i + 1]));
  const stories = roots.map((r) => ({
    root: r, n: num.get(r)!, was: (created.get(r) ?? liveRoot.get(r))?.intendedClassId ?? "",
    picks: picks.get(r) ?? [], final: liveRoot.get(r)?.intendedClassId ?? (picks.has(r) ? OUT : null), drawn: drawn.has(r),
  }));
  return { checked, numberOf: (id) => num.get(rootOf(id)), undoable, stories, started: evs.length > 0 };
}
