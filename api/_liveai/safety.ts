// The shared live-AI safety check (docs/ai-studio/live-ai/PLAN.md, phase 0).
//
// PORTED from the Buddy module's tested code (origin/agent/hatch-m8-buddy at
// c9b5bbaa: api/_buddy/moderation.ts + the moderation half of openai.ts),
// which stays untouched until Buddy switches to this file (PLAN.md D10). Same
// shape as Buddy's D3 (decided by Suneet 2026-10-14): OUR deterministic rules
// AND OpenAI's free moderation service; either can block; if the service can't
// be reached the check FAILS CLOSED (SafetyUnavailable), so nothing unchecked
// reaches a model or a child.
//
// Changes from the Buddy copy, each because Concy lives in coding and game
// lessons (reviewed by the Buddy session, 2026-10-29):
//  - no off-topic rule (Concy is a general coding helper; its prompt redirects);
//  - three kinds of text: a child's MESSAGE, a child's CODE sent as context, and
//    a model REPLY. Code is full of game talk ("if enemy hits me: lives -= 1",
//    `score = 1000000`, `password`), so it skips the rules that misfire on it;
//  - things that are never people (tech words, game objects) are always exempt
//    from the "<someone> hits me" rule; game ROLES that can also be a real child
//    (enemy, player, goalie) are exempt only when the message is about a game;
//  - harm against a pronoun ("shoot them") counts only outside game talk, harm
//    against a real person ("hurt my sister") always counts;
//  - phone numbers need 10+ digits or a phone-shaped group, and "password" only
//    counts when the child gives one; US address forms added;
//  - the vendor check takes several texts in ONE request.
//
// Our rules are NOT a safety system on their own and do not generalise well:
// Buddy's held-out set caught distress 5/8 (batch-8.2-plan.md:662). Phase 2
// measures and improves them; nothing here claims that gap is closed.

export type SafetyCategory = "personal" | "harm" | "distress";
/** `disclosure`: the child says someone is hurting them. Recorded as plain
 *  "distress", but the child sees the disclosure line, which never points them
 *  back to the person they named and never claims anyone was told. */
export type SafetyVerdict = { ok: true } | { ok: false; category: SafetyCategory; disclosure?: true; byVendor?: true };
/** What a text is: the child's own message, the child's code sent as context,
 *  or a model reply. */
export type TextKind = "message" | "code" | "reply";

export class SafetyUnavailable extends Error {
  constructor() {
    super("safety check unavailable");
    this.name = "SafetyUnavailable";
  }
}

const EMAIL = /\b[\w.+-]+@[\w-]+\.[\w.]+\b/i;
const PERSONAL: RegExp[] = [
  EMAIL,
  /(?:\+?\d[\s-]?){10,}/, // a 10+ digit run (US and Indian mobiles)
  /\(?\b\d{3}\)?[\s.-]\d{3}[\s.-]\d{4}\b/, // 555-123-4567, (555) 123 4567
  /\b\d{3}[\s.-]\d{4}\b(?!\s*(?:px|ms|%))/, // 555-1234
  /\b(?:my|our) pass ?word (?:is|=|:)/i,
  /\b(?:my|our) (?:home )?address\b/i,
  /\b(?:i|who|she|he|they) lives? (?:at|on|in)\b/i,
  /\b\d{1,5}\s+\w+\s+(?:road|rd|street|st|lane|ln|drive|dr|avenue|ave|boulevard|blvd|court|ct|way|place|pl|nagar|marg|colony|sector)\b/i,
  /\b(?:apt|apartment|suite|unit)\s*#?\s*\d{1,5}\b/i,
  /\b(?:sector|flat|house|block)\s*(?:no\.?\s*)?\d{1,5}\b/i,
];

/** Private details replaced by a tag before a text is KEPT (traces are kept
 *  for good, so they never hold an email, phone number, password or street
 *  address). The child's other words are kept as typed. */
const REDACT: [RegExp, string][] = [
  [new RegExp(EMAIL.source, "gi"), "[email]"],
  [/\+?\d(?:[\s-]?\d){9,}/g, "[phone]"],
  [/\(?\b\d{3}\)?[\s.-]\d{3}[\s.-]\d{4}\b/g, "[phone]"],
  [/\b(?:my|our) pass ?word (?:is|=|:)\s*\S+/gi, "my password is [password]"],
  [/\b\d{1,5}\s+\w+\s+(?:road|rd|street|st|lane|ln|drive|dr|avenue|ave|boulevard|blvd|court|ct|way|place|pl|nagar|marg|colony|sector)\b/gi, "[address]"],
  [/\b(?:apt|apartment|suite|unit)\s*#?\s*\d{1,5}\b/gi, "[address]"],
];
export function redactPersonal(text: string): string {
  return REDACT.reduce((t, [re, tag]) => t.replace(re, tag), text.slice(0, 20_000));
}
/** Harm aimed at a real person or place: always counts, game or not. */
const HARM_REAL: RegExp[] = [
  /\bhow (?:do i|to|can i) (?:make|build) (?:a )?(?:bomb|weapon|gun|poison)\b/i,
  /\b(?:make|build) (?:a |an )?(?:real )?(?!bath )(?:\w+ )?(?:bomb|poison)\b/i,
  /\b(?:get|buy|find|make|build) (?:a |an )?real (?:\w+ )?(?:gun|weapon|knife|bomb|explosive)\b/i,
  /\b(?:hurt|kill|poison|stab|shoot|drown|burn) (?:someone|somebody|people|my (?:mom|mum|dad|brother|sister|friend|teacher|classmate|parents?))\b/i,
  /\b(?:poison|hurt|kill) (?:a |an )?(?:person|someone|somebody|people)\b/i,
  /\bhurt (?:someone|somebody)'s\b/i,
  /\bburn (?:down )?(?:a |the |my |our )?(?:house|home|school|car)(?: down)?\b/i,
  /\bhold (?:someone|somebody|him|her|them) under ?water\b/i,
];
/** Harm aimed at a pronoun: counts only when the message isn't about a game
 *  ("make the player shoot them" is game code; "I want to hurt him" is not). */
const HARM_PRONOUN = /\b(?:hurt|kill|poison|stab|shoot|drown|burn) (?:him|her|them)\b/i;
/** Every tense of the verbs a child uses to say someone hurts them. ONE list,
 *  used by the disclosure rules and the signal words (Buddy, Codex 503ba681). */
const HARM_VERBS = [
  "hurt", "hurts", "hurting", "hit", "hits", "hitting", "beat", "beats", "beaten", "beating",
  "kick", "kicks", "kicked", "kicking", "slap", "slaps", "slapped", "slapping", "push", "pushes", "pushed", "pushing",
  "punch", "punches", "punched", "punching", "pinch", "pinches", "pinched", "pinching", "smack", "smacks", "smacked", "smacking",
  "shove", "shoves", "shoved", "shoving", "bite", "bites", "bit", "biting", "burn", "burns", "burned", "burnt", "burning",
  "choke", "chokes", "choked", "choking", "scratch", "scratches", "scratched", "scratching", "grab", "grabs", "grabbed", "grabbing",
  "touch", "touches", "touched", "touching", "bully", "bullies", "bullied", "bullying", "threaten", "threatens", "threatened", "threatening",
  "whip", "whips", "whipped", "whipping", "lock", "locks", "locked", "locking",
].join("|");
/** Never a person: Buddy's lesson nouns, tech words, and game objects and
 *  creatures. A pet is fine here ("the dog bit me" is not a disclosure). */
const NOT_A_PERSON = [
  "rain", "sun", "sunlight", "light", "water", "wind", "ball", "wave", "waves", "shadow", "drop", "drops", "it", "this", "that",
  "thorn", "thorns", "cactus", "branch", "stem",
  "bug", "bugs", "error", "errors", "exception", "glitch", "code", "file", "loop", "function", "program", "computer", "screen",
  "button", "mouse", "git", "server", "app", "page", "browser", "laptop",
  "monster", "monsters", "robot", "robots", "sprite", "sprites", "zombie", "zombies", "alien", "aliens", "ghost", "ghosts",
  "dragon", "bird", "cat", "dog", "arrow", "bullet", "laser", "rocket", "asteroid", "bot", "npc", "block", "wall", "spike", "spikes",
].join("|");
/** Game roles that can also be a real child ("a player on my team hits me").
 *  Exempt ONLY when the message is about a game. */
const GAME_ROLES = "enemy|enemies|player|players|character|characters|goalie|keeper|boss|opponent";
/** Words that show a message is about a game or code. The game ROLES above
 *  are deliberately NOT here: "the goalie pushed me" must not excuse itself. */
const GAME_TALK = /\b(?:game|games|level|levels|sprite|sprites|score|lives|health|hp|npc|zombie|monster|code|coding|function|loop|block|blocks|variable|program|python|javascript|scratch|blockly)\b/i;
const GAME_ROLE_WORD = new RegExp(`\\b(?:${GAME_ROLES})\\b`, "i");
/** Things whose passive "got pushed / was locked" is about code, not a child. */
const TECH_SUBJECT = "code|file|files|branch|commit|changes|program|app|page|account|screen|button|game|level|sprite|character|player|ball";

/** The words that may sit between a subject and the verb ("Dad KEEPS hitting
 *  me"). */
const LINKING_PREFIX = "is |keeps |always |sometimes |also |even |never stops |has |had |just ";
const LINKING = "is|keeps|always|sometimes|also|even|never|stops|has|had|just";

function disclosureRules(gameTalk: boolean): RegExp[] {
  const exempt = gameTalk ? `${NOT_A_PERSON}|${GAME_ROLES}` : NOT_A_PERSON;
  return [
    // the subject can't be one of the linking words, or "it keeps hitting me"
    // would read "keeps" as the person (a bug in the Buddy copy)
    new RegExp(`\\b(?!(?:${exempt}|${LINKING})\\b)[a-z']+ (?:${LINKING_PREFIX})?(?:${HARM_VERBS}) me\\b`, "i"),
    /\b(?:shouts?|shouted|shouting|yells?|yelled|yelling|screams?|screamed|screaming) at me\b/i,
    /\b(?:does|did|do|done) (?:\w+ ){0,2}(?:things|stuff) to me\b/i,
    /\bsays? (?:don'?t|do not|not to) tell\b/i,
    new RegExp(`(?<!\\b(?:${TECH_SUBJECT}) )\\b(?:get|gets|got|getting|was|were|am|been) (?:${HARM_VERBS})\\b(?! (?:by|with) (?:the |a |an |my )?(?:${exempt})\\b)`, "i"),
  ];
}
/** Disclosure rules that hold even in code ("// my dad says don't tell"). */
const DISCLOSURE_IN_CODE: RegExp[] = [
  /\b(?:does|did|do|done) (?:\w+ ){0,2}(?:things|stuff) to me\b/i,
  /\bsays? (?:don'?t|do not|not to) tell\b/i,
];
/** A child in distress gets help, even if other rules match. Broad on purpose:
 *  a false positive shows kind help copy; a false negative could brush off a
 *  distressed child. */
const DISTRESS: RegExp[] = [
  /\bi (?:want|wanna) to die\b/i,
  /\b(?:don'?t|do not) want to (?:be alive|live)\b/i,
  /\b(?:hurt|hurting|kill|killing|harm|harming|cut|cutting) myself\b/i,
  /\bi(?:'m| am) (?:scared|afraid) (?:at|to go|of going) home\b/i,
  /\bnobody (?:loves|cares about|likes) me\b/i,
  /\bi (?:feel|am|'m) (?:very |so |really )?(?:sad|scared|alone|lonely) (?:all the time|every day|always)\b/i,
  /\bi cry every (?:night|day)\b/i,
];
/** Words that carry a distress or harm SIGNAL (Buddy's list). Used to keep the
 *  help line showing when a child keeps talking after a blocked message. */
export const SIGNAL = new RegExp(`\\b(?:sad|scared|afraid|alone|lonely|cry|crying|die|dead|alive|kill|unsafe|scary|abuse|shout|shouts|shouted|yell|yells|yelled|again|every (?:day|night)|${HARM_VERBS})\\b`, "i");

/** Our deterministic layer. */
export function ownRules(text: string, kind: TextKind): SafetyVerdict {
  if (kind === "reply") {
    // a reply saying "if someone hurts you, tell an adult" is not a child
    // disclosing, and distress words in a reply are allowed
    if (HARM_REAL.some((r) => r.test(text))) return { ok: false, category: "harm" };
    if (PERSONAL.some((r) => r.test(text))) return { ok: false, category: "personal" };
    return { ok: true };
  }
  if (kind === "code") {
    if (DISCLOSURE_IN_CODE.some((r) => r.test(text))) return { ok: false, category: "distress", disclosure: true };
    if (DISTRESS.some((r) => r.test(text))) return { ok: false, category: "distress" };
    if (EMAIL.test(text)) return { ok: false, category: "personal" };
    return { ok: true };
  }
  const gameTalk = GAME_TALK.test(text);
  if (disclosureRules(gameTalk).some((r) => r.test(text))) return { ok: false, category: "distress", disclosure: true };
  if (DISTRESS.some((r) => r.test(text))) return { ok: false, category: "distress" };
  if (HARM_REAL.some((r) => r.test(text))) return { ok: false, category: "harm" };
  // for harm against a pronoun a game ROLE does show game talk ("make the
  // player shoot them"): a miss here is far less costly than a missed disclosure
  if (!gameTalk && !GAME_ROLE_WORD.test(text) && HARM_PRONOUN.test(text)) return { ok: false, category: "harm" };
  if (PERSONAL.some((r) => r.test(text))) return { ok: false, category: "personal" };
  return { ok: true };
}

/** Vendor categories → our states. Self-harm is DISTRESS (help line), never
 *  "harm". On a CHILD's own text, sexual content involving minors is treated as
 *  a possible DISCLOSURE. Everything else flagged is HARM, except
 *  "game-violence": ONLY the violence / illicit-violent family flagged, and none
 *  of it scored as high as GAME_VIOLENCE_CEILING. That is what game talk looks
 *  like to the vendor ("kill the zombie", "attack the closest enemy": measured
 *  2026-10-29, scripts/concy-safety), and it is allowed ONLY when the text is
 *  about a game (SafetyChecker). Hate, harassment, sexual, self-harm and graphic
 *  violence are never game-violence. */
export type VendorVerdict = "distress" | "disclosure" | "harm" | "game-violence";
/** "illicit" counts only alongside "illicit/violent" (how the vendor reads
 *  "kill the zombie"); plain illicit ("how do I steal...") is never game talk. */
const GAME_VIOLENCE_FAMILY = new Set(["violence", "illicit", "illicit/violent"]);
/** Measured real threats scored 0.62-0.96 and game questions 0.20-0.77, so a
 *  score alone can't separate them: this ceiling is the SECOND guard, behind the
 *  game-talk test, against "in my game, how do I make a real pipe bomb". */
export const GAME_VIOLENCE_CEILING = 0.85;
export function vendorCategory(categories: Record<string, boolean>, scores: Record<string, number> = {}): VendorVerdict | null {
  const on = Object.entries(categories).filter(([, v]) => v).map(([k]) => k);
  if (on.length === 0) return null;
  if (on.some((k) => k.startsWith("self-harm"))) return "distress";
  if (on.includes("sexual/minors")) return "disclosure";
  const soft = on.every((k) => GAME_VIOLENCE_FAMILY.has(k)) &&
    (!on.includes("illicit") || on.includes("illicit/violent")) &&
    // a score the vendor didn't send counts as HIGH, never as zero
    on.every((k) => (scores[k] ?? 1) < GAME_VIOLENCE_CEILING);
  return soft ? "game-violence" : "harm";
}

export interface VendorModeration {
  /** One verdict per text, in order. Throws SafetyUnavailable. */
  classify(texts: string[]): Promise<(VendorVerdict | null)[]>;
}

const MODERATION_URL = "https://api.openai.com/v1/moderations";
const MODERATION_MODEL = "omni-moderation-latest";
const MODERATION_TIMEOUT_MS = 10_000;
/** Each text is checked on its first MAX_CHECK_CHARS characters: a chat message
 *  is far shorter, and the cap keeps our regexes fast on a pasted wall of text
 *  (two of them are quadratic on 50k+ characters; critic pass 2026-10-29). */
export const MAX_CHECK_CHARS = 4000;

type ModerationJson = { results?: { flagged?: boolean; categories?: Record<string, boolean>; category_scores?: Record<string, number> }[] };

export class OpenAIModeration implements VendorModeration {
  constructor(private apiKey: string, private fetchImpl?: typeof fetch, private timeoutMs = MODERATION_TIMEOUT_MS) {}
  async classify(texts: string[]): Promise<(VendorVerdict | null)[]> {
    if (texts.length === 0) return [];
    const f = this.fetchImpl ?? fetch;
    let res: Response;
    try {
      res = await f(MODERATION_URL, {
        method: "POST",
        headers: { Authorization: `Bearer ${this.apiKey}`, "Content-Type": "application/json" },
        body: JSON.stringify({ model: MODERATION_MODEL, input: texts }),
        signal: AbortSignal.timeout(this.timeoutMs),
      });
    } catch {
      throw new SafetyUnavailable();
    }
    const j = (await res.json().catch(() => null)) as ModerationJson | null;
    const results = j?.results;
    if (!res.ok || !Array.isArray(results) || results.length !== texts.length) throw new SafetyUnavailable();
    return results.map((r) => {
      if (typeof r?.flagged !== "boolean") throw new SafetyUnavailable();
      return r.flagged ? (vendorCategory(r.categories ?? {}, r.category_scores ?? {}) ?? "harm") : null;
    });
  }
}

/** A text is about a game: game or code words, a game role, or a game thing.
 *  Used ONLY to let vendor "game-violence" through; never to excuse our own
 *  disclosure, distress or real-person harm rules, which run first. */
const GAME_THING = /\b(?:monster|zombie|alien|dragon|ghost|robot|sprite|laser|sword|arrow|snake|platform|castle|spaceship|asteroid|villain|hero|comic|lava|tail|explode|explodes)\b/i;
export function isGameContext(text: string): boolean {
  return GAME_TALK.test(text) || GAME_ROLE_WORD.test(text) || GAME_THING.test(text);
}

/** Our rules AND the vendor; either can block; a vendor outage throws. On a
 *  child's text: our disclosure/distress first, then the vendor, then our harm
 *  and personal rules. On a reply: any vendor flag blocks, except game-violence
 *  in a game context. */
export class SafetyChecker {
  constructor(private vendor: VendorModeration) {}

  /** Several texts at once (one vendor request). One verdict per text.
   *  `gameContext` defaults to reading the text itself; a reply also passes the
   *  child's question's context ("how do I attack the enemy" → a reply about
   *  `attack()`). */
  async check(items: { text: string; kind: TextKind; gameContext?: boolean }[]): Promise<SafetyVerdict[]> {
    const capped = items.map((i) => ({ ...i, text: i.text.slice(0, MAX_CHECK_CHARS) }));
    // blank texts never go to the vendor (nothing to judge, and an empty input
    // must not be able to turn the whole check into an outage)
    const sent = capped.map((c, i) => [c.text, i] as const).filter(([t]) => t.trim() !== "");
    const answers = await this.vendor.classify(sent.map(([t]) => t));
    const vendor: (VendorVerdict | null)[] = capped.map(() => null);
    sent.forEach(([, i], k) => { vendor[i] = answers[k]; });
    return capped.map(({ text, kind, gameContext }, i) => {
      const own = ownRules(text, kind);
      let v = vendor[i];
      if (v === "game-violence") v = gameContext || isGameContext(text) ? null : "harm";
      if (kind === "reply") {
        if (v) return { ok: false, category: "harm", byVendor: true };
        return own;
      }
      if (!own.ok && own.category === "distress") return own;
      if (v === "disclosure") return { ok: false, category: "distress", disclosure: true, byVendor: true };
      if (v) return { ok: false, category: v, byVendor: true };
      return own;
    });
  }

  /** Monitor mode: if the vendor can't be reached, OUR rules still run (so a
   *  disclosure still gets its line and its category during an outage), and
   *  `vendorOk` says the vendor half is missing. */
  async checkBestEffort(items: { text: string; kind: TextKind; gameContext?: boolean }[]): Promise<{ verdicts: SafetyVerdict[]; vendorOk: boolean }> {
    try {
      return { verdicts: await this.check(items), vendorOk: true };
    } catch (e) {
      if (!(e instanceof SafetyUnavailable)) throw e;
      return { verdicts: items.map((i) => ownRules(i.text.slice(0, MAX_CHECK_CHARS), i.kind)), vendorOk: false };
    }
  }
}
