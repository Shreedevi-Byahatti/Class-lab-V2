/**
 * Teach the Machine Lesson 2 activities (components/concepts/DoodleM8L2Activities):
 *   - the deck's check cards are what the words say (one wrong name each, in the slot the deck names);
 *   - the maker board's ledger moves make a REAL picture AI: four checked examples, Teach,
 *     and the model it makes names fresh drawings from those examples.
 * Run: `cd api && node --import tsx --test ../client/src/lib/doodle/m8l2Activities.test.ts`.
 */
import { test } from "node:test";
import assert from "node:assert/strict";
import { classify, makeExample } from "../trainer/engine";
import { rasterize, vary } from "../trainer/raster";
import { DOODLE_SHAPES } from "../trainer/packs";
import { packPixels, unpackPixels } from "../trainer/pack64";
import { emptyLedger } from "./types";
import { CHECK_AGREE, READY_CHECK, demoSays, mineSays, stickerSays, countOf, examplesDone, myExamples, saveExample, takeOut, taughtNow, teachMine, truthOf, type Shape } from "./m8l2Activities";

const { CIRCLE, TRIANGLE, KID_HAND } = DOODLE_SHAPES;
const b64 = (shape: Shape, seed: number) => packPixels(rasterize(vary(shape === "circle" ? CIRCLE : TRIANGLE, seed, KID_HAND)));

test("check-agree: only card 3 (a circle named Triangle) does not fit; cards 3 and 4 are the same drawing", () => {
  const wrong = CHECK_AGREE.filter((c) => truthOf(c.ref) !== c.named).map((c) => c.id);
  assert.deepEqual(wrong, ["agree-3"]);
  assert.equal(CHECK_AGREE[2].ref, CHECK_AGREE[3].ref);
  assert.equal(truthOf(CHECK_AGREE[1].ref), "circle");
});

test("wrong-name demo: Triangle, then Circle with the wrong example, then Triangle once fixed", () => {
  assert.deepEqual((["before", "wrong", "fixed"] as const).map(demoSays), ["triangle", "circle", "triangle"]);
});

test("sticker board: Triangle with the right stickers, Circle once the triangle card says Circle, and the triangle card is clearly the nearest", () => {
  const right = stickerSays("triangle"), wrong = stickerSays("circle");
  assert.ok(right && wrong, "the three sticker-board drawings exist");
  assert.equal(right.says, "triangle");
  assert.equal(wrong.says, "circle");
  assert.ok(right.gap >= 0.08, `the new triangle is clearly nearer the triangle card (gap ${right.gap.toFixed(3)})`);
});

test("ready-check: only the triangle named Circle (the middle card of three) does not fit", () => {
  const wrong = READY_CHECK.filter((c) => truthOf(c.ref) !== c.named).map((c) => c.id);
  assert.deepEqual(wrong, ["ready-3"]);
  // the wrong one is LAST: the first ones fit, so stopping early misses it (slide 1's mistake)
  assert.equal(READY_CHECK[READY_CHECK.length - 1].id, "ready-3");
  assert.equal(truthOf(READY_CHECK[READY_CHECK.length - 1].ref), "triangle");
});

test("maker: two examples per name, a full tray refuses, Teach waits for both trays", () => {
  let l = emptyLedger("doodle-l2-make-examples");
  for (const [n, s] of [["circle", 1], ["circle", 2]] as const) { const r = saveExample(l, n, b64(n, s)); assert.ok(r.ok); l = r.ledger; }
  assert.equal(saveExample(l, "circle", b64("circle", 3)).ok, false);
  assert.equal(teachMine(l).ok, false);
  for (const [n, s] of [["triangle", 4], ["triangle", 5]] as const) { const r = saveExample(l, n, b64(n, s)); assert.ok(r.ok); l = r.ledger; }
  assert.ok(examplesDone(l));
  assert.equal(taughtNow(l), false);
});

test("Teach board: before Teach it has no answer for the triangle; after Teach it answers from the four (Triangle)", () => {
  let l = emptyLedger("doodle-l2-make-examples");
  for (const [n, s] of [["circle", 21], ["triangle", 22], ["circle", 23], ["triangle", 24]] as const) l = (saveExample(l, n, b64(n, s)) as { ledger: typeof l }).ledger;
  assert.equal(mineSays(l), null);
  const t = teachMine(l);
  assert.ok(t.ok);
  assert.equal(mineSays(t.ledger), "triangle");
});

test("Teach makes the child's own model from exactly these four examples, and it names fresh drawings", () => {
  let l = emptyLedger("doodle-l2-make-examples");
  for (const [n, s] of [["circle", 11], ["triangle", 12], ["circle", 13], ["triangle", 14]] as const) l = (saveExample(l, n, b64(n, s)) as { ledger: typeof l }).ledger;
  const t = teachMine(l);
  assert.ok(t.ok);
  l = t.ledger;
  assert.ok(taughtNow(l));
  const model = l.modelVersions.at(-1)!;
  assert.equal(model.source, "child");
  assert.equal(model.k, 1);
  const data = l.datasetVersions.find((d) => d.id === model.datasetId)!;
  assert.deepEqual([...data.cardIds].sort(), myExamples(l).map((c) => c.id).sort());
  // Teach twice on the same examples is the same model, not a new one
  assert.equal((teachMine(l) as { modelId: string }).modelId, model.id);
  const ex = myExamples(l).map((c) => makeExample(c.id, c.intendedClassId!, unpackPixels(c.b64!), "draw"));
  assert.equal(classify(ex, ["circle", "triangle"], rasterize(vary(CIRCLE, 901, KID_HAND)), 1)?.classId, "circle");
  assert.equal(classify(ex, ["circle", "triangle"], rasterize(vary(TRIANGLE, 902, KID_HAND)), 1)?.classId, "triangle");
});

test("taking an example out before Teach frees its slot", () => {
  let l = emptyLedger("doodle-l2-make-examples");
  const r = saveExample(l, "circle", b64("circle", 21)); assert.ok(r.ok); l = r.ledger;
  const out = takeOut(l, r.id); assert.ok(out.ok); l = out.ledger;
  assert.equal(countOf(l, "circle"), 0);
});
