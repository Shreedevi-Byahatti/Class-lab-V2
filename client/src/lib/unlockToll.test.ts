/**
 * The lesson-unlock toll (unlockToll.ts). Pure, headless:
 *
 *   pnpm -F @class-lab/api exec node --import tsx --test ../client/src/lib/unlockToll.test.ts
 */
import { test } from "node:test";
import assert from "node:assert/strict";
import { unlockToll } from "./unlockToll.ts";
import { isPaidContent } from "./catalog.ts";

const BLIP = ["blip-l1-hatch", "blip-l2-feed-it", "blip-l3-train-test", "blip-l4-new-eyes", "blip-l5-break-it"];
const paidRoom = (unlocked: string[]) => ({ type: "paid" as const, unlocked });

test("the bug: a paid G3-5 student opening L1-L5 in order paid 25 credits and hit 0 at L6; now pays 0", () => {
  const student = paidRoom(BLIP);
  let wallet = 25;
  for (const id of BLIP) {
    const v = unlockToll(id, "3-5", student);
    assert.deepEqual(v, { free: true, reason: "owned" }, id);
    if (!v.free) wallet -= 5;
  }
  assert.equal(wallet, 25, "the whole lifetime wallet is still there for the media it is meant for");
});

test("owned needs ALL three: a paid student, paid content, and the room's unlock", () => {
  assert.ok(isPaidContent("blip-l1-hatch"), "fixture: blip is paid content");
  // not unlocked for this room → still charges (and the workspace gate keeps it shut anyway)
  assert.deepEqual(unlockToll("blip-l2-feed-it", "3-5", paidRoom(["blip-l1-hatch"])), { free: false });
  // missing unlocked list → charges, never throws
  assert.deepEqual(unlockToll("blip-l1-hatch", "3-5", { type: "paid" }), { free: false });
  // a DEMO student → charges
  assert.deepEqual(unlockToll("blip-l1-hatch", "3-5", { type: "demo", unlocked: ["blip-l1-hatch"] }), { free: false });
  // a teacher / sandbox (no student session) → charges, from the daily teacher wallet as before
  assert.deepEqual(unlockToll("blip-l1-hatch", "3-5", null), { free: false });
});

test("a paid student opening a lesson OUTSIDE the paid curriculum still pays (option 1 is owned modules only)", () => {
  assert.equal(isPaidContent("archery-game"), false, "fixture: Hawkeye is a demo lesson");
  // even if a stale/odd unlocked list names it
  assert.deepEqual(unlockToll("archery-game", "5-6", paidRoom(["archery-game"])), { free: false });
});

test("K-2 lessons stay free for everyone, exactly as before", () => {
  for (const band of ["1-2", "2-3", "K-2", "k-1", "1"]) {
    assert.deepEqual(unlockToll("doodle-l1-two-jobs", band, null), { free: true, reason: "k2" }, band);
    assert.deepEqual(unlockToll("archery-game", band, { type: "demo" }), { free: true, reason: "k2" }, band);
  }
  // not K-2 → the old rule charged, and still does for a non-owner
  for (const band of ["3-5", "5-6", "6-8", "10", undefined]) {
    assert.deepEqual(unlockToll("archery-game", band, null), { free: false }, String(band));
  }
});

test("ageBand unknown (the lesson JSON failed to load) — ownership alone still waives it", () => {
  assert.deepEqual(unlockToll("blip-l3-train-test", undefined, paidRoom(BLIP)), { free: true, reason: "owned" });
  assert.deepEqual(unlockToll("blip-l3-train-test", undefined, null), { free: false });
});
