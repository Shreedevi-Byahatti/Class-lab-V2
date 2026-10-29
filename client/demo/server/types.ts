// LOCAL DEMO ONLY. Node side of `pnpm demo`; never imported by client/src and
// never part of a production build (see client/demo/README.md).
//
// The demo database. Its shape follows the real tables the API reads
// (classes, students, student_progress, student_events, the credit ledger,
// project_states, room_teacher_progress, assets) so a route here can return
// exactly what the matching route in api/_routes/*.ts returns.

/** classes row. `type` uses the DB values ("classroom" | "demo"); the API maps
 *  "classroom" to "paid" on the way out (rooms.routes.ts GET /). */
export type DemoRoom = {
  id: string;
  teacher_id: string;
  name: string;
  /** The ACTIVE lesson (classes.project_id). */
  project_id: string;
  type: "classroom" | "demo";
  /** classes.module_id: one module per room, or null. */
  module_id: string | null;
  /** classes.unlocked_projects: one-way list, teacher-opened lessons. */
  unlocked_projects: string[];
  /** DEMO-ONLY: the real API has no /complete route (see routes/rooms.ts). */
  completed: string[];
  created_at: string;
  archived_at: string | null;
};

/** students row. `token` is the plaintext play-link token. */
export type DemoStudent = {
  id: string;
  class_id: string;
  name: string;
  grade: number | null;
  type: "paid" | "demo";
  token: string;
  token_prefix: string;
  created_at: string;
  last_seen_at: string | null;
  deleted_at: string | null;
};

/** student_progress row (and room_teacher_progress, minus student_id). */
export type DemoProgress = {
  student_id: string;
  room_id: string;
  project_id: string;
  current_task_id: string | null;
  completed_task_ids: string[];
  total_elapsed_ms: number;
  blocks_json: unknown | null;
  blocks_by_task: Record<string, unknown> | null;
  rescued_friends: string[];
  extra: Record<string, unknown>;
  completed_at: string | null;
  updated_at: string;
};

export type DemoEvent = {
  id: number;
  student_id: string;
  type: string;
  payload: Record<string, unknown>;
  created_at: string;
};

export type DemoLedgerRow = {
  student_id: string;
  delta: number;
  op: string;
  reason: string | null;
  key: string | null;
  created_by: string;
  created_at: string;
};

/** A stored file (upload, AI placeholder picture, code output, snapshot).
 *  Bytes live on disk under client/demo/.files/<id>; this is the index. */
export type DemoFile = {
  id: string;
  /** Storage-style path, e.g. students/<sid>/<project>/<stamp>-<name>. */
  path: string;
  mime: string;
  bytes: number;
  created_at: string;
  updated_at: string;
};

/** Teacher library row (api `assets` table, LibraryAsset in lib/api.ts). */
export type DemoAsset = {
  id: string;
  user_id: string;
  filename: string;
  storage_path: string;
  public_url: string;
  mime_type: string;
  kind: "image" | "video" | "audio" | "design" | "code" | "pdf" | "document" | "other";
  source: "ai-image" | "ai-video" | "ai-audio" | "design-export" | "code-output" | "upload";
  source_project_id: string | null;
  cost_cents: number;
  metadata: Record<string, unknown>;
  created_at: string;
};

export type DemoProjectState = {
  id: string;
  user_id: string;
  project_id: string;
  state: Record<string, unknown>;
  started_at: string;
  completed_at: string | null;
  total_cost_cents: number;
};

export type DemoTeacher = {
  id: string;
  email: string;
  display_name: string;
  isAdmin: boolean;
  canManageInvites: boolean;
};

export type DemoState = {
  /** Bump when the shape changes; an old .state.json is then reseeded. */
  version: number;
  seededAt: string;
  teacher: DemoTeacher;
  rooms: DemoRoom[];
  students: DemoStudent[];
  progress: DemoProgress[];
  /** room_teacher_progress, keyed by room id. */
  teacherProgress: Record<string, Omit<DemoProgress, "student_id" | "blocks_by_task">>;
  events: DemoEvent[];
  ledger: DemoLedgerRow[];
  files: DemoFile[];
  assets: DemoAsset[];
  projectStates: DemoProjectState[];
  /** Slots other route modules (portfolio) may use for their own tables. */
  ext: Record<string, unknown>;
};

// 3: Meera's fixture has full step progress for every finished lesson (QA3-06).
export const DEMO_STATE_VERSION = 3;
