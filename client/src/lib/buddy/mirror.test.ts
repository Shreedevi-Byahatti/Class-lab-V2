/** Module 8 client mirror: the explicit server ⇄ local merge rule (batch 8.0). */
import { test } from "node:test";
import assert from "node:assert/strict";
import { applyTurnResponse, emptyMirror, mergeBuddyMirror, queueWrite, turnsForDisplay, type BuddyServerState } from "./mirror";

const card = (id: string, revision: number, job: string | null) => ({
  id, revision, fingerprint: `fp-${id}`, basedOn: null, fields: {}, createdAt: "2026-10-13T10:00:00Z",
  wording: job === null ? null : { job, rules: {} }, textRemoved: job === null,
});
const server = (over: Partial<BuddyServerState> = {}): BuddyServerState => ({
  generation: 0, cards: [], conversations: [], actions: [], facts: [], ...over,
});

test("a server 'text removed' always beats a local copy that still has the words", () => {
  const local = { ...emptyMirror("kid"), cards: [card("A", 1, "Ask me about roots first.")] };
  const merged = mergeBuddyMirror(server({ generation: 1, cards: [card("A", 1, null)] }), local, "kid");
  assert.equal(merged.cards[0].wording, null);
  assert.equal(merged.cards[0].textRemoved, true);
  assert.equal(merged.generation, 1);
});

test("pending local writes are kept until the server confirms their id", () => {
  let m = queueWrite(emptyMirror("kid"), { kind: "card", id: "B", body: {} });
  m = mergeBuddyMirror(server(), m, "kid");
  assert.deepEqual(m.pending.map((p) => p.id), ["B"], "not confirmed yet: kept");
  m = mergeBuddyMirror(server({ cards: [card("B", 1, "x")] }), m, "kid");
  assert.deepEqual(m.pending, [], "confirmed: dropped");
});

test("an offline write carries the generation it was made under", () => {
  let m = mergeBuddyMirror(server({ generation: 2 }), emptyMirror("kid"), "kid");
  m = queueWrite(m, { kind: "fact", id: "N", body: {} });
  assert.equal(m.pending[0].baseGeneration, 2);
});

test("merging the same snapshot twice changes nothing (idempotent)", () => {
  const s = server({ generation: 3, cards: [card("A", 1, "x"), card("B", 2, null)] });
  const once = mergeBuddyMirror(s, queueWrite(emptyMirror("kid"), { kind: "card", id: "C", body: {} }), "kid");
  assert.deepEqual(mergeBuddyMirror(s, once, "kid"), once);
});

test("⟲R4: a replayed answer to an OLD question never becomes the answer to the newer one", () => {
  let m = { ...emptyMirror("kid"), waiting: [{ key: "k1", conversationId: "c", message: "old?", actionId: "a1" }, { key: "k2", conversationId: "c", message: "new?" }] };
  m = applyTurnResponse(m, "k1", {
    state: "done", replay: true, actionId: "a1", conversationId: "c", headTurnId: "b1",
    learnerTurn: { id: "l1", text: "old?" }, buddyTurn: { id: "b1", text: "old answer" },
  });
  assert.deepEqual(m.waiting.map((w) => w.key), ["k2"], "the newer question is still waiting");
  const c = m.conversations.find((x) => x.id === "c")!;
  assert.ok(c.turns.every((t) => t.actionId === "a1"), "turns sit under their own action");
  // the same replay again adds nothing
  const again = applyTurnResponse(m, "k1", {
    state: "done", replay: true, actionId: "a1", conversationId: "c",
    learnerTurn: { id: "l1", text: "old?" }, buddyTurn: { id: "b1", text: "old answer" },
  });
  assert.equal(again.conversations[0].turns.length, 2);
});

test("removed text shows as a label, never as an empty answer", () => {
  const m = mergeBuddyMirror(server({ conversations: [{
    id: "c", cardId: "A", packet: "plants@p1", templateVersion: "buddy-tutor-v1", mode: "simulation", purpose: "project",
    headTurnId: "b", turns: [{ id: "l", actionId: "a", seq: 0, role: "learner", text: null, textRemoved: true },
      { id: "b", actionId: "a", seq: 1, role: "buddy", text: "Let's think.", textRemoved: false }],
  }] }), undefined, "kid");
  assert.deepEqual(turnsForDisplay(m, "c").map((t) => [t.text, t.removed]), [["Text removed", true], ["Let's think.", false]]);
});

test("review #16: another student's mirror is never merged in (shared device)", () => {
  const mine = queueWrite(mergeBuddyMirror(server({ generation: 5 }), undefined, "kid-a"), { kind: "fact", id: "N", body: {} });
  const theirs = mergeBuddyMirror(server(), mine, "kid-b");
  assert.equal(theirs.ownerId, "kid-b");
  assert.deepEqual(theirs.pending, [], "kid-a's pending write is not sent as kid-b");
  assert.equal(theirs.generation, 0, "kid-a's generation is not reused");
});

test("review #16: a replayed pair is placed by its server seq, before a newer pair", () => {
  let m = { ...emptyMirror("kid"), conversations: [{
    id: "c", cardId: "A", packet: "plants@p1", templateVersion: "buddy-tutor-v1", mode: "simulation", purpose: "project", headTurnId: "b2",
    turns: [{ id: "l2", actionId: "a2", seq: 2, role: "learner" as const, text: "new?", textRemoved: false },
      { id: "b2", actionId: "a2", seq: 3, role: "buddy" as const, text: "new answer", textRemoved: false }] }] };
  m = applyTurnResponse(m, "k1", { state: "done", replay: true, actionId: "a1", conversationId: "c",
    learnerTurn: { id: "l1", text: "old?", seq: 0 }, buddyTurn: { id: "b1", text: "old answer", seq: 1 } });
  assert.deepEqual(m.conversations[0].turns.map((t) => t.id), ["l1", "b1", "l2", "b2"]);
  assert.equal(m.conversations[0].headTurnId, "b2", "a replay never moves the head");
});
