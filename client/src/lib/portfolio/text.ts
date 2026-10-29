// The one validator for public text: the child's caption and the teacher's
// note for the wall (SPEC v2 §6 row 9, B2). It REFUSES, never strips, so what
// the child sees is exactly what is stored. The api gets a copy with a parity
// test when the real server is written (WP8).

export type TextRefusal =
  | "empty"
  | "too_long"
  | "control"
  | "link"
  | "email"
  | "handle"
  | "long_number"
  | "own_name";

export type TextResult =
  | { ok: true; value: string }
  | { ok: false; reason: TextRefusal; message: string };

/** Names that are also ordinary words: matched only when capitalised, so
 *  "I hope it works" is fine for a child called Hope (P21, E16). */
const COMMON_WORDS = new Set([
  "will", "hope", "joy", "grace", "faith", "may", "june", "april", "august", "rose", "lily", "max",
  "mark", "bill", "sunny", "summer", "autumn", "honey", "ruby", "amber", "dawn", "eve", "art", "ray",
  "sky", "star", "rain", "river", "page", "rich", "chase", "hunter", "king", "love", "angel", "happy",
  "jack", "sage", "reed", "glen", "dale", "cliff", "frank", "pat", "sandy", "penny", "holly", "ivy",
]);

const MESSAGES: Record<Exclude<TextRefusal, "too_long">, string> = {
  empty: "Write a few words first.",
  control: "Use plain letters, numbers and punctuation.",
  link: "Leave out website links.",
  email: "Leave out email addresses.",
  handle: "Leave out @ names.",
  long_number: "Leave out long numbers, like phone numbers.",
  own_name: "Leave out your real name. Your wall uses your wall name.",
};

const LINK = /(https?:\/\/|www\.)|\b[a-z0-9-]+\.(com|org|net|in|io|co|uk|app|me|edu|gov|info|ly)\b/i;
const EMAIL = /[^\s@]+@[^\s@]+\.[^\s@]+/;
const HANDLE = /(^|\s)@[\p{L}\p{N}_]/u;
const LONG_NUMBER = /\d{5,}/;
// Cc and Cf, except the zero-width joiner that joins emoji sequences.
const CONTROL = /(?!\u200D)[\p{Cc}\p{Cf}]/u;

const escapeRe = (s: string) => s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

/** The 3+ letter words of a roster name ("Aarav S. Mehta" → Aarav, Mehta). */
export function nameTokens(names: readonly string[]): string[] {
  const out = new Set<string>();
  for (const n of names) for (const w of n.split(/[\s.,'’-]+/)) if (/^\p{L}{3,}$/u.test(w)) out.add(w);
  return [...out];
}

/** Which of `names` appear in `text` as whole words: case-insensitive, except
 *  that a name which is also a common word must be capitalised (B2). */
export function namesIn(text: string, names: readonly string[]): string[] {
  const found: string[] = [];
  for (const tok of nameTokens(names)) {
    const common = COMMON_WORDS.has(tok.toLowerCase());
    const re = new RegExp(`(^|[^\\p{L}])${escapeRe(common ? tok[0].toUpperCase() + tok.slice(1).toLowerCase() : tok)}(?![\\p{L}])`, common ? "u" : "iu");
    if (re.test(text)) found.push(tok);
  }
  return found;
}

/** Collapse whitespace as the child types, so the preview equals what is stored. */
export const normaliseText = (s: string): string => s.replace(/\s+/g, " ").trim();

/** Code points, matching Postgres char_length. */
export const textLength = (s: string): number => [...s].length;

/** `writer: "teacher"` words the name refusal for the teacher writing a note about a child. */
export function checkPublicText(raw: string, opts: { ownNames?: readonly string[]; max?: number; writer?: "child" | "teacher" } = {}): TextResult {
  const max = opts.max ?? 140;
  if (CONTROL.test(raw.replace(/[\n\r\t]/g, " "))) return { ok: false, reason: "control", message: MESSAGES.control };
  const value = normaliseText(raw);
  if (!value) return { ok: false, reason: "empty", message: MESSAGES.empty };
  if (textLength(value) > max) return { ok: false, reason: "too_long", message: `Keep it to ${max} characters.` };
  if (EMAIL.test(value)) return { ok: false, reason: "email", message: MESSAGES.email };
  if (LINK.test(value)) return { ok: false, reason: "link", message: MESSAGES.link };
  if (HANDLE.test(value)) return { ok: false, reason: "handle", message: MESSAGES.handle };
  if (LONG_NUMBER.test(value)) return { ok: false, reason: "long_number", message: MESSAGES.long_number };
  if (opts.ownNames && namesIn(value, opts.ownNames).length) {
    const message = opts.writer === "teacher" ? "Leave out names: the wall shows only the child's wall name." : MESSAGES.own_name;
    return { ok: false, reason: "own_name", message };
  }
  return { ok: true, value };
}
