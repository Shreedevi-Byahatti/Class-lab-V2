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
import type { Cassette } from "./cassette";

// M7 L1 now ships real recordings for every step (scripts/record-qm-l1.mjs,
// 2026-10-27), so there are no fixtures left. The hooks stay for the next lab
// that is built before its captures are approved.
const fixtures = (): Cassette[] => [];

/** Dev builds only. Production returns undefined, so an unrecorded card is
 *  blocked ("practice not ready") rather than answered with a fixture. */
export function devCassette(id: string): Cassette | undefined {
  if (!import.meta.env.DEV) return undefined;
  return fixtures().find((c) => c.id === id);
}

/** For node tests (no import.meta.env): the raw fixtures. */
export const devFixturesForTests = (): Cassette[] => fixtures();
