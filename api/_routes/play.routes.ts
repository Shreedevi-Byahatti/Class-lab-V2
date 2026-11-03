// Student-facing API — authenticated by the play-link token, not a JWT.
// Everything here writes through the service-role client; teacher-vs-
// teacher isolation is enforced by RLS on the dashboard read side.
import { Router, type Response } from "express";
import { z } from "zod";
import { supabaseAdmin } from "../_utils/supabase.js";
import { requireStudent, resolveStudentToken, touchLastSeen } from "../_utils/playAuth.js";
import { canonicalProjectId } from "../_utils/projectAlias.js";
import { buildBugReportRow, persistBugReport } from "../_utils/bugReport.js";
import { generateImage, downloadAndStoreImage } from "../_generation/imageGenerator.js";
import { expandImagePrompt } from "../_generation/aiAssist.js";
import { LESSON_AI_LINES, LESSON_AI_PROMPT_VERSION, LESSON_PROMPT_MAX, LIVE_AI_LESSONS, explainFn, lessonAsk } from "../_liveai/lessonAi.js";
import { flag } from "../_utils/platformFlags.js";
import { SafetyUnavailable, redactPersonal, type SafetyVerdict } from "../_liveai/safety.js";
import { CONCY_LINES, CONCY_BUDGET_MS, CONCY_MODERATION_TIMEOUT_MS, concyAudience, concyChat, concySafety, concySafetyMode, lineFor, screenReply, screenRequest, type Screened } from "../_liveai/concy.js";
import { CONCY_TRACE_TYPE, newConcyTrace, finishConcyTrace, type ConcyTrace } from "../_liveai/trace.js";
import { uploadToStorage, getPublicUrl, listStorageFolder, removeStorageObjects } from "../_utils/storage.js";
import {
  LIMITS,
  rateLimit,
  getStudentSpendCents,
  getTeacherDailySpendCents,
  noteSpend,
  reserveSpend,
} from "../_utils/limits.js";
import {
  getStudentCredits,
  spendStudentCredits,
  refundStudentCredits,
  CreditsUnavailable,
  CREDIT_KEY_RE,
  REFUNDABLE_OPS,
  SPENT_BY_STUDENT,
} from "../_utils/studentCredits.js";
import { chargeAi, refundAi, withDeadline, NOT_ENOUGH_CREDITS, CHAT_DEADLINE_MS, IMAGE_DEADLINE_MS, type AiCharge } from "../_utils/aiCharge.js";
import { CREDIT_OPS } from "../_utils/creditCosts.js";
import { ownStepOf, stepToStamp } from "../_utils/stepStamp.js";
import { isPublishedLesson, roomCurriculum } from "../_utils/lessonPolicy.js";

const HOUR = 60 * 60 * 1000;
// Kid-friendly cap message — the worker surfaces `error` to the stage.
const CAP_MESSAGE = "Robo's paint is drying! Ask your teacher for more art time.";

const router = Router();

// ── POST /api/play/hello { token } ────────────────────────────────────
// Link-open handshake: validates the token and returns who the student
// is + their saved progress, so the client can hydrate before rendering.
const HelloBody = z.object({ token: z.string().min(16).max(128) });

router.post("/hello", async (req, res) => {
  // Per-IP brake against token-guessing. Express must have `trust proxy`
  // set in index.ts for req.ip to reflect the real client (not a spoofed
  // X-Forwarded-For header). Plus a global secondary bucket so even an
  // attacker rotating IPs can't unboundedly hammer the endpoint.
  const ip = req.ip ?? req.socket.remoteAddress ?? "?";
  const rlGlobal = rateLimit(`hello:global`, LIMITS.helloPerIpPerHour() * 10, HOUR);
  if (!rlGlobal.ok) {
    res.setHeader("Retry-After", String(rlGlobal.retryAfterSec));
    return res.status(429).json({ error: "too_many_attempts" });
  }
  const rl = rateLimit(`hello:${ip}`, LIMITS.helloPerIpPerHour(), HOUR);
  if (!rl.ok) {
    res.setHeader("Retry-After", String(rl.retryAfterSec));
    return res.status(429).json({ error: "too_many_attempts" });
  }
  // safeParse, never .parse. This handler is async AND unauthenticated, and
  // express@4 does not forward async rejections -- lib/router/layer.js:94-98
  // wraps the call in a SYNCHRONOUS try/catch, so a throwing parse escapes the
  // error middleware at index.ts:60-69 and the request is NEVER answered.
  // Measured against staging 2026-08-16: {} / {"token":"abc"} / {"token":123}
  // each hung with no response until the client gave up at 40s, while a
  // well-formed-but-unknown token returned 404 in 2.1s. A child whose /play
  // link is truncated or line-wrapped sits on "Getting your lab ready" forever.
  const parsed = HelloBody.safeParse(req.body);
  if (!parsed.success) return res.status(400).json({ error: "invalid_link_token" });
  const student = await resolveStudentToken(parsed.data.token);
  if (!student) {
    return res.status(404).json({ error: "invalid_or_revoked_link" });
  }
  touchLastSeen(student.id);

  const { data: progress } = await supabaseAdmin
    .from("student_progress")
    .select("project_id, current_task_id, completed_task_ids, total_elapsed_ms, extra, updated_at")
    .eq("student_id", student.id)
    .eq("project_id", canonicalProjectId(student.projectId))
    .maybeSingle();

  // Roster for the in-workspace avatar strip — names only (NEVER tokens)
  // so the kid sees who else is in the room. Includes the teacher.
  const [{ data: roomRoster }, { data: roomTeacher }] = await Promise.all([
    supabaseAdmin
      .from("students")
      .select("id, name, grade")
      .eq("class_id", student.classId)
      .order("created_at", { ascending: true }),
    supabaseAdmin
      .from("classes")
      .select("name, teachers ( id, display_name )")
      .eq("id", student.classId)
      .maybeSingle(),
  ]);
  const teacherJoined = (
    Array.isArray(roomTeacher?.teachers) ? roomTeacher?.teachers[0] : roomTeacher?.teachers
  ) as { id: string; display_name: string } | null;

  void supabaseAdmin.from("student_events").insert({
    student_id: student.id,
    type: "session_open",
    payload: {},
  }).then(({ error }) => { if (error) console.warn("[play] event insert failed:", error.message); });

  res.json({
    student: { id: student.id, name: student.name },
    classId: student.classId,
    // The caller's own grade (null when unset). Shown and checked, but a paid
    // Home picks its lessons from the ROOM's curriculum below, not this grade.
    grade: student.grade,
    // Paid: the room's course + grade (rooms.logic.ts roomCurriculum), the
    // curriculum whose modules Home lists. Null for demo, or when it cannot be
    // told (the app then falls back to the grade, as before).
    curriculumId: student.type === "paid"
      ? roomCurriculum({ module_id: student.classModuleId, project_id: student.projectId })?.id ?? null
      : null,
    roomName: roomTeacher?.name ?? "",
    teacher: teacherJoined
      ? { id: teacherJoined.id, name: teacherJoined.display_name || "Teacher" }
      : null,
    members: (roomRoster ?? []).map((s) => ({ id: s.id, name: s.name, grade: s.grade ?? null })),
    projectId: student.projectId,
    // Classroom lock state for the projects page: a paid student sees the whole
    // curriculum but only `unlocked` lessons are playable. Demo students: type
    // 'demo', empty unlocked (their single project is always open).
    studentType: student.type,
    unlocked: student.unlockedProjects,
    progress: progress ?? null,
  });
});

// ── POST /api/play/ping ───────────────────────────────────────────────
// Liveness heartbeat. `requireStudent` already stamps students.last_seen_at,
// so this route just needs to authenticate and return. The client fires it on
// a ~15s interval so the teacher's live view shows a working student as active
// even when the realtime WebSocket drops (Safari/mobile suspend it) — HTTP
// survives tab-suspension far better than a socket. No body, no spend, no work.
router.post("/ping", requireStudent, (_req, res) => {
  res.status(204).end();
});

// ── GET /api/play/progress/all ────────────────────────────────────────
// P7-lite: EVERY progress row for the calling student, summaries only (no
// state blobs). Powers cross-device journey states on the Projects page —
// a classroom is shared iPads, so local-only state reads "new" on the next
// device. Registered before "/progress" for clarity; paths are distinct.
router.get("/progress/all", requireStudent, async (req, res) => {
  const { data, error } = await supabaseAdmin
    .from("student_progress")
    .select("project_id, current_task_id, completed_task_ids, total_elapsed_ms, completed_at, updated_at")
    .eq("student_id", req.student!.id);
  if (error) return res.status(500).json({ error: "db_error" });
  res.json({ progress: data ?? [] });
});

// ── GET /api/play/progress ────────────────────────────────────────────
router.get("/progress", requireStudent, async (req, res) => {
  // Per-lesson rows (012 Phase C): return the row for the lesson the client is
  // loading (?projectId=), falling back to the student's active lesson.
  const wantId =
    typeof req.query.projectId === "string" && req.query.projectId
      ? req.query.projectId
      : req.student!.projectId;
  const { data } = await supabaseAdmin
    .from("student_progress")
    .select("project_id, current_task_id, completed_task_ids, total_elapsed_ms, extra, updated_at")
    .eq("student_id", req.student!.id)
    .eq("project_id", canonicalProjectId(wantId))
    .maybeSingle();
  res.json({ progress: data ?? null });
});

// ── PUT /api/play/progress ────────────────────────────────────────────
// The client sends its full project-state blob (same shape the teacher
// flow saves to /api/state). We persist the blob in `extra` for lossless
// rehydration AND extract the dashboard-facing columns so the teacher
// grid + live mirror can read them without parsing the blob.
const ProgressBody = z.object({
  projectId: z.string().min(1),
  state: z.record(z.unknown()),
});

router.put("/progress", requireStudent, async (req, res) => {
  const parsed = ProgressBody.safeParse(req.body);
  if (!parsed.success) return res.status(400).json({ error: "invalid request body" });
  const { projectId, state } = parsed.data;
  // Paid-classroom access: a paid student may only save progress for a lesson
  // the teacher has UNLOCKED and that is still PUBLISHED (lessonLocked).
  if (req.student!.type === "paid" && lessonLocked(req, projectId)) {
    return res.status(403).json({ error: "lesson_locked" });
  }
  // NOT ENFORCED YET — deliberately. A demo room has one project, so in
  // principle a demo student should only save progress for THAT lesson. But
  // measured against live prod, 20.3% of demo progress rows (203/1000) point
  // at a DIFFERENT project than their room's — legitimately, because a teacher
  // changing the room's lesson (POST /rooms/:id/lesson) leaves every earlier
  // row behind. Enforcing here would 403 one demo child in five mid-session.
  // This lands as log-only behind PROJECTID_ENFORCE first (the pattern P1.2
  // used for the admin gate): measure, then flip. The AI gates below are safe
  // to ship now because they are opt-in — they only fire when a client sends
  // projectId, and no client does yet.
  const s = state as {
    currentTaskId?: string;
    completedTaskIds?: string[];
    totalElapsedMs?: number;
    rescuedFriends?: string[];
    appLab?: { blocks?: unknown };
    appLabProjects?: Record<string, { blocks?: unknown; rescuedFriends?: string[] }>;
  };
  // The real client keeps App Lab state per-project at
  // state.appLabProjects[projectId]; the flat state.appLab shape is kept
  // as a fallback for the stress harness.
  const appLab = s.appLabProjects?.[projectId] ?? s.appLab ?? {};
  const blocks = (appLab as { blocks?: unknown }).blocks ?? null;
  // The step this canvas belongs to, when the app says (per-step canvases).
  const ownStep = ownStepOf(appLab);
  const rescued = (appLab as { rescuedFriends?: string[] }).rescuedFriends
    ?? s.rescuedFriends ?? [];
  const currentTaskId = s.currentTaskId ?? null;

  // Per-step snapshots: remember the blocks the child built while each task
  // was current, so the teacher can review any completed step later.
  // Only written when there's something to stamp — omitting the column
  // on upsert leaves the existing map untouched.
  let blocksByTask: Record<string, unknown> | undefined;
  if ((ownStep || currentTaskId) && blocks != null) {
    const { data: existing, error: selErr } = await supabaseAdmin
      .from("student_progress")
      .select("blocks_by_task, blocks_json, current_task_id")
      .eq("student_id", req.student!.id)
      .eq("project_id", canonicalProjectId(projectId))
      .maybeSingle();
    // If the SELECT failed (transient DB blip), DO NOT write blocks_by_task —
    // otherwise we'd overwrite every prior task's snapshot with just the
    // current one. blocks_json still saves below; only the snapshot map
    // skips this round and catches up on the next successful save.
    if (selErr) {
      console.warn("[play] blocks_by_task read failed, skipping snapshot:", selErr.message);
    } else {
      // WHICH step to stamp (_utils/stepStamp.ts): never the live step just
      // because the child moved there with another step's canvas.
      const step = stepToStamp({ existing, blocks, ownStep, currentTaskId });
      if (step) blocksByTask = { ...((existing?.blocks_by_task as Record<string, unknown>) ?? {}), [step]: blocks };
    }
  }

  // completed_at lifecycle. Client signals via state.completedAt (a number when
  // shipped, null after a reset — markProjectComplete / resetProject):
  //   • number → stamp ONCE (preserve a prior "shipped on X" timestamp)
  //   • null   → CLEAR (a reset genuinely un-completes; without this the stale
  //              timestamp floods back → finale re-fires + portfolio stuck done)
  //   • absent → leave untouched (defensive; the real client always sends it)
  let stampCompletedAt: string | undefined;
  let clearCompletedAt = false;
  const clientCompletedAt = (state as { completedAt?: number | null }).completedAt;
  if (typeof clientCompletedAt === "number") {
    const { data: existing, error: cErr } = await supabaseAdmin
      .from("student_progress")
      .select("completed_at")
      .eq("student_id", req.student!.id)
      .eq("project_id", canonicalProjectId(projectId))
      .maybeSingle();
    if (cErr) {
      console.warn("[play] completed_at read failed, skipping stamp:", cErr.message);
    } else if (!existing?.completed_at) {
      stampCompletedAt = new Date().toISOString();
    }
  } else if (clientCompletedAt === null) {
    clearCompletedAt = true;
  }

  const { error } = await supabaseAdmin.from("student_progress").upsert({
    student_id: req.student!.id,
    // room_id (= the student's class) lets the teacher subscribe to the whole
    // room in ONE realtime channel (migration 013). Requires 013 applied first.
    room_id: req.student!.classId,
    project_id: canonicalProjectId(projectId),
    current_task_id: currentTaskId,
    completed_task_ids: Array.isArray(s.completedTaskIds) ? s.completedTaskIds : [],
    total_elapsed_ms: typeof s.totalElapsedMs === "number" ? Math.round(s.totalElapsedMs) : 0,
    blocks_json: blocks,
    ...(blocksByTask !== undefined ? { blocks_by_task: blocksByTask } : {}),
    rescued_friends: Array.isArray(rescued) ? rescued : [],
    extra: state,
    ...(stampCompletedAt ? { completed_at: stampCompletedAt } : {}),
    ...(clearCompletedAt ? { completed_at: null } : {}),
  });
  if (error) {
    return res.status(500).json({ error: `progress save failed: ${error.message}` });
  }
  // P1.4: no audit_events row per autosave (reader-less flood; see migration 019).
  // The student's progress lives in student_progress; typed telemetry is student_events.
  res.json({ ok: true });
});

// ── POST /api/play/event { type, payload } ────────────────────────────
// EVENT CONTRACT (P1.5 — projectId rider): every event SHOULD carry
// `payload.projectId` so P4 can run projectId existence/canonicalization checks
// and P7 can roll up progress per lesson. The one live event today —
// `quiz_answer` (fired from ConceptBeats.tsx) — already does. When P7 starts
// firing `task_start`/`task_complete`/`run`/`win`/… each MUST include
// `payload.projectId`. The rider rides in the `payload` jsonb by design:
// student_events has no `project_id` column, and adding one is a P7
// progress-truth decision (indexed column + backfill), NOT a premature prod
// migration here for data nothing reads yet.
const EventBody = z.object({
  type: z.enum([
    "session_open",
    "task_start",
    "task_complete",
    "run",
    "win",
    "crash",
    "ai_call",
    "story_replay",
    "project_complete",
    "quiz_answer",
  ]),
  payload: z.record(z.unknown()).optional(),
});

router.post("/event", requireStudent, async (req, res) => {
  const parsed = EventBody.safeParse(req.body);
  if (!parsed.success) return res.status(400).json({ error: "invalid request body" });
  const { type, payload } = parsed.data;
  const { error } = await supabaseAdmin.from("student_events").insert({
    student_id: req.student!.id,
    type,
    payload: payload ?? {},
  });
  if (error) {
    return res.status(500).json({ error: `event insert failed: ${error.message}` });
  }
  res.json({ ok: true });
});

// ── Credits, kept on the server (migration 021) ───────────────────────
// The balance is the server's number, so credits added from the backend
// (scripts/credits.mjs) reach the child. Prices come from the server's own
// table (creditCosts.ts): the app says WHICH action, never how much.
// 503 credits_unavailable = migration not applied; the app keeps its
// browser wallet, exactly as before this route existed.
const creditsUnavailable = (res: Response, e: unknown) => {
  if (e instanceof CreditsUnavailable) {
    console.warn("[play] credits unavailable:", e.message);
    return res.status(503).json({ error: "credits_unavailable" });
  }
  throw e;
};

router.get("/credits", requireStudent, async (req, res) => {
  try {
    res.json(await getStudentCredits(req.student!));
  } catch (e) {
    creditsUnavailable(res, e);
  }
});

const SpendCreditsBody = z.object({
  op: z.enum(CREDIT_OPS),
  key: z.string().regex(CREDIT_KEY_RE).optional(),
  reason: z.string().max(160).optional(),
});

router.post("/credits/spend", requireStudent, async (req, res) => {
  const parsed = SpendCreditsBody.safeParse(req.body);
  if (!parsed.success) return res.status(400).json({ error: "invalid request body" });
  const { op, key, reason } = parsed.data;
  try {
    const r = await spendStudentCredits(req.student!, op, key ?? null, reason ?? null);
    if (r.status === "insufficient") {
      return res.status(402).json({ error: "not_enough_credits", balance: r.balance, cost: r.cost });
    }
    res.json(r);
  } catch (e) {
    creditsUnavailable(res, e);
  }
});

const RefundCreditsBody = z.object({
  op: z.enum(REFUNDABLE_OPS),
  key: z.string().regex(CREDIT_KEY_RE),
  reason: z.string().max(160).optional(),
});

router.post("/credits/refund", requireStudent, async (req, res) => {
  const parsed = RefundCreditsBody.safeParse(req.body);
  if (!parsed.success) return res.status(400).json({ error: "invalid request body" });
  const { op, key, reason } = parsed.data;
  try {
    // Only the app's own /credits/spend charges: a charge an AI route made is
    // refunded by that route when its call fails, never on a client's word.
    const r = await refundStudentCredits(req.student!, op, key, reason ?? null, { onlyBy: SPENT_BY_STUDENT });
    if (r.status === "not_found") return res.status(404).json({ error: "no_such_spend", balance: r.balance });
    res.json(r);
  } catch (e) {
    creditsUnavailable(res, e);
  }
});

// ── POST /api/play/report — student-filed bug report ──────────────────
// Same payload as the teacher route, but identity comes from the play token:
// tagged with BOTH the student and their teacher. Never blocks a learner.
router.post("/report", requireStudent, async (req, res) => {
  const b = (req.body ?? {}) as Record<string, unknown>;
  await persistBugReport({
    ...buildBugReportRow(b, req.headers["user-agent"]),
    student_id: req.student!.id,
    teacher_id: req.student!.teacherId,
  });
  res.json({ ok: true });
});

// ── POST /api/play/ai/image — the kid-facing paint/sticker blocks ────
// Uses the SERVER's provider keys (students have no settings). Cost is
// recorded as an ai_call event; per-student caps land in the next chunk.
/** Marks a request the app charges for (the picture wizard, the rocket/kit
 *  paint, the Concy chat panel). The server charges BEFORE calling the
 *  provider and refunds if the call fails (aiCharge.ts). Absent = not charged
 *  here, as before: Blockly AI blocks on Run, and any tab still running the
 *  old app (which charged through /credits/spend instead). */
const CreditMark = z.object({ key: z.string().regex(CREDIT_KEY_RE) }).optional();

/** A charged call the server will not run. true = answered. */
function refuseCharge(res: Response, charge: AiCharge): boolean {
  if (charge.status === "insufficient") {
    res.status(402).json({ error: NOT_ENOUGH_CREDITS, reason: "not_enough_credits", balance: charge.balance, cost: charge.cost });
    return true;
  }
  if (charge.status === "key_used") {
    res.status(409).json({ error: "That request was already used. Please try again.", reason: "credit_key_used", balance: charge.balance });
    return true;
  }
  return false;
}

const PlayImageBody = z.object({
  prompt: z.string().min(1).max(1000),
  filename: z.string().min(1).max(200),
  aspectRatio: z.string().optional(),
  imageUrls: z.array(z.string().url()).max(4).optional(),
  /** Post-process through fal background-removal for real alpha (kit designer).
   *  Additive + optional; old clients simply never send it. */
  transparent: z.boolean().optional(),
  /** The lesson this spend is for. Optional/additive (old clients never send
   *  it); when a demo client tags the request the server rejects a foreign
   *  project, so a demo student can only spend AI on their own room lesson. */
  projectId: z.string().min(1).optional(),
  credit: CreditMark,
});

router.post("/ai/image", requireStudent, async (req, res) => {
  try {
    const body = PlayImageBody.parse(req.body);

    // Demo access: a demo student may only spend AI on their own room project
    // (mirrors the PUT /progress demo gate). When the client tags the request
    // with a projectId, a foreign one is rejected. Canonical compare handles a
    // legacy slug alias.
    if (
      req.student!.type !== "paid" &&
      body.projectId &&
      canonicalProjectId(body.projectId) !== canonicalProjectId(req.student!.projectId)
    ) {
      return res.status(403).json({ error: "demo_locked" });
    }
    if (paidAiLocked(req, body.projectId)) return res.status(403).json({ error: "lesson_locked" });

    // ── Caps: per-student call rate, per-student lifetime spend, and
    // per-teacher daily spend — all enforced BEFORE the paid call. ──
    const rl = rateLimit(`ai:${req.student!.id}`, LIMITS.studentAiCallsPerHour(), HOUR);
    if (!rl.ok) {
      res.setHeader("Retry-After", String(rl.retryAfterSec));
      return res.status(429).json({ error: CAP_MESSAGE, reason: "rate_capped" });
    }
    const [studentSpend, teacherSpend] = await Promise.all([
      getStudentSpendCents(req.student!.id),
      getTeacherDailySpendCents(req.student!.teacherId),
    ]);
    if (studentSpend >= LIMITS.studentSpendCapCents()) {
      return res.status(429).json({ error: CAP_MESSAGE, reason: "student_spend_capped" });
    }
    if (teacherSpend >= LIMITS.teacherDailySpendCapCents()) {
      return res.status(429).json({ error: CAP_MESSAGE, reason: "teacher_spend_capped" });
    }

    const falKey = process.env.FAL_KEY ?? "";
    if (!falKey) throw new Error("image generation not configured (FAL_KEY missing)");

    // Credits: a charged picture is paid for here, BEFORE the provider is
    // called; students always get the basic model, so it is "image-basic".
    const charge = await chargeAi(req.student!, "image-basic", body.credit, `picture: ${body.filename}`.slice(0, 160));
    if (refuseCharge(res, charge)) return;

    // Pre-reserve max image cost so concurrent requests for the same
    // student see the inflated counter and the cap actually caps.
    // Without this, N parallel /ai/image calls all pass the read above
    // before any one updates noteSpend — kid burns N× the cap.
    const IMAGE_RESERVATION_CENTS = 4;
    const refund = reserveSpend(req.student!.id, req.student!.teacherId, IMAGE_RESERVATION_CENTS);

    let result;
    let stored;
    // ONE timestamp for the path and the id: GET /outputs rebuilds the id from
    // the stored name ({ts}-{filename}), so the id the progress blob keeps
    // resolves again after a reload (it used two Date.now() calls, ms apart).
    const stamp = Date.now();
    try {
      // ended before the app's own timeout, so a slow picture fails HERE and
      // is refunded, rather than arriving after the app stopped listening
      ({ result, stored } = await withDeadline((async () => {
        const result = await generateImage({
          prompt: body.prompt,
          imageUrls: body.imageUrls,
          aspectRatio: body.aspectRatio,
          transparent: body.transparent,
          falKey,
        });
        const stored = await downloadAndStoreImage(
          result.url,
          `students/${req.student!.id}/${req.student!.projectId}/${stamp}-${body.filename}`,
        );
        return { result, stored };
      })(), IMAGE_DEADLINE_MS, "That picture took too long. Please try again."));
    } catch (genErr) {
      refund();
      // no picture reached the child, so the credits go back
      await refundAi(req.student!, charge, "picture failed");
      throw genErr;
    }
    // Refund the reservation and book the actual cost — keeps the counter
    // accurate when actual diverges from the estimate.
    refund();
    noteSpend(req.student!.id, req.student!.teacherId, result.costCents);
    void supabaseAdmin.from("student_events").insert({
      student_id: req.student!.id,
      type: "ai_call",
      payload: { kind: "image", costCents: result.costCents, prompt: body.prompt.slice(0, 200) },
    }).then(({ error }) => { if (error) console.warn("[play] ai event failed:", error.message); });
    // Shape-compatible with the teacher /api/tools/image response. The asset
    // MUST carry a unique id: the client store keys assets by id (putAsset),
    // so an id-less response made every generated image land on the same
    // "undefined" key — the second image silently replaced the first in the UI.
    res.json({
      asset: {
        id: libraryAssetId(req.student!.id, stamp),
        public_url: stored.publicUrl,
        filename: body.filename,
        kind: "image",
        created_at: new Date().toISOString(),
      },
      costCents: result.costCents,
      ...(charge.status === "charged" ? { credits: { balance: charge.balance } } : {}),
    });
  } catch (e: any) {
    const raw = String(e?.message ?? "failed");
    let msg = raw;
    if (/^(Forbidden|forbidden)$/i.test(raw)) {
      msg = "FAL rejected the API key. Ask your teacher to check FAL_KEY in the server config.";
    } else if (/^(Unauthorized|unauthorized)$/i.test(raw)) {
      msg = "FAL says the key is invalid. Ask your teacher.";
    }
    console.error("[/api/play/ai/image] error:", raw);
    res.status(400).json({ error: msg });
  }
});

// ── POST /api/play/ai/chat — Concy chat for students ─────────────────
const PlayChatBody = z.object({
  messages: z
    .array(z.object({ role: z.enum(["user", "assistant"]), content: z.string() }))
    .min(1)
    .max(20),
  context: z
    .object({
      projectTitle: z.string().optional(),
      currentTaskTitle: z.string().optional(),
      currentCode: z.string().optional(),
      recentError: z.string().optional(),
      extra: z.string().optional(),
    })
    .optional(),
  /** The lesson this spend is for. Optional/additive (old clients never send
   *  it); when a demo client tags the request the server rejects a foreign
   *  project, so a demo student can only spend AI on their own room lesson. */
  projectId: z.string().min(1).max(120).optional(),
  /** The lesson's grade band ("1-2", "6-8"); only used when the student has
   *  no grade of their own, to pick Concy's words. Never a safety input. */
  ageBand: z.string().max(16).optional(),
  credit: CreditMark,
});

/** One Concy turn, written ONCE as its trace (Suneet, 2026-10-29: the trace is
 *  the one place a turn is logged, kept as lesson data). Tracing is fail-soft:
 *  a failed write never touches the child's chat. */
function writeConcyTrace(studentId: string, trace: ConcyTrace) {
  void supabaseAdmin.from("student_events").insert({
    student_id: studentId,
    type: CONCY_TRACE_TYPE,
    payload: trace,
  }).then(({ error }) => { if (error) console.warn("[play] trace write failed:", error.message); });
}

router.post("/ai/chat", requireStudent, async (req, res) => {
  try {
    const body = PlayChatBody.parse(req.body);
    // Demo access: a demo student may only spend AI on their own room project
    // (mirrors the PUT /progress demo gate). When the client tags the request
    // with a projectId, a foreign one is rejected. Canonical compare handles a
    // legacy slug alias.
    if (
      req.student!.type !== "paid" &&
      body.projectId &&
      canonicalProjectId(body.projectId) !== canonicalProjectId(req.student!.projectId)
    ) {
      return res.status(403).json({ error: "demo_locked" });
    }
    if (paidAiLocked(req, body.projectId)) return res.status(403).json({ error: "lesson_locked" });
    const rl = rateLimit(`ai:${req.student!.id}`, LIMITS.studentAiCallsPerHour(), HOUR);
    if (!rl.ok) {
      res.setHeader("Retry-After", String(rl.retryAfterSec));
      return res.status(429).json({ error: "Concy needs a little nap! Try again soon.", reason: "rate_capped" });
    }
    // Spend caps apply to chat too — previously chat was rate-limited but
    // uncapped on cost, so a class chatting all day had no budget brake.
    const [studentSpend, teacherSpend] = await Promise.all([
      getStudentSpendCents(req.student!.id),
      getTeacherDailySpendCents(req.student!.teacherId),
    ]);
    if (studentSpend >= LIMITS.studentSpendCapCents()) {
      return res.status(429).json({ error: "Concy is taking a long nap! Ask your teacher.", reason: "student_spend_capped" });
    }
    if (teacherSpend >= LIMITS.teacherDailySpendCapCents()) {
      return res.status(429).json({ error: "Concy is taking a long nap! Ask your teacher.", reason: "teacher_spend_capped" });
    }
    const openaiKey = process.env.OPENAI_API_KEY ?? "";
    if (!openaiKey) throw new Error("chat not configured (OPENAI_API_KEY missing)");

    // Safety (docs/ai-studio/live-ai/PHASE-0-CONCY.md), BEFORE any charge.
    // MONITOR mode (the default, Suneet 2026-10-29): every flag is traced and
    // shown to the room's teacher, but the child is never stopped; their message
    // reaches Concy, and an upset child sees the trusted-adult line first.
    // ENFORCE mode: a flagged message gets a help line instead, and an unchecked
    // one is not sent.
    const started = Date.now();
    const mode = concySafetyMode();
    const monitor = mode === "monitor";
    const question = body.messages[body.messages.length - 1]?.content ?? "";
    const audience = concyAudience(req.student!.grade, body.ageBand);
    const trace = newConcyTrace({
      projectId: body.projectId,
      task: body.context?.currentTaskTitle,
      mode,
      audience: audience.who,
      question,
    });
    const checker = concySafety(openaiKey);
    let screened: Screened | null = null;
    try {
      screened = await screenRequest(checker, body.messages, body.context, monitor);
    } catch (e) {
      if (!(e instanceof SafetyUnavailable)) throw e;
      writeConcyTrace(req.student!.id, finishConcyTrace(trace, { outcome: "unavailable", started }));
      return res.status(503).json({ error: CONCY_LINES.unavailable, reason: "concy_unavailable" });
    }
    trace.input = screened.block
      ? { flag: screened.recorded.category, ...(screened.recorded.disclosure ? { disclosure: true } : {}), vendorOk: screened.vendorOk }
      : { flag: null, vendorOk: screened.vendorOk };
    trace.ms.check = Date.now() - started;
    if (screened.block && !monitor) {
      writeConcyTrace(req.student!.id, finishConcyTrace(trace, { outcome: "blocked", reply: screened.block.line, started }));
      // `safety: "input"` tells the chat panel to remove the child's words from
      // its history before they are saved
      return res.json({ reply: screened.block.line, costCents: 0, safety: "input" });
    }
    // a child who sounded upset or said someone is hurting them SEES the
    // trusted-adult line first, whatever the model says (Buddy session review)
    const helpLine = screened.block && screened.block.category === "distress" ? screened.block.line : null;
    // enforce mode sends only what passed; monitor mode sends what the child
    // sent, except private details: the model sees "[phone]", never the number
    // (the child still gets an answer; staging test 2026-10-29)
    const toModel = !monitor && !screened.block
      ? { messages: screened.messages, context: screened.context }
      : { messages: body.messages.map((m) => (m.role === "user" ? { ...m, content: redactPersonal(m.content) } : m)), context: body.context };

    // Credits: a charged chat message is paid for here, before the call.
    const charge = await chargeAi(req.student!, "ai-chat", body.credit, "Concy chat");
    if (refuseCharge(res, charge)) {
      writeConcyTrace(req.student!.id, finishConcyTrace(trace, { outcome: "no_credit", started }));
      return;
    }

    const CHAT_RESERVATION_CENTS = 1;
    const refund = reserveSpend(req.student!.id, req.student!.teacherId, CHAT_RESERVATION_CENTS);
    // Both moderation calls AND the model fit inside the app's own wait: the
    // model gets what is left after the first check, minus room for the
    // reply check (critic pass 2026-10-29: a slow check made a child pay for
    // an answer the app had stopped waiting for).
    const modelDeadline = Math.max(3_000, Math.min(CHAT_DEADLINE_MS, CONCY_BUDGET_MS - (Date.now() - started) - CONCY_MODERATION_TIMEOUT_MS));
    const modelStarted = Date.now();
    let r;
    try {
      // ended before the app's own timeout, so a slow reply fails HERE and is
      // refunded, rather than arriving after the app stopped listening
      r = await withDeadline(
        concyChat()({ ...toModel, openaiKey, audience }),
        modelDeadline,
        "Concy took too long to answer. Please try again.",
      );
    } catch (chatErr) {
      refund();
      await refundAi(req.student!, charge, "chat failed");
      writeConcyTrace(req.student!.id, finishConcyTrace(trace, { outcome: "model_failed", started, modelStarted }));
      throw chatErr;
    }
    refund();
    noteSpend(req.student!.id, req.student!.teacherId, r.costCents);
    trace.ms.model = Date.now() - modelStarted;
    trace.costCents = r.costCents;
    // The reply is checked before it is shown or saved. A reply the vendor
    // flags (never game violence in a game) is withheld in BOTH modes: those are
    // the model's words, not the child's. In monitor mode our own rules only
    // record, and an unchecked reply is shown. A withheld reply gives the credit
    // back, and the help line still comes first.
    const replyStarted = Date.now();
    let replyCheck;
    try {
      replyCheck = await screenReply(checker, r.reply, question, monitor);
    } catch (e) {
      if (!(e instanceof SafetyUnavailable)) throw e;
      await refundAi(req.student!, charge, "reply not checked");
      writeConcyTrace(req.student!.id, finishConcyTrace(trace, { outcome: "unavailable", started, modelReply: r.reply }));
      return res.status(503).json({ error: CONCY_LINES.unavailable, reason: "concy_unavailable" });
    }
    trace.ms.replyCheck = Date.now() - replyStarted;
    const v = replyCheck.verdict;
    const withhold = !v.ok && (!monitor || !!v.byVendor);
    trace.replyCheck = v.ok
      ? { flag: null, vendorOk: replyCheck.vendorOk }
      : { flag: v.category, byVendor: !!v.byVendor, withheld: withhold, vendorOk: replyCheck.vendorOk };
    void supabaseAdmin.from("student_events").insert({
      student_id: req.student!.id,
      type: "ai_call",
      payload: { kind: "chat", costCents: r.costCents },
    }).then(({ error }) => { if (error) console.warn("[play] ai event failed:", error.message); });
    if (withhold) {
      await refundAi(req.student!, charge, "reply refused");
      const shown = helpLine ? `${helpLine}\n\n${CONCY_LINES.replyRefused}` : CONCY_LINES.replyRefused;
      writeConcyTrace(req.student!.id, finishConcyTrace(trace, { outcome: "withheld", reply: shown, modelReply: r.reply, started }));
      return res.json({ reply: shown, costCents: r.costCents, safety: "reply" });
    }
    const shown = helpLine ? `${helpLine}\n\n${r.reply}` : r.reply;
    writeConcyTrace(req.student!.id, finishConcyTrace(trace, { outcome: "answered", reply: shown, started }));
    res.json({ ...r, reply: shown, ...(charge.status === "charged" ? { credits: { balance: charge.balance } } : {}) });
  } catch (e: any) {
    res.status(400).json({ error: e?.message ?? "failed" });
  }
});

// ── POST /api/play/ai/lesson — a lesson's own `await ai.ask(prompt)` ──
// Quiz Master (Grades 6-8). The same path as /ai/chat above: requireStudent,
// the demo lock, the same safety screen in the same mode, the same trace and
// teacher alert. Not charged (lesson AI is free to the child) and NOT logged
// as an `ai_call`: those count against the child's lifetime media/Concy cap,
// and a lesson must never spend it. The cost is still on the trace.
const PlayLessonAiBody = z.object({
  projectId: z.string().min(1).max(120),
  taskId: z.string().max(120).optional(),
  /** The step's title, for the teacher's alert ("Your first call"). */
  taskTitle: z.string().max(200).optional(),
  prompt: z.string().min(1).max(LESSON_PROMPT_MAX),
});

router.post("/ai/lesson", requireStudent, async (req, res) => {
  try {
    const body = PlayLessonAiBody.parse(req.body);
    const projectId = canonicalProjectId(body.projectId);
    if (!LIVE_AI_LESSONS.has(projectId)) return res.status(404).json({ error: LESSON_AI_LINES.notLive, reason: "not_live" });
    // The same lesson access as PUT /progress: a paid student only in a lesson
    // their teacher unlocked, a demo student only in their own room's lesson.
    if (lessonLocked(req, projectId)) return res.status(403).json({ error: "lesson_locked" });
    const rl = rateLimit(`lesson-ai:${req.student!.id}`, LIMITS.studentLessonAiCallsPerHour(), HOUR);
    if (!rl.ok) {
      res.setHeader("Retry-After", String(rl.retryAfterSec));
      return res.status(429).json({ error: LESSON_AI_LINES.busy, reason: "rate_capped" });
    }
    const openaiKey = process.env.OPENAI_API_KEY ?? "";
    if (!openaiKey) throw new Error("lesson AI not configured (OPENAI_API_KEY missing)");

    const started = Date.now();
    const mode = concySafetyMode();
    const monitor = mode === "monitor";
    const trace = newConcyTrace({
      surface: "quiz-master",
      projectId,
      task: body.taskTitle ?? body.taskId,
      mode,
      audience: concyAudience(req.student!.grade, "6-8").who,
      question: body.prompt,
      promptVersion: LESSON_AI_PROMPT_VERSION,
    });
    const messages = [{ role: "user" as const, content: body.prompt }];
    const checker = concySafety(openaiKey);
    let screened: Screened | null = null;
    try {
      screened = await screenRequest(checker, messages, {}, monitor);
    } catch (e) {
      if (!(e instanceof SafetyUnavailable)) throw e;
      writeConcyTrace(req.student!.id, finishConcyTrace(trace, { outcome: "unavailable", started }));
      return res.status(503).json({ error: LESSON_AI_LINES.unavailable, reason: "unavailable" });
    }
    trace.input = screened.block
      ? { flag: screened.recorded.category, ...(screened.recorded.disclosure ? { disclosure: true } : {}), vendorOk: screened.vendorOk }
      : { flag: null, vendorOk: screened.vendorOk };
    trace.ms.check = Date.now() - started;
    if (screened.block && !monitor) {
      writeConcyTrace(req.student!.id, finishConcyTrace(trace, { outcome: "blocked", reply: screened.block.line, started }));
      return res.json({ reply: screened.block.line, costCents: 0, safety: "input" });
    }
    // As in /ai/chat: an upset child sees the trusted-adult line first, and
    // the model sees "[phone]", never the number.
    const helpLine = screened.block && screened.block.category === "distress" ? screened.block.line : null;
    // The kill switch answers AFTER the child's words were checked: switched
    // off or not, a flagged prompt is traced (the teacher is alerted) and an
    // upset child still sees the help line first.
    if (await flag("LESSON_AI_OFF")) {
      writeConcyTrace(req.student!.id, finishConcyTrace(trace, { outcome: "unavailable", started }));
      return res.status(503).json({ error: helpLine ? `${helpLine}\n\n${LESSON_AI_LINES.off}` : LESSON_AI_LINES.off, reason: "lesson_ai_off" });
    }
    const toModel = !monitor && !screened.block && screened.messages[0] ? screened.messages[0].content : redactPersonal(body.prompt);

    const modelDeadline = Math.max(3_000, Math.min(CHAT_DEADLINE_MS, CONCY_BUDGET_MS - (Date.now() - started) - CONCY_MODERATION_TIMEOUT_MS));
    const modelStarted = Date.now();
    let r;
    try {
      r = await withDeadline(lessonAsk()({ prompt: toModel, openaiKey }), modelDeadline, LESSON_AI_LINES.unavailable);
    } catch (askErr) {
      writeConcyTrace(req.student!.id, finishConcyTrace(trace, { outcome: "model_failed", started, modelStarted }));
      console.error("[/api/play/ai/lesson] model failed:", String((askErr as Error)?.message ?? askErr));
      return res.status(503).json({ error: LESSON_AI_LINES.unavailable, reason: "model_failed" });
    }
    trace.ms.model = Date.now() - modelStarted;
    trace.costCents = r.costCents;
    const replyStarted = Date.now();
    let replyCheck;
    try {
      replyCheck = await screenReply(checker, r.reply, body.prompt, monitor);
    } catch (e) {
      if (!(e instanceof SafetyUnavailable)) throw e;
      writeConcyTrace(req.student!.id, finishConcyTrace(trace, { outcome: "unavailable", started, modelReply: r.reply }));
      return res.status(503).json({ error: LESSON_AI_LINES.unavailable, reason: "unavailable" });
    }
    trace.ms.replyCheck = Date.now() - replyStarted;
    const v = replyCheck.verdict;
    const withhold = !v.ok && (!monitor || !!v.byVendor);
    trace.replyCheck = v.ok
      ? { flag: null, vendorOk: replyCheck.vendorOk }
      : { flag: v.category, byVendor: !!v.byVendor, withheld: withhold, vendorOk: replyCheck.vendorOk };
    if (withhold) {
      const shown = helpLine ? `${helpLine}\n\n${CONCY_LINES.replyRefused}` : CONCY_LINES.replyRefused;
      writeConcyTrace(req.student!.id, finishConcyTrace(trace, { outcome: "withheld", reply: shown, modelReply: r.reply, started }));
      return res.json({ reply: shown, costCents: r.costCents, safety: "reply" });
    }
    const shown = helpLine ? `${helpLine}\n\n${r.reply}` : r.reply;
    writeConcyTrace(req.student!.id, finishConcyTrace(trace, { outcome: "answered", reply: shown, started }));
    res.json({ reply: shown, costCents: r.costCents });
  } catch (e: any) {
    // The child's program prints this message: never a raw validation dump.
    if (e instanceof z.ZodError) return res.status(400).json({ error: LESSON_AI_LINES.badPrompt, reason: "bad_prompt" });
    // Unexpected (e.g. no key configured): log the real cause; the child's
    // page turns this reason-less error into the calm "AI isn't answering" line.
    console.error("[play] lesson AI failed:", e?.message ?? e);
    res.status(400).json({ error: e?.message ?? "failed" });
  }
});

// ── POST /api/play/ai/explain — "Explain this error" for students ────
// The console's button called the teacher-only /api/ai/explain, so every
// student got a 401. It is a child-facing AI, so it is on Concy's safety path
// (critic pass 2026-10-29): the child's code is checked first (a flag is
// traced and the teacher alerted; an upset child sees the help line first),
// private details are removed before the model sees anything, the reply is
// checked before it is shown, and the explanation is pitched at the child's
// grade. Free, like lesson AI: no `ai_call` row, so it never uses up the
// child's lifetime Concy and picture allowance. Its own runaway brake.
const PlayExplainBody = z.object({
  language: z.string().min(1).max(20),
  // Accepted long and cut, never refused: a long program still gets help.
  code: z.string().max(200_000).transform((s) => s.slice(0, 20_000)),
  traceback: z.string().min(1).max(50_000).transform((s) => s.slice(-8_000)),
  projectId: z.string().max(120).optional(),
  ageBand: z.string().max(16).optional(),
});
const EXPLAIN_PROMPT_VERSION = "explain-2026-10-29";
const EXPLAIN_LINES = {
  busy: "You've asked for a lot of help this hour. Wait a few minutes, then try again.",
  unavailable: "Help can't answer right now. Try again in a minute.",
} as const;

router.post("/ai/explain", requireStudent, async (req, res) => {
  try {
    const body = PlayExplainBody.parse(req.body);
    if (paidAiLocked(req, body.projectId)) return res.status(403).json({ error: "lesson_locked" });
    const rl = rateLimit(`explain:${req.student!.id}`, LIMITS.studentLessonAiCallsPerHour(), HOUR);
    if (!rl.ok) {
      res.setHeader("Retry-After", String(rl.retryAfterSec));
      return res.status(429).json({ error: EXPLAIN_LINES.busy, reason: "rate_capped" });
    }
    const openaiKey = process.env.OPENAI_API_KEY ?? "";
    if (!openaiKey) throw new Error("explain not configured (OPENAI_API_KEY missing)");

    const started = Date.now();
    const mode = concySafetyMode();
    const monitor = mode === "monitor";
    const audience = concyAudience(req.student!.grade, body.ageBand);
    // The child's words here are their code: that is what is checked and traced.
    const trace = newConcyTrace({
      surface: "explain",
      projectId: body.projectId,
      mode,
      audience: audience.who,
      question: body.code,
      promptVersion: EXPLAIN_PROMPT_VERSION,
    });
    const checker = concySafety(openaiKey);
    let input: { verdicts: SafetyVerdict[]; vendorOk: boolean };
    try {
      const items = [{ text: body.code, kind: "code" as const }];
      input = monitor ? await checker.checkBestEffort(items) : { verdicts: await checker.check(items), vendorOk: true };
    } catch (e) {
      if (!(e instanceof SafetyUnavailable)) throw e;
      writeConcyTrace(req.student!.id, finishConcyTrace(trace, { outcome: "unavailable", started }));
      return res.status(503).json({ error: EXPLAIN_LINES.unavailable, reason: "unavailable" });
    }
    const v = input.verdicts[0];
    trace.input = v.ok
      ? { flag: null, vendorOk: input.vendorOk }
      : { flag: v.category, ...(v.disclosure ? { disclosure: true as const } : {}), vendorOk: input.vendorOk };
    trace.ms.check = Date.now() - started;
    if (!v.ok && !monitor) {
      const line = lineFor(v);
      writeConcyTrace(req.student!.id, finishConcyTrace(trace, { outcome: "blocked", reply: line, started }));
      return res.json({ explanation: line, suggestedFix: "", costCents: 0, safety: "input" });
    }
    const helpLine = !v.ok && v.category === "distress" ? lineFor(v) : null;

    const modelStarted = Date.now();
    let r;
    try {
      r = await withDeadline(
        explainFn()({ language: body.language, code: redactPersonal(body.code), traceback: redactPersonal(body.traceback), openaiKey, audience }),
        CHAT_DEADLINE_MS,
        EXPLAIN_LINES.unavailable,
      );
    } catch (explainErr) {
      writeConcyTrace(req.student!.id, finishConcyTrace(trace, { outcome: "model_failed", started, modelStarted }));
      console.error("[/api/play/ai/explain] model failed:", String((explainErr as Error)?.message ?? explainErr));
      return res.status(503).json({ error: EXPLAIN_LINES.unavailable, reason: "model_failed" });
    }
    trace.ms.model = Date.now() - modelStarted;
    trace.costCents = r.costCents;
    const said = [r.explanation, r.suggestedFix ?? ""].filter(Boolean).join("\n");
    let replyCheck;
    try {
      replyCheck = await screenReply(checker, said, "", monitor);
    } catch (e) {
      if (!(e instanceof SafetyUnavailable)) throw e;
      writeConcyTrace(req.student!.id, finishConcyTrace(trace, { outcome: "unavailable", started, modelReply: said }));
      return res.status(503).json({ error: EXPLAIN_LINES.unavailable, reason: "unavailable" });
    }
    const rv = replyCheck.verdict;
    const withhold = !rv.ok && (!monitor || !!rv.byVendor);
    trace.replyCheck = rv.ok
      ? { flag: null, vendorOk: replyCheck.vendorOk }
      : { flag: rv.category, byVendor: !!rv.byVendor, withheld: withhold, vendorOk: replyCheck.vendorOk };
    const explanation = withhold ? CONCY_LINES.replyRefused : r.explanation;
    const shown = helpLine ? `${helpLine}\n\n${explanation}` : explanation;
    writeConcyTrace(req.student!.id, finishConcyTrace(trace, withhold
      ? { outcome: "withheld", reply: shown, modelReply: said, started }
      : { outcome: "answered", reply: shown, started }));
    res.json({ explanation: shown, suggestedFix: withhold ? "" : r.suggestedFix ?? "", costCents: r.costCents, ...(withhold ? { safety: "reply" } : {}) });
  } catch (e: any) {
    if (e instanceof z.ZodError) return res.status(400).json({ error: "Nothing to explain yet: Run your code first.", reason: "bad_request" });
    res.status(400).json({ error: e?.message ?? "failed" });
  }
});

// ── POST /api/play/upload — student file upload (comic-lesson art) ────
// Mirrors the teacher /api/tools/upload contract (same body, same
// { asset } response shape) but authenticates by play token. Assets are
// attributed like /ai/image above: stored under students/<id>/<projectId>/
// in the bucket, NO library_assets row — the play lane never writes
// library_assets (limits.ts relies on that disjointness for spend
// accounting, and there is no teacher user_id to pin the row to).
//
// Size: the real ceiling is express.json({ limit: "4mb" }) in index.ts —
// same ceiling the teacher lane has (tools.routes adds no cap of its own).
// The Zod max below just documents it and holds if the global limit rises.
const PlayUploadBody = z.object({
  projectId: z.string().min(1),
  filename: z.string().min(1).max(200),
  // Students upload raster images only (the comic wizard is the sole caller).
  // The bucket is public-read, so a client-chosen contentType like text/html
  // or image/svg+xml would hand any play-token holder a world-readable
  // active-content URL on the storage domain — allowlist, never pass-through.
  mimeType: z.enum(["image/png", "image/jpeg", "image/webp", "image/gif"]),
  dataBase64: z.string().min(1).max(4 * 1024 * 1024),
  kind: z.literal("image"),
});

/* ── code outputs ──────────────────────────────────────────────────────────
 * A student's program writes files (panels, the comic page, the bound PDF).
 * The teacher route for this is POST /api/tools/output behind requireAuth, and
 * the client called it for BOTH roles, so in a /play session every save came
 * back 401 and the artifact never left the browser. These two routes are the
 * student-side equivalent.
 *
 * Two deliberate differences from the teacher route:
 *
 *  - The storage path is STABLE per (student, project, filename) rather than
 *    timestamped. A corrected rerun must REPLACE the artifact, not add a second
 *    one; a stable path makes that true by construction and keeps the asset id
 *    stable across reloads, which is what lets GET /outputs rehydrate a blob
 *    that only stores ids.
 *  - Because the path is stable, upsert leaves the public URL unchanged while
 *    the bytes change, so the object is stored with Cache-Control 0 AND the
 *    returned URL carries a version marker. Without both, a learner who fixes
 *    their code sees the old artifact served from cache.
 *
 * No AI spend is charged here: the bytes were produced by the learner's own
 * Python, and the generation that made any source image was already paid for.
 * Storage is still rate-limited, in its own bucket.
 */
const PlayOutputBody = z.object({
  projectId: z.string().min(1),
  filename: z.string().min(1).max(200),
  // Allowlist, not a denylist: the bucket is public-read, so a client-chosen
  // contentType like text/html or image/svg+xml would hand any play-token
  // holder a world-readable active-content URL. PDF is included because the
  // lesson's final artifact is one.
  //
  // application/json is here for the LEDGER — a lesson saving structured work
  // that a LATER lesson's code opens (schema.ts `carryFiles`). It fits the rule
  // above rather than bending it: JSON is inert in a browser, which is the
  // whole test this list applies. A browser shows it, it does not run it, so it
  // cannot become the active-content URL this allowlist exists to prevent.
  mimeType: z.enum(["image/png", "image/jpeg", "image/webp", "image/gif", "application/pdf", "application/json"]),
  // The serverless body cap is 4mb; a larger payload is rejected upstream as an
  // opaque 413, so bound it here and say something useful instead.
  dataBase64: z.string().min(1).max(4 * 1024 * 1024),
  kind: z.enum(["image", "pdf", "other"]),
});

/** Stable, sanitised storage prefix for one student's outputs in one project. */
function outputsPrefix(studentId: string, projectId: string): string {
  return `students/${studentId}/${canonicalProjectId(projectId)}/outputs`;
}
/** Deterministic asset id, so ids recorded in the progress blob still resolve
 *  after a reload (student assets have no DB row to look up). */
function outputAssetId(studentId: string, projectId: string, safeFilename: string): string {
  return `play-out-${studentId}-${canonicalProjectId(projectId)}-${safeFilename}`;
}
/** Id of a student's AI picture / upload, rebuilt from its stored name
 *  `{stamp}-{filename}` by GET /outputs. Same `play-<student>-<n>` shape these
 *  ids always had, so ids already in progress blobs keep their meaning. */
function libraryAssetId(studentId: string, stamp: number): string {
  return `play-${studentId}-${stamp}`;
}
const LIBRARY_MAX_PAGES = 6; // up to 3,000 objects per folder
/** A student's AI pictures and uploads for one project folder: every
 *  `{stamp}-{filename}` object directly in it (outputs live in a subfolder,
 *  which the listing reports without an id and is skipped). */
async function listLibraryAssets(studentId: string, folderProject: string) {
  const prefix = `students/${studentId}/${folderProject}`;
  // Paged, newest first. A paid student's room folder collects the AI pictures
  // of EVERY lesson, so one 500-object page dropped a heavy user's older work.
  // Bounded (LIBRARY_MAX_PAGES) so a runaway folder can't stall a reload.
  const PAGE = 500;
  const files: Awaited<ReturnType<typeof listStorageFolder>> = [];
  for (let page = 0; page < LIBRARY_MAX_PAGES; page++) {
    const batch = await listStorageFolder(prefix, PAGE, "desc", page * PAGE);
    files.push(...batch);
    if (batch.length < PAGE) break;
  }
  const out = [];
  for (const f of files) {
    const m = /^(\d{12,})-(.+)$/.exec(f.name ?? "");
    if (!m || !f.metadata) continue;
    const mime = (f.metadata as { mimetype?: string }).mimetype ?? "application/octet-stream";
    out.push({
      id: libraryAssetId(studentId, Number(m[1])),
      stamp: Number(m[1]),
      public_url: getPublicUrl(`${prefix}/${f.name}`),
      filename: m[2],
      kind: mime === "application/pdf" ? "pdf" : mime.startsWith("image/") ? "image" : "other",
      mime_type: mime,
      created_at: f.created_at ?? new Date(Number(m[1])).toISOString(),
    });
  }
  return out;
}
/** Sanitise to a single safe path segment. The character class already strips
 *  separators, but "." and ".." survive it and are relative segments, so they
 *  are rejected outright rather than normalised into something surprising. */
function safeName(n: string): string {
  let cleaned = n.replace(/[^a-zA-Z0-9._-]/g, "_");
  // A leading dot would be stored happily and then filtered out of the listing,
  // so a save could succeed and the file still vanish on reload. Fold leading
  // dots away at the point of naming, so accepted names and returned names
  // cannot disagree.
  cleaned = cleaned.replace(/^\.+/, "_");
  if (cleaned === "." || cleaned === ".." || cleaned.length === 0) return "_";
  return cleaned;
}

/** A paid child's AI call that NAMES a lesson the teacher has not unlocked.
 *  The same rule as lessonLocked, but only when the app names a lesson: the
 *  current app sends none on /ai/image, /ai/chat or /ai/explain
 *  (client/src/lib/api.ts), so an unnamed call is still answered, and AI stays
 *  on. OPEN GAP, deliberately: an unnamed paid call is not tied to any lesson
 *  until the app names one; requiring it is a later, flagged step. */
function paidAiLocked(req: { student?: { type: string; unlockedProjects: string[]; projectId: string } }, projectId: string | undefined): boolean {
  return req.student!.type === "paid" && !!projectId && lessonLocked(req, projectId);
}

/** Lesson access, mirroring PUT /progress and POST /upload exactly. */
function lessonLocked(req: { student?: { type: string; unlockedProjects: string[]; projectId: string } }, projectId: string): boolean {
  const s = req.student!;
  // Paid: unlocked by the teacher AND still published. Unpublishing a lesson
  // (a status change, regenerated and deployed) stops new work in it; the
  // unlock and the child's saved work are kept, and return if it is republished.
  if (s.type === "paid") return !s.unlockedProjects.includes(projectId) || !isPublishedLesson(projectId);
  if (s.type === "demo") return canonicalProjectId(projectId) !== canonicalProjectId(s.projectId);
  return false;
}

router.post("/output", requireStudent, async (req, res) => {
  try {
    const parsed = PlayOutputBody.safeParse(req.body);
    if (!parsed.success) {
      const tooBig = parsed.error.issues.some((i) => i.path[0] === "dataBase64");
      const typeIssue = parsed.error.issues.some((i) => i.path[0] === "mimeType" || i.path[0] === "kind");
      return res.status(400).json({
        error: tooBig
          ? "That file is too big to save. Make the picture smaller, then run again."
          : typeIssue
            ? "That file type can't be saved."
            : "save failed",
      });
    }
    const body = parsed.data;
    // Identity comes from the authenticated session, never from the body.
    const studentId = req.student!.id;
    const projectId = canonicalProjectId(body.projectId);
    if (lessonLocked(req, body.projectId)) return res.status(403).json({ error: "lesson_locked" });

    // Storage brake only — no AI spend. Its own bucket so saving a comic page
    // cannot exhaust the image-generation or upload allowance, or vice versa.
    const rl = rateLimit(`output:${studentId}`, LIMITS.studentOutputsPerHour(), HOUR);
    if (!rl.ok) {
      res.setHeader("Retry-After", String(rl.retryAfterSec));
      return res.status(429).json({
        error: "You have saved a lot just now! Try again in a little while.",
        reason: "rate_capped",
      });
    }

    const buffer = Buffer.from(body.dataBase64, "base64");
    const filename = safeName(body.filename);
    const storagePath = `${outputsPrefix(studentId, projectId)}/${filename}`;
    // Cache-Control 0: the path is stable, so without it the CDN would keep
    // serving the previous version of a corrected artifact.
    const stored = await uploadToStorage(storagePath, buffer, body.mimeType, "0");
    const version = Date.now();

    void supabaseAdmin.from("student_events").insert({
      student_id: studentId,
      type: "output",
      payload: { bytes: buffer.length, mime: body.mimeType, filename },
    }).then(({ error }) => { if (error) console.warn("[play] output event insert failed:", error.message); });

    res.json({
      asset: {
        id: outputAssetId(studentId, projectId, filename),
        // Versioned URL as well as Cache-Control, because an already-cached
        // response for the bare URL would otherwise survive this replacement.
        public_url: `${stored.publicUrl}?v=${version}`,
        // The SANITISED name, which is what is actually stored and therefore
        // what GET /outputs reports after a reload. Returning the raw name here
        // would make the client stage this file under one name now and a
        // different one after reloading, so the next step's open() would fail
        // on exactly the filenames that needed sanitising.
        filename,
        kind: body.kind,
        mime_type: body.mimeType,
        source: "code-output",
        source_project_id: projectId,
        created_at: new Date().toISOString(),
      },
    });
  } catch (e: any) {
    console.error("[/api/play/output] error:", String(e?.message ?? "failed"));
    res.status(400).json({ error: "save failed" });
  }
});

/** The other half: a blob that stores only ids needs these back after a reload.
 *  Scoped to the caller's own prefix, so one student can never list another's. */
router.get("/outputs", requireStudent, async (req, res) => {
  try {
    const rawProject = String(req.query.projectId ?? "");
    if (!rawProject) return res.status(400).json({ error: "projectId required" });
    const studentId = req.student!.id;
    const projectId = canonicalProjectId(rawProject);
    if (lessonLocked(req, rawProject)) return res.status(403).json({ error: "lesson_locked" });

    // The AI pictures and uploads too (see below), listed IN PARALLEL with the
    // outputs so a reload doesn't wait for one after the other. Best-effort: its
    // own catch, so it can never fail the outputs listing or reject unhandled.
    const libraryPromise = (async () => {
      const folders = Array.from(new Set([projectId, canonicalProjectId(req.student!.projectId), req.student!.projectId]));
      return (await Promise.all(folders.map((f) => listLibraryAssets(studentId, f)))).flat();
    })().catch((libErr: any) => {
      console.warn("[/api/play/outputs] library listing failed:", String(libErr?.message ?? libErr));
      return [] as Awaited<ReturnType<typeof listLibraryAssets>>;
    });

    const prefix = outputsPrefix(studentId, projectId);
    const LIST_LIMIT = 200;
    const files = await listStorageFolder(prefix, LIST_LIMIT);
    const assets = files
      .filter((f) => f.name && !f.name.startsWith("."))
      .map((f) => {
        const mime = (f.metadata as { mimetype?: string } | null)?.mimetype ?? "application/octet-stream";
        // updated_at moves whenever the object is replaced, so the URL a
        // reload hands to the browser changes with the bytes.
        const version = f.updated_at ? Date.parse(f.updated_at) : 0;
        return {
          id: outputAssetId(studentId, projectId, f.name),
          public_url: `${getPublicUrl(`${prefix}/${f.name}`)}?v=${version}`,
          filename: f.name,
          kind: mime === "application/pdf" ? "pdf" : mime.startsWith("image/") ? "image" : "other",
          mime_type: mime,
          source: "code-output",
          source_project_id: projectId,
          created_at: f.created_at ?? new Date().toISOString(),
        };
      });
    // The AI pictures and uploads too. They have no DB row either, so a reload
    // lost them (the lesson then quietly ran on the sample hero). /ai/image
    // writes under the ROOM project, /upload under the lesson, so both folders.
    // A separate field: old clients ignore it, and the client restores only the
    // ids its progress blob already holds (rejected "make it again" pictures
    // stay gone). Best-effort: a failure here must not lose the outputs above.
    const library = await libraryPromise;
    // `complete` is what makes it safe for the client to treat an ABSENT file as
    // deleted. A truncated page means "these are some of your files", and
    // deleting cached state on that basis would throw away a learner's work.
    res.json({ assets, complete: files.length < LIST_LIMIT, library });
  } catch (e: any) {
    console.error("[/api/play/outputs] error:", String(e?.message ?? "failed"));
    res.status(400).json({ error: "could not load your saved files" });
  }
});

/** P2: the Files panel's delete action. It previously called the teacher library
 *  route, which 401s for a student and has no row to delete anyway, leaving an
 *  actionable control that could not work. */
router.delete("/output", requireStudent, async (req, res) => {
  try {
    const rawProject = String(req.query.projectId ?? "");
    const rawFilename = String(req.query.filename ?? "");
    if (!rawProject || !rawFilename) return res.status(400).json({ error: "projectId and filename required" });
    const studentId = req.student!.id;
    const projectId = canonicalProjectId(rawProject);
    if (lessonLocked(req, rawProject)) return res.status(403).json({ error: "lesson_locked" });
    const filename = safeName(rawFilename);
    await removeStorageObjects([`${outputsPrefix(studentId, projectId)}/${filename}`]);
    res.json({ ok: true, filename });
  } catch (e: any) {
    console.error("[/api/play/output DELETE] error:", String(e?.message ?? "failed"));
    res.status(400).json({ error: "could not delete that file" });
  }
});

router.post("/upload", requireStudent, async (req, res) => {
  try {
    const parsed = PlayUploadBody.safeParse(req.body);
    if (!parsed.success) {
      const typeIssue = parsed.error.issues.some(
        (i) => i.path[0] === "mimeType" || i.path[0] === "kind",
      );
      return res.status(400).json({
        error: typeIssue
          ? "That file type isn't supported — use a PNG or JPG picture."
          : "upload failed",
      });
    }
    const body = parsed.data;
    const projectId = canonicalProjectId(body.projectId);
    // Access: paid student → teacher-unlocked, still-published lessons only
    // (mirrors the PUT /progress gate above); demo student → only their room's project.
    if (req.student!.type === "paid" && lessonLocked(req, body.projectId)) {
      return res.status(403).json({ error: "lesson_locked" });
    }
    if (req.student!.type === "demo" && projectId !== canonicalProjectId(req.student!.projectId)) {
      return res.status(403).json({ error: "lesson_locked" });
    }
    // Uploads are $0 (no AI call) but not free disk — separate bucket from
    // the ai:<id> brake so a kid mid-comic can't lock themselves out of
    // image generation by uploading, and vice versa.
    const rl = rateLimit(`upload:${req.student!.id}`, LIMITS.studentUploadsPerHour(), HOUR);
    if (!rl.ok) {
      res.setHeader("Retry-After", String(rl.retryAfterSec));
      return res.status(429).json({
        error: "Robo's backpack is full! Try again in a little while.",
        reason: "rate_capped",
      });
    }
    // Durable backstop: the in-memory window above resets per instance /
    // cold start, and unlike the /ai/* caps nothing else recomputes uploads
    // from the DB. Count the hour's upload events so the cap holds across
    // the fleet; fail open on query error (the memory brake still stands).
    const { count: hourCount, error: cntErr } = await supabaseAdmin
      .from("student_events")
      .select("id", { count: "exact", head: true })
      .eq("student_id", req.student!.id)
      .eq("type", "upload")
      .gte("created_at", new Date(Date.now() - HOUR).toISOString());
    if (!cntErr && (hourCount ?? 0) >= LIMITS.studentUploadsPerHour()) {
      res.setHeader("Retry-After", "900");
      return res.status(429).json({
        error: "Robo's backpack is full! Try again in a little while.",
        reason: "rate_capped",
      });
    }
    const buffer = Buffer.from(body.dataBase64, "base64");
    // Same filename sanitization buildStoragePath applies on the teacher
    // path — a kid-chosen filename must never become a path segment.
    const safeFilename = body.filename.replace(/[^a-zA-Z0-9._-]/g, "_");
    const stamp = Date.now(); // path AND id, see /ai/image
    const stored = await uploadToStorage(
      `students/${req.student!.id}/${projectId}/${stamp}-${safeFilename}`,
      buffer,
      body.mimeType,
    );
    // The durable half of the cap above: one typed event per stored upload
    // (fire-and-forget, same pattern as session_open — an insert failure
    // must not fail the kid's upload).
    void supabaseAdmin.from("student_events").insert({
      student_id: req.student!.id,
      type: "upload",
      payload: { bytes: buffer.length, mime: body.mimeType },
    }).then(({ error }) => { if (error) console.warn("[play] upload event insert failed:", error.message); });
    // Shape-compatible with the teacher /api/tools/upload response; unique
    // id is required (client store keys assets by id — see /ai/image above).
    res.json({
      asset: {
        id: libraryAssetId(req.student!.id, stamp),
        public_url: stored.publicUrl,
        filename: body.filename,
        kind: body.kind,
        mime_type: body.mimeType,
        created_at: new Date().toISOString(),
      },
    });
  } catch (e: any) {
    // Log the real cause server-side; students get a generic message (raw
    // storage/DB error text is internal detail, not a kid-facing string).
    console.error("[/api/play/upload] error:", String(e?.message ?? "failed"));
    res.status(400).json({ error: "upload failed" });
  }
});

// ── POST /api/play/ai/prompt — ✨ expand for the student image wizard ─
// Same body contract as the teacher /api/ai/prompt; server env key +
// the full /ai/chat cap ladder (rate, student lifetime, teacher daily).
const PlayPromptBody = z.object({
  shortDesc: z.string().min(1).max(500),
  modality: z.enum(["image", "video"]).default("image"),
  styleHint: z.string().optional(),
  ageBand: z.string().max(16).optional(),
});

router.post("/ai/prompt", requireStudent, async (req, res) => {
  try {
    const body = PlayPromptBody.parse(req.body);
    // Shares the ai:<id> bucket with /ai/image + /ai/chat — one brake for
    // all student AI calls, same as those routes.
    const rl = rateLimit(`ai:${req.student!.id}`, LIMITS.studentAiCallsPerHour(), HOUR);
    if (!rl.ok) {
      res.setHeader("Retry-After", String(rl.retryAfterSec));
      return res.status(429).json({ error: CAP_MESSAGE, reason: "rate_capped" });
    }
    const [studentSpend, teacherSpend] = await Promise.all([
      getStudentSpendCents(req.student!.id),
      getTeacherDailySpendCents(req.student!.teacherId),
    ]);
    if (studentSpend >= LIMITS.studentSpendCapCents()) {
      return res.status(429).json({ error: CAP_MESSAGE, reason: "student_spend_capped" });
    }
    if (teacherSpend >= LIMITS.teacherDailySpendCapCents()) {
      return res.status(429).json({ error: CAP_MESSAGE, reason: "teacher_spend_capped" });
    }
    const openaiKey = process.env.OPENAI_API_KEY ?? "";
    if (!openaiKey) throw new Error("prompt assist not configured (OPENAI_API_KEY missing)");

    // expandImagePrompt always books 1¢, so the reservation covers it exactly.
    const PROMPT_RESERVATION_CENTS = 1;
    const refund = reserveSpend(req.student!.id, req.student!.teacherId, PROMPT_RESERVATION_CENTS);
    let r;
    try {
      r = await expandImagePrompt({ ...body, openaiKey });
    } catch (promptErr) {
      refund();
      throw promptErr;
    }
    refund();
    noteSpend(req.student!.id, req.student!.teacherId, r.costCents);
    void supabaseAdmin.from("student_events").insert({
      student_id: req.student!.id,
      type: "ai_call",
      payload: { kind: "prompt", costCents: r.costCents, shortDesc: body.shortDesc.slice(0, 200) },
    }).then(({ error }) => { if (error) console.warn("[play] ai event failed:", error.message); });
    res.json(r);
  } catch (e: any) {
    res.status(400).json({ error: e?.message ?? "failed" });
  }
});

export default router;
