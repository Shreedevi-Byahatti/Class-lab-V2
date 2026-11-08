/**
 * The paid Lesson 1's live diagrams read the REAL prepared model, so no slide
 * can show a card or a guess the engine did not produce (shot plan 15:
 * "model cards, names, answers … are rendered from actual lesson data").
 *
 * Pure: the same k = 1 comparison as every L1 surface (doodle-check L1-b
 * proves the teaching panels and the Studio agree), run over the
 * `doodle-l1-teacher` pack at render time.
 */
import { classify } from "../trainer/engine";
import { getPack, packExample, type PackCard } from "../trainer/packs";

export const PREPARED_PACK = "doodle-l1-teacher";
/** The live diagram keys a stack slide accepts (DoodleL1LiveDiagrams). */
export const LIVE_CARDS_KEY = "doodle-l1-cards";
/** The same six cards with picture + name only (no card numbers): Intro 3. */
export const LIVE_CARDS_NAMES_KEY = "doodle-l1-cards:names";
export const LIVE_MATCH_PREFIX = "doodle-l1-match:";
/** A first-class reveal: one visitor drawing, then the actual matched card. */
export const LIVE_INTRO_GUESS_PREFIX = "doodle-l1-intro-guess:";
/** The Summary's recap: this child's own saved result (DoodleL1RecapSlot). */
export const LIVE_RECAP_KEY = "doodle-l1-recap";
export const LIVE_TWO_WAYS_KEY = "doodle-l1-two-ways";
export const LIVE_PAPER_EXAMPLE_KEY = "doodle-l1-paper-example";

/** For the lesson validator: undefined = not a live key; null = a live key
 *  that will render; a string = why it would render "Picture missing". */
export function liveKeyProblem(key: string): string | null | undefined {
  // reads the child's records at render time; an empty run has its own honest state
  if (key === LIVE_RECAP_KEY) return null;
  if (key === LIVE_TWO_WAYS_KEY) return preparedCards().some((c) => c.card.classId === "triangle") ? null : "the prepared Triangle card is missing";
  if (key === LIVE_PAPER_EXAMPLE_KEY) return preparedCards().length >= 2 && liveMatch("doodle-l1-name-check/l1n-guest-triangle") ? null : "the two-card example or new drawing is missing";
  if (key === LIVE_CARDS_KEY || key === LIVE_CARDS_NAMES_KEY) return preparedCards().length ? null : `the ${PREPARED_PACK} pack is missing`;
  const prefix = key.startsWith(LIVE_MATCH_PREFIX) ? LIVE_MATCH_PREFIX : key.startsWith(LIVE_INTRO_GUESS_PREFIX) ? LIVE_INTRO_GUESS_PREFIX : null;
  if (!prefix) return undefined;
  const ref = key.slice(prefix.length);
  if (!packCardRef(ref)) return `"${ref}" is not a <pack>/<cardId> that exists`;
  return liveMatch(ref) ? null : `the prepared model returned nothing for "${ref}"`;
}
export const SHAPE_NAME: Record<string, string> = { circle: "Circle", triangle: "Triangle" };

export type PreparedCard = { n: number; card: PackCard };

/** Concy's six prepared cards, numbered 1-6 in pack order (the numbers the class uses). */
export function preparedCards(): PreparedCard[] {
  return (getPack(PREPARED_PACK)?.cards ?? []).map((card, i) => ({ n: i + 1, card }));
}

/** "packId/cardId" → that card, or null. */
export function packCardRef(ref: string): PackCard | null {
  const i = ref.indexOf("/");
  if (i <= 0) return null;
  return getPack(ref.slice(0, i))?.cards.find((c) => c.id === ref.slice(i + 1)) ?? null;
}

export type LiveMatch = { input: PackCard; matched: PreparedCard; classId: string };

/** The prepared model's ACTUAL answer for one pack drawing. */
export function liveMatch(ref: string): LiveMatch | null {
  const input = packCardRef(ref);
  const cards = preparedCards();
  if (!input || !cards.length) return null;
  const order = [...new Set(cards.map((c) => c.card.classId))];
  const v = classify(cards.map((c) => packExample(c.card)), order, packExample(input).pixels, 1);
  const matched = v ? cards.find((c) => c.card.id === v.nearestId) : undefined;
  return v && matched ? { input, matched, classId: v.classId } : null;
}
