// Zustand store mirroring Supabase rows + in-memory dataUrls cache.
//
// PERSISTENCE KEY: student sessions (play links) get their own localStorage
// namespace per token, so a teacher's dev state and two siblings sharing
// one iPad never collide. Computed once at module load, /play/:token does
// a full page reload after setting the session for exactly this reason.
import { create } from "zustand";
import { mergeStoredHashes, reconcileOutputHashes } from "./lib/runOutputs";
import { persist, createJSONStorage, type PersistStorage, type StorageValue } from "zustand/middleware";
import { markHydrated, beginResetIntent, endResetIntent, mayPersist, noteBlocked } from "./lib/wipeGuard";
import { restoreLibraryAssets } from "./lib/playLibraryRestore";
import { clampBoard, clampCodeRun, mergeLatest, type BoardRecord, type CodeRunRecord } from "./lib/teacherTrace";
import { mergeAppLabProjects } from "./lib/appLabMerge";
import { apiGetState, apiListStates, apiSaveState, apiUploadSnapshot, apiPlayProgressGet, apiPlayProgressPut, apiPlayListOutputs, apiGetRoomTeacherProgress, apiSaveRoomTeacherProgress, apiPlayCredits, apiPlaySpendCredits, apiPlayRefundCredits, LibraryAsset } from "./lib/api";
import { getStudentToken, isStudentSession } from "./lib/studentSession";
import { getRoomContext } from "./lib/roomContext";
import { clearQuizProgress } from "./lib/quizProgress";
import { clearPreviewStorage } from "./lib/webPreview";
import { BLIP_LESSON_IDS, isBlipProject, mergeBlipCardSlots, mergeTrainerSlots, type BlipSlots } from "./lib/blipCarry";
import { mergeDoodleLedger } from "./lib/doodle/merge";
import { mergeRecordsState, progressSide, toRecord, upsertRecord, type DoodleRecord } from "./lib/doodle/records";
import { capAgentLab, mergeAgentLab, type AgentLabState } from "./lib/agent/quizMasterLab";
import { emptyLedger, type DoodleLedger } from "./lib/doodle/types";
import { mergeHatchLedger } from "./lib/hatch/merge";
import { emptyHatchLedger, type HatchLedger } from "./lib/hatch/types";
import { dedupeSnapshots, mergeSnapshots } from "./lib/whiteboardSnapshots";
import { mergeTaskRevisions, taskRevisionOf } from "./lib/taskRevision";
import {
  AvatarId,
  BadgeId,
  Status,
  XP_AWARDS,
  generateTag,
  levelOf,
  sanitizeHandle,
} from "./lib/profile";
import { CREDIT_COST, CREDIT_LABEL, CreditOp, STARTER_CREDITS, STUDENT_LIFETIME_CREDITS, TEACHER_DAILY_CREDITS } from "./lib/credits";

/** Fired on window by markTaskComplete for a NEW completion: `{ projectId, taskId }`. */
export const TASK_COMPLETE_EVENT = "classlab:task-complete";

export type ConceptUnlock = {
  firstUnlockedAt: number;
  /** null = the student hasn't visited /concepts since this was unlocked
   *  (so it's still rendered with the NEW pulse). */
  seenAt: number | null;
  /** Every project + task that touched this concept (unique, in unlock order).
   *  Powers "Reinforced in 3 projects" + the "Touched in" links on the detail drawer. */
  projectIds: string[];
  taskIds: string[];
};

export type Profile = {
  handle: string;       // student-chosen, sanitized, e.g. "paul"
  tag: string;          // 4-digit discriminator, e.g. "4711"
  avatarId: AvatarId | null;  // null until onboarded
  status: Status;
  customStatus: string;
  xp: number;
  badges: BadgeId[];
  streakDays: number;
  lastActiveDay: string;       // YYYY-MM-DD
  onboarded: boolean;          // true once they've picked an avatar
  /** Concept mastery map, keys are concept IDs from data/concepts/registry.json.
   *  Absence = LOCKED. Present + seenAt=null = NEW. Present + seenAt set = UNLOCKED. */
  concepts: Record<string, ConceptUnlock>;
  /** Credit wallet. balance starts at `starter` and ticks down with each AI
   *  call (cost table in lib/credits.ts). Used as both a soft budget for
   *  students and a teaching surface, they SEE every call cost something. */
  /** mode: "lifetime" (student, browser-only wallet, granted once), "daily"
   *  (teacher/admin, resets each calendar day) or "server" (student, the
   *  balance is the SERVER's number, migration 021: credits added from the
   *  backend reach the child, and every spend is recorded there). In "server"
   *  mode `starter` is the total ever granted, for the pill's "balance / of".
   *  cycleDate is the YYYY-MM-DD the daily wallet was last reset on. Set by
   *  syncRoleCredits() / loadServerCredits() on app load. */
  credits: { balance: number; starter: number; mode?: "lifetime" | "daily" | "server"; cycleDate?: string };
  /** Visual theme. Toggleable in Settings. */
  theme: "light" | "dark" | "vibe";
  /** UI density, controls a root-level CSS zoom that scales every spatial
   *  property uniformly (text, padding, borders, panels). Compact = 1.0
   *  (default, matches existing kids' screens), Standard = 1.1, Comfortable
   *  = 1.2. Toggleable in Settings. */
  density?: "compact" | "standard" | "comfortable";
  /** When true, "Learn the concept" + quiz render as full-screen modals
   *  (legacy flow). When false (default), they render inside the LabConcepts
   *  tab so the student keeps editor context. Toggleable in Settings. */
  useLegacyPopups?: boolean;
  /** When true, the ➕/🎬/📁 toolbar opens the raw single-page generation
   *  modals (legacy). When false (default), they open a guided step-by-step
   *  wizard tuned for kids. Toggleable in Settings. */
  useLegacyGenerate?: boolean;
};

export type ToastEntry =
  | { id: number; kind: "xp";      amount: number; reason: string }
  | { id: number; kind: "level";   level: number }
  | { id: number; kind: "badge";   badgeId: BadgeId }
  | { id: number; kind: "credits"; delta: number; reason: string }
  | { id: number; kind: "credits-empty" };

/** Optimistic placeholder for an asset that's mid-generation. Renders in
 *  FilesPanel as a shimmer + filename so the student sees progress. */
/** Everything needed to ask for the same picture again (imageGeneration.ts). */
export type ImageGenRequest = {
  projectId: string;
  filename: string;
  prompt: string;
  model: string;
  imageUrls?: string[];
  aspectRatio?: string;
};

export type PendingGeneration = {
  id: string;          // local temp id
  projectId: string;
  filename: string;
  kind: "image" | "video" | "audio" | "other";
  startedAt: number;
  error?: string;      // non-null = failed; stays until the learner acts on it
  /** The request behind this row, so a failed row can be retried as-is. */
  request?: ImageGenRequest;
};

export type ChatMessage = { role: "user" | "assistant"; content: string; ts: number };

export type ProjectStateLocal = {
  projectId: string;
  currentTaskId?: string;
  completedTaskIds: string[];
  taskTimings: Record<string, { startedAt: number; completedAt: number | null; elapsedMs: number }>;
  totalElapsedMs: number;
  assetIds: string[]; // references to library_assets.id
  outputIds: string[];
  /** filename -> content hash recorded when that output was last SUCCESSFULLY
   *  uploaded. The persistence gate compares against this: "an output with this
   *  name exists" does not establish that it holds the CURRENT bytes (a source
   *  asset and an output can share a name, and a replacement upload can fail
   *  leaving an older same-name output in place). Absent entry = unknown = save,
   *  because the alternative is silently losing the learner's work. */
  outputHashes?: Record<string, string>;
  codeBuffers: Record<string, string>;
  designCanvases: Record<string, { konvaJson: unknown; lastEditedAt: number }>;
  /** Markdown notes per lesson task. Empty string = no notes yet. */
  notesPerTask: Record<string, string>;
  /** Per-project "Character Sheet": student-authored key→value fields captured
   *  once (e.g. the comic hero's name / detail / power / color) and reused into
   *  AI prompts + starter code so the artifact is genuinely THEIRS. Persists
   *  locally (partialize) + in the server jsonb blob. */
  characterSheet?: Record<string, string>;
  /** AI art the learner CHOSE: filename -> asset id, set by the rail's
   *  check-the-AI's-work card (or by taking the sample). Code inputs and remix
   *  sources resolve a filename to this first, so a later or late-arriving
   *  picture never replaces a chosen one silently (lib/artReview.ts). */
  acceptedArt?: Record<string, string>;
  /** Per-asset verdicts from that card, so a rejected picture stops asking. */
  artDecisions?: Record<string, "keep" | "reject">;
  /** The last generation request per filename: "make it again" and a retry
   *  after a failure reopen with the learner's own words, not the template. */
  artRequests?: Record<string, ImageGenRequest>;
  /** AI Studio: the doodles this child drew and labelled on the training bench,
   *  so a later step can put THEIR cards back in the buckets instead of a fresh
   *  authored set. Each is a 32x32 greyscale grid quantised to one byte per
   *  pixel and base64'd (~1.4KB each) — small enough to ride in the same jsonb
   *  blob as the rest of the project state. Persisted locally (partialize) and
   *  in the server blob, same as characterSheet. */
  aiStudioDrawings?: { classId: string; b64: string }[];
  /** Best tray score per trainer step (Module 7): the high-water mark the
   *  rail's ladder draws as a tick. Rides in the project blob like the
   *  drawings above. */
  trainerBest?: Record<string, number>;
  /** The LATEST tray score per step: what the ladder's bars show. Best-ever
   *  hid the one thing this module is about, a run that got WORSE because a
   *  bucket was poisoned, so the bar follows the last run and the tick keeps
   *  where it once stood. */
  trainerLast?: Record<string, number>;
  /** Where it went wrong, per tray card (Module 7): how often this card was
   *  misread, and what it was misread AS (emoji resolved at record time, so
   *  the rail never needs a cross-lesson class registry). Feeds the take-home
   *  card and the ship-day confusion report. */
  trainerMisses?: Record<string, { n: number; gotEmoji: string; expEmoji: string }>;
  /** L7's Ghost Journal, per belt card (Module 7). The latest shift wins per
   *  card: it is a log of what the child checked, not a tally. Feeds the
   *  Ghost Map. */
  /** L8's latest confusion grid, drawn by the Ghost Map. */
  ghostGrid?: { classes: { id: string; emoji: string; label: string }[]; counts: Record<string, Record<string, number>> };
  ghostJournal?: Record<string, { gotEmoji: string; word: string; ok: boolean; childSaidRight: boolean; ghost: boolean }>;
  /** Quiz Master (Grades 6–8, M7 L1): the selected question card, run records
   *  (mode, provenance, reply hashes, call counts), the prediction, a saved
   *  own question pending live AI, and the Check Log (lib/agent/quizMasterLab).
   *  Rides in the project blob; runs and checks merge by id, local wins. */
  agentLab?: AgentLabState;
  /** Teach the Machine (Grades 1–2): this lesson's append-only ledger of the
   *  child's doodle cards, dataset/model versions, trials, evidence and
   *  artifact events (lib/doodle). Folded across the module's lessons into one
   *  read model; merged server⇄local by union-by-id (lib/doodle/merge). */
  doodle?: DoodleLedger;
  /** Paid Doodle Lesson 1 puzzle evidence, one record per completed action
   *  (lib/doodle/records). Beside the ledger, not in it, so a client one deploy
   *  older keeps what it cannot read; merged by id, the later save winning. */
  doodleRecords?: DoodleRecord[];
  /** The records' reset counter: resetProject bumps it, every record is stamped
   *  with it, and the server drops records from older ones (an explicit reset
   *  signal, since the server UNIONS records rather than replacing them). */
  doodleRecordsEpoch?: number;
  /** Module 7 (G3-5) "My Hatch": the child's owned cards, edits, frozen
   *  dataset/model versions, reserved test sets, runs and Lab records
   *  (lib/hatch). Same law as `doodle`: append-only, union-by-id merge,
   *  carried to sibling lessons through blipCarry. */
  hatch?: HatchLedger;
  /** taskId → the content revision it was completed at (lib/taskRevision).
   *  completedTaskIds stays the historical record; this decides whether a
   *  revised step counts as done NOW. */
  taskRevisions?: Record<string, string>;
  /** Persistent chat history with the project's AI buddy. */
  chatMessages: ChatMessage[];
  /** Whiteboard snapshots collected via "Snap" in the LabBoard tab. Each
   *  snapshot lives as a PNG in Supabase Storage under
   *  `users/{userId}/projects/{projectId}/snapshots/`; only its public URL
   *  rides in the project state so the JSON stays tiny. */
  whiteboardSnapshots: { url: string; ts: number; taskId?: string }[];
  /** Tasks we've already credited XP for. Separate from completedTaskIds so
   *  toggling done → not-done → done doesn't double-award. Once granted,
   *  never revoked (the kid did the work; toggling the visual state is a
   *  free action). */
  xpAwardedTaskIds: string[];
  /** Chapter / milestone splashes the student has already dismissed in this
   *  project, keyed by the trigger task id (e.g. ["sparkys-cave"]). Lets us
   *  show a celebration overlay once and never again on reload. */
  checkpointsSeen: string[];
  /** Tasks whose stage has actually emitted a 'win' at least once in this
   *  project session, i.e. the kid actually solved it, vs. just clicked
   *  'I did it!' to fake the toggle. The 'I did it!' CTA is disabled
   *  until the task's id lands here (for tasks that have a stage at all;
   *  theory-only tasks have no win condition and stay clickable). */
  wonTaskIds: string[];
  /** Per-task attempt counter (keyed by task id). Each real run/generate of a
   *  task increments it. Enforces the per-step try cap (AI tasks: 3, non-AI: 5)
   *  so a student can't endlessly regenerate AI images or brute-force a level.
   *  Reset by resetProject() (teacher-only), which is the demo's "unlock more". */
  taskAttempts: Record<string, number>;
  /** Code lessons: each step's runs, for the teacher's live view only (the
   *  console itself is screen state). Count, and the LAST run: passed / not
   *  yet / error, a short tail of its output, the error line. Never read by the
   *  child's app; kept apart from taskAttempts, which also caps tries. */
  codeRuns?: Record<string, CodeRunRecord>;
  /** Boards whose choices are otherwise screen state (Teach the Machine's
   *  practice, choice and sorting boards): what the child picked, in words,
   *  for the teacher's live view only. Keyed by task id; the latest finish wins. */
  boardRecords?: Record<string, BoardRecord>;
  /** Has the kid (or teacher) seen the story onboarding overlay for this
   *  project in THIS namespace? Per-namespace (sandbox vs each room vs
   *  each student session) so a teacher who saw the intro in her sandbox
   *  still gets the onboarding when she enters a new room. Reset by
   *  resetProject() so the project's refresh CTA replays the story too. */
  introSeen: boolean;
  /** Per-project App Lab state, the kid's Blockly workspace + their picked
   *  pet sprite. Keyed by projectId. `blocks` is a small JSON tree (KB-scale)
   *  produced by `Blockly.serialization.workspaces.save()` and rehydrated on
   *  load. `petSpriteUrl` is the static `/pets/<id>.png` they picked (or a
   *  custom AI-gen URL). */
  appLabProjects: Record<
    string,
    {
      blocks?: unknown;
      /** Per-task workspace snapshots (teach lessons / per-task retention).
       *  `blocks` mirrors the CURRENT task's workspace (so the play-progress
       *  save + backend blocks_by_task snapshot stay clean per level); this
       *  map remembers every task's own blocks so switching steps restores
       *  the right canvas instead of one shared blob. */
      blocksByTask?: Record<string, unknown>;
      /** The step whose canvas `blocks` IS (per-task retention lessons). The
       *  live step and the canvas differ for a moment on every step change, and
       *  the server used to stamp the canvas under the live step: going BACK
       *  copied a later step's program onto earlier ones (G1-5, 2026-10-29). */
      blocksTaskId?: string;
      petSpriteUrl?: string;
      /** Rescue-style projects (Robo's Big Day Out) accumulate friend ids
       *  here. Persists across sessions so the kid's Crew never resets. */
      rescuedFriends?: string[];
      /** Workshop stage state, per-slot fills (AI URL or fallback emoji).
       *  Persists so the kid can navigate away from a paint task and come
       *  back to see their rocket instead of an empty silhouette. */
      workshopFills?: Record<string, { imageUrl?: string; emoji?: string; prompt?: string; error?: string; backUrl?: string }>;
      /** The last PDF this project's code produced (comic-code's comic.pdf),
       *  so the ⬇ payoff survives console clears / remounts / navigation
       *  instead of living only in an ephemeral console entry. `dataUrl` is
       *  stored ONLY for small PDFs (≤ ~2MB base64); bigger ones keep just
       *  {name, ts} here while the bytes ride an in-memory session cache +
       *  the saved Output asset (see ProjectWorkspacePage). Stripped down to
       *  {name, ts} in the server payload either way (saveProject). */
      lastPdf?: { name: string; ts: number; dataUrl?: string };
      lastSaved: number;
    }
  >;
  startedAt: number;
  completedAt: number | null;
  /** The `completedAt` value we've already shown the full-screen project
   *  finale for, in THIS namespace. Lets us fire the "You did it!" splash
   *  exactly once per genuine completion and never again on reload / revisit /
   *  re-entering the same room. Compared against `completedAt`: equal → already
   *  celebrated; different (incl. after a Refresh→redo, which mints a new
   *  completedAt) → fire once more. Per-namespace + reset by resetProject(),
   *  same as introSeen, so each room (cohort) celebrates its own completion. */
  celebratedCompletionAt: number | null;
  /** Mid-lesson milestone overlays already shown (task ids that triggered
   *  them). Same reload-safe pattern as celebratedCompletionAt; cleared by
   *  resetProject() with the rest of the project state. */
  celebratedMilestoneIds?: string[];
  totalCostCents: number;
};

export type StoreState = {
  // session
  userId: string | null;
  studentName: string;

  // profile / gamification
  profile: Profile;

  // toast queue (in-memory, not persisted)
  toasts: ToastEntry[];
  /** Which bottom corner the toast stack uses (in-memory, not persisted).
   *  "left" while a runtime:"web" lesson is open: bottom-right is where the
   *  phone preview's task list is, and toasts sat on top of it. */
  /** "held": no toast or confetti while the lesson is open (see Toaster). */
  toastCorner: "right" | "left" | "raised" | "held";

  // assets indexed by id, populated from /api/library and on tool returns
  assets: Record<string, LibraryAsset>;
  /** Projects whose server state has finished loading. A run that stages
   *  persisted outputs as its inputs must not start before this: after a reload
   *  the editor is ready long before the Output files are restored, and a
   *  program that opens one then dies on FileNotFoundError. Mirrors wipeGuard's
   *  hydrated set, but as store state so the UI can react to it. */
  projectHydrated: Record<string, boolean>;

  // per-project local state
  projects: Record<string, ProjectStateLocal>;

  // ui
  rightSidebarOpen: boolean;
  leftSidebarOpen: boolean;
  chatbotOpen: boolean;
  costCents: number;
  pyodideReady: boolean;

  /** Transient request from the editor's right-click menu to seed the LabChat
   *  composer with a prompt + selected code. Consumed (cleared) by ChatPanel
   *  on receipt. Not persisted. */
  chatPrefill: { projectId: string; text: string; autoSend: boolean } | null;
  requestChatPrefill(projectId: string, text: string, autoSend?: boolean): void;
  consumeChatPrefill(): void;

  // ──── actions
  setUser(userId: string | null, studentName?: string): void;
  setPyodideReady(ready: boolean): void;
  toggleSidebar(): void;
  toggleLeftSidebar(): void;
  toggleChatbot(): void;

  // profile actions
  setHandle(handle: string): void;
  setAvatar(avatarId: AvatarId): void;
  setStatus(status: Status): void;
  setCustomStatus(text: string): void;
  finishOnboarding(): void;
  restartOnboarding(): void;
  awardXp(amount: number, reason: string): void;
  unlockBadge(id: BadgeId): void;
  tickStreak(): void;
  setTheme(theme: Profile["theme"]): void;
  setDensity(density: NonNullable<Profile["density"]>): void;
  setUseLegacyPopups(on: boolean): void;
  setUseLegacyGenerate(on: boolean): void;

  // Concept mastery
  /** Records that this task unlocked the given concepts. Concepts already
   *  unlocked are just appended-to (no re-NEW). Safe to call with []. */
  unlockConcepts(conceptIds: string[], projectId: string, taskId: string): void;
  /** Introduces a concept via free-form exploration in the Concepts tab. No
   *  XP, no mastery bump, just flips the sticker from locked to introduced
   *  and marks it seen. No-op if already known. */
  introduceConceptByExploration(conceptId: string): void;
  /** Acknowledges every concept currently in the NEW state (clears the badge). */
  markConceptsSeen(): void;

  // Credits
  /** Returns true if the student has enough credits for this op. */
  canAfford(op: CreditOp): boolean;
  /** Deducts the op's credit cost (no-op if cost is 0). Returns true on success,
   *  false if insufficient, callers MUST check first and offer a top-up flow. */
  spendCredits(op: CreditOp, reasonOverride?: string): boolean;
  /** Refund credits when an upstream generation fails. */
  refundCredits(op: CreditOp, reasonOverride?: string): void;
  /** Student + server credits only: charge on the SERVER and wait for its
   *  answer, keyed so a retry can never charge twice.
   *    "paid"         charged now, or already paid for this key (a lesson
   *                   unlock is charged once, on any device)
   *    "insufficient" not enough credits; nothing charged
   *    "unavailable"  the server has no credits yet: use the browser wallet
   *    "error"        no answer (timeout, 500, offline). The charge MAY have
   *                   landed; retry with the SAME key, never a new one. */
  spendCreditsNow(op: CreditOp, key: string, reasonOverride?: string): Promise<"paid" | "insufficient" | "unavailable" | "error">;
  /** Student sessions: read the server balance and switch to "server" mode.
   *  Leaves the browser wallet untouched if the server has no credits yet. */
  loadServerCredits(): Promise<void>;
  /** Start an AI action the app charges for (Concy chat panel, the picture
   *  wizard, the rocket/kit paint). Checks and shows the cost locally. With
   *  server credits it returns the key the request carries, and the SERVER
   *  charges before calling the provider (api/_utils/aiCharge.ts); nothing is
   *  charged from here. Without server credits (teachers, or a server with no
   *  credits table) it is exactly spendCredits. ok:false = not enough credits. */
  beginAiCharge(op: CreditOp, reasonOverride?: string): { ok: boolean; creditKey?: string };
  /** Settle it after the call. Success: take the server's balance. Failure:
   *  the server refunded (or never charged), so the local deduction goes back
   *  and the balance is re-read from the server. */
  endAiCharge(
    op: CreditOp,
    creditKey: string | undefined,
    outcome: { ok: true; balance?: number } | { ok: false; error?: unknown },
    reasonOverride?: string,
  ): void;
  /** Reset wallet to starter, for debug / teacher hand-out flow. */
  resetCredits(starter?: number): void;
  /** Reconcile the wallet to the current role: student-demo → 25 once
   *  (lifetime, never refilled); teacher/admin → 600/day (auto-resets on a new
   *  calendar day). Call on app load. Never restores spent credits within a
   *  lifetime/day, "what's deducted is deducted". */
  syncRoleCredits(): void;

  // toasts
  pushToast(t: Omit<ToastEntry, "id">): void;
  dismissToast(id: number): void;
  setToastCorner(corner: "right" | "left" | "raised" | "held"): void;

  // in-flight generation placeholders
  pendingGenerations: PendingGeneration[];
  startGeneration(p: Omit<PendingGeneration, "id" | "startedAt" | "error">): string;
  failGeneration(id: string, error: string): void;
  finishGeneration(id: string): void;
  /** A failed row goes back to in-flight (same id, same request). */
  retryGeneration(id: string): void;
  acceptArt(projectId: string, filename: string, assetId: string): void;
  decideArt(projectId: string, assetId: string, decision: "keep" | "reject"): void;
  noteArtRequest(projectId: string, filename: string, req: ImageGenRequest): void;

  putAsset(asset: LibraryAsset): void;
  putAssets(assets: LibraryAsset[]): void;
  removeAsset(assetId: string): void;

  ensureProject(projectId: string): void;
  setCurrentTask(projectId: string, taskId: string): void;
  /** Wipe everything the student created in this project: assets, outputs,
   *  code edits, chat, snapshots, notes, timings, completions, xp-awarded
   *  flags, currentTaskId. Returns the project to a fresh-state.
   *
   *  Does NOT touch: profile XP/level/badges (you keep what you earned),
   *  profile.concepts (you keep what you've learned), library_assets in
   *  Storage (those stay browseable under /library), credits balance.
   *
   *  Triggers a server-side save of the empty state so reload doesn't
   *  resurrect the old data. */
  resetProject(projectId: string): void;
  /** Module 8 batch 8.1: the open lesson, when it is a developer-only
   *  `preview: "simulation"` lesson. While set, completion, wins, concept
   *  unlocks and ALL XP are no-ops (a quiz's XP carries no project id, so the
   *  guard is the open lesson, not the call's). Never persisted. */
  simulationPreview: string | null;
  setSimulationPreview(projectId: string | null): void;
  markTaskComplete(projectId: string, taskId: string): void;
  /** Undo a task completion (removes from completedTaskIds). XP + concept
   *  unlocks already earned stay, you did it, you're just toggling the
   *  visual state. */
  unmarkTaskComplete(projectId: string, taskId: string): void;
  setCode(projectId: string, taskId: string, code: string): void;
  /** Delete a user-created code file (`code:` prefix). Lesson-default tasks
   *  cannot be deleted via this action, the lesson template owns those. */
  deleteCodeFile(projectId: string, taskId: string): void;
  /** Per-task notes (debounce externally if needed). */
  setNotes(projectId: string, taskId: string, notes: string): void;
  /** Set one Character Sheet field (e.g. hero name) for a project. */
  setCharacterField(projectId: string, key: string, value: string): void;
  /** Keep one doodle the child drew and labelled on the AI Studio bench. */
  addAiStudioDrawing(projectId: string, classId: string, b64: string): void;
  /** Apply a lib/doodle reducer result to this lesson's ledger (the ONLY
   *  writer of `doodle`; the bench never mutates it directly). */
  doodleApply(projectId: string, fn: (ledger: DoodleLedger) => DoodleLedger): void;
  /** Keep one piece of paid-L1 puzzle evidence (lib/doodle/records). Returns
   *  why it was refused, or null once it is saved. */
  saveDoodleRecord(projectId: string, taskId: string, evidence: unknown): string | null;
  /** Apply a lib/hatch reducer result to this lesson's ledger (the ONLY
   *  writer of `hatch`). Returning the same ledger is a no-op. */
  hatchApply(projectId: string, fn: (ledger: HatchLedger) => HatchLedger): void;
  noteTrainerScore(projectId: string, taskId: string, right: number): void;
  /** Count a misread tray card (Module 7), keeping what it was misread as. */
  noteTrayMisses(projectId: string, misses: { cardId: string; gotEmoji: string; expEmoji: string }[]): void;
  noteGhostGrid(projectId: string, grid: { classes: { id: string; emoji: string; label: string }[]; counts: Record<string, Record<string, number>> }): void;
  noteGhostJournal(projectId: string, entries: ({ gotEmoji: string; word: string; ok: boolean; childSaidRight: boolean; ghost: boolean } & { cardId: string })[]): void;
  /** Quiz Master lab (M7 L1): merge a patch into this project's agentLab. Runs
   *  and checks are appended (capped), never rewritten. */
  agentLabUpdate(projectId: string, fn: (lab: AgentLabState) => AgentLabState): void;
  /** Replace the saved Blockly workspace JSON for this project's App Lab. */
  setAppLabBlocks(projectId: string, blocks: unknown, taskId?: string): void;
  /** Record the kid's pet pick for this project's App Lab (URL to the sprite PNG). */
  setAppLabPet(projectId: string, petSpriteUrl: string): void;
  /** Remember the last PDF a run produced (name + ts, dataUrl only when small)
   *  so the comic's ⬇ Download chip outlives console clears and navigation. */
  setLastPdf(projectId: string, pdf: { name: string; ts: number; dataUrl?: string }): void;
  /** Persist a workshop slot fill (AI image URL or fallback) so the
   *  WorkshopStage can re-render the kid's rocket after they navigate
   *  away and come back. */
  setWorkshopSlotFill(
    projectId: string,
    slot: string,
    fill: { imageUrl?: string; emoji?: string; prompt?: string; error?: string },
  ): void;
  /** Add a friend id to the project's rescued list (de-duped). Used by
   *  rescue-arc projects like Robo's Big Day Out. */
  addRescuedFriend(projectId: string, friendId: string): void;
  /** Mark a chapter / milestone splash as dismissed for this project so we
   *  never re-show it. Keyed by the trigger task id. */
  markCheckpointSeen(projectId: string, checkpointId: string): void;
  /** Record that a task's stage just emitted a 'win' so the 'I did it!'
   *  CTA can unlock for that task. Called from the workspace's
   *  handleMazeWin path. Idempotent (de-duped). */
  markTaskWon(projectId: string, taskId: string): void;
  /** Stamp the story onboarding as seen for this project + namespace so
   *  it doesn't auto-replay on every workspace mount. */
  markIntroSeen(projectId: string): void;
  /** Ephemeral (non-persisted) flag: when set to a projectId, that project's
   *  story onboarding overlay force-mounts on next render even if introSeen.
   *  Wired to the 🎬 "replay story" button next to the lesson title. Cleared
   *  by the overlay's onClose. */
  replayIntroFor: string | null;
  requestReplayIntro(projectId: string): void;
  clearReplayIntro(): void;
  /** Ephemeral (NON-persisted) rail-reaction pulse: the centre pizza puzzle
   *  pings the ambient right-rail on each fair mid-puzzle action so the world
   *  reacts live. `seq` bumps every ping so subscribers fire even on repeats.
   *  Deliberately top-level (not under `projects`) so it never network-saves. */
  railPulse: { kind: "fairCut" | "place" | "mistake" | "orderDone" | null; seq: number };
  pulseRail(kind: "fairCut" | "place" | "mistake" | "orderDone"): void;
  /** Append a chat message to the persistent project history. */
  appendChat(projectId: string, msg: ChatMessage): void;
  /** Clear the chat history for this project (e.g. "Start over" button). */
  clearChat(projectId: string): void;
  /** Upload a whiteboard snapshot PNG to Storage and attach its public URL
   *  to the project state (optionally tied to a task). Async because the
   *  Storage round-trip blocks the local state write, the snapshot only
   *  appears in the UI once the URL is back. Errors push a toast and no-op. */
  addWhiteboardSnapshot(projectId: string, dataUrl: string, taskId?: string): Promise<void>;
  addAssetToProject(projectId: string, assetId: string): void;
  addOutputToProject(projectId: string, assetId: string): void;
  /** Record the hash of bytes just successfully uploaded for this filename. */
  noteOutputHash(projectId: string, filename: string, hash: string): void;
  /** Drop stored-content evidence for a filename: its object may have changed or
   *  gone (a failed/uncertain save, or a deleted output). Unknown must recover. */
  forgetOutputHash(projectId: string, filename: string): void;
  bumpCost(projectId: string, cents: number): void;
  markProjectComplete(projectId: string): void;
  /** Record that the full-screen completion finale has been shown for this
   *  project's CURRENT completedAt, so it never re-fires on reload/revisit. */
  markCompletionCelebrated(projectId: string): void;
  /** Persist that a mid-lesson milestone overlay (keyed by the task id that
   *  triggers it) has been shown — reload-safe, like completion. */
  markMilestoneCelebrated(projectId: string, taskId: string): void;
  /** Increment the attempt counter for a task and return the NEW count.
   *  Callers compare against the per-step cap before allowing a run. */
  bumpTaskAttempt(projectId: string, taskId: string): number;
  /** Code lessons: record one run of a step for the teacher's view. */
  noteCodeRun(projectId: string, taskId: string, run: Omit<CodeRunRecord, "n" | "at">): void;
  /** A board the child finished: what they picked, in words, for the teacher. */
  noteBoard(projectId: string, taskId: string, lines: string[]): void;
  /** Read the current attempt count for a task (0 if none). */
  taskAttemptCount(projectId: string, taskId: string): number;

  startTimer(projectId: string, taskId: string): void;
  stopTimer(projectId: string, taskId: string): void;

  /** AI Studio: the OTHER lessons of Module 7 as the server has them, keyed by
   *  projectId — the Blip's name and its cards, which the child built in a
   *  lesson this device may never have opened. Read-only reference data; see
   *  lib/blipCarry.ts for why it is not a `projects` row and not persisted. */
  blipCarry: Record<string, BlipSlots>;

  // persistence
  loadProject(projectId: string): Promise<void>;
  /** Fetch the sibling lessons' Blip slots so the module reads whole on a
   *  device that only ever opened this one lesson. Never throws. */
  loadBlipCarry(projectId: string): Promise<void>;
  saveProject(projectId: string): Promise<void>;
};

const newProject = (projectId: string): ProjectStateLocal => ({
  projectId,
  currentTaskId: undefined,
  completedTaskIds: [],
  taskTimings: {},
  totalElapsedMs: 0,
  assetIds: [],
  outputIds: [],
  codeBuffers: {},
  designCanvases: {},
  notesPerTask: {},
  characterSheet: {},
  chatMessages: [],
  whiteboardSnapshots: [],
  xpAwardedTaskIds: [],
  checkpointsSeen: [],
  wonTaskIds: [],
  taskAttempts: {},
  introSeen: false,
  appLabProjects: {},
  startedAt: Date.now(),
  completedAt: null,
  celebratedCompletionAt: null,
  totalCostCents: 0,
});

const newProfile = (): Profile => ({
  handle: "",
  tag: generateTag(),
  avatarId: null,
  status: "online",
  customStatus: "",
  xp: 0,
  badges: [],
  streakDays: 0,
  lastActiveDay: "",
  onboarded: false,
  concepts: {},
  credits: { balance: STARTER_CREDITS, starter: STARTER_CREDITS },
  theme: "light",
  density: "compact",
});

// ── Global appearance preferences ───────────────────────────────────
// Theme + density are conceptually GLOBAL (one preference per browser),
// but the rest of the profile is per-namespace (sandbox vs each room vs
// each student session). Without a separate key, picking 'Light' inside
// a room only saves to the room namespace; leaving the room reverts to
// whatever the sandbox namespace had. This helper keeps them in their
// own localStorage key so the choice sticks across all namespaces.
const APPEARANCE_KEY = "classlab_appearance";
type GlobalAppearance = { theme?: Profile["theme"]; density?: Profile["density"] };

function readGlobalAppearance(): GlobalAppearance {
  if (typeof window === "undefined") return {};
  try {
    return JSON.parse(window.localStorage.getItem(APPEARANCE_KEY) ?? "{}") as GlobalAppearance;
  } catch {
    return {};
  }
}

function writeGlobalAppearance(patch: GlobalAppearance): void {
  if (typeof window === "undefined") return;
  try {
    const cur = readGlobalAppearance();
    window.localStorage.setItem(APPEARANCE_KEY, JSON.stringify({ ...cur, ...patch }));
  } catch { /* localStorage unavailable, preference is in-memory only */ }
}

const todayStr = () => new Date().toISOString().slice(0, 10);

let toastIdSeq = 1;

/** This tab's server-recorded spends, per op, newest last, so a refund can
 *  name the spend it gives back (the server refunds only a spend it has,
 *  once). `done` settles when the spend request has finished: a refund waits
 *  for it, or a fast failure (e.g. a 429 picture) would ask for the refund
 *  before the spend had landed, get "not found", and the spend would then land
 *  unrefunded. Capped: only a recent failure is ever refunded. */
const serverSpendKeys: Partial<Record<CreditOp, { key: string; done: Promise<void> }[]>> = {};
function newCreditKey(): string {
  const c = (globalThis as { crypto?: { randomUUID?: () => string } }).crypto;
  return c?.randomUUID ? c.randomUUID() : `${Date.now()}-${Math.random().toString(36).slice(2, 12)}`;
}

/**
 * localStorage-backed persist storage that DEFERS the expensive JSON.stringify +
 * write behind a trailing debounce. Zustand's default runs a full stringify of
 * the partialized state — which includes the whole `projects` map (codeBuffers,
 * chat history, appLab, snapshots) — on EVERY `set()`, so a kid typing code (or
 * rapid chat/toast/rail pulses) re-serialized the entire blob per keystroke.
 *
 * The in-memory store stays fully synchronous — only the localStorage backup is
 * throttled — so nothing ever reads stale state (Run/save read the live store).
 * A trailing flush on tab hide/close means no writes are lost on normal
 * navigation; localStorage is a reload cache anyway (the server save is the
 * durable source of truth, and is itself debounced).
 */
function createThrottledStorage<S>(ms = 400): PersistStorage<S> | undefined {
  const base = createJSONStorage<S>(() => localStorage);
  if (!base || typeof window === "undefined") return base ?? undefined;
  let timer: ReturnType<typeof setTimeout> | null = null;
  let pending: { name: string; value: StorageValue<S> } | null = null;
  const flush = () => {
    if (timer) { clearTimeout(timer); timer = null; }
    if (!pending) return;
    const { name, value } = pending;
    // Clear BEFORE writing: if setItem throws (quota), a still-set `pending`
    // would re-throw on every later set() and stall the backup forever.
    pending = null;
    try {
      base.setItem(name, value);
    } catch {
      // Quota: a lastPdf dataUrl (≤2MB) can push the blob past the browser
      // cap. Retry once with dataUrls stripped — same shape as the
      // serverSafe strip — so progress keeps backing up; the full PDF stays
      // in memory (and the session cache) for the ⬇ chip.
      try {
        const st: any = (value as any)?.state;
        if (st?.appLabProjects) {
          const slim = {
            ...(value as any),
            state: {
              ...st,
              appLabProjects: Object.fromEntries(
                Object.entries(st.appLabProjects).map(([id, al]: [string, any]) => [
                  id,
                  al?.lastPdf?.dataUrl
                    ? { ...al, lastPdf: { name: al.lastPdf.name, ts: al.lastPdf.ts } }
                    : al,
                ]),
              ),
            },
          };
          base.setItem(name, slim as StorageValue<S>);
        }
      } catch {
        console.warn("[store] localStorage backup skipped: quota exceeded");
      }
    }
  };
  window.addEventListener("pagehide", flush);
  document.addEventListener("visibilitychange", () => {
    if (document.visibilityState === "hidden") flush();
  });
  return {
    getItem: (name) => base.getItem(name),
    setItem: (name, value) => {
      pending = { name, value };
      if (timer) clearTimeout(timer);
      timer = setTimeout(flush, ms);
    },
    removeItem: (name) => {
      if (timer) { clearTimeout(timer); timer = null; }
      pending = null;
      base.removeItem(name);
    },
  };
}

export const useStore = create<StoreState>()(
  persist(
    (set, get) => ({
      userId: null,
      studentName: "",
      profile: newProfile(),
      toasts: [],
      simulationPreview: null,
      setSimulationPreview: (projectId) => set((s) => (s.simulationPreview === projectId ? s : { simulationPreview: projectId })),
      toastCorner: "right",
      pendingGenerations: [],
      assets: {},
      projectHydrated: {},
      projects: {},
      blipCarry: {},
      rightSidebarOpen: false,
      leftSidebarOpen: false,
      chatbotOpen: false,
      costCents: 0,
      pyodideReady: false,
      chatPrefill: null,
      replayIntroFor: null,
      railPulse: { kind: null, seq: 0 },
      pulseRail: (kind) => set((s) => ({ railPulse: { kind, seq: s.railPulse.seq + 1 } })),

      setUser: (userId, studentName) =>
        set((s) => {
          // Seed the profile handle from studentName on first sign-in
          const handle = s.profile.handle || sanitizeHandle(studentName ?? s.studentName);
          return {
            userId,
            studentName: studentName ?? s.studentName,
            profile: { ...s.profile, handle },
          };
        }),

      // ── Profile / gamification ────────────────────────────────
      setHandle: (handle) =>
        set((s) => ({ profile: { ...s.profile, handle: sanitizeHandle(handle) } })),
      setAvatar: (avatarId) =>
        set((s) => ({ profile: { ...s.profile, avatarId } })),
      setStatus: (status) =>
        set((s) => ({ profile: { ...s.profile, status } })),
      setCustomStatus: (customStatus) =>
        set((s) => ({ profile: { ...s.profile, customStatus } })),
      finishOnboarding: () =>
        set((s) => ({ profile: { ...s.profile, onboarded: true } })),
      restartOnboarding: () =>
        set((s) => ({ profile: { ...s.profile, onboarded: false } })),
      setTheme: (theme) => {
        writeGlobalAppearance({ theme });
        set((s) => ({ profile: { ...s.profile, theme } }));
      },
      setDensity: (density) => {
        writeGlobalAppearance({ density });
        set((s) => ({ profile: { ...s.profile, density } }));
      },
      setUseLegacyPopups: (on) =>
        set((s) => ({ profile: { ...s.profile, useLegacyPopups: on } })),

      setUseLegacyGenerate: (on) =>
        set((s) => ({ profile: { ...s.profile, useLegacyGenerate: on } })),

      awardXp: (amount, reason) =>
        set((s) => {
          // A simulation preview lesson is open: nothing in it pays XP (8.1).
          if (s.simulationPreview) return s;
          const oldLevel = levelOf(s.profile.xp);
          const newXp = s.profile.xp + amount;
          const newLevel = levelOf(newXp);
          const toasts: ToastEntry[] = [
            ...s.toasts,
            { id: toastIdSeq++, kind: "xp", amount, reason },
          ];
          if (newLevel > oldLevel) {
            toasts.push({ id: toastIdSeq++, kind: "level", level: newLevel });
          }
          // Level milestone badges
          const newBadges: BadgeId[] = [...s.profile.badges];
          if (newLevel >= 5 && !newBadges.includes("level-5")) {
            newBadges.push("level-5");
            toasts.push({ id: toastIdSeq++, kind: "badge", badgeId: "level-5" });
          }
          if (newLevel >= 10 && !newBadges.includes("level-10")) {
            newBadges.push("level-10");
            toasts.push({ id: toastIdSeq++, kind: "badge", badgeId: "level-10" });
          }
          return { profile: { ...s.profile, xp: newXp, badges: newBadges }, toasts };
        }),

      unlockBadge: (badgeId) =>
        set((s) => {
          if (s.profile.badges.includes(badgeId)) return s;
          return {
            profile: { ...s.profile, badges: [...s.profile.badges, badgeId] },
            toasts: [...s.toasts, { id: toastIdSeq++, kind: "badge", badgeId }],
          };
        }),

      unlockConcepts: (conceptIds, projectId, taskId) =>
        set((s) => {
          if (!conceptIds || conceptIds.length === 0) return s;
          if (s.simulationPreview === projectId) return s;
          const concepts = { ...s.profile.concepts };
          const now = Date.now();
          let changed = false;
          for (const id of conceptIds) {
            const existing = concepts[id];
            if (!existing) {
              concepts[id] = {
                firstUnlockedAt: now,
                seenAt: null,
                projectIds: [projectId],
                taskIds: [taskId],
              };
              changed = true;
            } else {
              const projectIds = existing.projectIds.includes(projectId)
                ? existing.projectIds
                : [...existing.projectIds, projectId];
              const taskIds = existing.taskIds.includes(taskId)
                ? existing.taskIds
                : [...existing.taskIds, taskId];
              if (projectIds !== existing.projectIds || taskIds !== existing.taskIds) {
                concepts[id] = { ...existing, projectIds, taskIds };
                changed = true;
              }
            }
          }
          if (!changed) return s;
          return { profile: { ...s.profile, concepts } };
        }),

      introduceConceptByExploration: (conceptId) =>
        set((s) => {
          if (s.profile.concepts?.[conceptId]) return s; // already known, no-op
          const now = Date.now();
          return {
            profile: {
              ...s.profile,
              concepts: {
                ...s.profile.concepts,
                [conceptId]: {
                  firstUnlockedAt: now,
                  // Already viewed (they opened it), skip the NEW pulse.
                  seenAt: now,
                  projectIds: [],
                  taskIds: [],
                },
              },
            },
          };
        }),

      markConceptsSeen: () =>
        set((s) => {
          const now = Date.now();
          let changed = false;
          const concepts: Record<string, ConceptUnlock> = {};
          for (const [id, c] of Object.entries(s.profile.concepts)) {
            if (c.seenAt === null) {
              concepts[id] = { ...c, seenAt: now };
              changed = true;
            } else {
              concepts[id] = c;
            }
          }
          if (!changed) return s;
          return { profile: { ...s.profile, concepts } };
        }),

      canAfford: (op) => {
        const cost = CREDIT_COST[op] ?? 0;
        return get().profile.credits.balance >= cost;
      },

      spendCredits: (op, reasonOverride) => {
        const cost = CREDIT_COST[op] ?? 0;
        if (cost === 0) return true; // free ops never block
        const s = get();
        if (s.profile.credits.balance < cost) {
          // Surface an out-of-credits toast so callers don't need to.
          set((cur) => ({
            toasts: [...cur.toasts, { id: toastIdSeq++, kind: "credits-empty" }],
          }));
          return false;
        }
        set((cur) => ({
          profile: {
            ...cur.profile,
            credits: { ...cur.profile.credits, balance: cur.profile.credits.balance - cost },
          },
          toasts: [
            ...cur.toasts,
            { id: toastIdSeq++, kind: "credits", delta: -cost, reason: reasonOverride ?? CREDIT_LABEL[op] },
          ],
        }));
        // Server credits: record the spend there too, and take the server's
        // balance as the truth when it answers. The action has already gone
        // ahead on the local check (callers are synchronous); deciding on the
        // server first is the next step, not this one.
        if (s.profile.credits.mode === "server" && isStudentSession()) {
          const key = newCreditKey();
          const setBalance = (balance: unknown) => {
            if (typeof balance !== "number") return;
            set((cur) => ({ profile: { ...cur.profile, credits: { ...cur.profile.credits, balance } } }));
          };
          // never rejects, so a refund chained on it always runs
          const done = apiPlaySpendCredits(op, key, reasonOverride ?? CREDIT_LABEL[op])
            .then((r) => setBalance(r.balance))
            .catch((e) => { if (e?.status === 402) setBalance(e.body?.balance); });
          const keys = (serverSpendKeys[op] ??= []);
          keys.push({ key, done });
          if (keys.length > 20) keys.shift();
        }
        return true;
      },

      refundCredits: (op, reasonOverride) => {
        const cost = CREDIT_COST[op] ?? 0;
        if (cost === 0) return;
        const server = get().profile.credits.mode === "server" && isStudentSession();
        if (server) {
          const spend = serverSpendKeys[op]?.pop();
          if (spend) {
            // only after the spend itself has finished (see serverSpendKeys)
            void spend.done
              .then(() => apiPlayRefundCredits(op, spend.key, reasonOverride))
              .then((r) => set((cur) => ({ profile: { ...cur.profile, credits: { ...cur.profile.credits, balance: r.balance } } })))
              .catch(() => { /* no such spend on the server: the local refund below still shows */ });
          }
        }
        set((cur) => ({
          profile: {
            ...cur.profile,
            credits: {
              ...cur.profile.credits,
              // a server balance can hold granted credits above the starter
              balance: server
                ? cur.profile.credits.balance + cost
                : Math.min(cur.profile.credits.starter, cur.profile.credits.balance + cost),
            },
          },
          toasts: [
            ...cur.toasts,
            { id: toastIdSeq++, kind: "credits", delta: cost, reason: reasonOverride ?? `${CREDIT_LABEL[op]} refunded` },
          ],
        }));
      },

      resetCredits: (starter = STARTER_CREDITS) =>
        set((cur) => ({
          profile: { ...cur.profile, credits: { ...cur.profile.credits, balance: starter, starter } },
          toasts: [
            ...cur.toasts,
            { id: toastIdSeq++, kind: "credits", delta: starter - cur.profile.credits.balance, reason: "Wallet refreshed" },
          ],
        })),

      spendCreditsNow: async (op, key, reasonOverride) => {
        const cost = CREDIT_COST[op] ?? 0;
        if (cost === 0) return "paid";
        if (get().profile.credits.mode !== "server" || !isStudentSession()) return "unavailable";
        const reason = reasonOverride ?? CREDIT_LABEL[op];
        try {
          const r = await apiPlaySpendCredits(op, key, reason);
          set((cur) => ({
            profile: { ...cur.profile, credits: { ...cur.profile.credits, balance: r.balance } },
            // an already-paid key charged nothing, so it shows nothing
            toasts: r.status === "applied"
              ? [...cur.toasts, { id: toastIdSeq++, kind: "credits", delta: -cost, reason }]
              : cur.toasts,
          }));
          return "paid";
        } catch (e) {
          const err = e as { status?: number; body?: { balance?: unknown; error?: unknown } };
          if (err?.status === 402) {
            const balance = err.body?.balance;
            set((cur) => ({
              profile: typeof balance === "number"
                ? { ...cur.profile, credits: { ...cur.profile.credits, balance } }
                : cur.profile,
              toasts: [...cur.toasts, { id: toastIdSeq++, kind: "credits-empty" }],
            }));
            return "insufficient";
          }
          if (err?.status === 503 && err.body?.error === "credits_unavailable") return "unavailable";
          return "error";
        }
      },

      beginAiCharge: (op, reasonOverride) => {
        const s = get();
        if (s.profile.credits.mode !== "server" || !isStudentSession()) {
          return { ok: get().spendCredits(op, reasonOverride) };
        }
        const cost = CREDIT_COST[op] ?? 0;
        if (cost === 0) return { ok: true };
        if (s.profile.credits.balance < cost) {
          set((cur) => ({ toasts: [...cur.toasts, { id: toastIdSeq++, kind: "credits-empty" }] }));
          return { ok: false };
        }
        // shown now; the server's answer replaces it (endAiCharge)
        set((cur) => ({
          profile: { ...cur.profile, credits: { ...cur.profile.credits, balance: cur.profile.credits.balance - cost } },
          toasts: [...cur.toasts, { id: toastIdSeq++, kind: "credits", delta: -cost, reason: reasonOverride ?? CREDIT_LABEL[op] }],
        }));
        return { ok: true, creditKey: newCreditKey() };
      },

      endAiCharge: (op, creditKey, outcome, reasonOverride) => {
        const setBalance = (balance: unknown) => {
          if (typeof balance !== "number") return;
          set((cur) => ({ profile: { ...cur.profile, credits: { ...cur.profile.credits, balance } } }));
        };
        if (!creditKey) {
          // browser wallet: exactly the old spend/refund pair
          if (!outcome.ok) get().refundCredits(op, reasonOverride);
          return;
        }
        if (outcome.ok) {
          setBalance(outcome.balance);
          // that number is the balance at THIS charge; with two calls in
          // flight the earlier one can answer last, so re-read the truth
          void get().loadServerCredits();
          return;
        }
        const err = outcome.error as { status?: number; body?: { balance?: unknown } } | undefined;
        if (err?.status === 402) {
          // refused before any call: the server's balance is the truth. The
          // caller shows the refusal's own sentence, so no second toast.
          setBalance(err.body?.balance);
          return;
        }
        // the call failed after the charge: the server gave it back
        const cost = CREDIT_COST[op] ?? 0;
        if (cost > 0) {
          set((cur) => ({
            profile: { ...cur.profile, credits: { ...cur.profile.credits, balance: cur.profile.credits.balance + cost } },
            toasts: [...cur.toasts, { id: toastIdSeq++, kind: "credits", delta: cost, reason: reasonOverride ?? `${CREDIT_LABEL[op]} refunded` }],
          }));
        }
        void get().loadServerCredits();
      },

      loadServerCredits: async () => {
        if (!isStudentSession()) return;
        try {
          const r = await apiPlayCredits();
          set((cur) => ({
            profile: {
              ...cur.profile,
              credits: { balance: r.balance, starter: Math.max(r.granted, r.balance), mode: "server" },
            },
          }));
        } catch {
          /* 503 credits_unavailable (or offline): keep the browser wallet */
        }
      },

      syncRoleCredits: () =>
        set((cur) => {
          const c = cur.profile.credits;
          // the server owns this balance; loadServerCredits() refreshes it
          if (c.mode === "server" && isStudentSession()) return cur;
          if (isStudentSession()) {
            // student-demo: 25, lifetime. Granted once, never refilled. Migrate
            // an older/larger wallet down to 25 but keep any lower balance
            // (spent stays spent); after that this is a no-op.
            const starter = STUDENT_LIFETIME_CREDITS;
            if (c.mode === "lifetime" && c.starter === starter) return cur;
            return {
              profile: {
                ...cur.profile,
                credits: { balance: Math.min(c.balance, starter), starter, mode: "lifetime" },
              },
            };
          }
          // teacher / admin: 600/day, auto-resets on a new calendar day.
          const starter = TEACHER_DAILY_CREDITS;
          const today = todayStr();
          if (c.mode === "daily" && c.cycleDate === today) {
            // Same day, preserve balance (spent stays spent), just ensure starter.
            if (c.starter === starter) return cur;
            return { profile: { ...cur.profile, credits: { ...c, starter } } };
          }
          // New day (or first run as teacher), grant the full daily budget.
          return {
            profile: {
              ...cur.profile,
              credits: { balance: starter, starter, mode: "daily", cycleDate: today },
            },
          };
        }),

      tickStreak: () =>
        set((s) => {
          const today = todayStr();
          if (s.profile.lastActiveDay === today) return s;
          const yesterday = new Date(Date.now() - 86_400_000).toISOString().slice(0, 10);
          const streakDays =
            s.profile.lastActiveDay === yesterday ? s.profile.streakDays + 1 : 1;
          const toasts = [...s.toasts];
          if (streakDays === 3 && !s.profile.badges.includes("streak-3")) {
            toasts.push({ id: toastIdSeq++, kind: "badge", badgeId: "streak-3" });
          }
          return {
            profile: {
              ...s.profile,
              streakDays,
              lastActiveDay: today,
              badges: streakDays === 3 && !s.profile.badges.includes("streak-3")
                ? [...s.profile.badges, "streak-3"]
                : s.profile.badges,
            },
            toasts,
          };
        }),

      pushToast: (t) =>
        set((s) => ({ toasts: [...s.toasts, { ...t, id: toastIdSeq++ } as ToastEntry] })),
      setToastCorner: (corner) => set({ toastCorner: corner }),
      dismissToast: (id) =>
        set((s) => ({ toasts: s.toasts.filter((t) => t.id !== id) })),

      // ── Pending generation placeholders ─────────────────────────
      startGeneration: (p) => {
        const id = `gen-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
        set((s) => ({
          pendingGenerations: [
            ...s.pendingGenerations,
            { id, startedAt: Date.now(), ...p },
          ],
        }));
        return id;
      },
      failGeneration: (id, error) =>
        set((s) => ({
          pendingGenerations: s.pendingGenerations.map((g) =>
            g.id === id ? { ...g, error } : g,
          ),
        })),
      finishGeneration: (id) =>
        set((s) => ({
          pendingGenerations: s.pendingGenerations.filter((g) => g.id !== id),
        })),
      retryGeneration: (id) =>
        set((s) => ({
          pendingGenerations: s.pendingGenerations.map((g) =>
            g.id === id ? { ...g, error: undefined, startedAt: Date.now() } : g,
          ),
        })),
      acceptArt: (projectId, filename, assetId) =>
        set((s) => {
          const p = s.projects[projectId] ?? newProject(projectId);
          if (p.acceptedArt?.[filename] === assetId) return {};
          return { projects: { ...s.projects, [projectId]: { ...p, acceptedArt: { ...(p.acceptedArt ?? {}), [filename]: assetId } } } };
        }),
      decideArt: (projectId, assetId, decision) =>
        set((s) => {
          const p = s.projects[projectId] ?? newProject(projectId);
          if (p.artDecisions?.[assetId] === decision) return {};
          return { projects: { ...s.projects, [projectId]: { ...p, artDecisions: { ...(p.artDecisions ?? {}), [assetId]: decision } } } };
        }),
      noteArtRequest: (projectId, filename, req) =>
        set((s) => {
          const p = s.projects[projectId] ?? newProject(projectId);
          return { projects: { ...s.projects, [projectId]: { ...p, artRequests: { ...(p.artRequests ?? {}), [filename]: req } } } };
        }),
      setPyodideReady: (ready) => set({ pyodideReady: ready }),
      toggleSidebar: () => set((s) => ({ rightSidebarOpen: !s.rightSidebarOpen })),
      toggleLeftSidebar: () => set((s) => ({ leftSidebarOpen: !s.leftSidebarOpen })),
      toggleChatbot: () => set((s) => ({ chatbotOpen: !s.chatbotOpen })),

      putAsset: (asset) => {
        // Cache it first
        set((s) => ({ assets: { ...s.assets, [asset.id]: asset } }));
        // Award XP + badge for new asset (skip if it's just being re-cached)
        const existing = get().assets[asset.id];
        if (existing && existing.created_at === asset.created_at) return;
        get().awardXp(XP_AWARDS.assetCreated, `Created ${asset.kind}`);
        if (asset.source === "ai-image") get().unlockBadge("first-image");
        if (asset.source === "ai-video") get().unlockBadge("first-video");
        if (asset.kind === "pdf")        get().unlockBadge("first-pdf");
        get().tickStreak();
      },
      putAssets: (assets) =>
        set((s) => {
          const next = { ...s.assets };
          for (const a of assets) next[a.id] = a;
          return { assets: next };
        }),

      removeAsset: (assetId) =>
        set((s) => {
          // Drop from the assets cache
          const removedName = s.assets[assetId]?.filename;
          const nextAssets = { ...s.assets };
          delete nextAssets[assetId];
          // Strip from every project's assetIds/outputIds
          const nextProjects: Record<string, ProjectStateLocal> = {};
          for (const [pid, p] of Object.entries(s.projects)) {
            const a = p.assetIds.filter((id) => id !== assetId);
            const o = p.outputIds.filter((id) => id !== assetId);
            const touched = a.length !== p.assetIds.length || o.length !== p.outputIds.length;
            // Deleting an output also destroys the stored-content evidence for
            // its name. Duplicate rows can share one storage object and the
            // delete removes that object, so a surviving same-name row does not
            // mean the bytes we hashed are still there. Without this, the gate
            // reads a stale hash as proof and refuses to re-save the learner's
            // work.
            let hashes = p.outputHashes;
            if (touched && removedName && hashes && removedName in hashes) {
              hashes = { ...hashes };
              delete hashes[removedName];
            }
            // Removing a picture removes any decision about it. A kept id with no
            // row behind it would keep "the one you chose" pointing at nothing,
            // and the Files tags and the rail card would describe a picture that
            // is gone. (The step's completion is not revoked: no flow un-marks.)
            let acceptedArt = p.acceptedArt;
            if (touched && acceptedArt && Object.values(acceptedArt).includes(assetId)) {
              acceptedArt = Object.fromEntries(Object.entries(acceptedArt).filter(([, id]) => id !== assetId));
            }
            let artDecisions = p.artDecisions;
            if (touched && artDecisions && assetId in artDecisions) {
              artDecisions = { ...artDecisions };
              delete artDecisions[assetId];
            }
            nextProjects[pid] = touched
              ? { ...p, assetIds: a, outputIds: o, outputHashes: hashes, acceptedArt, artDecisions }
              : p;
          }
          return { assets: nextAssets, projects: nextProjects };
        }),

      ensureProject: (projectId) => {
        if (get().projects[projectId]) return;
        set((s) => ({ projects: { ...s.projects, [projectId]: newProject(projectId) } }));
      },

      resetProject: (projectId) => {
        // Replace project state with a fresh one. Also scrub every
        // profile.concepts entry that this project introduced, without
        // this, the global Concepts page kept claiming the kid had
        // 'introduced' events / sequencing / loops / etc. through Robo
        // even after she Refreshed her sandbox Robo to a clean slate,
        // misrepresenting actual progress. A concept earned in OTHER
        // projects is preserved (we just remove projectId from its
        // projectIds list); a concept only this project introduced gets
        // deleted entirely. Server save fires via the debounced
        // subscribe at the bottom of this file.
        set((s) => {
          const concepts = { ...s.profile.concepts };
          for (const id of Object.keys(concepts)) {
            const c = concepts[id];
            if (!c) continue;
            const projectIds = c.projectIds.filter((p) => p !== projectId);
            const taskIds = c.taskIds.filter((t) => {
              // Drop task ids only if they came from this project. We don't
              // track per-task projectId so we conservatively keep all
              // taskIds when other projects still reference the concept;
              // if no other project remains, the concept gets deleted
              // entirely below anyway.
              return projectIds.length > 0;
            });
            if (projectIds.length === 0) {
              delete concepts[id];
            } else if (projectIds.length !== c.projectIds.length) {
              concepts[id] = { ...c, projectIds, taskIds };
            }
          }
          // The server UNIONS a Doodle lesson's puzzle records, so an empty
          // project alone would not clear them: bump the reset counter, the
          // explicit signal it honours (api/_utils/doodleRecords.ts).
          const fresh = projectId.startsWith("doodle-")
            ? { ...newProject(projectId), doodleRecords: [], doodleRecordsEpoch: (s.projects[projectId]?.doodleRecordsEpoch ?? 0) + 1 }
            : newProject(projectId);
          return {
            projects: { ...s.projects, [projectId]: fresh },
            profile: { ...s.profile, concepts },
          };
        });
        // Quick-check answers live in their own localStorage bucket (not the
        // store), so clear them here too, otherwise a reset lesson's quiz
        // stays answered and its XP can't be re-earned.
        clearQuizProgress(projectId);
        clearPreviewStorage(projectId);
        // Flush immediately (not just via the debounced subscribe) so the
        // server CLEARS completed_at right away. Otherwise a load fired before
        // the debounce lands re-hydrates the stale timestamp and the project
        // snaps back from "in progress" to "completed".
        // WIPE-GUARD (P1.1): a reset is a deliberate clear — allow the empty
        // write through even if this project was never loaded this session.
        beginResetIntent(projectId);
        void get().saveProject(projectId).finally(() => endResetIntent(projectId));
      },

      setCurrentTask: (projectId, taskId) =>
        set((s) => {
          const p = s.projects[projectId] ?? newProject(projectId);
          return { projects: { ...s.projects, [projectId]: { ...p, currentTaskId: taskId } } };
        }),

      markTaskComplete: (projectId, taskId) => {
        // A simulation preview (8.1) records no completion, XP, streak or event.
        if (get().simulationPreview === projectId) return;
        let firstCode = false;
        let awardXpThisCall = false;
        let newlyDone = false;
        set((s) => {
          const p = s.projects[projectId] ?? newProject(projectId);
          // A revised step (lib/taskRevision): record the revision it was
          // completed at. Re-completing a step done at an OLD revision only
          // updates that record; XP stays paid once (xpAwardedTaskIds).
          const rev = taskRevisionOf(projectId, taskId);
          if (p.completedTaskIds.includes(taskId)) {
            if (!rev || p.taskRevisions?.[taskId] === rev) return s;
            return { projects: { ...s.projects, [projectId]: { ...p, taskRevisions: { ...(p.taskRevisions ?? {}), [taskId]: rev } } } };
          }
          newlyDone = true;
          // First-ever completed task (across all projects) = first-code badge
          const anyCompleted = Object.values(s.projects).some((proj) => proj.completedTaskIds.length > 0);
          if (!anyCompleted) firstCode = true;
          // Only credit XP if we haven't already paid out for this task in
          // the project (idempotent across toggle-done / toggle-undone).
          const alreadyPaid = (p.xpAwardedTaskIds ?? []).includes(taskId);
          awardXpThisCall = !alreadyPaid;
          return {
            projects: {
              ...s.projects,
              [projectId]: {
                ...p,
                completedTaskIds: [...p.completedTaskIds, taskId],
                ...(rev ? { taskRevisions: { ...(p.taskRevisions ?? {}), [taskId]: rev } } : {}),
                xpAwardedTaskIds: alreadyPaid
                  ? p.xpAwardedTaskIds
                  : [...(p.xpAwardedTaskIds ?? []), taskId],
              },
            },
          };
        });
        if (awardXpThisCall) get().awardXp(XP_AWARDS.taskComplete, "Task complete");
        if (firstCode) get().unlockBadge("first-code");
        get().tickStreak();
        // "A child just finished this step, here, now." Hydration and server
        // merges never come through markTaskComplete, so listeners (lesson
        // milestones) can tell a live completion from stored progress without
        // guessing from which step is current.
        if (newlyDone && typeof window !== "undefined") {
          window.dispatchEvent(new CustomEvent(TASK_COMPLETE_EVENT, { detail: { projectId, taskId } }));
        }
      },

      unmarkTaskComplete: (projectId, taskId) =>
        set((s) => {
          const p = s.projects[projectId];
          if (!p || !p.completedTaskIds.includes(taskId)) return s;
          return {
            projects: {
              ...s.projects,
              [projectId]: {
                ...p,
                completedTaskIds: p.completedTaskIds.filter((id) => id !== taskId),
              },
            },
          };
        }),

      setCode: (projectId, taskId, code) =>
        set((s) => {
          const p = s.projects[projectId] ?? newProject(projectId);
          return {
            projects: {
              ...s.projects,
              [projectId]: { ...p, codeBuffers: { ...p.codeBuffers, [taskId]: code } },
            },
          };
        }),

      deleteCodeFile: (projectId, taskId) =>
        set((s) => {
          // Only user-created files can be removed. Lesson-default tasks
          // belong to the lesson JSON; the workspace already prevents the
          // delete UI from showing on those.
          if (!taskId.startsWith("code:")) return s;
          const p = s.projects[projectId];
          if (!p || !(taskId in (p.codeBuffers ?? {}))) return s;
          const nextBuffers: Record<string, string> = { ...p.codeBuffers };
          delete nextBuffers[taskId];
          return {
            projects: { ...s.projects, [projectId]: { ...p, codeBuffers: nextBuffers } },
          };
        }),

      setNotes: (projectId, taskId, notes) =>
        set((s) => {
          const p = s.projects[projectId] ?? newProject(projectId);
          return {
            projects: {
              ...s.projects,
              [projectId]: { ...p, notesPerTask: { ...(p.notesPerTask ?? {}), [taskId]: notes } },
            },
          };
        }),

      noteTrayMisses: (projectId, misses) =>
        set((s) => {
          if (!misses.length) return {};
          const p = s.projects[projectId] ?? newProject(projectId);
          const next = { ...(p.trainerMisses ?? {}) };
          for (const m of misses) {
            next[m.cardId] = { n: (next[m.cardId]?.n ?? 0) + 1, gotEmoji: m.gotEmoji, expEmoji: m.expEmoji };
          }
          return { projects: { ...s.projects, [projectId]: { ...p, trainerMisses: next } } };
        }),

      noteGhostGrid: (projectId, grid) =>
        set((s) => {
          const p = s.projects[projectId] ?? newProject(projectId);
          return { projects: { ...s.projects, [projectId]: { ...p, ghostGrid: grid } } };
        }),

      agentLabUpdate: (projectId, fn) =>
        set((s) => {
          const p = s.projects[projectId] ?? newProject(projectId);
          const next = fn(p.agentLab ?? {});
          return { projects: { ...s.projects, [projectId]: { ...p, agentLab: capAgentLab(next) } } };
        }),

      noteGhostJournal: (projectId, entries) =>
        set((s) => {
          if (!entries.length) return {};
          const p = s.projects[projectId] ?? newProject(projectId);
          const next = { ...(p.ghostJournal ?? {}) };
          for (const { cardId, ...row } of entries) next[cardId] = row;
          return { projects: { ...s.projects, [projectId]: { ...p, ghostJournal: next } } };
        }),

      noteTrainerScore: (projectId, taskId, right) =>
        set((s) => {
          const p = s.projects[projectId] ?? newProject(projectId);
          const best = Math.max(p.trainerBest?.[taskId] ?? -1, right);
          return {
            projects: {
              ...s.projects,
              [projectId]: {
                ...p,
                trainerBest: { ...(p.trainerBest ?? {}), [taskId]: best },
                trainerLast: { ...(p.trainerLast ?? {}), [taskId]: right },
              },
            },
          };
        }),

      addAiStudioDrawing: (projectId, classId, b64) =>
        set((s) => {
          const p = s.projects[projectId] ?? newProject(projectId);
          // Capped: a child can draw all lesson, and this rides in the project
          // blob. The newest 24 are plenty to seed a later bench.
          const next = [...(p.aiStudioDrawings ?? []), { classId, b64 }].slice(-24);
          return { projects: { ...s.projects, [projectId]: { ...p, aiStudioDrawings: next } } };
        }),

      hatchApply: (projectId, fn) =>
        set((s) => {
          const p = s.projects[projectId] ?? newProject(projectId);
          const next = fn(p.hatch ?? emptyHatchLedger(projectId));
          if (next === p.hatch) return {};
          return { projects: { ...s.projects, [projectId]: { ...p, hatch: next } } };
        }),

      doodleApply: (projectId, fn) =>
        set((s) => {
          const p = s.projects[projectId] ?? newProject(projectId);
          const next = fn(p.doodle ?? emptyLedger(projectId));
          if (next === p.doodle) return {};
          return { projects: { ...s.projects, [projectId]: { ...p, doodle: next } } };
        }),

      saveDoodleRecord: (projectId, taskId, evidence) => {
        const p = get().projects[projectId] ?? newProject(projectId);
        const rec = toRecord(taskId, evidence, p.doodleRecordsEpoch ?? 0);
        if ("error" in rec) return rec.error;
        const r = upsertRecord(p.doodleRecords, rec);
        if (!r.ok) return r.reason;
        set((s) => ({ projects: { ...s.projects, [projectId]: { ...(s.projects[projectId] ?? newProject(projectId)), doodleRecords: r.list } } }));
        return null;
      },

      setCharacterField: (projectId, key, value) =>
        set((s) => {
          const p = s.projects[projectId] ?? newProject(projectId);
          return {
            projects: {
              ...s.projects,
              [projectId]: { ...p, characterSheet: { ...(p.characterSheet ?? {}), [key]: value } },
            },
          };
        }),

      setAppLabBlocks: (projectId, blocks, taskId) =>
        set((s) => {
          const p = s.projects[projectId] ?? newProject(projectId);
          const prev = p.appLabProjects?.[projectId] ?? { lastSaved: 0 };
          // When a taskId is given (per-task retention), also stamp this task's
          // own snapshot. `blocks` still mirrors the current task so the
          // server payload + blocks_by_task stay clean per level.
          const blocksByTask = taskId
            ? { ...(prev.blocksByTask ?? {}), [taskId]: blocks }
            : prev.blocksByTask;
          return {
            projects: {
              ...s.projects,
              [projectId]: {
                ...p,
                appLabProjects: {
                  ...(p.appLabProjects ?? {}),
                  [projectId]: { ...prev, blocks, blocksByTask, ...(taskId ? { blocksTaskId: taskId } : {}), lastSaved: Date.now() },
                },
              },
            },
          };
        }),

      setAppLabPet: (projectId, petSpriteUrl) =>
        set((s) => {
          const p = s.projects[projectId] ?? newProject(projectId);
          const prev = p.appLabProjects?.[projectId] ?? { lastSaved: 0 };
          return {
            projects: {
              ...s.projects,
              [projectId]: {
                ...p,
                appLabProjects: {
                  ...(p.appLabProjects ?? {}),
                  [projectId]: { ...prev, petSpriteUrl, lastSaved: Date.now() },
                },
              },
            },
          };
        }),

      setLastPdf: (projectId, pdf) =>
        set((s) => {
          const p = s.projects[projectId] ?? newProject(projectId);
          const prev = p.appLabProjects?.[projectId] ?? { lastSaved: 0 };
          return {
            projects: {
              ...s.projects,
              [projectId]: {
                ...p,
                appLabProjects: {
                  ...(p.appLabProjects ?? {}),
                  [projectId]: { ...prev, lastPdf: pdf, lastSaved: Date.now() },
                },
              },
            },
          };
        }),

      setWorkshopSlotFill: (projectId, slot, fill) =>
        set((s) => {
          const p = s.projects[projectId] ?? newProject(projectId);
          const prev = p.appLabProjects?.[projectId] ?? { lastSaved: 0 };
          const existing = prev.workshopFills ?? {};
          return {
            projects: {
              ...s.projects,
              [projectId]: {
                ...p,
                appLabProjects: {
                  ...(p.appLabProjects ?? {}),
                  [projectId]: {
                    ...prev,
                    workshopFills: { ...existing, [slot]: fill },
                    lastSaved: Date.now(),
                  },
                },
              },
            },
          };
        }),

      addRescuedFriend: (projectId, friendId) =>
        set((s) => {
          const p = s.projects[projectId] ?? newProject(projectId);
          const prev = p.appLabProjects?.[projectId] ?? { lastSaved: 0 };
          const existing = prev.rescuedFriends ?? [];
          if (existing.includes(friendId)) return s; // no-op, idempotent
          return {
            projects: {
              ...s.projects,
              [projectId]: {
                ...p,
                appLabProjects: {
                  ...(p.appLabProjects ?? {}),
                  [projectId]: {
                    ...prev,
                    rescuedFriends: [...existing, friendId],
                    lastSaved: Date.now(),
                  },
                },
              },
            },
          };
        }),

      markCheckpointSeen: (projectId, checkpointId) =>
        set((s) => {
          const p = s.projects[projectId] ?? newProject(projectId);
          const seen = p.checkpointsSeen ?? [];
          if (seen.includes(checkpointId)) return s;
          return {
            projects: {
              ...s.projects,
              [projectId]: { ...p, checkpointsSeen: [...seen, checkpointId] },
            },
          };
        }),

      markTaskWon: (projectId, taskId) =>
        set((s) => {
          if (s.simulationPreview === projectId) return s;
          const p = s.projects[projectId] ?? newProject(projectId);
          const won = p.wonTaskIds ?? [];
          if (won.includes(taskId)) return s;
          return {
            projects: {
              ...s.projects,
              [projectId]: { ...p, wonTaskIds: [...won, taskId] },
            },
          };
        }),

      markIntroSeen: (projectId) =>
        set((s) => {
          const p = s.projects[projectId] ?? newProject(projectId);
          if (p.introSeen) return s;
          return {
            projects: { ...s.projects, [projectId]: { ...p, introSeen: true } },
          };
        }),

      requestReplayIntro: (projectId) => set({ replayIntroFor: projectId }),
      clearReplayIntro: () => set({ replayIntroFor: null }),

      appendChat: (projectId, msg) =>
        set((s) => {
          const p = s.projects[projectId] ?? newProject(projectId);
          return {
            projects: {
              ...s.projects,
              [projectId]: { ...p, chatMessages: [...(p.chatMessages ?? []), msg] },
            },
          };
        }),

      clearChat: (projectId) =>
        set((s) => {
          const p = s.projects[projectId];
          if (!p) return s;
          return {
            projects: { ...s.projects, [projectId]: { ...p, chatMessages: [] } },
          };
        }),

      requestChatPrefill: (projectId, text, autoSend = true) =>
        set({ chatPrefill: { projectId, text, autoSend } }),

      consumeChatPrefill: () => set({ chatPrefill: null }),

      addWhiteboardSnapshot: async (projectId, dataUrl, taskId) => {
        const ts = Date.now();
        const filename = `snap-${ts}.png`;
        const dataBase64 = dataUrl.replace(/^data:image\/png;base64,/, "");
        let url: string;
        try {
          const r = await apiUploadSnapshot({ projectId, filename, dataBase64 });
          url = r.url;
        } catch (e: any) {
          // Caller surfaces the user-visible failure (e.g. WhiteboardPanel
          // flips its "📸 Saving…" status to "📸 Save failed"). We just
          // log + bail; the snapshot is dropped so localStorage doesn't
          // hold orphaned dataUrls.
          console.error("[store] addWhiteboardSnapshot failed:", e);
          throw e;
        }
        set((s) => {
          const p = s.projects[projectId] ?? newProject(projectId);
          const snap = { url, ts, taskId };
          return {
            projects: {
              ...s.projects,
              [projectId]: {
                ...p,
                whiteboardSnapshots: [...(p.whiteboardSnapshots ?? []), snap],
                // also auto-append a markdown image to the task's notes so it's
                // immediately scannable in the Notes panel
                notesPerTask: taskId
                  ? {
                      ...(p.notesPerTask ?? {}),
                      [taskId]:
                        ((p.notesPerTask ?? {})[taskId] ?? "") +
                        `\n\n![whiteboard ${new Date(snap.ts).toLocaleTimeString()}](${url})\n`,
                    }
                  : p.notesPerTask,
              },
            },
          };
        });
      },

      addAssetToProject: (projectId, assetId) =>
        set((s) => {
          const p = s.projects[projectId] ?? newProject(projectId);
          if (p.assetIds.includes(assetId)) return s;
          return {
            projects: {
              ...s.projects,
              // Idempotent: a retry or a hydration can hand back an id already in
              // the list, and appending it again would make the newest-first
              // loader see a duplicate.
              [projectId]: { ...p, assetIds: p.assetIds.includes(assetId) ? p.assetIds : [...p.assetIds, assetId] },
            },
          };
        }),

      forgetOutputHash: (projectId, filename) =>

        set((s) => {

          const p = s.projects[projectId];

          if (!p?.outputHashes || !(filename in p.outputHashes)) return {};

          const next = { ...p.outputHashes };

          delete next[filename];

          return { projects: { ...s.projects, [projectId]: { ...p, outputHashes: next } } };

        }),


      noteOutputHash: (projectId, filename, hash) =>

        set((s) => {

          const p = s.projects[projectId] ?? newProject(projectId);

          if (p.outputHashes?.[filename] === hash) return {};

          return {

            projects: {

              ...s.projects,

              [projectId]: { ...p, outputHashes: { ...(p.outputHashes ?? {}), [filename]: hash } },

            },

          };

        }),


      addOutputToProject: (projectId, assetId) =>
        set((s) => {
          const p = s.projects[projectId] ?? newProject(projectId);
          if (p.outputIds.includes(assetId)) return s;
          return {
            projects: {
              ...s.projects,
              [projectId]: { ...p, outputIds: [...p.outputIds, assetId] },
            },
          };
        }),

      bumpCost: (projectId, cents) =>
        set((s) => {
          const p = s.projects[projectId] ?? newProject(projectId);
          return {
            costCents: s.costCents + cents,
            projects: {
              ...s.projects,
              [projectId]: { ...p, totalCostCents: p.totalCostCents + cents },
            },
          };
        }),

      markProjectComplete: (projectId) => {
        if (get().simulationPreview === projectId) return;
        let firstProject = false;
        // Only pay out XP on the call that ACTUALLY ships the project. A finale
        // can now be reached by more than one control (the wrap CTA, the board
        // "Finish" button, and the last-step checkbox), so an unguarded award
        // would inflate XP on repeat calls — mirror markTaskComplete's guard.
        let awardXpThisCall = false;
        set((s) => {
          const p = s.projects[projectId] ?? newProject(projectId);
          if (p.completedAt) return s;
          awardXpThisCall = true;
          const anyCompleted = Object.values(s.projects).some((proj) => proj.completedAt);
          if (!anyCompleted) firstProject = true;
          return {
            projects: {
              ...s.projects,
              [projectId]: { ...p, completedAt: Date.now() },
            },
          };
        });
        if (awardXpThisCall) get().awardXp(XP_AWARDS.projectComplete, "Project shipped");
        if (firstProject) get().unlockBadge("first-project");
      },

      markCompletionCelebrated: (projectId) =>
        set((s) => {
          const p = s.projects[projectId];
          if (!p || p.celebratedCompletionAt === p.completedAt) return s;
          return {
            projects: {
              ...s.projects,
              [projectId]: { ...p, celebratedCompletionAt: p.completedAt },
            },
          };
        }),

      markMilestoneCelebrated: (projectId, taskId) =>
        set((s) => {
          const p = s.projects[projectId];
          const done = p?.celebratedMilestoneIds ?? [];
          if (!p || done.includes(taskId)) return s;
          return {
            projects: {
              ...s.projects,
              [projectId]: { ...p, celebratedMilestoneIds: [...done, taskId] },
            },
          };
        }),

      taskAttemptCount: (projectId, taskId) =>
        get().projects[projectId]?.taskAttempts?.[taskId] ?? 0,

      noteCodeRun: (projectId, taskId, run) =>
        set((s) => {
          const proj = s.projects[projectId] ?? newProject(projectId);
          const prev = proj.codeRuns?.[taskId];
          return {
            projects: {
              ...s.projects,
              [projectId]: {
                ...proj,
                codeRuns: { ...(proj.codeRuns ?? {}), [taskId]: clampCodeRun({ ...run, n: (prev?.n ?? 0) + 1, at: Date.now() }) },
              },
            },
          };
        }),

      noteBoard: (projectId, taskId, lines) =>
        set((s) => {
          const proj = s.projects[projectId] ?? newProject(projectId);
          return {
            projects: {
              ...s.projects,
              [projectId]: {
                ...proj,
                boardRecords: { ...(proj.boardRecords ?? {}), [taskId]: clampBoard({ at: Date.now(), lines }) },
              },
            },
          };
        }),

      bumpTaskAttempt: (projectId, taskId) => {
        const p = get().projects[projectId];
        const next = (p?.taskAttempts?.[taskId] ?? 0) + 1;
        set((s) => {
          const proj = s.projects[projectId] ?? newProject(projectId);
          return {
            projects: {
              ...s.projects,
              [projectId]: {
                ...proj,
                taskAttempts: { ...proj.taskAttempts, [taskId]: next },
              },
            },
          };
        });
        return next;
      },

      startTimer: (projectId, taskId) =>
        set((s) => {
          const p = s.projects[projectId] ?? newProject(projectId);
          if (p.taskTimings[taskId]?.startedAt) return s;
          return {
            projects: {
              ...s.projects,
              [projectId]: {
                ...p,
                taskTimings: {
                  ...p.taskTimings,
                  [taskId]: { startedAt: Date.now(), completedAt: null, elapsedMs: 0 },
                },
              },
            },
          };
        }),

      stopTimer: (projectId, taskId) =>
        set((s) => {
          const p = s.projects[projectId] ?? newProject(projectId);
          const t = p.taskTimings[taskId];
          if (!t || t.completedAt) return s;
          const now = Date.now();
          const elapsedMs = now - t.startedAt;
          return {
            projects: {
              ...s.projects,
              [projectId]: {
                ...p,
                totalElapsedMs: p.totalElapsedMs + elapsedMs,
                taskTimings: {
                  ...p.taskTimings,
                  [taskId]: { ...t, completedAt: now, elapsedMs },
                },
              },
            },
          };
        }),

      loadProject: async (projectId) => {
        // Always ensure local row exists first so persisted state survives.
        get().ensureProject(projectId);
        // ── Student session: progress lives in student_progress.extra
        // (full state blob), keyed by the play token, not /api/state.
        const roomCtx = getRoomContext();
        if (roomCtx && !isStudentSession()) {
          try {
            const { progress } = await apiGetRoomTeacherProgress(roomCtx);
            const serverState = (progress?.extra ?? null) as Partial<ProjectStateLocal> | null;
            if (serverState && progress?.project_id === projectId) {
              set((s) => {
                const local = s.projects[projectId];
                const union = <T,>(a: T[] = [], b: T[] = []): T[] =>
                  Array.from(new Set([...a, ...b]));
                // after a reset on one side (doodle lessons), only the newer side's progress counts
                const side = progressSide(serverState, local);
                const merged: ProjectStateLocal = {
                  ...(local ?? newProject(projectId)),
                  ...serverState,
                  projectId,
                  completedTaskIds: side === "server" ? serverState.completedTaskIds ?? [] : side === "local" ? local?.completedTaskIds ?? [] : union(local?.completedTaskIds, serverState.completedTaskIds),
                  ...(side === "local" ? { wonTaskIds: local?.wonTaskIds ?? [], xpAwardedTaskIds: local?.xpAwardedTaskIds ?? [] } : {}),
                  codeBuffers: { ...(serverState.codeBuffers ?? {}), ...(local?.codeBuffers ?? {}) },
                  taskTimings: { ...(serverState.taskTimings ?? {}), ...(local?.taskTimings ?? {}) },
                  notesPerTask: { ...(serverState.notesPerTask ?? {}), ...(local?.notesPerTask ?? {}) },
                  codeRuns: mergeLatest(serverState.codeRuns, local?.codeRuns),
                  boardRecords: mergeLatest(serverState.boardRecords, local?.boardRecords),
                  characterSheet: { ...(serverState.characterSheet ?? {}), ...(local?.characterSheet ?? {}) },
                  // AI-picture decisions: local wins per key (see the sandbox merge).
                  acceptedArt: { ...(serverState.acceptedArt ?? {}), ...(local?.acceptedArt ?? {}) },
                  artDecisions: { ...(serverState.artDecisions ?? {}), ...(local?.artDecisions ?? {}) },

                  agentLab: mergeAgentLab(serverState.agentLab, local?.agentLab),
                  artRequests: { ...(serverState.artRequests ?? {}), ...(local?.artRequests ?? {}) },
                  aiStudioDrawings: mergeBlipCardSlots(serverState.aiStudioDrawings, local?.aiStudioDrawings),
                  // Module 7's trainer slots (lib/blipCarry mergeTrainerSlots).
                  ...mergeTrainerSlots(serverState as BlipSlots, local as BlipSlots | undefined),
                  doodle: side === "server" ? serverState.doodle : side === "local" ? local?.doodle : mergeDoodleLedger(serverState.doodle, local?.doodle, projectId),
                  ...mergeRecordsState(serverState, local),
                  hatch: mergeHatchLedger(serverState.hatch, local?.hatch, projectId),
                  taskRevisions: side === "server" ? serverState.taskRevisions : side === "local" ? local?.taskRevisions : mergeTaskRevisions(serverState.taskRevisions, local?.taskRevisions),
                  // `...serverState` above would take the server's map whole,
                  // resurrecting evidence a local deletion or failed save had
                  // invalidated. Absence of a local key is treated as
                  // invalidation on any device that has state for this project.
                  outputHashes: reconcileOutputHashes(
                    mergeStoredHashes(local?.outputHashes, serverState.outputHashes, !!local),
                    union(local?.outputIds, serverState.outputIds),
                    s.assets,
                  ),
                  totalElapsedMs: Math.max(local?.totalElapsedMs ?? 0, serverState.totalElapsedMs ?? 0),
                  appLabProjects: mergeAppLabProjects(local?.appLabProjects, serverState.appLabProjects),
                };
                return { projects: { ...s.projects, [projectId]: merged } };
              });
            }
          } catch (e) {
            console.warn("[store] teacher room loadProject failed, using local:", e);
          }
          markHydrated(projectId); // wipe-guard: safe to persist after load settles
          set((s) => ({ projectHydrated: { ...s.projectHydrated, [projectId]: true } }));
          return;
        }
        if (isStudentSession()) {
          try {
            const { progress } = await apiPlayProgressGet(projectId);
            const serverState = (progress?.extra ?? null) as Partial<ProjectStateLocal> | null;
            if (serverState && progress?.project_id === projectId) {
              set((s) => {
                const local = s.projects[projectId];
                const union = <T,>(a: T[] = [], b: T[] = []): T[] =>
                  Array.from(new Set([...a, ...b]));
                // after a reset on one side (doodle lessons), only the newer side's progress counts
                const side = progressSide(serverState, local);
                const merged: ProjectStateLocal = {
                  ...(local ?? newProject(projectId)),
                  ...serverState,
                  projectId,
                  completedTaskIds: side === "server" ? serverState.completedTaskIds ?? [] : side === "local" ? local?.completedTaskIds ?? [] : union(local?.completedTaskIds, serverState.completedTaskIds),
                  ...(side === "local" ? { wonTaskIds: local?.wonTaskIds ?? [], xpAwardedTaskIds: local?.xpAwardedTaskIds ?? [] } : {}),
                  codeBuffers: { ...(serverState.codeBuffers ?? {}), ...(local?.codeBuffers ?? {}) },
                  taskTimings: { ...(serverState.taskTimings ?? {}), ...(local?.taskTimings ?? {}) },
                  notesPerTask: { ...(serverState.notesPerTask ?? {}), ...(local?.notesPerTask ?? {}) },
                  codeRuns: mergeLatest(serverState.codeRuns, local?.codeRuns),
                  boardRecords: mergeLatest(serverState.boardRecords, local?.boardRecords),
                  characterSheet: { ...(serverState.characterSheet ?? {}), ...(local?.characterSheet ?? {}) },
                  // AI-picture decisions: local wins per key (see the sandbox merge).
                  acceptedArt: { ...(serverState.acceptedArt ?? {}), ...(local?.acceptedArt ?? {}) },
                  artDecisions: { ...(serverState.artDecisions ?? {}), ...(local?.artDecisions ?? {}) },

                  agentLab: mergeAgentLab(serverState.agentLab, local?.agentLab),
                  artRequests: { ...(serverState.artRequests ?? {}), ...(local?.artRequests ?? {}) },
                  aiStudioDrawings: mergeBlipCardSlots(serverState.aiStudioDrawings, local?.aiStudioDrawings),
                  // Module 7's trainer slots (lib/blipCarry mergeTrainerSlots).
                  ...mergeTrainerSlots(serverState as BlipSlots, local as BlipSlots | undefined),
                  doodle: side === "server" ? serverState.doodle : side === "local" ? local?.doodle : mergeDoodleLedger(serverState.doodle, local?.doodle, projectId),
                  ...mergeRecordsState(serverState, local),
                  hatch: mergeHatchLedger(serverState.hatch, local?.hatch, projectId),
                  taskRevisions: side === "server" ? serverState.taskRevisions : side === "local" ? local?.taskRevisions : mergeTaskRevisions(serverState.taskRevisions, local?.taskRevisions),
                  // `...serverState` above would take the server's map whole,
                  // resurrecting evidence a local deletion or failed save had
                  // invalidated. Absence of a local key is treated as
                  // invalidation on any device that has state for this project.
                  outputHashes: reconcileOutputHashes(
                    mergeStoredHashes(local?.outputHashes, serverState.outputHashes, !!local),
                    union(local?.outputIds, serverState.outputIds),
                    s.assets,
                  ),
                  totalElapsedMs: Math.max(local?.totalElapsedMs ?? 0, serverState.totalElapsedMs ?? 0),
                  appLabProjects: mergeAppLabProjects(local?.appLabProjects, serverState.appLabProjects),
                };
                return { projects: { ...s.projects, [projectId]: merged } };
              });
            }
          } catch (e) {
            console.warn("[store] student loadProject failed, using local:", e);
          }
          // Rehydrate the saved OUTPUTS. The blob stores only asset ids and a
          // student's assets have no DB row, so without this the ids restored
          // above resolve to nothing: the Output folder looks empty and the
          // next step cannot open what the last step wrote. Ids are derived
          // server-side from the storage path, so they match the ones already
          // in outputIds. Failure here is not fatal -- the lesson still runs
          // from seed assets, it just cannot see earlier artifacts.
          try {
            const { assets: savedOutputs, complete, library } = await apiPlayListOutputs(projectId);
            const returned = savedOutputs ?? [];
            set((s) => {
              const nextAssets = { ...s.assets };
              for (const a of returned) nextAssets[a.id] = a;
              // The child's AI pictures + uploads: only ids the blob already
              // holds, under THOSE ids (see playLibraryRestore). Without this a
              // reload lost them and the lesson ran on the sample hero.
              const accepted = s.projects[projectId]?.acceptedArt ?? {};
              const nameOf = Object.fromEntries(Object.entries(accepted).map(([fn, id]) => [id, fn]));
              const restored = restoreLibraryAssets(s.projects[projectId]?.assetIds ?? [], library ?? [], nameOf);
              for (const [id, f] of restored) {
                if (nextAssets[id]) continue; // a live record this session wins
                nextAssets[id] = {
                  id,
                  user_id: "",
                  filename: f.filename,
                  storage_path: "",
                  public_url: f.public_url,
                  mime_type: f.mime_type,
                  kind: (f.kind as LibraryAsset["kind"]) ?? "image",
                  source: f.mime_type.startsWith("image/") ? "ai-image" : "upload",
                  source_project_id: projectId,
                  cost_cents: 0,
                  metadata: {},
                  created_at: f.created_at,
                };
              }
              const p = s.projects[projectId] ?? newProject(projectId);
              const nextHashes = { ...(p.outputHashes ?? {}) };
              const returnedIds = new Set(returned.map((a) => a.id));

              // A COMPLETE listing is authoritative: an output the server does
              // not have was deleted, and every trace of it has to go --
              // including its stored-content hash, or the persistence gate
              // would see "these bytes are stored" and skip the identical
              // rerun that is exactly how a learner recovers. An empty list is
              // the case that matters most and is not special.
              //
              // Two things it must NOT do. A TRUNCATED listing only says
              // "here are some of your files", so absence proves nothing and
              // nothing is dropped. And a FAILED request never reaches here at
              // all (it throws to the catch below), so a network blip can never
              // be read as a deletion.
              const isOwnOutput = (id: string) => id.startsWith("play-out-");
              const keptIds = complete
                ? p.outputIds.filter((id) => (isOwnOutput(id) ? returnedIds.has(id) : true))
                : p.outputIds;
              for (const id of complete ? p.outputIds.filter((id2) => !keptIds.includes(id2)) : []) {
                delete nextAssets[id];
              }
              // Drop stale hashes BY FILENAME, not by looking the id up in the
              // assets cache: that cache is not persisted, so on a fresh page
              // load it is empty and an id-based lookup silently found nothing,
              // leaving the invalidated hash behind. A complete listing is
              // authoritative about which filenames are stored, which is
              // exactly what a hash claims.
              if (complete) {
                const storedNames = new Set(returned.map((a) => a.filename));
                for (const fn of Object.keys(nextHashes)) {
                  if (!storedNames.has(fn)) delete nextHashes[fn];
                }
              }
              const outputIds = Array.from(new Set([...keptIds, ...returned.map((a) => a.id)]));
              return {
                assets: nextAssets,
                projects: {
                  ...s.projects,
                  [projectId]: { ...p, outputIds, outputHashes: Object.keys(nextHashes).length ? nextHashes : undefined },
                },
              };
            });
          } catch (e) {
            console.warn("[store] student outputs rehydrate failed:", e);
          }
          markHydrated(projectId); // wipe-guard: safe to persist after load settles
          set((s) => ({ projectHydrated: { ...s.projectHydrated, [projectId]: true } }));
          return;
        }
        try {
          const { projectState } = await apiGetState(projectId);
          if (!projectState?.state) {
            markHydrated(projectId);
            set((s) => ({ projectHydrated: { ...s.projectHydrated, [projectId]: true } }));
            return;
          }
          // Merge server state in. Per-field rules:
          //   assetIds + outputIds + completedTaskIds → UNION (preserve everything)
          //   codeBuffers + taskTimings              → key-merge, local wins
          //   currentTaskId                          → server (last-write)
          //   totalElapsedMs / totalCostCents        → max
          //   startedAt                              → earliest
          //   completedAt                            → set if either is set
          set((s) => {
            const local = s.projects[projectId];
            const serverState = (projectState.state as Partial<ProjectStateLocal>) ?? {};
            const union = <T,>(a: T[] = [], b: T[] = []): T[] =>
              Array.from(new Set([...a, ...b]));
            const localStartedAt = local?.startedAt ?? Date.now();
            const serverStartedAt = new Date(projectState.started_at).getTime();
            const serverCompletedAt = projectState.completed_at
              ? new Date(projectState.completed_at).getTime()
              : null;
            const merged: ProjectStateLocal = {
              projectId,
              currentTaskId: serverState.currentTaskId ?? local?.currentTaskId,
              completedTaskIds: union(local?.completedTaskIds, serverState.completedTaskIds),
              assetIds:        union(local?.assetIds,        serverState.assetIds),
              outputIds:       union(local?.outputIds,       serverState.outputIds),
              // Stored-content evidence survives hydration, reconciled against
              // the outputs that actually survived. Dropping it entirely (the
              // previous behaviour) re-uploaded every unchanged artifact on
              // each reload; copying it blindly would resurrect a hash for an
              // output another device deleted.
              outputHashes: reconcileOutputHashes(
                // NOT a spread-merge: a locally deleted key is not a tombstone,
                // so an older server blob would resurrect evidence that a
                // deletion or failed save had just invalidated.
                mergeStoredHashes(local?.outputHashes, serverState.outputHashes, !!local),
                union(local?.outputIds, serverState.outputIds),
                s.assets,
              ),
              codeBuffers: { ...(serverState.codeBuffers ?? {}), ...(local?.codeBuffers ?? {}) },
              taskTimings: { ...(serverState.taskTimings ?? {}), ...(local?.taskTimings ?? {}) },
              designCanvases: { ...(serverState.designCanvases ?? {}), ...(local?.designCanvases ?? {}) },
              totalElapsedMs: Math.max(local?.totalElapsedMs ?? 0, serverState.totalElapsedMs ?? 0),
              totalCostCents: Math.max(local?.totalCostCents ?? 0, projectState.total_cost_cents ?? 0),
              startedAt: Math.min(localStartedAt, serverStartedAt),
              completedAt: serverCompletedAt ?? local?.completedAt ?? null,
              // Client-only UX flag (server doesn't track it). Keep whatever
              // this device already celebrated; if the merge brings in a
              // completion this device never saw the finale for, it stays
              // unequal to completedAt and fires once here. Reset by
              // resetProject() like introSeen.
              celebratedCompletionAt: local?.celebratedCompletionAt ?? null,
              // Client-only (server doesn't track it) — keep local, exactly like
              // celebratedCompletionAt above. Omitting it dropped the flag to
              // undefined on every sandbox re-entry, re-firing the mid-lesson
              // "Qualified!" milestone overlay for the whole back half of the lesson.
              celebratedMilestoneIds: local?.celebratedMilestoneIds,
              // Client-only UX counter (server doesn't track it); keep local.
              taskAttempts: local?.taskAttempts ?? {},
              notesPerTask: { ...(serverState.notesPerTask ?? {}), ...(local?.notesPerTask ?? {}) },
              // teacher-view traces (lib/teacherTrace): per step, the later record wins
              codeRuns: mergeLatest(serverState.codeRuns, local?.codeRuns),
              boardRecords: mergeLatest(serverState.boardRecords, local?.boardRecords),
              characterSheet: { ...(serverState.characterSheet ?? {}), ...(local?.characterSheet ?? {}) },
              // The learner's AI-picture decisions (lib/artReview.ts): key-merge,
              // local wins, like characterSheet. This explicit field list used to
              // drop all three on every reload, so "Keep mine" was forgotten and
              // the newest picture silently became the input again (review
              // 2026-09-15). The server blob carries them (serverSafe spreads p).
              acceptedArt: { ...(serverState.acceptedArt ?? {}), ...(local?.acceptedArt ?? {}) },
              artDecisions: { ...(serverState.artDecisions ?? {}), ...(local?.artDecisions ?? {}) },

              agentLab: mergeAgentLab(serverState.agentLab, local?.agentLab),
              artRequests: { ...(serverState.artRequests ?? {}), ...(local?.artRequests ?? {}) },
              aiStudioDrawings: mergeBlipCardSlots(serverState.aiStudioDrawings, local?.aiStudioDrawings),
                  // Module 7's trainer slots (lib/blipCarry mergeTrainerSlots).
                  ...mergeTrainerSlots(serverState as BlipSlots, local as BlipSlots | undefined),
              doodle: mergeDoodleLedger(serverState.doodle, local?.doodle, projectId),
              // explicit here: this path lists its fields, so an unlisted key is dropped
              ...mergeRecordsState(serverState, local),
                  hatch: mergeHatchLedger(serverState.hatch, local?.hatch, projectId),
                  taskRevisions: mergeTaskRevisions(serverState.taskRevisions, local?.taskRevisions),
              chatMessages: local?.chatMessages ?? serverState.chatMessages ?? [],
              // by url, NOT union(): a Set compares objects by reference, so the
              // local and server copies of each snapshot never matched and the
              // list doubled on every open (lib/whiteboardSnapshots.ts)
              whiteboardSnapshots: mergeSnapshots(local?.whiteboardSnapshots, serverState.whiteboardSnapshots),
              xpAwardedTaskIds: union(local?.xpAwardedTaskIds, serverState.xpAwardedTaskIds),
              checkpointsSeen: union(local?.checkpointsSeen, serverState.checkpointsSeen),
              wonTaskIds: union(local?.wonTaskIds, serverState.wonTaskIds),
              // Once dismissed, the intro stays dismissed (the kid never wants
              // to re-watch the splash on every reload). Refresh CTA bypasses
              // this via resetProject() which reverts to a brand-new slice.
              introSeen: !!(local?.introSeen || serverState.introSeen),
              // App Lab state stays local-first, the server copy is also
              // valid (it's URLs + small JSON, not heavy), but if both exist
              // prefer the local copy to avoid clobbering an in-flight edit.
              appLabProjects: mergeAppLabProjects(local?.appLabProjects, serverState.appLabProjects),
            };
            return { projects: { ...s.projects, [projectId]: merged } };
          });
        } catch (e) {
          // Network/auth failure, local persisted state is already in place.
          console.warn("[store] loadProject network failed, using local:", e);
        }
        markHydrated(projectId); // wipe-guard: safe to persist after load settles
        set((s) => ({ projectHydrated: { ...s.projectHydrated, [projectId]: true } }));
      },

      loadBlipCarry: async (projectId) => {
        // Module 7 only. Every other project in the catalog reads exactly its
        // own row and must not pay for a single extra request.
        if (!isBlipProject(projectId)) return;
        const siblings = BLIP_LESSON_IDS.filter((id) => id !== projectId);
        if (!siblings.length) return;

        // A teacher previewing inside a room has no per-lesson API to address
        // (apiGetRoomTeacherProgress is room-scoped, one row), and is not
        // raising a Blip anyway — so the local rows stay the whole story there.
        const inRoomAsTeacher = !!getRoomContext() && !isStudentSession();
        if (inRoomAsTeacher) return;

        const found: Record<string, BlipSlots> = {};
        const keep = (id: string, slots: BlipSlots | null | undefined) => {
          if (!slots) return;
          const { characterSheet, aiStudioDrawings, trainerBest, trainerMisses, ghostJournal, ghostGrid, hatch } = slots;
          if (!characterSheet && !aiStudioDrawings && !trainerBest && !trainerMisses && !ghostJournal && !ghostGrid && !hatch) return;
          found[id] = { characterSheet, aiStudioDrawings, trainerBest, trainerMisses, ghostJournal, ghostGrid, hatch };
        };

        if (isStudentSession()) {
          // /api/play/progress/all carries no state blobs (play.routes.ts:135),
          // so the child's rows have to be asked for one at a time. Settled,
          // not all: one lesson's row failing must not cost the child the other
          // four, and a total failure (offline) is the same as having no
          // siblings — the local rows still render.
          const rows = await Promise.allSettled(
            siblings.map(async (id) => {
              const { progress } = await apiPlayProgressGet(id);
              // maybeSingle() server-side (play.routes.ts:154): a lesson never
              // started is null, not an error.
              if (!progress || progress.project_id !== id) return null;
              return (progress.extra ?? null) as BlipSlots | null;
            }),
          );
          rows.forEach((r, i) => keep(siblings[i], r.status === "fulfilled" ? r.value : null));
        } else {
          // The teacher/account path has a list endpoint, so the whole module
          // costs ONE request however many lessons it grows to. This is the
          // branch that runs today: the blip lessons are still
          // status:"teacher-preview", which isStudentVisible gates a student
          // out of (catalog.ts:103).
          try {
            const { projectStates } = await apiListStates();
            const wanted = new Set(siblings);
            for (const row of projectStates ?? []) {
              if (wanted.has(row.project_id)) keep(row.project_id, row.state as BlipSlots | null);
            }
          } catch (e) {
            // Signed out, or offline. Local rows are already in place.
            console.warn("[store] loadBlipCarry list failed, using local:", e);
          }
        }

        if (!Object.keys(found).length) return;
        set((s) => ({ blipCarry: { ...s.blipCarry, ...found } }));
      },

      saveProject: async (projectId) => {
        const p = get().projects[projectId];
        if (!p) return;
        // WIPE-GUARD (P1.1): never overwrite the server row before this session
        // has hydrated it from the server (unless resetProject is deliberately
        // clearing it). Blocks the fresh-device / app-boot-echo clobber; see
        // lib/wipeGuard.ts. loadProject() marks a project hydrated when it settles.
        if (!mayPersist(projectId)) { noteBlocked(projectId); return; }
        // Keep the server payload small, caps + defensive strips to stay
        // well under Vercel's ~4.5 MB function body limit even after 100s
        // of projects accumulate. Snapshots are now URLs (tiny). Chat is
        // capped at the last 30 turns (old turns stay in localStorage).
        // designCanvases is reserved but unused; will be Storage-backed
        // when the Design tool ships.
        const serverSafe = {
          ...p,
          chatMessages: (p.chatMessages ?? []).slice(-30),
          designCanvases: {},
          // lastPdf dataUrls are MB-scale base64 — strip to the tiny {name, ts}
          // ref server-side (the actual bytes already live in the saved Output
          // asset; localStorage keeps the small-PDF dataUrl for the ⬇ chip).
          appLabProjects: Object.fromEntries(
            Object.entries(p.appLabProjects ?? {}).map(([id, al]) => [
              id,
              al?.lastPdf?.dataUrl
                ? { ...al, lastPdf: { name: al.lastPdf.name, ts: al.lastPdf.ts } }
                : al,
            ]),
          ),
        };
        // ── Teacher in a room: write to room_teacher_progress so her
        // sandbox state in /api/state stays untouched.
        const roomCtx2 = getRoomContext();
        if (roomCtx2 && !isStudentSession()) {
          try {
            await apiSaveRoomTeacherProgress(roomCtx2, projectId, serverSafe as unknown as Record<string, unknown>);
          } catch (e) {
            console.error("[store] teacher room saveProject failed:", e);
          }
          return;
        }
        // ── Student session: write to the play API (student_progress row,
        // which also feeds the teacher dashboard + live Blockly mirror).
        if (isStudentSession()) {
          try {
            await apiPlayProgressPut(projectId, serverSafe as unknown as Record<string, unknown>);
          } catch (e) {
            console.error("[store] student saveProject failed:", e);
          }
          return;
        }
        try {
          await apiSaveState(projectId, {
            state: serverSafe as unknown as Record<string, unknown>,
            totalCostCents: p.totalCostCents,
            completed: p.completedAt !== null,
          });
        } catch (e) {
          console.error("[store] saveProject failed:", e);
        }
      },
    }),
    {
      name: (() => {
        const stu = getStudentToken();
        // Use the FULL token, never a prefix. Truncating risks two students
        // sharing a localStorage bucket (cross-student data leak on a shared
        // classroom device). The token is already the localStorage value, so
        // there's no length concern.
        if (stu) return `class-lab-v1:stu-${stu}`;
        const room = getRoomContext();
        if (room) return `class-lab-v1:room-${room}`;
        return "class-lab-v1";
      })(),
      storage: createThrottledStorage(),
      partialize: (s) => ({
        studentName: s.studentName,
        profile: s.profile,
        projects: s.projects,
        // Sidebar open/closed is intentionally NOT persisted: every fresh
        // page load starts from the collapsed defaults so a kid (or
        // teacher) always sees the lab clean. They can toggle within the
        // session; reload returns to defaults.
        costCents: s.costCents,
      }),
      // Shallow-merge persisted state with current state, then backfill
      // forward-compatible profile fields (e.g. `concepts` was added after
      // some users already had a persisted profile).
      //
      // Room-scoped teacher: when a teacher enters a room for the first
      // time, the persist key changes to class-lab-v1:room-<id>, so the
      // profile is empty in that namespace and the onboarding modal pops
      // up again. Copy the profile from the sandbox key (class-lab-v1)
      // so her avatar + handle + onboarded flag carry across rooms.
      merge: (persisted, current) => {
        let effective = persisted as Partial<StoreState> | null;
        if ((!effective || !effective.profile?.onboarded)
            && typeof window !== "undefined"
            && !getStudentToken()
            && getRoomContext()) {
          try {
            const raw = window.localStorage.getItem("class-lab-v1");
            if (raw) {
              const sandbox = JSON.parse(raw) as { state?: Partial<StoreState> };
              if (sandbox.state?.profile?.onboarded) {
                effective = {
                  ...(effective ?? {}),
                  profile: sandbox.state.profile,
                };
              }
            }
          } catch { /* sandbox key absent or unparseable, fall through */ }
        }
        const merged = { ...current, ...(effective as Partial<StoreState>) };
        if (merged.profile) {
          const patch: Partial<Profile> = {};
          if (!merged.profile.concepts) patch.concepts = {};
          if (!merged.profile.credits) {
            patch.credits = { balance: STARTER_CREDITS, starter: STARTER_CREDITS };
          }
          if (!merged.profile.theme) patch.theme = "light";
          if (!merged.profile.density) patch.density = "compact";
          if (Object.keys(patch).length > 0) {
            merged.profile = { ...merged.profile, ...patch };
          }
          // Global appearance overrides the namespace-saved value, so a
          // theme/density choice sticks across sandbox ↔ rooms ↔ sessions.
          const global = readGlobalAppearance();
          if (global.theme || global.density) {
            merged.profile = {
              ...merged.profile,
              ...(global.theme ? { theme: global.theme } : {}),
              ...(global.density ? { density: global.density } : {}),
            };
          }
          // One-time cleanup: drop concept entries that were unlocked via
          // the old 'click-to-introduce' path on the Concepts page (those
          // have projectIds: []). That path is now removed, concepts only
          // unlock by completing project tasks, so any leftover
          // exploration-introduced entries are misleading carryover state.
          if (merged.profile.concepts) {
            const cleaned: typeof merged.profile.concepts = {};
            let dropped = 0;
            for (const [id, c] of Object.entries(merged.profile.concepts)) {
              if (c && Array.isArray(c.projectIds) && c.projectIds.length === 0) {
                dropped += 1;
                continue;
              }
              cleaned[id] = c;
            }
            if (dropped > 0) {
              merged.profile = { ...merged.profile, concepts: cleaned };
            }
          }
        }
        // One-time slug migration: 'robo-big-day-out-v2' → 'robo-big-day-out'.
        // The "-v2" was internal versioning during the redesign that has
        // since become the canonical Robo project. Any state persisted
        // under the old slug (a kid's in-progress run on production)
        // moves to the new key so progress survives the rename.
        if (merged.projects && merged.projects["robo-big-day-out-v2"]) {
          const fromOld = merged.projects["robo-big-day-out-v2"];
          const existingNew = merged.projects["robo-big-day-out"];
          // Prefer whichever has more completed tasks if both exist, be
          // safe against a partial migration (highly unlikely but cheap).
          const winner =
            (existingNew?.completedTaskIds?.length ?? 0) >
            (fromOld?.completedTaskIds?.length ?? 0)
              ? existingNew!
              : fromOld;
          // eslint-disable-next-line @typescript-eslint/no-unused-vars
          const { ["robo-big-day-out-v2"]: _drop, ...rest } = merged.projects;
          merged.projects = { ...rest, "robo-big-day-out": winner };
        }
        // Backfill project-state fields for projects persisted before
        // notesPerTask / chatMessages / whiteboardSnapshots existed.
        if (merged.projects) {
          merged.projects = Object.fromEntries(
            Object.entries(merged.projects).map(([id, p]) => [
              id,
              {
                ...p,
                notesPerTask: p?.notesPerTask ?? {},
                characterSheet: p?.characterSheet ?? {},
                chatMessages: p?.chatMessages ?? [],
                // Snapshots migrated to URL-only refs (the dataUrl variant
                // never synced to BE, 413, so dropping legacy entries here
                // costs nothing the server ever knew about). Keep entries
                // that already have a `url`; drop the rest.
                // Also unique by url: a list the old merge doubled shrinks
                // back on the next load (and the next save fixes the server
                // copy), so an affected browser heals by itself.
                whiteboardSnapshots: dedupeSnapshots(p?.whiteboardSnapshots),
                // Backfill: assume every already-completed task was paid out
                // for. Otherwise toggling-off-then-on on an existing user's
                // older project would award a fresh batch of XP unfairly.
                xpAwardedTaskIds: p?.xpAwardedTaskIds ?? (p?.completedTaskIds ?? []),
                checkpointsSeen: p?.checkpointsSeen ?? [],
                // Older saves had no wonTaskIds. Pre-fill with the kid's
                // completed list so existing in-progress sessions don't
                // suddenly find every previously-done step blocked.
                wonTaskIds: p?.wonTaskIds ?? (p?.completedTaskIds ?? []),
                // Existing in-progress projects should not pop the intro
                // again, only fresh project state (after reset / first
                // time entering a new namespace) plays it.
                introSeen: p?.introSeen ?? (p?.completedTaskIds?.length ?? 0) > 0,
                appLabProjects: p?.appLabProjects ?? {},
              } as ProjectStateLocal,
            ]),
          );
        }
        return merged;
      },
    },
  ),
);

// Debounce server saves on local state changes.
let saveTimer: ReturnType<typeof setTimeout> | null = null;
const dirtyProjects = new Set<string>();
useStore.subscribe((s, prev) => {
  if (s.projects === prev.projects) return;
  for (const projectId of Object.keys(s.projects)) {
    if (s.projects[projectId] !== prev.projects?.[projectId]) {
      dirtyProjects.add(projectId);
    }
  }
  if (saveTimer) clearTimeout(saveTimer);
  saveTimer = setTimeout(flushPendingSaves, 500);
});

function flushPendingSaves() {
  const s = useStore.getState();
  for (const projectId of Array.from(dirtyProjects)) {
    s.saveProject(projectId).catch(() => {});
    dirtyProjects.delete(projectId);
  }
}

// Flush any pending saves before the tab closes, best-effort.
if (typeof window !== "undefined") {
  window.addEventListener("beforeunload", () => {
    if (saveTimer) clearTimeout(saveTimer);
    flushPendingSaves();
  });
  // Also flush on tab hide (mobile / switch tab)
  document.addEventListener("visibilitychange", () => {
    if (document.visibilityState === "hidden") {
      if (saveTimer) clearTimeout(saveTimer);
      flushPendingSaves();
    }
  });
}
