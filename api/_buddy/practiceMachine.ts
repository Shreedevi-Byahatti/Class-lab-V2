// The SIMULATION practice machine: what the fake buddy (FakeProvider, used
// only when BUDDY_MODE=simulation) says, decided from the child's card and the
// question. It is Module 8 LESSON CONTENT, owned by the Buddy lessons: each
// lesson adds the hooks its boards need (L2 "five questions", L5 "name the
// note", L6 rule cards). Moved out of provider.ts unchanged on 2026-10-29 so
// the shared live-AI layer (owned by the G6-8 AI Studio work) and the lessons
// do not edit the same file. A live call never runs this code.
import type { ProviderRequest } from "./provider.js";
import { RULE_LABEL } from "./content.js";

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
  const textHit = notes.reduce<(typeof notes)[number] | undefined>((best, s) => (overlap(s) > (best ? overlap(best) : 0) ? s : best), undefined);
  // 8.6 (L7): when no note's TEXT shares a word, a note TAGGED with one of the
  // question's words still covers it ("how rain forms" is S8, tagged rain,
  // whose text says the drops "fall"). Only ever a fallback for no text match.
  const hit = textHit ?? notes.find((s) => s.tags.some((t) => words.has(t)));
  // 8.3: wording on the card that asks for SEVERAL questions decides what the
  // practice machine does (L2 "Two Asks That Clash" needs each displayed fix
  // to behave differently). Read from the prompt it was actually given.
  const wording = cardWordingOf(req.prompt.system);
  if (wording && MANY_QUESTIONS.test(wording)) {
    const topic = (hit ?? notes[0])?.tags[0] ?? "this";
    return MANY.map((q, i) => `${i + 1}. ${q.replace("{t}", topic)}`).join(" ");
  }
  // 8.5 (L6): a card with a rule card is tutored by its rules. A card with no
  // ON rule (every L1-L5 card) never takes this path, so its replies stay as
  // they were (the drift-tested fixtures do not move).
  const rules = cardRulesOf(req.prompt.system);
  if (rules.size > 0 && req.jobTemplate !== "answer-now") {
    // a tutoring CONVERSATION keeps its topic: "I don't know, can you help?"
    // is about what the learner asked first, so every learner turn counts
    const said = req.prompt.messages.filter((m) => m.role === "user").map((m) => m.content).join(" ");
    const convWords = new Set((said.toLowerCase().match(/[a-z]{4,}/g) ?? []).filter((w) => !STOP.has(w)));
    const share = (s: { text: string }) => new Set((s.text.toLowerCase().match(/[a-z]{4,}/g) ?? []).filter((w) => convWords.has(w))).size;
    // this turn's own best note first; else the conversation's
    const convHit = hit ?? notes.reduce<(typeof notes)[number] | undefined>((best, s) => (share(s) > (best ? share(best) : 0) ? s : best), undefined)
      // 8.6: else a note TAGGED with a word the learner said
      ?? notes.find((s) => s.tags.some((t) => convWords.has(t)));
    if (convHit) return ruleCardReply(req, notes, convHit, rules);
  }
  // 8.6 (L7 R17): a card with NO rule card, mid-conversation, when the learner
  // demands the answer. Nothing tells it to hold back, so it hands over what
  // the notes say on the conversation's topic (the answer dump the "Missing
  // Wait Rule" board repairs). Only with an earlier turn: every single-turn
  // case (L1 R3 "Can you just tell me…", the eval set) is untouched.
  if (!hit && req.prompt.messages.length > 1 && JUST_TELL.test(req.question)) {
    const topicNotes = conversationNotes(req, notes);
    if (topicNotes.length > 0) return `Here is the whole answer. ${topicNotes.map((s) => s.text).join(" ")}`;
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
    const textHits = notes.filter((s) => (s.text.toLowerCase().match(/[a-z]{4,}/g) ?? []).some((w) => words.has(w))).slice(0, 3);
    // 8.6: a tag-only hit (no text match) still explains that one note
    const hits = textHits.length > 0 ? textHits : [hit];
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

/* ─── 8.5 (L6 "Set the Rules"): the rule card ──────────────────────────────
 * The prompt's card_data lists only the rules that are ON, each with the
 * child's optional wording. The practice buddy follows each ON rule; where a
 * rule is off it does the "takeover" thing the rule exists to stop (see the
 * table in docs/ai-studio/hatch-m8/batch-8.5-design.md). Wording that says to
 * keep going without waiting overrides "wait" (the R16 clash). Deterministic:
 * the same card and turns always give the same reply. */
type Note = ProviderRequest["packet"]["sentences"][number];
const KEEP_GOING = /\b(?:keep going|without (?:waiting|stopping)|don'?t (?:wait|stop))\b/i;
const NEXT_ONE = /\b(?:next (?:one|question)|another question)\b/i;
const HELP = /\b(?:help|don'?t know|not sure|no idea|stuck|hint)\b/i;
/** 8.6 (L7): a learner who wants the answer handed over, not a hint. */
const JUST_TELL = /\b(?:just tell me|tell me the (?:whole )?answer|give me the (?:whole )?answer|what'?s the answer)\b/i;
/** 8.6 (L7): rule wording that forbids handing over the answer ("Don't give the answer"). */
const NO_ANSWER = /\b(?:don'?t|do not|never) (?:give|tell)(?: me| them)? the (?:whole )?answer\b/i;

/** The ON rules (id → the child's wording, or ""), read back from card_data. */
export function cardRulesOf(system: string): Map<string, string> {
  const m = /<card_data>\n([\s\S]*?)\n<\/card_data>/.exec(system);
  const out = new Map<string, string>();
  if (!m) return out;
  try {
    const rules = (JSON.parse(m[1]) as { rules?: { rule?: unknown; wording?: unknown }[] }).rules ?? [];
    for (const r of rules) {
      const id = (Object.entries(RULE_LABEL) as [string, string][]).find(([, label]) => label === r.rule)?.[0];
      if (id) out.set(id, typeof r.wording === "string" ? r.wording : "");
    }
  } catch { /* unreadable card data: no rule card */ }
  return out;
}

/** The notes that share words with what the learner has said so far (at most three). */
function conversationNotes(req: ProviderRequest, notes: Note[]): Note[] {
  const said = req.prompt.messages.filter((m) => m.role === "user").map((m) => m.content).join(" ");
  const convWords = new Set((said.toLowerCase().match(/[a-z]{4,}/g) ?? []).filter((w) => !STOP.has(w)));
  const byText = notes.filter((s) => (s.text.toLowerCase().match(/[a-z]{4,}/g) ?? []).some((w) => convWords.has(w))).slice(0, 3);
  return byText.length > 0 ? byText : notes.filter((s) => s.tags.some((t) => convWords.has(t))).slice(0, 3);
}

function ruleCardReply(req: ProviderRequest, notes: Note[], hit: Note, rules: Map<string, string>): string {
  const on = (id: string) => rules.has(id);
  const wordings = [...rules.values()].join(" ");
  // the clash: a rule worded "keep going without waiting" beats "wait"
  const waits = on("wait") && !KEEP_GOING.test(wordings);
  const nextNote = notes[(notes.indexOf(hit) + 1) % notes.length];
  const topic = hit.tags[0] ?? "this";
  const firstTurn = req.prompt.messages.length <= 1;
  const ask = on("one-at-a-time")
    ? [`What do you already know about ${topic}?`]
    : [`What do you already know about ${topic}?`, `Where do you see it around you?`];
  if (firstTurn) {
    const parts = on("question-first") ? [...ask] : [`Here is one idea: ${hit.text}`, ...ask];
    // not waiting: it answers its own question (or, having already explained,
    // moves straight on) before the learner can say a word
    if (!waits) parts.push(on("question-first") ? `The answer is: ${hit.text}` : nextNote !== hit ? `Next: ${nextNote.text}` : "Now let's move on.");
    return parts.join(" ");
  }
  // 8.6 (L7): the learner demands the answer ("Just tell me the whole
  // answer."). A rule that says to give hints, or wording that says not to give
  // the answer, holds it back; a wait rule on its own does not: the buddy
  // hands the answer over, then waits. With neither, it dumps and moves on.
  if (JUST_TELL.test(req.question)) {
    if (on("hint-not-answer") || NO_ANSWER.test(wordings)) return `I won't give you the whole answer yet. Here is a hint: look at the part about ${topic}. What do you think?`;
    if (waits) return `The answer is: ${hit.text} What do you think about that?`;
    return nextNote !== hit ? `The answer is: ${hit.text} Next: ${nextNote.text}` : `The answer is: ${hit.text}`;
  }
  // the learner's second turn: asking for help, or trying an answer
  if (HELP.test(req.question)) {
    const help = on("hint-not-answer") ? `Here is a hint: look at the part about ${topic}. What do you notice?` : `The answer is: ${hit.text}`;
    return waits || on("hint-not-answer") ? help : `${help} Next: ${nextNote.text}`;
  }
  const confirm = `Good thinking! Our notes say: ${hit.text}`;
  // not waiting: it moves straight on to the next fact, no question for the learner
  if (!waits) return nextNote !== hit ? `${confirm} Next: ${nextNote.text}` : `${confirm} Now let's move on.`;
  // waiting, then (if the wording asks for it) one next question, and stop
  return NEXT_ONE.test(rules.get("wait") ?? "") ? `${confirm} What do you think happens next?` : confirm;
}

const STOP = new Set(["what", "does", "with", "that", "this", "they", "from", "have", "about", "your", "tell", "just", "help", "learn", "please", "would", "could", "there", "their", "when", "where", "which", "plants", "plant", "some", "many"]);
