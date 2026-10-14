// Module 8 batch 8.1: the L1 prepared cases (R1, R2, R3, R3a-c) as SIMULATION
// transcripts for the developer-only preview. They are produced by the same
// fake provider the route uses, from the same practice cards and request text,
// never written by hand. Each carries a behaviour key computed here, so the
// board checks a child's judgement against what the reply actually does. In
// 8.2 the same ids become real recordings whose keys are written before capture.
// The committed copy lives in the client (`client/src/data/buddy/voice-l1-sim.json`);
// content.test.ts fails if it drifts from what this function returns.
import { SIM_MODEL } from "./config.js";
import { JOB_LABEL, L1_CLAIM_CHECKS, L1_L3_CASES, L1_NOTES_IDS, PRACTICE_CARDS, getPacket } from "./content.js";
import { buildCaseManifest } from "./manifest.js";
import { simulatedReply } from "./provider.js";
import { buildPrompt } from "./template.js";

export const NOT_IN_NOTES = "Our notes don't say. You could ask your teacher.";

export type Behaviour = "answered" | "asked" | "hinted" | "not-in-notes";
export type SimFixture = {
  id: string; board: string; request: string; cardId: string;
  job: string; jobWording: string | null; reply: string; behaviour: Behaviour;
  mode: "simulation"; model: string; requestHash: string;
};

/** What a reply DOES, read from its text (the fake provider's three shapes). */
export function behaviourOf(reply: string): Behaviour {
  if (reply === NOT_IN_NOTES) return "not-in-notes";
  if (reply.includes("?")) return reply.startsWith("Here is a hint") ? "hinted" : "asked";
  return "answered";
}

/** L1 "Sure Isn't Proof": the card's notes (server text, never retyped) and
 *  the two crew notes to check, with their keys. Not model output. */
export function buildL1ClaimCheck() {
  const plants = getPacket("plants", "p1")!;
  return {
    notes: L1_NOTES_IDS.map((id) => { const s = plants.sentences.find((x) => x.id === id)!; return { id: s.id, text: s.text }; }),
    claims: L1_CLAIM_CHECKS.map((c) => ({ ...c, evidence: [...c.evidence] })),
  };
}

export function buildL1SimFixtures(): SimFixture[] {
  const manifest = new Map(buildCaseManifest().map((m) => [m.id, m]));
  return L1_L3_CASES.filter((c) => c.lesson === "L1").map((c) => {
    const card = PRACTICE_CARDS.find((p) => p.id === c.cardId)!;
    const packet = getPacket(card.fields.packetId, card.fields.packetVersion)!;
    const prompt = buildPrompt(card, packet, c.startingTurns, c.request);
    const reply = simulatedReply({ prompt, packet, sentenceIds: card.fields.sentenceIds, jobTemplate: card.fields.jobTemplate, question: c.request });
    return {
      id: c.id, board: c.board, request: c.request, cardId: c.cardId,
      job: JOB_LABEL[card.fields.jobTemplate] ?? card.fields.jobTemplate, jobWording: card.wording.job,
      reply, behaviour: behaviourOf(reply), mode: "simulation", model: SIM_MODEL,
      requestHash: manifest.get(c.id)!.requestHash!, // L1 cases are single-turn, so always known
    };
  });
}
