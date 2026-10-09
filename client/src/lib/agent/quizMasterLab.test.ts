import test from "node:test";
import assert from "node:assert/strict";
import {
  M7_L1_LAB,
  agentGate,
  claimWords,
  composeRecap,
  hashText,
  judge,
  mergeAgentLab,
  precheckFor,
  questionSource,
  NEVER_RAN,
  DEBUG_NO_REPLY,
  type AgentRunRecord,
  type CheckEntry,
  type ClaimKey,
  type Submission,
} from "./quizMasterLab";
import { devFixturesForTests } from "./devFixtures";
import { AgentSession } from "./session";
import type { Cassette } from "./cassette";

// ── Constructed keys, one per verdict route ─────────────────────────────────
// The judge is proven on THESE, not on whatever the real captures turn out to
// say: a card whose real reply happens to be supported must not leave the
// contradicted or not-covered route untested (spec correction 8).
const SUPPORTED: ClaimKey = { claim: "Leaves take in carbon dioxide.", verdict: "supported", sentences: [5, 7], topic: "the gas leaves take in" };
const CONTRADICTED: ClaimKey = { claim: "Carbon dioxide is released.", verdict: "contradicted", sentences: [8], topic: "what is released", excerptSays: "oxygen is released" };
const NOT_COVERED: ClaimKey = {
  claim: "Jan Ingenhousz showed it in 1779.",
  verdict: "not-covered",
  sentences: [],
  missing: ["Jan", "Ingenhousz", "1779"],
  topic: "who discovered it",
  missingInfo: "who discovered it, or when",
};
const sub = (s: Partial<Submission>): Submission => ({ verdict: "supported", sentences: [], missingWords: [], readAll: false, ...s });

test("supported: right verdict + a backing sentence is accepted; either backing sentence counts", () => {
  assert.equal(judge(SUPPORTED, sub({ sentences: [5] }), 1, 10).accepted, true);
  assert.equal(judge(SUPPORTED, sub({ sentences: [7] }), 1, 10).accepted, true);
  assert.match(judge(SUPPORTED, sub({ sentences: [5, 7] }), 1, 10).message, /sentence 5 and 7/);
});

test("supported: right verdict with no sentence, or an unrelated one, is refused", () => {
  assert.equal(judge(SUPPORTED, sub({ sentences: [] }), 1, 10).accepted, false);
  const r = judge(SUPPORTED, sub({ sentences: [5, 2] }), 1, 10);
  assert.equal(r.accepted, false);
  assert.match(r.message, /something else/);
});

test("supported claim called contradicted: hint 1 says different words aren't a conflict, hint 2 names the sentence", () => {
  assert.match(judge(SUPPORTED, sub({ verdict: "contradicted", sentences: [5] }), 1, 10).message, /Different words aren't a conflict/);
  assert.match(judge(SUPPORTED, sub({ verdict: "contradicted", sentences: [5] }), 2, 10).message, /Sentence 5 backs the claim/);
});

test("contradicted: accepted only with the conflicting sentence, and says what the excerpt says", () => {
  const ok = judge(CONTRADICTED, sub({ verdict: "contradicted", sentences: [8] }), 1, 10);
  assert.equal(ok.accepted, true);
  assert.match(ok.message, /contradicted by sentence 8\. The excerpt says oxygen is released/);
  assert.equal(judge(CONTRADICTED, sub({ verdict: "contradicted", sentences: [7] }), 1, 10).accepted, false);
});

test("contradicted claim called supported or not covered is refused with a pointer, never the answer on try 1", () => {
  const a = judge(CONTRADICTED, sub({ verdict: "supported", sentences: [8] }), 1, 10);
  assert.equal(a.accepted, false);
  assert.doesNotMatch(a.message, /sentence 8/);
  assert.match(judge(CONTRADICTED, sub({ verdict: "not-covered", readAll: true, missingWords: ["released"] }), 2, 10).message, /Read sentence 8/);
});

test("not covered: needs read-all AND a missing word from the claim", () => {
  assert.match(judge(NOT_COVERED, sub({ verdict: "not-covered", missingWords: ["1779"], readAll: false }), 1, 10).message, /Read every sentence/);
  assert.equal(judge(NOT_COVERED, sub({ verdict: "not-covered", missingWords: ["showed"], readAll: true }), 1, 10).accepted, false);
  const ok = judge(NOT_COVERED, sub({ verdict: "not-covered", missingWords: ["Ingenhousz", "1779"], readAll: true }), 1, 10);
  assert.equal(ok.accepted, true);
  assert.match(ok.message, /It may still be true/);
});

test("not covered never reads as false: a not-covered claim called contradicted gets 'mentioning the topic isn't enough'", () => {
  assert.match(judge(NOT_COVERED, sub({ verdict: "contradicted", sentences: [2] }), 1, 10).message, /Mentioning the topic isn't enough/);
  assert.match(judge(NOT_COVERED, sub({ verdict: "supported", sentences: [2] }), 2, 10).message, /None of the 10 sentences settles/);
});

// ── The shipped M7 L1 keys: integrity, whatever replies they are written for ──
test("every shipped key's evidence exists in the excerpt, and not-covered missing words are claim words", () => {
  const n = M7_L1_LAB.excerpt.sentences.length;
  for (const card of M7_L1_LAB.cards) {
    for (const [turnId, key] of Object.entries(card.keys)) {
      for (const s of key.sentences) assert.ok(s >= 1 && s <= n, `${turnId}: sentence ${s} outside 1..${n}`);
      if (key.verdict === "not-covered") {
        assert.equal(key.sentences.length, 0);
        const words = new Set(claimWords(key.claim));
        for (const w of key.missing ?? []) assert.ok(words.has(w), `${turnId}: "${w}" is not a tappable claim word`);
        assert.ok(key.missingInfo);
      } else {
        assert.ok(key.sentences.length > 0, `${turnId}: ${key.verdict} key with no evidence sentence`);
      }
      if (key.verdict === "contradicted") assert.ok(key.excerptSays);
    }
  }
});

test("the three shipped cards cover all three verdict routes", () => {
  const verdicts = new Set(M7_L1_LAB.cards.flatMap((c) => Object.values(c.keys).map((k) => k.verdict)));
  assert.deepEqual([...verdicts].sort(), ["contradicted", "not-covered", "supported"]);
});

test("dev fixtures: every turn is labelled a fixture, each card has 3 turns, and every key's turn exists", () => {
  for (const card of M7_L1_LAB.cards) {
    const c = devFixturesForTests().find((x) => x.id === card.cassette);
    assert.ok(c, `no fixture for ${card.cassette}`);
    assert.equal(c!.turns.length, 3);
    for (const t of c!.turns) {
      assert.equal(t.recorded?.source, "fixture");
      assert.equal(t.recorded?.prompt, card.prompt, `${t.id} was not captured for ${card.label}'s exact question`);
    }
    for (const turnId of Object.keys(card.keys)) assert.ok(c!.turns.some((t) => t.id === turnId), `key ${turnId} has no turn`);
  }
});

// ── Card contract / precheck ────────────────────────────────────────────────
test("precheck passes the card's exact question (whitespace-trimmed) and refuses any edit", () => {
  const card = M7_L1_LAB.cards[0]!;
  const pre = precheckFor(card);
  assert.equal(pre(card.prompt), "");
  assert.equal(pre(`  ${card.prompt} `), "");
  assert.match(pre("Which gas do leaves take in?"), /Your edited question was not sent anywhere/);
  assert.match(pre(M7_L1_LAB.cards[1]!.prompt), /Card 1's exact question/);
});

const fixtureCassette = (id: string): Cassette => devFixturesForTests().find((c) => c.id === id)!;

test("a refused prompt costs no call, consumes no turn, and is kept for the evidence record", async () => {
  const card = M7_L1_LAB.cards[0]!;
  const s = new AgentSession({ mode: "replay", cassette: fixtureCassette(card.cassette), precheck: precheckFor(card) });
  assert.notEqual(s.precheckPrompt("my own words"), "");
  assert.equal(s.callCount, 0);
  assert.deepEqual([...s.refusedPrompts], ["my own words"]);
  assert.equal(s.precheckPrompt(card.prompt), "");
  const first = await s.step(card.prompt);
  assert.deepEqual(first, { type: "text", text: "Leaves take in carbon dioxide from the air to make food." });
  assert.equal(s.trace[0]!.turnId, "c1-r1");
  assert.equal(s.trace[0]!.source, "fixture");
});

test("without a precheck (non-card lessons) nothing is refused", () => {
  const s = new AgentSession({ mode: "replay", cassette: fixtureCassette("qm-l1-card-1") });
  assert.equal(s.precheckPrompt("anything"), "");
  assert.equal(s.refusedPrompts.length, 0);
});

// ── Provenance is saved separately from mode ────────────────────────────────
test("provenance: starter, card and learner are exact matches, never a wording test", () => {
  assert.deepEqual(questionSource(M7_L1_LAB, M7_L1_LAB.starterPrompt), { kind: "starter" });
  assert.deepEqual(questionSource(M7_L1_LAB, M7_L1_LAB.cards[2]!.prompt), { kind: "card", cardId: "card-3" });
  assert.deepEqual(questionSource(M7_L1_LAB, "Who discovered photosynthesis?"), { kind: "learner", text: "Who discovered photosynthesis?" });
});

// ── Gates ───────────────────────────────────────────────────────────────────
const run = (r: Partial<AgentRunRecord>): AgentRunRecord => ({
  id: "r", taskId: "t", ts: 1, mode: "REC", cassetteId: "qm-l1-card-1", cardId: "card-1",
  prompts: [], replies: [], calls: 0, newModelRequests: 0, sawCoroutine: false, ...r,
});

test("gate: no run, or a run that never called the AI, does not pass", () => {
  assert.equal(agentGate("request", undefined, undefined).ok, false);
  const g = agentGate("request", run({ calls: 0, sawCoroutine: true }), undefined);
  assert.equal(g.ok, false);
  assert.equal(!g.ok && g.message, NEVER_RAN);
});

test("gate: the debug step points at the evidence instead of giving away its Investigate answer", () => {
  const g = agentGate("debug", run({ calls: 0, sawCoroutine: true }), undefined);
  assert.equal(!g.ok && g.message, DEBUG_NO_REPLY);
  assert.doesNotMatch(DEBUG_NO_REPLY, /await|never ran/);
  assert.equal(agentGate("debug", run({ calls: 1 }), undefined).ok, true);
});

test("gate: the repeat step needs a prediction, three calls, and the same question each time", () => {
  const q = M7_L1_LAB.cards[0]!.prompt;
  assert.match((agentGate("repeat", run({ calls: 3, prompts: [q, q, q] }), {}) as { message: string }).message, /prediction/);
  assert.match((agentGate("repeat", run({ calls: 1, prompts: [q] }), { prediction: "x" }) as { message: string }).message, /asked 1 time\./);
  assert.match((agentGate("repeat", run({ calls: 3, prompts: [q, q, "other"] }), { prediction: "x" }) as { message: string }).message, /SAME question/);
  assert.equal(agentGate("repeat", run({ calls: 3, prompts: [q, q, q] }), { prediction: "x" }).ok, true);
});

test("gate: the check step never completes on a Run, silently", () => {
  const g = agentGate("check", run({ calls: 1 }), {});
  assert.equal(g.ok, false);
  assert.equal(!g.ok && g.silent, true);
});

// ── Recap is composed from saved evidence only ──────────────────────────────
const reply = (text: string, source: "model" | "fixture" = "model") => ({ text, hash: hashText(text), source });
const check = (c: Partial<CheckEntry>): CheckEntry => ({
  id: "k", ts: 3, runId: "r", cardId: "card-2", cassetteId: "qm-l1-card-2", turnId: "c2-r1", replyHash: "h",
  excerptId: "sci", excerptVersion: "0.1", verdict: "contradicted", sentences: [8], missingWords: [], attempts: 1,
  firstTry: true, fixture: false, message: "Checked: contradicted by sentence 8.", ...c,
});

test("recap with no evidence says 'Not done yet.' for every row and claims nothing", () => {
  const r = composeRecap(undefined, M7_L1_LAB);
  assert.equal(r.firstRun, "Not done yet.");
  assert.equal(r.repeat, "Not done yet.");
  assert.equal(r.check, "Not done yet.");
  assert.doesNotMatch(r.parentLine, /three times|checked its claim/);
});

test("recap: a recorded run is never described as live or as the learner's own question", () => {
  const r = composeRecap({
    runs: [
      run({ id: "a", taskId: "first-request", calls: 1, source: "learner", learnerText: "mine", replies: [reply("x")] }),
      run({ id: "b", ts: 2, taskId: "ask-again", calls: 3, replies: [reply("x"), reply("y"), reply("x")] }),
    ],
    checks: [check({})],
  }, M7_L1_LAB);
  assert.match(r.firstRun, /^Recorded reply · Card 1$/);
  assert.match(r.repeat, /2 different wordings/);
  assert.match(r.parentLine, /checked a recorded reply to a prepared question/);
  assert.match(r.parentLine, /contradicted/);
  assert.doesNotMatch(r.parentLine, /own|live|Development/i);
});

test("recap: only a LIVE run of the learner's own words earns 'my own question'", () => {
  const r = composeRecap({ runs: [run({ taskId: "first-request", mode: "LIVE", calls: 1, source: "learner", learnerText: "mine", replies: [reply("x")] })] }, M7_L1_LAB);
  assert.equal(r.firstRun, "Live · my own question");
});

test("recap: identical replies are reported as matching, not as proof replies never vary", () => {
  const r = composeRecap({ runs: [run({ taskId: "ask-again", calls: 3, replies: [reply("x"), reply("x"), reply("x")] })] }, M7_L1_LAB);
  assert.match(r.repeat, /matched this time\. They can still vary/);
});

test("recap: fixture evidence is labelled as fixture evidence", () => {
  const r = composeRecap({ runs: [run({ taskId: "first-request", calls: 1, replies: [reply("x", "fixture")] })] }, M7_L1_LAB);
  assert.match(r.firstRun, /development fixture/);
  assert.match(r.parentLine, /Development fixtures, not real recordings/);
});

// ── Persistence ─────────────────────────────────────────────────────────────
test("merge: runs and checks union by id (no duplicates on replay/reload), local scalars win", () => {
  const a = run({ id: "a", ts: 1 });
  const b = run({ id: "b", ts: 2 });
  const merged = mergeAgentLab(
    { runs: [a], checks: [check({ id: "k1" })], prediction: "server" },
    { runs: [a, b], checks: [check({ id: "k1" })], prediction: "local" },
  )!;
  assert.deepEqual(merged.runs!.map((r) => r.id), ["a", "b"]);
  assert.equal(merged.checks!.length, 1);
  assert.equal(merged.prediction, "local");
});

test("merge caps evidence so the project blob stays small", () => {
  const runs = Array.from({ length: 60 }, (_, i) => run({ id: `r${i}`, ts: i }));
  const merged = mergeAgentLab({ runs }, undefined)!;
  assert.equal(merged.runs!.length, 40);
  assert.equal(merged.runs![0]!.id, "r20");
});
