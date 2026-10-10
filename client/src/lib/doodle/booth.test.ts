/** Lesson 7's booth: every delivery card has one true place, wrong places are
 *  explained from the picture, and the outsiders really do get one of the two
 *  names from a typical AI (so "it can only say ⭕ or 🔺" is shown, not told). */
import { test } from "node:test";
import assert from "node:assert/strict";
import { classify, makeExample } from "../trainer/engine";
import { rasterize } from "../trainer/raster";
import { getPack } from "../trainer/packs";
import { JUDGMENT_PLACE, routeHint, truePlace, type Place } from "./booth";

const ORDER = ["circle", "triangle"];
const emoji = (id: string) => (id === "circle" ? "⭕" : id === "triangle" ? "🔺" : id);
const delivery = getPack("doodle-l7-delivery")!;

test("the delivery has two taught shapes, three outsiders and one unclear picture", () => {
  const places = delivery.cards.map((c) => truePlace(c.classId, ORDER));
  assert.deepEqual(places.filter((p) => p === "taught").length, 2);
  assert.deepEqual(places.filter((p) => p === "outside").length, 3);
  assert.deepEqual(places.filter((p) => p === "ask").length, 1);
});

test("only the true place is accepted; every other place gets a reason from the picture", () => {
  for (const c of delivery.cards) {
    const truth = truePlace(c.classId, ORDER);
    for (const p of ["taught", "outside", "ask"] as Place[]) {
      const h = routeHint(c.tag ?? "", c.classId, p, ORDER, emoji);
      if (p === truth) assert.equal(h, null, `${c.id} → ${p}`);
      else { assert.ok(h, `${c.id} → ${p}`); assert.doesNotMatch(h!, /AI/, "a reason never quotes the AI"); }
    }
  }
});

test("a typical AI answers the outsiders with one of its two names", () => {
  for (const ai of ["doodle-practice", "doodle-l1-teacher"]) {
    const ex = getPack(ai)!.cards.map((c) => makeExample(c.id, c.classId, rasterize(c.doodle), "pack"));
    for (const c of delivery.cards.filter((x) => truePlace(x.classId, ORDER) !== "taught")) {
      const v = classify(ex, ORDER, rasterize(c.doodle), 1);
      assert.ok(v && ORDER.includes(v.classId), `${ai} on ${c.id}`);
    }
  }
});

test("the guide sorts saved tries into its two columns", () => {
  assert.equal(JUDGMENT_PLACE.matches, "taught");
  assert.equal(JUDGMENT_PLACE["not-what-i-drew"], "taught");
  assert.equal(JUDGMENT_PLACE.neither, "outside");
  assert.equal(JUDGMENT_PLACE.unclear, "ask");
});
