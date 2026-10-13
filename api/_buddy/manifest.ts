// The A5 manifest for the exact L1-L3 prepared cases: per id, its kind, the
// exact request, the card and packet versions, the template version, the
// SERVER-computed request hash a recording must match (E05) and its capture
// status. 8.2 derives its capture spend from this, not from prose.
import { TEMPLATE_VERSION } from "./config.js";
import { L1_L3_CASES, PRACTICE_CARDS, getPacket } from "./content.js";
import { cardFingerprint, requestHash } from "./hash.js";

export type ManifestEntry = {
  id: string; kind: string; lesson: string; board: string; request: string; cardId: string;
  cardFingerprint: string; packet: string; templateVersion: string; requestHash: string; captureStatus: string; shows: string;
};

export function buildCaseManifest(): ManifestEntry[] {
  return L1_L3_CASES.map((c) => {
    const card = PRACTICE_CARDS.find((p) => p.id === c.cardId);
    if (!card) throw new Error(`case ${c.id}: unknown practice card ${c.cardId}`);
    const packet = getPacket(card.fields.packetId, card.fields.packetVersion);
    if (!packet) throw new Error(`case ${c.id}: unknown packet ${card.fields.packetId}@${card.fields.packetVersion}`);
    const fp = cardFingerprint(card);
    return {
      id: c.id, kind: c.kind, lesson: c.lesson, board: c.board, request: c.request, cardId: c.cardId,
      cardFingerprint: fp, packet: `${packet.id}@${packet.version}`, templateVersion: TEMPLATE_VERSION,
      requestHash: requestHash({
        templateVersion: TEMPLATE_VERSION, cardFingerprint: fp, packetId: packet.id, packetVersion: packet.version,
        history: c.startingTurns, request: c.request,
      }),
      captureStatus: c.captureStatus, shows: c.shows,
    };
  });
}
