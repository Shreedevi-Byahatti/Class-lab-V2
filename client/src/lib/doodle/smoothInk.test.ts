/**
 * smoothInk: a saved example's 32 x 32 pixels drawn as smooth ink (DoodleM8L2Activities
 * SavedDrawing). Pinned: the size, a blank card stays blank, the ink sits where the drawing
 * is (never in the empty middle of a circle), and the edge is anti-aliased, not stair steps.
 * Run: `cd api && node --import tsx --test ../client/src/lib/doodle/smoothInk.test.ts`.
 */
import { test } from "node:test";
import assert from "node:assert/strict";
import { GRID } from "../trainer/engine";
import { rasterize, vary } from "../trainer/raster";
import { DOODLE_SHAPES } from "../trainer/packs";
import { packPixels, unpackPixels } from "../trainer/pack64";
import { INK_SCALE, smoothInkAlpha } from "./smoothInk";

const W = GRID * INK_SCALE;
// exactly what a saved card holds: packed pixels, round-tripped
const saved = unpackPixels(packPixels(rasterize(vary(DOODLE_SHAPES.CIRCLE, 11, DOODLE_SHAPES.KID_HAND))));

test("size: GRID x INK_SCALE on each side", () => {
  assert.equal(smoothInkAlpha(saved, GRID).length, W * W);
});

test("a blank card draws nothing", () => {
  assert.ok(smoothInkAlpha(new Float32Array(GRID * GRID), GRID).every((a) => a === 0));
});

test("a circle: ink on the ring, none in its empty middle", () => {
  const a = smoothInkAlpha(saved, GRID);
  assert.equal(a[(W / 2) * W + W / 2], 0, "the middle of the circle is paper");
  assert.ok(a.filter((x) => x === 255).length > W * 2, "there is solid ink");
});

test("the edge is anti-aliased: some in-between alpha, but only a thin band of it", () => {
  const a = smoothInkAlpha(saved, GRID);
  const solid = a.filter((x) => x === 255).length;
  const soft = a.filter((x) => x > 0 && x < 255).length;
  assert.ok(soft > 0, "a soft edge exists");
  assert.ok(soft < solid, `the soft edge (${soft}) is thinner than the ink (${solid})`);
});
