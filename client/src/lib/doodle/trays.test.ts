/** Lesson 6's tray check sticks: a moved or taken-out card stays that way in
 *  every later Teach, and cards drawn after the check still join the trays. */
import { test } from "node:test";
import assert from "node:assert/strict";
import { addCard, mintDataset, mintModel, seedPrepared } from "./ledger";
import { emptyLedger, type DoodleLedger } from "./types";
import { resolveDoodleWorld } from "./fold";
import { trayCards, teachingCards } from "./trays";
import { packPixels } from "../trainer/pack64";
import { rasterize } from "../trainer/raster";
import { DOODLE_SHAPES } from "../trainer/packs";
import { judgeTrayAnswer, trayChecked, trayCheckView, OUT } from "./trayCheck";
import { shapeLooks } from "./shapeLooks";
import { recordTrayCheck, retireCard } from "./ledger";
import { mergeDoodleLedger } from "./merge";
import { sanitizeLedger } from "./fold";

const ORDER = ["doodle-l2-teach-it", "doodle-l6-mystery", "doodle-l7-make-it-do"];
const CLASSES = ["circle", "triangle"];
const b64 = packPixels(rasterize(DOODLE_SHAPES.CIRCLE));
const ok = <T,>(r: { ok: boolean } & T) => { assert.ok(r.ok, JSON.stringify(r)); return r as T & { ok: true; ledger: DoodleLedger; id: string }; };

/** L2: 4 circles + 4 triangles, the last "triangle" really a circle; taught. */
function lesson2() {
  let l = emptyLedger("doodle-l2-teach-it");
  const ids: string[] = [];
  for (const cls of ["circle", "circle", "circle", "circle", "triangle", "triangle", "triangle", "triangle"]) {
    const r = ok(addCard(l, { source: "child", drawnAs: "train", intendedClassId: cls, b64 }, 1000 + ids.length));
    l = r.ledger; ids.push(r.id);
  }
  const labels = Object.fromEntries(ids.map((id) => [id, l.cards.find((c) => c.id === id)!.intendedClassId!]));
  const d = ok(mintDataset(l, { cardIds: ids, labels, classOrder: CLASSES, reason: "first-teach", basedOn: null }, 2000));
  const m = ok(mintModel(d.ledger, { datasetId: d.id, k: 1, classOrder: CLASSES, source: "child" }, 2000));
  return { l: m.ledger, ids, datasetId: d.id };
}

test("before any check, a card's tray is the name it was drawn with", () => {
  const { l } = lesson2();
  const w = resolveDoodleWorld({ [l.lessonId]: l }, ORDER);
  assert.equal(trayCards(w).filter((c) => c.intendedClassId === "triangle").length, 4);
});

test("a Lesson 6 move and take-out stick, and a later card still joins", () => {
  const { l: l2, ids, datasetId } = lesson2();
  // L6: the sneaky "triangle" (ids[7]) moves to circle; ids[0] is taken out
  const keep = ids.slice(1);
  const labels: Record<string, string> = {};
  for (const id of keep) labels[id] = l2.cards.find((c) => c.id === id)!.intendedClassId!;
  labels[ids[7]] = "circle";
  const d6 = ok(mintDataset(emptyLedger("doodle-l6-mystery"), { cardIds: keep, labels, classOrder: CLASSES, reason: "remove-card", basedOn: datasetId }, 3000));
  // L7: one new triangle drawn after the check
  const c7 = ok(addCard(emptyLedger("doodle-l7-make-it-do"), { source: "child", drawnAs: "train", intendedClassId: "triangle", b64 }, 4000));
  const w = resolveDoodleWorld({ [l2.lessonId]: l2, [d6.ledger.lessonId]: d6.ledger, [c7.ledger.lessonId]: c7.ledger }, ORDER);
  const trays = trayCards(w);
  assert.ok(!trays.some((c) => c.id === ids[0]), "taken-out card stays out");
  assert.equal(trays.find((c) => c.id === ids[7])?.intendedClassId, "circle", "moved card stays moved");
  assert.equal(w.cards.get(ids[7])?.intendedClassId, "triangle", "the card itself is never edited");
  assert.ok(trays.some((c) => c.id === c7.id), "a card drawn after the check joins");
  assert.deepEqual(trays.filter((c) => c.intendedClassId === "circle").length, 4);
  assert.deepEqual(trays.filter((c) => c.intendedClassId === "triangle").length, 4);
});

test("extending a borrowed AI preserves its examples without teaching the held-out test", () => {
  let l = emptyLedger("doodle-l5-mixed-up-tray");
  const seeded = seedPrepared(l, {id:"doodle-practice",cards:[{id:"c",classId:"circle"},{id:"t",classId:"triangle"}]}, CLASSES);
  assert(seeded.ok); l = seeded.ledger;
  const before = l.datasetVersions[0].cardIds;
  const added = ok(addCard(l, {source:"child",drawnAs:"train",intendedClassId:"triangle",b64})); l = added.ledger;
  const testCard = ok(addCard(l, {source:"child",drawnAs:"test",intendedClassId:"triangle",b64})); l = testCard.ledger;
  const world = resolveDoodleWorld({[l.lessonId]:l}, [l.lessonId]);
  assert.deepEqual(teachingCards(world).map(c=>c.id), [added.id]);
  assert.deepEqual(teachingCards(world,true).map(c=>c.id), [...before,added.id]);
  assert(!teachingCards(world,true).some(c=>c.id===testCard.id));
});

/* ── Lesson 2 "Check before you teach" (QA F-02): one named card ─────────── */

test("F-02: a clear triangle in the Circle tray cannot be called Circle", () => {
  const looks = shapeLooks(rasterize(DOODLE_SHAPES.TRIANGLE));
  assert.equal(looks, "triangle", "the pack triangle reads as a clear triangle");
  assert.deepEqual(judgeTrayAnswer({ tray: "circle", answer: "circle", looks, classIds: CLASSES }), { kind: "look-again", looks: "triangle" });
  assert.deepEqual(judgeTrayAnswer({ tray: "circle", answer: "triangle", looks, classIds: CLASSES }), { kind: "move", to: "triangle" });
  assert.deepEqual(judgeTrayAnswer({ tray: "circle", answer: OUT, looks, classIds: CLASSES }), { kind: "out" }, "taking the wrong card out is also a fix");
});

test("F-02: the child's name stands when the shape is not clear", () => {
  for (const answer of CLASSES) {
    const v = judgeTrayAnswer({ tray: "circle", answer, looks: null, classIds: CLASSES });
    assert.deepEqual(v, answer === "circle" ? { kind: "keep" } : { kind: "move", to: answer });
  }
  // a clear shape that is not one of the lesson's names is never used to refuse
  assert.deepEqual(judgeTrayAnswer({ tray: "triangle", answer: "triangle", looks: "circle", classIds: ["square", "triangle"] }), { kind: "keep" });
});

test("F-02: taking out a clear shape of the tray's own kind gets one look again", () => {
  const looks = shapeLooks(rasterize(DOODLE_SHAPES.CIRCLE));
  assert.equal(looks, "circle");
  assert.equal(judgeTrayAnswer({ tray: "circle", answer: OUT, looks, classIds: CLASSES }).kind, "look-again");
  assert.equal(judgeTrayAnswer({ tray: "circle", answer: OUT, looks, classIds: CLASSES, outAskedBefore: true }).kind, "out");
});

test("F-02: a tray is checked only when every card now in it is named and it is full", () => {
  assert.equal(trayChecked(["a", "b", "c", "d"], { a: true, b: true, c: true, d: true }, 4), true);
  assert.equal(trayChecked(["a", "b", "c", "d"], { a: true, b: true, c: true }, 4), false, "one card not named");
  assert.equal(trayChecked(["a", "b", "c"], { a: true, b: true, c: true }, 4), false, "short tray");
  assert.equal(trayChecked(["a", "b", "c", "e"], { a: true, b: true, c: true, d: true }, 4), false, "a new card in the tray needs naming");
});

/** L2 trays with a triangle (card 2) in Circle, as saved events would make them. */
function l2WithWrongCard() {
  let l = emptyLedger("doodle-l2-teach-it"); const ids: string[] = [];
  const tri = packPixels(rasterize(DOODLE_SHAPES.TRIANGLE));
  for (const [cls, pic] of [["circle", b64], ["circle", tri], ["triangle", tri]] as const) { const r = ok(addCard(l, { source: "child", drawnAs: "train", intendedClassId: cls, b64: pic }, 1000 + ids.length)); l = r.ledger; ids.push(r.id); }
  return { l, ids, tri };
}
const T = "look-at-your-trays";
const liveCards = (l: DoodleLedger) => l.cards.filter((c) => !c.retiredAt);

test("F-02 events: a look-again, a move and an Undo fold back to the same card story", () => {
  let { l, ids, tri } = l2WithWrongCard();
  l = ok(recordTrayCheck(l, { kind: "name", taskId: T, cardId: ids[1], tray: "circle", answer: "circle", result: "look-again" }, 2000)).ledger;
  l = ok(recordTrayCheck(l, { kind: "name", taskId: T, cardId: ids[0], tray: "circle", answer: "circle", result: "keep" }, 2001)).ledger;
  l = ok(retireCard(l, ids[1], 2002)).ledger;
  const copy = ok(addCard(l, { source: "child", drawnAs: "train", intendedClassId: "triangle", b64: tri }, 2003)); l = copy.ledger;
  const move = ok(recordTrayCheck(l, { kind: "name", taskId: T, cardId: ids[1], tray: "circle", answer: "triangle", result: "move", copyId: copy.id }, 2004)); l = move.ledger;
  let v = trayCheckView(l.trayChecks, T, l.cards, liveCards(l));
  assert.deepEqual(Object.keys(v.checked).sort(), [ids[0], copy.id].sort());
  assert.equal(v.numberOf(copy.id), v.numberOf(ids[1]), "a moved copy keeps its card's number");
  assert.equal(v.undoable?.id, move.id);
  const story = v.stories.find((s) => s.root === ids[1])!;
  assert.deepEqual([story.was, story.final, story.picks.join(",")], ["circle", "triangle", "circle,triangle"]);

  // Undo: the copy goes, the card comes back unnamed, the first answer stays
  l = ok(retireCard(l, copy.id, 2005)).ledger;
  const back = ok(addCard(l, { source: "child", drawnAs: "train", intendedClassId: "circle", b64: tri }, 2006)); l = back.ledger;
  const before = l.trayChecks.map((e) => JSON.stringify(e));
  l = ok(recordTrayCheck(l, { kind: "undo", taskId: T, ofId: move.id, restoredId: back.id }, 2007)).ledger;
  assert.deepEqual(l.trayChecks.slice(0, -1).map((e) => JSON.stringify(e)), before, "no earlier event rewritten");
  v = trayCheckView(l.trayChecks, T, l.cards, liveCards(l));
  assert.equal(v.checked[back.id], undefined, "restored card is not named");
  assert.equal(v.checked[copy.id], undefined);
  assert.equal(v.undoable, null, "Undo is one step deep");
  assert.equal(v.numberOf(back.id), v.numberOf(ids[1]));
  assert.equal(v.stories.find((s) => s.root === ids[1])!.picks.join(","), "circle,triangle", "first answers kept after Undo");
});

test("F-02 events: other tasks' events are ignored; a refused event is never written", () => {
  let { l, ids } = l2WithWrongCard();
  l = ok(recordTrayCheck(l, { kind: "name", taskId: "another-step", cardId: ids[0], tray: "circle", answer: "circle", result: "keep" }, 2000)).ledger;
  assert.equal(trayCheckView(l.trayChecks, T, l.cards, liveCards(l)).started, false);
  assert.equal(recordTrayCheck(l, { kind: "name", taskId: T, cardId: "no-such-card", tray: "circle", answer: "circle", result: "keep" }).ok, false);
  assert.equal(recordTrayCheck(l, { kind: "undo", taskId: T, ofId: "no-such-event" }).ok, false);
});

test("F-02 events: saved and read back; one bad event costs one event; merge is a union", () => {
  let { l, ids } = l2WithWrongCard();
  l = ok(recordTrayCheck(l, { kind: "name", taskId: T, cardId: ids[0], tray: "circle", answer: "circle", result: "keep" }, 2000)).ledger;
  const raw = JSON.parse(JSON.stringify(l));
  raw.trayChecks.push({ id: "x", lessonId: "doodle-l2-teach-it", at: 1, taskId: T, kind: "name", cardId: ids[1], tray: "circle", answer: "circle", result: "maybe" });
  const rejected: unknown[] = [];
  const back = sanitizeLedger(raw, "doodle-l2-teach-it", rejected as never)!;
  assert.equal(back.trayChecks.length, 1); assert.equal(rejected.length, 1);
  const legacy = { ...JSON.parse(JSON.stringify(l)) }; delete legacy.trayChecks;
  assert.deepEqual(sanitizeLedger(legacy, "doodle-l2-teach-it", [])!.trayChecks, [], "a ledger saved before trayChecks still loads");
  const other = ok(recordTrayCheck(l, { kind: "name", taskId: T, cardId: ids[2], tray: "triangle", answer: "triangle", result: "keep" }, 2001)).ledger;
  assert.equal(mergeDoodleLedger(l, other, "doodle-l2-teach-it")!.trayChecks.length, 2);
});

test("F-02 merge: a retire is never undone by a stale copy", () => {
  const { l, ids } = l2WithWrongCard();
  const retired = ok(retireCard(l, ids[1], 3000)).ledger;
  for (const [s, loc] of [[retired, l], [l, retired]]) assert.equal(mergeDoodleLedger(s, loc, "doodle-l2-teach-it")!.cards.find((c) => c.id === ids[1])?.retiredAt, 3000);
});
