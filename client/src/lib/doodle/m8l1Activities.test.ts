/**
 * Teach the Machine Lesson 1 activities (components/concepts/DoodleM8L1Activities):
 * the real picture-AI answers they show are what the lesson's words expect, and none is a near tie.
 *   - check-answers: drawing 1 (circle) → Circle, fits; drawing 2 (sideways triangle) → Circle,
 *     does not fit; drawing 3 (triangle) → Triangle, fits. So exactly one answer does not fit.
 *   - ask the picture AI: three new drawings, each answered with its own name (all fit).
 * Run: `cd api && node --import tsx --test ../client/src/lib/doodle/m8l1Activities.test.ts`.
 */
import { test } from "node:test";
import assert from "node:assert/strict";
import { classify, makeExample } from "../trainer/engine";
import { rasterize, type Doodle } from "../trainer/raster";
import { getPack } from "../trainer/packs";
import { packCardRef } from "./liveMatch";
import { ASK_REFS, CHECK_DRAWINGS, askPictureAI } from "./m8l1Activities";

const ex = getPack("doodle-l1-teacher")!.cards.map((c) => makeExample(c.id, c.classId, rasterize(c.doodle), "pack"));
const sim = (d: Doodle, name: string) => Math.max(...ex.filter((e) => e.classId === name).map((e) => classify([e], [name], rasterize(d), 1)!.nearestSim ?? 0));
const gap = (d: Doodle) => Math.abs(sim(d, "circle") - sim(d, "triangle"));

test("check-answers: the real answers are Circle, Circle, Triangle, each clear (gap >= 0.05)", () => {
  assert.deepEqual(CHECK_DRAWINGS.map((d) => askPictureAI(d.doodle)), ["circle", "circle", "triangle"]);
  for (const d of CHECK_DRAWINGS) assert.ok(gap(d.doodle) >= 0.05, `${d.id}: gap ${gap(d.doodle).toFixed(3)}`);
});

test("check-answers: exactly one answer does not fit, and it is the sideways triangle", () => {
  const wrong = CHECK_DRAWINGS.filter((d) => askPictureAI(d.doodle) !== d.truth).map((d) => d.id);
  assert.deepEqual(wrong, ["check-sideways"]);
});

test("printed slides: l1tray-circle-1 → Circle and l1n-guest-triangle → Triangle, both clear", () => {
  for (const [ref, want] of [["doodle-l1-tray/l1tray-circle-1", "circle"], ["doodle-l1-name-check/l1n-guest-triangle", "triangle"]] as const) {
    const card = packCardRef(ref)!;
    assert.equal(askPictureAI(card.doodle), want, ref);
    assert.ok(gap(card.doodle) >= 0.05, `${ref}: gap ${gap(card.doodle).toFixed(3)}`);
  }
});

test("ask the picture AI: circle, triangle, circle, every answer fits and is clear", () => {
  assert.deepEqual(ASK_REFS.map((r) => packCardRef(r)!.classId), ["circle", "triangle", "circle"]);
  for (const r of ASK_REFS) {
    const card = packCardRef(r)!;
    assert.equal(askPictureAI(card.doodle), card.classId, r);
    assert.ok(gap(card.doodle) >= 0.05, `${r}: gap ${gap(card.doodle).toFixed(3)}`);
  }
});
