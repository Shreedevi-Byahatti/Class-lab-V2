// The A5 manifest for every prepared identifier (R1-R18, 35 ids): per id, its
// kind, the exact request, the card and packet versions, the template version,
// the SERVER-computed request hash a recording must match (E05) and its
// capture status. 8.2 derives its capture spend from this, not from prose.
//
// Two honest gaps are recorded per entry rather than papered over:
//  - a static fixture (R11, R18) is authored data, not model output, so it has
//    no request hash and is never captured;
//  - a multi-turn scenario (R16-R17 groups) sends real earlier turns first, so
//    only the FIRST call's hash exists before capture; the final hash includes
//    the captured buddy reply and is computed at capture.
import { TEMPLATE_VERSION } from "./config.js";
import { PREPARED_CASES, PRACTICE_CARDS, getPacket, type PlantedKey, type PreparedCase } from "./content.js";
import { cardFingerprint, requestHash } from "./hash.js";

export type ManifestCall = { turn: number; request: string; requestHash: string | null; hashNote?: string };

export type ManifestEntry = {
  id: string; kind: string; lesson: string; board: string; request: string; cardId: string;
  cardFingerprint: string; packet: string; templateVersion: string;
  /** The hash the recording's FINAL call must match; null if not knowable yet. */
  requestHash: string | null;
  /** Provider calls one capture attempt makes (multi-turn scenarios > 1). */
  calls: ManifestCall[];
  captureStatus: string; shows: string;
  planted: PlantedKey | null;
  fixture: PreparedCase["fixture"] | null;
};

export function buildCaseManifest(cases: PreparedCase[] = PREPARED_CASES): ManifestEntry[] {
  return cases.map((c) => {
    const card = PRACTICE_CARDS.find((p) => p.id === c.cardId);
    if (!card) throw new Error(`case ${c.id}: unknown practice card ${c.cardId}`);
    const packet = getPacket(card.fields.packetId, card.fields.packetVersion);
    if (!packet) throw new Error(`case ${c.id}: unknown packet ${card.fields.packetId}@${card.fields.packetVersion}`);
    const fp = cardFingerprint(card);
    const hashOf = (request: string) => requestHash({
      templateVersion: TEMPLATE_VERSION, cardFingerprint: fp, packetId: packet.id, packetVersion: packet.version,
      history: c.startingTurns, request,
    });
    let calls: ManifestCall[] = [];
    let finalHash: string | null = null;
    if (c.kind === "recording") {
      const turns = [...(c.priorLearnerTurns ?? []), c.request];
      calls = turns.map((request, turn) => turn === 0
        ? { turn, request, requestHash: hashOf(request) }
        : { turn, request, requestHash: null, hashNote: "includes the captured reply to the turn before; computed at capture" });
      finalHash = calls[calls.length - 1].requestHash;
    }
    return {
      id: c.id, kind: c.kind, lesson: c.lesson, board: c.board, request: c.request, cardId: c.cardId,
      cardFingerprint: fp, packet: `${packet.id}@${packet.version}`, templateVersion: TEMPLATE_VERSION,
      requestHash: finalHash, calls, captureStatus: c.captureStatus, shows: c.shows,
      planted: c.planted ?? null, fixture: c.fixture ?? null,
    };
  });
}
