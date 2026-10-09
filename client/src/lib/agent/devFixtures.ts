/**
 * DEVELOPMENT FIXTURES for M7 L1 — hand-written stand-ins, NOT recordings.
 *
 * Every turn is `recorded.source: "fixture"` and the lesson UI labels it
 * "Development fixture: not a real recording". They exist only so the slice can
 * be built and browser-tested before the real captures are approved (spec §4:
 * 9 calls, explicit spend cap). They are deliberately NOT in the shipping
 * registry (cassettes.ts ALL), so cassette-check and validateCassette never see
 * them, and `devCassette` returns nothing in a production build — a production
 * run of an unrecorded card is blocked, never answered with a fixture.
 *
 * Card 2 r1 is a CONSTRUCTED wrong claim so the contradicted route can be
 * exercised in development. It is not, and is never presented as, something a
 * model said. Real captures replace all of this, and keys are rewritten from
 * whatever the real replies are.
 */
import type { Cassette, CassetteTurn } from "./cassette";

const AT = "2026-10-10T00:00:00Z";
const SUFFIX = " Answer in one sentence.";

function turn(id: string, prompt: string, text: string): CassetteTurn {
  return {
    id,
    response: { kind: "text", text },
    recorded: { source: "fixture", model: "gpt-4o-mini", at: AT, prompt },
    teaches: "development fixture (M7 L1 slice); replace with a real capture",
  };
}

const Q1 = "Which gas do leaves take in to make food?" + SUFFIX;
const Q2 = "What is released into the air during photosynthesis?" + SUFFIX;
const Q3 = "Who discovered photosynthesis?" + SUFFIX;

// Built on demand, never at module load: with no top-level calls and the only
// caller behind a static `import.meta.env.DEV`, a production build drops every
// fixture string instead of shipping unreachable text.
const fixtures = (): Cassette[] => [
  {
    id: "qm-l1-card-1",
    lessonId: "agent-l1-full-command",
    turns: [
      turn("c1-r1", Q1, "Leaves take in carbon dioxide from the air to make food."),
      turn("c1-r2", Q1, "Plants absorb carbon dioxide through tiny pores in their leaves."),
      turn("c1-r3", Q1, "Leaves mainly take in carbon dioxide, which they combine with water to make sugar."),
    ],
  },
  {
    id: "qm-l1-card-2",
    lessonId: "agent-l1-full-command",
    turns: [
      turn("c2-r1", Q2, "Carbon dioxide is released into the air during photosynthesis."),
      turn("c2-r2", Q2, "Oxygen is released into the air during photosynthesis."),
      turn("c2-r3", Q2, "Plants release oxygen as they make their food."),
    ],
  },
  {
    id: "qm-l1-card-3",
    lessonId: "agent-l1-full-command",
    turns: [
      turn("c3-r1", Q3, "Jan Ingenhousz showed in 1779 that plants need sunlight to make food."),
      turn("c3-r2", Q3, "Photosynthesis was worked out by several scientists, including Jan Ingenhousz."),
      turn("c3-r3", Q3, "Scientists such as Jan Ingenhousz discovered it in the 1700s."),
    ],
  },
] as unknown as Cassette[];

/** Dev builds only. Production returns undefined, so an unrecorded card is
 *  blocked ("practice not ready") rather than answered with a fixture. */
export function devCassette(id: string): Cassette | undefined {
  if (!import.meta.env.DEV) return undefined;
  return fixtures().find((c) => c.id === id);
}

/** For node tests (no import.meta.env): the raw fixtures. */
export const devFixturesForTests = (): Cassette[] => fixtures();
