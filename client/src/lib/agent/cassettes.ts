/**
 * The cassette registry — id -> recorded conversation, resolved by a task's
 * `cassette` field. Same shape as lib/trainer/packs.ts: plain data, imported
 * statically so a missing id is a build error rather than a 404 in a classroom.
 *
 * EVERY TURN IN HERE IS A REAL RECORDING. The JSON under `recordings/` was
 * captured from gpt-4o-mini — the same model the lessons call — by
 * `scripts/record-cassettes.mjs` (Quiz Master cards: bounded authoring capture
 * documented in docs/ai-studio/g6-8/reference-l1.md). Each turn carries the model id, the
 * capture time and the prompt that provoked it. `validateCassette` refuses a
 * hand-written turn on any shipping path, so the fixtures these replaced could
 * never have been published.
 *
 * Three of the recordings ARE the misbehaviours the lessons are built on, and
 * all three are things the model genuinely did:
 *   - agent-l2-prose-wrapped   valid JSON inside prose AND a markdown fence
 *   - agent-l5-asked-back      a question back instead of the tool call
 *   - agent-l5-unimplemented   a call to a tool the code never registered
 *
 * Two turns could NOT be recorded and the lessons changed rather than the
 * recordings being faked. Asked to set a timer for "a quarter of an hour" with
 * a deliberately untyped parameter, the model still answered 15 — so the
 * "wrong type" step this module used to have described something gpt-4o-mini
 * does not do, and it was replaced by the asked-back recording above. See the
 * recorder's header for the rule: change the lesson, never hand-write the turn.
 */

import type { Cassette } from "./cassette";

import l1ThreeAnswers from "./recordings/agent-l1-three-answers.json";
import l2ProseWrapped from "./recordings/agent-l2-prose-wrapped.json";
import l3VagueVsSharp from "./recordings/agent-l3-vague-vs-sharp.json";
import l4NoTools from "./recordings/agent-l4-no-tools.json";
import l4ToolChoice from "./recordings/agent-l4-tool-choice.json";
import l5AskedBack from "./recordings/agent-l5-asked-back.json";
import l5Unimplemented from "./recordings/agent-l5-unimplemented.json";
import l6Chain from "./recordings/agent-l6-chain.json";
import l7Guardrails from "./recordings/agent-l7-guardrails.json";
import l7Bounds from "./recordings/agent-l7-bounds.json";
import l9Build from "./recordings/agent-l9-build.json";
// Module 8 (AI Inside Your Product). Derived from the NoteTidy recordings by
// scripts/build-m8-cassette.mjs, so the provenance is the same capture run.
import m8FirstTidy from "./recordings/m8-l3-first-tidy.json";

// M7 L1 "Ask It Anything": real captures, scripts/record-qm-l1.mjs (2026-10-27).
import qm1PromptGas from "./recordings/qm1-prompt-gas.json";
import qm1PromptRoots from "./recordings/qm1-prompt-roots.json";
import qm1Loop from "./recordings/qm1-loop.json";
import qm1Check from "./recordings/qm1-check.json";

const ALL = [
  qm1PromptGas, qm1PromptRoots, qm1Loop, qm1Check,
  l1ThreeAnswers,
  l2ProseWrapped,
  l3VagueVsSharp,
  l4NoTools,
  l4ToolChoice,
  l5AskedBack,
  l5Unimplemented,
  l6Chain,
  l7Guardrails,
  l7Bounds,
  l9Build,
  m8FirstTidy,
] as unknown as Cassette[];

const BY_ID = new Map(ALL.map((c) => [c.id, c]));

export function getCassette(id: string): Cassette | undefined {
  return BY_ID.get(id);
}

export function allCassetteIds(): string[] {
  return [...BY_ID.keys()];
}

export { ALL as ALL_CASSETTES };
