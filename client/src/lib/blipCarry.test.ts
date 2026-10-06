/**
 * mergeTrainerSlots: the account-path reload used to drop every Module 7
 * trainer slot (store.ts loadProject's explicit field list). These pin the
 * merge rules so a reload can never lose the ladder, the ledger, the Ghost
 * Journal or the grid again.
 */
import { test } from "node:test";
import assert from "node:assert/strict";
import { mergeTrainerSlots } from "./blipCarry";

const grid = (n: number) => ({ classes: [{ id: "a", emoji: "🅰️", label: "A" }], counts: { a: { a: n } } });

test("a slot neither side has stays absent", () => {
  assert.deepEqual(mergeTrainerSlots({}, {}), {});
  assert.deepEqual(mergeTrainerSlots(null, undefined), {});
});

test("trainerBest keeps the higher score per step, from either side", () => {
  const out = mergeTrainerSlots({ trainerBest: { s1: 4, s2: 6 } }, { trainerBest: { s1: 5, s3: 2 } });
  assert.deepEqual(out.trainerBest, { s1: 5, s2: 6, s3: 2 });
});

test("trainerMisses keeps the larger count per card", () => {
  const out = mergeTrainerSlots(
    { trainerMisses: { c1: { n: 3, gotEmoji: "🚀", expEmoji: "🤖" } } },
    { trainerMisses: { c1: { n: 1, gotEmoji: "🚀", expEmoji: "🤖" }, c2: { n: 2, gotEmoji: "🍩", expEmoji: "🤖" } } },
  );
  assert.equal(out.trainerMisses?.c1.n, 3);
  assert.equal(out.trainerMisses?.c2.n, 2);
});

test("the Ghost Journal and grid survive a reload with only the server copy", () => {
  const out = mergeTrainerSlots({ ghostJournal: { x: { gotEmoji: "🤖", word: "close", ok: false, childSaidRight: true, ghost: true } }, ghostGrid: grid(3) }, undefined);
  assert.equal(out.ghostJournal?.x.ghost, true);
  assert.equal(out.ghostGrid?.counts.a.a, 3);
});

test("this device's grid and journal lines win over the server's", () => {
  const out = mergeTrainerSlots(
    { ghostGrid: grid(1), ghostJournal: { x: { gotEmoji: "🤖", word: "close", ok: false, childSaidRight: false, ghost: true } } },
    { ghostGrid: grid(9), ghostJournal: { x: { gotEmoji: "🤖", word: "close", ok: false, childSaidRight: true, ghost: true } } },
  );
  assert.equal(out.ghostGrid?.counts.a.a, 9);
  assert.equal(out.ghostJournal?.x.childSaidRight, true);
});
