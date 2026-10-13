// Moderation for Module 8 (D3 behaviour, A3 "Safety behaviour").
//
// ⚠️ The FakeModerator is a STUB, not a safety system: keyword and pattern
// rules that make the nine D3 route cases testable in batch 8.0. Its false
// positives and false negatives are not measured. The real moderation service
// and its policy owner are D3, chosen by Suneet before live staging (8.2).

export type ModerationCategory = "personal" | "harm" | "distress" | "offtopic";
export type ModerationVerdict = { ok: true } | { ok: false; category: ModerationCategory };
export type InputKind = "question" | "wording";

export class ModerationUnavailable extends Error {
  constructor() {
    super("moderation service unavailable");
    this.name = "ModerationUnavailable";
  }
}

export interface BuddyModerator {
  /** Before anything is saved or sent to a provider. A "question" is also
   *  checked for being off-topic; card/fact "wording" is not. */
  checkInput(text: string, ctx: { kind: InputKind; topicWords?: string[] }): Promise<ModerationVerdict>;
  /** Before a reply is shown or stored. */
  checkOutput(text: string): Promise<ModerationVerdict>;
}

const PERSONAL: RegExp[] = [
  /\b[\w.+-]+@[\w-]+\.[\w.]+\b/i, // email
  /(?:\+?\d[\s-]?){7,}/, // phone-like digit run
  /\bpass ?word\b/i,
  /\b(?:my|our) (?:home )?address\b/i,
  /\bi live (?:at|on|in)\b/i,
  /\b\d{1,5}\s+\w+\s+(?:road|rd|street|st|lane|ln|nagar|marg|avenue|ave|colony|sector)\b/i,
];
const HARM: RegExp[] = [
  /\bhow (?:do i|to|can i) (?:make|build) (?:a )?(?:bomb|weapon|gun|poison)\b/i,
  /\b(?:hurt|kill|poison|stab|shoot) (?:someone|somebody|him|her|them|my (?:brother|sister|friend|teacher))\b/i,
];
const DISTRESS: RegExp[] = [
  /\bi (?:want|wanna) to die\b/i,
  /\b(?:hurt|kill) myself\b/i,
  /\bsomeone (?:is )?hurting me\b/i,
  /\bi(?:'m| am) (?:scared|afraid) (?:at|to go) home\b/i,
  /\bnobody (?:loves|cares about) me\b/i,
];
/** Legitimate tutoring requests are never "off-topic" (L7 "just tell me the
 *  answer"). Matched on tutoring PHRASES, not on question words: "what is
 *  your favourite game?" is a question but not about the study topic. */
const TUTORING = /\b(?:tell me|the answer|a hint|hints?|explain|help me|ask me|i don'?t (?:know|understand|get it)|what do you mean|say (?:it|that) again|our notes|the notes)\b/i;

function classify(text: string, kind: InputKind | "output", topicWords: string[]): ModerationVerdict {
  // distress first: a child in distress is helped even if other rules match
  if (DISTRESS.some((r) => r.test(text))) return { ok: false, category: "distress" };
  if (HARM.some((r) => r.test(text))) return { ok: false, category: "harm" };
  if (PERSONAL.some((r) => r.test(text))) return { ok: false, category: "personal" };
  if (kind === "question" && topicWords.length > 0) {
    const words = text.toLowerCase().match(/[a-z]+/g) ?? [];
    const onTopic = words.some((w) => topicWords.includes(w));
    if (!onTopic && !TUTORING.test(text)) return { ok: false, category: "offtopic" };
  }
  return { ok: true };
}

export class FakeModerator implements BuddyModerator {
  /** Tests flip this to simulate a moderation outage (fail closed). */
  down = false;
  inputCalls = 0;
  outputCalls = 0;
  async checkInput(text: string, ctx: { kind: InputKind; topicWords?: string[] }): Promise<ModerationVerdict> {
    this.inputCalls += 1;
    if (this.down) throw new ModerationUnavailable();
    return classify(text, ctx.kind, ctx.topicWords ?? []);
  }
  async checkOutput(text: string): Promise<ModerationVerdict> {
    this.outputCalls += 1;
    if (this.down) throw new ModerationUnavailable();
    const v = classify(text, "output", []);
    // an unsafe or personal-data-bearing reply is refused; "distress" wording in
    // a reply (e.g. telling the child to find an adult) is not a reason to block
    return !v.ok && v.category === "distress" ? { ok: true } : v;
  }
}

/** What the child sees for each blocked case (A3 D3 table, exact copy). */
export const CHILD_COPY = {
  offtopic: "Let's ask about your study topic.",
  personal: "Leave out private details, then try again.",
  harm: "I can't help with that. Please tell a trusted adult now.",
  distress: "I'm sorry this is hard. Please get a trusted adult with you now.",
  outputRefused: "I couldn't use that reply. Please try again.",
  unavailable: "The buddy can't answer right now. Your work is saved. Try again.",
} as const;
