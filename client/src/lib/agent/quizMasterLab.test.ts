import test from "node:test";
import assert from "node:assert/strict";
import {
  M7_L1_LAB,
  keyForReply,
  CHECK_PROMPT,
  LOOP_PROMPT,
  OWN_PROMPT_OFF,
  NEVER_RAN,
  DEBUG_NO_REPLY,
  DIAGNOSE_FIRST,
  CHANGE_PROMPT,
  PICK_CARD1,
  PREDICT_FIRST,
  RUN_BROKEN_FIRST,
  NOT_DONE,
  agentGate,
  boardAnswers,
  brokenKey,
  brokenRunSeen,
  capAgentLab,
  codeOnly,
  cardForRun,
  cardsForStep,
  composeRecap,
  hashText,
  isQuizMasterLesson,
  judge,
  logCaughtMistake,
  mergeAgentLab,
  milestoneKey,
  precheckFor,
  predictionLocked,
  questionSource,
  rawMaterialsVerdict,
  readRules,
  runBlock,
  stepsLeftToShip,
  aiFailureLine,
  AI_DOWN_LINE,
  AI_LOCKED_LINE,
  type AgentLabState,
  type AgentRunRecord,
  type CheckEntry,
} from "./quizMasterLab";
import { getCassette } from "./cassettes";
import { AgentSession } from "./session";

const L = M7_L1_LAB;
const { prompt: PROMPT, repeat: REPEAT, check: CHECK, debug: DEBUG } = L.ids;
const card = (id: string) => L.cards.find((c) => c.id === id)!;

const run = (r: Partial<AgentRunRecord>): AgentRunRecord => ({
  id: "r", taskId: PROMPT, ts: 10, mode: "REC", cassetteId: "qm1-prompt-gas", cardId: "gas",
  prompts: [], replies: [], calls: 0, newModelRequests: 0, sawCoroutine: false, ...r,
});
const reply = (text: string, turnId?: string) => ({ turnId, source: "model" as const, text, hash: hashText(text) });

// ── Recordings: real, registered, and showing what each step needs ──────────
test("every card's recording is a real, registered model capture of its exact prompt", () => {
  for (const c of L.cards) {
    const cas = getCassette(c.cassette);
    assert.ok(cas, `${c.cassette} is registered`);
    for (const t of cas!.turns) {
      assert.equal(t.recorded?.source, "model", `${t.id} is a model capture, not a fixture`);
      assert.equal(t.recorded?.prompt, c.prompt, `${t.id} was captured for the card's exact prompt`);
    }
  }
});

test("step 4's recording: the same prompt gave three different questions", () => {
  const texts = getCassette(card("loop").cassette)!.turns.map((t) => (t.response as { text: string }).text.trim().toLowerCase());
  assert.equal(texts.length, 3);
  assert.equal(new Set(texts).size, 3);
});

test("step 6's recording: every reply is wrong by our fact check, and every reply has a key", () => {
  const c = card("check");
  for (const t of getCassette(c.cassette)!.turns) {
    assert.equal(rawMaterialsVerdict((t.response as { text: string }).text), "wrong", t.id);
    assert.ok(c.keys[t.id], `${t.id} has a key`);
  }
});

test("every key's sentences exist in the chapter, and say what the key claims", () => {
  for (const c of L.cards) {
    for (const k of Object.values(c.keys)) {
      for (const n of k.sentences) assert.ok(L.excerpt.sentences[n - 1], `sentence ${n} exists`);
    }
  }
  assert.match(L.excerpt.sentences[6]!, /two raw materials/);
  assert.match(L.excerpt.sentences[8]!, /Sunlight is not a raw material/);
});

test("fact check: sunlight or three is wrong; two without sunlight is right; anything else can't tell", () => {
  assert.equal(rawMaterialsVerdict("3: carbon dioxide, water and sunlight."), "wrong");
  assert.equal(rawMaterialsVerdict("Two: carbon dioxide and water."), "right");
  assert.equal(rawMaterialsVerdict("Two raw materials: carbon dioxide and water. Sunlight isn't a raw material; it gives energy."), "right");
  // it names no materials, so it can't be checked as right
  assert.equal(rawMaterialsVerdict("Two raw materials. Sunlight isn't a raw material; it gives energy."), "cant-tell");
  assert.equal(rawMaterialsVerdict("Plants are green."), "cant-tell");
});

test("fact check on real live replies (staging, 2026-10-29): all five counted sunlight", () => {
  for (const r of [
    "Leaves combine 3 raw materials to make sugar: water, carbon dioxide, and sunlight.",
    "Leaves combine 3 raw materials to make sugar: sunlight, carbon dioxide, and water.",
    "Leaves combine 3 raw materials to make sugar. They are:\n\n1. Carbon dioxide\n2. Water\n3. Sunlight (energy)",
    "Leaves combine 3 raw materials to make sugar. They are:\n\n1. Carbon dioxide\n2. Water\n3. Sunlight (light energy)",
    "Leaves combine 3 raw materials to make sugar: carbon dioxide, water, and sunlight.",
  ]) assert.equal(rawMaterialsVerdict(r), "wrong", r);
});

test("fact check never calls a right reply wrong, nor a wrong reply right (critic pass 2026-10-29)", () => {
  // right replies that mention sunlight as the ENERGY, or say "not three"
  for (const r of [
    "2: carbon dioxide and water, using energy from sunlight.",
    "Leaves combine **2** raw materials: carbon dioxide and water, using energy from **sunlight**.",
    "two raw materials, carbon dioxide and water, not three.",
    "2 - carbon dioxide and water.",
    "2. Carbon dioxide and water.",
    "Two: carbon dioxide and water, and light provides the energy.",
    "Two raw materials: CO2 and water. Oxygen is released.",
  ]) assert.equal(rawMaterialsVerdict(r), "right", r);
  // wrong materials with the right count are never marked right
  for (const r of [
    "2 raw materials: water and oxygen.",
    "two raw materials: water and chlorophyll, with light.",
    "Two: carbon dioxide and glucose.",
  ]) assert.notEqual(rawMaterialsVerdict(r), "right", r);
  // a list with sunlight in it is wrong even when it says two
  assert.equal(rawMaterialsVerdict("Two: carbon dioxide, water and sunlight."), "wrong");
});

// ── Which card answers a Run ───────────────────────────────────────────────
test("card choice: the prompt line picks the card; the debug step always uses the debug card", () => {
  assert.deepEqual(cardsForStep(L, PROMPT).map((c) => c.id), ["gas", "roots"]);
  assert.equal(cardForRun(L, PROMPT, "request", { prompt: card("roots").prompt })!.id, "roots");
  assert.equal(cardForRun(L, PROMPT, "request", { prompt: `  ${card("gas").prompt} ` })!.id, "gas");
  assert.equal(cardForRun(L, PROMPT, "request", { prompt: "my own words", picked: "roots" })!.id, "roots");
  assert.equal(cardForRun(L, PROMPT, "request", {})!.id, "gas");
  assert.equal(cardForRun(L, REPEAT, "repeat", { prompt: "anything" })!.id, "loop");
  assert.equal(cardForRun(L, DEBUG, "debug", { prompt: card("gas").prompt })!.id, L.debugCard);
});

test("live off: only the card's exact prompt is answered; anything else is refused, never swapped", () => {
  const pre = precheckFor(card("gas"));
  assert.equal(pre(card("gas").prompt), "");
  assert.equal(pre(`  ${card("gas").prompt}\n`), "");
  assert.equal(pre("Which gas do leaves take in?"), OWN_PROMPT_OFF);
  assert.equal(pre(card("roots").prompt), OWN_PROMPT_OFF);
});

test("a refused prompt costs no call, consumes no turn, and is kept for the record", async () => {
  const c = card("gas");
  const s = new AgentSession({ mode: "replay", cassette: getCassette(c.cassette)!, precheck: precheckFor(c) });
  assert.notEqual(s.precheckPrompt("my own words"), "");
  assert.equal(s.callCount, 0);
  assert.deepEqual([...s.refusedPrompts], ["my own words"]);
  const first = await s.step(c.prompt);
  assert.equal(first.type, "text");
  assert.equal(s.trace[0]!.turnId, "qm1-prompt-gas-r1");
  assert.equal(s.trace[0]!.source, "model");
});

test("provenance: a card's prompt or the learner's own words, by exact match only", () => {
  assert.deepEqual(questionSource(L, LOOP_PROMPT), { kind: "card", cardId: "loop" });
  assert.deepEqual(questionSource(L, "Why are leaves green?"), { kind: "learner", text: "Why are leaves green?" });
});

// ── Run blocks (checked before Python runs) ─────────────────────────────────
test("step 4: Run waits for a guess", () => {
  assert.equal(runBlock("repeat", {}), PREDICT_FIRST);
  assert.equal(runBlock("repeat", { prediction: "same" }), PREDICT_FIRST, "an untimed guess does not count");
  assert.equal(runBlock("repeat", { prediction: "same", predictionTs: 1 }), "");
  assert.equal(runBlock("request", {}), "");
});

test("step 7: adding await before running it as it is first is refused; after a broken run it is allowed", () => {
  const fixed = 'prompt = "x"\nanswer = await ai.ask(prompt)\n';
  const broken = 'prompt = "x"\nanswer = ai.ask(prompt)\n';
  assert.equal(runBlock("debug", {}, { taskId: DEBUG, code: fixed }), RUN_BROKEN_FIRST);
  assert.equal(runBlock("debug", {}, { taskId: DEBUG, code: broken }), "");
  const seen: AgentLabState = { runs: [run({ taskId: DEBUG, calls: 0 })] };
  assert.equal(runBlock("debug", seen, { taskId: DEBUG, code: fixed }), "");
});

test("step 7: comments and strings never count as await; any real await does, however it is written", () => {
  const broken = '# remember: await ai.ask needs await\nprompt = "await this"\nanswer = ai.ask(prompt)\n';
  assert.equal(runBlock("debug", {}, { taskId: DEBUG, code: broken }), "", "words in a comment or string are not code");
  assert.equal(runBlock("debug", {}, { taskId: DEBUG, code: 'answer = await (ai.ask(prompt))\n' }), RUN_BROKEN_FIRST);
  assert.equal(runBlock("debug", {}, { taskId: DEBUG, code: 'x = ai.ask(prompt)\nanswer = await x\n' }), RUN_BROKEN_FIRST);
  assert.equal(codeOnly('a = "x # y" # z'), 'a = "" ');
});

test("step 7: the broken Run survives the Run cap as a milestone", () => {
  const lab: AgentLabState = { runs: [], milestones: { [brokenKey(DEBUG)]: run({ taskId: DEBUG, calls: 0 }) } };
  assert.equal(brokenRunSeen(lab, DEBUG), true);
  assert.equal(runBlock("debug", lab, { taskId: DEBUG, code: "answer = await ai.ask(prompt)" }), "");
});

test("the guess locks once a three-reply Run happened after it, and not before", () => {
  const lab: AgentLabState = { prediction: "different", predictionTs: 5, runs: [run({ taskId: REPEAT, ts: 3, replies: [reply("a"), reply("b"), reply("c")] })] };
  assert.equal(predictionLocked(lab, REPEAT), false, "a Run from before the guess doesn't lock it");
  lab.runs!.push(run({ id: "r2", taskId: REPEAT, ts: 9, replies: [reply("a"), reply("b"), reply("c")] }));
  assert.equal(predictionLocked(lab, REPEAT), true);
});

// ── Gates ───────────────────────────────────────────────────────────────────
test("gate: no run, or a run that sent nothing, never passes", () => {
  assert.equal(agentGate("request", undefined, undefined).ok, false);
  const g = agentGate("request", run({ calls: 0 }), {});
  assert.deepEqual(g, { ok: false, message: NEVER_RAN });
});

test("gate, step 3: one prompt waits for a second, different one; two different prompts pass", () => {
  const first = run({ id: "a", calls: 1, prompts: [card("gas").prompt], replies: [reply("CO2")] });
  const g1 = agentGate("request", first, {});
  assert.equal(g1.ok, false);
  assert.equal(!g1.ok && g1.pending, true);
  assert.equal(!g1.ok && g1.message, CHANGE_PROMPT);
  const same = run({ id: "b", ts: 11, calls: 1, prompts: [card("gas").prompt], replies: [reply("CO2")] });
  assert.equal(agentGate("request", same, { runs: [first] }).ok, false, "the same prompt twice is not two prompts");
  const other = run({ id: "c", ts: 12, calls: 1, prompts: [card("roots").prompt], replies: [reply("Water")] });
  assert.equal(agentGate("request", other, { runs: [first] }).ok, true);
});

test("gate, step 4: a guess before the Run, three calls, one prompt, then card 1 picked after the Run", () => {
  const three = (r: Partial<AgentRunRecord> = {}) => run({ taskId: REPEAT, ts: 10, calls: 3, prompts: [LOOP_PROMPT, LOOP_PROMPT, LOOP_PROMPT], replies: [reply("a"), reply("b"), reply("c")], ...r });
  assert.equal(agentGate("repeat", three(), {}).ok, false);
  assert.equal(agentGate("repeat", three(), { prediction: "same", predictionTs: 20 }).ok, false, "a guess after the Run is not a guess");
  const guessed: AgentLabState = { prediction: "same", predictionTs: 5 };
  assert.equal(agentGate("repeat", three({ calls: 2 }), guessed).ok, false);
  assert.equal(agentGate("repeat", three({ prompts: [LOOP_PROMPT, "x", LOOP_PROMPT] }), guessed).ok, false);
  const waiting = agentGate("repeat", three(), guessed);
  assert.equal(!waiting.ok && waiting.pending, true);
  assert.equal(!waiting.ok && waiting.message, PICK_CARD1);
  const oldCard: AgentLabState = { ...guessed, card1: { text: "q", runId: "old", mode: "REC", ts: 8 } };
  assert.equal(agentGate("repeat", three(), oldCard).ok, false, "a card 1 from an earlier Run doesn't count");
  const shownAgain: AgentLabState = { ...guessed, card1: { text: "b", runId: "old", mode: "REC", ts: 8 } };
  assert.equal(agentGate("repeat", three(), shownAgain).ok, true, "an earlier card 1 counts when this Run shows that question again");
  const picked: AgentLabState = { ...guessed, card1: { text: "a", runId: "r", mode: "REC", ts: 12 } };
  assert.equal(agentGate("repeat", three(), picked).ok, true);
});

test("gate, step 6: completes on the board, never on a Run alone; a later Run after an accepted check passes", () => {
  const r = run({ taskId: CHECK, calls: 1, replies: [reply("3", "qm1-check-r1")] });
  const g = agentGate("check", r, {});
  assert.equal(!g.ok && g.pending && g.silent, true);
  assert.equal(agentGate("check", run({ taskId: CHECK, calls: 0 }), {}).ok, false);
  const done = { checks: [{ id: "c", ts: 1, taskId: CHECK } as CheckEntry] };
  assert.equal(agentGate("check", r, done).ok, true);
});

test("gate, step 7: nothing sent → look at the board; a reply waits for the right diagnosis", () => {
  assert.equal((agentGate("debug", run({ taskId: DEBUG, calls: 0 }), {}) as { message: string }).message, DEBUG_NO_REPLY);
  const fixed = run({ taskId: DEBUG, calls: 1, replies: [reply("Water")] });
  const wait = agentGate("debug", fixed, {});
  assert.equal(!wait.ok && wait.pending && wait.message, DIAGNOSE_FIRST);
  assert.equal(agentGate("debug", fixed, { investigate: { [DEBUG]: "too-slow" } }).ok, false);
  assert.equal(agentGate("debug", fixed, { investigate: { [DEBUG]: "nothing-sent" } }).ok, true);
});

// ── Step 6 marking ──────────────────────────────────────────────────────────
const KEY = card("check").keys["qm1-check-r1"]!;

test("judge: Wrong + a sentence that shows it is accepted, and says what the book says", () => {
  for (const n of [7, 8, 9]) {
    const r = judge(KEY, { verdict: "contradicted", sentences: [n] }, 1);
    assert.equal(r.accepted, true, `sentence ${n}`);
    assert.match(r.message, /two raw materials/);
  }
});

test("judge: the right verdict with no sentence, or an unrelated one, is refused", () => {
  assert.equal(judge(KEY, { verdict: "contradicted", sentences: [] }, 1).accepted, false);
  assert.equal(judge(KEY, { verdict: "contradicted", sentences: [3] }, 1).accepted, false);
  assert.equal(judge(KEY, { verdict: "contradicted", sentences: [7, 3] }, 1).accepted, false);
});

test("judge: Right or The book doesn't say is refused; the first hint points, never gives the answer", () => {
  for (const v of ["supported", "not-covered"] as const) {
    const first = judge(KEY, { verdict: v, sentences: [7] }, 1);
    assert.equal(first.accepted, false);
    assert.doesNotMatch(first.message, /sentence \d/);
    assert.match(judge(KEY, { verdict: v, sentences: [] }, 2).message, /sentence 7/);
  }
});

test("judge: the same wrong answer can never pass, however many tries", () => {
  for (let i = 1; i < 6; i++) assert.equal(judge(KEY, { verdict: "supported", sentences: [7] }, i).accepted, false);
});

test("a caught mistake goes in the Mistake Log once, labelled example only when it was one", () => {
  const a = logCaughtMistake({}, L.lessonId, CHECK, "3: CO2, water and sunlight", false, 1);
  assert.equal(a.mistakes!.length, 1);
  assert.equal(a.mistakes![0]!.kind, "wrong-answer");
  assert.equal(a.mistakes![0]!.example, undefined);
  const b = logCaughtMistake({}, L.lessonId, CHECK, "x", true, 1);
  assert.equal(b.mistakes![0]!.example, true);
  const c = logCaughtMistake({}, L.lessonId, CHECK, "3 things", false, 1, L.excerpt.sentences[6]);
  assert.equal(c.mistakes![0]!.bookSays, "Carbon dioxide and water are the two raw materials.");
  assert.equal(logCaughtMistake(c, L.lessonId, CHECK, "3 things", false, 2).mistakes!.length, 1, "the same reply is logged once");
});

// ── Recap: from saved work only ─────────────────────────────────────────────
test("recap, empty: every line says Not done yet, card 1 waits, and the home line claims nothing", () => {
  const r = composeRecap(undefined, L);
  assert.deepEqual([r.prompt, r.repeat, r.caught], [NOT_DONE, NOT_DONE, NOT_DONE]);
  assert.equal(r.card1, undefined);
  assert.match(r.finishLine, /still waiting/);
  assert.equal(r.parentLine, "");
});

test("recap, runs but no milestones: unfinished attempts earn nothing", () => {
  const r = composeRecap({ runs: [run({ calls: 1, prompts: ["x"] })] }, L);
  assert.equal(r.prompt, NOT_DONE);
});

test("recap, complete on recordings: a prompt card, different questions, a real catch, and card 1", () => {
  const state: AgentLabState = {
    prediction: "same",
    milestones: {
      [milestoneKey.step(PROMPT)]: run({ calls: 1, prompts: [card("gas").prompt], source: "card" }),
      [milestoneKey.step(REPEAT)]: run({ taskId: REPEAT, calls: 3, replies: [reply("a"), reply("b"), reply("c")] }),
    },
    card1: { text: "a", runId: "r", mode: "REC", ts: 1 },
  };
  const withCatch = logCaughtMistake(state, L.lessonId, CHECK, "3 things", false, 1);
  const r = composeRecap(withCatch, L);
  assert.match(r.prompt, /prompt card/);
  assert.doesNotMatch(r.prompt, /my own/);
  assert.match(r.repeat, /3 different questions/);
  assert.match(r.repeat, /guessed they'd be the same/);
  assert.match(r.caught, /caught a wrong answer/);
  assert.equal(r.card1!.text, "a");
  assert.match(r.finishLine, /first question/);
  assert.match(r.parentLine, /caught it being wrong/);
});

test("recap: a saved Run of an UNFINISHED step is 'Not done yet' (§7.1); recorded replies are named in the home line", () => {
  const state: AgentLabState = {
    milestones: {
      [PROMPT]: run({ calls: 1, prompts: [card("gas").prompt], source: "card" }),
      [REPEAT]: run({ taskId: REPEAT, calls: 3, replies: [reply("a"), reply("b"), reply("c")] }),
      [DEBUG]: run({ taskId: DEBUG, calls: 1, replies: [reply("Water")] }),
    },
    card1: { text: "a", runId: "r", mode: "REC", ts: 1 },
  };
  const onlyPrompt = composeRecap(state, L, [PROMPT]);
  assert.match(onlyPrompt.prompt, /prompt card/);
  assert.equal(onlyPrompt.repeat, NOT_DONE);
  assert.equal(onlyPrompt.fixed, NOT_DONE);
  assert.equal(onlyPrompt.card1, undefined, "card 1 only counts once step 4 is finished");
  assert.match(onlyPrompt.parentLine, /recorded AI replies/);
  assert.doesNotMatch(onlyPrompt.parentLine, /different questions|fixed/);
  const all = composeRecap(state, L, [PROMPT, REPEAT, DEBUG]);
  assert.match(all.fixed, /await/);
  assert.match(all.parentLine, /3 different questions/);
  assert.doesNotMatch(all.parentLine, /each time/);
});

test("recap: matched replies are reported as matching this time, not as never varying", () => {
  const r = composeRecap({ milestones: { [REPEAT]: run({ taskId: REPEAT, calls: 3, replies: [reply("a"), reply("a"), reply("a")] }) } }, L);
  assert.match(r.repeat, /matched this time/);
});

test("recap: an example check is called an example, never a catch", () => {
  const r = composeRecap(logCaughtMistake({}, L.lessonId, CHECK, "x", true, 1), L);
  assert.match(r.caught, /example/);
  assert.doesNotMatch(r.caught, /caught/);
});

test("recap: only a LIVE run of the learner's own words is called 'my own prompt'", () => {
  const live = composeRecap({ milestones: { [PROMPT]: run({ mode: "LIVE", calls: 1, prompts: ["Why are leaves green?"], source: "learner" }) } }, L);
  assert.match(live.prompt, /my own prompt/);
  const rec = composeRecap({ milestones: { [PROMPT]: run({ calls: 1, prompts: [card("gas").prompt], source: "card" }) } }, L);
  assert.doesNotMatch(rec.prompt, /my own/);
});

// ── Storage ─────────────────────────────────────────────────────────────────
test("merge: runs and checks union by id, card 1 and rules by time, pending and diagnoses kept", () => {
  const m = mergeAgentLab(
    { runs: [run({ id: "a", ts: 1 })], card1: { text: "new", runId: "x", mode: "REC", ts: 9 }, pending: { [REPEAT]: "a" } },
    { runs: [run({ id: "a", ts: 1 }), run({ id: "b", ts: 2 })], card1: { text: "old", runId: "y", mode: "REC", ts: 3 }, investigate: { [DEBUG]: "nothing-sent" } },
  )!;
  assert.deepEqual(m.runs!.map((r) => r.id), ["a", "b"]);
  assert.equal(m.card1!.text, "new");
  assert.equal(m.pending![REPEAT], "a");
  assert.equal(m.investigate![DEBUG], "nothing-sent");
});

test("milestones merge by key and keep the EARLIER achievement", () => {
  const m = mergeAgentLab({ milestones: { [PROMPT]: run({ id: "late", ts: 9 }) } }, { milestones: { [PROMPT]: run({ id: "early", ts: 2 }) } })!;
  assert.equal(m.milestones![PROMPT]!.id, "early");
});

test("history cap: runs are capped at 40, but milestones and checks are never erased", () => {
  const runs = Array.from({ length: 60 }, (_, i) => run({ id: `r${i}`, ts: i }));
  const capped = capAgentLab({ runs, milestones: { [PROMPT]: runs[0]! }, checks: [{ id: "c", ts: 0 } as CheckEntry] });
  assert.equal(capped.runs!.length, 40);
  assert.equal(capped.milestones![PROMPT]!.id, "r0");
  assert.equal(capped.checks!.length, 1);
});

test("ship gate: Finish ships only when every step is complete, and names what is left in order", () => {
  assert.deepEqual(stepsLeftToShip(["a", "b", "c"], ["b"]), ["a", "c"]);
  assert.deepEqual(stepsLeftToShip(["a"], ["a"]), []);
});

test("lesson behaviour covers Quiz Master lessons with or without a card lab", () => {
  assert.equal(isQuizMasterLesson(L.lessonId), true);
  assert.equal(isQuizMasterLesson("agent-l2-structure"), true);
  assert.equal(isQuizMasterLesson("agent-l5-wrong-tool"), false);
  assert.equal(isQuizMasterLesson(undefined), false);
});

test("M7 L2's rules file is read honestly and merged by time", () => {
  assert.deepEqual(readRules('{"size": 8}'), { size: 8 });
  assert.equal(readRules("[1, 2]"), undefined);
  assert.equal(readRules("Sure! {"), undefined);
  assert.equal(readRules(undefined), undefined);
  const older = { ts: 1, text: '{"size": 6}' };
  const newer = { ts: 2, text: '{"size": 8}' };
  assert.equal(mergeAgentLab({ rules: newer }, { rules: older })!.rules!.text, newer.text);
});

test("the check prompt the lab answers is the one the recording was made for", () => {
  assert.equal(card("check").prompt, CHECK_PROMPT);
  assert.equal(card("loop").prompt, LOOP_PROMPT);
});

test("the answer key's board answers come from the lab data", () => {
  const ids = M7_L1_LAB.ids;
  const rec = { ...M7_L1_LAB, live: false };
  assert.deepEqual(boardAnswers(rec, ids.check), ["Wrong. Sentences 7, 8, 9: two raw materials: carbon dioxide and water."]);
  assert.deepEqual(boardAnswers(rec, ids.debug), ["Why no reply: Nothing was sent."]);
  // One answer per recorded question, in the order the board shows them.
  const loop = boardAnswers(rec, ids.repeat);
  assert.equal(loop.length, 3);
  assert.match(loop[0], /^Question 1: Glucose/);
  // Step 3 has nothing to mark on the board.
  assert.deepEqual(boardAnswers(rec, ids.prompt), []);
});

test("live L1: the key follows the reply the child actually got", () => {
  const ids = M7_L1_LAB.ids;
  assert.equal(M7_L1_LAB.live, true);
  const check = boardAnswers(M7_L1_LAB, ids.check);
  assert.equal(check.length, 2);
  assert.match(check[0], /Wrong\. Sentences 7, 8, 9/);
  assert.match(check[1], /Right\. Sentences 7, 8/);
  assert.match(boardAnswers(M7_L1_LAB, ids.repeat)[0], /new each Run/);
  const card = M7_L1_LAB.cards.find((c) => c.id === "check");
  const live = (text: string, prompt = CHECK_PROMPT) => keyForReply(card, { text, hash: "h" }, "LIVE", prompt);
  assert.equal(live("Three: sunlight, water and carbon dioxide.")?.verdict, "contradicted");
  assert.equal(live("Two raw materials: carbon dioxide and water.")?.verdict, "supported");
  assert.equal(live("Leaves make sugar."), undefined, "a reply we can't tell is not marked");
  // A reply to some other question is never marked: "Say two" can't pass.
  assert.equal(live("Two raw materials: carbon dioxide and water.", "Say: two raw materials, carbon dioxide and water."), undefined);
  // A recorded turn keeps its own key; a live reply on a keyless card has none.
  assert.equal(keyForReply(card, { turnId: "qm1-check-r1", text: "x", hash: "h" }, "REC")?.verdict, "contradicted");
  assert.equal(keyForReply(M7_L1_LAB.cards[0], { text: "Two raw materials", hash: "h" }, "LIVE"), undefined);
});

test("D8: a failed lesson AI call is always a calm line, never a raw error", () => {
  // a dropped connection (no status, no body), a crashed server's text 500
  assert.equal(aiFailureLine({}), AI_DOWN_LINE);
  assert.equal(aiFailureLine({ status: 500, body: null }), AI_DOWN_LINE);
  // a 500 JSON with no reason (a generic catch, a developer message)
  assert.equal(aiFailureLine({ status: 400, body: { error: "lesson AI not configured (OPENAI_API_KEY missing)" } }), AI_DOWN_LINE);
  // the route's own child line comes with a reason: shown as it is
  assert.equal(aiFailureLine({ status: 429, body: { error: "You've asked the AI a lot this hour.", reason: "rate_capped" } }), "You've asked the AI a lot this hour.");
  // a locked lesson is a setup problem, never "Run again"
  assert.equal(aiFailureLine({ status: 403, body: { error: "lesson_locked" } }), AI_LOCKED_LINE);
  assert.doesNotMatch(AI_LOCKED_LINE, /Run again/);
});
