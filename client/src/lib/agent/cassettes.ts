/**
 * The cassette registry — id -> recorded conversation, resolved by a task's
 * `cassette` field. Same shape as lib/trainer/packs.ts: plain data, imported
 * statically so a missing id is a build error rather than a 404 in a classroom.
 *
 * FIXTURES BELOW ARE NOT RECORDINGS. Every turn here is marked
 * `source: "fixture"`, which `validateCassette` refuses on a shipping path.
 * They exist so lesson authoring could start before the recorder was wired, and
 * each one declares the model it stands in for so the replacement is like for
 * like. Replacing them with real gpt-4o-mini captures is what makes these
 * lessons publishable.
 */

import type { Cassette } from "./cassette";

/** Stand-in provenance. `source: "fixture"` is the part that matters. */
const fx = (prompt: string) => ({
  source: "fixture" as const,
  model: "gpt-4o-mini",
  at: "2026-09-23T00:00:00Z",
  prompt,
});

/**
 * L1 · Full Command. THREE real answers to ONE identical question.
 *
 * The lesson is "run the same call three times and read the differences", so
 * the cassette holds three separate responses to the same prompt. Recording
 * three genuine captures is not a workaround for non-determinism — it IS the
 * non-determinism, made reproducible enough to teach and to grade.
 */
const L1_THREE_ANSWERS: Cassette = {
  id: "agent-l1-three-answers",
  lessonId: "agent-l1-full-command",
  turns: [
    {
      id: "a1",
      response: {
        kind: "text",
        text: "A good sandwich needs bread, a filling you actually like, and something crunchy.",
      },
      recorded: fx("In one sentence: what makes a good sandwich?"),
    },
    {
      id: "a2",
      response: {
        kind: "text",
        text: "The best sandwiches balance three things: texture, salt, and a little acidity.",
      },
      recorded: fx("In one sentence: what makes a good sandwich?"),
    },
    {
      id: "a3",
      response: {
        kind: "text",
        text: "Fresh bread. Everything else is negotiable.",
      },
      recorded: fx("In one sentence: what makes a good sandwich?"),
    },
  ],
};

/**
 * L2 · Text Is Not Data. Valid JSON wrapped in prose.
 *
 * The failure is the lesson, so this is the FIRST turn, not a later surprise:
 * the child's naive `json.loads(raw)` crashes on their first Run.
 */
const L2_PROSE_WRAPPED: Cassette = {
  id: "agent-l2-prose-wrapped",
  lessonId: "agent-l2-structure",
  turns: [
    {
      id: "b1",
      response: {
        kind: "json",
        raw: 'Sure! Here is the JSON you asked for: {"task":"water the plants","day":"Tuesday"}',
      },
      recorded: fx('Reply with JSON only: {"task": ..., "day": ...} for a weekly chore.'),
      teaches:
        "valid JSON wrapped in prose — json.loads on the raw reply raises JSONDecodeError",
    },
  ],
};

const ALL: Cassette[] = [L1_THREE_ANSWERS, L2_PROSE_WRAPPED];

const BY_ID = new Map(ALL.map((c) => [c.id, c]));

export function getCassette(id: string): Cassette | undefined {
  return BY_ID.get(id);
}

export function allCassetteIds(): string[] {
  return [...BY_ID.keys()];
}

export { ALL as ALL_CASSETTES };
