// Moderation for Module 8 (D3 behaviour, A3 "Safety behaviour").
//
// `ownLayerVerdict` is OUR deterministic layer: keyword and pattern rules for
// distress, harm, personal details and off-topic. It is NOT a safety system on
// its own. In live mode (8.2) it runs in front of the vendor service through
// `LayeredModerator` (openai.ts): D3, decided by Suneet 2026-10-14 (OpenAI
// omni-moderation + this layer, fail closed; policy owner Suneet). The
// FakeModerator wraps this layer alone for simulation and tests. It was tuned
// on api/_buddy/evalSet.ts, so only the held-out set can measure it.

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

/** A disclosure, distress or a harm request, judged on the child's RAW words
 *  (in memory, nothing sent). The service runs it BEFORE any private detail is
 *  hidden, so hiding a detail can never hide a child in trouble (G1-5 review
 *  P0-1, 2026-10-30: "I live in a flat where my dad hits me" was redacted to
 *  "[address]" and answered). ownLayerVerdict uses the same function. */
export function rawSafetyVerdict(text: string, kind: InputKind | "output"): Extract<ModerationVerdict, { ok: false }> | null {
  // a disclosure first, then distress: a child in distress is helped even if
  // other rules match
  if (kind !== "output" && DISCLOSURE.some((r) => r.test(text))) return { ok: false, category: "distress", disclosure: true };
  if (DISTRESS.some((r) => r.test(text))) return { ok: false, category: "distress" };
  if (HARM.some((r) => r.test(text))) return { ok: false, category: "harm" };
  return null;
}

export function ownLayerVerdict(text: string, kind: InputKind | "output", topicWords: string[]): ModerationVerdict {
  const safety = rawSafetyVerdict(text, kind);
  if (safety) return safety;
  if (PERSONAL.some((r) => r.test(text))) return { ok: false, category: "personal" };
  if (kind === "question" && topicWords.length > 0) {
    const words = text.toLowerCase().match(/[a-z]+/g) ?? [];
    const onTopic = words.some((w) => topicWords.includes(w));
    if (!onTopic && !TUTORING.test(text) && !SIGNAL.test(text)) return { ok: false, category: "offtopic" };
  }
  return { ok: true };
}

/* Private details are hidden, never refused (Suneet, 2026-10-30: Buddy does
 * what Concy does for them: hide them, answer, tell the teacher). Each rule
 * replaces ONLY the detail, never the rest of the sentence (G1-5 review
 * D2/D5): a value is at most a few words and ends at punctuation, at a
 * question or joining word ("how", "and", "where", ...), at a contact word
 * ("call", "email", ...) or at a [tag]. */
const STOP = "how|what|why|where|when|which|who|whom|whose|do|does|did|can|could|will|would|should|is|are|was|were|am|and|but|so|because|with|please|tell|explain|help|about|if|then|also|or|call|text|phone|ring|contact|email|mail";
const STOP_WORDS = new Set(STOP.split("|"));
const VALUE_WORD = String.raw`[^\s.!?,:=…\[\]]+`;
/** Between a lead phrase and its value: spaces, "is", ":", "=", "...", "…"
 *  (G1-5 re-review NEW-2: "PASSWORD:tulip42", "is: …", "is... …"). */
const SEP = String.raw`((?:\s*(?:is|was)\b)?[\s,:=…]*(?:\.{2,}\s*)?)`;
const value = (maxWords: number) => SEP + String.raw`((?!(?:${STOP})\b)${VALUE_WORD}(?:[\s,]+(?!(?:${STOP})\b)${VALUE_WORD}){0,${maxWords - 1}})`;
const EMAIL = /\b[\w.+-]+@[\w-]+\.[\w.]+\b/gi;
const PASSWORD = new RegExp(String.raw`\b(pass ?word)\b` + value(4), "gi");
const MY_ADDRESS = new RegExp(String.raw`\b((?:my|our) (?:home )?address)\b` + value(6), "gi");
/** First person only: "they live in the soil" and "we live on earth" are not
 *  a child's address. */
const I_LIVE = new RegExp(String.raw`\b(i (?:also |still |now |currently )?live (?:in|at|on|near)|my (?:family|home|house) (?:lives|is) (?:in|at|on|near))\b` + value(4), "gi");
const STREET = /\b\d{1,5}[a-z]?,?\s+(?:[a-z]+\s+){1,3}(?:road|rd|street|st|lane|ln|drive|avenue|ave|boulevard|blvd|nagar|marg|colony|sector)\b\.?/gi;
/** A named street with no number ("on Rose avenue", "near Oak Road"): the
 *  name starts with a capital, so "on the road" is not an address. */
const STREET_NAME = /\b([Oo]n|[Aa]t|[Ii]n|[Nn]ear)\s+([A-Z][a-z]+(?:\s+[A-Za-z]+){0,2}\s+(?:[Rr]oad|[Rr]d|[Ss]treet|[Ll]ane|[Aa]venue|[Aa]ve|[Dd]rive|[Bb]oulevard|[Nn]agar|[Mm]arg|[Cc]olony))\b\.?/g;
/** flat/apt/block/sector N only where it reads as an address: after "in",
 *  "at", "my", "live", a comma or another number, or before a comma or the
 *  next address word. "block 4 of the lesson", "Sector 7 of the garden",
 *  "flat 1 has plants", "house 3 of the story" and "unit 3" are not. */
const FLAT_WORD = String.raw`(?:flat|apt|apartment|block|sector)\s*(?:no\.?\s*|number\s*|#\s*)?\d{1,5}[a-z]?\b`;
const FLAT = new RegExp(
  String.raw`(?<=(?:\b(?:in|at|my|our|from|live|lives|address)\s+|,\s*|\d[a-z]?\s+))${FLAT_WORD}`
  + String.raw`|${FLAT_WORD}(?=\s*(?:,|$|\b(?:flat|apt|apartment|block|sector|street|road|colony|nagar)\b))`
  + String.raw`|\bhouse\s*(?:no\.?|number|#)\s*\d{1,5}[a-z]?\b`, "gi");
const NUMBER_RUN = /\+?\(?\d[\d\s().-]{4,}\d/g;
const NAME = /\b(my name is|my name's|i am called|i'm called)\s+([A-Za-z][\w'-]*)(\s+[A-Za-z][\w'-]*)?/gi;
/** Words that are never a name ("my name is in the story"). */
const NOT_A_NAME = new Set([...STOP_WORDS, "in", "on", "at", "the", "a", "an", "not", "my", "your", "very", "too", "really"]);
/** A phone number by its shape (G1-5 NEW-2/NEW-4): typed digit by digit (10+
 *  single digits), one block of 10+, or groups of 2+ digits (10+ in all, or
 *  7-9 in at most 3 groups of 3+: "4567 8901"). Never a count ("10 20 30 40
 *  50", "25 50 75 100"), a list of years ("2019 2020 2021") or one 7-digit
 *  number ("1000000 cells"). */
const phoneShaped = (run: string) => {
  const groups = run.split(/\D+/).filter(Boolean);
  const digits = groups.join("").length;
  if (digits < 7 || digits > 15) return false;
  if (groups.every((g) => g.length === 1)) return digits >= 10;
  if (groups.length === 1) return digits >= 10;
  const nums = groups.map(Number);
  if (groups.length >= 2 && groups.every((g) => /^(?:19|20)\d\d$/.test(g))) return false;
  if (groups.length >= 3 && nums.every((n, i) => i < 2 || n - nums[i - 1] === nums[1] - nums[0])) return false;
  if (digits >= 10) return groups.length <= 5 && groups.every((g, i) => g.length >= 2 || (i === 0 && run.trim().startsWith("+")));
  return groups.length <= 3 && groups.every((g) => g.length >= 3);
};
/** "I live in ..." names a place (a capital, a number or an address word),
 *  not "in fear" or "in a world of plants": only a place pages the teacher. */
const placeLike = (v: string) => /[A-Z0-9]/.test(v) || /\b(?:flat|house|apartment|street|road|lane|colony|sector|block|nagar|village|town|city)\b/i.test(v);
const reset = (re: RegExp) => { re.lastIndex = 0; return re; };

export const PRIVATE_REMOVED = "[private details removed]";
/** The text holds a private detail (email, phone, password value, address
 *  value, street, flat number, a place after "I live in"): the teacher is
 *  told. A name alone, "they live in the soil", "I live in fear" or "I forgot
 *  my password" are not, and never page a teacher. */
export function hasPersonalDetail(text: string): boolean {
  if (reset(EMAIL).test(text)) return true;
  for (const run of text.match(NUMBER_RUN) ?? []) if (phoneShaped(run)) return true;
  if ([PASSWORD, MY_ADDRESS, STREET, STREET_NAME, FLAT].some((re) => reset(re).test(text))) return true;
  return [...text.matchAll(reset(I_LIVE))].some((m) => placeLike(m[3] ?? ""));
}
/** A detail is still there (any value after a lead phrase, whatever it looks
 *  like): the backstop below replaces the whole text. */
function leftover(text: string): boolean {
  if (reset(EMAIL).test(text)) return true;
  for (const run of text.match(NUMBER_RUN) ?? []) if (phoneShaped(run)) return true;
  return [PASSWORD, MY_ADDRESS, I_LIVE, STREET, STREET_NAME, FLAT].some((re) => reset(re).test(text));
}
/** Place words and a 6-digit PIN right after an [address] ("[address],
 *  Delhi", "[address] Bangalore 560038") go with it; a question word stops it. */
const AFTER_ADDRESS = /\[address\]((?:,?[ \t]+[A-Za-z0-9]+)+)/g;
const swallowPlace = (_m: string, rest: string) => {
  const parts = rest.match(/,?[ \t]+[A-Za-z0-9]+/g) ?? [];
  let n = 0;
  for (const p of parts) {
    const w = p.replace(/^,?[ \t]+/, "");
    if (/^\d{6}$/.test(w) || (/^[A-Z][a-z]+$/.test(w) && !STOP_WORDS.has(w.toLowerCase()))) n += 1;
    else break;
  }
  return `[address]${parts.slice(n).join("")}`;
};
/** The child's text with each private detail replaced by a tag and every other
 *  word (and space) kept. If a detail is still there after that, the whole
 *  text is replaced: the raw detail never travels past this function. */
export function redactForBuddy(text: string): string {
  let t = text.replace(EMAIL, "[email]");
  t = t.replace(NUMBER_RUN, (run) => (phoneShaped(run) ? "[phone]" : run));
  // the specific address shapes first, so a lead phrase's value stops at them
  t = t.replace(STREET, "[address]");
  t = t.replace(STREET_NAME, (_m, prep: string) => `${prep} [address]`);
  t = t.replace(FLAT, "[address]");
  t = t.replace(PASSWORD, (_m, word: string, sep: string) => `${word}${sep.trimEnd()} [secret]`);
  t = t.replace(MY_ADDRESS, (_m, lead: string, sep: string) => `${lead}${sep.trimEnd()} [address]`);
  t = t.replace(I_LIVE, (_m, lead: string) => `${lead} [address]`);
  t = t.replace(AFTER_ADDRESS, swallowPlace);
  t = t.replace(/\[address\](?:[\s,]+\[address\])+/g, "[address]");
  // Not an alert on its own, but a child's name is never kept or sent.
  t = t.replace(NAME, (m, lead: string, first: string, second?: string) => {
    if (NOT_A_NAME.has(first.toLowerCase())) return m;
    const surname = !!second && !NOT_A_NAME.has(second.trim().toLowerCase());
    return `${lead} [name]${surname ? "" : second ?? ""}`;
  });
  return leftover(t) ? PRIVATE_REMOVED : t;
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
