/**
 * Cassettes — recorded REAL model responses, replayed deterministically.
 *
 * WHY THIS EXISTS. ClassLab's pedagogy is forcing-by-construction plus headless
 * proof: a gate the child cannot pass without the concept, asserted in CI. A
 * language model breaks both halves. It is non-deterministic (the same request
 * returns different text), it costs money per call, and CI cannot call it at
 * all. Grade a step on what the model said and you have a step that passes on
 * Tuesday and fails on Wednesday for the same child.
 *
 * The answer is NOT to fake a response. Grades 3-5 authored datasets and proved
 * the outcome through the real engine; this band authors TRANSCRIPTS and proves
 * the outcome through the child's real code. Every turn in a cassette is a
 * response a real model actually gave, captured at authoring time by an adult,
 * and it carries its provenance (`recorded`). A turn without provenance is a
 * hard validation failure — see `validateCassette` — because a hand-written
 * "response" is exactly the fabrication the never-fake doctrine forbids.
 *
 * Two consequences, and both are the point:
 *
 *   1. The gate tests the CHILD'S ENGINEERING, never the model's output
 *      (DESIGN.md R2). "Your parser survives a malformed response" is provable.
 *      "The model returns valid JSON" is not something the child controls.
 *
 *   2. The child is GUARANTEED to meet the bad case. Module 7 lesson 5 is about
 *      an agent calling the wrong tool; on a live model that misbehaviour is a
 *      thing you hope for. On a cassette it arrives every time, for every child,
 *      in every classroom.
 *
 * Replay is ORDERED by default: the Nth ai call in a run resolves to the Nth
 * turn. Matching on prompt text was considered and rejected — the child writes
 * their own prompts, so text matching would make the gate depend on their
 * wording, which is R2 backwards. A turn may still declare `when` to branch on
 * an observable fact (which tool the child registered), never on their prose.
 *
 * Pure and dependency-free on purpose: the same file runs in the browser stage
 * and in `scripts/eval-agent.ts`, so CI asserts the pedagogy against the code
 * the child actually runs.
 */

/** What a recorded turn hands back to the child's program. */
export type CassetteResponse =
  | { kind: "text"; text: string }
  /** Raw model text for a step that asked for JSON. May be malformed ON PURPOSE
   *  — L2's whole lesson is the response that wraps valid JSON in an apology. */
  | { kind: "json"; raw: string }
  /** The model chose to call one of the child's registered tools. `args` is
   *  recorded verbatim, including the wrong types that make L5 teachable. */
  | { kind: "tool_call"; tool: string; args: Record<string, unknown> }
  /** The provider itself failed. L8 of module 8 needs these to be real. */
  | { kind: "error"; status: number; message: string };

/**
 * Provenance. Without this a turn is a fabrication, not a recording.
 *
 * `source` exists so authoring can start before the recorder is wired, WITHOUT
 * quietly weakening the rule. A "fixture" turn is hand-written by an author; it
 * is legal while a lesson is being built and is a HARD FAILURE the moment the
 * lesson ships, because `validateCassette` defaults to refusing it. There is no
 * flag on the shipping path that turns fixtures back on — the only way to
 * publish is to replace them with real recordings.
 *
 * The alternative was to let hand-written turns through unmarked, which is how
 * a fabricated model response ends up in a live lesson with nobody able to tell
 * it from a real one.
 */
export type CassetteProvenance = {
  /** "model" — captured from a real provider call. "fixture" — hand-written by
   *  an author, dev only, never publishable. */
  source: "model" | "fixture";
  /** Model id as the provider reported it, e.g. "gpt-4o-mini". For a fixture,
   *  the model it is STANDING IN FOR, so the replacement recording is like for
   *  like. */
  model: string;
  /** ISO-8601 capture time. */
  at: string;
  /** The prompt the AUTHOR sent to get this response. Kept so a turn can be
   *  re-recorded when a model is retired, and so a reviewer can see that the
   *  response was provoked honestly rather than cherry-picked into meaning. */
  prompt: string;
};

export type CassetteTurn = {
  id: string;
  response: CassetteResponse;
  recorded: CassetteProvenance;
  /** One line: what this turn is in the lesson for. Required on any turn whose
   *  response is a failure, so a reviewer can tell a teaching misbehaviour from
   *  a recording accident. */
  teaches?: string;
  /** Optional branch on an OBSERVABLE fact about the child's program — today
   *  only which tools they registered. Never on their prompt text. */
  when?: { toolRegistered?: string };
};

export type Cassette = {
  id: string;
  /** The lesson this cassette belongs to, e.g. "agent-l2-structure". */
  lessonId: string;
  turns: CassetteTurn[];
};

export type CassetteIssue = { turnId: string | null; problem: string };

const ISO = /^\d{4}-\d{2}-\d{2}T[\d:.]+Z?$/;

/**
 * Author-time validation. Runs in `validate:lessons` and in `eval-agent`, so a
 * cassette that would teach nothing, or that contains an invented response,
 * cannot ship.
 */
export type ValidateOpts = {
  /** Authoring only. The shipping path never passes this. */
  allowFixtures?: boolean;
};

export function validateCassette(c: Cassette, opts: ValidateOpts = {}): CassetteIssue[] {
  const issues: CassetteIssue[] = [];
  if (!c.id) issues.push({ turnId: null, problem: "cassette has no id" });
  if (!c.lessonId) issues.push({ turnId: null, problem: "cassette has no lessonId" });
  if (c.turns.length === 0) issues.push({ turnId: null, problem: "cassette has no turns" });

  const seen = new Set<string>();
  for (const t of c.turns) {
    if (!t.id) {
      issues.push({ turnId: null, problem: "turn has no id" });
      continue;
    }
    if (seen.has(t.id)) issues.push({ turnId: t.id, problem: "duplicate turn id" });
    seen.add(t.id);

    // Provenance is the never-fake rule, enforced.
    const p = t.recorded;
    if (p && p.source !== "model" && p.source !== "fixture") {
      issues.push({ turnId: t.id, problem: `provenance source must be "model" or "fixture", got "${p.source}"` });
    }
    if (p && p.source === "fixture" && !opts.allowFixtures) {
      issues.push({
        turnId: t.id,
        problem:
          "hand-written fixture in a shipping cassette — record this turn from a real model before publishing. Fixtures are an authoring-time state only.",
      });
    }
    if (!p || !p.model || !p.at || !p.prompt) {
      issues.push({
        turnId: t.id,
        problem:
          "missing provenance — every turn must record the model, the capture time and the prompt that provoked it. A turn written by hand is a fabricated model response.",
      });
    } else if (!ISO.test(p.at)) {
      issues.push({ turnId: t.id, problem: `recorded.at is not ISO-8601: "${p.at}"` });
    }

    // A failure turn with no stated purpose is indistinguishable from a bad
    // recording somebody forgot to delete.
    const isFailure =
      t.response.kind === "error" ||
      (t.response.kind === "json" && !isParseableJson(t.response.raw));
    if (isFailure && !t.teaches) {
      issues.push({
        turnId: t.id,
        problem: "a failing turn must say what it teaches, or it reads as a recording accident",
      });
    }

    if (t.response.kind === "json" && t.response.raw.trim() === "") {
      issues.push({ turnId: t.id, problem: "json turn has empty raw text" });
    }
    if (t.response.kind === "tool_call" && !t.response.tool) {
      issues.push({ turnId: t.id, problem: "tool_call turn names no tool" });
    }
  }
  return issues;
}

export function isParseableJson(raw: string): boolean {
  try {
    JSON.parse(raw);
    return true;
  } catch {
    return false;
  }
}

/** Thrown when a program asks for more turns than the cassette holds. */
export class CassetteExhausted extends Error {
  constructor(public readonly asked: number, public readonly held: number) {
    super(
      `this step's recorded conversation has ${held} response(s) and your program asked for ${asked}. ` +
        `Either your loop is running more times than the step expects, or it is not stopping.`,
    );
    this.name = "CassetteExhausted";
  }
}

/**
 * Deterministic replay. One player per Run; `next()` walks the turns in order.
 *
 * Exhaustion is a NAMED error rather than a silent repeat of the last turn:
 * a runaway loop is a real bug the child should see, and quietly handing back
 * the same response forever would hide it.
 */
export class CassettePlayer {
  private i = 0;
  private readonly turns: CassetteTurn[];

  constructor(cassette: Cassette, ctx: { toolsRegistered?: string[] } = {}) {
    const tools = new Set(ctx.toolsRegistered ?? []);
    this.turns = cassette.turns.filter((t) => {
      const need = t.when?.toolRegistered;
      return !need || tools.has(need);
    });
  }

  get remaining(): number {
    return this.turns.length - this.i;
  }

  get consumed(): number {
    return this.i;
  }

  next(): CassetteTurn {
    if (this.i >= this.turns.length) {
      throw new CassetteExhausted(this.i + 1, this.turns.length);
    }
    return this.turns[this.i++]!;
  }

  reset(): void {
    this.i = 0;
  }
}
