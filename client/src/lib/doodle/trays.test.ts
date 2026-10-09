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
