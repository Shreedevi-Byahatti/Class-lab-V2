/**
 * Puzzle D's minimum-ink gate, measured on the paid L1 prepared model with the
 * app's own capture path (strokes → strokesToPixels, PEN_THICKNESS): every
 * size the gate accepts keeps its name, and the sizes where names flip are
 * refused. Run: `node --import tsx --test`.
 */
import { test } from "node:test";
import assert from "node:assert/strict";
import { getPack, packExample } from "./packs";
import { classify } from "./engine";
import { MIN_INK_BOX, inkBox, strokesToPixels, tooSmall } from "./strokes";
import type { Stroke } from "./raster";

const model = getPack("doodle-l1-teacher")!.cards.map(packExample);
const shrink = (d: Stroke[], s: number): Stroke[] => d.map((st) => st.map(([x, y]) => [0.5 + (x - 0.5) * s, 0.5 + (y - 0.5) * s] as [number, number]));
const named = (d: Stroke[]) => classify(model, ["circle", "triangle"], strokesToPixels(d), 1)!.classId;

test("inkBox measures the larger side; no points is null", () => {
  const b = inkBox([[[0.25, 0.25], [0.75, 0.5]]])!;
  assert.deepEqual(b, { w: 0.5, h: 0.25, size: 0.5 });
  assert.equal(inkBox([]), null);
  assert.equal(tooSmall([]), "Add a drawing first.");
});

test("the tiny guest drawings are refused; ordinary drawings run", () => {
  for (const c of getPack("doodle-l3-guest-tiny")!.cards) assert.ok(tooSmall(c.doodle), `${c.id} must be refused`);
  for (const c of getPack("doodle-l1-tray")!.cards) assert.equal(tooSmall(c.doodle), null, `${c.id} must run`);
});

test("above the floor, shrinking never changes a reviewed drawing's name; below it, names do flip", () => {
  const cards = [...getPack("doodle-l1-tray")!.cards.slice(0, 2), ...getPack("doodle-l1-teacher")!.cards];
  let flipsBelow = 0;
  for (const c of cards) {
    const others = model.filter((m) => m.id !== c.id); // a teaching card always finds itself
    for (let s = 1; s >= 0.15; s -= 0.025) {
      const d = shrink(c.doodle, s);
      const got = classify(others, ["circle", "triangle"], strokesToPixels(d), 1)!.classId;
      if (!tooSmall(d)) assert.equal(got, c.classId, `${c.id} at box ${inkBox(d)!.size.toFixed(2)} (≥ ${MIN_INK_BOX}) read ${got}`);
      else if (got !== c.classId) flipsBelow++;
    }
  }
  assert.ok(flipsBelow > 0, "the floor guards a real failure, not an imagined one");
  assert.equal(named(getPack("doodle-l1-tray")!.cards[0].doodle), "circle");
});
