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
import { CHECK_DRAWINGS } from "./m8l1Activities";
import { askAI, myPictureAI, practicePictureAI, recordMyTest, L2_LESSON, type Shape } from "./m8l3Activities";
import { FOOL_TASK, L3_LESSON, L4_LESSON, recordTrick } from "./m8l4Activities";
import { L5_LESSON, REF, teachMissingKind } from "./m8l5Activities";
import { packCardRef } from "./liveMatch";
import { YARD_PILL, YARD_PILL_L1, YARD_PILL_L4, YARD_PILL_L5, YARD_TRAY_SIZE, YardRun, YardTestRun, judgeYard as judgeYardFull, judgeYardTest as judgeYardTestFull, playPass, teachChange, yardKit, yardLines, yardTestLines, yardWinLine, type YardEvent } from "./yard";

/** the pill and ring checks below predate the hint's `point` (where it shows in BlockLab); the point has its own tests at the end */
const noPoint = <V extends object>(v: V): V => { const { point: _p, ...rest } = v as V & { point?: unknown }; void _p; return rest as V; };
const judgeYard = (...a: Parameters<typeof judgeYardFull>) => noPoint(judgeYardFull(...a));
const judgeYardTest = (...a: Parameters<typeof judgeYardTestFull>) => noPoint(judgeYardTestFull(...a));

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

/* ── Lesson 1 (the child's first BlockLab: sequence only, no repeat block) ── */
const l1Kit = () => yardKit("l1-three", null, null);
const L1 = { hasLoop: false, lesson: 1 } as const;

test("L1 tray: the three drawings the child just checked (L1's check-answers board), on the practice AI", () => {
  const kit = l1Kit();
  assert.equal(kit.ai.kind, "practice");
  assert.deepEqual(kit.tray.map((t) => t.id), CHECK_DRAWINGS.map((d) => d.id));
  assert.ok(kit.tray.every((t) => !!t.doodle));
});

test("L1 WIN: ask, put, ask, put, ask, put: all 3 sorted, each put after its ask; the rows are the engine's answers", () => {
  const kit = l1Kit();
  const { run, events } = runProgram(kit, "apapap");
  assert.deepEqual(judgeYard(run, L1), { win: true });
  for (const e of events) if (e.kind === "put") assert.equal(askAI(kit.ai, e.item.px)!.says, e.row);
  // the sideways triangle is the board's wrong answer: it really lands in the Circle row
  assert.ok(run.rows.circle.some((i) => i.id === "check-sideways"));
});

test("L1 BUG put before ask: 'Ask first, then put it in its row.' (the TV is ringed)", () => {
  const { run } = runProgram(l1Kit(), "papapa");
  assert.deepEqual(judgeYard(run, L1), { win: false, pill: "Ask first, then put it in its row.", ring: "tvFrame" });
  assert.equal(YARD_PILL_L1.putFirst, "Ask first, then put it in its row.");
});

test("L1 BUG fewer than 3 pairs: the pill counts what is left (a tray card is ringed)", () => {
  for (const [calls, pill] of [["ap", "2 drawings are still in the tray. Add more blocks."], ["apap", "One drawing is still in the tray. Add more blocks."]]) {
    const { run } = runProgram(l1Kit(), calls);
    assert.deepEqual(judgeYard(run, L1), { win: false, pill, ring: "tray" });
  }
});

test("L1 other mistakes are named too: ask twice, ask without put, nothing, a fourth pair", () => {
  assert.equal(judgeYard(runProgram(l1Kit(), "aap").run, L1).win, false);
  assert.deepEqual(judgeYard(runProgram(l1Kit(), "apapa").run, L1), { win: false, pill: YARD_PILL_L1.stuck, ring: "tv" });
  assert.deepEqual(judgeYard(runProgram(l1Kit(), "").run, L1), { win: false, pill: YARD_PILL_L1.nothing, ring: "tray" });
  assert.deepEqual(judgeYard(runProgram(l1Kit(), "apapapap").run, L1), { win: false, pill: YARD_PILL_L1.trayEmpty, ring: "tvFrame" });
  for (const calls of ["", "p", "a", "aa", "apap"]) assert.equal(judgeYard(runProgram(l1Kit(), calls).run, L1).win, false, calls);
});

/* ── Lesson 4: the ! pocket and "when it's fooled" ── */
const L4 = { hasLoop: true, lesson: 4 } as const;
/** the program the engine runs for 🔁 repeat 3 { 🤖 ask, 🧺 put } + 😮 when it's fooled { ❗ keep }: the event fires right after an ask */
function runL4(kit: ReturnType<typeof l4Fallback>, o: { keepUnderFlag?: boolean; noEvent?: boolean; repeat?: number }) {
  const run = new YardRun(kit.ai, kit.tray);
  for (let i = 0; i < (o.repeat ?? 3); i++) {
    const a = run.ask();
    if (o.keepUnderFlag) { run.keep(); continue; }
    if (a.kind === "ask" && a.fooled && !o.noEvent) run.keep();
    run.put();
  }
  return run;
}
const l4Fallback = () => yardKit("l4-my-tricks", null, null);
function l4Mine() {
  const l2 = lesson2();
  const ai = myPictureAI(l2)!;
  const turned = packCardRef(REF.fooled)!.doodle;
  const px = rasterize(turned);
  assert.equal(askAI(ai, px)!.says, "circle", "the turned triangle fools my picture AI");
  const r = recordTrick(emptyLedger(L4_LESSON), ai, { b64: packPixels(px), shape: "triangle", thought: "triangle", said: "circle", taskId: FOOL_TASK }, 4000);
  assert.ok(r.ok);
  return { l2, l4: r.ok ? r.ledger : emptyLedger(L4_LESSON) };
}

test("L4 tray (practice): a right circle, Lesson 1's turned triangle (fooled), a right triangle", () => {
  const kit = l4Fallback();
  assert.equal(kit.ai.kind, "practice");
  assert.deepEqual(kit.tray.map((t) => [t.truth, askAI(kit.ai, t.px)!.says]), [["circle", "circle"], ["triangle", "circle"], ["triangle", "triangle"]]);
});

test("L4 tray (mine): the child's own tricky drawing, with what they drew as the truth, mixed with right ones", () => {
  const { l2, l4 } = l4Mine();
  const kit = yardKit("l4-my-tricks", l2, null, { l4 });
  assert.equal(kit.ai.kind, "mine");
  assert.equal(kit.tray.length, 3);
  const fooled = kit.tray.filter((t) => askAI(kit.ai, t.px)!.says !== t.truth);
  assert.equal(fooled.length, 1);
  assert.equal(fooled[0].label, "my tricky drawing");
  assert.equal(fooled[0].truth, "triangle");
});

test("L4 WIN: ask, put, and 😮 when it's fooled -> ❗ keep: the fooled one in the pocket, the right ones in their rows", () => {
  for (const kit of [l4Fallback(), (() => { const m = l4Mine(); return yardKit("l4-my-tricks", m.l2, null, { l4: m.l4 }); })()]) {
    const run = runL4(kit, {});
    assert.deepEqual(judgeYard(run, L4), { win: true });
    assert.equal(run.pocket.length, 1);
    assert.equal(run.sorted, 2);
    assert.ok(run.pocket.every((p) => askAI(kit.ai, p.px)!.says !== p.truth), "only a fooled drawing is in the pocket");
  }
});

test("L4 BUG keep under the flag: a right one went in the pocket (the card in the pocket is ringed)", () => {
  const kit = l4Fallback();
  const run = runL4(kit, { keepUnderFlag: true });
  assert.equal(run.bug, "keepRight");
  assert.equal(run.pocket.length, 1);
  assert.deepEqual(judgeYard(run, L4), { win: false, pill: "A right one went in the pocket. Put ❗ under 😮 when it's fooled.", ring: "cards", ringIds: [run.pocket[0].id] });
});

test("L4 BUG no event: the fooled drawing sits in a row: 'A fooled drawing is not in the pocket.' (its card is ringed)", () => {
  const run = runL4(l4Fallback(), { noEvent: true });
  const v = judgeYard(run, L4);
  assert.equal(v.win, false);
  assert.equal(v.win ? "" : v.pill, YARD_PILL_L4.fooledInRow);
  assert.deepEqual(v.win ? [] : v.ringIds, run.fooledInRows.map((i) => i.id));
});

test("L4 BUG the 😮 hat is on the canvas but empty: the pill says to fill it, never 'Add 😮' (played 17 Nov)", () => {
  // an empty hat never fires a keep, so the run is the same as no event; only what the canvas holds differs
  const run = runL4(l4Fallback(), { noEvent: true });
  const empty = judgeYard(run, { ...L4, fooledHat: "empty" });
  assert.equal(empty.win ? "" : empty.pill, YARD_PILL_L4.fooledEmpty);
  assert.doesNotMatch(empty.win ? "" : empty.pill, /^Add|Add 😮/);
  assert.deepEqual(empty.win ? [] : empty.ringIds, run.fooledInRows.map((i) => i.id));
  const noKeep = judgeYard(run, { ...L4, fooledHat: "noKeep" });
  assert.equal(noKeep.win ? "" : noKeep.pill, YARD_PILL_L4.fooledNoKeep);
  // no hat on the canvas (or not told): the old pill, which is right then
  assert.equal((judgeYard(run, { ...L4, fooledHat: "none" }) as { pill: string }).pill, YARD_PILL_L4.fooledInRow);
  assert.equal((judgeYard(run, L4) as { pill: string }).pill, YARD_PILL_L4.fooledInRow);
});

test("L4 BUG keep with nothing in the TV (after a put), repeat 2, and a program with no keep", () => {
  const kit = l4Fallback();
  const r1 = new YardRun(kit.ai, kit.tray); r1.ask(); r1.put(); r1.keep();
  assert.equal(r1.bug, "keepEmpty");
  assert.equal(judgeYard(r1, L4).win, false);
  assert.deepEqual(judgeYard(runL4(kit, { repeat: 2 }), L4), { win: false, pill: YARD_PILL.oneLeft, ring: "tray" });
});

test("L4 put after a keep is no bug (the drawing already left the TV); put with nothing asked still is", () => {
  const kit = l4Fallback();
  const run = new YardRun(kit.ai, kit.tray);
  run.ask(); run.put(); // the right circle
  const a = run.ask(); assert.equal(a.kind === "ask" && a.fooled, true);
  assert.equal(run.keep().kind, "keep");
  assert.equal(run.put().kind, "skip");
  assert.equal(run.bug, null);
  assert.equal(run.put().kind, "bug", "a second put with nothing there is the bug");
});

test("L4 teacher record: what went in the pocket", () => {
  const run = runL4(l4Fallback(), {});
  const lines = yardLines(run, { practice: true, hasLoop: true, won: true, lesson: 4 });
  assert.ok(lines.includes("Put 1 drawing in the ! pocket (Drawing 2)"));
  assert.ok(lines.includes("Every fooled drawing is in the pocket, and no right one"));
});

/* ── Lesson 5: 🧪 test my drawings, 📚 Teach, 🧪 test my drawings again ── */
const l5Kit = () => yardKit("l5-before-after", null, null);
function runL5(kit: ReturnType<typeof l5Kit>, program: ("test" | "teach")[]) {
  const t = new YardTestRun(kit.ai, kit.after!, kit.tray);
  for (const step of program) {
    if (step === "teach") { t.teach(); continue; }
    const e = t.test();
    if (e.kind === "pass") playPass(e.run);
  }
  return t;
}

test("L5 kit: the L5 drawings on the AI before Teach, and the AI after (one more example, 📚 6 to 7 on the practice AI)", () => {
  const kit = l5Kit();
  assert.equal(kit.tray.length, 3);
  assert.equal(kit.after!.examples.length, kit.ai.examples.length + 1);
  assert.ok(kit.tray.every((t) => t.truth));
});

test("L5 WIN: test, Teach, test: BEFORE and AFTER are real answers of the AI before and after (one got better, one did not)", () => {
  const kit = l5Kit();
  const t = runL5(kit, ["test", "teach", "test"]);
  assert.deepEqual(judgeYardTest(t), { win: true });
  const b = t.results("before"), a = t.results("after");
  assert.deepEqual(b.map((r) => r.says), kit.tray.map((i) => askAI(kit.ai, i.px)!.says));
  assert.deepEqual(a.map((r) => r.says), kit.tray.map((i) => askAI(kit.after!, i.px)!.says));
  assert.deepEqual(b.map((r) => r.right), [false, false, true]);
  assert.deepEqual(a.map((r) => r.right), [true, false, true], "the turned triangle got better; the sideways one did not");
});

test("L5 BUG Teach first: 'Test first, so you can see what changed.' and the run stops", () => {
  const t = runL5(l5Kit(), ["teach", "test", "teach", "test"]);
  assert.equal(t.bug, "teachFirst");
  assert.equal(t.passes.length, 0, "the tests after the bug do nothing");
  assert.deepEqual(judgeYardTest(t), { win: false, pill: "Test first, so you can see what changed.", ring: "teach" });
});

test("L5 BUG one test only: test, Teach -> 'Test them again after Teach.'", () => {
  assert.deepEqual(judgeYardTest(runL5(l5Kit(), ["test", "teach"])), { win: false, pill: "Test them again after Teach.", ring: "teach" });
});

test("L5 other orders are named, and none wins: nothing, test, test, test + test, teach after", () => {
  assert.equal(judgeYardTest(runL5(l5Kit(), [])).win, false);
  assert.deepEqual(judgeYardTest(runL5(l5Kit(), ["test"])), { win: false, pill: YARD_PILL_L5.oneTestNoTeach, ring: "teach" });
  assert.deepEqual(judgeYardTest(runL5(l5Kit(), ["test", "test"])), { win: false, pill: YARD_PILL_L5.twoTestsNoTeach, ring: "teach" });
  assert.equal(judgeYardTest(runL5(l5Kit(), ["test", "test", "teach"])).win, false, "order is the lesson: Teach must sit between the tests");
  assert.equal(judgeYardTest(runL5(l5Kit(), ["teach"])).win, false);
});

test("L5 teacher record: the order of the blocks and right-before / right-after", () => {
  const t = runL5(l5Kit(), ["test", "teach", "test"]);
  const lines = yardTestLines(t, { practice: true, won: true });
  assert.equal(lines[1], "Block order: test, Teach, test");
  assert.match(lines[2], /^Before Teach: right on 1 of 3/);
  assert.match(lines[3], /^After Teach: right on 2 of 3/);
});

test("L5 mine: the child's own AI and the AI after their Teach, from their ledgers", () => {
  const { l2, l4 } = l4Mine();
  const mineAI = myPictureAI(l2)!;
  const px = rasterize(packCardRef(REF.optionB)!.doodle);
  const taught = teachMissingKind(emptyLedger(L5_LESSON), mineAI, { b64: packPixels(px), name: "triangle" }, 5000);
  assert.ok(taught.ok);
  if (!taught.ok) return;
  const kit = yardKit("l5-before-after", l2, null, { l4, l5: taught.ledger });
  assert.equal(kit.ai.kind, "mine");
  assert.equal(kit.after!.kind, "mine");
  assert.equal(kit.after!.examples.length, kit.ai.examples.length + 1);
  assert.equal(kit.tray[0].label, "My tricky drawing");
  const t = runL5(kit, ["test", "teach", "test"]);
  assert.deepEqual(judgeYardTest(t), { win: true });
  assert.equal(t.results("before")[0].right, false, "my tricky drawing fooled it before");
  assert.equal(t.results("after")[0].right, true, "and the AI after my Teach gets it right");
});

test("L1 teacher record: no repeat line (there is no loop in Lesson 1)", () => {
  const { run } = runProgram(l1Kit(), "apapap");
  const lines = yardLines(run, { practice: true, hasLoop: false, won: true, lesson: 1 });
  assert.ok(!lines.some((l) => l.includes("repeat")));
  assert.equal(lines[0], "Ran their sorting program on the practice picture AI");
});

/* ── where each hint points in BlockLab, and the line a win shows (Suneet, 17 Nov) ── */
const pointOf = (v: { win: boolean; point?: unknown }) => (v.win ? undefined : v.point);

test("POINT L1: nothing -> the 🤖 ask in the palette; put first -> the block that was running; stuck -> the 🧺 put in the palette", () => {
  assert.deepEqual(pointOf(judgeYardFull(runProgram(l1Kit(), "").run, L1)), { block: "yard_ask", where: "palette" });
  assert.deepEqual(pointOf(judgeYardFull(runProgram(l1Kit(), "papapa").run, L1)), { where: "lit" });
  assert.deepEqual(pointOf(judgeYardFull(runProgram(l1Kit(), "apapa").run, L1)), { block: "yard_put", where: "palette" });
  assert.deepEqual(pointOf(judgeYardFull(runProgram(l1Kit(), "ap").run, L1)), { block: "yard_ask", where: "palette" });
});

test("POINT L3: a drawing left -> the 🔁 repeat on the canvas (change its number); no loop -> the 🔁 in the palette", () => {
  const run = runProgram(practiceKit(), "apap").run;
  assert.deepEqual(pointOf(judgeYardFull(run, { hasLoop: true, lesson: 3 })), { block: "controls_repeat_ext", where: "canvas" });
  assert.deepEqual(pointOf(judgeYardFull(run, { hasLoop: false, lesson: 3 })), { block: "controls_repeat_ext", where: "palette" });
});

test("POINT L4: no 😮 on the canvas -> 😮 in the palette; an empty 😮 -> that 😮 on the canvas, with the short pill", () => {
  const run = runL4(l4Fallback(), { noEvent: true });
  assert.deepEqual(pointOf(judgeYardFull(run, { ...L4, fooledHat: "none" })), { block: "yard_when_fooled", where: "palette" });
  const empty = judgeYardFull(run, { ...L4, fooledHat: "empty" });
  assert.deepEqual(pointOf(empty), { block: "yard_when_fooled", where: "canvas" });
  assert.equal(empty.win ? "" : empty.pill, "Put ❗ inside 😮.");
});

test("POINT L5: Teach first -> the Teach that ran; one test -> 📚 Teach in the palette; nothing -> 🧪 test in the palette", () => {
  assert.deepEqual(pointOf(judgeYardTestFull(runL5(l5Kit(), ["teach", "test"]))), { where: "lit" });
  assert.deepEqual(pointOf(judgeYardTestFull(runL5(l5Kit(), ["test"]))), { block: "yard_teach", where: "palette" });
  assert.deepEqual(pointOf(judgeYardTestFull(runL5(l5Kit(), []))), { block: "yard_test_all", where: "palette" });
});

test("WIN LINE: says what happened, never 'right' (a person checks); L5 names what Teach fixed and what it did not", () => {
  assert.equal(yardWinLine(1, runProgram(l1Kit(), "apapap").run), "All 3 sorted! Now check each row 👀");
  assert.equal(yardWinLine(3, runProgram(practiceKit(), "apapap").run), "All 3 sorted with one 🔁 repeat!");
  assert.equal(yardWinLine(4, runL4(l4Fallback(), {})), "All 3 done! The fooled one is in the ! pocket.");
  const t = runL5(l5Kit(), ["test", "teach", "test"]);
  const c = teachChange(t);
  assert.equal(c.fixed.length, 1, "the turned triangle got better");
  assert.equal(c.stillWrong.length, 1, "the sideways one did not");
  assert.equal(yardWinLine(5, null, t), "Teach fixed 1 drawing. 1 is still wrong.");
  assert.equal(c.broken.length, 0);
  for (const l of [1, 3, 4]) assert.doesNotMatch(yardWinLine(l, runProgram(l1Kit(), "apapap").run), /right|correct/i);
});

/* ── review fixes (17 Nov): each reproduced in a browser or traced first ── */
test("BY HAND L3: all 3 sorted with six blocks and no loop is NOT Lesson 3's win; the pill and the ring name 🔁 repeat", () => {
  const run = runProgram(practiceKit(), "apapap").run;
  const v = judgeYardFull(run, { hasLoop: false, lesson: 3 });
  assert.equal(v.win, false);
  assert.equal(v.win ? "" : v.pill, YARD_PILL.byHand);
  assert.deepEqual(pointOf(v), { block: "controls_repeat_ext", where: "palette" });
  assert.deepEqual(judgeYard(run, { hasLoop: true, lesson: 3 }), { win: true }, "with the loop it wins");
});

test("BY HAND L4: every fooled one in the pocket but no loop: not a win, names 🔁", () => {
  const run = runL4(l4Fallback(), {});
  assert.deepEqual(judgeYard(run, L4), { win: true });
  const v = judgeYardFull(run, { ...L4, hasLoop: false });
  assert.equal(v.win ? "" : v.pill, YARD_PILL.byHand);
});

test("EXTRA BLOCKS: repeat already 3 and the tray runs out -> take away the extras (ring the extra ask), never 'change repeat to 3'", () => {
  const run = runProgram(practiceKit(), "apapapap").run;
  assert.equal(run.bug, "trayEmpty");
  const at3 = judgeYardFull(run, { hasLoop: true, lesson: 3, repeatTimes: 3 });
  assert.equal(at3.win ? "" : at3.pill, YARD_PILL.trayEmptyExtra);
  assert.deepEqual(pointOf(at3), { where: "lit" });
  const at4 = judgeYardFull(run, { hasLoop: true, lesson: 3, repeatTimes: 4 });
  assert.equal(at4.win ? "" : at4.pill, YARD_PILL.trayEmpty);
});

test("LOOSE: blocks not snapped under the flag -> 'Snap your blocks under the green flag.', ring on the flag (L1, L3, L5)", () => {
  const l1 = judgeYardFull(runProgram(l1Kit(), "").run, { ...L1, loose: true });
  assert.equal(l1.win ? "" : l1.pill, "Snap your blocks under the green flag.");
  assert.deepEqual(pointOf(l1), { block: "event_when_flag_clicked", where: "canvas" });
  const l3 = judgeYardFull(runProgram(practiceKit(), "ap").run, { hasLoop: true, lesson: 3, loose: true });
  assert.equal(l3.win ? "" : l3.pill, YARD_PILL.loose);
  assert.equal((judgeYardTestFull(runL5(l5Kit(), []), { loose: true }) as { pill: string }).pill, YARD_PILL_L5.loose);
  // a finished, winning program with a stray block elsewhere still wins
  assert.deepEqual(judgeYard(runProgram(l1Kit(), "apapap").run, { ...L1, loose: true }), { win: true });
});

test("L4 🧺 inside 😮 (put before ask inside the hat): 'Put ❗ inside 😮.' on the 😮, never 'Ask first'", () => {
  const run = runProgram(l4Fallback(), "pa").run;
  assert.equal(run.bug, "putFirst");
  const v = judgeYardFull(run, { ...L4, fooledHat: "noKeep" });
  assert.equal(v.win ? "" : v.pill, YARD_PILL_L4.fooledNoKeep);
  assert.deepEqual(pointOf(v), { block: "yard_when_fooled", where: "canvas" });
  assert.equal((judgeYardFull(run, { ...L4, fooledHat: "ok" }) as { pill: string }).pill, YARD_PILL.putFirst, "no 😮 mix-up: the old pill");
});

test("L4 two 😮 blocks each holding ❗: 'Use only one 😮.' on the extra stack; two ❗ in one: 'Use only one ❗.'", () => {
  const kit = l4Fallback();
  // the tray's 2nd drawing is the fooled one: ask, put, ask (fooled) -> ❗ -> ❗ again
  const run = new YardRun(kit.ai, kit.tray);
  run.ask(); run.put();
  const a = run.ask(); assert.equal(a.kind === "ask" && a.fooled, true, "the second drawing fools the practice picture AI");
  assert.equal(run.keep().kind, "keep");
  run.keep();
  assert.equal(run.bug, "keepEmpty"); assert.equal(run.keptTwice, true);
  const two = judgeYardFull(run, { ...L4, fooledHat: "ok", fooledHats: 2 });
  assert.equal(two.win ? "" : two.pill, YARD_PILL_L4.twoFooled);
  assert.deepEqual(pointOf(two), { where: "lit", hat: true });
  const one = judgeYardFull(run, { ...L4, fooledHat: "ok", fooledHats: 1 });
  assert.equal(one.win ? "" : one.pill, YARD_PILL_L4.twoKeeps);
  assert.deepEqual(pointOf(one), { where: "lit" });
  // a ❗ after a 🧺 put (not after another ❗) keeps the old hint
  const r2 = new YardRun(kit.ai, kit.tray); r2.ask(); r2.put(); r2.keep();
  assert.equal(r2.keptTwice, false);
  assert.equal((judgeYardFull(r2, { ...L4, fooledHats: 2 }) as { pill: string }).pill, YARD_PILL_L4.keepEmpty);
});

test("L4 two 😮 blocks, one holding ❗ and one holding 🧺: 'Use only one 😮.' on the 🧺 stack, whichever runs first", () => {
  const kit = l4Fallback();
  // 🧺 block runs first: the fooled drawing goes to a row, then ❗ finds the TV empty
  const a = new YardRun(kit.ai, kit.tray);
  a.ask(); a.put(); a.ask(); a.put(); a.keep();
  assert.equal(a.bug, "keepEmpty"); assert.equal(a.keptTwice, false);
  const va = judgeYardFull(a, { ...L4, fooledHat: "ok", fooledHats: 2, fooledPutHat: "hatB" });
  assert.equal(va.win ? "" : va.pill, YARD_PILL_L4.twoFooled);
  assert.deepEqual(pointOf(va), { where: "id", id: "hatB", hat: true });
  // ❗ block runs first: the drawing is in the pocket, the 🧺 block's put is the one skip a ❗ allows, and then the
  // program's own 🧺 finds the TV empty
  const b = new YardRun(kit.ai, kit.tray);
  b.ask(); b.put(); b.ask(); b.keep(); assert.equal(b.put().kind, "skip"); b.put();
  assert.equal(b.bug, "putFirst");
  const vb = judgeYardFull(b, { ...L4, fooledHat: "ok", fooledHats: 2, fooledPutHat: "hatB" });
  assert.equal(vb.win ? "" : vb.pill, YARD_PILL_L4.twoFooled);
  assert.deepEqual(pointOf(vb), { where: "id", id: "hatB", hat: true });
  // one 😮 only: the older hints stand
  assert.equal((judgeYardFull(a, { ...L4, fooledHat: "ok", fooledHats: 1 }) as { pill: string }).pill, YARD_PILL_L4.keepEmpty);
});

test("TRAY: Lesson 3 with the child's own AI but no saved fair tests still sorts 3 drawings, all different", () => {
  const kit = yardKit("l3-my-tests", lesson2(), emptyLedger(L3_LESSON));
  assert.equal(kit.ai.kind, "mine");
  assert.equal(kit.tray.length, YARD_TRAY_SIZE);
  assert.equal(new Set(kit.tray.map((t) => t.id)).size, YARD_TRAY_SIZE);
});
