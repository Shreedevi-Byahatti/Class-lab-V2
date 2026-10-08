/**
 * Live AI for Quiz Master lessons (Grades 6-8, Modules 7-8).
 *
 * Design: docs/ai-studio/g6-8/phase1-live-ai-design.md (amends ADR-003 P1).
 *
 * ONE handler, two thin routes: POST /api/play/ai/lesson (students) and
 * POST /api/ai/lesson (teachers and the teacher preview). Everything the handler
 * touches outside itself (the model provider, the flag store, the room switch,
 * the daily count, the hourly limiter) is passed in, so every gate is unit-tested
 * without a network (lessonAi.test.ts).
 *
 * The response is a CassetteResponse, the exact shape the replay player already
 * returns (client/src/lib/agent/cassette.ts), so a live step and a recorded step
 * are read by the same client code.
 *
 * What it deliberately does NOT do, matching AgentSession's rules: it never
 * repairs the model's output. A "json" call sets no response_format, because the
 * Module 7 lesson 3 surprise IS the model wrapping its JSON in a friendly
 * sentence; tool arguments are passed through exactly as produced.
 */
import { z } from "zod";
import OpenAI from "openai";
import { DeadlineExceeded, withDeadline } from "./aiCharge.js";
import { canonicalProjectId } from "./projectAlias.js";

// ── Request / response contract ─────────────────────────────────────────
const IDENT = /^[A-Za-z_][A-Za-z0-9_]{0,63}$/;

export const LessonAiBody = z.object({
  projectId: z.string().min(1).max(120),
  taskId: z.string().min(1).max(120),
  kind: z.enum(["text", "json", "step"]),
  prompt: z.string().min(1).max(4000),
  tools: z
    .array(
      z.object({
        name: z.string().regex(IDENT),
        params: z.array(z.string().regex(IDENT)).max(8),
        doc: z.string().max(300).optional(),
      }),
    )
    .max(8)
    .optional(),
  /** The "feed the result back" follow-up (M7 L5): the tool call the model made
   *  and what the child's function returned. */
  toolResult: z
    .object({
      tool: z.string().regex(IDENT),
      // Capped: these args are replayed to the model as an assistant turn, so
      // unbounded args are both billed tokens and an injection surface.
      args: z.record(z.unknown()).refine((a) => safeStringify(a).length <= 2000, "toolResult.args too large"),
      value: z.unknown(),
    })
    .optional(),
});
export type LessonAiRequest = z.infer<typeof LessonAiBody>;

export type LessonAiStep =
  | { kind: "text"; text: string }
  | { kind: "json"; raw: string }
  | { kind: "tool_call"; tool: string; args: Record<string, unknown> }
  | { kind: "error"; status: number; message: string };

export type LessonAiMeta = { ms: number; costMicroUsd: number; model: string };

/** Only the Quiz Master lessons get live AI. A guard on the id pattern, not a
 *  catalog lookup: the API imports no client catalog. */
export const LIVE_LESSON_RE = /^(agent|m8)-l\d+(-|$)/;

// ── Words the child sees when something stops the call ──────────────────
// Kept here so the client, the tests and the lesson copy can all point at one
// place. Plain, never shaming (ADR-003 D5.1).
export const MSG = {
  liveOff: "Live AI is off right now. The recorded run still works.",
  budget: "You've used today's live AI. The recorded run still works.",
  blocked: "Blocked by the safety filter. Try asking about your quiz.",
  safetyDown: "The safety check isn't available. The recorded run still works.",
  slow: "The AI took too long to answer. Try again.",
  noAnswer: "The AI didn't answer. Try again.",
  busy: "Live AI is busy. The recorded run still works.",
} as const;

// ── The system prompt (ADR-003 D5.2) ────────────────────────────────────
export const LESSON_AI_SYSTEM_VERSION = "qm-system-1";
export const LESSON_AI_SYSTEM = [
  "You are the AI inside a coding lesson for students aged 11 to 14 in India (Classes 6 to 8).",
  "The student is building Quiz Master: a program that writes revision quizzes from a textbook chapter.",
  "Answer at a Class 6-8 level, briefly. Follow the student's instructions about the shape of the answer.",
  "Stay on schoolwork, quizzes and the chapter. If asked about anything else, reply only:",
  "\"Let's stay on your quiz.\"",
  "Never ask for or repeat personal details (full names, phone numbers, addresses, schools, photos).",
  "Never produce content that is unsafe or unsuitable for children.",
].join(" ");

// ── Provider (OpenAI by default; faked in tests) ────────────────────────
export type ChatMessage =
  | { role: "system" | "user"; content: string }
  | { role: "assistant"; content: null; tool_calls: { id: string; type: "function"; function: { name: string; arguments: string } }[] }
  | { role: "tool"; tool_call_id: string; content: string };

export type CompleteArgs = {
  model: string;
  messages: ChatMessage[];
  temperature: number;
  max_tokens: number;
  tools?: unknown[];
  tool_choice?: "auto";
  /** One tool call per step: the child's code handles one step at a time. */
  parallel_tool_calls?: false;
};
export type CompleteResult = {
  text: string | null;
  toolCall: { name: string; argsJson: string } | null;
  promptTokens: number;
  completionTokens: number;
};
export type Provider = {
  /** true when ANY of the texts is flagged. Throws when moderation is down. */
  moderate(texts: string[]): Promise<boolean>;
  complete(args: CompleteArgs): Promise<CompleteResult>;
};

export function openAiProvider(apiKey: string): Provider {
  // No SDK retries: a retried call keeps billing after our deadline gave up on
  // it. The client timeout backs up the per-call deadlines below.
  const c = new OpenAI({ apiKey, maxRetries: 0, timeout: LESSON_AI.deadlineMs() + 2_000 });
  return {
    async moderate(texts) {
      const inputs = texts.filter((t) => t.trim().length > 0);
      if (!inputs.length) return false;
      const r = await withDeadline(
        c.moderations.create({ model: "omni-moderation-latest", input: inputs }),
        LESSON_AI.moderationDeadlineMs(),
        "moderation timed out",
      );
      return r.results.some((x) => x.flagged);
    },
    async complete(args) {
      const r = await c.chat.completions.create(args as unknown as OpenAI.Chat.ChatCompletionCreateParamsNonStreaming);
      const msg = r.choices[0]?.message;
      const call = msg?.tool_calls?.[0];
      return {
        text: msg?.content ?? null,
        toolCall: call && call.type === "function" ? { name: call.function.name, argsJson: call.function.arguments } : null,
        promptTokens: r.usage?.prompt_tokens ?? 0,
        completionTokens: r.usage?.completion_tokens ?? 0,
      };
    },
  };
}

// ── Config (env knobs; defaults are placeholders until the Phase 2 harness
//    measures per-lesson call counts — update-plan v2 §5 Phase 2) ───────────
function envNum(name: string, fallback: number): number {
  const v = Number(process.env[name]);
  return Number.isFinite(v) && v >= 0 ? v : fallback;
}
export const LESSON_AI = {
  /** Lesson-only model setting. NOT OPENAI_MODEL (shared with the Concy chat):
   *  the prices below are for this model, and must change together with it. */
  model: () => process.env.LESSON_AI_MODEL ?? "gpt-4o-mini",
  temperature: () => envNum("LESSON_AI_TEMPERATURE", 1),
  maxTokens: () => envNum("LESSON_AI_MAX_TOKENS", 400),
  deadlineMs: () => envNum("LESSON_AI_DEADLINE_MS", 20_000),
  moderationDeadlineMs: () => envNum("LESSON_AI_MODERATION_DEADLINE_MS", 8_000),
  studentPerHour: () => envNum("LESSON_AI_CALLS_PER_HOUR", 120),
  studentPerDay: () => envNum("LESSON_AI_CALLS_PER_DAY", 400),
  teacherPerHour: () => envNum("LESSON_AI_TEACHER_CALLS_PER_HOUR", 200),
  /** Price per token in micro-USD (gpt-4o-mini list price at the time of
   *  writing: $0.15 / 1M input, $0.60 / 1M output). Env-overridable; the Phase 2
   *  harness reports the real ₹ per child per lesson from these. */
  inPerToken: () => envNum("LESSON_AI_PRICE_IN_MICROUSD", 0.15),
  outPerToken: () => envNum("LESSON_AI_PRICE_OUT_MICROUSD", 0.6),
};

// ── Building the call ───────────────────────────────────────────────────
export function buildMessages(req: LessonAiRequest): ChatMessage[] {
  const messages: ChatMessage[] = [
    { role: "system", content: LESSON_AI_SYSTEM },
    { role: "user", content: req.prompt },
  ];
  if (req.kind === "step" && req.toolResult) {
    messages.push({
      role: "assistant",
      content: null,
      tool_calls: [{ id: "call_1", type: "function", function: { name: req.toolResult.tool, arguments: JSON.stringify(req.toolResult.args) } }],
    });
    messages.push({ role: "tool", tool_call_id: "call_1", content: safeStringify(req.toolResult.value).slice(0, 4000) });
  }
  return messages;
}

/** The child's tools as function tools. Parameters are declared without a type
 *  on purpose: the model chooses the value's type, and checking it is the
 *  child's lesson (M7 L5-L8), exactly as with the recordings. */
export function buildTools(req: LessonAiRequest): unknown[] | undefined {
  if (req.kind !== "step") return undefined;
  const tools = [...(req.tools ?? [])];
  // A follow-up turn replays a tool call; the API needs that tool declared even
  // if the client sent no tool list this time.
  if (req.toolResult && !tools.some((t) => t.name === req.toolResult!.tool)) {
    tools.push({ name: req.toolResult.tool, params: Object.keys(req.toolResult.args).filter((k) => /^[A-Za-z_][A-Za-z0-9_]{0,63}$/.test(k)).slice(0, 8) });
  }
  if (!tools.length) return undefined;
  return tools.map((t) => {
    const params = [...new Set(t.params)];
    return {
      type: "function",
      function: {
        name: t.name,
        description: t.doc ?? "",
        parameters: {
          type: "object",
          properties: Object.fromEntries(params.map((p) => [p, { description: p }])),
          required: params,
        },
      },
    };
  });
}

export function costMicroUsd(promptTokens: number, completionTokens: number): number {
  return Math.round(promptTokens * LESSON_AI.inPerToken() + completionTokens * LESSON_AI.outPerToken());
}

function safeStringify(v: unknown): string {
  try {
    return typeof v === "string" ? v : JSON.stringify(v) ?? "null";
  } catch {
    return String(v);
  }
}

// ── The handler ─────────────────────────────────────────────────────────
export type Who =
  | { role: "student"; studentId: string; classId: string; type: "demo" | "paid"; projectId: string; unlockedProjects: string[] }
  | { role: "teacher"; userId: string };

export type Deps = {
  provider: Provider | null;
  /** LESSON_AI_LIVE from platform_flags (absent row = false). */
  liveFlag(): Promise<boolean>;
  /** classes.live_ai_off; MUST return false when the column does not exist yet. */
  roomLiveOff(classId: string): Promise<boolean>;
  /** lesson_ai events for this student in the last 24h. Throws on a read failure. */
  dailyCount(studentId: string): Promise<number>;
  /** In-memory sliding window, as limits.ts rateLimit. */
  hourly(key: string, max: number): { ok: boolean };
  now(): number;
};

export type Outcome = {
  /** HTTP status for the response. 200 even for an error STEP: the child's
   *  program reads the error step, it is not a transport failure. */
  http: number;
  body: { error: string } | (LessonAiStep & { meta?: LessonAiMeta });
  /** What to log (students: a lesson_ai event). Null = nothing to log. */
  log: LessonAiLog | null;
};
export type LessonAiLog = {
  projectId: string;
  taskId: string;
  kind: LessonAiRequest["kind"];
  prompt: string;
  reply: string;
  outcome: "ok" | "blocked_in" | "blocked_out" | "off" | "budget" | "timeout" | "provider_error" | "safety_down" | "busy";
  ms: number;
  costMicroUsd: number;
  model: string;
  system: string;
  /** True only when the call reached the model. Only billable rows count
   *  toward the daily budget, so refused presses never lock a child out. */
  billable: boolean;
};

const TRUNC = 500;
const trunc = (s: string) => (s.length > TRUNC ? s.slice(0, TRUNC) + "…" : s);

export function isLessonLocked(who: Extract<Who, { role: "student" }>, projectId: string): boolean {
  if (who.type === "paid") return !who.unlockedProjects.includes(projectId);
  return canonicalProjectId(projectId) !== canonicalProjectId(who.projectId);
}

export async function handleLessonAi(raw: unknown, who: Who, deps: Deps): Promise<Outcome> {
  const parsed = LessonAiBody.safeParse(raw);
  if (!parsed.success) return { http: 400, body: { error: "invalid request body" }, log: null };
  const req = parsed.data;
  if (!LIVE_LESSON_RE.test(req.projectId)) {
    return { http: 400, body: { error: "live AI is only for Quiz Master lessons" }, log: null };
  }
  if (who.role === "student" && isLessonLocked(who, req.projectId)) {
    return { http: 403, body: { error: "lesson_locked" }, log: null };
  }

  const model = LESSON_AI.model();
  const base = { projectId: req.projectId, taskId: req.taskId, kind: req.kind, prompt: trunc(req.prompt), model, system: LESSON_AI_SYSTEM_VERSION };
  const stop = (outcome: LessonAiLog["outcome"], status: number, message: string): Outcome => ({
    http: 200,
    body: { kind: "error", status, message },
    log: { ...base, reply: "", outcome, ms: 0, costMicroUsd: 0, billable: false },
  });

  // Switches. Students only: teachers preview lessons live before launch.
  if (who.role === "student") {
    let on = false;
    try { on = await deps.liveFlag(); } catch { on = false; }
    if (!on) return stop("off", 503, MSG.liveOff);
    let roomOff = false;
    try { roomOff = await deps.roomLiveOff(who.classId); } catch { roomOff = false; }
    if (roomOff) return stop("off", 503, MSG.liveOff);
  }

  // Budget: its own, never counted in the ai_call caps (limits.ts).
  if (who.role === "student") {
    if (!deps.hourly(`lessonai:${who.studentId}`, LESSON_AI.studentPerHour()).ok) return stop("budget", 429, MSG.budget);
    let today: number;
    try { today = await deps.dailyCount(who.studentId); } catch { return stop("busy", 503, MSG.busy); }
    if (today >= LESSON_AI.studentPerDay()) return stop("budget", 429, MSG.budget);
  } else if (!deps.hourly(`lessonai:t:${who.userId}`, LESSON_AI.teacherPerHour()).ok) {
    return stop("budget", 429, MSG.budget);
  }

  if (!deps.provider) return stop("provider_error", 502, MSG.noAnswer);
  const provider = deps.provider;
  const started = deps.now();
  const elapsed = () => Math.max(0, deps.now() - started);

  // Moderation in: the prompt, and what the child's tool returned.
  try {
    const flagged = await provider.moderate([
      req.prompt,
      req.toolResult ? safeStringify(req.toolResult.value) : "",
      req.toolResult ? `${req.toolResult.tool} ${safeStringify(req.toolResult.args)}` : "",
      ...(req.tools ?? []).map((t) => `${t.name} ${t.doc ?? ""}`),
    ]);
    if (flagged) return { ...stop("blocked_in", 400, MSG.blocked), log: { ...base, reply: "", outcome: "blocked_in", ms: elapsed(), costMicroUsd: 0, billable: false } };
  } catch {
    return stop("safety_down", 503, MSG.safetyDown);
  }

  // The call.
  let result: CompleteResult;
  try {
    const tools = buildTools(req);
    result = await withDeadline(
      provider.complete({
        model,
        messages: buildMessages(req),
        temperature: LESSON_AI.temperature(),
        max_tokens: LESSON_AI.maxTokens(),
        ...(tools ? { tools, tool_choice: "auto" as const, parallel_tool_calls: false as const } : {}),
      }),
      LESSON_AI.deadlineMs(),
      MSG.slow,
    );
  } catch (e) {
    const timeout = e instanceof DeadlineExceeded;
    return {
      http: 200,
      body: { kind: "error", status: timeout ? 504 : 502, message: timeout ? MSG.slow : MSG.noAnswer },
      // Billable: the call reached the model and may have been charged even
      // though no reply came back in time. Its cost is unknown here.
      log: { ...base, reply: "", outcome: timeout ? "timeout" : "provider_error", ms: elapsed(), costMicroUsd: 0, billable: true },
    };
  }
  const cost = costMicroUsd(result.promptTokens, result.completionTokens);

  // Shape the step. Nothing is repaired.
  let step: LessonAiStep;
  if (req.kind === "step" && result.toolCall) {
    let args: Record<string, unknown> = {};
    try {
      const a = JSON.parse(result.toolCall.argsJson);
      if (a && typeof a === "object" && !Array.isArray(a)) args = a as Record<string, unknown>;
    } catch { /* malformed arguments arrive as {} — the child's code sees the tool and no args */ }
    step = { kind: "tool_call", tool: result.toolCall.name, args };
  } else if (req.kind === "json") {
    step = { kind: "json", raw: result.text ?? "" };
  } else {
    step = { kind: "text", text: result.text ?? "" };
  }
  const replyText = step.kind === "text" ? step.text : step.kind === "json" ? step.raw : step.kind === "tool_call" ? `${step.tool}(${safeStringify(step.args)})` : "";

  // Moderation out.
  try {
    if (await provider.moderate([replyText])) {
      return {
        http: 200,
        body: { kind: "error", status: 400, message: MSG.blocked },
        log: { ...base, reply: "", outcome: "blocked_out", ms: elapsed(), costMicroUsd: cost, billable: true },
      };
    }
  } catch {
    return { ...stop("safety_down", 503, MSG.safetyDown), log: { ...base, reply: "", outcome: "safety_down", ms: elapsed(), costMicroUsd: cost, billable: true } };
  }

  const meta: LessonAiMeta = { ms: elapsed(), costMicroUsd: cost, model };
  return { http: 200, body: { ...step, meta }, log: { ...base, reply: trunc(replyText), outcome: "ok", ms: meta.ms, costMicroUsd: cost, billable: true } };
}
