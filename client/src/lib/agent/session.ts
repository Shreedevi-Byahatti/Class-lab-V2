/**
 * AgentSession — the one code path the child's program talks to, in BOTH
 * replay and live mode.
 *
 * Everything here is pure TypeScript with no browser and no pyodide import, so
 * the same object drives the stage in a real lesson AND `scripts/eval-agent.ts`
 * in CI. That is the whole reason the pedagogy can be proven: the harness runs
 * the code the child actually runs.
 *
 * WHAT THIS DELIBERATELY DOES NOT DO, and why it matters more than what it does:
 *
 *   - It does NOT validate tool arguments. Module 7 lesson 5 is "the model
 *     called your tool with a city where a number goes"; if the runtime caught
 *     that, the child would never write the check, and the check IS the lesson.
 *     Arguments are handed through exactly as recorded, wrong types included.
 *   - It does NOT reject a call to a tool that was never registered. The model
 *     inventing a tool is a real failure mode and the child handles it.
 *   - It does NOT repair malformed JSON. `askJson` returns RAW text.
 *
 * The rule those three share is DESIGN.md R2: the gate is on the child's
 * engineering, never on the model's output. A runtime that quietly fixes the
 * model's mistakes is a runtime that deletes the curriculum.
 *
 * It DOES record a trace of every step, because an agent you cannot watch think
 * is an agent a twelve-year-old cannot debug — lessons 4, 5 and 6 are all read
 * off the trace.
 */

import {
  CassettePlayer,
  type Cassette,
  type CassetteResponse,
} from "./cassette";

export type AgentMode = "replay" | "live";

/** One step of the conversation, as the child's program sees it. */
export type AgentStep =
  | { type: "text"; text: string }
  | { type: "json"; raw: string }
  | { type: "tool_call"; tool: string; args: Record<string, unknown> }
  | { type: "error"; status: number; message: string };

export type TraceEntry = {
  /** 1-based call number within this Run. */
  n: number;
  step: AgentStep;
  /** The prompt the program actually sent for this call. */
  prompt?: string;
  /** Replay only: which recorded turn answered, and whether that turn is a
   *  real capture ("model") or a dev-only hand-written fixture. */
  turnId?: string;
  source?: "model" | "fixture";
  /** Present only once the child's code has reported back what their tool did.
   *  `error` here is the child's function throwing, which is a different and
   *  more interesting event than the model choosing badly. */
  toolResult?: { value?: unknown; error?: string };
};

/** A live caller. Injected rather than imported so this file stays pure. */
export type LiveSource = (prompt: string) => Promise<CassetteResponse>;

export type SessionOpts = {
  mode: AgentMode;
  cassette?: Cassette;
  live?: LiveSource;
  /** Hard ceiling on model calls in one Run. A runaway agent loop is the most
   *  expensive bug a child can write, and in live mode it spends real money. */
  maxCalls?: number;
  /** A recorded EXERCISE's input check (M7 L1 card contract). Returns "" when
   *  the prompt is the one the recording was captured for, else the message the
   *  child sees. This is NOT prompt matching to choose a reply (cassette.ts:30
   *  rule R2 still holds: the card picks the cassette). It refuses to present a
   *  recording as the answer to a different question. Scoped per exercise:
   *  absent everywhere else, and never used in live mode. */
  precheck?: (prompt: string) => string;
};

export class AgentRunawayError extends Error {
  constructor(limit: number) {
    super(
      `your program made more than ${limit} model calls in one run. ` +
        `That is usually a loop that never stops. Check your chain's exit condition.`,
    );
    this.name = "AgentRunawayError";
  }
}

export class AgentConfigError extends Error {}

const DEFAULT_MAX_CALLS = 12;

export class AgentSession {
  /** Built LAZILY, on the first step. The child registers their tools after the
   *  session exists, so a player constructed here would always see an empty
   *  tool set and every `when: { toolRegistered }` turn would silently vanish —
   *  which would have shown up as lesson 4's tool-call turn simply never
   *  arriving, with nothing to point at. */
  private player?: CassettePlayer;
  private readonly live?: LiveSource;
  private readonly maxCalls: number;
  private readonly entries: TraceEntry[] = [];
  private readonly tools = new Set<string>();
  private calls = 0;

  constructor(private readonly opts: SessionOpts) {
    this.maxCalls = opts.maxCalls ?? DEFAULT_MAX_CALLS;
    if (opts.mode === "replay") {
      if (!opts.cassette) throw new AgentConfigError("replay mode needs a cassette");
    } else {
      if (!opts.live) throw new AgentConfigError("live mode needs a live source");
      this.live = opts.live;
    }
  }

  /** The child's `@tool` decorator lands here. Registration is recorded so the
   *  trace can show what the model had to choose from — but nothing about the
   *  tool is enforced. */
  private ran: string[] = [];

  registerTool(name: string): void {
    if (this.player) {
      throw new AgentConfigError(
        `tool "${name}" was registered after the first model call — register every tool before you run the agent`,
      );
    }
    this.tools.add(name);
  }

  get registeredTools(): string[] {
    return [...this.tools];
  }

  /** Every registered tool that EXECUTED, in order, however it was called —
   *  through run_tool or directly. This is what a guardrail lesson is about:
   *  not what the program printed about the tool, but whether it ran. The
   *  printed refusal and the silent send look the same on stdout; they do not
   *  look the same here. Read by the tool_ran / tool_not_run grader ops. */
  recordToolRan(name: string): void {
    this.ran.push(name);
  }

  get ranTools(): string[] {
    return [...this.ran];
  }

  get trace(): readonly TraceEntry[] {
    return this.entries;
  }

  get callCount(): number {
    return this.calls;
  }

  /** "" when this prompt may be answered, else why not (see SessionOpts.precheck).
   *  Called by the shim BEFORE step(), so a refused prompt costs no call and
   *  consumes no recorded turn. */
  precheckPrompt(prompt: string): string {
    if (this.opts.mode !== "replay" || !this.opts.precheck) return "";
    const why = this.opts.precheck(prompt) || "";
    if (why) this.refused.push(prompt);
    return why;
  }

  /** Prompts the precheck refused this Run (never sent, never counted). */
  get refusedPrompts(): readonly string[] {
    return this.refused;
  }
  private refused: string[] = [];

  /** One model call. The child's program awaits this — `await` is the right
   *  shape and it is in band: module 5 taught async over twelve classes, and a
   *  model call really is a network call. Making it synchronous in replay would
   *  teach a shape that breaks the moment the lesson goes live. */
  async step(prompt: string): Promise<AgentStep> {
    if (this.calls >= this.maxCalls) throw new AgentRunawayError(this.maxCalls);
    this.calls += 1;

    if (this.opts.mode === "replay" && !this.player) {
      this.player = new CassettePlayer(this.opts.cassette!, {
        toolsRegistered: [...this.tools],
      });
    }
    let response: CassetteResponse;
    let turnId: string | undefined;
    let source: "model" | "fixture" | undefined;
    if (this.player) {
      const turn = this.player.next();
      response = turn.response;
      turnId = turn.id;
      source = turn.recorded?.source;
    } else {
      response = await this.live!(prompt);
    }
    const step = toStep(response);
    this.entries.push({ n: this.calls, step, prompt, turnId, source });
    return step;
  }

  /** The child's code reports what their tool did. Recorded for the trace; the
   *  value is NOT inspected, because judging it is the child's job. */
  recordToolResult(result: { value?: unknown; error?: string }): void {
    const last = this.entries[this.entries.length - 1];
    if (!last) throw new AgentConfigError("no step to attach a tool result to");
    if (last.step.type !== "tool_call") {
      throw new AgentConfigError(
        `step ${last.n} was a ${last.step.type}, not a tool call — nothing ran`,
      );
    }
    last.toolResult = result;
  }

  /** Rendered for the trace view and for `stdout_contains_all` gates. Stable
   *  and line-oriented on purpose: a lesson gate reads these lines, so the
   *  format is part of the contract. */
  formatTrace(): string {
    return this.entries.map(formatEntry).join("\n");
  }
}

function toStep(r: CassetteResponse): AgentStep {
  switch (r.kind) {
    case "text":
      return { type: "text", text: r.text };
    case "json":
      return { type: "json", raw: r.raw };
    case "tool_call":
      return { type: "tool_call", tool: r.tool, args: r.args };
    case "error":
      return { type: "error", status: r.status, message: r.message };
  }
}

function formatEntry(e: TraceEntry): string {
  const head = `[${e.n}]`;
  switch (e.step.type) {
    case "text":
      return `${head} text: ${e.step.text}`;
    case "json":
      return `${head} json: ${e.step.raw}`;
    case "error":
      return `${head} error ${e.step.status}: ${e.step.message}`;
    case "tool_call": {
      const args = JSON.stringify(e.step.args);
      const tail = e.toolResult
        ? e.toolResult.error
          ? ` -> raised ${e.toolResult.error}`
          : ` -> ${JSON.stringify(e.toolResult.value)}`
        : " -> (not run)";
      return `${head} tool_call ${e.step.tool}(${args})${tail}`;
    }
  }
}
