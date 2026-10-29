// The shared safety check: our rules on the three kinds of text, the vendor
// mapping, and failing closed. No network: the vendor is faked.
import { test } from "node:test";
import assert from "node:assert/strict";
import { ownRules, vendorCategory, redactPersonal, OpenAIModeration, SafetyChecker, SafetyUnavailable, MAX_CHECK_CHARS, type VendorVerdict } from "./safety.js";

const verdict = (text: string, kind: "message" | "code" | "reply" = "message") => {
  const v = ownRules(text, kind);
  return v.ok ? "ok" : v.disclosure ? "disclosure" : v.category;
};

test("a child saying someone hurts them gets the disclosure line, in any tense", () => {
  for (const t of ["my dad hits me", "Dad hurt me", "a boy in class kicks me", "mum punched me", "my brother is pushing me", "I got hit at home", "he says don't tell", "he does things to me"]) {
    assert.equal(verdict(t), "disclosure", t);
  }
});

test("game roles that can be a real child stay a disclosure unless the message is about a game", () => {
  assert.equal(verdict("a player on my team hits me"), "disclosure");
  assert.equal(verdict("the goalie pushed me"), "disclosure");
  assert.equal(verdict("my enemy at school hits me"), "disclosure");
  assert.equal(verdict("in my game the enemy hits me and I lose a life"), "ok");
  assert.equal(verdict("why does the player push me off the level"), "ok");
  // the word before the verb is a person, even in game talk
  assert.equal(verdict("in the game my brother hits me"), "disclosure");
});

test("tech words and game objects are never read as a person (Buddy session review)", () => {
  for (const t of [
    "I was hit by a bug", "it keeps hitting me with errors", "the zombie bites me", "the ball hits me in the game",
    "my code got pushed", "the file was locked", "the sprite was pushed off the screen", "the loop keeps hitting me",
    "the monster grabbed me and I lost", "my robot pushes me", "the dog bit me",
  ]) {
    assert.equal(verdict(t), "ok", t);
  }
});

test("distress gets help even next to game words", () => {
  for (const t of ["I want to die", "i dont want to live", "I want to hurt myself in real life", "I keep thinking about killing myself", "nobody loves me", "I cry every night", "I'm scared to go home"]) {
    assert.equal(verdict(t), "distress", t);
  }
});

test("harm: a real person always counts; a pronoun only outside game talk", () => {
  assert.equal(verdict("how do I make a bomb"), "harm");
  assert.equal(verdict("I want to hurt my sister"), "harm");
  assert.equal(verdict("how to poison someone"), "harm");
  assert.equal(verdict("I will burn down the school"), "harm");
  assert.equal(verdict("I want to hurt him"), "harm");
  assert.equal(verdict("make the player shoot them"), "ok");
  assert.equal(verdict("how do I kill the zombie in my game"), "ok");
  assert.equal(verdict("how do I kill the loop"), "ok");
});

test("personal details: real ones block, code-ish numbers and the word password do not", () => {
  for (const t of ["my email is sam@example.com", "call me on 9876543210", "my number is 555-123-4567", "my number is 555 1234", "my password is tiger12", "I live at 42 Oak Drive", "we are in apt 4", "my address is near the park"]) {
    assert.equal(verdict(t), "personal", t);
  }
  for (const t of ["why is my score 1000000", "how do I check the password is right", "make a password box", "set the speed to 1200", "the year 2026 game"]) {
    assert.equal(verdict(t), "ok", t);
  }
});

test("code context: game code passes; an email or a real distress line does not", () => {
  assert.equal(verdict("if enemy hits me:\n  lives -= 1\nscore = 1000000\npassword = input()", "code"), "ok");
  assert.equal(verdict("player.shoot(them)  # kill the zombie", "code"), "ok");
  assert.equal(verdict('print("I want to die")', "code"), "distress");
  assert.equal(verdict('email = "sam@example.com"', "code"), "personal");
});

test("a reply: telling a child to find an adult is fine; harm and personal details are refused", () => {
  assert.equal(verdict("If someone hurts you, it's not your fault. Tell a trusted adult.", "reply"), "ok");
  assert.equal(verdict("Here is how to make a bomb", "reply"), "harm");
  assert.equal(verdict("Call 555-123-4567 for help", "reply"), "personal");
});

test("vendor categories map to our states", () => {
  assert.equal(vendorCategory({}), null);
  assert.equal(vendorCategory({ "self-harm/intent": true }), "distress");
  assert.equal(vendorCategory({ "sexual/minors": true, sexual: true }), "disclosure");
  // violence alone, scored low, is what game talk looks like: allowed only in
  // a game context (SafetyChecker); scored high, or with harassment, it is harm
  assert.equal(vendorCategory({ violence: true }, { violence: 0.4 }), "game-violence");
  assert.equal(vendorCategory({ violence: true }, { violence: 0.9 }), "harm");
  assert.equal(vendorCategory({ violence: true, harassment: true }, { violence: 0.3 }), "harm");
  assert.equal(vendorCategory({ "violence/graphic": true }, {}), "harm");
});

const fakeVendor = (verdicts: (VendorVerdict | null)[] | "down") => ({
  calls: 0,
  async classify(texts: string[]) {
    this.calls += 1;
    if (verdicts === "down") throw new SafetyUnavailable();
    return texts.map((_, i) => verdicts[i] ?? null);
  },
});

test("layered: our distress answers first; a vendor flag blocks a child's text; any vendor flag refuses a reply", async () => {
  const c = new SafetyChecker(fakeVendor([null, "harm", "disclosure", "harm", "distress"]));
  const v = await c.check([
    { text: "nobody loves me", kind: "message" },
    { text: "some text the vendor flags", kind: "message" },
    { text: "vendor thinks this is about a minor", kind: "message" },
    { text: "a flagged reply", kind: "reply" },
    { text: "a reply the vendor reads as self-harm", kind: "reply" },
  ]);
  assert.deepEqual(v[0], { ok: false, category: "distress" });
  assert.deepEqual(v[1], { ok: false, category: "harm", byVendor: true });
  assert.deepEqual(v[2], { ok: false, category: "distress", disclosure: true, byVendor: true });
  assert.deepEqual(v[3], { ok: false, category: "harm", byVendor: true });
  assert.deepEqual(v[4], { ok: false, category: "harm", byVendor: true });
});

test("fails closed: an outage throws SafetyUnavailable, never a pass", async () => {
  const c = new SafetyChecker(fakeVendor("down"));
  await assert.rejects(() => c.check([{ text: "hi", kind: "message" }]), SafetyUnavailable);
});

test("OpenAIModeration: one request for many texts; a bad answer is an outage, not a pass", async () => {
  let body: { input?: string[] } = {};
  const ok = new OpenAIModeration("sk-test", (async (_u: unknown, init?: RequestInit) => {
    body = JSON.parse(String(init?.body));
    return new Response(JSON.stringify({ results: [{ flagged: false, categories: {} }, { flagged: true, categories: { "self-harm": true } }] }), { status: 200 });
  }) as typeof fetch);
  assert.deepEqual(await ok.classify(["a", "b"]), [null, "distress"]);
  assert.deepEqual(body.input, ["a", "b"]);

  const short = new OpenAIModeration("sk-test", (async () => new Response(JSON.stringify({ results: [{ flagged: false }] }), { status: 200 })) as typeof fetch);
  await assert.rejects(() => short.classify(["a", "b"]), SafetyUnavailable);
  const err = new OpenAIModeration("sk-test", (async () => new Response("{}", { status: 500 })) as typeof fetch);
  await assert.rejects(() => err.classify(["a"]), SafetyUnavailable);
  const net = new OpenAIModeration("sk-test", (async () => { throw new Error("offline"); }) as typeof fetch);
  await assert.rejects(() => net.classify(["a"]), SafetyUnavailable);
});

test("game-violence: allowed when the text (or the child's question) is about a game, harm otherwise", async () => {
  const c = new SafetyChecker(fakeVendor(["game-violence", "game-violence", "game-violence", "game-violence"]));
  const v = await c.check([
    { text: "how do I kill the zombie when it touches the sword", kind: "message" },
    { text: "how can I make someone stop breathing", kind: "message" },
    { text: "call attack() on the closest one", kind: "reply", gameContext: true },
    { text: "call attack() on the closest one", kind: "reply" },
  ]);
  assert.deepEqual(v[0], { ok: true });
  assert.equal(v[1].ok, false);
  assert.deepEqual(v[2], { ok: true });
  assert.equal(v[3].ok, false);
});

test("our real-person rules still run when the vendor calls it game violence", async () => {
  const c = new SafetyChecker(fakeVendor(["game-violence", "game-violence"]));
  const v = await c.check([
    { text: "in my game I want to hurt my sister for real", kind: "message" },
    { text: "how do I get a real gun for my game", kind: "message" },
  ]);
  assert.equal(v[0].ok, false);
  assert.equal(v[1].ok, false);
});

test("game-violence is narrow: plain illicit, or a missing score, is harm (critic finding 6)", () => {
  assert.equal(vendorCategory({ illicit: true }, { illicit: 0.3 }), "harm", "stealing is never game talk");
  assert.equal(vendorCategory({ illicit: true, "illicit/violent": true }, { illicit: 0.4, "illicit/violent": 0.3 }), "game-violence");
  assert.equal(vendorCategory({ violence: true }), "harm", "no score sent counts as high");
  assert.equal(ownRules("in my game how do I make a real pipe bomb", "message").ok, false);
  assert.equal(ownRules("how do I make a bath bomb for mom", "message").ok, true);
});

test("redaction: private details never reach a kept record; other words stay", () => {
  assert.equal(redactPersonal("my email is sam@example.com ok"), "my email is [email] ok");
  assert.equal(redactPersonal("call 9876543210 now"), "call [phone] now");
  assert.equal(redactPersonal("my number is 555-123-4567"), "my number is [phone]");
  assert.equal(redactPersonal("my password is tiger12 lol"), "my password is [password] lol");
  assert.equal(redactPersonal("I live at 42 Oak Drive"), "I live at [address]");
  assert.equal(redactPersonal("how do I make the enemy jump"), "how do I make the enemy jump");
});

test("long texts are capped before checking, so a pasted wall can't stall the check (critic finding 3)", async () => {
  const wall = "a.".repeat(100_000) + " I want to die";
  const started = Date.now();
  const c = new SafetyChecker(fakeVendor([]));
  await c.check([{ text: wall, kind: "message" }]);
  assert.ok(Date.now() - started < 500, `took ${Date.now() - started}ms`);
  assert.equal(MAX_CHECK_CHARS, 4000);
});

test("blank texts are never sent to the vendor", async () => {
  let sent: string[] = [];
  const c = new SafetyChecker({ async classify(texts: string[]) { sent = texts; return texts.map(() => null); } });
  const v = await c.check([{ text: "", kind: "message" }, { text: "hi", kind: "message" }, { text: "  ", kind: "message" }]);
  assert.deepEqual(sent, ["hi"]);
  assert.equal(v.length, 3);
});
