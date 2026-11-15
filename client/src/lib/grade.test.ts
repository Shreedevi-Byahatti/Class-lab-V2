/** Grade → paid curriculum band, headless: `node --import tsx --test`. */
import { test } from "node:test";
import assert from "node:assert/strict";
import { gradeToBand } from "./grade.ts";
import { getCurricula } from "./catalog.ts";

test("each grade maps to its paid band; Kindergarten, 9+ and unknown map to none", () => {
  assert.equal(gradeToBand(1), "1-2");
  assert.equal(gradeToBand(2), "1-2");
  for (const g of [3, 4, 5]) assert.equal(gradeToBand(g), "3-5");
  for (const g of [6, 7, 8]) assert.equal(gradeToBand(g), "6-8");
  for (const g of [0, 9, 12]) assert.equal(gradeToBand(g), null);
  assert.equal(gradeToBand(null), null);
});

test("every paid curriculum in the catalog is reachable from some grade (a new paid band can't be missed again)", () => {
  // Grades 3-8 paid students never saw their module on Projects while this mapped only "1-2" (2026-11-16)
  const reachable = new Set(Array.from({ length: 13 }, (_, g) => gradeToBand(g)).filter(Boolean));
  for (const c of getCurricula().filter((x) => x.audience === "paid")) {
    assert.ok(reachable.has(c.gradeBand), `paid curriculum ${c.id} (band ${c.gradeBand}) has no grade that maps to it`);
  }
});
