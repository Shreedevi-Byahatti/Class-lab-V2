/**
 * pizza-playtest — headless forcing proof for the "Nonna's Pizza Trays"
 * multiplication/division scenes (array + groups). NO DB, NO AI, NO browser.
 *
 * SINGLE SOURCE OF TRUTH: it imports the REAL `pizzaSim.ts` the on-screen scenes
 * use — Node (v22.18+/v23.6+/v24) strips the TS types natively — so the proof and
 * the live board run the exact same win code. No mirror, no divergence.
 *
 * WHAT THIS PROVES (the honest boundary): the equal-rows / equal-groups invariant
 * is closed BY CONSTRUCTION — the sim exposes only structure-preserving mutators
 * (`placeRow`, not `placeCell`; `dealRound`, not `giveOnePlate`), so ragged /
 * unequal / one-by-one states are UNREPRESENTABLE, not merely rejected. The proof
 * therefore asserts BOTH (a) the absence of a cheat API and the structural
 * invariants over arbitrary action sequences, AND (b) intended solves win while
 * partial/leftover/wrong-shape states never satisfy `orderSatisfied()`.
 *
 * Run:  node scripts/pizza-playtest.mjs   (or: pnpm playtest:pizza)
 */

import { createTraySim, createGroupsSim } from "../client/src/lib/blockly/stages/pizzaSim.ts";

let failures = 0;
const check = (label, cond) => {
  console.log(`${cond ? "  ✓" : "  ✗"} ${label}`);
  if (!cond) failures++;
};
const eq = (a, b) => JSON.stringify(a) === JSON.stringify(b);

function selfCheck() {
  console.log("Pizza Trays · headless forcing proof (multiplication & division)\n");

  // ── ARRAY (rows × cols) — row-atomic ──
  console.log("ARRAY · tray (row-atomic placement)");
  {
    const t = createTraySim({ rows: 3, cols: 4 });
    check("NO placeCell API (forcing by construction — the cheat path does not exist)", typeof t.placeCell === "undefined");
    t.placeRow();
    check("1 row of 4 → total 4, not yet solved", t.total === 4 && !t.orderSatisfied());
    t.placeRow();
    check("2 rows of 4 → total 8, not yet solved", t.total === 8 && !t.orderSatisfied());
    t.placeRow();
    check("3 rows of 4 → total 12, SOLVED + forced", t.total === 12 && t.filledRows === 3 && t.orderSatisfied() && t.forcingSatisfied());
    t.placeRow();
    check("cannot overfill past `rows` (placeRow caps at rows)", t.filledRows === 3 && t.total === 12);
  }
  {
    // Every reachable state has total a multiple of cols ⇒ ragged/unequal rows
    // are unrepresentable; orderSatisfied ⇒ exactly `rows` rows (never a wrong shape).
    const t = createTraySim({ rows: 3, cols: 4 });
    let allMultiples = true;
    let everSolvedWrongShape = false;
    const seq = [1, 1, -1, 1, 1, 1, -1, 1, 1, 1]; // arbitrary place(+1)/remove(-1) walk
    for (const s of seq) {
      if (s > 0) t.placeRow();
      else t.removeRow();
      if (t.total % t.cols !== 0) allMultiples = false;
      if (t.orderSatisfied() && t.filledRows !== t.rows) everSolvedWrongShape = true;
    }
    check("every reachable total is a multiple of cols (no ragged rows exist)", allMultiples);
    check("orderSatisfied ⇒ exactly `rows` rows (never a wrong shape)", !everSolvedWrongShape);
  }
  {
    // "3 rows of 4 rejects 6×2 at total 12": a cols=4 tray cannot represent 6×2.
    const t = createTraySim({ rows: 3, cols: 4 });
    while (t.filledRows < t.rows) t.placeRow();
    check("{rows:3,cols:4} tops out at total 12 in steps of 4 → 6×2 is unrepresentable", t.total === 12 && t.cols === 4 && t.rows === 3);
  }

  // ── GROUPS · build (equal groups ×) ──
  console.log("\nGROUPS · build (equal groups × : 4 boxes of 3)");
  {
    const g = createGroupsSim({ mode: "build", groups: 4, perGroup: 3, total: 12 });
    check("NO per-item placeItem API (fillBox is group-atomic)", typeof g.placeItem === "undefined");
    g.fillBox(0);
    g.fillBox(1);
    g.fillBox(2);
    check("3 of 4 boxes filled → not solved", !g.orderSatisfied());
    g.fillBox(3);
    check("4 boxes of 3 → SOLVED (12)", g.orderSatisfied() && g.boxes.every((b) => b === 3));
    check("a box only ever holds 0 or perGroup → a 5+3 split of 8 is unrepresentable", g.boxes.every((b) => b === 0 || b === 3));
  }

  // ── GROUPS · fix (the debug scene) ──
  console.log("\nGROUPS · fix (equalize SliceBot's ragged plates : 3 of 4)");
  {
    const g = createGroupsSim({ mode: "fix", groups: 3, perGroup: 4, total: 12 });
    check("ragged start [5,4,3] is NOT solved", eq(g.boxes, [5, 4, 3]) && !g.orderSatisfied());
    g.move(0, 2); // 1 from the big plate (5) to the small (3) → [4,4,4]
    check("move 1 big→small → [4,4,4], SOLVED", eq(g.boxes, [4, 4, 4]) && g.orderSatisfied());
    check("total conserved (moves never add/remove pizzas)", g.boxes.reduce((a, b) => a + b, 0) === 12);
  }

  // ── GROUPS · share (partition ÷) ──
  console.log("\nGROUPS · share (partition ÷ : 12 among 3)");
  {
    const g = createGroupsSim({ mode: "share", groups: 3, total: 12 });
    g.dealRound();
    g.dealRound();
    g.dealRound();
    check("3 fair rounds → plates [3,3,3], pile 3, not solved", eq(g.boxes, [3, 3, 3]) && g.pile === 3 && !g.orderSatisfied());
    g.dealRound();
    check("4 rounds → plates [4,4,4], pile 0, SOLVED (quotient 4 discovered)", eq(g.boxes, [4, 4, 4]) && g.pile === 0 && g.orderSatisfied());
    check("plates are ALWAYS equal (dealRound touches every plate — no short-changing)", g.boxes.every((b) => b === g.boxes[0]));
  }
  {
    // A non-divisible share (which the schema refine `total%groups===0` also rejects)
    // can NEVER win: dealRound only deals FULL rounds, so the remainder is stuck in the
    // pile and orderSatisfied (pile===0) can never be true. (Parity with the group ÷ dead-end.)
    const g = createGroupsSim({ mode: "share", groups: 4, total: 14 });
    g.dealRound();
    g.dealRound();
    g.dealRound();
    check("total 14 / 4 friends → [3,3,3,3], pile 2 stuck (< groups), NEVER solved (dead-end)", eq(g.boxes, [3, 3, 3, 3]) && g.pile === 2 && !g.orderSatisfied());
  }

  // ── GROUPS · group (measurement ÷) ──
  console.log("\nGROUPS · group (measurement ÷ : 12 in boxes of 4)");
  {
    const g = createGroupsSim({ mode: "group", perGroup: 4, total: 12 });
    g.packBox();
    g.packBox();
    check("2 boxes packed, pile 4, not solved", g.boxes.length === 2 && g.pile === 4 && !g.orderSatisfied());
    g.packBox();
    check("3 boxes of 4 → pile 0, SOLVED (count 3 discovered)", g.boxes.length === 3 && g.pile === 0 && g.orderSatisfied());
    check("every box holds exactly perGroup (no partial boxes)", g.boxes.every((b) => b === 4));
  }
  {
    // A non-divisible total (which the schema refine also rejects) can NEVER win.
    const g = createGroupsSim({ mode: "group", perGroup: 4, total: 13 });
    g.packBox();
    g.packBox();
    g.packBox();
    check("total 13 / boxes of 4 → pile 1 leftover, NEVER solved (dead-end)", g.pile === 1 && !g.orderSatisfied());
  }

  console.log(`\n${failures === 0 ? "✓ ALL PASS" : `✗ ${failures} FAILURE(S)`}`);
  return failures;
}

process.exit(selfCheck() === 0 ? 0 : 1);
