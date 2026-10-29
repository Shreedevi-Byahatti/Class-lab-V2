/**
 * The room card pill and the Rooms badge (SPEC §3.7).
 *
 *   pnpm -F @class-lab/api exec node --import tsx --test ../client/src/lib/portfolio/summary.test.ts
 */
import { test } from "node:test";
import assert from "node:assert/strict";
import { pillHref, pillParts, waitingTotal } from "./summary.ts";

const w = (toCheck: number, awaitingParent: number, reported: number) => ({ toCheck, awaitingParent, reported });

test("pill: reported first, each part left out at 0", () => {
  assert.deepEqual(pillParts(w(3, 2, 1)), ["1 reported", "3 to check", "2 waiting for a parent"]);
  assert.deepEqual(pillParts(w(0, 2, 0)), ["2 waiting for a parent"]);
  assert.deepEqual(pillParts(w(0, 0, 0)), []);
  assert.deepEqual(pillParts(undefined), []);
});

test("pill link: Walls when anything is reported, else Work to check", () => {
  assert.equal(pillHref("r1", w(3, 0, 1)), "/rooms/r1?tab=walls");
  assert.equal(pillHref("r1", w(3, 0, 0)), "/rooms/r1?tab=check");
  assert.equal(pillHref("r 1", w(0, 1, 0)), "/rooms/r%201?tab=check");
});

test("badge: to check + reported across rooms, never waiting for a parent", () => {
  assert.equal(waitingTotal({ a: w(3, 2, 1), b: w(1, 5, 0) }), 5);
  assert.equal(waitingTotal({ a: w(0, 4, 0) }), 0);
  assert.equal(waitingTotal(null), 0);
});
