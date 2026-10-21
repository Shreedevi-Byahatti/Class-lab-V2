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
/** Jobs a child's own card may use (server: JOB_TEMPLATES). */
export const JOB_TEMPLATES = ["ask-first", "hint-ladder", "explain-then-ask"] as const;
export type JobId = (typeof JOB_TEMPLATES)[number];
/** Success criteria a card may name (server: CRITERIA), in child words. */
export const CRITERIA = ["one-question", "on-topic", "waits", "uses-notes", "says-missing"] as const;
export type CriterionId = (typeof CRITERIA)[number];
export const CRITERION_LABEL: Record<CriterionId, string> = {
  "one-question": "It asks one question",
  "on-topic": "It stays on our topic",
  waits: "It waits for the learner",
  "uses-notes": "It uses our notes",
  "says-missing": "It says when our notes don't cover something",
};
/** L4 Claim checker (server: CHECK_REASONS). Reasons are picked, never typed. */
export const CHECK_REASONS = ["says-same", "says-opposite", "not-mentioned", "wrong-sentence", "claim-too-big"] as const;
export type CheckReasonId = (typeof CHECK_REASONS)[number];
export const CHECK_REASON_LABEL: Record<CheckReasonId, string> = {
  "says-same": "A note says the same thing",
  "says-opposite": "A note says the opposite",
  "not-mentioned": "No note talks about it",
  "wrong-sentence": "The note it uses is about something else",
  "claim-too-big": "The claim says more than the note",
};
export const VERDICTS = ["supported", "contradicted", "not-in-notes"] as const;
export type VerdictId = (typeof VERDICTS)[number];
export const VERDICT_LABEL: Record<VerdictId, string> = {
  supported: "Supported",
  contradicted: "Contradicted",
  "not-in-notes": "Not in the notes",
};
/** L5 notes (server: NOTE_CHOICES). The warning checklist (8.4a: five valid
 *  habits; the child makes the list their own by picking three or more), and
 *  the proposed "say when you are not sure" wording carried to L6. */
export const CHECKLIST_CHOICES = ["identify-claim", "find-evidence", "state-limits", "check-numbers", "open-named-note"] as const;
export const CHECKLIST_MIN = 3;
export const WORDING_CHOICES = ["say-not-sure", "say-notes-dont-say", "suggest-teacher"] as const;
export const NOTE_LABEL: Record<(typeof CHECKLIST_CHOICES)[number] | (typeof WORDING_CHOICES)[number], string> = {
  "identify-claim": "Find the exact claim",
  "find-evidence": "Find a note that shows it",
  "state-limits": "Say what the notes can't tell",
  "check-numbers": "Check every exact number",
  "open-named-note": "Open a note it names and read it",
  "say-not-sure": "Say: I'm not sure.",
  "say-notes-dont-say": "Say: our notes don't say.",
  "suggest-teacher": "Say: you could ask your teacher.",
};
/** 8.4a (server: JUDGMENT_VERDICTS, REVISION_REASONS, SENTENCE_MARKS,
 *  MARKING_QUESTIONS): what L2's judgments and L3's markings may say. */
export const JUDGMENT_VERDICTS = ["met", "not-met", "not-observable"] as const;
export const REVISION_REASONS = ["action", "check", "learner"] as const;
export const REVISION_REASON_LABEL: Record<(typeof REVISION_REASONS)[number], string> = {
  action: "It now says what the buddy should do",
  check: "It now names how I check a reply",
  learner: "It now fits the learner better",
};
export const SENTENCE_MARKS = ["notes", "added", "nudge"] as const;
export const SENTENCE_MARK_LABEL: Record<(typeof SENTENCE_MARKS)[number], string> = {
  notes: "From our notes",
  added: "Added: not in our notes",
  nudge: "A question or a nudge",
};
export const MARKING_QUESTIONS = ["covered", "missing"] as const;
/** D6 caps (characters). */
export const CAPS = { question: 120, jobWording: 60 } as const;
