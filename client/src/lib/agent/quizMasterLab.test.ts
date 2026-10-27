import test from "node:test";
import assert from "node:assert/strict";
import {
  M7_L1_LAB,
  agentGate,
  claimWords,
  composeRecap,
  hashText,
  isQuizMasterLesson,
  judge,
  mergeAgentLab,
  precheckFor,
  questionSource,
  NEVER_RAN,
  DEBUG_NO_REPLY,
  NOT_DONE,
  PREDICT_FIRST,
  capAgentLab,
  milestoneKey,
  predictionLocked,
  runBlock,
  stepsLeftToShip,
  type AgentLabState,
  type AgentRunRecord,
  type CheckEntry,
  type ClaimKey,
  type Submission,
} from "./quizMasterLab";
import { getCassette } from "./cassettes";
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

test("shipping keys refer to real, registered, exact-question recordings; no forced failure", () => {
  for (const card of M7_L1_LAB.cards) {
    const cassette = getCassette(card.cassette);
    assert.ok(cassette, `unregistered recording: ${card.cassette}`);
    assert.equal(cassette.turns.length, 3);
    for (const turn of cassette.turns) {
      assert.equal(turn.recorded?.source, "model");
      assert.equal(turn.recorded?.prompt, card.prompt);
      assert.equal(turn.response.kind, "text");
    }
    for (const [id, key] of Object.entries(card.keys)) {
      const turn = cassette.turns.find((t) => t.id === id)!;
      assert.ok(turn, `missing keyed turn ${id}`);
      assert.ok(turn.response.kind === "text" && turn.response.text.includes(key.claim), `claim changed from recorded reply: ${id}`);
    }
  }
  // The model answered both science cards correctly. Do not manufacture an error.
  assert.equal(M7_L1_LAB.cards[1]!.keys["c2-r1"]!.verdict, "supported");
  assert.equal(M7_L1_LAB.cards[2]!.keys["c3-r1"]!.verdict, "not-covered");
});

test("real card 2 repeats may be identical; three calls still satisfy repeat evidence", () => {
  const card = M7_L1_LAB.cards[1]!;
  const cassette = getCassette(card.cassette)!;
  assert.equal(new Set(cassette.turns.map((t) => t.response.kind === "text" ? t.response.text : "")).size, 1);
  assert.equal(agentGate("repeat", run({ ts: 20, calls: 3, prompts: [card.prompt, card.prompt, card.prompt] }), { prediction: "same", predictionTs: 10 }).ok, true);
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

// ── Recap is composed from saved evidence only ──────────────────────────────
const reply = (text: string, source: "model" | "fixture" = "model") => ({ text, hash: hashText(text), source });
const check = (c: Partial<CheckEntry>): CheckEntry => ({
  id: "k", ts: 3, runId: "r", cardId: "card-2", cassetteId: "qm-l1-card-2", turnId: "c2-r1", replyHash: "h",
  excerptId: "sci", excerptVersion: M7_L1_LAB.excerpt.version, verdict: "contradicted", sentences: [8], missingWords: [], attempts: 1,
  firstTry: true, fixture: false, message: "Checked: contradicted by sentence 8.", ...c,
});

test("gate: the repeat step needs a prediction made BEFORE the Run, three calls, and the same question each time", () => {
  const q = M7_L1_LAB.cards[0]!.prompt;
  const predicted = { prediction: "x", predictionTs: 5 };
  const r = (p: Partial<AgentRunRecord>) => run({ ts: 10, ...p });
  assert.equal((agentGate("repeat", r({ calls: 3, prompts: [q, q, q] }), {}) as { message: string }).message, PREDICT_FIRST);
  assert.match((agentGate("repeat", r({ calls: 1, prompts: [q] }), predicted) as { message: string }).message, /asked 1 time\./);
  assert.match((agentGate("repeat", r({ calls: 3, prompts: [q, q, "other"] }), predicted) as { message: string }).message, /SAME question/);
  assert.equal(agentGate("repeat", r({ calls: 3, prompts: [q, q, q] }), predicted).ok, true);
});

test("prediction (review finding 1): a choice made after the Run is not a prediction", () => {
  const q = M7_L1_LAB.cards[0]!.prompt;
  const ran = run({ ts: 10, calls: 3, prompts: [q, q, q] });
  // picked after seeing the replies
  assert.equal(agentGate("repeat", ran, { prediction: "x", predictionTs: 20 }).ok, false);
  // a saved prediction from before timestamps existed is not trusted either
  assert.equal(agentGate("repeat", ran, { prediction: "x" }).ok, false);
});

test("prediction (finding 1): Run is blocked before Python runs until a timestamped prediction exists", () => {
  assert.equal(runBlock("repeat", undefined), PREDICT_FIRST);
  assert.equal(runBlock("repeat", { prediction: "x" }), PREDICT_FIRST);
  assert.equal(runBlock("repeat", { prediction: "x", predictionTs: 1 }), "");
  assert.equal(runBlock("request", undefined), "");
  assert.equal(runBlock("check", undefined), "");
  assert.equal(runBlock(undefined, undefined), "");
});

test("prediction (finding 1): stays changeable until a three-reply Run AFTER it, so persisted run-first state can recover", () => {
  const three = [reply("a"), reply("b"), reply("c")];
  // legacy state: three replies seen, then a prediction chosen → still unlocked
  const runFirst = { runs: [run({ taskId: "ask-again", ts: 10, replies: three })], prediction: "x", predictionTs: 20 };
  assert.equal(predictionLocked(runFirst, "ask-again"), false);
  // no prediction at all → unlocked
  assert.equal(predictionLocked({ runs: runFirst.runs }, "ask-again"), false);
  // predicted, then ran three times → locked
  const proper = { runs: [run({ taskId: "ask-again", ts: 30, replies: three })], prediction: "x", predictionTs: 20 };
  assert.equal(predictionLocked(proper, "ask-again"), true);
  // the lock survives the Run falling out of the capped history (milestone)
  assert.equal(predictionLocked({ prediction: "x", predictionTs: 20, runs: [], milestones: { "ask-again": proper.runs[0]! } }, "ask-again"), true);
  // a one-reply Run after the prediction does not lock it
  assert.equal(predictionLocked({ runs: [run({ taskId: "ask-again", ts: 30, replies: [reply("a")] })], prediction: "x", predictionTs: 20 }, "ask-again"), false);
});

test("gate: the check step never completes on a Run, silently", () => {
  const g = agentGate("check", run({ calls: 1 }), {});
  assert.equal(g.ok, false);
  assert.equal(!g.ok && g.silent, true);
});

// ── Recap is composed from saved MILESTONES only (finding 3) ─────────────────
const first = (p: Partial<AgentRunRecord> = {}) => run({ id: "f", taskId: "first-request", ts: 2, calls: 1, replies: [reply("x")], ...p });
const again = (texts: string[]) => run({ id: "g", taskId: "ask-again", ts: 3, calls: 3, replies: texts.map((t) => reply(t)) });

test("recap, empty: every row says 'Not done yet.' and the line for home claims nothing", () => {
  const r = composeRecap(undefined, M7_L1_LAB);
  assert.deepEqual([r.firstRun, r.repeat, r.check], [NOT_DONE, NOT_DONE, NOT_DONE]);
  assert.equal(r.parentLine, "");
  assert.equal(composeRecap({}, M7_L1_LAB).parentLine, "");
});

test("recap, runs but no milestones: unfinished attempts earn nothing", () => {
  const r = composeRecap({ runs: [first({ id: "a" }), again(["a", "b", "c"])], checks: [] }, M7_L1_LAB);
  assert.deepEqual([r.firstRun, r.repeat, r.check], [NOT_DONE, NOT_DONE, NOT_DONE]);
  assert.equal(r.parentLine, "");
});

test("recap, partial (request only): the line names the request and claims no repeat and no check", () => {
  const r = composeRecap({ milestones: { "first-request": first() } }, M7_L1_LAB);
  assert.equal(r.firstRun, "Recorded reply · Card 1");
  assert.equal(r.parentLine, "I wrote a Python program that calls an AI, and ran it on a recorded reply to a prepared question.");
  assert.doesNotMatch(r.parentLine, /check|three times/i);
});

test("recap, partial (check only, steps skipped): the line claims only the check", () => {
  const r = composeRecap({ checks: [check({})] }, M7_L1_LAB);
  assert.equal(r.firstRun, NOT_DONE);
  assert.equal(r.parentLine, "I checked an AI claim against our science excerpt: contradicted.");
});

test("recap, complete: one sentence per milestone, never live or 'my own' for a recording", () => {
  const r = composeRecap({
    milestones: { "first-request": first({ source: "learner", learnerText: "mine" }), "ask-again": again(["x", "y", "x"]) },
    checks: [check({})],
  }, M7_L1_LAB);
  assert.match(r.repeat, /2 different wordings/);
  assert.equal(r.parentLine,
    "I wrote a Python program that calls an AI, and ran it on a recorded reply to a prepared question. " +
    "When I asked the same question three times, the replies changed. " +
    "I checked an AI claim against our science excerpt: contradicted.");
});

test("recap: a check against an older excerpt version is not this lesson's evidence", () => {
  assert.equal(composeRecap({ checks: [check({ excerptVersion: "0.0" })] }, M7_L1_LAB).check, NOT_DONE);
});

test("recap: only a LIVE run of the learner's own words earns 'my own question'", () => {
  const r = composeRecap({ milestones: { "first-request": first({ mode: "LIVE", source: "learner", learnerText: "mine" }) } }, M7_L1_LAB);
  assert.equal(r.firstRun, "Live · my own question");
  assert.match(r.parentLine, /my own question/);
});

test("recap: identical replies are reported as matching, not as proof replies never vary", () => {
  const r = composeRecap({ milestones: { "ask-again": again(["x", "x", "x"]) } }, M7_L1_LAB);
  assert.match(r.repeat, /matched this time\. They can still vary/);
});

test("recap: fixture evidence is labelled as fixture evidence", () => {
  const r = composeRecap({ milestones: { "first-request": first({ replies: [reply("x", "fixture")] }) } }, M7_L1_LAB);
  assert.match(r.firstRun, /development fixture/);
  assert.match(r.parentLine, /Development fixtures, not real recordings/);
});

// ── Persistence (finding 4) ─────────────────────────────────────────────────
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

test("history cap: runs are capped at 40, but more than 40 later Runs never erase a milestone or a check", () => {
  const firstPass = first({ id: "first", ts: 1, replies: [reply("x", "fixture")] });
  let lab: AgentLabState = { runs: [firstPass], milestones: { "first-request": firstPass }, checks: [check({ id: "k1", ts: 2 })] };
  for (let i = 0; i < 45; i++) lab = capAgentLab({ ...lab, runs: [...(lab.runs ?? []), run({ id: `r${i}`, ts: 10 + i })] });
  assert.equal(lab.runs!.length, 40);
  assert.ok(!lab.runs!.some((r) => r.id === "first"), "the first Run has left the diagnostic history");
  assert.equal(composeRecap(lab, M7_L1_LAB).firstRun, "Recorded reply · Card 1 (development fixture)");
  assert.equal(lab.checks!.length, 1);
  // and across a reload's server/local merge
  const merged = mergeAgentLab(lab, { runs: [run({ id: "late", ts: 999 })] })!;
  assert.equal(composeRecap(merged, M7_L1_LAB).firstRun, "Recorded reply · Card 1 (development fixture)");
  assert.equal(merged.runs!.length, 40);
});

test("checks are never capped: they are bounded by the lesson's keyed replies, not by a counter", () => {
  const checks = Array.from({ length: 60 }, (_, i) => check({ id: `k${i}`, ts: i }));
  assert.equal(capAgentLab({ checks }).checks!.length, 60);
  assert.equal(mergeAgentLab({ checks }, undefined)!.checks!.length, 60);
});

// ── Shipping gate (second review, finding 9) ────────────────────────────────
test("ship gate: Finish ships only when every step is complete, and names what is left in order", () => {
  const ids = ["a", "b", "c", "d"];
  assert.deepEqual(stepsLeftToShip(ids, ["d", "a"]), ["b", "c"]);
  assert.deepEqual(stepsLeftToShip(ids, ["a", "b", "c", "d"]), []);
  assert.deepEqual(stepsLeftToShip(ids, []), ids);
});

test("milestones merge by key and keep the EARLIER achievement; check milestones survive", () => {
  const early = first({ id: "early", ts: 1 });
  const late = first({ id: "late", ts: 9 });
  const behindCheck = run({ id: "c", ts: 5 });
  const m = mergeAgentLab(
    { milestones: { "first-request": late, [milestoneKey.check("k1")]: behindCheck } },
    { milestones: { "first-request": early } },
  )!;
  assert.equal(m.milestones!["first-request"]!.id, "early");
  assert.equal(m.milestones!["check:k1"]!.id, "c");
});

test("lesson behaviour covers Quiz Master lessons with or without a card lab", () => {
  assert.equal(isQuizMasterLesson(M7_L1_LAB.lessonId), true);
  assert.equal(isQuizMasterLesson("agent-l5-wrong-tool"), false);
  assert.equal(isQuizMasterLesson(undefined), false);
});

test("M7 L2 is a Quiz Master lesson; its rules file is read honestly and merged by time", async () => {
  const { readRules } = await import("./quizMasterLab");
  assert.equal(isQuizMasterLesson("agent-l2-structure"), true);
  assert.deepEqual(readRules('{"size": 8}'), { size: 8 });
  assert.equal(readRules("[1, 2]"), undefined);
  assert.equal(readRules("Sure! {"), undefined);
  assert.equal(readRules(undefined), undefined);
  const older = { ts: 1, text: '{"size": 6}' };
  const newer = { ts: 2, text: '{"size": 8}' };
  assert.equal(mergeAgentLab({ rules: newer }, { rules: older })!.rules!.text, newer.text);
  assert.equal(mergeAgentLab({ rules: older }, {})!.rules!.text, older.text);
});
