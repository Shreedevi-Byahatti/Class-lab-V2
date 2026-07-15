/**
 * pizzaSim — the PURE game logic for the multiplication/division pizza scenes
 * ("Nonna's Pizza Trays", G3-4). Single source of truth for the win condition,
 * imported by BOTH the on-screen scenes (`PizzaStage.tsx` ArrayScene/GroupsScene)
 * AND the headless proof (`scripts/pizza-playtest.mjs`, via Node's native TS type
 * stripping) so the two can never diverge.
 *
 * THE FORCING IS BY CONSTRUCTION, not by a checked predicate. The models expose
 * ONLY structure-preserving mutators, so a wrong (ragged / unequal / one-by-one)
 * state is UNREPRESENTABLE:
 *   • Tray (array, rows×cols): the only placement op is `placeRow()` — it appends
 *     a WHOLE row of `cols`. There is NO placeCell/placeAt. State is a single
 *     integer `filledRows`; `total = filledRows*cols` is ALWAYS a multiple of
 *     `cols`, so unequal rows and one-by-one counting cannot exist. A `{rows:3,
 *     cols:4}` order can never become 6×2 — the tray width is fixed at `cols` and
 *     the height caps at `rows`.
 *   • Groups (build): a tap fills a whole box with `perGroup` (group-atomic) — a
 *     box only ever holds 0 or `perGroup`, so an unequal group is unrepresentable.
 *   • Groups (share, partition ÷): `dealRound()` gives +1 to EVERY plate at once,
 *     so plates are always equal; the win is "pile empty", and the quotient
 *     (`total/groups`) is DISCOVERED, never entered.
 *   • Groups (group, measurement ÷): `packBox()` removes exactly `perGroup` from
 *     the pile into a new box; a partial box is impossible; the number of boxes
 *     (`total/perGroup`) is DISCOVERED.
 *   • Groups (fix, the debug scene): starts from a deterministic RAGGED split and
 *     the child moves whole units; total is conserved, so the ONLY solved state is
 *     every box === `perGroup`.
 *
 * Deliberately NO TS-only runtime syntax (no enums/namespaces/param-properties) —
 * only erasable type annotations — so `node scripts/pizza-playtest.mjs` can strip
 * the types and import it directly (Node v22.18+/v23.6+/v24).
 */

/** Coerce any input to a whole, finite, non-negative count. */
function toInt(n: number): number {
  const v = Math.floor(Number(n));
  return Number.isFinite(v) && v > 0 ? v : 0;
}

// ── Array (multiplication as rows × cols) ─────────────────────────────────────

export type TrayConfig = { rows: number; cols: number };

/** A rows×cols tray filled ROW-ATOMICALLY. `placeRow` is the ONLY placement op —
 *  there is intentionally no `placeCell`, which is what makes unequal rows and
 *  one-by-one counting unrepresentable (the forcing lives in the missing API). */
export type TraySim = {
  readonly rows: number;
  readonly cols: number;
  /** Rows placed so far (0..rows). */
  readonly filledRows: number;
  /** Pizzas on the tray = filledRows * cols — ALWAYS a multiple of `cols`. */
  readonly total: number;
  /** Fill the next empty row (a whole row of `cols`). Caps at `rows`. */
  placeRow(): void;
  /** Remove the last row (undo). */
  removeRow(): void;
  reset(): void;
  /** The Confirm gate: exactly `rows` equal rows placed (⇒ total === rows*cols). */
  orderSatisfied(): boolean;
  /** Alias — for the array, structure IS the forcing (there is no other path). */
  forcingSatisfied(): boolean;
};

export function createTraySim(config: TrayConfig): TraySim {
  const rows = Math.max(1, toInt(config.rows));
  const cols = Math.max(1, toInt(config.cols));
  let filledRows = 0;
  const orderSat = () => filledRows === rows;
  return {
    get rows() {
      return rows;
    },
    get cols() {
      return cols;
    },
    get filledRows() {
      return filledRows;
    },
    get total() {
      return filledRows * cols;
    },
    placeRow() {
      if (filledRows < rows) filledRows += 1;
    },
    removeRow() {
      if (filledRows > 0) filledRows -= 1;
    },
    reset() {
      filledRows = 0;
    },
    orderSatisfied() {
      return orderSat();
    },
    forcingSatisfied() {
      return orderSat();
    },
  };
}

// ── Groups (equal groups × / partition ÷ / measurement ÷) ─────────────────────

export type GroupsMode = "build" | "fix" | "share" | "group";
export type GroupsConfig = {
  mode: GroupsMode;
  groups?: number;
  perGroup?: number;
  total?: number;
};

export type GroupsSim = {
  readonly mode: GroupsMode;
  readonly groups: number;
  readonly perGroup: number;
  readonly total: number;
  /** build/fix: box contents; share: plate contents; group: the packed boxes. */
  readonly boxes: readonly number[];
  /** share/group: items still in the pile (0 for build/fix). */
  readonly pile: number;
  /** build: fill box i with `perGroup` (group-atomic). */
  fillBox(i: number): void;
  /** build: empty box i (undo). */
  emptyBox(i: number): void;
  /** fix: move ONE unit from box `from` to box `to` (redistribute; total conserved). */
  move(from: number, to: number): void;
  /** share (partition ÷): deal +1 to EVERY plate — a full fair round. */
  dealRound(): void;
  /** group (measurement ÷): pack `perGroup` from the pile into a new box. */
  packBox(): void;
  reset(): void;
  orderSatisfied(): boolean;
  forcingSatisfied(): boolean;
};

export function createGroupsSim(config: GroupsConfig): GroupsSim {
  const mode: GroupsMode = config.mode;
  const groups = Math.max(1, toInt(config.groups ?? 0));
  const perGroup = Math.max(1, toInt(config.perGroup ?? 0));
  const total = toInt(config.total ?? 0);

  // Deterministic RAGGED start for "fix" (pizza has no starterBlocks — the wrong
  // layout is scene-generated): all `perGroup`, then +1 to the first box, -1 to the
  // last, e.g. {groups:3, perGroup:4} → [5,4,3]. Sum stays groups*perGroup.
  const raggedStart = (): number[] => {
    const b = new Array(groups).fill(perGroup);
    if (groups >= 2 && perGroup >= 2) {
      b[0] = perGroup + 1;
      b[groups - 1] = perGroup - 1;
    }
    return b;
  };

  let boxes: number[] = [];
  let pile = 0;
  const init = () => {
    if (mode === "build") {
      boxes = new Array(groups).fill(0);
      pile = 0;
    } else if (mode === "fix") {
      boxes = raggedStart();
      pile = 0;
    } else if (mode === "share") {
      boxes = new Array(groups).fill(0); // plates
      pile = total;
    } else {
      boxes = []; // group: boxes grow as packed
      pile = total;
    }
  };
  init();

  const orderSat = (): boolean => {
    if (mode === "build" || mode === "fix") {
      return boxes.length === groups && boxes.every((b) => b === perGroup);
    }
    if (mode === "share") {
      return pile === 0 && boxes.length === groups && boxes.every((b) => b === boxes[0]);
    }
    // group
    return pile === 0 && boxes.length >= 1 && boxes.every((b) => b === perGroup);
  };

  return {
    get mode() {
      return mode;
    },
    get groups() {
      return groups;
    },
    get perGroup() {
      return perGroup;
    },
    get total() {
      return total;
    },
    get boxes() {
      return boxes.slice();
    },
    get pile() {
      return pile;
    },
    fillBox(i: number) {
      if (mode === "build" && i >= 0 && i < boxes.length && boxes[i] === 0) boxes[i] = perGroup;
    },
    emptyBox(i: number) {
      if (mode === "build" && i >= 0 && i < boxes.length) boxes[i] = 0;
    },
    move(from: number, to: number) {
      if (mode !== "fix") return;
      if (from < 0 || from >= boxes.length || to < 0 || to >= boxes.length || from === to) return;
      if (boxes[from] <= 0) return;
      boxes[from] -= 1;
      boxes[to] += 1;
    },
    dealRound() {
      if (mode === "share" && pile >= groups) {
        pile -= groups;
        for (let i = 0; i < boxes.length; i++) boxes[i] += 1;
      }
    },
    packBox() {
      if (mode === "group" && pile >= perGroup) {
        pile -= perGroup;
        boxes.push(perGroup);
      }
    },
    reset() {
      init();
    },
    orderSatisfied() {
      return orderSat();
    },
    forcingSatisfied() {
      return orderSat();
    },
  };
}
