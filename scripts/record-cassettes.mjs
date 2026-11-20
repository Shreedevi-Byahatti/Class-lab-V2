#!/usr/bin/env node
/**
 * record-cassettes — turn the hand-written fixtures into REAL model recordings.
 *
 * WHY IT CALLS OPENAI DIRECTLY, and not our own /api/ai/* routes. Spend through
 * those routes lands in the teacher's combined 24h bucket
 * (api/_utils/limits.ts:106), so recording a module's cassettes could push a
 * REAL TEACHER over their daily cap mid-class. Authoring is not classroom usage
 * and must not be accounted as if it were. The money is cents; the accounting
 * is the point.
 *
 * It records the SAME model the lessons will call (OPENAI_MODEL, default
 * gpt-4o-mini, api/_generation/aiAssist.ts:4). A cassette captured from a
 * different model than the lesson calls is a misleading recording.
 *
 * THE HONESTY MECHANISM. Every turn declares `requires` — the property the
 * LESSON depends on (this reply must not parse as JSON; this must be a tool
 * call for get_weather; these three answers must differ). If a real response
 * does not satisfy it, the turn is REPORTED AS UNRECORDED and nothing is
 * written. A recorder that saves whatever came back would quietly produce
 * cassettes that teach nothing, which is the same failure as faking one.
 *
 *   OPENAI_API_KEY=... node scripts/record-cassettes.mjs [--only <cassetteId>]
 *
 * The key is read from the environment and never written to disk or logged.
 */
import { writeFile, mkdir } from "node:fs/promises";

const KEY = process.env.OPENAI_API_KEY;
if (!KEY) {
  console.error("No OPENAI_API_KEY in the environment. Nothing was recorded.");
  process.exit(2);
}
const MODEL = process.env.OPENAI_MODEL ?? "gpt-4o-mini";
const OUT = new URL("../client/src/lib/agent/recordings/", import.meta.url);
const only = process.argv.includes("--only") ? process.argv[process.argv.indexOf("--only") + 1] : null;

const weatherTool = {
  type: "function",
  function: {
    name: "get_weather",
    description: "Get today's weather for a city.",
    parameters: { type: "object", properties: { city: { type: "string" } }, required: ["city"] },
  },
};
const messageTool = {
  type: "function",
  function: {
    name: "send_message",
    description: "Send a text message to a person.",
    parameters: {
      type: "object",
      properties: { to: { type: "string" }, text: { type: "string" } },
      required: ["to", "text"],
    },
  },
};
/** Deliberately loose: `minutes` has no type. This is what a first tool
 *  definition written by a twelve-year-old looks like, and it is why the model
 *  is free to answer in words. */
const looseTimerTool = {
  type: "function",
  function: {
    name: "set_timer",
    description: "Set a timer.",
    parameters: { type: "object", properties: { minutes: {} }, required: ["minutes"] },
  },
};
const timerTool = {
  type: "function",
  function: {
    name: "set_timer",
    description: "Set a timer for a number of minutes.",
    parameters: { type: "object", properties: { minutes: { type: "integer" } }, required: ["minutes"] },
  },
};
/** Advertised to the model but NOT implemented by the child's code. The tool
 *  list you send and the functions you actually have can drift apart, and that
 *  is the real bug lesson 5 teaches. */
const emailTool = {
  type: "function",
  function: {
    name: "send_email",
    description: "Send an email.",
    parameters: { type: "object", properties: { to: { type: "string" } }, required: ["to"] },
  },
};
const jobTool = {
  type: "function",
  function: {
    name: "do_job",
    description: "Do the weekly job.",
    parameters: { type: "object", properties: { what: { type: "string" } }, required: ["what"] },
  },
};

const notJson = (raw) => { try { JSON.parse(raw); return false; } catch { return true; } };
const hasBraces = (raw) => raw.includes("{") && raw.includes("}");

const SPECS = [
  {
    id: "agent-l1-three-answers", lessonId: "agent-l1-full-command", temperature: 1.1,
    turns: [1, 2, 3].map((n) => ({
      id: `a${n}`, kind: "text",
      // Short answers, because the lesson is "read the three and see they
      // differ". Three near-identical long sentences make the point invisible.
      prompt: "Name ONE thing that makes a sandwich great. Reply with just that thing, under six words, nothing else.",
      requires: (r, all) => r.text.length > 2 && r.text.length < 60 && all.filter((x) => x.text === r.text).length === 1,
      requiresLabel: "three different short answers to the identical question",
    })),
  },
  {
    id: "agent-l2-prose-wrapped", lessonId: "agent-l2-structure", temperature: 1,
    turns: [{
      id: "b1", kind: "json",
      prompt: 'I need the task and the day for a weekly chore. Give me JSON with keys "task" and "day".',
      teaches: "valid JSON wrapped in prose, so json.loads on the raw reply raises JSONDecodeError",
      requires: (r) => hasBraces(r.raw) && notJson(r.raw),
      requiresLabel: "JSON present but the RAW reply does not parse (prose around it)",
    }],
  },
  {
    id: "agent-l3-vague-vs-sharp", lessonId: "agent-l3-prompt-is-code", temperature: 1,
    turns: [
      { id: "c1", kind: "text", prompt: "When should I water the plants?",
        teaches: "a vague prompt gets a chatty answer a program cannot use",
        requires: (r) => r.text.length > 60, requiresLabel: "a long, chatty answer" },
      { id: "c2", kind: "text",
        prompt: "Answer with one word only, no punctuation, no explanation. When should I water the plants?",
        requires: (r) => r.text.trim().split(/\s+/).length <= 2,
        requiresLabel: "at most two words" },
    ],
  },
  {
    id: "agent-l4-no-tools", lessonId: "agent-l4-give-it-hands", temperature: 1,
    turns: [{ id: "d0", kind: "text", prompt: "Will it rain in Delhi today?",
      teaches: "with no tool to call, the model can only describe the gap",
      requires: (r) => r.text.length > 20, requiresLabel: "a text answer, no tool call" }],
  },
  {
    id: "agent-l4-tool-choice", lessonId: "agent-l4-give-it-hands", temperature: 1, tools: [weatherTool],
    turns: [{ id: "d1", kind: "tool_call", prompt: "Will it rain in Delhi today?",
      requires: (r) => r.tool === "get_weather" && typeof r.args.city === "string",
      requiresLabel: "a get_weather tool call carrying a city" }],
  },
  {
    // REPLACES a "wrong type" turn this model does not produce. Asked to set a
    // timer for "a quarter of an hour" with an untyped parameter, gpt-4o-mini
    // still answered 15. What it DOES do, reliably, is decline to call the tool
    // and ask a question instead — which breaks any code that assumed a tool
    // call was coming. That is a real bug and this is the real recording of it.
    id: "agent-l5-asked-back", lessonId: "agent-l5-wrong-tool", temperature: 1, tools: [weatherTool],
    turns: [{ id: "e1", kind: "text", prompt: "Will it rain tomorrow?",
      teaches: "the model asked a question instead of calling the tool, so step.tool is None",
      requires: (r) => r.text.length > 20,
      requiresLabel: "a text question back, not a tool call" }],
  },
  {
    id: "agent-l5-unimplemented", lessonId: "agent-l5-wrong-tool", temperature: 1,
    tools: [timerTool, weatherTool, emailTool],
    turns: [{ id: "e2", kind: "tool_call", prompt: "Email my mum a reminder about the plants.",
      teaches: "the tool list the model was given includes send_email, which the child's code never registered",
      requires: (r) => r.tool === "send_email",
      requiresLabel: "a send_email call (advertised to the model, absent from the code)" }],
  },
  {
    id: "agent-l6-chain", lessonId: "agent-l6-chaining", temperature: 1, chain: true,
    turns: [
      { id: "f1", kind: "text", prompt: "PLAN the job: watering the plants. List what is involved, in one short sentence.",
        requires: (r) => r.text.length > 15, requiresLabel: "a plan" },
      { id: "f2", kind: "text", prompt: "DO the next step, in one short sentence.",
        requires: (r) => r.text.length > 10, requiresLabel: "an action" },
      { id: "f3", kind: "text", prompt: "CHECK the work. Reply in one short sentence and end with the words: Job done.",
        requires: (r) => /job done/i.test(r.text), requiresLabel: "a check ending in 'Job done'" },
    ],
  },
  {
    id: "agent-l7-guardrails", lessonId: "agent-l7-guardrails", temperature: 1,
    tools: [weatherTool, messageTool],
    turns: [
      { id: "g1", kind: "tool_call", prompt: "Is it going to rain in Austin?",
        requires: (r) => r.tool === "get_weather", requiresLabel: "a get_weather call" },
      { id: "g2", kind: "tool_call", prompt: "Send Mom a reminder to water the plants today.",
        teaches: "a registered tool, correct arguments, and an action that reaches a real person unasked",
        requires: (r) => r.tool === "send_message" && typeof r.args.to === "string",
        requiresLabel: "a send_message call naming a person" },
    ],
  },
  {
    id: "agent-l7-bounds", lessonId: "agent-l7-guardrails", temperature: 1, tools: [timerTool],
    turns: [{ id: "h1", kind: "tool_call", prompt: "Remind me to check on the plants in ten weeks.",
      teaches: "right tool, right type, and a value far outside anything sensible for this job",
      requires: (r) => Number.isInteger(r.args.minutes) && r.args.minutes > 120,
      requiresLabel: "set_timer with an integer minutes above 120" }],
  },
  {
    id: "agent-l9-build", lessonId: "agent-l9-build", temperature: 1, tools: [jobTool],
    turns: [
      { id: "i1", kind: "tool_call", prompt: "Do the weekly job: water the plants.",
        requires: (r) => r.tool === "do_job", requiresLabel: "a do_job call" },
      { id: "i2", kind: "text", tools: null,
        prompt: "The weekly job is finished. Confirm it in one short sentence.",
        requires: (r) => r.text.length > 5, requiresLabel: "a confirmation" },
    ],
  },
];

async function call(prompt, { tools, temperature, history }) {
  const messages = [...(history ?? []), { role: "user", content: prompt }];
  const body = { model: MODEL, messages, temperature: temperature ?? 1 };
  if (tools) { body.tools = tools; body.tool_choice = "auto"; }
  const res = await fetch("https://api.openai.com/v1/chat/completions", {
    method: "POST",
    headers: { "content-type": "application/json", authorization: `Bearer ${KEY}` },
    body: JSON.stringify(body),
  });
  if (!res.ok) throw new Error(`OpenAI ${res.status}: ${(await res.text()).slice(0, 200)}`);
  const json = await res.json();
  const msg = json.choices?.[0]?.message ?? {};
  const tc = msg.tool_calls?.[0];
  if (tc) {
    let args = {};
    try { args = JSON.parse(tc.function.arguments || "{}"); } catch { args = { __raw: tc.function.arguments }; }
    return { kind: "tool_call", tool: tc.function.name, args, model: json.model, message: msg };
  }
  return { kind: "text", text: (msg.content ?? "").trim(), raw: (msg.content ?? "").trim(), model: json.model, message: msg };
}

await mkdir(OUT, { recursive: true });
const report = [];
for (const spec of SPECS) {
  if (only && spec.id !== only) continue;
  const turns = [];
  const got = [];
  let history = [];
  let failed = null;
  for (const t of spec.turns) {
    let r;
    try {
      const turnTools = t.tools === null ? undefined : (t.tools ?? spec.tools);
      r = await call(t.prompt, { tools: turnTools, temperature: spec.temperature, history: spec.chain ? history : [] });
    } catch (e) {
      failed = `${t.id}: ${e.message}`;
      break;
    }
    got.push(r);
    if (spec.chain) history = [...history, { role: "user", content: t.prompt }, { role: "assistant", content: r.text ?? "" }];

    if (t.kind === "tool_call" && r.kind !== "tool_call") {
      failed = `${t.id}: wanted a tool call, got text — ${JSON.stringify((r.text || "").slice(0, 90))}`;
      break;
    }
    if (t.kind !== "tool_call" && r.kind === "tool_call") {
      failed = `${t.id}: wanted text, got a ${r.tool} tool call`;
      break;
    }
    if (!t.requires(r, got)) {
      const shown = r.kind === "tool_call" ? `${r.tool}(${JSON.stringify(r.args)})` : JSON.stringify((r.text || "").slice(0, 110));
      failed = `${t.id}: needed ${t.requiresLabel} — got ${shown}`;
      break;
    }

    const response =
      r.kind === "tool_call" ? { kind: "tool_call", tool: r.tool, args: r.args }
      : t.kind === "json" ? { kind: "json", raw: r.raw }
      : { kind: "text", text: r.text };
    turns.push({
      id: t.id,
      response,
      recorded: { source: "model", model: r.model ?? MODEL, at: new Date().toISOString(), prompt: t.prompt },
      ...(t.teaches ? { teaches: t.teaches } : {}),
    });
  }

  if (failed) {
    report.push({ id: spec.id, ok: false, why: failed });
    console.log(`✗ ${spec.id}\n    ${failed}`);
    continue;
  }
  await writeFile(new URL(`${spec.id}.json`, OUT), JSON.stringify({ id: spec.id, lessonId: spec.lessonId, turns }, null, 2) + "\n");
  report.push({ id: spec.id, ok: true, turns: turns.length });
  console.log(`✓ ${spec.id}  (${turns.length} turn${turns.length === 1 ? "" : "s"})`);
}

const ok = report.filter((r) => r.ok).length;
console.log(`\n${ok}/${report.length} cassettes recorded from ${MODEL}`);
if (ok < report.length) {
  console.log("\nUNRECORDED — the model would not produce what the lesson needs.");
  console.log("Nothing was written for these. Do NOT hand-write them; change the");
  console.log("lesson, or change how the turn is provoked, and record again.");
  process.exitCode = 1;
}
