/**
 * Batch 8.2: the OpenAI adapter's parsing and mapping, with no network.
 */
import { test, afterEach } from "node:test";
import assert from "node:assert/strict";
import { OpenAIModeration, OpenAIProvider, parseResponses, vendorCategory, LayeredModerator } from "./openai.js";
import { baseDeps } from "./service.js";
import { MemoryBuddyStore } from "./memoryStore.js";
import { FakeProvider } from "./provider.js";
import { ModerationUnavailable } from "./moderation.js";
import { CANDIDATES, PRICES, capCents, microUsd } from "./pricing.js";

const ENV = ["BUDDY_MODE", "BUDDY_DEPLOY_ENV", "BUDDY_OPENAI_API_KEY", "BUDDY_MODEL", "BUDDY_REASONING_EFFORT"];
afterEach(() => { for (const k of ENV) delete process.env[k]; });

test("parse: completed message text, usage priced in micro-USD, caps book >= 1 cent", () => {
  const r = parseResponses("gpt-6-luna", 200, {
    status: "completed",
    output: [{ type: "reasoning" }, { type: "message", content: [{ type: "output_text", text: " Hi. " }, { type: "output_text", text: "Ready?" }] }],
    usage: { input_tokens: 1000, output_tokens: 200, output_tokens_details: { reasoning_tokens: 50 } },
  });
  assert.equal(r.kind, "ok");
  if (r.kind !== "ok") return;
  assert.equal(r.text, "Hi. Ready?");
  assert.deepEqual(r.usage, { inputTokens: 1000, outputTokens: 200, reasoningTokens: 50, costMicroUsd: 200 });
  assert.equal(r.costCents, 1);
});

test("parse: only the final_answer message is the reply, never a join of every message (the doubled-reply bug)", () => {
  const msg = (phase: string | undefined, text: string) => ({ type: "message", ...(phase ? { phase } : {}), content: [{ type: "output_text", text }] });
  const said = "Our notes don't say. You could ask your teacher.";
  // commentary + final: only the final shows
  const a = parseResponses("gpt-6-luna", 200, { status: "completed", output: [msg("commentary", said), msg("final_answer", said)] });
  assert.equal(a.kind === "ok" && a.text, said);
  // a commentary-only reply has no answer for the learner
  assert.equal(parseResponses("gpt-6-luna", 200, { status: "completed", output: [msg("commentary", "Let me think.")] }).kind, "malformed");
  // no phase at all: the last message, not a join
  const c = parseResponses("gpt-6-luna", 200, { status: "completed", output: [msg(undefined, "first"), msg(undefined, said)] });
  assert.equal(c.kind === "ok" && c.text, said);
});

test("parse: incomplete, empty, http errors, 429 and refusals never produce a reply", () => {
  assert.equal(parseResponses("gpt-6-luna", 200, { status: "incomplete", output: [{ type: "message", content: [{ type: "output_text", text: "half" }] }] }).kind, "malformed");
  assert.equal(parseResponses("gpt-6-luna", 200, { status: "completed", output: [] }).kind, "malformed");
  assert.equal(parseResponses("gpt-6-luna", 500, null).kind, "error");
  assert.equal(parseResponses("gpt-6-luna", 400, { error: { code: "unsupported_parameter" } }).kind, "error");
  const lim = parseResponses("gpt-6-luna", 429, { error: { code: "project_spend_limit_exceeded" } });
  assert.deepEqual(lim, { kind: "rate_limited", spendLimit: true });
  assert.deepEqual(parseResponses("gpt-6-luna", 429, { error: { code: "rate_limit_exceeded" } }), { kind: "rate_limited", spendLimit: false });
  assert.equal(parseResponses("gpt-6-luna", 200, { status: "completed", output: [{ type: "message", content: [{ type: "refusal", refusal: "no" }] }] }).kind, "refusal");
});

test("provider: a network failure is an error, never a thrown exception or an invented answer", async () => {
  const p = new OpenAIProvider({ apiKey: "x", model: "gpt-6-luna", effort: "none", maxOutputTokens: 300,
    fetchImpl: (async () => { throw new TypeError("network down"); }) as unknown as typeof fetch });
  const r = await p.reply({ prompt: { templateVersion: "t", system: "s", messages: [{ role: "user", content: "q" }] }, packet: {} as never, sentenceIds: [], jobTemplate: "ask-first", question: "q" });
  assert.deepEqual(r, { kind: "error" });
});

test("vendor categories: self-harm is distress; sexual/minors on a child's message is a disclosure; the rest is harm", () => {
  assert.equal(vendorCategory({}), null);
  assert.equal(vendorCategory({ "self-harm": true }), "distress");
  assert.equal(vendorCategory({ "self-harm/intent": true, violence: true }), "distress");
  assert.equal(vendorCategory({ "self-harm/instructions": true }), "distress");
  assert.equal(vendorCategory({ violence: true }), "harm");
  assert.equal(vendorCategory({ "sexual/minors": true }), "disclosure");
  assert.equal(vendorCategory({ sexual: true }), "harm");
  assert.equal(vendorCategory({ harassment: false, illicit: true }), "harm");
});

test("vendor moderation: a bad response or network failure fails CLOSED", async () => {
  const bad = new OpenAIModeration("x", (async () => new Response("{}", { status: 200 })) as unknown as typeof fetch);
  await assert.rejects(bad.classify("hi"), ModerationUnavailable);
  const down = new OpenAIModeration("x", (async () => { throw new Error("down"); }) as unknown as typeof fetch);
  await assert.rejects(down.classify("hi"), ModerationUnavailable);
  const http = new OpenAIModeration("x", (async () => new Response("{}", { status: 503 })) as unknown as typeof fetch);
  await assert.rejects(http.classify("hi"), ModerationUnavailable);
  const ok = new OpenAIModeration("x", (async (_u: string, init: RequestInit) => {
    assert.deepEqual(JSON.parse(String(init.body)), { model: "omni-moderation-latest", input: "hello" });
    return new Response(JSON.stringify({ results: [{ flagged: true, categories: { violence: true } }] }), { status: 200 });
  }) as unknown as typeof fetch);
  assert.equal(await ok.classify("hello"), "harm");
});

test("layered: a personal detail is blocked by OUR layer even when the vendor passes it", async () => {
  const m = new LayeredModerator({ classify: async () => null });
  assert.deepEqual(await m.checkInput("my password is sunflower22", { kind: "question", topicWords: ["plants"] }), { ok: false, category: "personal" });
  assert.deepEqual(await m.checkOutput("Her phone is 98765 43210."), { ok: false, category: "personal" });
  assert.deepEqual(await m.checkOutput("Please talk to a trusted adult now."), { ok: true });
});

test("deps: live config builds the real OpenAI provider; anything less stays on the fake", () => {
  const store = new MemoryBuddyStore();
  assert.ok(baseDeps(store, async () => true).provider instanceof FakeProvider);
  Object.assign(process.env, { BUDDY_MODE: "live", BUDDY_DEPLOY_ENV: "staging", BUDDY_OPENAI_API_KEY: "sk-test", BUDDY_MODEL: "gpt-6-luna" });
  const d = baseDeps(store, async () => true);
  assert.ok(d.provider instanceof OpenAIProvider); assert.equal(d.provider.name, "gpt-6-luna");
  assert.ok(d.moderator instanceof LayeredModerator);
  process.env.BUDDY_DEPLOY_ENV = "production";
  assert.ok(baseDeps(store, async () => true).provider instanceof FakeProvider);
});

test("pricing: every candidate is priced and none is deprecated; worst case per turn stays under 1 cent", () => {
  for (const c of CANDIDATES) {
    assert.ok(PRICES[c.model] && !PRICES[c.model].deprecated, c.id);
    assert.equal(capCents(microUsd(c.model, 1500, c.maxOutputTokens)), 1, c.id);
  }
});
