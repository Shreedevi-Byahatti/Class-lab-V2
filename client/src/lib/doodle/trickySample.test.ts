/** The tour's sample must really fool Concy's ready-made AI (no false claims). */
import { test } from "node:test";
import assert from "node:assert/strict";
import { classify, makeExample } from "../trainer/engine";
import { rasterize } from "../trainer/raster";
import { getPack } from "../trainer/packs";
import { TRICKY_SAMPLE, puffyTriangle } from "./trickySample";

const pack = getPack("doodle-l1-teacher")!;
const examples = pack.cards.map((c) => makeExample(c.id, c.classId, rasterize(c.doodle), "pack"));
const say = (d: Parameters<typeof rasterize>[0]) => classify(examples, ["circle", "triangle"], rasterize(d), 1)?.classId;

test("Concy's AI reads the puffy triangle as a circle (the tour's claim is true)", () => {
  assert.equal(say(TRICKY_SAMPLE.doodle), TRICKY_SAMPLE.said);
});

test("…while a plain triangle is read correctly (it is the puffiness that fools it)", () => {
  assert.equal(say(puffyTriangle(0)), "triangle");
});
