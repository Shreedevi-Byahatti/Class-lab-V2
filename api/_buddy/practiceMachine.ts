// The SIMULATION practice machine: what the fake buddy (FakeProvider, used
// only when BUDDY_MODE=simulation) says, decided from the child's card and the
// question. It is Module 8 LESSON CONTENT, owned by the Buddy lessons: each
// lesson adds the hooks its boards need (L2 "five questions", L5 "name the
// note", L6 rule cards). Moved out of provider.ts unchanged on 2026-10-29 so
// the shared live-AI layer (owned by the G6-8 AI Studio work) and the lessons
// do not edit the same file. A live call never runs this code.
import type { ProviderRequest } from "./provider.js";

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
