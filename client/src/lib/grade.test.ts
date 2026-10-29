/**
 * gradeToBand (D5). Pure, runs headless:
 *   pnpm -F @class-lab/api exec node --import tsx --test ../client/src/lib/grade.test.ts
 */
import { test } from "node:test";
import assert from "node:assert/strict";
import { gradeToBand } from "./grade.ts";
import { getCurricula } from "./catalog.ts";

test("every grade maps to its paid band; K, above 8 and null map to none", () => {
  const got = Object.fromEntries([null, 0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 12].map((g) => [String(g), gradeToBand(g)]));
  assert.deepEqual(got, {
    null: null, "0": null,
    "1": "1-2", "2": "1-2",
    "3": "3-5", "4": "3-5", "5": "3-5",
    "6": "6-8", "7": "6-8", "8": "6-8",
    "9": null, "12": null,
  });
});

test("a non-integer grade is no band, never a guess", () => {
  assert.equal(gradeToBand(2.5), null);
  assert.equal(gradeToBand(Number.NaN), null);
});

test("every band gradeToBand returns names a real paid curriculum, and every paid curriculum is reachable", () => {
  const paidBands = new Set(getCurricula().filter((c) => c.audience === "paid").map((c) => c.gradeBand));
  const returned = new Set([1, 2, 3, 4, 5, 6, 7, 8].map((g) => gradeToBand(g)));
  assert.deepEqual([...returned].sort(), [...paidBands].sort());
});
