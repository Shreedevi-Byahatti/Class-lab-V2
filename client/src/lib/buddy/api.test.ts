/**
 * The private_hidden notice reaches the board from every Buddy write: a turn,
 * a card and a fact all pass through `call` (api.ts), so one listener there is
 * enough. Run: node --import tsx --test client/src/lib/buddy/api.test.ts
 */
import { test } from "node:test";
import assert from "node:assert/strict";
import { onPrivateHidden, saveBuddyCard, saveBuddyFacts, sendBuddyTurn } from "./api";

function answer(body: unknown, status = 200) {
  globalThis.fetch = (async () => new Response(JSON.stringify(body), { status })) as typeof fetch;
}

test("private_hidden on a turn, a card or a fact tells the listener; no notice tells it nothing", async () => {
  let told = 0;
  const off = onPrivateHidden(() => { told++; });
  try {
    answer({ state: "done", notice: "private_hidden", learnerTurn: { id: "l1", text: "I live at [address]" } });
    await sendBuddyTurn({});
    answer({ notice: "private_hidden", status: "saved", card: {} }, 201);
    await saveBuddyCard({});
    answer({ notice: "private_hidden", generation: 1, facts: [] });
    await saveBuddyFacts({});
    assert.equal(told, 3);
    answer({ state: "done", learnerTurn: { id: "l2", text: "what is a loop?" } });
    await sendBuddyTurn({});
    answer({ code: "BLOCKED" }, 422);
    await sendBuddyTurn({});
    assert.equal(told, 3, "no notice, no message");
  } finally { off(); }
});

test("a removed listener is never called again", async () => {
  let told = 0;
  const off = onPrivateHidden(() => { told++; });
  off();
  answer({ notice: "private_hidden" });
  await sendBuddyTurn({});
  assert.equal(told, 0);
});
