/**
 * handleLessonAi: every gate and every error shape, with the provider, flag
 * store, room switch and counters faked. No network, no key.
 */
import { test } from "node:test";
import assert from "node:assert/strict";
import {
  handleLessonAi,
  buildMessages,
  buildTools,
  LessonAiBody,
  LIVE_LESSON_RE,
  MSG,
  type Deps,
  type Provider,
  type CompleteArgs,
  type Who,
} from "./lessonAi.js";

const PAID: Who = { role: "student", studentId: "s1", classId: "c1", type: "paid", projectId: "agent-l1-full-command", unlockedProjects: ["agent-l1-full-command", "agent-l5-wrong-tool"] };
const DEMO: Who = { role: "student", studentId: "s2", classId: "c2", type: "demo", projectId: "agent-l1-full-command", unlockedProjects: [] };
const TEACHER: Who = { role: "teacher", userId: "t1" };
const body = (over: Record<string, unknown> = {}) => ({ projectId: "agent-l1-full-command", taskId: "first-call", kind: "text", prompt: "Write one quiz question about photosynthesis.", ...over });

function fakeProvider(opts: { flagIn?: boolean; flagOut?: boolean; moderationDown?: boolean; text?: string | null; toolCall?: { name: string; argsJson: string } | null; slowMs?: number; throws?: boolean } = {}) {
  const calls: CompleteArgs[] = [];
  const moderated: string[][] = [];
  let modCount = 0;
  const p: Provider = {
    async moderate(texts) {
      moderated.push(texts);
      if (opts.moderationDown) throw new Error("moderation down");
      modCount += 1;
      return modCount === 1 ? !!opts.flagIn : !!opts.flagOut;
    },
    async complete(args) {
      calls.push(args);
      if (opts.throws) throw new Error("provider exploded");
      if (opts.slowMs) await new Promise((r) => setTimeout(r, opts.slowMs));
      return { text: opts.text === undefined ? "What do plants need for photosynthesis?" : opts.text, toolCall: opts.toolCall ?? null, promptTokens: 100, completionTokens: 50 };
    },
  };
  return { p, calls, moderated };
}

function deps(over: Partial<Deps> = {}, provider: Provider | null = fakeProvider().p): Deps {
  return {
    provider,
    liveFlag: async () => true,
    roomLiveOff: async () => false,
    dailyCount: async () => 0,
    hourly: () => ({ ok: true }),
    now: () => 0,
    ...over,
  };
}

test("only Quiz Master lessons", () => {
  assert.ok(LIVE_LESSON_RE.test("agent-l1-full-command"));
  assert.ok(LIVE_LESSON_RE.test("m8-l10-ship-day"));
  assert.ok(!LIVE_LESSON_RE.test("hero-comic-studio"));
  assert.ok(!LIVE_LESSON_RE.test("blip-l1-hatch"));
});

test("a non-Quiz-Master project is refused before anything else", async () => {
  const o = await handleLessonAi(body({ projectId: "hero-comic-studio" }), TEACHER, deps());
  assert.equal(o.http, 400);
  assert.equal(o.log, null);
});

test("an invalid body is a 400, not a step", async () => {
  const o = await handleLessonAi({ projectId: "agent-l1-full-command" }, PAID, deps());
  assert.equal(o.http, 400);
});

test("a paid student needs the lesson unlocked; a demo student only their own lesson", async () => {
  assert.equal((await handleLessonAi(body({ projectId: "agent-l9-build" }), PAID, deps())).http, 403);
  assert.equal((await handleLessonAi(body({ projectId: "agent-l5-wrong-tool" }), PAID, deps())).http, 200);
  assert.equal((await handleLessonAi(body({ projectId: "agent-l2-structure" }), DEMO, deps())).http, 403);
});

test("students are refused while LESSON_AI_LIVE is off; teachers are not", async () => {
  const { p, calls } = fakeProvider();
  const off = deps({ liveFlag: async () => false }, p);
  const s = await handleLessonAi(body(), PAID, off);
  assert.deepEqual(s.body, { kind: "error", status: 503, message: MSG.liveOff });
  assert.equal(s.log?.outcome, "off");
  assert.equal(calls.length, 0, "no provider call when off");
  const t = await handleLessonAi(body(), TEACHER, off);
  assert.equal((t.body as { kind: string }).kind, "text");
});

test("a flag-store failure reads as off (safe default)", async () => {
  const o = await handleLessonAi(body(), PAID, deps({ liveFlag: async () => { throw new Error("db"); } }));
  assert.equal((o.body as { status: number }).status, 503);
});

test("the room switch turns a student off; a missing column reads as not-off", async () => {
  const off = await handleLessonAi(body(), PAID, deps({ roomLiveOff: async () => true }));
  assert.equal((off.body as { status: number }).status, 503);
  const missing = await handleLessonAi(body(), PAID, deps({ roomLiveOff: async () => { throw new Error("column live_ai_off does not exist"); } }));
  assert.equal((missing.body as { kind: string }).kind, "text");
});

test("budget: hourly and daily caps give the friendly 429 step, and the daily read failing is fail-closed", async () => {
  const hourly = await handleLessonAi(body(), PAID, deps({ hourly: () => ({ ok: false }) }));
  assert.deepEqual(hourly.body, { kind: "error", status: 429, message: MSG.budget });
  const daily = await handleLessonAi(body(), PAID, deps({ dailyCount: async () => 400 }));
  assert.equal((daily.body as { status: number }).status, 429);
  const broken = await handleLessonAi(body(), PAID, deps({ dailyCount: async () => { throw new Error("db"); } }));
  assert.deepEqual(broken.body, { kind: "error", status: 503, message: MSG.busy });
});

test("the teacher has their own hourly key", async () => {
  const keys: string[] = [];
  await handleLessonAi(body(), TEACHER, deps({ hourly: (k) => { keys.push(k); return { ok: true }; } }));
  await handleLessonAi(body(), PAID, deps({ hourly: (k) => { keys.push(k); return { ok: true }; } }));
  assert.deepEqual(keys, ["lessonai:t:t1", "lessonai:s1"]);
});

test("moderation in blocks before the model is called", async () => {
  const { p, calls } = fakeProvider({ flagIn: true });
  const o = await handleLessonAi(body(), PAID, deps({}, p));
  assert.deepEqual(o.body, { kind: "error", status: 400, message: MSG.blocked });
  assert.equal(o.log?.outcome, "blocked_in");
  assert.equal(calls.length, 0);
});

test("moderation in also checks what the child's tool returned", async () => {
  const { p, moderated } = fakeProvider();
  await handleLessonAi(body({ kind: "step", tools: [{ name: "get_chapter_notes", params: ["chapter"] }], toolResult: { tool: "get_chapter_notes", args: { chapter: "4" }, value: "Plants make food in leaves." } }), PAID, deps({}, p));
  assert.deepEqual(moderated[0].slice(0, 2), ["Write one quiz question about photosynthesis.", "Plants make food in leaves."]);
});

test("moderation out blocks a flagged reply", async () => {
  const { p } = fakeProvider({ flagOut: true });
  const o = await handleLessonAi(body(), PAID, deps({}, p));
  assert.deepEqual(o.body, { kind: "error", status: 400, message: MSG.blocked });
  assert.equal(o.log?.outcome, "blocked_out");
});

test("moderation down is fail-closed", async () => {
  const { p, calls } = fakeProvider({ moderationDown: true });
  const o = await handleLessonAi(body(), PAID, deps({}, p));
  assert.deepEqual(o.body, { kind: "error", status: 503, message: MSG.safetyDown });
  assert.equal(calls.length, 0);
});

test("a json call never sets response_format: the model is free to wrap its JSON", async () => {
  const { p, calls } = fakeProvider({ text: "Sure! Here you go: {\"question\": \"Q?\"}" });
  const o = await handleLessonAi(body({ kind: "json" }), PAID, deps({}, p));
  assert.equal((calls[0] as Record<string, unknown>).response_format, undefined);
  assert.deepEqual({ kind: (o.body as { kind: string }).kind, raw: (o.body as { raw: string }).raw }, { kind: "json", raw: "Sure! Here you go: {\"question\": \"Q?\"}" });
});

test("text and json calls send no tools, even if the client sends some", async () => {
  const { p, calls } = fakeProvider();
  await handleLessonAi(body({ kind: "text", tools: [{ name: "get_chapter_notes", params: ["chapter"] }] }), PAID, deps({}, p));
  assert.equal(calls[0].tools, undefined);
});

test("a step call sends the child's tools untyped, and a tool call comes back with its args untouched", async () => {
  const { p, calls } = fakeProvider({ toolCall: { name: "get_chapter_notes", argsJson: "{\"chapter\": 12}" } });
  const o = await handleLessonAi(body({ kind: "step", tools: [{ name: "get_chapter_notes", params: ["chapter"], doc: "Notes for a chapter" }] }), PAID, deps({}, p));
  const tool = (calls[0].tools as { function: { name: string; parameters: { properties: Record<string, unknown> } } }[])[0];
  assert.equal(tool.function.name, "get_chapter_notes");
  assert.deepEqual(tool.function.parameters.properties.chapter, { description: "chapter" });
  assert.equal(calls[0].tool_choice, "auto");
  const b = o.body as { kind: string; tool: string; args: Record<string, unknown> };
  assert.equal(b.kind, "tool_call");
  assert.deepEqual(b.args, { chapter: 12 }, "a number stays a number");
});

test("malformed tool arguments arrive as {} rather than crashing", async () => {
  const { p } = fakeProvider({ toolCall: { name: "post_quiz", argsJson: "{not json" } });
  const o = await handleLessonAi(body({ kind: "step", tools: [{ name: "post_quiz", params: ["to"] }] }), PAID, deps({}, p));
  assert.deepEqual((o.body as { args: unknown }).args, {});
});

test("the tool result becomes a follow-up turn", () => {
  const req = LessonAiBody.parse(body({ kind: "step", tools: [{ name: "get_chapter_notes", params: ["chapter"] }], toolResult: { tool: "get_chapter_notes", args: { chapter: "4" }, value: { notes: "lemon juice" } } }));
  const m = buildMessages(req);
  assert.equal(m.length, 4);
  assert.equal(m[2].role, "assistant");
  assert.equal(m[3].role, "tool");
  assert.equal((m[3] as { content: string }).content, "{\"notes\":\"lemon juice\"}");
  assert.equal(buildTools(LessonAiBody.parse(body({ kind: "text" }))), undefined);
});

test("a slow provider becomes a 504 step; a failing one a 502 step", async () => {
  const prev = process.env.LESSON_AI_DEADLINE_MS;
  process.env.LESSON_AI_DEADLINE_MS = "20";
  try {
    const slow = await handleLessonAi(body(), PAID, deps({}, fakeProvider({ slowMs: 80 }).p));
    assert.deepEqual(slow.body, { kind: "error", status: 504, message: MSG.slow });
    assert.equal(slow.log?.outcome, "timeout");
  } finally {
    if (prev === undefined) delete process.env.LESSON_AI_DEADLINE_MS; else process.env.LESSON_AI_DEADLINE_MS = prev;
  }
  const failing = await handleLessonAi(body(), PAID, deps({}, fakeProvider({ throws: true }).p));
  assert.deepEqual(failing.body, { kind: "error", status: 502, message: MSG.noAnswer });
});

test("no provider configured is a 502 step, not a crash", async () => {
  const o = await handleLessonAi(body(), PAID, deps({}, null));
  assert.equal((o.body as { status: number }).status, 502);
});

test("the log is truncated, priced, and carries the system prompt version", async () => {
  const long = "x".repeat(900);
  const o = await handleLessonAi(body({ prompt: long }), PAID, deps({}, fakeProvider({ text: "y".repeat(900) }).p));
  assert.equal(o.log!.prompt.length, 501);
  assert.equal(o.log!.reply.length, 501);
  assert.equal(o.log!.costMicroUsd, Math.round(100 * 0.15 + 50 * 0.6));
  assert.equal(o.log!.system, "qm-system-1");
  assert.equal(o.log!.outcome, "ok");
  const meta = (o.body as { meta: { costMicroUsd: number; model: string } }).meta;
  assert.equal(meta.costMicroUsd, 45);
});

// ── Fixes from the adversarial critic pass (2026-10-08) ──────────────────

test("moderation in also checks the replayed tool args and the child's tool descriptions", async () => {
  const { p, moderated } = fakeProvider();
  await handleLessonAi(body({ kind: "step", tools: [{ name: "post_quiz", params: ["to"], doc: "posts the quiz" }], toolResult: { tool: "post_quiz", args: { to: "class 7B" }, value: "ok" } }), PAID, deps({}, p));
  assert.ok(moderated[0].includes('post_quiz {"to":"class 7B"}'), "args are moderated");
  assert.ok(moderated[0].includes("post_quiz posts the quiz"), "tool docs are moderated");
});

test("oversized tool args are refused at the schema (cost + injection cap)", async () => {
  const o = await handleLessonAi(body({ kind: "step", toolResult: { tool: "get_chapter_notes", args: { chapter: "x".repeat(3000) }, value: "" } }), PAID, deps());
  assert.equal(o.http, 400);
});

test("a follow-up with no tool list still declares the replayed tool; params are de-duplicated", () => {
  const follow = buildTools(LessonAiBody.parse(body({ kind: "step", toolResult: { tool: "get_chapter_notes", args: { chapter: "4" }, value: "notes" } }))) as { function: { name: string; parameters: { required: string[] } } }[];
  assert.equal(follow[0].function.name, "get_chapter_notes");
  assert.deepEqual(follow[0].function.parameters.required, ["chapter"]);
  const dup = buildTools(LessonAiBody.parse(body({ kind: "step", tools: [{ name: "t", params: ["a", "a", "b"] }] }))) as { function: { parameters: { required: string[] } } }[];
  assert.deepEqual(dup[0].function.parameters.required, ["a", "b"]);
});

test("one tool call per step: parallel tool calls are switched off", async () => {
  const { p, calls } = fakeProvider({ toolCall: { name: "get_chapter_notes", argsJson: "{}" } });
  await handleLessonAi(body({ kind: "step", tools: [{ name: "get_chapter_notes", params: ["chapter"] }] }), PAID, deps({}, p));
  assert.equal(calls[0].parallel_tool_calls, false);
});

test("only calls that reached the model are billable (refusals never extend a lock-out)", async () => {
  const off = await handleLessonAi(body(), PAID, deps({ liveFlag: async () => false }));
  assert.equal(off.log?.billable, false);
  const budget = await handleLessonAi(body(), PAID, deps({ dailyCount: async () => 999 }));
  assert.equal(budget.log?.billable, false);
  const blocked = await handleLessonAi(body(), PAID, deps({}, fakeProvider({ flagIn: true }).p));
  assert.equal(blocked.log?.billable, false);
  const ok = await handleLessonAi(body(), PAID, deps());
  assert.equal(ok.log?.billable, true);
  const out = await handleLessonAi(body(), PAID, deps({}, fakeProvider({ flagOut: true }).p));
  assert.equal(out.log?.billable, true);
  const failing = await handleLessonAi(body(), PAID, deps({}, fakeProvider({ throws: true }).p));
  assert.equal(failing.log?.billable, true, "a failed call may still have been charged");
});

test("the lesson model is its own setting, not the shared OPENAI_MODEL", async () => {
  const prev = process.env.OPENAI_MODEL;
  process.env.OPENAI_MODEL = "some-other-model";
  try {
    const { p, calls } = fakeProvider();
    await handleLessonAi(body(), PAID, deps({}, p));
    assert.equal(calls[0].model, "gpt-4o-mini");
  } finally {
    if (prev === undefined) delete process.env.OPENAI_MODEL; else process.env.OPENAI_MODEL = prev;
  }
});

test("the demo lock uses the same canonical compare as the other student routes", async () => {
  const o = await handleLessonAi(body({ projectId: "agent-l1-full-command" }), { ...DEMO, projectId: "agent-l1-full-command" } as Who, deps());
  assert.equal(o.http, 200);
});
