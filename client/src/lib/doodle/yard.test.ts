/**
 * Teach the Machine, the Sorting Yard (lib/doodle/yard.ts): every win and bug in the contract's Lesson 3 row
 * (docs/ai-studio/g1-2/ttm-coding-yard.md), on the REAL picture AI engine.
 *   - 🔁 repeat 3 { ask, put }: all 3 sorted, the tray empty, every row the one the engine said: a win;
 *   - repeat 2: "One drawing is still in the tray. Change repeat to 3.", the left card ringed;
 *   - no loop (6 blocks): the scene is a win; the loop is judged by the existing forcing, not here;
 *   - put before ask, ask twice, repeat 4, nothing asked, an ask with no put: each named, and the run stops there;
 *   - the tray is the child's own fair tests on their own AI; on another device, the practice AI and L3's drawings.
 * Run: `cd api && node --import tsx --test ../client/src/lib/doodle/yard.test.ts`.
 */
import { test } from "node:test";
import assert from "node:assert/strict";
import { rasterize, vary } from "../trainer/raster";
import { DOODLE_SHAPES } from "../trainer/packs";
import { packPixels } from "../trainer/pack64";
import { emptyLedger, type DoodleLedger } from "./types";
import { saveExample, teachMine } from "./m8l2Activities";
import { askAI, myPictureAI, practicePictureAI, recordMyTest, L2_LESSON, type Shape } from "./m8l3Activities";
import { L3_LESSON } from "./m8l4Activities";
import { YARD_PILL, YARD_TRAY_SIZE, YardRun, judgeYard, yardKit, yardLines, type YardEvent } from "./yard";

const { CIRCLE, TRIANGLE, KID_HAND } = DOODLE_SHAPES;
const draw = (shape: Shape, seed: number) => vary(shape === "circle" ? CIRCLE : TRIANGLE, seed, KID_HAND);

/** A Lesson 2 ledger as the maker board leaves it: four checked examples, then Teach. */
function lesson2(): DoodleLedger {
  let l = emptyLedger(L2_LESSON);
  (["circle", "circle", "triangle", "triangle"] as const).forEach((n, i) => { const r = saveExample(l, n, packPixels(rasterize(draw(n, 900 + i))), 1000 + i); assert.ok(r.ok); if (r.ok) l = r.ledger; });
  const t = teachMine(l, 2000); assert.ok(t.ok);
  return t.ok ? t.ledger : l;
}

/** A Lesson 3 ledger with the child's two fair tests of their own AI (what the Test my picture AI board saves). */
function lesson3(l2: DoodleLedger): DoodleLedger {
  const ai = myPictureAI(l2)!;
  let l = emptyLedger(L3_LESSON);
  ([["circle", 4242], ["triangle", 5151]] as const).forEach(([shape, seed], i) => {
    const px = rasterize(draw(shape, seed));
    const r = recordMyTest(l, ai, { b64: packPixels(px), thought: shape, said: askAI(ai, px)!.says, check: "fits" }, 3000 + i);
    assert.ok(r.ok); if (r.ok) l = r.ledger;
  });
  return l;
}

const mineKit = () => { const l2 = lesson2(); return yardKit("l3-my-tests", l2, lesson3(l2)); };
const practiceKit = () => yardKit("l3-my-tests", null, null);

/** Run a program the way the stage's calls arrive: each "a"/"p" is one 🤖 ask / 🧺 put block that ran. */
function runProgram(kit: ReturnType<typeof mineKit>, calls: string): { run: YardRun; events: YardEvent[] } {
  const run = new YardRun(kit.ai, kit.tray);
  const events = [...calls].map((c) => (c === "a" ? run.ask() : run.put()));
  return { run, events };
}
const repeat = (n: number, body: string) => body.repeat(n);

test("the tray: the child's own two tests on their own AI, topped up to three (L3's soft triangle)", () => {
  const kit = mineKit();
  assert.equal(kit.ai.kind, "mine");
  assert.equal(kit.tray.length, YARD_TRAY_SIZE);
  assert.deepEqual(kit.tray.map((t) => t.label), ["my test drawing", "my test drawing", "a test drawing"]);
  assert.ok(kit.tray.slice(0, 2).every((t) => !t.doodle), "their own drawings are pixels (PixelThumb)");
  assert.ok(kit.tray[2].doodle, "the top-up is a board drawing (Drawing)");
});

test("no picture AI on this device: the practice AI and Lesson 3's drawings, 3 of them", () => {
  const kit = practiceKit();
  assert.equal(kit.ai.kind, "practice");
  assert.equal(kit.tray.length, YARD_TRAY_SIZE);
  assert.ok(kit.tray.every((t) => !!t.doodle));
  assert.deepEqual(new Set(kit.tray.map((t) => t.id)).size, YARD_TRAY_SIZE, "three different drawings");
});

for (const [name, make] of [["my picture AI", mineKit], ["the practice AI", practiceKit]] as const) {
  test(`WIN (${name}): repeat 3 { ask, put }: 3 sorted, the tray empty, each drawing in the row the real engine said`, () => {
    const kit = make();
    const { run, events } = runProgram(kit, repeat(3, "ap"));
    assert.equal(run.bug, null);
    assert.equal(run.tray.length, 0);
    assert.equal(run.tv, null);
    assert.equal(run.sorted, 3);
    assert.deepEqual(judgeYard(run, { hasLoop: true }), { win: true });
    // the truth: each row holds exactly the drawings the engine answered with that shape
    for (const e of events) {
      if (e.kind !== "put") continue;
      assert.equal(askAI(kit.ai, e.item.px)!.says, e.row, "the row is the engine's answer");
      assert.ok(run.rows[e.row].includes(e.item));
    }
    assert.equal(run.answers.length, 3);
  });
}

test("BUG repeat 2: one drawing is still in the tray. Change repeat to 3. (the left card is ringed)", () => {
  const { run } = runProgram(mineKit(), repeat(2, "ap"));
  assert.equal(run.tray.length, 1);
  const v = judgeYard(run, { hasLoop: true });
  assert.deepEqual(v, { win: false, pill: "One drawing is still in the tray. Change repeat to 3.", ring: "tray" });
  assert.equal(v.win ? "" : v.pill, YARD_PILL.oneLeft);
});

test("BUG repeat 1: two drawings are still in the tray", () => {
  const { run } = runProgram(mineKit(), "ap");
  assert.deepEqual(judgeYard(run, { hasLoop: true }), { win: false, pill: "2 drawings are still in the tray. Change repeat to 3.", ring: "tray" });
});

test("no loop, all three asked and put by hand: the SCENE wins (the existing forcing asks for 🔁 repeat)", () => {
  const { run } = runProgram(mineKit(), "apapap");
  assert.deepEqual(judgeYard(run, { hasLoop: false }), { win: true });
});

test("no loop and short: the pill names the loop, not 'change repeat to 3' (there is no repeat)", () => {
  const { run } = runProgram(mineKit(), "ap");
  const v = judgeYard(run, { hasLoop: false });
  assert.equal(v.win, false);
  assert.equal(v.win ? "" : v.pill, YARD_PILL.leftNoLoop);
});

test("BUG put before ask: 'Ask first, then put it in its row.' and the run stops there", () => {
  const { run, events } = runProgram(mineKit(), "pap");
  assert.deepEqual(events[0], { kind: "bug", bug: "putFirst" });
  assert.deepEqual(events.slice(1), [{ kind: "idle" }, { kind: "idle" }], "the rest of the program does nothing");
  assert.equal(run.asks, 0);
  assert.deepEqual(judgeYard(run, { hasLoop: true }), { win: false, pill: "Ask first, then put it in its row.", ring: "tvFrame" });
});

test("BUG ask twice without a put: the first drawing is ringed in the TV", () => {
  const { run, events } = runProgram(mineKit(), "aap");
  assert.deepEqual(events[1], { kind: "bug", bug: "tvFull" });
  assert.equal(run.tv!.item, run.answers[0].item, "the first drawing is still in the TV");
  assert.equal(run.tray.length, 2);
  assert.deepEqual(judgeYard(run, { hasLoop: true }), { win: false, pill: YARD_PILL.tvFull, ring: "tv" });
});

test("BUG repeat 4: the tray runs out", () => {
  const { run } = runProgram(mineKit(), repeat(4, "ap"));
  assert.equal(run.sorted, 3);
  assert.equal(run.bug, "trayEmpty");
  assert.deepEqual(judgeYard(run, { hasLoop: true }), { win: false, pill: "The tray is empty. Change repeat to 3.", ring: "tvFrame" });
  assert.equal(judgeYard(run, { hasLoop: false }).win, false);
});

test("BUG an ask with no put at the end: the drawing is stuck in the TV", () => {
  const { run } = runProgram(mineKit(), "apapa");
  assert.equal(run.tv !== null, true);
  assert.deepEqual(judgeYard(run, { hasLoop: true }), { win: false, pill: YARD_PILL.stuck, ring: "tv" });
});

test("BUG nothing asked: names the loop and the blocks", () => {
  const { run } = runProgram(mineKit(), "");
  assert.deepEqual(judgeYard(run, { hasLoop: false }), { win: false, pill: YARD_PILL.nothing, ring: "tray" });
});

test("a win cannot be reached by a program that did not make the calls: no asks, no win", () => {
  for (const calls of ["", "p", "pp", "ppp", "a", "aa", "apap"]) {
    const { run } = runProgram(mineKit(), calls);
    assert.equal(judgeYard(run, { hasLoop: true }).win, false, `"${calls}" must not win`);
  }
});

test("the teacher's record: plain English, the answers in order", () => {
  const kit = mineKit();
  const { run } = runProgram(kit, repeat(3, "ap"));
  const lines = yardLines(run, { practice: false, hasLoop: true, won: true });
  assert.equal(lines[0], "Ran their sorting program on their own picture AI");
  assert.match(lines[1], /^Asked 3 times \(Drawing 1: (Circle|Triangle), Drawing 2: (Circle|Triangle), Drawing 3: (Circle|Triangle)\)$/);
  assert.equal(lines[2], "Sorted 3 of 3 drawings into rows");
  assert.equal(lines[3], "Used 🔁 repeat");
  assert.ok(!lines.join(" ").includes("—"), "no em dashes");
  const practiceRun = runProgram(practiceKit(), repeat(2, "ap")).run;
  const l2 = yardLines(practiceRun, { practice: true, hasLoop: true, won: false });
  assert.equal(l2[0], "Ran their sorting program on the practice picture AI");
  assert.equal(l2[2], "Sorted 2 of 3 drawings into rows");
  assert.equal(practicePictureAI().kind, "practice");
});
