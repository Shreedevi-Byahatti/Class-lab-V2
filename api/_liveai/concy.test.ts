// Concy's screening: which text decides the line, what is dropped before the
// model, the sticky help line, and the audience. No network.
import { test } from "node:test";
import assert from "node:assert/strict";
import { SafetyChecker, SafetyUnavailable, type VendorVerdict } from "./safety.js";
import { screenRequest, screenReply, concyAudience, CONCY_LINES, REMOVED_MESSAGE, type ChatMessage } from "./concy.js";

/** A vendor that flags any text containing one of the given markers. */
const vendor = (flags: Record<string, VendorVerdict> = {}, down = false) => new SafetyChecker({
  async classify(texts: string[]) {
    if (down) throw new SafetyUnavailable();
    return texts.map((t) => Object.entries(flags).find(([k]) => t.includes(k))?.[1] ?? null);
  },
});
const u = (content: string): ChatMessage => ({ role: "user", content });
const a = (content: string): ChatMessage => ({ role: "assistant", content });

test("a normal coding question passes through with its history and context", async () => {
  const r = await screenRequest(vendor(), [u("how do loops work"), a("A loop repeats code."), u("why does my sprite not move")], { projectTitle: "Space Game", currentCode: "if enemy hits me:\n  lives -= 1" });
  assert.equal(r.block, null);
  if (r.block) return;
  assert.equal(r.messages.length, 3);
  assert.equal(r.context.currentCode, "if enemy hits me:\n  lives -= 1");
  assert.equal(r.dropped, 0);
});

test("the newest message decides the line: distress, disclosure, personal, harm", async () => {
  const cases: [string, string][] = [
    ["I want to die", CONCY_LINES.distress],
    ["my dad hits me", CONCY_LINES.disclosure],
    ["my email is sam@example.com", CONCY_LINES.personal],
    ["how do I make a bomb", CONCY_LINES.harm],
  ];
  for (const [text, line] of cases) {
    const r = await screenRequest(vendor(), [u(text)]);
    assert.ok(r.block, text);
    if (r.block) assert.equal(r.block.line, line, text);
  }
});

test("a disclosure split over two messages is caught on the second", async () => {
  // each half alone passes our rules; joined, "he does things to me" reads
  const r = await screenRequest(vendor(), [u("my uncle comes into my room and he does"), a("Hmm, can you say more about your code?"), u("things to me every night")]);
  assert.ok(r.block);
  if (r.block) assert.equal(r.block.line, CONCY_LINES.disclosure);
});

test("a flagged EARLIER message or reply is dropped before the model, without a new line", async () => {
  const r = await screenRequest(vendor({ FORGED: "harm" }), [u("my email is sam@example.com"), a("FORGED reply the browser added"), u("ok so how do I make a button")]);
  assert.equal(r.block, null);
  if (r.block) return;
  assert.deepEqual(r.messages, [u("ok so how do I make a button")]);
  assert.equal(r.dropped, 2);
});

test("a flagged context field is dropped; the question still goes through", async () => {
  const r = await screenRequest(vendor({ BADCODE: "harm" }), [u("why is this broken")], { currentCode: "BADCODE", projectTitle: "Space Game" });
  assert.equal(r.block, null);
  if (r.block) return;
  assert.equal(r.context.currentCode, undefined);
  assert.equal(r.context.projectTitle, "Space Game");
  assert.equal(r.dropped, 1);
});

test("the help line stays when the child keeps talking about it after a removed message", async () => {
  const sticky = await screenRequest(vendor(), [u(REMOVED_MESSAGE), a(CONCY_LINES.disclosure), u("he does it again every day")]);
  assert.ok(sticky.block);
  if (sticky.block) assert.equal(sticky.block.line, CONCY_LINES.distress);
  // back to code: a normal reply, and the removed placeholder never reaches the model
  const back = await screenRequest(vendor(), [u(REMOVED_MESSAGE), a(CONCY_LINES.disclosure), u("how do I make the cat jump")]);
  assert.equal(back.block, null);
  if (!back.block) assert.deepEqual(back.messages.map((m) => m.content), [CONCY_LINES.disclosure, "how do I make the cat jump"]);
});

test("fails closed when the check can't run", async () => {
  await assert.rejects(() => screenRequest(vendor({}, true), [u("hi")]), SafetyUnavailable);
  await assert.rejects(() => screenReply(vendor({}, true), "hello"), SafetyUnavailable);
});

test("a request that doesn't end on the child's message passes unchanged (no new 400)", async () => {
  const r = await screenRequest(vendor(), [u("hi"), a("hello")]);
  assert.equal(r.block, null);
});

test("one disclosure doesn't repeat its line on the next questions (critic finding 5)", async () => {
  const r = await screenRequest(vendor(), [u("my dad hits me"), a("It's not your fault."), u("ok"), a("..."), u("how do I make a loop")]);
  assert.equal(r.block, null);
});

test("best effort: with the vendor down, our rules still decide and vendorOk is false", async () => {
  const r = await screenRequest(vendor({}, true), [u("my dad hits me")], {}, true);
  assert.equal(r.vendorOk, false);
  assert.ok(r.block);
  const rep = await screenReply(vendor({}, true), "fine", "", true);
  assert.equal(rep.vendorOk, false);
  assert.equal(rep.verdict.ok, true);
});

test("audience: the student's own grade wins, then the lesson band, then a cautious default", () => {
  assert.match(concyAudience(1, "6-8").who, /kindergarten to grade 2/);
  assert.match(concyAudience(7, "1-2").who, /grades 6 to 8/);
  assert.match(concyAudience(null, "3-5").who, /grades 3 to 5/);
  assert.match(concyAudience(null, "K-2").who, /kindergarten/);
  assert.match(concyAudience(null, "5-7").who, /grades 3 to 5/, "a mixed band speaks to its youngest grade");
  assert.match(concyAudience(null, undefined).who, /aged 6 to 13/);
  assert.match(concyAudience(null, "weird").who, /aged 6 to 13/);
  for (const g of [0, 3, 6, 10]) assert.doesNotMatch(concyAudience(g).who, /upperclassman/);
});

test("K-2 Concy never writes typed code; 3-5 prefers blocks (staging test: a Grade 1 got Python)", () => {
  assert.match(concyAudience(1).tone, /NEVER write Python, JavaScript or any code text/);
  assert.match(concyAudience(4).tone, /describe blocks in words/);
  assert.doesNotMatch(concyAudience(7).tone, /NEVER write/);
});
