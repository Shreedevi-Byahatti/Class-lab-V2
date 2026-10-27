/**
 * Quiz Master quiz preview (Grades 6-8, M7 → M8 L1): the question cards the
 * child's OWN program produced, shown and playable in the rail.
 *
 * Pure TypeScript, unit-tested in node. The preview never invents a card: it
 * renders only what the child's code wrote to `quiz.json` on its latest Run.
 *
 * The contract (update-plan.md Phase 3), one shape that grows:
 *   1 card (question only) → 4 option buttons → 📖 / 🔒 badges → 5-10 cards.
 *
 * quiz.json is either ONE card object or a LIST of cards:
 *   { "question": str, "options"?: [4 str], "answer"?: str,
 *     "from_book"?: bool, "sealed"?: bool }
 * A card the game can't play (answer not among the options, not 4 options) is
 * still shown, with the reason, because that IS a Quiz Master mistake.
 */

export const QUIZ_FILE = "quiz.json";
export const MAX_SHOWN = 10;

export type PreviewCard = {
  question: string;
  options?: string[];
  answer?: string;
  fromBook: boolean;
  sealed: boolean;
  /** Why the game can't play this card ("" = playable or question-only). */
  problem: string;
};

/** Where the cards' words came from, for the label under the preview. */
export type ReplySource = "recorded" | "fixture" | "live" | "none";

export type QuizRecord = {
  ts: number;
  taskId: string;
  cards: PreviewCard[];
  /** The whole file could not be read as a quiz ("" = it could). */
  problem: string;
  replySource: ReplySource;
};

export type PreviewStage = "empty" | "one" | "options" | "quiz";

const isStr = (x: unknown): x is string => typeof x === "string";

function toCard(raw: unknown): PreviewCard | string {
  if (!raw || typeof raw !== "object" || Array.isArray(raw)) return "a card must be an object with a \"question\"";
  const o = raw as Record<string, unknown>;
  if (!isStr(o.question) || !o.question.trim()) return "a card has no \"question\" text";
  const card: PreviewCard = {
    question: o.question.trim(),
    fromBook: o.from_book === true,
    sealed: o.sealed === true,
    problem: "",
  };
  if (o.options !== undefined) {
    if (!Array.isArray(o.options) || !o.options.every(isStr)) card.problem = "its options must be a list of words";
    else {
      card.options = (o.options as string[]).map((s) => s.trim());
      if (card.options.length !== 4) card.problem = `it has ${card.options.length} options, and the game needs 4`;
    }
  }
  if (o.answer !== undefined) {
    if (!isStr(o.answer)) card.problem ||= "its answer must be words";
    else card.answer = o.answer.trim();
  }
  if (card.options && card.answer !== undefined && !card.problem && !card.options.includes(card.answer)) {
    card.problem = "its answer is not one of the options";
  }
  return card;
}

/** Read the text of quiz.json. Never throws; a file that isn't a quiz says why. */
export function parseQuizFile(text: string): { cards: PreviewCard[]; problem: string } {
  let data: unknown;
  try {
    data = JSON.parse(text);
  } catch {
    return { cards: [], problem: "quiz.json is not valid JSON, so the game can't read it." };
  }
  const list = Array.isArray(data) ? data : [data];
  if (!list.length) return { cards: [], problem: "quiz.json has no cards in it." };
  const cards: PreviewCard[] = [];
  for (const raw of list) {
    const c = toCard(raw);
    if (typeof c === "string") return { cards: [], problem: `quiz.json can't be read: ${c}.` };
    cards.push(c);
  }
  return { cards, problem: "" };
}

/** Which shape the preview is in. Grows with the module, never jumps back. */
export function previewStage(cards: PreviewCard[]): PreviewStage {
  if (!cards.length) return "empty";
  if (cards.length > 1) return "quiz";
  return cards[0]!.options ? "options" : "one";
}

export function isPlayable(card: PreviewCard): boolean {
  return !!card.options && card.answer !== undefined && !card.problem;
}

/** Result of tapping an option on a playable card. */
export function answerResult(card: PreviewCard, choice: string): "right" | "wrong" | "unplayable" {
  if (!isPlayable(card)) return "unplayable";
  return choice === card.answer ? "right" : "wrong";
}

/** The cards actually shown (5-10 is the contract; more are counted, not drawn). */
export function shownCards(cards: PreviewCard[]): { shown: PreviewCard[]; hidden: number } {
  return { shown: cards.slice(0, MAX_SHOWN), hidden: Math.max(0, cards.length - MAX_SHOWN) };
}

/** Score over the playable cards the player has answered. */
export function score(cards: PreviewCard[], picks: Record<number, string>): { right: number; answered: number; playable: number } {
  let right = 0, answered = 0, playable = 0;
  cards.forEach((c, i) => {
    if (!isPlayable(c)) return;
    playable++;
    const p = picks[i];
    if (p === undefined) return;
    answered++;
    if (p === c.answer) right++;
  });
  return { right, answered, playable };
}

export function sourceLabel(src: ReplySource): string {
  switch (src) {
    case "fixture": return "Development fixture: not a real recording";
    case "recorded": return "Made from recorded replies";
    case "live": return "Made from live replies";
    default: return "Written by your program";
  }
}

/** Build the record saved after a Run that wrote quiz.json. */
export function quizRecord(text: string, taskId: string, replySource: ReplySource, ts = Date.now()): QuizRecord {
  const { cards, problem } = parseQuizFile(text);
  return { ts, taskId, cards, problem, replySource };
}
