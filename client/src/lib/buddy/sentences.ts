/** A reply split into the sentences a child marks one by one. Shared by the
 *  boards and the recap so both count the same sentences. */
export const sentencesOf = (reply: string): string[] =>
  (reply.match(/[^.?!]+[.?!]+/g) ?? [reply]).map((s) => s.trim()).filter(Boolean);

/** L3 In the Notes or Not?: the ONE marking that can be checked exactly. A
 *  sentence that holds a packed note's exact words came from the notes, so
 *  "Added" on it is wrong. The other direction is left to the child, because a
 *  live reply may put a note in its own words, and refusing that would be a
 *  false "wrong". */
const squash = (s: string) => s.toLowerCase().replace(/[^a-z0-9 ]+/g, " ").replace(/\s+/g, " ").trim();
export const holdsNote = (sentence: string, notes: { text: string }[]) => notes.some((n) => squash(sentence).includes(squash(n.text)));
export const misMarked = (sents: string[], marks: Record<string, string> | undefined, notes: { text: string }[]) =>
  sents.map((s, i) => marks?.[i] === "added" && holdsNote(s, notes));
/** Every sentence marked, and none marked against the exact-words rule. */
export const fullyMarked = (reply: string, marks: Record<string, string> | undefined, notes: { text: string }[]) => {
  const sents = sentencesOf(reply);
  return sents.length > 0 && sents.every((_, i) => marks?.[i]) && !misMarked(sents, marks, notes).some(Boolean);
};
