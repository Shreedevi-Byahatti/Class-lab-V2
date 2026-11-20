/**
 * The read model. `resolveDoodleWorld` folds every lesson's ledger (in
 * lesson order) into one `DoodleWorld`. Items are validated one by one; a bad
 * item lands in `rejected`, never costs a lesson. Pure and DOM-free.
 */
import {
  ArtifactEventSchema, AuditRecordSchema, ChangeRecordSchema, DatasetVersionSchema, DoodleCardSchema, DoodleLedgerEnvelopeSchema,
  EvidenceCardSchema, GuestSessionSchema, MakerBriefSchema, ModelVersionSchema, ProgramRefSchema, TrialSchema, TrickyEventSchema, TrayCheckEventSchema, WorldPlanSchema,
} from "./schema";
import {
  emptyLedger, type ArtifactEvent, type ChangeRecord, type DatasetVersion, type DoodleCard, type DoodleLedger,
  type AuditRecord, type EvidenceCard, type GuestSession, type MakerBrief, type ModelVersion, type ProgramRef, type Trial, type TrialRole, type TrickyEvent, type TrickyStatus, type TrayCheckEvent, type WorldPlan,
} from "./types";

export type Rejected = { lessonId: string; path: string; reason: string };

/** One line on the Tricky List, as the child sees it. */
export type TrickyEntry = {
  id: string;            // the add event's id
  cardId: string;
  said: string | null;   // what the AI said when it got it wrong
  status: TrickyStatus;
  starred: boolean;
  addedLessonId: string;
  taskId?: string;
  /** whose AI got it wrong: Concy's ready-made one (Lesson 1) or the child's
   *  own. Derived from the trial's model, never stored. */
  owner: "concy" | "mine";
};

export type DoodleWorld = {
  ledgers: DoodleLedger[];                    // sanitized, in lesson order
  cards: Map<string, DoodleCard>;
  /** ∪ datasetVersions[*].cardIds — the permanent "not a new test" flag */
  everTrained: Set<string>;
  currentDataset: DatasetVersion | null;
  /** display numbering v1..vN is the array index + 1, assigned here */
  models: ModelVersion[];
  currentModel: ModelVersion | null;
  /** the ONLY grouping the UI may render */
  trialsByModel: Map<string, Trial[]>;
  triedCardIds: Set<string>;
  triedHashes: Set<string>;
  evidence: EvidenceCard[];
  changes: ChangeRecord[];
  audits: AuditRecord[];
  programs: ProgramRef[];
  guestSessions: GuestSession[];
  plan: WorldPlan | null;
  brief: MakerBrief | null;
  artifact: { state: "draft" | "ready"; alias: string | null; selectedEvidenceIds: string[] };
  /** live entries in the order they were added (removed ones are gone) */
  tricky: TrickyEntry[];
  /** every card the child made a Tricky decision about (added OR "not
   *  tricky"), kept even if the entry was later taken off: the decision
   *  happened. Gates read this. */
  trickyDecided: Set<string>;
  rejected: Rejected[];
};

/** Validate one ledger item by item. Unknown/corrupt items → rejected. */
export function sanitizeLedger(raw: unknown, fallbackLessonId: string, rejected: Rejected[]): DoodleLedger | null {
  const env = DoodleLedgerEnvelopeSchema.safeParse(raw);
  if (!env.success) {
    if (raw !== undefined && raw !== null) rejected.push({ lessonId: fallbackLessonId, path: "ledger", reason: env.error.issues[0]?.message ?? "invalid" });
    return null;
  }
  const e = env.data;
  const out = emptyLedger(e.lessonId);
  out.seq = e.seq;
  const keep = <T>(items: unknown[], schema: { safeParse: (x: unknown) => { success: boolean; data?: unknown; error?: { issues: { message: string }[] } } }, path: string, sink: T[]) => {
    items.forEach((it, i) => {
      const r = schema.safeParse(it);
      if (r.success) sink.push(r.data as T);
      else rejected.push({ lessonId: e.lessonId, path: `${path}[${i}]`, reason: r.error?.issues[0]?.message ?? "invalid" });
    });
  };
  keep<DoodleCard>(e.cards, DoodleCardSchema, "cards", out.cards);
  keep<DatasetVersion>(e.datasetVersions, DatasetVersionSchema, "datasetVersions", out.datasetVersions);
  keep<ModelVersion>(e.modelVersions, ModelVersionSchema, "modelVersions", out.modelVersions);
  keep<Trial>(e.trials, TrialSchema, "trials", out.trials);
  keep<EvidenceCard>(e.evidence, EvidenceCardSchema, "evidence", out.evidence);
  keep<ChangeRecord>(e.changes, ChangeRecordSchema, "changes", out.changes);
  keep<ProgramRef>(e.programs, ProgramRefSchema, "programs", out.programs);
  keep<GuestSession>(e.guestSessions, GuestSessionSchema, "guestSessions", out.guestSessions);
  keep<ArtifactEvent>(e.artifactEvents, ArtifactEventSchema, "artifactEvents", out.artifactEvents);
  keep<AuditRecord>(e.audits ?? [], AuditRecordSchema, "audits", out.audits);
  keep<TrickyEvent>(e.tricky ?? [], TrickyEventSchema, "tricky", out.tricky);
  keep<TrayCheckEvent>(e.trayChecks ?? [], TrayCheckEventSchema, "trayChecks", out.trayChecks);
  if (e.plan !== undefined) {
    const p = WorldPlanSchema.safeParse(e.plan);
    if (p.success) out.plan = p.data; else rejected.push({ lessonId: e.lessonId, path: "plan", reason: p.error.issues[0]?.message ?? "invalid" });
  }
  if (e.brief !== undefined) {
    const p = MakerBriefSchema.safeParse(e.brief);
    if (p.success) out.brief = p.data; else rejected.push({ lessonId: e.lessonId, path: "brief", reason: p.error.issues[0]?.message ?? "invalid" });
  }
  return out;
}

/**
 * @param rows   lessonId → the row's `extra` blob (or the ledger itself)
 * @param order  lesson ids in module order; ledgers for ids not in `order`
 *               sort after the known ones, by id.
 */
export function resolveDoodleWorld(rows: Record<string, unknown>, order: string[]): DoodleWorld {
  const rejected: Rejected[] = [];
  const ledgers: DoodleLedger[] = [];
  for (const [lessonId, blob] of Object.entries(rows)) {
    const raw = blob && typeof blob === "object" && "doodle" in (blob as Record<string, unknown>)
      ? (blob as Record<string, unknown>).doodle
      : blob;
    const l = sanitizeLedger(raw, lessonId, rejected);
    if (l) ledgers.push(l);
  }
  const rank = (id: string) => { const i = order.indexOf(id); return i < 0 ? order.length : i; };
  ledgers.sort((a, b) => rank(a.lessonId) - rank(b.lessonId) || a.lessonId.localeCompare(b.lessonId));

  const cards = new Map<string, DoodleCard>();
  const everTrained = new Set<string>();
  const models: ModelVersion[] = [];
  const datasets: DatasetVersion[] = [];
  const trialsByModel = new Map<string, Trial[]>();
  const triedCardIds = new Set<string>();
  const triedHashes = new Set<string>();
  const evidence: EvidenceCard[] = [];
  const changes: ChangeRecord[] = [];
  const audits: AuditRecord[] = [];
  const programs: ProgramRef[] = [];
  const guestSessions: GuestSession[] = [];
  let plan: WorldPlan | null = null;
  let brief: MakerBrief | null = null;
  const artifact = { state: "draft" as "draft" | "ready", alias: null as string | null, selectedEvidenceIds: [] as string[] };

  for (const l of ledgers) {
    for (const c of l.cards) cards.set(c.id, c);
    for (const d of l.datasetVersions) { datasets.push(d); for (const id of d.cardIds) everTrained.add(id); }
    for (const m of l.modelVersions) models.push(m);
    for (const t of l.trials) {
      const arr = trialsByModel.get(t.modelId) ?? [];
      arr.push(t); trialsByModel.set(t.modelId, arr);
      if (t.cardId) triedCardIds.add(t.cardId);
      if (t.inputHash) triedHashes.add(t.inputHash);
    }
    for (const e of l.evidence) {
      // single-model refine: every cited trial must share one modelId
      const modelIds = new Set(e.trialIds.map((id) => findTrial(ledgers, id)?.modelId ?? "?"));
      if (e.kind === "mismatch" && (modelIds.size !== 1 || modelIds.has("?"))) {
        rejected.push({ lessonId: l.lessonId, path: `evidence:${e.id}`, reason: "trials_span_models_or_missing" });
        continue;
      }
      evidence.push(e);
    }
    changes.push(...l.changes);
    audits.push(...l.audits);
    programs.push(...l.programs);
    guestSessions.push(...l.guestSessions);
    if (l.plan && (!plan || l.plan.at >= plan.at)) plan = l.plan;
    if (l.brief && (!brief || l.brief.at >= brief.at)) brief = l.brief;
    for (const ev of l.artifactEvents) {
      if (ev.kind === "state") artifact.state = ev.state;
      else if (ev.kind === "alias") artifact.alias = ev.alias;
      else artifact.selectedEvidenceIds = ev.evidenceIds;
    }
  }

  const folded = foldTricky(ledgers.flatMap((l) => l.tricky));
  const trickyDecided = folded.trickyDecided;
  // owner: the model behind the trial that put this card on the list
  const sourceOf = new Map(models.map((m) => [m.id, m.source]));
  const modelOfCard = new Map<string, string>();
  for (const ts of trialsByModel.values()) for (const t of ts) if (t.cardId) modelOfCard.set(t.cardId, t.modelId);
  const tricky = folded.tricky.map((e) => ({ ...e, owner: sourceOf.get(modelOfCard.get(e.cardId) ?? "") === "prepared" ? "concy" as const : "mine" as const }));

  return {
    ledgers, cards, everTrained,
    currentDataset: datasets[datasets.length - 1] ?? null,
    models, currentModel: models[models.length - 1] ?? null,
    trialsByModel, triedCardIds, triedHashes,
    evidence, changes, audits, programs, guestSessions, plan, brief, artifact, tricky, trickyDecided, rejected,
  };
}

/** Apply Tricky events in time order (id breaks ties). An event naming an
 *  entry that does not exist (yet, or any more) is ignored, not an error. */
export function foldTricky(events: TrickyEvent[]): { tricky: TrickyEntry[]; trickyDecided: Set<string> } {
  const sorted = [...events].sort((a, b) => a.at - b.at || a.id.localeCompare(b.id));
  const live = new Map<string, TrickyEntry>();
  const decided = new Set<string>();
  for (const ev of sorted) {
    if (ev.kind === "add") {
      decided.add(ev.cardId);
      if ([...live.values()].some((x) => x.cardId === ev.cardId)) continue;
      live.set(ev.id, { id: ev.id, cardId: ev.cardId, said: ev.said, status: ev.status, starred: false, addedLessonId: ev.lessonId, owner: "mine", ...(ev.taskId ? { taskId: ev.taskId } : {}) });
    } else if (ev.kind === "dismiss") {
      decided.add(ev.cardId);
    } else {
      const e = live.get(ev.entryId);
      if (!e) continue;
      if (ev.kind === "status") e.status = ev.status;
      else if (ev.kind === "star") e.starred = ev.starred;
      else live.delete(ev.entryId);
    }
  }
  return { tricky: [...live.values()], trickyDecided: decided };
}

/** What the Tricky reducers need from the folded world (the list spans
 *  lessons; one ledger cannot see it). */
export function trickyView(world: Pick<DoodleWorld, "tricky" | "trickyDecided">) {
  return { active: world.tricky.length, decided: world.trickyDecided, entryIds: new Set(world.tricky.map((e) => e.id)) };
}

function findTrial(ledgers: DoodleLedger[], id: string): Trial | undefined {
  for (const l of ledgers) { const t = l.trials.find((x) => x.id === id); if (t) return t; }
  return undefined;
}

/** Display number of a model in this world ("Picture Learner v2"). */
export function modelNumber(world: DoodleWorld, modelId: string): number {
  return world.models.findIndex((m) => m.id === modelId) + 1;
}

/** Role of a trial ABOUT TO RUN — stored on the trial, never recomputed. */
export function roleForNewTrial(world: DoodleWorld, card: DoodleCard | null, classOrder: string[], inputHash?: string): TrialRole {
  if (!card) return "guest";
  if (card.source === "teacher-guest" || card.source === "family-guest") return "guest";
  if (card.intendedClassId === null || !classOrder.includes(card.intendedClassId)) return "outside-group";
  if (card.drawnAs === "practice") return "practice";
  if (world.triedCardIds.has(card.id) || (inputHash && world.triedHashes.has(inputHash))) return "tried-before";
  if (world.everTrained.has(card.id)) return "tried-before";
  return "new-test";
}

/** "Matched m of n checked drawings in this set" — supported trials of ONE
 *  model only; outside/guest/unclear/no-result never enter the count. */
export function supportedMatchCount(world: DoodleWorld, modelId: string): { matched: number; checked: number } {
  const ts = world.trialsByModel.get(modelId) ?? [];
  let matched = 0, checked = 0;
  for (const t of ts) {
    if (t.role === "outside-group" || t.role === "guest") continue;
    if (t.judgment === "unclear" || t.judgment === "no-result") continue;
    checked++;
    if (t.judgment === "matches") matched++;
  }
  return { matched, checked };
}
