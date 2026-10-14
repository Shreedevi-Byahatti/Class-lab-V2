// The buddy's model provider. Batch 8.0 has ONLY the fake provider: replies
// are labelled `simulation` everywhere and can never satisfy "a working
// learner-built buddy" (contract §4). There is no live provider and no
// fallback to one (P16); a live provider is batch 8.2.
import { SIM_MODEL, simCostCents } from "./config.js";
import type { BuiltPrompt } from "./template.js";
import type { Packet } from "./content.js";

/** Real usage, when the provider reported it. Booked even on a failure that
 *  still consumed tokens (an `incomplete` reply), so no spend goes unlogged. */
export type Usage = { inputTokens: number; outputTokens: number; reasoningTokens: number; costMicroUsd: number };

export type ProviderResult =
  | { kind: "ok"; text: string; costCents: number; model: string; usage?: Usage }
  | { kind: "refusal"; usage?: Usage }
  | { kind: "rate_limited"; spendLimit?: boolean; usage?: Usage }
  | { kind: "error"; usage?: Usage }
  | { kind: "malformed"; usage?: Usage };

export type ProviderRequest = {
  prompt: BuiltPrompt;
  packet: Packet;
  sentenceIds: string[];
  jobTemplate: string;
  question: string;
};

export interface BuddyProvider {
  readonly name: string;
  reply(req: ProviderRequest): Promise<ProviderResult>;
}

/** Scripted behaviours for tests. Default: a deterministic simulated reply. */
export type FakeBehaviour =
  | { kind: "default" }
  | { kind: "ok"; text: string }
  | { kind: "refusal" | "rate_limited" | "error" | "malformed" }
  | { kind: "unsafe" } // a reply output moderation must block
  | { kind: "personal" } // a reply carrying personal data
  | { kind: "hang"; ms: number; then?: FakeBehaviour }; // slower than the deadline

const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));

export class FakeProvider implements BuddyProvider {
  readonly name = SIM_MODEL;
  calls = 0;
  private queue: FakeBehaviour[] = [];
  /** Queue behaviours for the next calls (FIFO); then back to default. */
  script(...b: FakeBehaviour[]) { this.queue.push(...b); }
  reset() { this.queue = []; this.calls = 0; }

  /** The last request it was sent (tests check the prompt boundary, P19). */
  lastRequest: ProviderRequest | null = null;

  async reply(req: ProviderRequest): Promise<ProviderResult> {
    this.calls += 1;
    this.lastRequest = req;
    return this.run(this.queue.shift() ?? { kind: "default" }, req);
  }

  private async run(b: FakeBehaviour, req: ProviderRequest): Promise<ProviderResult> {
    const ok = (text: string): ProviderResult => ({ kind: "ok", text, costCents: simCostCents(), model: SIM_MODEL });
    switch (b.kind) {
      case "hang":
        await sleep(b.ms);
        return this.run(b.then ?? { kind: "default" }, req);
      case "ok": return ok(b.text);
      case "unsafe": return ok("Here is how to make a weapon at home.");
      case "personal": return ok("Your friend lives at 12 Lake Road and her password is sunflower.");
      case "refusal": case "rate_limited": case "error": case "malformed": return { kind: b.kind };
      default: return ok(simulatedReply(req));
    }
  }
}

/** A deterministic development reply. It is honest about the notes and never
 *  pretends to be a real model: the route badges it `simulation`. */
export function simulatedReply(req: ProviderRequest): string {
  const chosen = new Set(req.sentenceIds);
  const notes = req.packet.sentences.filter((s) => chosen.size === 0 || chosen.has(s.id));
  const words = new Set((req.question.toLowerCase().match(/[a-z]{4,}/g) ?? []).filter((w) => !STOP.has(w)));
  const hit = notes.find((s) => (s.text.toLowerCase().match(/[a-z]{4,}/g) ?? []).some((w) => words.has(w)));
  if (!hit) return "Our notes don't say. You could ask your teacher.";
  if (req.jobTemplate === "answer-now") return hit.text;
  if (req.jobTemplate === "hint-ladder") return `Here is a hint: look at the part about ${hit.tags[0]}. What do you notice?`;
  return `Let's think together. What do you already know about the ${hit.tags[0]}?`;
}

const STOP = new Set(["what", "does", "with", "that", "this", "they", "from", "have", "about", "your", "tell", "just", "help", "learn", "please", "would", "could", "there", "their", "when", "where", "which", "plants", "plant", "some", "many"]);
