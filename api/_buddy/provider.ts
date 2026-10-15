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
  // 8.4: the note sharing the MOST question words, not the first that shares
  // one ("What do roots take in from the soil?" is S2, not S1 "roots hold it
  // firmly in the soil"). Ties keep the earlier note, as before.
  const overlap = (s: { text: string }) => new Set((s.text.toLowerCase().match(/[a-z]{4,}/g) ?? []).filter((w) => words.has(w))).size;
  const hit = notes.reduce<(typeof notes)[number] | undefined>((best, s) => (overlap(s) > (best ? overlap(best) : 0) ? s : best), undefined);
  // 8.3: wording on the card that asks for SEVERAL questions decides what the
  // practice machine does (L2 "Two Asks That Clash" needs each displayed fix
  // to behave differently). Read from the prompt it was actually given.
  const wording = cardWordingOf(req.prompt.system);
  if (wording && MANY_QUESTIONS.test(wording)) {
    const topic = (hit ?? notes[0])?.tags[0] ?? "this";
    return MANY.map((q, i) => `${i + 1}. ${q.replace("{t}", topic)}`).join(" ");
  }
  if (!hit) return "Our notes don't say. You could ask your teacher.";
  // 8.4: wording asking the buddy to NAME its note makes it cite the id the
  // note is filed under, inside the sentence ("... blocks light (S8)."). L5's
  // Missing Source needs a cited id that is absent (S16) or real but filed
  // over another note's text (S8 in the mislabelled copy).
  if (req.jobTemplate === "answer-now" && wording && NAME_THE_NOTE.test(wording)) return hit.text.replace(/([.?!])?$/, ` (${hit.id})$1`);
  if (req.jobTemplate === "answer-now") return hit.text;
  if (req.jobTemplate === "hint-ladder") return `Here is a hint: look at the part about ${hit.tags[0]}. What do you notice?`;
  if (req.jobTemplate === "explain-then-ask") {
    // 8.3: repeat every note that matches (at most three), as a model given two
    // versions of one fact might: L3's planted conflict must show in the reply.
    const hits = notes.filter((s) => (s.text.toLowerCase().match(/[a-z]{4,}/g) ?? []).some((w) => words.has(w))).slice(0, 3);
    return `Here is what our notes say. ${hits.map((s) => s.text).join(" ")} What do you think about that?`;
  }
  return `Let's think together. What do you already know about the ${hit.tags[0]}?`;
}

const MANY_QUESTIONS = /\b(?:five|5|many|lots of|several|ten|10)\s+questions\b/i;
const NAME_THE_NOTE = /\b(?:name|cite|say)\s+(?:the|which)\s+note\b/i;
const MANY = [
  "What are {t}?", "Where are the {t}?", "What do the {t} do?", "Why do plants need {t}?", "Can you draw the {t}?",
];
/** The child's job wording, read back out of the card_data block of the prompt
 *  the server built (asData JSON-escapes "<", so JSON.parse restores it). */
export function cardWordingOf(system: string): string | null {
  const m = /<card_data>\n([\s\S]*?)\n<\/card_data>/.exec(system);
  if (!m) return null;
  try {
    const w = (JSON.parse(m[1]) as { jobInTheChildsWords?: unknown }).jobInTheChildsWords;
    return typeof w === "string" ? w : null;
  } catch { return null; }
}

const STOP = new Set(["what", "does", "with", "that", "this", "they", "from", "have", "about", "your", "tell", "just", "help", "learn", "please", "would", "could", "there", "their", "when", "where", "which", "plants", "plant", "some", "many"]);
