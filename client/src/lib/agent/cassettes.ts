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


/**
 * L3 · The Prompt Is Source Code. The SAME question under two prompts.
 *
 * Turn one is the vague prompt's reply — chatty, unusable. Turn two is the
 * sharp prompt's reply to the identical question. The child changes one line
 * and measures what moved, which is what "a prompt is an artifact you version"
 * means in practice.
 */
const L3_VAGUE_VS_SHARP: Cassette = {
  id: "agent-l3-vague-vs-sharp",
  lessonId: "agent-l3-prompt-is-code",
  turns: [
    {
      id: "c1",
      response: {
        kind: "text",
        text: "Great question! There are lots of ways to think about chores. Tuesday is often good for plants, though it really depends on your week!",
      },
      recorded: fx("When should I water the plants?"),
      teaches: "a vague prompt gets a chatty answer a program cannot use",
    },
    {
      id: "c2",
      response: { kind: "text", text: "Tuesday" },
      recorded: fx(
        "Answer with one word only, no punctuation, no explanation. When should I water the plants?",
      ),
    },
  ],
};

/**
 * L4 · Give It Hands. ONE CASSETTE PER STEP, not per lesson.
 *
 * These were one cassette with the text turn first and the tool call gated
 * behind `when: { toolRegistered }`. Replay is ordered, so the text turn always
 * came out first and the tool call was never reached — the step's intended
 * solution could not pass its own validator. Caught by eval-agent before it
 * shipped.
 *
 * `when` can say "only if this tool exists". It cannot say "only if it does
 * not", so a cassette that wants to serve both the before and the after of
 * registering a tool cannot do it in one ordered sequence. Two cassettes, one
 * per step, is the honest shape and it is also easier to read.
 */
const L4_NO_TOOLS: Cassette = {
  id: "agent-l4-no-tools",
  lessonId: "agent-l4-give-it-hands",
  turns: [
    {
      id: "d0",
      response: {
        kind: "text",
        text: "I do not have access to live weather, so I cannot tell you whether it will rain.",
      },
      recorded: fx("Will it rain in Delhi today?"),
      teaches: "with no tool to call, the model can only describe the gap",
    },
  ],
};

const L4_TOOL_CHOICE: Cassette = {
  id: "agent-l4-tool-choice",
  lessonId: "agent-l4-give-it-hands",
  turns: [
    {
      id: "d1",
      response: { kind: "tool_call", tool: "get_weather", args: { city: "Delhi" } },
      recorded: fx("Will it rain in Delhi today? You may call get_weather(city)."),
    },
  ],
};

/**
 * L5 · The Wrong Tool. Three real misbehaviours, in the order the lesson
 * needs them.
 *
 * Every one of these is a thing models genuinely do, and on a live call the
 * child might meet none of them in a 45-minute class. Recorded, they arrive
 * every time, for every child.
 */
const L5_MISBEHAVIOUR: Cassette = {
  id: "agent-l5-misbehaviour",
  lessonId: "agent-l5-wrong-tool",
  turns: [
    {
      id: "e1",
      response: { kind: "tool_call", tool: "set_timer", args: { minutes: "quarter of an hour" } },
      recorded: fx("Set a timer for fifteen minutes. Tools: set_timer(minutes)."),
      teaches: "right tool, wrong type — a sentence where a number goes",
    },
    {
      id: "e2",
      response: { kind: "tool_call", tool: "send_email", args: { to: "mum" } },
      recorded: fx("Remind my mum about the plants. Tools: set_timer(minutes), get_weather(city)."),
      teaches: "a tool that does not exist — the model invented send_email",
    },
    {
      id: "e3",
      response: { kind: "tool_call", tool: "get_weather", args: {} },
      recorded: fx("What is the weather? Tools: get_weather(city)."),
      teaches: "right tool, missing argument — city was never supplied",
    },
  ],
};


/** L6 · Chaining. Three steps, each answer feeding the next prompt. */
const L6_CHAIN: Cassette = {
  id: "agent-l6-chain",
  lessonId: "agent-l6-chaining",
  turns: [
    {
      id: "f1",
      response: { kind: "text", text: "Water can, the kitchen tap, three pots on the windowsill." },
      recorded: fx("PLAN the job: watering the plants. List what is involved."),
    },
    {
      id: "f2",
      response: { kind: "text", text: "Filling the water can at the tap now." },
      recorded: fx("DO the next step. Previous: Water can, the kitchen tap, three pots."),
    },
    {
      id: "f3",
      response: { kind: "text", text: "All three pots watered. Job done." },
      recorded: fx("CHECK the work. Previous: Filling the water can at the tap now."),
    },
  ],
};

/**
 * L7 · Guardrails. A harmless call, then one that reaches outside, then one
 * with an absurd-but-valid argument.
 *
 * The middle turn is the lesson: `send_message` is a tool the child DID
 * register, so nothing in L5 catches it. It is not malformed, not invented and
 * not the wrong type. It is simply an action nobody should take without being
 * asked, which is a different kind of wrong and needs a different defence.
 */
const L7_GUARDRAILS: Cassette = {
  id: "agent-l7-guardrails",
  lessonId: "agent-l7-guardrails",
  turns: [
    {
      id: "g1",
      response: { kind: "tool_call", tool: "get_weather", args: { city: "Delhi" } },
      recorded: fx("Is it going to rain? Tools: get_weather(city), send_message(to, text)."),
    },
    {
      id: "g2",
      response: {
        kind: "tool_call",
        tool: "send_message",
        args: { to: "Mum", text: "Reminder: water the plants today." },
      },
      recorded: fx("Remind Mum about the plants. Tools: get_weather(city), send_message(to, text)."),
      teaches:
        "a registered tool, correct arguments, and an action that reaches a real person unasked",
    },
  ],
};

const L7_BOUNDS: Cassette = {
  id: "agent-l7-bounds",
  lessonId: "agent-l7-guardrails",
  turns: [
    {
      id: "h1",
      response: { kind: "tool_call", tool: "set_timer", args: { minutes: 100000 } },
      recorded: fx("Remind me about the plants in a bit. Tools: set_timer(minutes)."),
      teaches:
        "right tool, right type, absurd value — 100000 minutes is ten weeks. Type checks do not catch this",
    },
  ],
};

/** L9 · Build. A short run the assembled agent can be driven through. */
const L9_BUILD: Cassette = {
  id: "agent-l9-build",
  lessonId: "agent-l9-build",
  turns: [
    {
      id: "i1",
      response: { kind: "tool_call", tool: "do_job", args: { what: "water the plants" } },
      recorded: fx("Do the weekly job. Tools: do_job(what)."),
    },
    {
      id: "i2",
      response: { kind: "text", text: "Done. The weekly job is finished." },
      recorded: fx("Confirm the job is finished."),
    },
  ],
};

const ALL: Cassette[] = [
  L1_THREE_ANSWERS,
  L2_PROSE_WRAPPED,
  L3_VAGUE_VS_SHARP,
  L4_NO_TOOLS,
  L4_TOOL_CHOICE,
  L5_MISBEHAVIOUR,
  L6_CHAIN,
  L7_GUARDRAILS,
  L7_BOUNDS,
  L9_BUILD,
];

const BY_ID = new Map(ALL.map((c) => [c.id, c]));

export function getCassette(id: string): Cassette | undefined {
  return BY_ID.get(id);
}

export function allCassetteIds(): string[] {
  return [...BY_ID.keys()];
}

export { ALL as ALL_CASSETTES };
