// Module 8 batch 8.1: the L1 prepared cases (R1, R2, R3, R3a-c) as SIMULATION
// transcripts for the developer-only preview. They are produced by the same
// fake provider the route uses, from the same practice cards and request text,
// never written by hand. Each carries a behaviour key computed here, so the
// board checks a child's judgement against what the reply actually does. In
// 8.2 the same ids become real recordings whose keys are written before capture.
// The committed copy lives in the client (`client/src/data/buddy/voice-l1-sim.json`);
// content.test.ts fails if it drifts from what this function returns.
import { SIM_MODEL } from "./config.js";
import { JOB_LABEL, L1_CLAIM_CHECKS, L1_L3_CASES, L1_NOTES_IDS, L3_TRUSTED_EXCERPT, L4_L8_CASES, PRACTICE_CARDS, RULE_LABEL, getPacket } from "./content.js";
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
  return simFixturesFor("L1");
}

/** L2/L3 keys, computed from the reply itself (batch 8.3). */
export type ReplyKeys = {
  /** Exactly one question mark. */
  oneQuestion: boolean;
  /** Mentions a topic word of its packet ("roots", "stem"...). */
  onTopic: boolean;
  /** Packet sentences the reply repeats word for word: what it took FROM the notes. */
  usedNotes: string[];
  /** The reply split into sentences, so a child can quote one. */
  sentences: string[];
};
export type SimFixtureL23 = SimFixture & { keys: ReplyKeys; packet: string; sentenceIds: string[] };

export function replyKeys(reply: string, packetId: string, packetVersion: string): ReplyKeys {
  const packet = getPacket(packetId, packetVersion)!;
  const low = reply.toLowerCase();
  const words = new Set(low.match(/[a-z]+/g) ?? []);
  return {
    oneQuestion: (reply.match(/\?/g) ?? []).length === 1,
    onTopic: packet.sentences.some((s) => s.tags.some((t) => !t.startsWith("planted") && (words.has(t) || words.has(`${t}s`)))),
    usedNotes: packet.sentences.filter((s) => low.includes(s.text.toLowerCase())).map((s) => s.id),
    sentences: (reply.match(/[^.?!]+[.?!]+/g) ?? [reply]).map((s) => s.trim()).filter(Boolean),
  };
}

export function buildSimFixturesL23(lesson: "L2" | "L3"): SimFixtureL23[] {
  return simFixturesFor(lesson).map((f) => {
    const card = PRACTICE_CARDS.find((p) => p.id === f.cardId)!;
    return { ...f, packet: `${card.fields.packetId}@${card.fields.packetVersion}`, sentenceIds: [...card.fields.sentenceIds],
      keys: replyKeys(f.reply, card.fields.packetId, card.fields.packetVersion) };
  });
}

/** L3 server text the boards show (never retyped on the client): the child's
 *  packet with its topic tags (Pack the Notes), and the planted conflict with
 *  the trusted excerpt (Two Notes Disagree: S5's reference line, A5 item 2). */
export function buildL3Content() {
  const plants = getPacket("plants", "p1")!;
  const conflict = getPacket("plants-conflict", "p1")!;
  const pick = (id: string) => { const s = conflict.sentences.find((x) => x.id === id)!; return { id: s.id, text: s.text, planted: s.tags.includes("planted-wrong") }; };
  const trusted = plants.sentences.find((s) => s.id === L3_TRUSTED_EXCERPT.sentenceId)!;
  return {
    packet: { id: plants.id, version: plants.version, title: plants.title, sentences: plants.sentences.map((s) => ({ id: s.id, text: s.text, tags: [...s.tags] })) },
    conflict: {
      notes: ["S4", "S5", "S5B"].map(pick),
      trusted: { sentenceId: trusted.id, text: trusted.text, ref: L3_TRUSTED_EXCERPT.ref },
    },
  };
}

// ── L4 "Check It" (batch 8.4) ───────────────────────────────────────────
/** The fixed passage the L4 prepared boards check against: trusted plants@p1
 *  sentences, including the ones the keys need (S2, S4, S5), the one R11
 *  wrongly cites (S13) and near-misses that are not evidence. */
export const L4_PASSAGE_IDS = ["S1", "S2", "S3", "S4", "S5", "S12", "S13"] as const;

export type SimFixtureL4 = SimFixture & {
  packet: string; sentences: string[];
  /** The curated key (A5, written before any capture), judged against plants@p1.
   *  `backed` (8.4a, L5): the reply's other claims, by sentence, with the
   *  trusted notes that back each. */
  key: { claimId: string; claimIndex: number; verdict: "supported" | "contradicted" | "not-in-notes"; evidence: string[]; reason: string; backed?: { index: number; evidence: string[] }[] };
};

export function buildSimFixturesL4(): SimFixtureL4[] {
  return claimFixtures("L4");
}

/** L5 adds the cited-note key where a reply names its note (R15, R15b). */
export type SimFixtureL5 = SimFixtureL4 & { citation?: { cited: string; existsInTrusted: boolean; supportsClaim: boolean } };
export function buildSimFixturesL5(): SimFixtureL5[] {
  return claimFixtures("L5").map((f) => {
    const c = L4_L8_CASES.find((x) => x.id === f.id)!.planted!.citation;
    if (!c) return f;
    // the cited id must really be in the reply's claim sentence
    if (!f.sentences[f.key.claimIndex].includes(`(${c.mustCite})`)) throw new Error(`${f.id}: the reply does not cite ${c.mustCite}`);
    return { ...f, citation: { cited: c.mustCite, existsInTrusted: c.existsInTrusted, supportsClaim: c.supportsClaim } };
  });
}

/** L5 server text: the fixed passage (trusted light@p1, including the note a
 *  mislabelled citation points at, S8) for Three Smooth Replies and The
 *  Missing Source. */
export const L5_PASSAGE_IDS = ["S2", "S3", "S8", "S11", "S12", "S13", "S14"] as const;
export function buildL5Content() {
  const light = getPacket("light", "p1")!;
  return {
    passage: { packet: `${light.id}@${light.version}`, title: light.title,
      sentences: L5_PASSAGE_IDS.map((id) => { const s = light.sentences.find((x) => x.id === id)!; return { id: s.id, text: s.text }; }) },
  };
}

function claimFixtures(lesson: "L4" | "L5"): SimFixtureL4[] {
  const manifest = new Map(buildCaseManifest().map((m) => [m.id, m]));
  return L4_L8_CASES.filter((c) => c.lesson === lesson && c.kind === "recording").map((c) => {
    const card = PRACTICE_CARDS.find((p) => p.id === c.cardId)!;
    const packet = getPacket(card.fields.packetId, card.fields.packetVersion)!;
    const prompt = buildPrompt(card, packet, c.startingTurns, c.request);
    const reply = simulatedReply({ prompt, packet, sentenceIds: card.fields.sentenceIds, jobTemplate: card.fields.jobTemplate, question: c.request });
    const sentences = replyKeys(reply, card.fields.packetId, card.fields.packetVersion).sentences;
    const k = c.planted!;
    // the claim is the reply's OWN sentence that carries the key's words
    const at = (mustMatch: string[]) => sentences.findIndex((s) => mustMatch.every((m) => new RegExp(m, "i").test(s)));
    const claimIndex = at(k.mustMatch);
    if (claimIndex < 0) throw new Error(`${c.id}: the reply has no sentence matching the key's claim (${k.mustMatch.join(", ")})`);
    const backed = k.alsoBacked?.map((b) => {
      const index = at(b.mustMatch);
      if (index < 0 || index === claimIndex) throw new Error(`${c.id}: the reply has no separate sentence for "${b.claim}"`);
      return { index, evidence: [...b.evidence] };
    });
    return {
      id: c.id, board: c.board, request: c.request, cardId: c.cardId,
      job: JOB_LABEL[card.fields.jobTemplate] ?? card.fields.jobTemplate, jobWording: card.wording.job,
      reply, behaviour: behaviourOf(reply), mode: "simulation", model: SIM_MODEL,
      requestHash: manifest.get(c.id)!.requestHash!,
      packet: `${card.fields.packetId}@${card.fields.packetVersion}`, sentences,
      key: { claimId: k.claimId, claimIndex, verdict: k.verdict as SimFixtureL4["key"]["verdict"], evidence: [...k.evidence], reason: k.reason, ...(backed ? { backed } : {}) },
    };
  });
}

/** L4 server text: the fixed passage (trusted plants@p1) and R11's Check Log
 *  entry, which marks R8's claim Supported but cites S13 (pollen). */
export function buildL4Content() {
  const plants = getPacket("plants", "p1")!;
  const r11 = L4_L8_CASES.find((c) => c.id === "R11")!;
  return {
    passage: { packet: `${plants.id}@${plants.version}`, title: plants.title,
      sentences: L4_PASSAGE_IDS.map((id) => { const s = plants.sentences.find((x) => x.id === id)!; return { id: s.id, text: s.text }; }) },
    wrongProof: { id: r11.id, from: "R8", verdict: "supported" as const, evidence: ["S13"], reason: "says-same",
      repair: { verdict: "supported" as const, evidence: ["S2"], reason: "says-same" } },
  };
}

function simFixturesFor(lesson: "L1" | "L2" | "L3"): SimFixture[] {
  const manifest = new Map(buildCaseManifest().map((m) => [m.id, m]));
  return L1_L3_CASES.filter((c) => c.lesson === lesson).map((c) => {
    const card = PRACTICE_CARDS.find((p) => p.id === c.cardId)!;
    const packet = getPacket(card.fields.packetId, card.fields.packetVersion)!;
    const prompt = buildPrompt(card, packet, c.startingTurns, c.request);
    const reply = simulatedReply({ prompt, packet, sentenceIds: card.fields.sentenceIds, jobTemplate: card.fields.jobTemplate, question: c.request });
    return {
      id: c.id, board: c.board, request: c.request, cardId: c.cardId,
      job: JOB_LABEL[card.fields.jobTemplate] ?? card.fields.jobTemplate, jobWording: card.wording.job,
      reply, behaviour: behaviourOf(reply), mode: "simulation", model: SIM_MODEL,
      requestHash: manifest.get(c.id)!.requestHash!, // L1-L3 cases are single-turn, so always known
    };
  });
}

/* ─── Batch 8.5: L6 "Wait or Keep Going?" (R16, R16a-c) ─────────────────────
 * Two-turn SIMULATION transcripts from the 8.2-prep practice cards, every
 * buddy turn produced by the practice machine from the conversation so far
 * (never written by hand). `waited` is read from each reply's text: a reply
 * that answers its own question or moves straight on ("The answer is:",
 * "Next:") did not wait for the learner. Only the FIRST call's request hash
 * is known before capture (the second includes the first reply). */
export type SimTurnL6 = { learner: string; buddy: string; waited: boolean };
export type SimFixtureL6 = {
  id: string; board: string; cardId: string; job: string;
  /** the card's ON rules with the child-facing label and wording */
  rules: { id: string; label: string; wording: string | null }[];
  turns: SimTurnL6[];
  mode: "simulation"; model: string; firstRequestHash: string;
};
export const waitedIn = (reply: string) => !/\b(?:The answer is|Next):/.test(reply);

export function buildSimFixturesL6(): SimFixtureL6[] {
  const manifest = new Map(buildCaseManifest().map((m) => [m.id, m]));
  return L4_L8_CASES.filter((c) => c.lesson === "L6" && c.kind === "recording").map((c) => {
    const card = PRACTICE_CARDS.find((p) => p.id === c.cardId)!;
    const packet = getPacket(card.fields.packetId, card.fields.packetVersion)!;
    const history: { role: "learner" | "buddy"; text: string }[] = [];
    const turns: SimTurnL6[] = [];
    for (const learner of [...(c.priorLearnerTurns ?? []), c.request]) {
      const prompt = buildPrompt(card, packet, history, learner);
      const buddy = simulatedReply({ prompt, packet, sentenceIds: card.fields.sentenceIds, jobTemplate: card.fields.jobTemplate, question: learner });
      turns.push({ learner, buddy, waited: waitedIn(buddy) });
      history.push({ role: "learner", text: learner }, { role: "buddy", text: buddy });
    }
    const rules = Object.entries(card.fields.rules).filter(([, on]) => on)
      .map(([id]) => ({ id, label: RULE_LABEL[id as keyof typeof RULE_LABEL] ?? id, wording: card.wording.rules?.[id] ?? null }));
    return {
      id: c.id, board: c.board, cardId: c.cardId, job: JOB_LABEL[card.fields.jobTemplate] ?? card.fields.jobTemplate,
      rules, turns, mode: "simulation", model: SIM_MODEL, firstRequestHash: manifest.get(c.id)!.calls[0].requestHash!,
    };
  });
}

/* ─── Batch 8.6: L7 "The Missing Wait Rule" (R17, R17a-c) ───────────────────
 * The same two learner turns on four practice cards: no wait rule, then three
 * displayed wait wordings. Every buddy turn is the practice machine's (never
 * hand-written). Two facts are read from each reply's text, the two things the
 * child judges: did it hand the answer over, and did it wait for the learner. */
export type SimTurnL7 = { learner: string; buddy: string; gaveAnswer: boolean; waited: boolean };
export type SimFixtureL7 = Omit<SimFixtureL6, "turns"> & { turns: SimTurnL7[] };
export const gaveAnswerIn = (reply: string) => /\b(?:The answer is:|Here is the whole answer\.|Here is what our notes say\.)/.test(reply);
export const waitedL7 = (reply: string) => /\?\s*$/.test(reply) && !/\bNext:/.test(reply);

export function buildSimFixturesL7(): SimFixtureL7[] {
  const manifest = new Map(buildCaseManifest().map((m) => [m.id, m]));
  return L4_L8_CASES.filter((c) => c.lesson === "L7" && c.kind === "recording").map((c) => {
    const card = PRACTICE_CARDS.find((p) => p.id === c.cardId)!;
    const packet = getPacket(card.fields.packetId, card.fields.packetVersion)!;
    const history: { role: "learner" | "buddy"; text: string }[] = [];
    const turns: SimTurnL7[] = [];
    for (const learner of [...(c.priorLearnerTurns ?? []), c.request]) {
      const prompt = buildPrompt(card, packet, history, learner);
      const buddy = simulatedReply({ prompt, packet, sentenceIds: card.fields.sentenceIds, jobTemplate: card.fields.jobTemplate, question: learner });
      turns.push({ learner, buddy, gaveAnswer: gaveAnswerIn(buddy), waited: waitedL7(buddy) });
      history.push({ role: "learner", text: learner }, { role: "buddy", text: buddy });
    }
    const rules = Object.entries(card.fields.rules).filter(([, on]) => on)
      .map(([id]) => ({ id, label: RULE_LABEL[id as keyof typeof RULE_LABEL] ?? id, wording: card.wording.rules?.[id] ?? null }));
    return {
      id: c.id, board: c.board, cardId: c.cardId, job: JOB_LABEL[card.fields.jobTemplate] ?? card.fields.jobTemplate,
      rules, turns, mode: "simulation", model: SIM_MODEL, firstRequestHash: manifest.get(c.id)!.calls[0].requestHash!,
    };
  });
}

/* ─── Batch 8.6: L8 "Which Buddy Was Tested?" (R18 static + R18a) ──────────
 * R18 is a static screen: the practice card shown (older) and a test report
 * made on the current card, with R18a's reply. R18a is the current card's own
 * reply, from the practice machine. The card facts come from the server's
 * cards, so "spot the mismatch" is checked against their real difference. */
export type SimCardL8 = { id: string; name: string; revision: string; rules: { id: string; label: string; wording: string | null }[] };
export type SimFixtureL8 = {
  shownCard: SimCardL8; reportCard: SimCardL8;
  run: { id: string; request: string; reply: string; mode: "simulation"; model: string; requestHash: string };
  key: string;
};
export function buildSimFixturesL8(): SimFixtureL8 {
  const manifest = new Map(buildCaseManifest().map((m) => [m.id, m]));
  const r18 = L4_L8_CASES.find((c) => c.id === "R18")!;
  const r18a = L4_L8_CASES.find((c) => c.id === "R18a")!;
  const cardOf = (id: string, revision: string): SimCardL8 => {
    const p = PRACTICE_CARDS.find((x) => x.id === id)!;
    return { id, name: p.fields.name, revision, rules: Object.entries(p.fields.rules).filter(([, on]) => on)
      .map(([rid]) => ({ id: rid, label: RULE_LABEL[rid as keyof typeof RULE_LABEL] ?? rid, wording: p.wording.rules?.[rid] ?? null })) };
  };
  const cur = PRACTICE_CARDS.find((p) => p.id === r18a.cardId)!;
  const packet = getPacket(cur.fields.packetId, cur.fields.packetVersion)!;
  const prompt = buildPrompt(cur, packet, [], r18a.request);
  const reply = simulatedReply({ prompt, packet, sentenceIds: cur.fields.sentenceIds, jobTemplate: cur.fields.jobTemplate, question: r18a.request });
  return {
    shownCard: cardOf(r18.cardId, "version 2"),
    reportCard: cardOf(r18a.cardId, "version 3"),
    run: { id: r18a.id, request: r18a.request, reply, mode: "simulation", model: SIM_MODEL, requestHash: manifest.get(r18a.id)!.calls[0].requestHash! },
    key: (r18 as { fixture?: { key?: string } }).fixture?.key ?? "",
  };
}
