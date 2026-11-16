/**
 * Teach the Machine Lesson 5: every before/after answer its boards and slides show is the real
 * picture AI (k = 1), and Teach never touches Lesson 2.
 *   - the practice path: Lesson 1's turned drawing Circle → Triangle (got better), the turned-on-
 *     its-side one stays wrong, a circle and a tall thin triangle stay right (deck check-mark);
 *   - option A (one more upright triangle) leaves the turned drawing a Circle; option B fixes it;
 *   - MY picture AI: Lesson 4's fooled drawing is "before", a NEW drawing of its kind is taught in
 *     THIS lesson's ledger, a new model answers "after", Lesson 2's model and examples unchanged.
 * Run: `cd api && node --import tsx --test ../client/src/lib/doodle/m8l5Activities.test.ts`.
 */
import { test } from "node:test";
import assert from "node:assert/strict";
import { rasterize, vary, type Doodle } from "../trainer/raster";
import { DOODLE_SHAPES } from "../trainer/packs";
import { embed } from "../trainer/engine";
import { packPixels } from "../trainer/pack64";
import { packCardRef } from "./liveMatch";
import { emptyLedger } from "./types";
import { saveExample, teachMine } from "./m8l2Activities";
import { askAI, myPictureAI, practicePictureAI, L2_LESSON } from "./m8l3Activities";
import { FOOL_TASK, recordTrick } from "./m8l4Activities";
import { L4_LESSON, L5_LESSON, REF, afterAI, classExample, lessonSetup, likeMyTrick, myTricks, outcomeOf, practiceAfter, recordRun, sayFor, teachMissingKind } from "./m8l5Activities";

const turn180 = (d: Doodle): Doodle => d.map((s) => s.map(([x, y]) => [1 - x, 1 - y] as [number, number]));
const kid = (shape: "circle" | "triangle", seed: number) => vary(shape === "circle" ? DOODLE_SHAPES.CIRCLE : DOODLE_SHAPES.TRIANGLE, seed, DOODLE_SHAPES.KID_HAND);

test("practice path: Lesson 1's turned drawing, then four drawings to pick from", () => {
  const { ai, trick, choices } = lessonSetup(null, null);
  assert.equal(ai.kind, "practice");
  assert.equal(trick.label, "Lesson 1's drawing");
  assert.equal(sayFor(ai, trick), "circle", "before: Circle (wrong)");
  assert.deepEqual(choices.map((c) => c.id), ["l1-turned", "sideways", "circle", "tall-thin"]);
  // a circle is ALWAYS offered (the Before board asks for one): no child can be stuck on "What else should you check?"
  assert.ok(choices.some((c) => c.role === "circle"));
});

test("practice path, after the class example (kind-down-1): got better, stayed wrong, stayed right, stayed right", () => {
  const { ai, choices } = lessonSetup(null, null);
  const after = practiceAfter(classExample());
  const got = choices.map((c) => outcomeOf(c.truth, sayFor(ai, c), sayFor(after, c)));
  assert.deepEqual(got, ["got-better", "stayed-wrong", "stayed-right", "stayed-right"]);
});

test("which example do we add? A (upright) leaves it a Circle; B (the missing kind) makes it Triangle", () => {
  const turned = rasterize(packCardRef(REF.fooled)!.doodle as Doodle);
  const withA = practiceAfter({ px: rasterize(packCardRef(REF.optionA)!.doodle as Doodle), name: "triangle", id: "a" });
  const withB = practiceAfter({ px: rasterize(packCardRef(REF.optionB)!.doodle as Doodle), name: "triangle", id: "b" });
  assert.equal(askAI(withA, turned)!.says, "circle");
  assert.equal(askAI(withB, turned)!.says, "triangle");
  assert.equal(askAI(withB, turned)!.nearestId, "b", "the new example is now its most alike");
});

test("MY picture AI: Lesson 4's trick is 'before'; Teach a NEW one of its kind here; 'after' is a new model; Lesson 2 untouched", () => {
  let l2 = emptyLedger(L2_LESSON);
  (["circle", "circle", "triangle", "triangle"] as const).forEach((n, i) => { const r = saveExample(l2, n, packPixels(rasterize(kid(n, 900 + i)))); assert.ok(r.ok); if (r.ok) l2 = r.ledger; });
  const t = teachMine(l2, 2000); assert.ok(t.ok); if (!t.ok) return;
  const mine = myPictureAI(t.ledger)!;
  // Lesson 4: an upside-down triangle that fooled it
  const trickPx = rasterize(turn180(kid("triangle", 4321)));
  const said = askAI(mine, trickPx)!.says;
  assert.equal(said, "circle", "this upside-down triangle fools my picture AI");
  const l4r = recordTrick(emptyLedger(L4_LESSON), mine, { b64: packPixels(trickPx), shape: "triangle", thought: null, said, taskId: FOOL_TASK }, 3000);
  assert.ok(l4r.ok); if (!l4r.ok) return;
  assert.equal(myTricks(l4r.ledger, mine).length, 1);

  const { ai, trick, choices } = lessonSetup(mine, l4r.ledger);
  assert.equal(ai.kind, "mine"); assert.equal(trick.before, "circle", "before is READ from Lesson 4");
  assert.equal(trick.truth, "triangle", "the trick's own shape");
  assert.ok(choices.some((c) => c.role === "circle" && sayFor(ai, c) === "circle"), "a circle it gets right is offered");

  // Teach ONE new upside-down triangle (never the saved trick)
  const newPx = rasterize(turn180(kid("triangle", 5555)));
  const taught = teachMissingKind(emptyLedger(L5_LESSON), mine, { b64: packPixels(newPx), name: "triangle" }, 4000);
  assert.ok(taught.ok); if (!taught.ok) return;
  const after = afterAI(taught.ledger)!;
  assert.notEqual(after.modelId, mine.modelId, "Teach made a new model");
  assert.equal(after.examples.length, 5);
  assert.equal(sayFor(after, trick), "triangle", "the same tricky drawing, after: Triangle");
  assert.equal(myPictureAI(t.ledger)!.modelId, mine.modelId, "Lesson 2 is not touched");
  assert.equal(myPictureAI(t.ledger)!.examples.length, 4);
  // the picked drawings it got right stay right here
  for (const c of choices.filter((x) => x.role !== "fooled" && sayFor(ai, x) === x.truth)) assert.equal(sayFor(after, c), c.truth, `${c.id} stays right`);
});

test("got worse is real (G6-8 L5 P2-1): teach a small circle, and a small triangle it got right now says Circle", () => {
  const fit = (d: Doodle, share: number): Doodle => {
    const xs = d.flat().map((p) => p[0]), ys = d.flat().map((p) => p[1]);
    const x0 = Math.min(...xs), y0 = Math.min(...ys), s = Math.max(Math.max(...xs) - x0, Math.max(...ys) - y0);
    return d.map((st) => st.map(([x, y]) => [0.5 - share / 2 + ((x - x0) / s) * share, 0.5 - share / 2 + ((y - y0) / s) * share] as [number, number]));
  };
  const p = practicePictureAI();
  const after = practiceAfter({ px: rasterize(fit(packCardRef("doodle-l1-tray/l1tray-circle-1")!.doodle as Doodle, 0.28)), name: "circle", id: "small-circle" });
  const tri = rasterize(fit(packCardRef("doodle-l4-tricks/trick-pointing-left")!.doodle as Doodle, 0.28));
  const f = embed(tri);
  const sim = (a: Float32Array) => a.reduce((s, v, i) => s + v * f[i], 0); // both unit length
  const margin = (ai: typeof p, name: string) => {
    const best = (n: string) => Math.max(...ai.examples.filter((e) => e.name === n).map((e) => sim(e.ex.feat)));
    return best(name) - best(name === "circle" ? "triangle" : "circle");
  };
  assert.equal(askAI(p, tri)!.says, "triangle", "before: right");
  assert.ok(margin(p, "triangle") >= 0.05, `before margin ${margin(p, "triangle").toFixed(3)}`);
  assert.equal(askAI(after, tri)!.says, "circle", "after: wrong (got worse)");
  assert.equal(askAI(after, tri)!.nearestId, "small-circle", "via the new small-circle example");
  assert.ok(margin(after, "circle") >= 0.05, `after margin ${margin(after, "circle").toFixed(3)}`);
});

test("another one like MY tricky drawing (G6-8 L5 P2-2): its kind, from the trick", () => {
  const trick = (shape: "circle" | "triangle", px: Float32Array) => ({ id: "t", label: "My tricky drawing", role: "fooled" as const, truth: shape, px });
  const upside = likeMyTrick(trick("triangle", rasterize(turn180(kid("triangle", 4321)))));
  assert.equal(upside.id, "l1-turned", "an upside-down trick: an upside-down triangle");
  const small = (d: Doodle, k: number): Doodle => d.map((s) => s.map(([x, y]) => [0.5 + (x - 0.5) * k, 0.5 + (y - 0.5) * k] as [number, number]));
  const circ = likeMyTrick(trick("circle", rasterize(small(kid("circle", 77), 0.35))));
  assert.equal(circ.id, "like-circle");
  const xs = circ.doodle.flat().map((p) => p[0]);
  assert.ok(Math.max(...xs) - Math.min(...xs) <= 0.45, "a small circle, like the trick");
});

test("no trick for this model (never fooled, or re-taught): the practice picture AI (contract 4)", () => {
  let l2 = emptyLedger(L2_LESSON);
  (["circle", "circle", "triangle", "triangle"] as const).forEach((n, i) => { const r = saveExample(l2, n, packPixels(rasterize(kid(n, 700 + i)))); if (r.ok) l2 = r.ledger; });
  const t = teachMine(l2, 2000); assert.ok(t.ok); if (!t.ok) return;
  assert.equal(lessonSetup(myPictureAI(t.ledger), emptyLedger(L4_LESSON)).ai.kind, "practice");
});

test("teachMissingKind and recordRun refuse the practice picture AI (it is not the child's)", () => {
  const p = practicePictureAI();
  assert.equal(teachMissingKind(emptyLedger(L5_LESSON), p, { b64: "x", name: "triangle" }).ok, false);
  assert.equal(recordRun(emptyLedger(L5_LESSON), p, { b64: "x", truth: "triangle", said: "circle", when: "before" }).ok, false);
});
