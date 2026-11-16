/**
 * The Tricky List: reducers + fold + merge, headless (`node --import tsx --test`).
 */
import { test } from "node:test";
import assert from "node:assert/strict";
import { addCard, addTricky, dismissTricky, recordTrial, removeTricky, seedPrepared, setTrickyStatus, starTricky, type Result } from "./ledger";
import { resolveDoodleWorld, trickyView } from "./fold";
import { mergeDoodleLedger } from "./merge";
import { emptyLedger, CAPS, type DoodleLedger } from "./types";

const LESSONS = ["doodle-l1", "doodle-l2", "doodle-l3"];

function must<T extends object>(r: Result<T>): Extract<Result<T>, { ok: true }> {
  if (!r.ok) throw new Error(`refused: ${r.reason}`);
  return r as Extract<Result<T>, { ok: true }>;
}
const fold = (rows: Record<string, DoodleLedger>) =>
  resolveDoodleWorld(Object.fromEntries(Object.entries(rows).map(([k, v]) => [k, { doodle: v }])), LESSONS);

test("add, star, fix and take off: the list is a fold of events", () => {
  let l = emptyLedger("doodle-l1");
  let w = fold({ "doodle-l1": l });
  const a = must(addTricky(l, { cardId: "doodle-l1:c1", said: "circle", status: "tricky", taskId: "s5" }, trickyView(w), 100)); l = a.ledger;
  w = fold({ "doodle-l1": l });
  assert.equal(w.tricky.length, 1);
  assert.deepEqual(w.tricky[0], { id: a.id, cardId: "doodle-l1:c1", said: "circle", status: "tricky", starred: false, addedLessonId: "doodle-l1", taskId: "s5", owner: "mine" });
  l = must(starTricky(l, a.id, true, trickyView(w), 200)).ledger;
  l = must(setTrickyStatus(l, a.id, "fixed", trickyView(w), 300)).ledger;
  w = fold({ "doodle-l1": l });
  assert.equal(w.tricky[0].starred, true);
  assert.equal(w.tricky[0].status, "fixed");
  l = must(removeTricky(l, a.id, trickyView(w), 400)).ledger;
  w = fold({ "doodle-l1": l });
  assert.equal(w.tricky.length, 0);
  assert.equal(w.trickyDecided.has("doodle-l1:c1"), true, "taking it off does not undo the decision");
});

test("one decision per card, across lessons; 'not tricky' counts as a decision", () => {
  let l1 = emptyLedger("doodle-l1");
  let w = fold({ "doodle-l1": l1 });
  l1 = must(dismissTricky(l1, { cardId: "doodle-l1:c1", taskId: "s5" }, trickyView(w), 100)).ledger;
  w = fold({ "doodle-l1": l1 });
  assert.equal(w.tricky.length, 0);
  assert.equal(w.trickyDecided.has("doodle-l1:c1"), true);
  const l2 = emptyLedger("doodle-l2");
  const again = addTricky(l2, { cardId: "doodle-l1:c1", said: "triangle", status: "tricky" }, trickyView(w), 200);
  assert.equal(again.ok, false);
  if (!again.ok) assert.equal(again.reason, "tricky_already_decided");
});

test("an entry added in L1 can be marked fixed from L3 (events from later lessons apply)", () => {
  let l1 = emptyLedger("doodle-l1");
  let l3 = emptyLedger("doodle-l3");
  let w = fold({ "doodle-l1": l1, "doodle-l3": l3 });
  const a = must(addTricky(l1, { cardId: "doodle-l1:c4", said: "circle", status: "tricky" }, trickyView(w), 100)); l1 = a.ledger;
  w = fold({ "doodle-l1": l1, "doodle-l3": l3 });
  l3 = must(setTrickyStatus(l3, a.id, "fixed", trickyView(w), 900)).ledger;
  w = fold(JSON.parse(JSON.stringify({ "doodle-l1": l1, "doodle-l3": l3 })));
  assert.equal(w.tricky[0].status, "fixed");
  assert.equal(w.tricky[0].addedLessonId, "doodle-l1");
  assert.equal(w.rejected.length, 0);
});

test("unknown entries and adding as 'fixed' are refused; the cap refuses, never evicts", () => {
  const l = emptyLedger("doodle-l1");
  const w = fold({ "doodle-l1": l });
  assert.equal(setTrickyStatus(l, "doodle-l1:k99", "fixed", trickyView(w)).ok, false);
  assert.equal(addTricky(l, { cardId: "c", said: null, status: "fixed" }, trickyView(w)).ok, false);
  const full = { active: CAPS.trickyPerModule, decided: new Set<string>(), entryIds: new Set<string>() };
  const r = addTricky(l, { cardId: "c", said: null, status: "outside" }, full);
  assert.equal(r.ok, false);
  if (!r.ok) assert.equal(r.reason, "tricky_full");
});

test("old ledgers without `tricky` still load; a corrupt event drops alone", () => {
  const old = JSON.parse(JSON.stringify(emptyLedger("doodle-l1")));
  delete old.tricky;
  let w = resolveDoodleWorld({ "doodle-l1": { doodle: old } }, LESSONS);
  assert.equal(w.ledgers.length, 1);
  assert.deepEqual(w.tricky, []);
  let l = emptyLedger("doodle-l1");
  l = must(addTricky(l, { cardId: "doodle-l1:c1", said: "circle", status: "tricky" }, trickyView(w), 100)).ledger;
  const corrupt = JSON.parse(JSON.stringify(l));
  corrupt.tricky.push({ id: "x", kind: "star" });
  w = resolveDoodleWorld({ "doodle-l1": { doodle: corrupt } }, LESSONS);
  assert.equal(w.tricky.length, 1);
  assert.equal(w.rejected.length, 1);
});

test("Concy's practice AI: seeded once, becomes the current model, and its wrong guesses are Concy's", () => {
  const pack = { id: "doodle-practice", cards: [{ id: "c1", classId: "circle" }, { id: "c2", classId: "circle" }, { id: "t1", classId: "triangle" }, { id: "t2", classId: "triangle" }] };
  let l3 = emptyLedger("doodle-l3");
  const s1 = must(seedPrepared(l3, pack, ["circle", "triangle"], 10)); l3 = s1.ledger;
  const s2 = must(seedPrepared(l3, pack, ["circle", "triangle"], 20));
  assert.equal(s2.modelId, s1.modelId, "seeding twice is the same AI");
  assert.equal(s2.ledger.modelVersions.length, 1);
  let w = fold({ "doodle-l3": l3 });
  assert.equal(w.currentModel?.source, "prepared");
  // a wrong guess on it, added to the list, belongs to Concy
  const c = must(addCard(l3, { source: "child", drawnAs: "test", intendedClassId: "triangle", ephemeral: true }, 30)); l3 = c.ledger;
  l3 = must(recordTrial(l3, { modelId: s1.modelId, cardId: c.id, returned: "circle", judgment: "not-what-i-drew", corrected: "triangle", role: "new-test", taskId: "s3" }, 31)).ledger;
  w = fold({ "doodle-l3": l3 });
  l3 = must(addTricky(l3, { cardId: c.id, said: "circle", status: "tricky" }, trickyView(w), 32)).ledger;
  w = fold({ "doodle-l3": l3 });
  assert.equal(w.tricky[0].owner, "concy");
});

test("merge unions Tricky events by id from both sides", () => {
  const base = emptyLedger("doodle-l1");
  const w = fold({ "doodle-l1": base });
  const local = must(addTricky(base, { cardId: "doodle-l1:c1", said: "circle", status: "tricky" }, trickyView(w), 100)).ledger;
  const server = must(dismissTricky(base, { cardId: "doodle-l1:c2" }, trickyView(w), 50)).ledger;
  // both minted seq k1 on their own copy. Before the id nonce they shared one id
  // and the union silently kept only the local fact; now both facts survive.
  const m = mergeDoodleLedger(server, local, "doodle-l1")!;
  assert.equal(m.tricky.length, 2);
  assert.deepEqual(new Set(m.tricky.map((t) => t.kind)), new Set(["add", "dismiss"]));
  const more = must(dismissTricky(local, { cardId: "doodle-l1:c2" }, trickyView(fold({ "doodle-l1": local })), 200)).ledger;
  const m2 = mergeDoodleLedger(local, more, "doodle-l1")!;
  assert.equal(m2.tricky.length, 2);
  assert.deepEqual(mergeDoodleLedger(m2, m2, "doodle-l1")!.tricky, m2.tricky);
});
