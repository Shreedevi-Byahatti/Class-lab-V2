// The portfolio contract (docs/portfolio/PIECE-CONTRACT.md, SYNC.md
// "reset-model API"). Types only: the demo fake server and the real api routes
// both answer in these shapes, so a screen built against the fake works
// unchanged against the real thing.
//
// No imports: lib/catalog.ts imports PortfolioMarker from here, and tested
// modules must never pull a glob or the store in through this file.

// ── What a lesson says about itself (the `portfolio` block in its JSON) ──────

export const PIECE_KINDS = [
  "hatch-exhibit",
  "sheet",
  "maze-run",
  "game-run",
  "python-output",
  "comic",
  "web-app",
  "doodle-exhibit",
] as const;
export type PieceKind = (typeof PIECE_KINDS)[number];

/** capstone = a paid module's portfolio lesson; demo = a coding demo lesson. */
export type PieceRole = "capstone" | "demo";

export interface PortfolioMarker {
  role: PieceRole;
  piece: PieceKind;
  /** The piece's name on the wall, in the child's voice. ≤ 32 chars, no emoji. */
  title: string;
  /** One plain line a parent understands. ≤ 120 chars, no emoji. */
  summary: string;
  /** The task id "Open it and fix it" reopens. */
  fixStep: string;
  /** Kind-specific: which saved output holds the piece. */
  source?: { output?: string };
  /** The card's picture and its moving moment, from the lesson's own art
   *  (paths under client/public). Kinds with their own picture (maze board,
   *  comic page, app still, sheet card) need none. */
  art?: PieceArt;
}

/** `motion`: what plays over `image` on a game card: "goal" (a ball into the
 *  net, then `moment`, e.g. the trophy) or "arrow" (an arrow into the target). */
export interface PieceArt {
  image?: string;
  moment?: string;
  motion?: "goal" | "arrow";
}

export type StudentType = "demo" | "paid";

/** What the child is offered when a lesson ends (and on their portfolio site). */
export interface WallOffer {
  projectId: string;
  role: PieceRole;
  piece: PieceKind;
  title: string;
  summary: string;
  fixStep: string;
  /** The module the piece belongs to for this child (demo or paid membership). */
  moduleId: string;
}

// ── What gets frozen at "Send to my teacher" ────────────────────────────────
// Every piece is drawn from this data alone. The wall never runs the child's code.

interface FrozenBase {
  v: 1;
  projectId: string;
  /** The marker's art, copied at freeze (same-origin paths only). */
  art?: { image: string | null; moment: string | null; motion: "goal" | "arrow" | null };
  /** The lesson's title, copied at freeze. */
  lessonTitle: string;
  /** The piece's name (PortfolioMarker.title), copied at freeze. */
  title: string;
  frozenAt: string;
  /** Concepts of the steps the child completed, names frozen with the piece so
   *  renderers never read the catalog (SPEC §9.4). At most 4 are shown. */
  concepts: { id: string; title: string }[];
  steps: { done: number; total: number };
}

/** A maze level's real board, frozen from its stageConfig (mazeReplay.ts). */
export interface MazeBoard {
  cols: number;
  rows: number;
  start: { x: number; y: number };
  target: { x: number; y: number };
  walls: { x: number; y: number; art: string | null }[];
  parts: { x: number; y: number }[];
  /** Same-origin art paths from the lesson (null: the emoji is drawn). */
  art: { floor: string | null; target: string | null; part: string | null; robotSheet: string | null; robot: string | null };
  emoji: { robot: string; target: string; wall: string };
  /** Tiny's drawing levels leave a trail where the robot has been. */
  trail: boolean;
}

/** The child's saved program run on that board (mazeReplay.ts). */
export interface MazeReplay {
  /** One entry per move, in order. A bump stays on the same tile. */
  steps: { x: number; y: number; bump?: true; part?: true; jump?: true }[];
  reached: boolean;
  crashed: boolean;
}

/** maze-run (Robo, Tiny) and game-run (World Cup, archery) share one shape:
 *  the levels the child solved, each with its saved program's counts. */
export interface MazeRunPiece extends FrozenBase {
  kind: "maze-run" | "game-run";
  /** One entry per maze level the child solved, in lesson order. The counts are
   *  null when that level's program was not saved: Robo keeps one shared canvas,
   *  not one per level (AppLabPanel.tsx:550-553), so usually only the last
   *  level has a program. Never estimated. */
  levels: {
    taskId: string; title: string; blocks: number | null; loops: number | null; decisions: number | null;
    /** maze-run: the level's real board; null for game-run and odd boards. */
    board?: MazeBoard | null;
    /** maze-run: the child's saved program run on that board (mazeReplay.ts);
     *  null when there is no saved program or the replay can't show it truly. */
    replay?: MazeReplay | null;
  }[];
}

export interface SheetPiece extends FrozenBase {
  kind: "sheet";
  /** The public projection replaces the value of a hidden field. */
  fields: { label: string; value: string; hidden?: "rule" | "teacher" }[];
}

export interface HatchExhibitPiece extends FrozenBase {
  kind: "hatch-exhibit";
  classes: { id: string; label: string; emoji: string }[];
  exhibit: {
    version: string; matched: number; tested: number; tray: string; watchOuts: string[]; visitor: string;
    repairCheck: string | null; decision: string; observation: string; explanation: string;
  };
}

export interface PythonOutputPiece extends FrozenBase {
  kind: "python-output";
  /** The child's program for the piece's step, capped. Shown read-only, never run. */
  code: string;
  /** What it printed on its last run (the tail the step saves), capped. */
  output: string;
  /** The step's check passed on that run (null: the step has no check). */
  passed: boolean | null;
}

export interface ComicPiece extends FrozenBase {
  kind: "comic";
  /** The comic PAGE (the four panels), copied at send into frozen storage and
   *  named by the sha256 of its bytes. Never the cover, which carries a byline. */
  image: { ref: string; mime: string };
  /** The hero's name the child typed; null when it matched the child's own name. */
  heroName: string | null;
}

export interface WebAppPiece extends FrozenBase {
  kind: "web-app";
  /** The child's own files (index.html, style.css, script.js) as the server saved
   *  them, copied at send. The wall shows them as a still; "Try it" runs them in
   *  a locked frame (no network, no storage kept, no leaving the page). Never a
   *  screenshot: the server cannot check an image the child's browser made
   *  (Suneet, 2026-10-29; P-25). */
  files: { name: string; language: string; text: string }[];
}

/** Kinds without a freezer yet are not offered (wallOfferFor), so never frozen. */
export type FrozenPiece = MazeRunPiece | SheetPiece | HatchExhibitPiece | PythonOutputPiece | ComicPiece | WebAppPiece;

/** The kinds that have a freezer and a renderer today. hatch-exhibit and
 *  doodle-exhibit join when How AI Works L10 and doodle-l10-expo exist. */
export const FREEZABLE_KINDS: ReadonlySet<PieceKind> = new Set<PieceKind>(["maze-run", "game-run", "python-output", "sheet", "comic", "web-app"]);

// ── Versions: every send is a new version of the same piece ─────────────────

export type VersionStatus =
  | "with_teacher"
  | "sent_back"
  | "teacher_approved" // waits for the parent
  | "published"
  | "superseded"
  | "taken_down";

export type TakeDownReason = "personal_detail" | "not_finished" | "grown_up_asked" | "other";

export interface PieceVersion {
  id: string;
  projectId: string;
  /** 1, 2, 3, … per piece. There is no try limit. */
  n: number;
  caption: string;
  frozen: FrozenPiece;
  frozenSha: string;
  status: VersionStatus;
  /** Only the child sees it. */
  returnNote: string | null;
  /** Public: shown as "From my teacher". */
  wallNote: string | null;
  takeDown: { reason: TakeDownReason; note: string | null } | null;
  sentAt: string;
  teacherApprovedAt: string | null;
  publishedAt: string | null;
}

export type WallTheme = "light" | "dark" | "vibe";
export type WallLook = { theme: WallTheme; avatarId: number | null };
export type WallLinkId = string & { readonly __brand: "WallLinkId" };

// ── Child: GET /api/play/portfolio ──────────────────────────────────────────

export interface MyPiece {
  projectId: string;
  role: PieceRole;
  moduleId: string;
  title: string;
  /** The lesson is open to this child (the teacher has opened it). A closed one
   *  shows "Your teacher opens this one" and cannot be sent. */
  open: boolean;
  /** The child hid it: off the wall at once; showing it again needs no new approval. */
  hidden: boolean;
  /** The version the public sees (when not hidden). */
  live: PieceVersion | null;
  /** with_teacher, sent_back or teacher_approved; at most one per piece. */
  pending: PieceVersion | null;
  /** Set when nothing is on the wall or pending and the piece can't be sent
   *  yet: the freezer's own words ("Finish the machine first."). */
  notReady?: string;
}

export interface MyPortfolio {
  wallName: string | null;
  look: WallLook | null;
  /** Non-null only while something is public (B4). */
  linkId: WallLinkId | null;
  /** The projectId the child made their favourite, or null. */
  favourite?: string | null;
  pieces: MyPiece[];
}

// ── Teacher ─────────────────────────────────────────────────────────────────

export interface QueueItem {
  version: PieceVersion;
  studentId: string;
  studentName: string;
  grade: number | null;
  wallName: string | null;
  role: PieceRole;
  moduleId: string;
  /** What is on the wall now for this piece, if anything. */
  live: PieceVersion | null;
}

export type ReviewAction =
  | { action: "approve"; wallNote?: string; checks: { noPersonalDetails: true }; frozenSha: string; namesSeen?: string[] }
  | { action: "send_back"; returnNote: string; frozenSha: string };

export interface RoomWallRow {
  studentId: string;
  studentName: string;
  grade: number | null;
  wallName: string | null;
  published: number;
  awaitingParent: number;
  withTeacher: number;
  hasParentLink: boolean;
  openReports: { id: string; projectId: string | null; reason: ReportReason }[];
}

// ── Parent (private parent link): GET /api/family/portfolio ─────────────────

export interface FamilyView {
  /** The parent knows their child; the first name is shown here only, never in public. */
  childFirstName: string;
  wallName: string | null;
  /** The wall's theme (D2), so the parent sees the look the public will. */
  theme: WallTheme | null;
  /** `skills` are the lesson's concepts (what the child practised), not its
   *  outcome checklist. `replacesLive`: a version of this piece is on the wall
   *  now, and this one would replace it. */
  awaiting: { version: PieceVersion; title: string; skills: string[]; replacesLive: boolean }[];
  published: { version: PieceVersion; title: string; hidden: boolean }[];
  /** Non-null once something is published. */
  linkId: WallLinkId | null;
}

// ── Public ──────────────────────────────────────────────────────────────────

export type ReportReason = "personal_info" | "unkind" | "not_theirs" | "grown_up_stop" | "other";

export interface PublicPiece {
  projectId: string;
  title: string;
  lessonTitle: string;
  kind: PieceKind;
  caption: string;
  /** "YYYY-MM" */
  madeIn: string;
  wallNote: string | null;
  frozen: FrozenPiece;
  /** The small line above the title: a capstone's module, a demo's lesson. */
  eyebrow?: string | null;
  /** The child's favourite: first on the wall, shown larger, with a tag. */
  favourite?: true;
  /** The wall's look, on the single-piece read only (the whole-wall read
   *  carries it once on PublicWall). Absent means light. */
  theme?: WallTheme | null;
}

export interface PublicWall {
  wallName: string;
  avatarId: number | null;
  theme: WallTheme | null;
  pieces: PublicPiece[];
}

export type Unavailable = { unavailable: true };
