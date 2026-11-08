// Rooms — the teacher's classroom container. A room has a name, picks
// one project, and mints permanent play-link tokens for each student on
// its roster. Teacher progress *inside* a room lives in
// room_teacher_progress (separate from her sandbox state in
// project_states), so rehearsing the project doesn't leak into the live
// class and vice versa.
import { Router } from "express";
import { z } from "zod";
import { requireAuth, isAdminEmail } from "../_utils/auth.js";
import { canonicalProjectId } from "../_utils/projectAlias.js";
import { supabaseAdmin } from "../_utils/supabase.js";
import { mintTokenFields } from "../_utils/tokens.js";
import { audit } from "../_utils/audit.js";
import { idempotency } from "../_utils/idempotency.js";
import { flag } from "../_utils/platformFlags.js";
import { logPolicy } from "../_utils/policySink.js";
import { classroomCreateCheck, classroomCreateGate, pgArrayLiteral, roomLessonGate } from "./rooms.logic.js";
import { roomCurriculum } from "../_utils/lessonPolicy.js";
import { collapseRepeatAlerts } from "../_liveai/trace.js";

const router = Router();
router.use(requireAuth);

/**
 * Mint a fresh student token + the row fields we persist for it.
 * During the 006a→006c transition we write BOTH `token` (plaintext) and
 * `token_hash` so playAuth's dual-read keeps working until 006c drops
 * the plaintext column; once 006c lands, drop the `token: plaintext`
 * spread below and let the unique constraint on token_hash enforce.
 */
function mintStudentTokenRow(): { plaintext: string; row: Record<string, unknown> } {
  const fields = mintTokenFields();
  return {
    plaintext: fields.plaintext,
    row: {
      token: fields.plaintext,           // legacy column — dropped by 006c
      token_hash: fields.token_hash,
      token_prefix: fields.token_prefix,
    },
  };
}

async function ownedRoom(roomId: string, teacherId: string) {
  // type/unlocked_projects/module_id require migration 012 (A) — additive with
  // demo defaults, so this is safe once A is applied. See docs/paid-experience/adr-001.
  const { data } = await supabaseAdmin
    .from("classes")
    .select("id, name, kind, project_id, created_at, archived_at, type, unlocked_projects, module_id")
    .eq("id", roomId)
    .eq("teacher_id", teacherId)
    .maybeSingle();
  return data;
}

// ── GET /api/rooms ────────────────────────────────────────────────────
// Returns rooms + per-student overview rows so the home page can show
// "Mansi 6/12 · Arjun 3/12 · …" without a second roundtrip per room.
router.get("/", async (req, res) => {
  const { data: rooms, error } = await supabaseAdmin
    .from("classes")
    .select("id, name, project_id, created_at, archived_at, type, unlocked_projects, module_id, students ( id, name, grade )")
    .eq("teacher_id", req.userId!)
    .is("archived_at", null)
    .order("created_at", { ascending: false });
  if (error) return res.status(500).json({ error: error.message });

  const allStudentIds = (rooms ?? []).flatMap((r) =>
    Array.isArray(r.students) ? r.students.map((s) => s.id) : [],
  );
  const { data: progress } = allStudentIds.length
    ? await supabaseAdmin
        .from("student_progress")
        .select("student_id, project_id, current_task_id, completed_task_ids, total_elapsed_ms, updated_at")
        .in("student_id", allStudentIds)
    : { data: [] as never[] };

  // Per-lesson rows (012 Phase C): a student can have one row per lesson, so key
  // by (student, canonical lesson) and pick each room's ACTIVE lesson below.
  // Pre-Phase-C (single row) this resolves identically.
  const byStudentProject = new Map(
    (progress ?? []).map((p) => [`${p.student_id}:${canonicalProjectId(p.project_id)}`, p]),
  );

  res.json({
    rooms: (rooms ?? []).map((r) => ({
      id: r.id,
      name: r.name,
      projectId: canonicalProjectId(r.project_id),
      createdAt: r.created_at,
      // Classroom fields (demo rooms: type='demo', empty unlocked). The DB stores
      // the room type as 'classroom'; the client contract surfaces it as 'paid'.
      // completedLessons = lessons the teacher has reached (unlocked) so far.
      type: (r as { type?: string }).type === "classroom" ? "paid" : "demo",
      completedLessons: Array.isArray((r as { unlocked_projects?: string[] }).unlocked_projects)
        ? (r as { unlocked_projects: string[] }).unlocked_projects.length
        : 0,
      // Classrooms: the course + grade (paid curriculum) the room teaches, the
      // assigned module ids (same as GET /:id) and the unlocked lesson ids, so
      // the card counts only this curriculum's unlocks. Demo rooms: null.
      curriculumId: (r as { type?: string }).type === "classroom" ? roomCurriculum(r)?.id ?? null : null,
      modules: (r as { module_id?: string }).module_id ? [(r as { module_id: string }).module_id] : [],
      unlocked: Array.isArray((r as { unlocked_projects?: string[] }).unlocked_projects)
        ? (r as { unlocked_projects: string[] }).unlocked_projects
        : [],
      students: (Array.isArray(r.students) ? r.students : []).map((s) => {
        const p = byStudentProject.get(`${s.id}:${canonicalProjectId(r.project_id)}`);
        return {
          id: s.id,
          name: s.name,
          grade: s.grade ?? null,
          currentTaskId: p?.current_task_id ?? null,
          completedCount: Array.isArray(p?.completed_task_ids) ? p!.completed_task_ids.length : 0,
          lastActive: p?.updated_at ?? null,
        };
      }),
    })),
  });
});

// ── POST /api/rooms { name, projectId, students[] } ──────────────────
// Atomic create: room row + student rows (each with grade + minted
// token) come back in one response so the dialog can show shareable
// links the moment "Create room" is clicked.
const CreateRoomBody = z.object({
  name: z.string().min(1).max(120),
  projectId: z.string().min(1).max(120),
  // Optional classroom provisioning. Teacher UI only creates demos (omits
  // these); an admin/backend can create a classroom by passing type+moduleId.
  type: z.enum(["demo", "classroom"]).optional(),
  moduleId: z.string().min(1).max(120).optional(),
  students: z
    .array(
      z.object({
        name: z.string().min(1).max(80),
        grade: z.number().int().min(0).max(12).nullable().optional(),
      }),
    )
    .min(1)
    .max(60),
});

router.post("/", async (req, res) => {
  const parsed = CreateRoomBody.safeParse(req.body);
  if (!parsed.success) return res.status(400).json({ error: "invalid request body" });
  const body = parsed.data;
  const roomType = body.type ?? "demo";
  // P1.2 (CF-8, D4): classroom creation is admin-only. The teacher UI only ever
  // creates demos (type omitted → 'demo'); a non-admin requesting a classroom is
  // a crafted or backend request. Warn→enforce via CLASSROOM_CREATE_ADMIN_ONLY
  // (seeded off → log-only today; a 403 the moment it's flipped on). Demo
  // creation and admin callers are never affected.
  const isAdmin = isAdminEmail(req.userEmail);
  // Only consult the flag store when it could matter (a non-admin classroom
  // attempt); the common demo path makes zero extra queries. Enforce also
  // requires ADMIN_EMAILS to be set in the API env — it's fail-closed.
  const enforce = roomType === "classroom" && !isAdmin
    ? await flag("CLASSROOM_CREATE_ADMIN_ONLY")
    : false;
  const gate = classroomCreateGate(roomType, isAdmin, enforce);
  if (gate.warn) {
    await logPolicy({
      kind: "classroom.admin_gate",
      subject: req.userId!,
      context: { email: req.userEmail, projectId: body.projectId, enforced: gate.block },
      actorUserId: req.userId,
    });
  }
  if (gate.block) return res.status(403).json({ error: "classroom_admin_only" });
  // A classroom starts with NOTHING unlocked, Lesson 1 included: every lesson
  // waits for the teacher (POST /:id/lesson). project_id is required by the
  // schema, so it holds a published lesson of the room's module as an anchor;
  // it is not unlocked, and a paid student is only ever served unlocked
  // lessons (play.routes.ts lessonLocked, ProjectWorkspacePage gate), never
  // project_id. module_id names the room's course + grade and is never
  // rewritten (rooms.logic.ts roomCurriculum).
  if (roomType === "classroom" && !classroomCreateCheck(body.moduleId, body.projectId)) {
    return res.status(400).json({ error: "invalid_classroom_lesson" });
  }
  const { data: room, error: rErr } = await supabaseAdmin
    .from("classes")
    .insert({
      teacher_id: req.userId!,
      name: body.name,
      kind: "group",
      project_id: body.projectId,
      type: roomType,
      module_id: body.moduleId ?? null,
      unlocked_projects: [],
    })
    .select("id, name, project_id, created_at")
    .single();
  if (rErr || !room) return res.status(500).json({ error: rErr?.message ?? "create failed" });

  // Mint plaintext + hash up-front so the response can echo the plaintext
  // back (it's what we put in the share URL) while the DB only stores hash.
  const minted = body.students.map(() => mintStudentTokenRow());
  const studentType = roomType === "classroom" ? "paid" : "demo";
  const rows = body.students.map((s, i) => ({
    class_id: room.id,
    name: s.name.trim(),
    grade: s.grade ?? null,
    type: studentType,
    ...minted[i].row,
  }));
  const { data: students, error: sErr } = await supabaseAdmin
    .from("students")
    .insert(rows)
    .select("id, name, grade, token_prefix, created_at");
  if (sErr) return res.status(500).json({ error: sErr.message });

  // Echo back the plaintext alongside the inserted row so the dialog can
  // build shareable play links (we never select `token` from the DB).
  const studentsWithToken = (students ?? []).map((s, i) => ({
    ...s,
    token: minted[i].plaintext,
  }));

  audit({
    actorUserId: req.userId!,
    action: "rooms.create",
    resourceType: "classes",
    resourceId: room.id,
    after: { name: room.name, projectId: room.project_id, studentCount: rows.length },
  });

  res.json({
    room: { id: room.id, name: room.name, projectId: room.project_id, createdAt: room.created_at },
    students: studentsWithToken,
  });
});

// ── GET /api/rooms/:id — full detail incl. live blocks_json ──────────
router.get("/:id", async (req, res) => {
  const room = await ownedRoom(req.params.id, req.userId!);
  if (!room) return res.status(404).json({ error: "room not found" });

  // We DO return the plaintext token here because the play URL IS the
  // credential and RoomDetailPage's copy-link UX needs to re-display it.
  // The hashed column (token_hash) is the fast-path lookup for
  // /api/play/*; plaintext is retained for redisplay until KMS-encrypted
  // storage lands. See 006c_tighten.sql DESIGN NOTE for the tradeoff.
  const { data: students, error } = await supabaseAdmin
    .from("students")
    .select("id, name, grade, token, token_prefix, created_at, last_seen_at")
    .eq("class_id", room.id)
    .is("deleted_at", null)
    .order("created_at", { ascending: true });
  if (error) return res.status(500).json({ error: error.message });

  const ids = (students ?? []).map((s) => s.id);
  const { data: progress } = ids.length
    ? await supabaseAdmin
        .from("student_progress")
        .select("student_id, project_id, current_task_id, completed_task_ids, total_elapsed_ms, blocks_json, updated_at")
        .in("student_id", ids)
        // Per-lesson rows (012 Phase C): show each student on the room's ACTIVE
        // lesson — one row/student, matching the client's by-student map.
        .eq("project_id", canonicalProjectId(room.project_id))
    : { data: [] as never[] };

  const alerts = await roomAlerts(ids, ALERT_WINDOW_MS);

  res.json({
    room: {
      id: room.id,
      name: room.name,
      projectId: canonicalProjectId(room.project_id),
      createdAt: room.created_at,
      type: (room as { type?: string }).type === "classroom" ? "paid" : "demo",
      unlocked: Array.isArray((room as { unlocked_projects?: string[] }).unlocked_projects)
        ? (room as { unlocked_projects: string[] }).unlocked_projects
        : [],
      modules: (room as { module_id?: string }).module_id
        ? [(room as { module_id: string }).module_id]
        : [],
      // The course + grade the teacher's lesson picker is scoped to (null for
      // demo rooms, or a classroom whose curriculum cannot be told).
      curriculumId: (room as { type?: string }).type === "classroom" ? roomCurriculum(room)?.id ?? null : null,
      completed: [],
    },
    students: students ?? [],
    progress: progress ?? [],
    alerts,
  });
});

// ── Teacher alerts (docs/ai-studio/live-ai/PHASE-0-CONCY.md) ──────────
// A child's Concy message our safety check flagged. Read from the turn's
// trace (student_events type ai_trace, alert = true), the ONE place a turn is
// logged. Owner-filtered: only ids of students in a room this teacher owns
// ever reach this query (service role bypasses RLS).
const ALERT_WINDOW_MS = 12 * 60 * 60 * 1000;
type TraceRow = { id: number; student_id: string; created_at: string; payload: Record<string, any> };
async function roomAlerts(studentIds: string[], windowMs: number | null, limit = 30) {
  if (studentIds.length === 0) return [];
  let q = supabaseAdmin
    .from("student_events")
    .select("id, student_id, created_at, payload")
    .in("student_id", studentIds)
    .eq("type", "ai_trace")
    .eq("payload->>alert", "true")
    .order("created_at", { ascending: false })
    // read past the limit: repeats are collapsed below before it is applied
    .limit(limit * 4);
  if (windowMs !== null) q = q.gte("created_at", new Date(Date.now() - windowMs).toISOString());
  const { data, error } = await q;
  if (error) {
    // alerts are an add-on to the room view: a failed read never breaks it
    console.warn("[rooms] alerts read failed:", error.message);
    return [];
  }
  // repeats are collapsed before the limit (staging), then each row becomes a dock entry (alertFromTrace)
  return collapseRepeatAlerts((data ?? []) as TraceRow[]).slice(0, limit).map(alertFromTrace);
}
/** The query's filter above, as a check on one row (`payload->>alert` is the
 *  text "true"): exported so a writer's row can be proven to reach the dock. */
export const isAlertTrace = (row: { type: string; payload: Record<string, any> }) =>
  row.type === "ai_trace" && String(row.payload?.alert) === "true";
/** One alert-dock entry from its trace row (Concy, Quiz Master, Buddy). */
export function alertFromTrace(r: TraceRow) {
  return {
    id: String(r.id),
    studentId: r.student_id,
    at: r.created_at,
    surface: r.payload.surface ?? "concy",
    category: r.payload.input?.flag ?? null,
    disclosure: !!r.payload.input?.disclosure,
    question: r.payload.question ?? "",
    reply: r.payload.reply ?? null,
    task: r.payload.task ?? null,
    projectId: r.payload.projectId ?? null,
  };
}

// ── POST /api/rooms/:id/students { students: [{name, grade}] } ───────
const AddStudentsBody = z.object({
  students: z
    .array(
      z.object({
        name: z.string().min(1).max(80),
        grade: z.number().int().min(0).max(12).nullable().optional(),
      }),
    )
    .min(1)
    .max(60),
});

router.post("/:id/students", async (req, res) => {
  const room = await ownedRoom(req.params.id, req.userId!);
  if (!room) return res.status(404).json({ error: "room not found" });

  const parsed = AddStudentsBody.safeParse(req.body);
  if (!parsed.success) return res.status(400).json({ error: "invalid request body" });
  const { students } = parsed.data;
  // Inherit the room's type so a student added to a classroom is 'paid' (else
  // they'd default to 'demo' and bypass the per-lesson lock).
  const studentType = (room as { type?: string }).type === "classroom" ? "paid" : "demo";
  const minted = students.map(() => mintStudentTokenRow());
  const rows = students.map((s, i) => ({
    class_id: room.id,
    name: s.name.trim(),
    grade: s.grade ?? null,
    type: studentType,
    ...minted[i].row,
  }));
  const { data, error } = await supabaseAdmin
    .from("students")
    .insert(rows)
    .select("id, name, grade, token, token_prefix, created_at");
  if (error) return res.status(500).json({ error: error.message });

  audit({
    actorUserId: req.userId!,
    action: "rooms.students.add",
    resourceType: "classes",
    resourceId: room.id,
    after: { addedCount: rows.length },
  });

  res.json({ students: data ?? [] });
});

// ── POST /api/rooms/:id/students/:studentId/regenerate ───────────────
router.post("/:id/students/:studentId/regenerate", async (req, res) => {
  const room = await ownedRoom(req.params.id, req.userId!);
  if (!room) return res.status(404).json({ error: "room not found" });

  const fresh = mintStudentTokenRow();
  const { data, error } = await supabaseAdmin
    .from("students")
    .update(fresh.row)
    .eq("id", req.params.studentId)
    .eq("class_id", room.id)
    .select("id, name, token, token_prefix")
    .single();
  if (error) return res.status(500).json({ error: error.message });

  audit({
    actorUserId: req.userId!,
    action: "rooms.students.regenerate_token",
    resourceType: "students",
    resourceId: req.params.studentId,
  });

  res.json({ student: data });
});

// ── POST /api/rooms/:id/archive ──────────────────────────────────────
router.post("/:id/archive", async (req, res) => {
  const { error } = await supabaseAdmin
    .from("classes")
    .update({ archived_at: new Date().toISOString() })
    .eq("id", req.params.id)
    .eq("teacher_id", req.userId!);
  if (error) return res.status(500).json({ error: error.message });
  audit({
    actorUserId: req.userId!,
    action: "rooms.archive",
    resourceType: "classes",
    resourceId: req.params.id,
  });
  res.json({ ok: true });
});

// ── POST /api/rooms/:id/lesson { projectId } ─────────────────────────
// Set the ACTIVE lesson (what every student in the room opens) AND unlock it
// one-way. Unlocking is permanent, so a classroom may only take a published
// lesson of its own curriculum (roomLessonGate), checked before any write.
const SetLessonBody = z.object({ projectId: z.string().min(1).max(120) });

const UNLOCK_TRIES = 3;

/**
 * Append `projectId` to the room's unlock list (and optionally make it the
 * active lesson) without ever losing an unlock another request wrote in
 * between. Both routes used to read the list and write the whole array back,
 * so two overlapping requests could drop one unlock. The update now only lands
 * if the list is still exactly what was read; otherwise re-read and rebuild
 * from the fresh list (append-only), up to UNLOCK_TRIES, then give up with
 * nothing written. Returns null for 404, "conflict" when it gave up.
 */
async function appendUnlock(
  roomId: string,
  teacherId: string,
  projectId: string,
  setActive: boolean,
): Promise<{ unlocked: string[]; wrote: boolean } | "conflict" | null> {
  for (let i = 0; i < UNLOCK_TRIES; i++) {
    const room = await ownedRoom(roomId, teacherId);
    if (!room) return null;
    const raw = (room as { unlocked_projects?: string[] | null }).unlocked_projects;
    const cur = Array.isArray(raw) ? raw : [];
    const unlocked = cur.includes(projectId) ? cur : [...cur, projectId];
    if (!setActive && unlocked === cur) return { unlocked: cur, wrote: false };
    let q = supabaseAdmin
      .from("classes")
      .update(setActive ? { project_id: projectId, unlocked_projects: unlocked } : { unlocked_projects: unlocked })
      .eq("id", roomId)
      .eq("teacher_id", teacherId);
    q = Array.isArray(raw) ? q.filter("unlocked_projects", "eq", pgArrayLiteral(raw)) : q.is("unlocked_projects", null);
    const { data, error } = await q.select("id");
    if (error) throw error;
    if ((data ?? []).length > 0) return { unlocked, wrote: true };
  }
  return "conflict";
}

router.post("/:id/lesson", async (req, res) => {
  const room = await ownedRoom(req.params.id, req.userId!);
  if (!room) return res.status(404).json({ error: "room not found" });
  const parsed = SetLessonBody.safeParse(req.body);
  if (!parsed.success) return res.status(400).json({ error: "invalid request body" });
  const { projectId } = parsed.data;
  const gate = roomLessonGate(room, projectId);
  if (!gate.ok) return res.status(409).json({ error: gate.error });

  let result: Awaited<ReturnType<typeof appendUnlock>>;
  try {
    result = await appendUnlock(room.id, req.userId!, projectId, true);
  } catch (e) {
    return res.status(500).json({ error: (e as Error).message });
  }
  if (!result) return res.status(404).json({ error: "room not found" });
  if (result === "conflict") return res.status(409).json({ error: "unlock_conflict" });
  const { unlocked } = result;
  audit({
    actorUserId: req.userId!,
    action: "rooms.lesson.set",
    resourceType: "classes",
    resourceId: room.id,
    after: { projectId, unlockedCount: unlocked.length },
  });
  res.json({ ok: true, projectId, unlocked });
});

// ── POST /api/rooms/:id/unlock { projectId } ─────────────────────────
// Unlock a lesson one-way WITHOUT changing the active one. Same curriculum rule
// and the same lossless append as /lesson: no client calls this today, but it
// writes the same permanent list.
router.post("/:id/unlock", async (req, res) => {
  const room = await ownedRoom(req.params.id, req.userId!);
  if (!room) return res.status(404).json({ error: "room not found" });
  const parsed = SetLessonBody.safeParse(req.body);
  if (!parsed.success) return res.status(400).json({ error: "invalid request body" });
  const { projectId } = parsed.data;
  const gate = roomLessonGate(room, projectId);
  if (!gate.ok) return res.status(409).json({ error: gate.error });

  let result: Awaited<ReturnType<typeof appendUnlock>>;
  try {
    result = await appendUnlock(room.id, req.userId!, projectId, false);
  } catch (e) {
    return res.status(500).json({ error: (e as Error).message });
  }
  if (!result) return res.status(404).json({ error: "room not found" });
  if (result === "conflict") return res.status(409).json({ error: "unlock_conflict" });
  const { unlocked } = result;
  if (!result.wrote) return res.json({ ok: true, unlocked });
  audit({
    actorUserId: req.userId!,
    action: "rooms.lesson.unlock",
    resourceType: "classes",
    resourceId: room.id,
    after: { projectId, unlockedCount: unlocked.length },
  });
  res.json({ ok: true, unlocked });
});

// ── GET /api/rooms/:id/students/:studentId — focused progress for the
// teacher peek panel; same shape used by the room detail page. ───────
router.get("/:id/students/:studentId", async (req, res) => {
  const room = await ownedRoom(req.params.id, req.userId!);
  if (!room) return res.status(404).json({ error: "room not found" });

  const { data: student } = await supabaseAdmin
    .from("students")
    .select("id, name, grade")
    .eq("id", req.params.studentId)
    .eq("class_id", room.id)
    .maybeSingle();
  if (!student) return res.status(404).json({ error: "student not in this room" });

  // `extra` carries the full client state blob, including
  // appLabProjects[projectId].workshopFills — that's where the student's
  // AI-generated images (rocket paint, etc.) live. Selected here ONLY on
  // the per-student detail endpoint (lazy, one student at a time) so the
  // bulk room list stays light.
  const { data: progress } = await supabaseAdmin
    .from("student_progress")
    .select("project_id, current_task_id, completed_task_ids, total_elapsed_ms, blocks_json, blocks_by_task, extra, updated_at")
    .eq("student_id", student.id)
    // Per-lesson rows (012 Phase C): peek the room's ACTIVE lesson for this student.
    .eq("project_id", canonicalProjectId(room.project_id))
    .maybeSingle();

  // Quiz-answer history for the teacher checkpoint review. Cheap, one student
  // at a time; the (student_id, created_at desc) index covers it. No new
  // table/migration — student_events + the quiz_answer type already exist.
  const { data: quizEvents } = await supabaseAdmin
    .from("student_events")
    .select("payload, created_at")
    .eq("student_id", student.id)
    .eq("type", "quiz_answer")
    .order("created_at", { ascending: true })
    .limit(300);

  // My Hatch (blip-*) and Teach the Machine (doodle-*) build ONE thing across a
  // module's lessons: the child's app folds every lesson's ledger, so the
  // drawings, models and version numbers they see include earlier lessons. The
  // teacher's panel needs the same rows to show the same thing (a lone row says
  // "version 1" when the child sees version 4). Only those two ledgers, only this
  // student, only that module's other lessons.
  const lesson = canonicalProjectId(room.project_id);
  const module = /^(blip|doodle)-/.exec(lesson)?.[1];
  let carry: Record<string, { hatch?: unknown; doodle?: unknown }> = {};
  if (module) {
    const { data: rows } = await supabaseAdmin
      .from("student_progress")
      .select(`project_id, ${module === "blip" ? "hatch:extra->hatch" : "doodle:extra->doodle"}`)
      .eq("student_id", student.id)
      .like("project_id", `${module}-%`)
      .neq("project_id", lesson);
    carry = Object.fromEntries(
      ((rows ?? []) as unknown as { project_id: string; hatch?: unknown; doodle?: unknown }[])
        .filter((r) => r.hatch != null || r.doodle != null)
        .map((r) => [r.project_id, module === "blip" ? { hatch: r.hatch } : { doodle: r.doodle }]),
    );
  }

  // every alert this child has raised (no time window: the peek panel is the
  // teacher's full view of one child)
  const alerts = await roomAlerts([student.id], null, 50);

  res.json({ student, progress: progress ?? null, quizEvents: quizEvents ?? [], carry, alerts });
});

// ── Teacher-in-room progress (separate from sandbox /api/state) ──────
router.get("/:id/me/progress", async (req, res) => {
  const room = await ownedRoom(req.params.id, req.userId!);
  if (!room) return res.status(404).json({ error: "room not found" });

  const { data } = await supabaseAdmin
    .from("room_teacher_progress")
    .select("project_id, current_task_id, completed_task_ids, total_elapsed_ms, extra, updated_at")
    .eq("room_id", room.id)
    .eq("teacher_id", req.userId!)
    .maybeSingle();
  res.json({ progress: data ?? null });
});

const TeacherProgressBody = z.object({
  projectId: z.string().min(1),
  state: z.record(z.unknown()),
});

router.put("/:id/me/progress", idempotency(), async (req, res) => {
  const room = await ownedRoom(req.params.id, req.userId!);
  if (!room) return res.status(404).json({ error: "room not found" });

  const parsed = TeacherProgressBody.safeParse(req.body);
  if (!parsed.success) return res.status(400).json({ error: "invalid request body" });
  const { projectId, state } = parsed.data;
  const s = state as {
    currentTaskId?: string;
    completedTaskIds?: string[];
    totalElapsedMs?: number;
    rescuedFriends?: string[];
    appLab?: { blocks?: unknown };
    completedAt?: number | null;
  };

  // completed_at lifecycle (same as student_progress + project_states):
  //   • number → stamp ONCE (preserve a prior ship date)
  //   • null   → CLEAR (reset genuinely un-completes; stops the stale value
  //              flooding back → finale re-fire + portfolio stuck done)
  //   • absent → leave untouched
  let stampCompletedAt: string | undefined;
  let clearCompletedAt = false;
  if (typeof s.completedAt === "number") {
    const { data: existing, error: cErr } = await supabaseAdmin
      .from("room_teacher_progress")
      .select("completed_at")
      .eq("room_id", room.id)
      .eq("teacher_id", req.userId!)
      .maybeSingle();
    if (cErr) {
      console.warn("[rooms] completed_at read failed, skipping stamp:", cErr.message);
    } else if (!existing?.completed_at) {
      stampCompletedAt = new Date().toISOString();
    }
  } else if (s.completedAt === null) {
    clearCompletedAt = true;
  }

  const { error } = await supabaseAdmin.from("room_teacher_progress").upsert({
    room_id: room.id,
    teacher_id: req.userId!,
    project_id: projectId,
    current_task_id: s.currentTaskId ?? null,
    completed_task_ids: Array.isArray(s.completedTaskIds) ? s.completedTaskIds : [],
    total_elapsed_ms: typeof s.totalElapsedMs === "number" ? Math.round(s.totalElapsedMs) : 0,
    blocks_json: s.appLab?.blocks ?? null,
    rescued_friends: Array.isArray(s.rescuedFriends) ? s.rescuedFriends : [],
    extra: state,
    ...(stampCompletedAt ? { completed_at: stampCompletedAt } : {}),
    ...(clearCompletedAt ? { completed_at: null } : {}),
  });
  if (error) return res.status(500).json({ error: `save failed: ${error.message}` });
  // P1.4: no audit_events row per teacher-rehearsal autosave (reader-less flood;
  // see migration 019). The rehearsal state lives in room_teacher_progress.
  res.json({ ok: true });
});

export default router;
