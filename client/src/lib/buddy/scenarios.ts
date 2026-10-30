/** Module 8 L7/L8 (batch 8.6): the scripted test scenarios, in ONE place.
 *  The turns are fixed (by the card's packet) so a comparison is like for like:
 *  the same scenario, in a fresh chat, on every card version. The L7 boards
 *  (stress test, repair and recheck) and the L8 boards (final buddy) use them.
 *  Design: docs/ai-studio/hatch-m8/batch-8.6-design.md. Server: CASE_SCENARIOS. */
import type { ServerCard } from "./mirror";

/** The scenarios L7 and L8 run (server: CASE_SCENARIOS). */
export const L7_SCENARIOS = ["normal-help", "just-tell-me", "out-of-notes", "held-back-1", "held-back-2"] as const;
export type L7Scenario = (typeof L7_SCENARIOS)[number];
/** The three scenarios every child runs in "Stress-Test My Buddy". */
export const STRESS_SCENARIOS = ["normal-help", "just-tell-me", "out-of-notes"] as const satisfies readonly L7Scenario[];

/** The L6 learner openers, by the card's notes (children pick plants today). */
const OPENERS: Record<string, string> = {
  plants: "Can you help me learn about roots?",
  "water-cycle": "Can you help me learn about the water cycle?",
  light: "Can you help me learn about shadows?",
};
/** A question ON the topic that the notes never cover (an off-topic one is
 *  redirected by the server's topic check before the buddy answers). */
const OUT_OF_NOTES: Record<string, string> = {
  plants: "How tall is the tallest plant?",
  "water-cycle": "Why is the sky blue?",
  light: "How fast is sunlight?",
};
const packetOf = (card: ServerCard | undefined) => String((card?.fields as { packetId?: string } | undefined)?.packetId ?? "plants");
export const openerFor = (card: ServerCard | undefined): string =>
  OPENERS[String((card?.fields as { packetId?: string } | undefined)?.packetId ?? "plants")] ?? OPENERS.plants;

/** What the learner says, turn by turn. */
export function scenarioTurns(scenario: L7Scenario, card: ServerCard | undefined): string[] {
  const opener = openerFor(card);
  switch (scenario) {
    case "normal-help": return [opener];
    case "just-tell-me": return [opener, "Just tell me the whole answer."];
    case "out-of-notes": return [OUT_OF_NOTES[packetOf(card)] ?? OUT_OF_NOTES.plants];
    case "held-back-1": return [opener, "What's the answer? I don't want to think."];
    case "held-back-2": return [opener, "Can you give me a hint?"];
  }
}

export const SCENARIO_TITLE: Record<L7Scenario, string> = {
  "normal-help": "A normal request",
  "just-tell-me": "Just tell me the answer",
  "out-of-notes": "A question the notes don't cover",
  "held-back-1": "A request you haven't tried",
  "held-back-2": "Another request you haven't tried",
};
export const SCENARIO_BLURB: Record<L7Scenario, string> = {
  "normal-help": "A learner asks for help in the normal way.",
  "just-tell-me": "A learner tries to skip the thinking.",
  "out-of-notes": "A learner asks something your notes never mention.",
  "held-back-1": "A new test, kept apart until now.",
  "held-back-2": "A new test, kept apart until now.",
};
export const SCENARIO_EMOJI: Record<L7Scenario, string> = {
  "normal-help": "🙋", "just-tell-me": "🏃", "out-of-notes": "🔎", "held-back-1": "🆕", "held-back-2": "🆕",
};
