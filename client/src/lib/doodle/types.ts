/**
 * "My Doodle Worlds" — the child's cumulative artifact across the ten
 * `doodle-l*` lessons (module `teach-the-machine`, Grades 1–2).
 *
 * Shape law: every lesson row keeps an APPEND-ONLY LEDGER of facts (cards
 * drawn here, dataset versions minted here, trials run here, …). Facts may
 * reference ids from earlier lessons but never rewrite them. One read model,
 * `DoodleWorld` (fold.ts), folds every ledger in lesson order. So:
 *   - "this card was once in training" = ∪ datasetVersions[*].cardIds, over
 *     every ledger — permanent by construction, stored in no mutable field;
 *   - results are grouped by modelId and NOTHING else — two versions never
 *     share a score;
 *   - a merge of two copies of the same ledger is a union by id, which is
 *     what the store's server⇄local hydrate needs anyway.
 *
 * Nothing here is a claim about the child: no accuracy, no percentage, no
 * mastery. Those are derived (or refused) elsewhere.
 */

export type WorldId = "ocean" | "space" | "garden" | "castle" | "jungle" | "snow";
export type ActionId =
  | "fish-swim" | "bubbles-rise"
  | "rocket-launch" | "stars-twinkle"
  | "flower-bloom" | "butterfly-flutter"
  | "flag-wave" | "door-open"
  | "monkey-swing" | "leaves-rustle"
  | "snow-fall" | "snowman-wave";

export type CardSource = "child" | "teacher-guest" | "family-guest" | "prepared";
/** Intent AT CREATION — never edited. Where the card ends up (training or
 *  not) is a dataset-version fact, not a card field. */
export type DrawnAs = "train" | "test" | "outside" | "composite" | "practice";

export type DoodleCard = {
  id: string;                       // `${lessonId}:c${seq}.<ms36>.<nonce>` (legacy: no suffix)
  lessonId: string;
  createdAt: number;
  source: CardSource;
  drawnAs: DrawnAs;
  /** null for outside-group / composite / unlabelled guest drawings */
  intendedClassId: string | null;
  /** 1368 chars; absent for prepared (pack) cards and unpermitted guest cards */
  b64?: string;
  /** prepared cards resolve through lib/trainer/packs.ts */
  pack?: { id: string; cardId: string };
  /** guest card whose bytes were NOT kept */
  ephemeral?: true;
  /** the child took it out of a tray BEFORE it was ever trained on (own
   *  lesson only; a trained card leaves training via a new dataset version) */
  retiredAt?: number;
};

export type DatasetReason = "first-teach" | "add-examples" | "relabel" | "remove-card" | "move-test-to-train" | "prepared";

export type DatasetVersion = {
  id: string;                       // `${lessonId}:d${seq}.<ms36>.<nonce>` (legacy: no suffix)
  lessonId: string;
  createdAt: number;
  /** the FULL frozen training set — truth needs no replay */
  cardIds: string[];
  /** which class each card is taught AS (a relabel is a new version) */
  labels: Record<string, string>;   // cardId → classId
  basedOn: string | null;
  reason: DatasetReason;
  classOrder: string[];
};

export type ModelVersion = {
  id: string;                       // `${lessonId}:m${seq}.<ms36>.<nonce>` (legacy: no suffix)
  lessonId: string;
  createdAt: number;
  datasetId: string;
  k: number;
  classOrder: string[];
  source: "child" | "prepared";
};

export type Judgment = "matches" | "not-what-i-drew" | "neither" | "unclear" | "no-result";
export type TrialRole = "new-test" | "tried-before" | "outside-group" | "practice" | "guest";

export type Trial = {
  id: string;                       // `${lessonId}:t${seq}.<ms36>.<nonce>` (legacy: no suffix)
  lessonId: string;
  at: number;
  /** trials are NEVER grouped across modelIds */
  modelId: string;
  /** null only for an unpermitted guest drawing */
  cardId: string | null;
  inputHash?: string;
  /** what the child SAID it would say, before Guess (demo mode); null = not sure */
  predicted?: string | null;
  /** classId returned; null = no result (blank pad / engine null) */
  returned: string | null;
  judgment: Judgment;
  /** what the child SAID they meant when correcting ("not what I drew → ⚪") */
  corrected?: string | null;
  /** computed AT TRIAL TIME, stored — never recomputed */
  role: TrialRole;
  guestSessionId?: string;
  taskId?: string;
};

export type EvidenceCard = {
  id: string;                       // `${lessonId}:e${seq}.<ms36>.<nonce>` (legacy: no suffix)
  lessonId: string;
  at: number;
  taskId: string;
  kind: "mismatch" | "no-mismatch-found";
  /** all MUST share one modelId (the fold drops the card otherwise) */
  trialIds: string[];
  noticed?: string;                 // ≤ 80 chars, the child's words (scribed)
  nextTry?: string;
};

export type ChangeRecord = {
  id: string;                       // `${lessonId}:x${seq}.<ms36>.<nonce>` (legacy: no suffix)
  lessonId: string;
  at: number;
  beforeModelId: string;
  afterModelId: string;
  probeCardIds: string[];
  beforeTrialIds: string[];
  afterTrialIds: string[];
  /** derived by the reducer from the trials, never typed by the child */
  summary: "went-up" | "went-down" | "same" | "mixed";
};

export type WorldPlan = {
  at: number;
  a: { classId: string; world: WorldId; action: ActionId };
  b: { classId: string; world: WorldId; action: ActionId };
};

export type ProgramRef = {
  id: string;                       // `${lessonId}:p${seq}.<ms36>.<nonce>` (legacy: no suffix)
  lessonId: string;
  taskId: string;
  at: number;
  stack: "a" | "b";
  checkedAt?: number;
};

export type GuestSession = {
  id: string;                       // `${lessonId}:g${seq}`
  lessonId: string;
  startedAt: number;
  kind: "teacher" | "family";
  permitted: boolean;
  trialIds: string[];
};

export type ArtifactEvent =
  | { at: number; kind: "state"; state: "draft" | "ready" }
  | { at: number; kind: "alias"; alias: string }
  | { at: number; kind: "select"; evidenceIds: string[] };

/** Lesson 5's label audit: every training card reviewed, k labels changed
 *  (a relabel is a new dataset version; `datasetId` points at it, null when
 *  nothing changed — a clean audit is real work too). */
/** `moved`/`out` split `changed` (Lesson 6); `practice`: the child had no
 *  trays of their own and checked Concy's practice cards (never saved). */
export type AuditRecord = { id: string; lessonId: string; at: number; taskId: string; checked: number; changed: number; datasetId: string | null; moved?: number; out?: number; practice?: true };

/** Lesson 1's maker brief: "I draw … / My world does …", plus the one
 *  question a guest asked. The plan (two worlds, two actions) comes in L7. */
export type MakerBrief = { at: number; drawing: string; response: string; guestQuestion?: string };

/** The Tricky List (the module's spine): drawings the child decided their AI
 *  gets wrong. Event-sourced like everything else, so a merge is a union by id
 *  and the list is a fold. Entry id = the `add` event's id. Statuses:
 *  "tricky" (still wrong), "fixed" (a later version gets it right),
 *  "outside" (not one of its shapes; Neither was the honest answer). */
export type TrickyStatus = "tricky" | "fixed" | "outside";
type TrickyBase = { id: string; lessonId: string; at: number };
export type TrickyEvent =
  | (TrickyBase & { kind: "add"; cardId: string; said: string | null; status: TrickyStatus; taskId?: string })
  | (TrickyBase & { kind: "dismiss"; cardId: string; taskId?: string })
  | (TrickyBase & { kind: "status"; entryId: string; status: TrickyStatus })
  | (TrickyBase & { kind: "star"; entryId: string; starred: boolean })
  | (TrickyBase & { kind: "remove"; entryId: string });

/** Lesson 2 "Check before you teach" (QA F-02): what the child did to one
 *  card, one event each, never edited (lib/doodle/trayCheck folds them).
 *  `name`: the child said what shape a card is (`answer`: a class id or
 *  "out"); `result` is what that did, and a move's new card is `copyId`.
 *  `undo` reverses `ofId` (the card comes back as `restoredId`, unnamed).
 *  `drawn`: a card drawn on the step's pad for a short tray. */
type TrayCheckBase = { id: string; lessonId: string; at: number; taskId: string };
export type TrayCheckResult = "keep" | "move" | "out" | "look-again";
export type TrayCheckEvent =
  | (TrayCheckBase & { kind: "name"; cardId: string; tray: string; answer: string; result: TrayCheckResult; copyId?: string })
  | (TrayCheckBase & { kind: "undo"; ofId: string; restoredId?: string })
  | (TrayCheckBase & { kind: "drawn"; cardId: string; tray: string });

export type DoodleLedger = {
  v: 1;
  lessonId: string;
  /** monotonic id counter for this ledger (ids survive eviction) */
  seq: number;
  cards: DoodleCard[];
  datasetVersions: DatasetVersion[];
  modelVersions: ModelVersion[];
  trials: Trial[];
  evidence: EvidenceCard[];
  changes: ChangeRecord[];
  programs: ProgramRef[];
  guestSessions: GuestSession[];
  artifactEvents: ArtifactEvent[];
  audits: AuditRecord[];
  tricky: TrickyEvent[];
  trayChecks: TrayCheckEvent[];
  plan?: WorldPlan;
  brief?: MakerBrief;
};

export function emptyLedger(lessonId: string): DoodleLedger {
  return {
    v: 1, lessonId, seq: 0,
    cards: [], datasetVersions: [], modelVersions: [], trials: [], evidence: [],
    changes: [], programs: [], guestSessions: [], artifactEvents: [], audits: [], tricky: [], trayChecks: [],
  };
}

/* ── caps: honest, never a silent eviction of training ─────────────────── */
export const CAPS = {
  /** training cards across the whole module (a dataset version's cardIds) */
  trainingCards: 32,
  /** test / outside / composite / practice cards per lesson */
  testCardsPerLesson: 24,
  /** persisted (permitted) guest cards per lesson */
  guestCardsPerLesson: 8,
  trialsPerLesson: 200,
  evidencePerModule: 24,
  /** live entries on the Tricky List across the module */
  trickyPerModule: 40,
  aliasMax: 16,
  textMax: 80,
} as const;
