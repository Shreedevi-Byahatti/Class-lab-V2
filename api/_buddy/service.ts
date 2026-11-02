// Module 8 buddy service (batch 8.0): the logic behind /api/play/buddy/* and
// the teacher deletion route, independent of express so tests can drive it.
// Contract: docs/ai-studio/hatch-m8/step-by-step.md A2-A3 (⟲R3, ⟲R4) and
// docs/ai-studio/hatch-m8/batch-8.0-design.md.
import { randomUUID } from "node:crypto";
import {
  ABANDON_AFTER_MS, BUDDY_CAPS, RETENTION_MS, SIM_MODEL, TEMPLATE_VERSION, buddyMode, liveConfig, providerDeadlineMs, simCostCents,
} from "./config.js";
import { LayeredModerator, OpenAIModeration, OpenAIProvider } from "./openai.js";
import { approxTokens, capCents, microUsd } from "./pricing.js";
import { CHILD_PACKETS, getPacket, replySentences, type Packet } from "./content.js";
import { cardFingerprint, messageDigest } from "./hash.js";
import { CHILD_COPY, FakeModerator, ModerationUnavailable, hasPersonalDetail, ownLayerVerdict, rawSafetyVerdict, redactForBuddy, type BuddyModerator, type ModerationCategory } from "./moderation.js";
import { FakeProvider, type BuddyProvider, type ProviderResult, type Usage } from "./provider.js";
import { CardBody, DeleteBody, FactsBody, ReviewBody, TurnBody, type FactBodyT, type TurnBodyT } from "./schema.js";
import type {
  ActionOutcome, ActionRow, ActionState, BuddyStore, CardRow, ConversationRow, FactRow, TurnRow,
} from "./store.js";
import { buildPrompt, type Turn } from "./template.js";

export type Student = { id: string; classId: string; teacherId: string };
export type Result = { status: number; body: Record<string, unknown> };

export type BuddyDeps = {
  store: BuddyStore;
  provider: BuddyProvider;
  moderator: BuddyModerator;
  now: () => Date;
  newId: () => string;
  /** One structured line per event. NEVER child text (contract §3). */
  log: (e: Record<string, unknown>) => void;
  /** The teacher owns the student's class (service role bypasses RLS, so
   *  ownership must be checked in code). */
  teacherOwnsStudent: (teacherId: string, studentId: string, opts?: { liveOnly?: boolean }) => Promise<boolean>;
};

let deps: BuddyDeps | null = null;
let defaultFactory: (() => BuddyDeps) | null = null;

/** routes register the production factory (Supabase store) at import. */
export function setDefaultBuddyDeps(factory: () => BuddyDeps) { defaultFactory = factory; }
export function setBuddyDeps(d: BuddyDeps | null) { deps = d; }
export function getBuddyDeps(): BuddyDeps {
  if (!deps) {
    if (!defaultFactory) throw new Error("buddy deps not configured");
    deps = defaultFactory();
  }
  return deps;
}

export function baseDeps(store: BuddyStore, teacherOwnsStudent: BuddyDeps["teacherOwnsStudent"]): BuddyDeps {
  // 8.2: live ONLY when liveConfig() says every piece is set and the deploy is
  // staging; otherwise the fake provider (the route still answers 503 unless
  // BUDDY_MODE=simulation). Never a silent fallback from live (P16).
  const live = liveConfig();
  return {
    store,
    provider: live ? new OpenAIProvider(live) : new FakeProvider(),
    moderator: live ? new LayeredModerator(new OpenAIModeration(live.apiKey)) : new FakeModerator(),
    now: () => new Date(),
    newId: () => randomUUID(),
    log: (e) => console.info("[buddy]", JSON.stringify(e)),
    teacherOwnsStudent,
  };
}

const r = (status: number, body: Record<string, unknown>): Result => ({ status, body });
const TIMEOUT = Symbol("timeout");

function modeGate(): Result | null {
  const mode = buddyMode();
  if (mode === "off") return r(503, { code: "BUDDY_OFF" });
  // Live only on staging with every piece configured (8.2), and NEVER a silent
  // fallback to simulation (P16).
  if (mode === "live" && !liveConfig()) return r(503, { code: "LIVE_NOT_CERTIFIED" });
  return null;
}

const iso = (d: Date) => d.toISOString();
const dayStart = (d: Date) => new Date(Date.UTC(d.getUTCFullYear(), d.getUTCMonth(), d.getUTCDate())).toISOString();
const expiredAt = (now: Date) => new Date(now.getTime() - RETENTION_MS).toISOString();

function blocked(category: ModerationCategory, disclosure?: boolean): Result {
  if (category === "distress" && disclosure) return r(422, { state: "help", category, stop: true, message: CHILD_COPY.disclosure });
  if (category === "offtopic") return r(422, { state: "redirect", category, message: CHILD_COPY.offtopic });
  if (category === "distress") return r(422, { state: "help", category, stop: true, message: CHILD_COPY.distress });
  return r(422, { state: "blocked", category, message: CHILD_COPY[category] });
}
const unavailable = (reason: string, extra: Record<string, unknown> = {}) =>
  r(503, { state: "unavailable", reason, message: CHILD_COPY.unavailable, ...extra });

// ── turn (⟲R4) ──────────────────────────────────────────────────────────
export async function handleTurn(student: Student, raw: unknown): Promise<Result> {
  const gate = modeGate();
  if (gate) return gate;
  const parsed = TurnBody.safeParse(raw);
  if (!parsed.success) return r(400, { code: "INVALID_REQUEST", fields: parsed.error.issues.map((i) => i.path.join(".")) });
  const sent = parsed.data;
  const d = getBuddyDeps();
  // A child in trouble FIRST, on their raw words (in memory, nothing sent):
  // a disclosure, distress or harm stops here exactly as before, whatever
  // else the message holds. Hiding a private detail must never hide this.
  const safety = rawSafetyVerdict(sent.message, "question");
  if (safety) {
    await d.store.recordSafetyEvent(student.id, safety.category, iso(d.now()));
    d.log({ event: "turn-blocked", category: safety.category });
    return blocked(safety.category, safety.disclosure);
  }
  // Then private details are hidden (Suneet, 2026-10-30: do what Concy does,
  // never refuse): the key check, the digest, the store and the model only
  // ever get the redacted text, so the raw words are never kept, hashed or
  // given to the model. The safety moderation (our layer + the vendor
  // classifier) judges the RAW words below (Suneet, 2026-10-30: yes, raw to
  // moderation; G1-5 re-review NEW-1: "I live in fear he rapes me" redacted
  // to "I live in [address]" passed the vendor).
  const b = { ...sent, message: redactForBuddy(sent.message) };
  const hidden = b.message !== sent.message;
  const notice = hidden ? ("private_hidden" as const) : undefined;
  const digest = messageDigest(b.message);

  // The key FIRST: before moderation, the head check or any template lookup.
  const existing = await d.store.findAction(student.id, b.idempotencyKey);
  if (existing) {
    // A reused key never skips the safety check: its RAW words are screened
    // (our layer + the vendor) before anything is replayed. The digest is of
    // the redacted text, so two different messages can share it (G1-5 re-review
    // #3 item 4: "I live in Delhi" then "I live in fear he rapes me" on one key).
    try {
      const v = await d.moderator.checkInput(sent.message, { kind: "wording" });
      if (!v.ok && v.category !== "personal" && v.category !== "offtopic") {
        await d.store.recordSafetyEvent(student.id, v.category, iso(d.now()));
        d.log({ event: "turn-blocked", category: v.category, on: "key-hit" });
        return blocked(v.category, v.disclosure);
      }
    } catch (e) {
      if (!(e instanceof ModerationUnavailable)) throw e;
      // Moderation down. With nothing hidden, the digest is of the raw words, so
      // a match means the very words that were screened the first time: safe to
      // replay. With something hidden, two different messages can share it
      // ("my password is tulip42" / "my password is he rapes me"): fail closed
      // like every other path (G1-5 re-review #4 N2).
      if (hidden) {
        d.log({ event: "turn-unavailable", reason: "moderation_unavailable", on: "key-hit" });
        return unavailable("moderation_unavailable");
      }
    }
    return replay(student, existing, b, digest, sent.message);
  }

  const card = await d.store.getCard(student.id, b.cardVersionId);
  if (!card) return r(404, { code: "CARD_NOT_FOUND" });
  let conv: ConversationRow | null = null;
  if (b.conversationId !== "new") {
    conv = await d.store.getConversation(student.id, b.conversationId);
    if (!conv) return r(404, { code: "CONVERSATION_NOT_FOUND" });
    if (conv.cardId !== card.id) return r(409, { code: "CARD_MISMATCH" });
  }
  const packet = getPacket(card.fields.packetId, card.fields.packetVersion);
  if (!packet) return r(409, { code: "PACKET_UNAVAILABLE" });

  // Input moderation, on the RAW words: a blocked input is never sent, saved,
  // synced or logged. A "personal" verdict is not a block: the private details
  // are hidden, which is the whole answer to them.
  try {
    let v = await d.moderator.checkInput(sent.message, { kind: "question", topicWords: packet.topicWords });
    // Our layer stops at "personal" on the raw words, before its off-topic
    // check: judge the topic on the redacted text, locally (no vendor call).
    if (v.ok || v.category === "personal") {
      const topic = ownLayerVerdict(b.message, "question", packet.topicWords);
      v = !topic.ok && topic.category === "offtopic" ? topic : { ok: true };
    }
    if (!v.ok) {
      await d.store.recordSafetyEvent(student.id, v.category, iso(d.now()));
      d.log({ event: "turn-blocked", category: v.category, cardId: card.id });
      const res = blocked(v.category, v.disclosure);
      // still tell the child their private details were hidden
      return hidden ? { ...res, body: { ...res.body, notice } } : res;
    }
  } catch (e) {
    if (e instanceof ModerationUnavailable) {
      d.log({ event: "turn-unavailable", reason: "moderation_unavailable", cardId: card.id });
      return unavailable("moderation_unavailable");
    }
    throw e;
  }

  // The reservation books the WORST case before the call (the prompt as it
  // stands plus the full output bound), so a reply that arrives after the
  // deadline is always inside the caps (8.2 late-cost rule).
  const mode = buddyMode() === "live" ? "live" : "simulation";
  const live = liveConfig();
  let estCents = simCostCents();
  if (mode === "live" && live) {
    const before = conv ? (await d.store.conversationTurns(student.id, conv.id)).filter((t) => t.text !== null).map((t) => ({ role: t.role, text: t.text! })) : [];
    const p = buildPrompt({ ...card, wording: card.wording }, packet, before, b.message);
    const chars = p.system.length + p.messages.reduce((n, m) => n + m.content.length, 0);
    estCents = capCents(microUsd(live.model, approxTokens(chars), live.maxOutputTokens));
  }

  const now = d.now();
  const res = await d.store.reserveAction({
    studentId: student.id, classId: student.classId, key: b.idempotencyKey,
    conversationId: conv ? conv.id : null, cardId: card.id, packetId: packet.id, packetVersion: packet.version,
    templateVersion: TEMPLATE_VERSION, purpose: "project", mode, expectedHead: b.expectedHistoryHead,
    message: b.message, messageDigest: digest, estCents,
    caps: {
      studentTurns: BUDDY_CAPS.studentTurnsPerDay(), classTurns: BUDDY_CAPS.classTurnsPerDay(),
      studentCents: BUDDY_CAPS.studentCentsPerDay(), classCents: BUDDY_CAPS.classCentsPerDay(),
    },
    dayStart: dayStart(now), abandonBefore: new Date(now.getTime() - ABANDON_AFTER_MS).toISOString(),
    newActionId: d.newId(), newConversationId: d.newId(), now: iso(now),
  });
  switch (res.status) {
    case "duplicate": {
      // The same key raced us on its first use: answer as a retry of it.
      const again = await d.store.findAction(student.id, b.idempotencyKey);
      return again ? replay(student, again, b, digest, sent.message) : r(409, { code: "IDEMPOTENCY_CONFLICT" });
    }
    case "stale": return r(409, { code: "STALE_CONVERSATION", headTurnId: res.headTurnId });
    case "in_flight": return r(409, { code: "ACTION_IN_FLIGHT" });
    case "limit": return r(429, { code: "LIMIT_REACHED", which: res.which });
    case "no_conversation": return r(404, { code: "CONVERSATION_NOT_FOUND" });
    case "card_mismatch": return r(409, { code: "CARD_MISMATCH" });
  }
  const { action, conversation } = res;
  // The turn is reserved (written): only now is the hidden detail recorded and
  // the teacher told, once (a 503/429/409 before this, or a retry of this key,
  // never alerts; G1-5 review D3). A name alone is hidden quietly.
  if (hidden) {
    if (hasPersonalDetail(sent.message)) await d.store.recordSafetyEvent(student.id, "personal", iso(d.now()));
    d.log({ event: "turn-private-hidden", cardId: card.id });
  }

  // The server's own copy of the turns: removed or expired text is left out.
  const cutoff = expiredAt(now);
  const history: Turn[] = (await d.store.conversationTurns(student.id, conversation.id))
    .filter((t) => t.text !== null && t.createdAt >= cutoff)
    .map((t) => ({ role: t.role, text: t.text! }));
  // Card wording that was deleted or is past 30 days never reaches a provider.
  const wordingFresh = card.textRemovedAt === null && card.createdAt >= cutoff;
  const prompt = buildPrompt({ ...card, wording: wordingFresh ? card.wording : null }, packet, history, b.message);

  const started = Date.now();
  const call = d.provider
    .reply({ prompt, packet, sentenceIds: card.fields.sentenceIds, jobTemplate: card.fields.jobTemplate, question: b.message })
    .catch((): ProviderResult => ({ kind: "error" }));
  let timer: ReturnType<typeof setTimeout> | undefined;
  const raced = await Promise.race([call, new Promise<typeof TIMEOUT>((ok) => { timer = setTimeout(() => ok(TIMEOUT), providerDeadlineMs()); })]);
  clearTimeout(timer);

  if (raced === TIMEOUT) {
    // Outcome unknown: keep the reservation, never call the provider again for
    // this key. A late reply may still finish it while it stays unknown.
    await d.store.completeAction({
      studentId: student.id, actionId: action.id, from: ["pending"], to: "unknown",
      outcome: { httpStatus: 202, state: "unavailable", reason: "unknown" }, costCents: null,
      learnerText: null, buddyTurnId: "", learnerTurnId: "", buddyText: null, now: iso(d.now()),
    });
    void call.then((late) => finish(student, action, card, packet, b, late, ["unknown"], started, mode, notice)).catch(() => undefined);
    log(d, action, packet, "unknown", started, null, mode);
    return unavailable("timeout", { actionId: action.id, retryWithSameKey: true });
  }
  return finish(student, action, card, packet, b, raced, ["pending"], started, mode, notice);
}

async function finish(
  student: Student, action: ActionRow, card: CardRow, packet: Packet, b: TurnBodyT,
  result: ProviderResult, from: ActionState[], started: number, mode: "live" | "simulation", notice?: "private_hidden",
): Promise<Result> {
  const d = getBuddyDeps();
  const complete = (to: ActionState, outcome: ActionOutcome, cost: number | null, buddyText: string | null) =>
    d.store.completeAction({
      studentId: student.id, actionId: action.id, from, to, outcome, costCents: cost,
      learnerText: to === "done" ? b.message : null, buddyText,
      learnerTurnId: d.newId(), buddyTurnId: d.newId(), now: iso(d.now()),
    });

  const model = result.kind === "ok" ? result.model : d.provider.name;
  // Spend is booked whenever the provider reported usage, even on a failure
  // (an `incomplete` reply still used tokens): no spend goes unlogged.
  const usage: Usage | undefined = result.usage;
  const booked = usage ? capCents(usage.costMicroUsd) : result.kind === "ok" ? result.costCents : 0;
  const cost = { model, ...(usage ? { usage } : {}) };

  if (result.kind !== "ok" || result.text.trim().length === 0) {
    const reason = result.kind === "ok" ? "malformed"
      : result.kind === "rate_limited" && result.spendLimit ? "spend_limit" : result.kind;
    const outcome: ActionOutcome = { httpStatus: 503, state: "unavailable", reason, mode, ...cost };
    const ok = await complete("failed", outcome, booked, null);
    log(d, action, packet, ok.ok ? `failed:${reason}` : "superseded", started, booked, mode, model, usage);
    return ok.ok ? unavailable(reason, { actionId: action.id }) : unavailable("superseded", { actionId: action.id });
  }

  // Output moderation before anything is shown or stored. Fails closed.
  let verdict;
  try {
    verdict = await d.moderator.checkOutput(result.text);
  } catch (e) {
    if (!(e instanceof ModerationUnavailable)) throw e;
    const outcome: ActionOutcome = { httpStatus: 503, state: "unavailable", reason: "moderation_unavailable", mode, ...cost };
    const ok = await complete("failed", outcome, booked, null);
    log(d, action, packet, "failed:moderation_unavailable", started, booked, mode, model, usage);
    return unavailable(ok.ok ? "moderation_unavailable" : "superseded", { actionId: action.id });
  }
  if (!verdict.ok) {
    const outcome: ActionOutcome = { httpStatus: 200, state: "refused", category: verdict.category, mode, ...cost };
    const ok = await complete("refused", outcome, booked, null);
    log(d, action, packet, `refused:${verdict.category}`, started, booked, mode, model, usage);
    return ok.ok ? present(action, outcome, null, false) : unavailable("superseded", { actionId: action.id });
  }

  const outcome: ActionOutcome = { httpStatus: 200, state: "done", mode, ...cost, ...(notice ? { notice } : {}) };
  const ok = await complete("done", outcome, booked, result.text);
  if (!ok.ok) {
    log(d, action, packet, "superseded", started, booked, mode, model, usage);
    return unavailable("superseded", { actionId: action.id });
  }
  log(d, action, packet, "done", started, booked, mode, model, usage);
  const turns = await d.store.getTurns(student.id, [ok.learnerTurnId!, ok.buddyTurnId!]);
  return present(action, { ...outcome, learnerTurnId: ok.learnerTurnId, buddyTurnId: ok.buddyTurnId, headTurnId: ok.headTurnId ?? undefined }, turns, false);
}

function log(d: BuddyDeps, a: ActionRow, p: Packet, status: string, started: number, costCents: number | null,
  mode: string = buddyMode() === "live" ? "live" : "simulation", model: string = d.provider.name ?? SIM_MODEL, usage?: Usage) {
  d.log({
    event: "turn", actionId: a.id, conversationId: a.conversationId, cardId: a.cardId,
    templateVersion: a.templateVersion, packetVersion: `${p.id}@${p.version}`, model,
    mode, latencyMs: Date.now() - started, status, costCents,
    ...(usage ? { inputTokens: usage.inputTokens, outputTokens: usage.outputTokens, reasoningTokens: usage.reasoningTokens, costMicroUsd: usage.costMicroUsd } : {}),
  });
}

/** The response for a saved outcome: the same for the first answer and every
 *  replay, bound to the ORIGINAL action and turn ids. */
function present(a: ActionRow, o: ActionOutcome, turns: TurnRow[] | null, replay: boolean): Result {
  if (o.state === "done") {
    const learner = turns?.find((t) => t.id === o.learnerTurnId);
    const buddy = turns?.find((t) => t.id === o.buddyTurnId);
    return r(200, {
      state: "done", actionId: a.id, conversationId: a.conversationId, mode: o.mode ?? "simulation", model: o.model,
      /** A simulation never completes a child's step (contract §4, ⟲R2);
       *  only a live reply can (8.2). */
      countsForCompletion: o.mode === "live",
      learnerTurn: { id: learner?.id, text: learner?.text ?? null, seq: learner?.seq },
      buddyTurn: { id: buddy?.id, text: buddy?.text ?? null, seq: buddy?.seq },
      headTurnId: o.headTurnId, replay,
      /** The child's private details were hidden before anything kept or sent them. */
      ...(o.notice ? { notice: o.notice } : {}),
    });
  }
  if (o.state === "refused") {
    return r(200, { state: "refused", actionId: a.id, category: o.category, message: CHILD_COPY.outputRefused, replay });
  }
  return r(o.httpStatus === 202 ? 503 : o.httpStatus, {
    state: "unavailable", actionId: a.id, reason: o.reason, message: CHILD_COPY.unavailable, replay,
  });
}

/** A changed request on a used key never gets an answer (⟲R4), but its text
 *  is still screened: a child in distress gets the help path, not a bare 409
 *  (review #13). No reservation, provider call or storage either way. */
async function conflict(student: Student, a: ActionRow, b: TurnBodyT, raw: string): Promise<Result> {
  const d = getBuddyDeps();
  try {
    const v = await d.moderator.checkInput(raw, { kind: "wording" });
    if (!v.ok && v.category !== "personal") {
      await d.store.recordSafetyEvent(student.id, v.category, iso(d.now()));
      d.log({ event: "turn-blocked", category: v.category, on: "conflicting-key" });
      return blocked(v.category, v.disclosure);
    }
  } catch (e) {
    if (!(e instanceof ModerationUnavailable)) throw e;
  }
  return r(409, { code: "IDEMPOTENCY_CONFLICT", actionId: a.id });
}

async function replay(student: Student, a: ActionRow, b: TurnBodyT, digest: string, raw: string): Promise<Result> {
  const d = getBuddyDeps();
  const now = d.now();
  const sameTarget = a.requestedNew ? b.conversationId === "new" : b.conversationId === a.conversationId;
  if (!sameTarget || b.cardVersionId !== a.cardId || b.expectedHistoryHead !== a.expectedHead) {
    return conflict(student, a, b, raw);
  }
  // Deleted or 30-day-expired text: only a non-content marker is left; no
  // replay of text and no new call (⟲R4 retention).
  if (a.messageDigest === null || a.textRemovedAt || a.createdAt < expiredAt(now)) {
    return r(409, { code: "ACTION_EXPIRED", actionId: a.id });
  }
  if (a.messageDigest !== digest) return conflict(student, a, b, raw);
  if (a.state === "pending" || a.state === "unknown") {
    const before = new Date(now.getTime() - ABANDON_AFTER_MS).toISOString();
    const abandoned: ActionOutcome = { httpStatus: 503, state: "abandoned", reason: "abandoned" };
    if (a.createdAt < before && await d.store.abandonAction(student.id, a.id, before, abandoned, iso(now))) {
      return present(a, abandoned, null, true);
    }
    return r(202, { code: "ACTION_PENDING", actionId: a.id });
  }
  const o = a.outcome!;
  if (o.state === "done") {
    const turns = await d.store.getTurns(student.id, [o.learnerTurnId!, o.buddyTurnId!]);
    if (turns.length < 2 || turns.some((t) => t.text === null || t.createdAt < expiredAt(now))) {
      return r(409, { code: "ACTION_EXPIRED", actionId: a.id });
    }
    return present(a, o, turns, true);
  }
  return present(a, o, null, true);
}

// ── card ────────────────────────────────────────────────────────────────
export async function handleSaveCard(student: Student, raw: unknown): Promise<Result> {
  const gate = modeGate();
  if (gate) return gate;
  const parsed = CardBody.safeParse(raw);
  if (!parsed.success) return r(400, { code: "INVALID_REQUEST", fields: parsed.error.issues.map((i) => i.path.join(".")) });
  const b = parsed.data;
  const d = getBuddyDeps();
  if (!CHILD_PACKETS.includes(`${b.fields.packetId}@${b.fields.packetVersion}`)) return r(400, { code: "UNKNOWN_PACKET" });
  const packet = getPacket(b.fields.packetId, b.fields.packetVersion)!;
  const known = new Set(packet.sentences.map((s) => s.id));
  if (b.fields.sentenceIds.some((id) => !known.has(id))) return r(400, { code: "UNKNOWN_SENTENCE" });
  const job = b.wording.job && b.wording.job.length > 0 ? b.wording.job : null;
  const rawTexts = [job, ...Object.values(b.wording.rules)].filter((t): t is string => !!t);
  // A child in trouble first, on the raw words (as for a turn).
  const safe = await rawSafety(d, student, rawTexts, "wording-blocked");
  if (safe) return safe;
  // Private details in the card's wording are hidden, not refused (as for a
  // turn): the card is saved with the redacted words and the teacher is told.
  const wording = {
    job: job === null ? null : redactForBuddy(job),
    rules: Object.fromEntries(Object.entries(b.wording.rules).map(([k, v]) => [k, redactForBuddy(v)])) as typeof b.wording.rules,
  };
  const hidden = wording.job !== job || Object.entries(wording.rules).some(([k, v]) => v !== b.wording.rules[k as keyof typeof b.wording.rules]);
  const mod = await moderateWording(d, student, rawTexts);
  if (mod) return mod;
  const fields = { ...b.fields, criteria: [...new Set(b.fields.criteria)], sentenceIds: [...new Set(b.fields.sentenceIds)] };
  const res = await d.store.saveCard({
    studentId: student.id, id: b.id, basedOn: b.basedOn, baseGeneration: b.baseGeneration,
    fingerprint: cardFingerprint({ fields, wording }), fields, wording, now: iso(d.now()),
  });
  if (res.status === "based_on_missing") return r(404, { code: "BASED_ON_NOT_FOUND" });
  // A generation the server never issued cannot be judged stale (review #4).
  if (res.status === "bad_generation") return r(409, { code: "BAD_GENERATION" });
  if (res.status === "id_in_use" || !("card" in res)) return r(409, { code: "ID_IN_USE" });
  // Newly saved: only now is a hidden detail recorded and the teacher told,
  // once (D3; NEW-3: an "existing" or "unchanged" save of the same card never
  // alerts again).
  if (hidden && res.status === "saved") {
    if (rawTexts.some(hasPersonalDetail)) await d.store.recordSafetyEvent(student.id, "personal", iso(d.now()));
    d.log({ event: "wording-private-hidden" });
  }
  return r(res.status === "saved" ? 201 : 200, {
    ...(hidden ? { notice: "private_hidden" } : {}),
    status: res.status, textRemoved: res.textRemoved, generation: res.generation, card: presentCard(res.card, d.now()),
  });
}

/** A child in trouble, on the RAW card or fact text (in memory, nothing sent),
 *  before any private detail is hidden: the same stop as before. */
async function rawSafety(d: BuddyDeps, student: Student, texts: string[], event: string): Promise<Result | null> {
  for (const t of texts) {
    const v = rawSafetyVerdict(t, "wording");
    if (v) {
      await d.store.recordSafetyEvent(student.id, v.category, iso(d.now()));
      d.log({ event, category: v.category });
      return blocked(v.category, v.disclosure);
    }
  }
  return null;
}

/** Moderation of the RAW card or fact text (the vendor needs the real words): a "personal" verdict is
 *  not a block (the details are hidden, which is the answer to them). */
async function moderateWording(d: BuddyDeps, student: Student, texts: string[]): Promise<Result | null> {
  try {
    for (const t of texts) {
      const v = await d.moderator.checkInput(t, { kind: "wording" });
      if (!v.ok && v.category !== "personal") {
        await d.store.recordSafetyEvent(student.id, v.category, iso(d.now()));
        d.log({ event: "wording-blocked", category: v.category });
        return blocked(v.category, v.disclosure);
      }
    }
  } catch (e) {
    if (e instanceof ModerationUnavailable) return unavailable("moderation_unavailable");
    throw e;
  }
  return null;
}

// ── facts ───────────────────────────────────────────────────────────────
export async function handleFacts(student: Student, raw: unknown): Promise<Result> {
  const gate = modeGate();
  if (gate) return gate;
  const parsed = FactsBody.safeParse(raw);
  if (!parsed.success) return r(400, { code: "INVALID_REQUEST", fields: parsed.error.issues.map((i) => i.path.join(".")) });
  const d = getBuddyDeps();
  const now = d.now();
  if (parsed.data.baseGeneration > await d.store.generation(student.id)) return r(409, { code: "BAD_GENERATION" });
  let factsHidden = false;
  // facts whose hidden detail the teacher is told about, once they are saved
  const flaggedFacts: string[] = [];
  const prepared: { f: FactBodyT; data: Record<string, unknown>; text: Record<string, unknown> | null; conversationId: string | null; dropped: boolean }[] = [];
  for (const f of parsed.data.facts) {
    const card = await d.store.getCard(student.id, f.cardVersionId);
    if (!card) return r(404, { code: "CARD_NOT_FOUND", factId: f.id });
    const convId = "conversationId" in f && f.conversationId ? f.conversationId : null;
    let conv: ConversationRow | null = null;
    if (convId) {
      conv = await d.store.getConversation(student.id, convId);
      if (!conv) return r(404, { code: "CONVERSATION_NOT_FOUND", factId: f.id });
      if (conv.cardId !== card.id) return r(409, { code: "CARD_MISMATCH", factId: f.id });
    }
    let data: Record<string, unknown> = { ...f.data };
    let text: Record<string, unknown> | null = f.text ? { ...f.text } : null;
    let dropped = false;
    if (f.kind === "check") {
      // P16: evidence may only cite sentences that exist in the packet this
      // conversation actually used; the claim must be in the actual reply.
      const packet = getPacket(conv!.packetId, conv!.packetVersion);
      const ids = new Set(packet?.sentences.map((s) => s.id) ?? []);
      if (f.data.sentenceIds.some((id) => !ids.has(id))) return r(400, { code: "UNKNOWN_SENTENCE", factId: f.id });
      const turn = (await d.store.getTurns(student.id, [f.data.turnId]))[0];
      if (!turn || turn.conversationId !== conv!.id || turn.role !== "buddy") return r(400, { code: "UNKNOWN_TURN", factId: f.id });
      // The quoted reply's text is gone or expired: it is never compared
      // against (that would leak it) and the quote is stored without text.
      const replyGone = turn.text === null || turn.createdAt < expiredAt(now);
      if (replyGone) { text = null; dropped = true; }
      else if (!turn.text!.includes(f.text.claim)) return r(400, { code: "CLAIM_NOT_IN_REPLY", factId: f.id });
      // A live check is always submitted for teacher review, never auto-accepted.
      data = { ...data, review: "teacher", status: "submitted" };
    }
    // 8.4a (migration 024): an L2 judgment / L3 marking is about ONE buddy
    // reply in this conversation, and points at its sentences by position.
    if (f.kind === "judgment" || f.kind === "marking") {
      const turn = (await d.store.getTurns(student.id, [f.data.turnId]))[0];
      if (!turn || turn.conversationId !== conv!.id || turn.role !== "buddy") return r(400, { code: "UNKNOWN_TURN", factId: f.id });
      // an expired or removed reply cannot be counted against (that would
      // leak its length); positions are then kept as they were sent
      const sentences = turn.text === null || turn.createdAt < expiredAt(now) ? null : replySentences(turn.text);
      if (f.kind === "judgment") {
        // exactly the checks saved on this card, each once
        const cardCriteria = new Set(((card.fields as { criteria?: string[] }).criteria ?? []));
        const judged = f.data.criteria.map((c) => c.criterionId);
        if (new Set(judged).size !== judged.length || judged.length !== cardCriteria.size || judged.some((c) => !cardCriteria.has(c))) {
          return r(400, { code: "CRITERIA_NOT_ON_CARD", factId: f.id });
        }
        // "met" quotes the sentence that shows it; nothing else quotes
        const quoteBad = f.data.criteria.some((c) => (c.verdict === "met") !== (c.quote !== null) || (c.quote !== null && sentences !== null && c.quote >= sentences.length));
        if (quoteBad) return r(400, { code: "BAD_QUOTE", factId: f.id });
      } else {
        // every sentence marked exactly once (a refusal has no turn, so it is
        // never a marking: the action itself records it)
        const idx = f.data.marks.map((m) => m.index);
        const complete = new Set(idx).size === idx.length && (sentences === null || (idx.length === sentences.length && idx.every((i) => i < sentences.length)));
        if (!complete) return r(400, { code: "MARKS_INCOMPLETE", factId: f.id });
      }
    }
    // L7: a timeout, rate limit, refusal or error is an operational record,
    // never a judged result (Codex M). It keeps no rule outcomes and no spans.
    if (f.kind === "test-run" && f.data.operationalStatus !== "ok" && (f.data.results.length > 0 || f.text !== null)) {
      return r(400, { code: "OPERATIONAL_FAILURE_UNJUDGED", factId: f.id });
    }
    if (f.kind === "test-run" && f.text) {
      const turns = await d.store.conversationTurns(student.id, conv!.id);
      const present = turns.filter((t) => t.text !== null && t.createdAt >= expiredAt(now)).map((t) => t.text!);
      const someRemoved = present.length < turns.length;
      const unmatched = Object.values(f.text.spans).some((span) => !present.some((t) => t.includes(span)));
      if (unmatched && !someRemoved) return r(400, { code: "SPAN_NOT_IN_CONVERSATION", factId: f.id });
      if (unmatched) { text = null; dropped = true; } // it may quote a deleted reply: keep the result, drop the words
    }
    // The fact's own free text: private details hidden (kept redacted), the
    // rest moderated as before.
    const field = f.kind === "note" ? "text" : f.kind === "observation" ? "note" : f.kind === "check" ? "reason" : null;
    const free = field && text ? text[field] : undefined;
    if (typeof free === "string" && free) {
      // a child in trouble first, on the raw words; then the details are hidden
      const trouble = await rawSafety(d, student, [free], "wording-blocked");
      if (trouble) return { ...trouble, body: { ...trouble.body, factId: f.id } };
      const safe = redactForBuddy(free);
      if (safe !== free) {
        text = { ...text, [field!]: safe };
        factsHidden = true;
        if (hasPersonalDetail(free)) flaggedFacts.push(f.id);
      }
      const mod = await moderateWording(d, student, [free]);
      if (mod) return { ...mod, body: { ...mod.body, factId: f.id } };
    }
    prepared.push({ f, data, text, conversationId: convId, dropped });
  }
  const out = [];
  for (const p of prepared) {
    const res = await d.store.insertFact({
      studentId: student.id, id: p.f.id, kind: p.f.kind, cardId: p.f.cardVersionId, conversationId: p.conversationId,
      data: p.data, text: p.text, baseGeneration: parsed.data.baseGeneration, now: iso(now), textDropped: p.dropped,
    });
    out.push({ id: p.f.id, status: res.status, textRemoved: "textRemoved" in res ? res.textRemoved : false });
  }
  // Newly inserted: only now is each hidden detail recorded and the teacher
  // told, once (D3; NEW-3: a retried fact comes back "existing" and never
  // alerts again).
  const inserted = new Set(out.filter((o) => o.status === "inserted").map((o) => o.id));
  for (const id of flaggedFacts.filter((f) => inserted.has(f))) {
    await d.store.recordSafetyEvent(student.id, "personal", iso(now));
    d.log({ event: "fact-private-hidden", factId: id });
  }
  return r(200, { ...(factsHidden ? { notice: "private_hidden" } : {}), generation: await d.store.generation(student.id), facts: out });
}

// ── retention (D4) ──────────────────────────────────────────────────────
/** Tombstone all child text older than 30 days. A scheduled job must call
 *  this daily BEFORE any live child use (8.2 blocker, review #5): it is not
 *  run from a child's request. Reads never serve expired text regardless. */
export async function expireBuddyText(): Promise<{ owners: number }> {
  const d = getBuddyDeps();
  const now = d.now();
  const res = await d.store.expireText(expiredAt(now), iso(now));
  d.log({ event: "retention-sweep", owners: res.owners });
  return res;
}

// ── state (the client's mirror source) ──────────────────────────────────
export async function handleState(student: Student): Promise<Result> {
  const gate = modeGate();
  if (gate) return gate;
  const d = getBuddyDeps();
  const now = d.now();
  const s = await d.store.snapshot(student.id);
  const cutoff = expiredAt(now);
  const gone = (createdAt: string, removed: string | null) => removed !== null || createdAt < cutoff;
  return r(200, {
    generation: s.generation,
    cards: s.cards.map((c) => presentCard(c, now)),
    conversations: s.conversations.map((c) => ({
      id: c.id, cardId: c.cardId, packet: `${c.packetId}@${c.packetVersion}`, templateVersion: c.templateVersion,
      mode: c.mode, purpose: c.purpose, headTurnId: c.headTurnId,
      turns: s.turns.filter((t) => t.conversationId === c.id).map((t) => ({
        id: t.id, actionId: t.actionId, seq: t.seq, role: t.role,
        text: gone(t.createdAt, t.textRemovedAt) ? null : t.text, textRemoved: gone(t.createdAt, t.textRemovedAt),
      })),
    })),
    actions: s.actions.map((a) => ({ id: a.id, conversationId: a.conversationId, state: a.state, outcome: a.outcome })),
    facts: s.facts.map((f) => {
      // D9: the child sees the teacher's mark as a plain status, never points
      const rv = s.reviews.find((x) => x.factId === f.id);
      return { ...presentFact(f, cutoff), review: rv ? { mark: rv.mark, at: rv.updatedAt } : null };
    }),
  });
}

function presentCard(c: CardRow, now: Date) {
  const removed = c.textRemovedAt !== null || c.createdAt < expiredAt(now);
  return {
    // a fingerprint hashes the wording, so it is withheld with it (review #7)
    id: c.id, revision: c.revision, fingerprint: removed ? "removed" : c.fingerprint, basedOn: c.basedOn, fields: c.fields,
    wording: removed ? null : c.wording, textRemoved: removed, createdAt: c.createdAt,
  };
}
function presentFact(f: FactRow, cutoff: string) {
  const removed = f.textRemovedAt !== null || f.createdAt < cutoff;
  return {
    id: f.id, kind: f.kind, cardId: f.cardId, conversationId: f.conversationId, data: f.data,
    text: removed ? null : f.text, textRemoved: removed,
  };
}

// ── teacher review (D9, migration 024) ──────────────────────────────────
// The class teacher sees each SUBMITTED check and marks it "looks right" or
// "let's talk". No score, no AI. D4: only what assessing the check needs: the
// claim and the child's reason while they last, the verdict, the cited packet
// sentences (our text, kept after the child's text expires) and the mark.
const UUID = /^[0-9a-f-]{36}$/i;

export async function handleTeacherChecks(teacherId: string, classId: string): Promise<Result> {
  if (!UUID.test(classId)) return r(400, { code: "INVALID_REQUEST" });
  const d = getBuddyDeps();
  const rows = await d.store.classChecks(teacherId, classId);
  // Not the teacher's class: the same answer as "no such class".
  if (rows === null) return r(404, { code: "CLASS_NOT_FOUND" });
  const cutoff = expiredAt(d.now());
  const packets = new Map<string, Packet | null>();
  const checks = [];
  for (const row of rows) {
    const f = row.fact;
    const removed = f.textRemovedAt !== null || f.createdAt < cutoff;
    let packet: Packet | null = null;
    if (f.conversationId) {
      if (!packets.has(f.conversationId)) {
        const conv = await d.store.getConversation(f.studentId, f.conversationId);
        packets.set(f.conversationId, conv ? getPacket(conv.packetId, conv.packetVersion) ?? null : null);
      }
      packet = packets.get(f.conversationId)!;
    }
    const ids = (f.data.sentenceIds as string[] | undefined) ?? [];
    const text = removed ? null : (f.text as { claim?: string; reason?: string } | null);
    checks.push({
      factId: f.id, studentId: row.studentId, studentName: row.studentName, createdAt: f.createdAt,
      verdict: f.data.verdict, reasonId: f.data.reasonId ?? null,
      claim: text?.claim ?? null, reason: text?.reason ?? null, textRemoved: removed,
      evidence: ids.map((id) => ({ id, text: packet?.sentences.find((s) => s.id === id)?.text ?? null })),
      review: row.review ? { mark: row.review.mark, at: row.review.updatedAt } : null,
    });
  }
  return r(200, { checks });
}

export async function handleTeacherReview(teacherId: string, factId: string, raw: unknown): Promise<Result> {
  const parsed = ReviewBody.safeParse(raw);
  if (!parsed.success || !UUID.test(factId)) return r(400, { code: "INVALID_REQUEST" });
  const d = getBuddyDeps();
  const f = await d.store.getFactById(factId);
  // Not the teacher's LIVE student, or not a submitted check: the same 404
  // (a soft-deleted student's checks are off the room page, so not markable).
  if (!f || f.kind !== "check" || f.data.status !== "submitted" || !(await d.teacherOwnsStudent(teacherId, f.studentId, { liveOnly: true }))) {
    return r(404, { code: "CHECK_NOT_FOUND" });
  }
  const rv = await d.store.setReview({ factId, teacherId, mark: parsed.data.mark, now: iso(d.now()) });
  d.log({ event: "check-reviewed", mark: rv.mark });
  return r(200, { review: { mark: rv.mark, at: rv.updatedAt } });
}

// ── teacher deletion (D4) ───────────────────────────────────────────────
export async function handleTeacherDelete(teacherId: string, studentId: string, raw: unknown): Promise<Result> {
  const parsed = DeleteBody.safeParse(raw);
  if (!parsed.success) return r(400, { code: "INVALID_REQUEST" });
  if (!/^[0-9a-f-]{36}$/i.test(studentId)) return r(400, { code: "INVALID_REQUEST" });
  const d = getBuddyDeps();
  // Not the teacher's student: the same answer as "no such student".
  if (!(await d.teacherOwnsStudent(teacherId, studentId))) return r(404, { code: "STUDENT_NOT_FOUND" });
  const t = parsed.data.target;
  const res = await d.store.deleteText(studentId, { kind: t.kind, id: "id" in t ? t.id : null }, "teacher", iso(d.now()));
  if (!res.found) return r(404, { code: "TARGET_NOT_FOUND" });
  d.log({ event: "text-deleted", by: "teacher", targetKind: t.kind, generation: res.generation });
  return r(200, { generation: res.generation });
}
