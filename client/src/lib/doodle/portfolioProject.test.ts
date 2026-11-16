/**
 * Teach the Machine's portfolio card: each of the four parts fills only from
 * real saved work, and a child on the practice picture AI is not shown work
 * they never saved.
 * Run: `cd api && node --import tsx --test ../client/src/lib/doodle/portfolioProject.test.ts`.
 */
import { test } from "node:test";
import assert from "node:assert/strict";
import { rasterize, vary } from "../trainer/raster";
import { DOODLE_SHAPES } from "../trainer/packs";
import { packPixels } from "../trainer/pack64";
import { emptyLedger, type DoodleLedger } from "./types";
import { saveExample, teachMine, type Shape } from "./m8l2Activities";
import { myPictureAI, recordMyTest } from "./m8l3Activities";
import { recordTrick } from "./m8l4Activities";
import { asLedger, ttmPortfolio, TTM_LESSONS } from "./portfolioProject";

const [L1, L2, L3, L4, L5] = TTM_LESSONS;
const { CIRCLE, TRIANGLE, KID_HAND } = DOODLE_SHAPES;
const b64 = (shape: Shape, seed: number) => packPixels(rasterize(vary(shape === "circle" ? CIRCLE : TRIANGLE, seed, KID_HAND)));

function lesson2(): DoodleLedger {
  let l = emptyLedger(L2);
  (["circle", "circle", "triangle", "triangle"] as Shape[]).forEach((n, i) => { const r = saveExample(l, n, b64(n, 900 + i), 1000 + i); assert.ok(r.ok); l = r.ledger; });
  const t = teachMine(l, 2000); assert.ok(t.ok);
  return t.ledger;
}

const done = (keys: string[], p: ReturnType<typeof ttmPortfolio>) => assert.deepEqual(p!.parts.filter((x) => x.done).map((x) => x.key), keys);

test("no Teach the Machine lesson started → no card", () => {
  assert.equal(ttmPortfolio({}), null);
  assert.equal(ttmPortfolio({ "robo-junior": { ledger: null, done: true } }), null);
});

test("only Lesson 1 done → the card shows, nothing filled, next is Lesson 2", () => {
  const p = ttmPortfolio({ [L1]: { ledger: null, done: true } })!;
  assert.equal(p.partsDone, 0);
  assert.equal(p.mine, null);
  assert.equal(p.nextLesson, L2);
});

test("my examples fill only after Teach in Lesson 2", () => {
  let untaught = emptyLedger(L2);
  const r = saveExample(untaught, "circle", b64("circle", 1), 1); assert.ok(r.ok); untaught = r.ledger;
  done([], ttmPortfolio({ [L2]: { ledger: untaught, done: false } }));
  const p = ttmPortfolio({ [L2]: { ledger: lesson2(), done: true } })!;
  done(["examples"], p);
  assert.equal(p.mine?.examples.length, 4);
});

test("one real result needs a checked answer, not 'not sure'", () => {
  const l2 = lesson2();
  const ai = myPictureAI(l2)!;
  const unsure = recordMyTest(emptyLedger(L3), ai, { b64: b64("circle", 50), thought: null, said: "circle", check: "unsure" }, 3000);
  assert.ok(unsure.ok);
  done(["examples"], ttmPortfolio({ [L2]: { ledger: l2, done: true }, [L3]: { ledger: unsure.ledger, done: false } }));
  const fits = recordMyTest(emptyLedger(L3), ai, { b64: b64("circle", 50), thought: "circle", said: "circle", check: "fits" }, 3000);
  assert.ok(fits.ok);
  done(["examples", "answers", "result"], ttmPortfolio({ [L2]: { ledger: l2, done: true }, [L3]: { ledger: fits.ledger, done: true } }));
});

test("what still tricks it: a drawing that fooled it, or Lesson 4 finished", () => {
  const l2 = lesson2();
  const ai = myPictureAI(l2)!;
  const fool = recordTrick(emptyLedger(L4), ai, { b64: b64("triangle", 7), shape: "triangle", thought: null, said: "circle" }, 4000);
  assert.ok(fool.ok);
  assert.ok(fool.ok && fool.fooled);
  done(["examples", "tricks"], ttmPortfolio({ [L2]: { ledger: l2, done: true }, [L4]: { ledger: fool.ledger, done: false } }));
  done(["tricks"], ttmPortfolio({ [L4]: { ledger: null, done: true } }));
});

test("practice picture AI child: lessons done still fill, my examples stay empty", () => {
  const p = ttmPortfolio(Object.fromEntries(TTM_LESSONS.map((id) => [id, { ledger: null, done: true }])))!;
  done(["answers", "tricks"], p);
  assert.equal(p.mine, null);
  assert.equal(p.nextLesson, L5);
});

test("a malformed saved ledger is ignored, not trusted", () => {
  assert.equal(asLedger({ cards: "x" }), null);
  assert.equal(asLedger(null), null);
  assert.ok(asLedger(emptyLedger(L2)));
});
