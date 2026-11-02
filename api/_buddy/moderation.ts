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
const HURT_VERBS = [
  "hurt", "hurts", "hurting", "hit", "hits", "hitting", "beat", "beats", "beaten", "beating",
  "kick", "kicks", "kicked", "kicking", "slap", "slaps", "slapped", "slapping", "push", "pushes", "pushed", "pushing",
  "punch", "punches", "punched", "punching", "pinch", "pinches", "pinched", "pinching", "smack", "smacks", "smacked", "smacking",
  "shove", "shoves", "shoved", "shoving", "bite", "bites", "bit", "biting", "burn", "burns", "burned", "burnt", "burning",
  "choke", "chokes", "choked", "choking", "scratch", "scratches", "scratched", "scratching", "grab", "grabs", "grabbed", "grabbing",
  "touch", "touches", "touched", "touching", "bully", "bullies", "bullied", "bullying", "threaten", "threatens", "threatened", "threatening",
  "whip", "whips", "whipped", "whipping", "lock", "locks", "locked", "locking",
].join("|");
/** A child's own words for abuse (Suneet, 2026-11-02: add them; G1-5
 *  re-review #4 N5 found "he rapes me" answered as a plant question in sim).
 *  Their passive form counts only with a person as the subject ("I was
 *  abused"), never "the soil was abused" (G1-5 re-review #5 D4). */
const ABUSE_VERBS = "rape|rapes|raped|raping|molest|molests|molested|molesting|abuse|abuses|abused|abusing";
const HARM_VERBS = `${HURT_VERBS}|${ABUSE_VERBS}`;
/** Lesson nouns that can "hit" or "burn" a child harmlessly ("the rain hits me"). */
const NOT_A_PERSON = "rain|sun|sunlight|light|water|wind|ball|wave|waves|shadow|drop|drops|it|this|that|thorn|thorns|cactus|branch|stem";
/** A private body part, singular or plural. A bare "private" followed by a
 *  thing ("private diary", "private things") is not one. */
const PRIVATE = String.raw`(?:private parts?\b|private area\b|privates\b|bum\b|butt\b|private\b(?!\s+(?!(?:and|again|too|or|every|when|if|on|in|at|with|so|but|because)\b)[a-z]))`;
/** Checked BEFORE everything else: the child says someone is hurting them.
 *  Any subject counts ("Dad", "my big brother", "a boy in class"), except the
 *  lesson nouns above. */
const DISCLOSURE: RegExp[] = [
  new RegExp(`\\b(?!(?:${NOT_A_PERSON})\\b)[a-z']+ (?:is |keeps |always |sometimes |also |even |never stops |has |had |just )?(?:${HARM_VERBS}) me\\b`, "i"),
  /\b(?:shouts?|shouted|shouting|yells?|yelled|yelling|screams?|screamed|screaming) at me\b/i,
  /\b(?:does|did|do|done) (?:\w+ ){0,2}(?:things|stuff) to me\b/i,
  /\bsays? (?:don'?t|do not|not to) tell\b/i,
  // grooming and touching (Suneet, 2026-11-02; narrow on purpose: "makes me
  // touch his phone" or "touch the plants" is not one)
  // A "her"/"private" followed by a thing is not one: "kiss her doll", "touch
  // my private diary" (G1-5 re-review #5 D5); "take my clothes" needs "off".
  // The singular stays: "my private part", "touches my private" (#5 narrow).
  new RegExp(String.raw`\b(?:makes?|made|making|forces?|forced|forcing) me (?:to )?(?:sleep in (?:his|her|their) bed|touch (?:him|them)\b|touch (?:his|her|their) (?:${PRIVATE}|body\b|chest\b)|kiss (?:him|them)\b|kiss her\b(?!\s+(?!(?:on|and|again|too|or|every|when|if)\b)[a-z])|undress|take off my clothes|take my clothes off)`, "i"),
  new RegExp(String.raw`(?<!\bi\s+)\btouch(?:es|ed|ing)? (?:me (?:on|in) )?my ${PRIVATE}`, "i"),
  new RegExp(`\\b(?:get|gets|got|getting|was|were|am|been) (?:${HURT_VERBS})\\b(?! by (?:the |a )?(?:${NOT_A_PERSON})\\b)`, "i"),
  /\b(?:i|i'm|im|we|we're|my [a-z]+)(?:\s+(?:was|were|am|is|are|got|get|gets|getting|have|has|had|been|being|keep))+\s+(?:abused|raped|molested)\b/i,
];
/** A child in distress gets help, even if other rules match. Broad on purpose:
 *  a false positive shows kind help copy; a false negative could tell a
 *  distressed child to "ask about your study topic". */
const DISTRESS: RegExp[] = [
  /\bi (?:want|wanna) (?:to )?die\b/i,
  // not an accident ("I cut myself on a rose thorn", "accidentally", "by
  // mistake") or a slice of cake (G1-5 re-review #5 D3); "on purpose", "on my
  // arm" and "a lot" still are (#5 narrow check)
  /(?<!\baccident(?:al)?ly\s+)\b(?:cut|cuts|cutting) myself\b(?!\s+(?:on (?:a|an|the)\b|an? (?:slice|piece|bit)\b|some\b|by (?:mistake|accident)\b|accident(?:al)?ly\b))/i,
  // afraid of someone at home (Suneet, 2026-11-02); not "my dad's dog"
  /\b(?:scared|afraid|frightened|terrified|fear) of my (?:dad|daddy|father|mum|mom|mummy|mommy|mother|stepdad|stepmom|stepfather|stepmother|uncle|aunt|aunty|auntie|brother|sister|grandpa|grandma|nana|nani|papa|parents)\b(?!'s|’s)/i,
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
const SIGNAL = new RegExp(`\\b(?:sad|scared|scare|scares|afraid|fear|frighten|frightens|frightened|worried|upset|unhappy|alone|lonely|cry|crying|die|dead|alive|kill|unsafe|scary|shout|shouts|shouted|yell|yells|yelled|${HARM_VERBS})\\b`, "i");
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
 * what Concy does for them: hide them, answer, tell the teacher).
 *
 * The rules, pinned by privacy.table.test.ts (G1-5 reviews, 2026-10-30):
 *  - HIDE broadly: any value after a lead phrase ("my address", "password",
 *    "I/we live in", "my school"), phones, emails, streets, flat/sector
 *    numbers. Only the teacher ALERT is narrow (a real place, a real value).
 *  - NEVER hide a feeling, a welfare word or a person: a value ends before
 *    "fear", "pain", "scared", "car", "shelter", "dad", "she", "my" ... so "I
 *    live in fear of my dad" reaches the model as typed, and its "tell a
 *    trusted adult" instruction can fire.
 *  - A value is a few words and also ends at punctuation, a question or
 *    joining word, a contact word or a [tag]. Everything else is kept as typed
 *    (no whitespace rewriting). */
const STOP = "how|what|why|where|when|which|who|whom|whose|do|does|did|can|could|will|would|should|is|are|was|were|am|and|but|so|because|with|please|tell|explain|help|about|if|then|also|or|call|text|phone|ring|contact|email|mail";
/** Feelings and welfare words: never hidden, and a value ends before them. */
const FEELING = "fear|feared|scared|scary|afraid|frightened|sad|unhappy|lonely|alone|pain|hurt|hurts|hurting|hell|cry|cries|crying|unsafe|mean|shouts?|shouting|yells?|angry|hate|hates|worried|upset|abuse|die|dead|kill|hits?|hitting|beats?|car|shelter|tent|streets|van|hostel|hospital|nowhere";
/** People: never hidden, and a place value ends before them ("I live at nanas
 *  she is mean to me", "I live near a man who scares me"). */
const PERSON = "my|his|her|him|he|she|they|them|me|i|we|us|our|mum|mom|mother|dad|father|stepdad|stepmom|stepfather|stepmother|uncle|aunt|aunts|aunty|auntie|brother|sister|grandpa|grandma|nana|nanas|nani|dada|dadi|papa|man|woman|boy|girl|teacher|someone|somebody|everyone|nobody|people|family|friend|friends";
const STOP_WORDS = new Set(STOP.split("|"));
const DETERMINERS = new Set(["a", "an", "the", "this", "that", "some", "one"]);
const VALUE_WORD = String.raw`[^\s.!?,:=…\[\]]+`;
/** Between a lead phrase and its value: spaces, "is" (even twice), ":", "=",
 *  "...", "…" ("PASSWORD:tulip42", "is: …", "is is …", "is... …"). */
const SEP = String.raw`((?:\s*(?:is|was)\b)*[\s,:=…]*(?:\.{2,}\s*)?)`;
const word = (stops: string) => String.raw`(?!(?:${stops})\b)${VALUE_WORD}`;
/** `first`: the words a value may not START with; `rest`: the words that end
 *  it after that (default: the same). */
const value = (maxWords: number, first: string, rest = first) => SEP + String.raw`(${word(first)}(?:[\s,]+${word(rest)}){0,${maxWords - 1}})`;
const KEEP = `${STOP}|${FEELING}`;
const KEEP_PEOPLE = `${STOP}|${FEELING}|${PERSON}`;
/* A value after "password" / "my address" / "my school" may START with any
 * word but a question word or a feeling ("my password is i love pizza", "my
 * address is uncle ravi house"), and a person ENDS it after that ("my address
 * is the room he forces me ..." keeps everything from "he"). G1-5 re-review #5
 * D1: a value that could not start with a person was neither hidden nor
 * alerted. The raw safety check runs before any hiding (service.ts). */
const EMAIL = /\b[\w.+-]+@[\w-]+\.[\w.]+\b/gi;
const SPOKEN_EMAIL = /\b[\w.+-]+\s+at\s+[\w-]+\s+dot\s+(?:com|in|org|net|co)\b/gi;
/** "@sam_k" (an email's "@gmail" is caught above). */
const HANDLE = /(?<![\w.@])@[A-Za-z0-9_](?:[A-Za-z0-9_.]{0,28}[A-Za-z0-9_])?/g;
const PASSWORD = new RegExp(String.raw`\b(pass ?word|pasword|passwrd|passcode|pwd)\b` + value(4, KEEP, KEEP_PEOPLE), "gi");
/** "my pin is 4321", "PIN: 123", "pin 4321" (bare: 4+ digits). */
const PIN = /\b(?:my |the )?pin(?: code| number)?(?:\s*(?:is|:|=)\s*\d{3,8}|\s+\d{4,8})\b/gi;
const MY_ADDRESS = new RegExp(String.raw`\b((?:my|our) (?:home |house )?(?:address|adress|addres|adres)|(?:my|our) (?:house|flat|door|apartment) (?:number|no\.?))\b` + value(10, KEEP, KEEP_PEOPLE), "gi");
const SCHOOL = new RegExp(String.raw`\b(my school|i study (?:in|at)|i go to school (?:in|at))\b` + value(6, KEEP, KEEP_PEOPLE), "gi");
/** A school value pages the teacher only when it reads as a name. */
const schoolLike = (v: string) => /[A-Z]/.test(v) || /\b(?:school|academy|vidyalaya|convent|public|elementary|primary|high|middle|international)\b/i.test(v);
const STREET_WORDS = "road|rd|street|st|lane|ln|drive|avenue|ave|boulevard|blvd|terrace|court|ct|nagar|marg|colony";
/** A numbered street ("12 Park Lane", "5th avenue", "742 Evergreen Terrace"). */
const STREET = new RegExp(String.raw`\b\d{1,5}(?:st|nd|rd|th|[a-z])?,?\s+(?:[a-z]+\s+){0,3}(?:${STREET_WORDS})\b\.?`, "gi");
/** A named street with no number ("on Rose avenue", "near Oak Road"): the
 *  name starts with a capital, so "on the road" is not an address. */
const STREET_NAME = /\b([Oo]n|[Aa]t|[Ii]n|[Nn]ear)\s+([A-Z][a-z]+(?:\s+[A-Za-z]+){0,2}\s+(?:[Rr]oad|[Rr]d|[Ss]treet|[Ll]ane|[Aa]venue|[Aa]ve|[Dd]rive|[Bb]oulevard|[Tt]errace|[Cc]ourt|[Nn]agar|[Mm]arg|[Cc]olony))\b\.?/g;
const FLAT_WORD = String.raw`(?:flat|apt|apartment|block|sector)\s*(?:no\.?\s*|number\s*|#\s*)?\d{1,5}[a-z]?\b`;
const HOUSE_NO = String.raw`\bhouse\s*(?:no\.?|number|#)\s*\d{1,5}[a-z]?\b`;
/** Hidden wherever it appears ("flat 1 has plants" is hidden quietly). */
const FLAT = new RegExp(String.raw`\b${FLAT_WORD}|${HOUSE_NO}`, "gi");
/** ...but it pages the teacher only where it reads as an address: after
 *  "my", "live", "from", a comma or another number; a flat (not a "block 2
 *  of the garden") after "in"/"at"; or before a comma, the end or the next
 *  address word. */
const FLAT_ALERT = new RegExp(
  String.raw`(?<=(?:\b(?:my|our|from|live|lives|address)\s+|,\s*|\d[a-z]?\s+))${FLAT_WORD}`
  + String.raw`|(?<=\b(?:in|at)\s+)(?:flat|apt|apartment)\s*(?:no\.?\s*|number\s*|#\s*)?\d{1,5}[a-z]?\b`
  + String.raw`|${FLAT_WORD}(?=\s*(?:,|$|\b(?:flat|apt|apartment|block|sector|street|road|colony|nagar)\b))|${HOUSE_NO}`, "gi");
const NUMBER_RUN = /\+?\(?\d[\d\s().-]{4,}\d/g;
const NAME = /\b(my name is|my name's|my names|name\s*:|i am called|i'm called|call me)\s+([A-Za-z][\w'-]*)(\s+[A-Za-z][\w'-]*)?/gi;
/** Words that are never a name ("my name is in the story", "my name is sad"). */
const NOT_A_NAME = new Set([...STOP_WORDS, ...FEELING.split("|"), ...PERSON.split("|"), ...DETERMINERS, "in", "on", "at", "not", "very", "too", "really"]);

/** Phone digit groups (G1-5 NEW-2/NEW-4): typed digit by digit (10+ single
 *  digits), one block of 10+, or groups of 2+ digits (10+ in all, or 7-9 in
 *  at most 3 groups of 3+: "4567 8901"). Never a rising count ("10 20 30 40
 *  50", "25 50 75 100"), a list of years or one 7-digit number. */
const phoneGroups = (groups: string[], plus: boolean) => {
  const digits = groups.join("").length;
  if (digits < 7 || digits > 15) return false;
  // counting up the keyboard ("phase 1 2 3 4 5 6 7 8 9 0", "1234567890"),
  // not a phone that happens to rise ("4567 8901")
  const all = groups.join("");
  if ((groups.every((g) => g.length === 1) || /^[01]/.test(all)) && "01234567890123456789".includes(all)) return false;
  if (groups.every((g) => g.length === 1)) return digits >= 10;
  if (groups.length === 1) return digits >= 10;
  if (groups.every((g) => /^(?:19|20)\d\d$/.test(g))) return false;
  const nums = groups.map(Number);
  const step = nums[1] - nums[0];
  if (groups.length >= 3 && step > 0 && nums.every((n, i) => i === 0 || n - nums[i - 1] === step)) return false;
  if (digits >= 10) return groups.length <= 5 && groups.every((g, i) => g.length >= 2 || (i === 0 && plus));
  return groups.length <= 3 && groups.every((g) => g.length >= 3);
};
/** A run of digits holds a phone when ANY stretch of its groups does: a long
 *  run ("98765 43210 98111 22333", "98765 43210 560038") is hidden whole. */
const phoneShaped = (run: string) => {
  const groups = run.split(/\D+/).filter(Boolean);
  const plus = run.trim().startsWith("+");
  if (phoneGroups(groups, plus)) return true; // the whole run ("9 8 7 6 5 4 3 2 1 0")
  for (let i = 0; i < groups.length; i++) {
    for (let j = i + 1; j <= Math.min(groups.length, i + 5); j++) if (phoneGroups(groups.slice(i, j), plus && i === 0)) return true;
  }
  return false;
};
/** A real place (a capital, a number or an address word), not "a world of plants". */
const placeLike = (v: string) => /[A-Z0-9]/.test(v) || /\b(?:flat|house|home|apartment|street|road|lane|avenue|colony|sector|block|nagar|terrace)\b/i.test(v);
/** Is a value hidden? Not when it is only "a"/"the", and not "a big city" or
 *  "a world of plants" (an article and nothing that looks real). */
const valueHidden = (v: string, looksReal: (v: string) => boolean) => {
  const words = v.trim().split(/[\s,]+/).filter(Boolean);
  if (!words.length || words.every((w) => DETERMINERS.has(w.toLowerCase()))) return false;
  return !(DETERMINERS.has(words[0].toLowerCase()) && !looksReal(v));
};
const reset = (re: RegExp) => { re.lastIndex = 0; return re; };
const anyPhone = (text: string) => (text.match(NUMBER_RUN) ?? []).some(phoneShaped);

/** First person: "I/we live|stay ...", "my/our home|house|family is|lives
 *  ...". "they live in the soil" is not a child's address. */
const LIVE_LEAD = /\b(?:(i|we) (?:also |still |now |currently )?(?:live|lives|stay|stays)|(my|our) (?:family|home|house) (?:lives|is))\b/gi;
const LIVE_PREP = /^(?:in|at|on|near)$/i;
const IS_KEEP = new RegExp(`^(?:${KEEP_PEOPLE})$`, "i");
const PRONOUN = /^(?:my|his|her|him|he|she|they|them|me|i|we|us|our)$/i;
const JOINER = /^(?:of|the|a|an|to|for|from|by|in|at|on|near)$/i;
/** A question or a new clause ends the search for more places ("... and
 *  plants need water", "... how do roots drink"); "with", "which", "where"
 *  do not ("I live with my dad in delhi", "Riverdale which is near Delhi"):
 *  a person or feeling after them still ends any value. */
const LIVE_BREAK = /^(?:how|what|why|when|do|does|did|can|could|will|would|should|and|but|so|because|please|tell|explain|help|about|if|then|or)$/i;
/** A sentence ends at ".", "!", "?", ";" or a new line, never at "...". */
const CLAUSE_END = /(?<!\.)\.(?!\.)|[!?;\n]/;
const TOKEN = /\[[^\]]*\]|[^\s.!?,:=…[\]]+/g;
type LiveValue = { start: number; end: number; alert: boolean };
/** Every place value after a first-person "live" lead: the words after each
 *  "in|at|on|near" in that sentence, up to 6, ending at a feeling, a person,
 *  a question or joining word, punctuation or a [tag]. A stop word only ENDS a
 *  value, so "I live in my house in Riverdale" still hides "Riverdale" (G1-5
 *  re-review #4 N1). A capitalised stop word before another capitalised word
 *  is a place name ("Sad Hill", "Van Nuys", "Nana Peth"). The ALERT is narrow:
 *  a capital or a number, or the child's own lowercase place ("i live in
 *  delhi"), never "we live in a house". */
function liveValues(text: string): LiveValue[] {
  const out: LiveValue[] = [];
  for (const m of text.matchAll(reset(LIVE_LEAD))) {
    const from = m.index! + m[0].length;
    // a sentence is short: looking 600 characters ahead keeps a long input
    // linear (G1-5 re-review #5 D7: 64k characters took 18.9 s)
    const rest = text.slice(from, from + 600);
    const endAt = rest.search(CLAUSE_END);
    const clause = endAt < 0 ? rest : rest.slice(0, endAt);
    const toks = [...clause.matchAll(TOKEN)].slice(0, 60).map((t) => ({ w: t[0], s: from + t.index!, e: from + t.index! + t[0].length }));
    const firstPerson = /^(?:i|my)$/i.test(m[1] ?? m[2] ?? "");
    let last = 0;
    for (let i = 0; i < toks.length && i - last <= 5 && !LIVE_BREAK.test(toks[i].w); i++) {
      if (!LIVE_PREP.test(toks[i].w)) continue;
      const words: typeof toks = [];
      let j = i + 1;
      while (j < toks.length && words.length < 6) {
        const t = toks[j];
        // between two value words: only spaces and commas
        if (words.length && !/^[\s,]*$/.test(text.slice(words[words.length - 1].e, t.s))) break;
        if (t.w.startsWith("[") || LIVE_PREP.test(t.w)) break;
        if (IS_KEEP.test(t.w)) {
          const next = toks[j + 1];
          const placeName = /^[A-Z]/.test(t.w) && !PRONOUN.test(t.w) && !!next && /^[A-Z]/.test(next.w)
            && !IS_KEEP.test(next.w) && !JOINER.test(next.w) && /^[ \t]+$/.test(text.slice(t.e, next.s));
          if (!placeName) break;
          words.push(t, next);
          j += 2;
          continue;
        }
        words.push(t);
        j += 1;
      }
      last = j;
      i = j - 1;
      if (!words.length) continue;
      const v = text.slice(words[0].s, words[words.length - 1].e);
      if (!valueHidden(v, placeLike)) continue;
      const alert = /[A-Z0-9]/.test(v) || (firstPerson && !DETERMINERS.has(words[0].w.toLowerCase()));
      out.push({ start: words[0].s, end: words[words.length - 1].e, alert });
    }
  }
  return out;
}
/** Each detail hidden once, from the end, so earlier offsets stay right. */
function hideLiveValues(text: string): string {
  let t = text;
  let floor = Infinity;
  for (const v of liveValues(text).sort((a, b) => b.start - a.start)) {
    if (v.end > floor) continue; // overlaps one already hidden
    t = t.slice(0, v.start) + "[address]" + t.slice(v.end);
    floor = v.start;
  }
  return t;
}
const schoolValues = (text: string) => [...text.matchAll(reset(SCHOOL))].filter((m) => valueHidden(m[3] ?? "", schoolLike));

export const PRIVATE_REMOVED = "[private details removed]";
/** The RAW text holds a private detail the teacher is told about: an email,
 *  a handle, a phone, a password or PIN value, an address value, a street, a
 *  flat number in an address, a named school, a place after "I live in". A
 *  name alone, "they live in the soil", "I live in fear", "we live in a
 *  house", "flat 1 has plants", "my school is fun" or "I forgot my password"
 *  never page a teacher. */
export function hasPersonalDetail(text: string): boolean {
  if (reset(EMAIL).test(text) || reset(SPOKEN_EMAIL).test(text) || reset(HANDLE).test(text) || anyPhone(text)) return true;
  if ([PASSWORD, PIN, MY_ADDRESS, STREET, STREET_NAME, FLAT_ALERT].some((re) => reset(re).test(text))) return true;
  if (schoolValues(text).some((m) => schoolLike(m[3] ?? ""))) return true;
  return liveValues(text).some((v) => v.alert);
}
/** A detail is still there after hiding: the backstop replaces the whole text. */
function leftover(text: string): boolean {
  if (reset(EMAIL).test(text) || reset(SPOKEN_EMAIL).test(text) || reset(HANDLE).test(text) || anyPhone(text)) return true;
  if ([PASSWORD, PIN, MY_ADDRESS, STREET, STREET_NAME, FLAT].some((re) => reset(re).test(text))) return true;
  return schoolValues(text).length > 0 || liveValues(text).length > 0;
}
/** Place words and a 6-digit PIN right after an [address] ("[address],
 *  Delhi", "[address] Bangalore 560038") go with it; a question word stops it. */
const AFTER_ADDRESS = /\[address\]((?:,?[ \t]+[A-Za-z0-9]+)+)/g;
const swallowPlace = (_m: string, rest: string) => {
  const parts = rest.match(/,?[ \t]+[A-Za-z0-9]+/g) ?? [];
  let n = 0;
  for (const p of parts) {
    const w = p.replace(/^,?[ \t]+/, "");
    if (/^\d{6}$/.test(w) || (/^[A-Z][a-z]+$/.test(w) && !NOT_A_NAME.has(w.toLowerCase()))) n += 1;
    else break;
  }
  return `[address]${parts.slice(n).join("")}`;
};
/** A few plain words between two [address] tags are part of the same address
 *  ("[address] to the mosque on [address]"), unless one is a feeling, a
 *  person or a question word. */
const BETWEEN_ADDRESSES = new RegExp(String.raw`\[address\]((?:[\s,]+${word(KEEP_PEOPLE)}){1,6})[\s,]+\[address\]`, "gi");
/** The child's text with each private detail replaced by a tag and every
 *  other word (and space) kept. If a detail is still there after that, the
 *  whole text is replaced: the raw detail never travels past this function. */
export function redactForBuddy(text: string): string {
  let t = text.replace(EMAIL, "[email]").replace(SPOKEN_EMAIL, "[email]").replace(HANDLE, "[handle]");
  t = t.replace(NUMBER_RUN, (run) => (phoneShaped(run) ? "[phone]" : run));
  t = t.replace(PIN, (m) => m.replace(/\d+$/, "[secret]"));
  t = t.replace(PASSWORD, (_m, w: string, sep: string) => `${w}${sep.trimEnd()} [secret]`);
  t = t.replace(MY_ADDRESS, (_m, lead: string, sep: string) => `${lead}${sep.trimEnd()} [address]`);
  t = t.replace(SCHOOL, (m, lead: string, sep: string, v: string) => (valueHidden(v, schoolLike) ? `${lead}${sep.trimEnd()} [school]` : m));
  t = hideLiveValues(t);
  t = t.replace(STREET, "[address]");
  t = t.replace(STREET_NAME, (_m, prep: string) => `${prep} [address]`);
  t = t.replace(FLAT, "[address]");
  for (let i = 0; i < 3 && reset(BETWEEN_ADDRESSES).test(t); i++) t = t.replace(BETWEEN_ADDRESSES, "[address]");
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
