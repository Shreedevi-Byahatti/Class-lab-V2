import { test } from "node:test";
import assert from "node:assert/strict";
import { strokesToPixels } from "../trainer/strokes";
import type { Stroke } from "../trainer/raster";
import { directionRefusal, triangleDirection } from "./direction";

const tri = (a: [number, number], b: [number, number], c: [number, number]): Stroke[] => [[a, b, c, a]];
/** a hand that wobbles: every point nudged a little, deterministically */
const wobble = (s: Stroke[], amt = 0.03): Stroke[] => s.map((st) => st.flatMap((p, i) => {
  const q = st[i + 1]; if (!q) return [p];
  return [p, [(p[0] + q[0]) / 2 + (i % 2 ? amt : -amt), (p[1] + q[1]) / 2 + (i % 2 ? -amt : amt)] as [number, number]];
}));
const circle = (): Stroke[] => [Array.from({ length: 17 }, (_, i) => {
  const t = (i / 16) * Math.PI * 2; return [0.5 + 0.35 * Math.cos(t), 0.5 + 0.35 * Math.sin(t)] as [number, number];
})];
const dir = (s: Stroke[]) => triangleDirection(strokesToPixels(s));

test("an upright triangle points up, an upside-down one points down", () => {
  assert.equal(dir(tri([0.5, 0.15], [0.15, 0.85], [0.85, 0.85])), "up");
  assert.equal(dir(tri([0.15, 0.15], [0.85, 0.15], [0.5, 0.85])), "down");
  assert.equal(dir(wobble(tri([0.5, 0.15], [0.15, 0.85], [0.85, 0.85]))), "up");
  assert.equal(dir(wobble(tri([0.15, 0.15], [0.85, 0.15], [0.5, 0.85]))), "down");
});

test("sideways triangles point left or right", () => {
  assert.equal(dir(tri([0.15, 0.15], [0.15, 0.85], [0.85, 0.5])), "right");
  assert.equal(dir(tri([0.85, 0.15], [0.85, 0.85], [0.15, 0.5])), "left");
});

test("L4's two test cards: card 1 must point down, card 2 a NEW way", () => {
  assert.equal(directionRefusal("down", "down", []), null);
  assert.match(directionRefusal("down", "up", [])!, /Redraw it pointing down/);
  assert.match(directionRefusal("different", "up", ["down"])!, /pointing a new way/);
  // a second upside-down triangle is not a new way (played on staging)
  assert.match(directionRefusal("different", "down", ["down"])!, /like your first one/);
  assert.equal(directionRefusal("different", "left", ["down"]), null);
  assert.equal(directionRefusal("different", "right", ["down"]), null);
  // unsure never refuses
  assert.equal(directionRefusal("different", null, ["down"]), null);
});

test("a circle, a blank pad or a squiggle gets no answer, so it is never refused", () => {
  assert.equal(dir(circle()), null);
  assert.equal(dir([]), null);
  assert.equal(dir([[[0.2, 0.5], [0.3, 0.45], [0.4, 0.55], [0.5, 0.45], [0.6, 0.55], [0.7, 0.5]]]), null);
});
