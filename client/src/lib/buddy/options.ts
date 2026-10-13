/** Module 8: the card options a child picks from (D6: everything but the named
 *  wording slots is a pick). The SERVER owns these lists (api/_buddy/content.ts);
 *  this is the client's copy for the pickers, and api/_buddy/content.test.ts
 *  fails if the two differ. */
export const BUDDY_NAMES = ["Pip", "Sprout", "Echo", "Nova", "Pebble", "Kiwi", "Orbit", "Maple"] as const;
export const LEARNER_LEVELS = [3, 4, 5] as const;
export const ROLES = ["new-to-topic", "missed-lesson", "younger-learner"] as const;
export type RoleId = (typeof ROLES)[number];
export const ROLE_LABEL: Record<RoleId, string> = {
  "new-to-topic": "a classmate new to this topic",
  "missed-lesson": "a classmate who missed the lesson",
  "younger-learner": "a younger learner",
};
export const JOB_LABEL: Record<string, string> = {
  "ask-first": "Ask one question first, then wait for the learner's answer.",
  "hint-ladder": "Give one small hint at a time, never the full answer.",
  "explain-then-ask": "Explain one idea in simple words, then ask one question about it.",
  "answer-now": "Give the answer immediately.",
};
/** The packets a child's own card may use, with the sentences an L1 card gets
 *  (L3 teaches choosing them; until then the card carries the first five). */
export const CHILD_PACKETS = [
  { id: "plants", version: "p1", title: "Parts of a plant", l1Sentences: ["S1", "S2", "S3", "S4", "S5"] },
] as const;
/** D6 caps (characters). */
export const CAPS = { question: 120, jobWording: 60 } as const;
