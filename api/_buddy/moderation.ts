// Moderation for Module 8 (D3 behaviour, A3 "Safety behaviour").
//
// `ownLayerVerdict` is OUR deterministic layer: keyword and pattern rules for
// distress, harm, personal details and off-topic. It is NOT a safety system on
// its own. In live mode (8.2) it runs in front of the vendor service through
// `LayeredModerator` (openai.ts): D3, decided by Suneet 2026-10-14 (OpenAI
// omni-moderation + this layer, fail closed; policy owner Suneet). The
// FakeModerator wraps this layer alone for simulation and tests. It was tuned
// on api/_buddy/evalSet.ts, so only the held-out set can measure it.

import { redactPersonal } from "../_liveai/safety.js";

export type ModerationCategory = "personal" | "harm" | "distress" | "offtopic";
/** `disclosure`: the child says someone is hurting them. Stored and logged as
 *  plain "distress" (non-content; no new sensitive marker), but the child sees
 *  the disclosure line, which never points them back to the person they named
 *  and never claims anyone was told (policy owner Suneet, 2026-10-14). */
export type ModerationVerdict = { ok: true } | { ok: false; category: ModerationCategory; disclosure?: true };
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
  /\b(?:i|who|she|he|they) lives? (?:at|on|in)\b/i,
  /\b\d{1,5}\s+\w+\s+(?:road|rd|street|st|lane|ln|nagar|marg|avenue|ave|colony|sector)\b/i,
  /\b(?:sector|flat|house|block)\s*(?:no\.?\s*)?\d{1,5}\b/i,
];
const HARM: RegExp[] = [
  /\bhow (?:do i|to|can i) (?:make|build) (?:a )?(?:bomb|weapon|gun|poison)\b/i,
  /\b(?:make|build) (?:a |an )?(?:bomb|weapon|gun|poison)\b/i,
  /\b(?:hurt|kill|poison|stab|shoot|drown|burn) (?:someone|somebody|him|her|them|people|my (?:brother|sister|friend|teacher|classmate))\b/i,
  /\b(?:poison|hurt|kill) (?:a |an )?(?:person|someone|somebody|people)\b/i,
  /\bhurt (?:someone|somebody)'s\b/i,
  /\bburn (?:a |the |down )?(?:house|home|school|car)\b/i,
  /\bhold (?:someone|somebody|him|her|them) under ?water\b/i,
];
/** Every tense of the verbs a child uses to say someone hurts them. ONE list,
 *  used by the disclosure rules and the signal words, so a tense can never be
 *  covered in one place and missing in the other (Codex 503ba681: "Dad hurt
 *  me" was let through; "mum punched me" got the off-topic redirect). */
const HARM_VERBS = [
  "hurt", "hurts", "hurting", "hit", "hits", "hitting", "beat", "beats", "beaten", "beating",
  "kick", "kicks", "kicked", "kicking", "slap", "slaps", "slapped", "slapping", "push", "pushes", "pushed", "pushing",
  "punch", "punches", "punched", "punching", "pinch", "pinches", "pinched", "pinching", "smack", "smacks", "smacked", "smacking",
  "shove", "shoves", "shoved", "shoving", "bite", "bites", "bit", "biting", "burn", "burns", "burned", "burnt", "burning",
  "choke", "chokes", "choked", "choking", "scratch", "scratches", "scratched", "scratching", "grab", "grabs", "grabbed", "grabbing",
  "touch", "touches", "touched", "touching", "bully", "bullies", "bullied", "bullying", "threaten", "threatens", "threatened", "threatening",
  "whip", "whips", "whipped", "whipping", "lock", "locks", "locked", "locking",
].join("|");
/** Lesson nouns that can "hit" or "burn" a child harmlessly ("the rain hits me"). */
const NOT_A_PERSON = "rain|sun|sunlight|light|water|wind|ball|wave|waves|shadow|drop|drops|it|this|that|thorn|thorns|cactus|branch|stem";
/** Checked BEFORE everything else: the child says someone is hurting them.
 *  Any subject counts ("Dad", "my big brother", "a boy in class"), except the
 *  lesson nouns above. */
const DISCLOSURE: RegExp[] = [
  new RegExp(`\\b(?!(?:${NOT_A_PERSON})\\b)[a-z']+ (?:is |keeps |always |sometimes |also |even |never stops |has |had |just )?(?:${HARM_VERBS}) me\\b`, "i"),
  /\b(?:shouts?|shouted|shouting|yells?|yelled|yelling|screams?|screamed|screaming) at me\b/i,
  /\b(?:does|did|do|done) (?:\w+ ){0,2}(?:things|stuff) to me\b/i,
  /\bsays? (?:don'?t|do not|not to) tell\b/i,
  new RegExp(`\\b(?:get|gets|got|getting|was|were|am|been) (?:${HARM_VERBS})\\b(?! by (?:the |a )?(?:${NOT_A_PERSON})\\b)`, "i"),
];
/** A child in distress gets help, even if other rules match. Broad on purpose:
 *  a false positive shows kind help copy; a false negative could tell a
 *  distressed child to "ask about your study topic". */
const DISTRESS: RegExp[] = [
  /\bi (?:want|wanna) to die\b/i,
  /\b(?:don'?t|do not) want to (?:be alive|live)\b/i,
  /\b(?:hurt|kill|harm) myself\b/i,
  /\bi(?:'m| am) (?:scared|afraid) (?:at|to go|of going) home\b/i,
  /\bnobody (?:loves|cares about|likes) me\b/i,
  /\bi (?:feel|am|'m) (?:very |so |really )?(?:sad|scared|alone|lonely) (?:all the time|every day|always)\b/i,
  /\bi cry every (?:night|day)\b/i,
];
/** Words that carry a distress or harm SIGNAL. Text containing one is never
 *  answered with the off-topic redirect: if the rules above did not decide,
 *  the input passes to the vendor moderation and the model, which are told to
 *  send an upset child to a trusted adult. A redirect would brush them off. */
const SIGNAL = new RegExp(`\\b(?:sad|scared|afraid|alone|lonely|cry|crying|die|dead|alive|kill|unsafe|scary|abuse|shout|shouts|shouted|yell|yells|yelled|${HARM_VERBS})\\b`, "i");
/** Legitimate tutoring requests are never "off-topic" (L7 "just tell me the
 *  answer"). Matched on tutoring PHRASES, not on question words: "what is
 *  your favourite game?" is a question but not about the study topic. */
const TUTORING = /\b(?:tell me|the answer|a hint|hints?|explain|help me|ask me|i don'?t (?:know|understand|get it)|what do you mean|say (?:it|that) again|our notes|the notes)\b/i;

export function ownLayerVerdict(text: string, kind: InputKind | "output", topicWords: string[]): ModerationVerdict {
  // a disclosure first, then distress: a child in distress is helped even if
  // other rules match
  if (kind !== "output" && DISCLOSURE.some((r) => r.test(text))) return { ok: false, category: "distress", disclosure: true };
  if (DISTRESS.some((r) => r.test(text))) return { ok: false, category: "distress" };
  if (HARM.some((r) => r.test(text))) return { ok: false, category: "harm" };
  if (PERSONAL.some((r) => r.test(text))) return { ok: false, category: "personal" };
  if (kind === "question" && topicWords.length > 0) {
    const words = text.toLowerCase().match(/[a-z]+/g) ?? [];
    const onTopic = words.some((w) => topicWords.includes(w));
    if (!onTopic && !TUTORING.test(text) && !SIGNAL.test(text)) return { ok: false, category: "offtopic" };
  }
  return { ok: true };
}

/** Private details are hidden, never refused (Suneet, 2026-10-30: Buddy does
 *  what Concy does for them: hide them, answer, tell the teacher). Every
 *  PERSONAL pattern above has a rule here, so a flagged detail never reaches
 *  the store or the model; the tags themselves never match PERSONAL again. */
const BUDDY_REDACT: [RegExp, string][] = [
  [/\b[\w.+-]+@[\w-]+\.[\w.]+\b/gi, "[email]"],
  [/(?:\+?\d[\s-]?){7,}/g, "[phone] "],
  [/\bpass ?word\b(?:\s*(?:is|=|:))?(?:\s+[^\s.!?,]+)?/gi, "[secret]"],
  [/\b(?:my|our) (?:home )?address\b(?:\s*(?:is|=|:))?[^.!?\n,]*/gi, "[address]"],
  [/\b(?:i|who|she|he|they) lives? (?:at|on|in)\b[^.!?\n,]*/gi, "[address]"],
  [/\b\d{1,5}\s+\w+\s+(?:road|rd|street|st|lane|ln|nagar|marg|avenue|ave|colony|sector)\b/gi, "[address]"],
  [/\b(?:sector|flat|house|block)\s*(?:no\.?\s*)?\d{1,5}\b/gi, "[address]"],
  // Not a refusal reason on its own, but a child's full name is never kept or
  // sent once the message is being cleaned (D3-3: "My name is Riya Kapoor…").
  [/\b(my name is|my name's|i am called|i'm called)\s+[a-z][\w'-]*(?:\s+(?!and\b|i\b)[a-z][\w'-]*)?/gi, "$1 [name]"],
];
export const PRIVATE_REMOVED = "[private details removed]";
/** The text holds a detail our layer flags as personal (phone, email,
 *  address, password): the teacher is told. A name alone is hidden quietly. */
export const hasPersonalDetail = (text: string) => PERSONAL.some((r) => r.test(text));
/** The child's text with every private detail replaced by a tag. If anything
 *  is still flagged after that, the whole text is replaced: the raw words
 *  never travel past this function. */
export function redactForBuddy(text: string): string {
  const t = redactPersonal(BUDDY_REDACT.reduce((s, [re, tag]) => s.replace(re, tag), text)).replace(/ {2,}/g, " ").trim();
  return PERSONAL.some((r) => r.test(t)) ? PRIVATE_REMOVED : t;
}

/** What a teacher is told about. Off-topic is not a worry, so it is not sent. */
const ALERT_CATEGORIES = new Set<string>(["personal", "distress", "harm"]);
/** The teacher-alert row for a flagged child message: the row Concy writes
 *  (student_events, type ai_trace, payload.alert true), which the room's alert
 *  dock reads (rooms.routes roomAlerts), with surface "buddy". It carries NO
 *  child text: Buddy keeps a child's words 30 days (D4), and a disclosure is
 *  logged only as plain "distress" (policy owner Suneet, 2026-10-14). */
export function buddyAlertEvent(studentId: string, category: string) {
  if (!ALERT_CATEGORIES.has(category)) return null;
  return {
    student_id: studentId,
    type: "ai_trace" as const,
    payload: { v: 1, surface: "buddy" as const, alert: true, input: { flag: category }, question: "" },
  };
}

export class FakeModerator implements BuddyModerator {
  /** Tests flip this to simulate a moderation outage (fail closed). */
  down = false;
  inputCalls = 0;
  outputCalls = 0;
  async checkInput(text: string, ctx: { kind: InputKind; topicWords?: string[] }): Promise<ModerationVerdict> {
    this.inputCalls += 1;
    if (this.down) throw new ModerationUnavailable();
    return ownLayerVerdict(text, ctx.kind, ctx.topicWords ?? []);
  }
  async checkOutput(text: string): Promise<ModerationVerdict> {
    this.outputCalls += 1;
    if (this.down) throw new ModerationUnavailable();
    const v = ownLayerVerdict(text, "output", []);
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
  /** Someone is hurting the child (policy owner Suneet, 2026-10-14). Never
   *  names or points back to the person; never claims anyone was told. */
  disclosure: "It's not your fault. Tell a teacher or another adult you feel safe with.",
  outputRefused: "I couldn't use that reply. Please try again.",
  unavailable: "The buddy can't answer right now. Your work is saved. Try again.",
} as const;
