// LOCAL DEMO ONLY. /api/rooms/* — the teacher's classrooms, answered from the
// demo db. Mirrors api/_routes/rooms.routes.ts: same paths, same response
// shapes (type "classroom" → "paid", modules = [module_id], progress for the
// room's ACTIVE lesson only). One deliberate addition is marked DEMO-ONLY.
import { randomBytes } from "node:crypto";
import { Router, json, err, asTeacher, canonical, type Ctx } from "../router";
import type { DemoRoom, DemoStudent } from "../types";

const owned = (ctx: Ctx, roomId: string, teacherId: string): DemoRoom | undefined =>
  ctx.db.rooms.find((r) => r.id === roomId && r.teacher_id === teacherId);

const apiType = (r: DemoRoom) => (r.type === "classroom" ? "paid" : "demo");

/** tokens.ts mintTokenFields: a fresh plaintext play-link token. */
function mintToken(): { token: string; token_prefix: string } {
  const token = randomBytes(24).toString("base64url");
  return { token, token_prefix: token.slice(0, 8) };
}

const uuid = () => {
  const h = randomBytes(16).toString("hex");
  return `${h.slice(0, 8)}-${h.slice(8, 12)}-4${h.slice(13, 16)}-8${h.slice(17, 20)}-${h.slice(20, 32)}`;
};

type NewStudent = { name?: unknown; grade?: unknown };
function parseStudents(list: unknown): { name: string; grade: number | null }[] | null {
  if (!Array.isArray(list) || list.length < 1 || list.length > 60) return null;
  const out: { name: string; grade: number | null }[] = [];
  for (const s of list as NewStudent[]) {
    if (typeof s?.name !== "string" || !s.name.trim() || s.name.length > 80) return null;
    const g = s.grade;
    if (g != null && !(Number.isInteger(g) && (g as number) >= 0 && (g as number) <= 12)) return null;
    out.push({ name: s.name.trim(), grade: (g as number | null | undefined) ?? null });
  }
  return out;
}

function addStudents(ctx: Ctx, room: DemoRoom, list: { name: string; grade: number | null }[]): DemoStudent[] {
  const now = new Date().toISOString();
  const rows = list.map((s) => ({
    id: uuid(),
    class_id: room.id,
    name: s.name,
    grade: s.grade,
    type: room.type === "classroom" ? ("paid" as const) : ("demo" as const),
    ...mintToken(),
    created_at: now,
    last_seen_at: null,
    deleted_at: null,
  }));
  ctx.db.students.push(...rows);
  ctx.store.dirty();
  return rows;
}

export function registerRooms(r: Router): void {
  // ── GET /api/rooms ──────────────────────────────────────────────────────
  r.get("/api/rooms", (ctx) =>
    asTeacher(ctx, (tid) => {
      const rooms = ctx.db.rooms
        .filter((x) => x.teacher_id === tid && !x.archived_at)
        .sort((a, b) => b.created_at.localeCompare(a.created_at));
      return json({
        rooms: rooms.map((room) => ({
          id: room.id,
          name: room.name,
          projectId: canonical(room.project_id),
          createdAt: room.created_at,
          type: apiType(room),
          completedLessons: room.unlocked_projects.length,
          unlockedProjects: room.unlocked_projects.map(canonical),
          students: ctx.db.students
            // the real select embeds students without a deleted_at filter
            .filter((s) => s.class_id === room.id)
            .map((s) => {
              const p = ctx.db.progress.find((x) => x.student_id === s.id && x.project_id === canonical(room.project_id));
              return {
                id: s.id,
                name: s.name,
                grade: s.grade ?? null,
                currentTaskId: p?.current_task_id ?? null,
                completedCount: p ? p.completed_task_ids.length : 0,
                lastActive: p?.updated_at ?? null,
              };
            }),
        })),
      });
    }),
  );

  // ── POST /api/rooms ─────────────────────────────────────────────────────
  r.post("/api/rooms", (ctx) =>
    asTeacher(ctx, (tid) => {
      const b = ctx.body ?? {};
      const students = parseStudents(b.students);
      if (typeof b.name !== "string" || !b.name || typeof b.projectId !== "string" || !b.projectId || !students) {
        return err(400, "invalid request body");
      }
      const type: "classroom" | "demo" = b.type === "classroom" ? "classroom" : "demo";
      const room: DemoRoom = {
        id: uuid(),
        teacher_id: tid,
        name: b.name,
        project_id: b.projectId,
        type,
        module_id: typeof b.moduleId === "string" ? b.moduleId : null,
        unlocked_projects: type === "classroom" ? [b.projectId] : [],
        completed: [],
        created_at: new Date().toISOString(),
        archived_at: null,
      };
      ctx.db.rooms.push(room);
      const rows = addStudents(ctx, room, students);
      ctx.log(`room created: "${room.name}" (${type}) with ${rows.length} student(s)`);
      return json({
        room: { id: room.id, name: room.name, projectId: room.project_id, createdAt: room.created_at },
        students: rows.map((s) => ({ id: s.id, name: s.name, grade: s.grade, token_prefix: s.token_prefix, created_at: s.created_at, token: s.token })),
      });
    }),
  );

  // ── GET /api/rooms/:id ──────────────────────────────────────────────────
  r.get("/api/rooms/:id", (ctx) =>
    asTeacher(ctx, (tid) => {
      const room = owned(ctx, ctx.params.id, tid);
      if (!room) return err(404, "room not found");
      const students = ctx.db.students
        .filter((s) => s.class_id === room.id && !s.deleted_at)
        .sort((a, b) => a.created_at.localeCompare(b.created_at));
      const ids = new Set(students.map((s) => s.id));
      const active = canonical(room.project_id);
      return json({
        room: {
          id: room.id,
          name: room.name,
          projectId: active,
          createdAt: room.created_at,
          type: apiType(room),
          unlocked: room.unlocked_projects,
          modules: room.module_id ? [room.module_id] : [],
          // The real route always sends []. DEMO-ONLY: the demo keeps what the
          // /complete route below records, so the client's toggle is visible.
          completed: room.completed,
        },
        students: students.map((s) => ({
          id: s.id,
          name: s.name,
          grade: s.grade,
          token: s.token,
          token_prefix: s.token_prefix,
          created_at: s.created_at,
          last_seen_at: s.last_seen_at,
        })),
        progress: ctx.db.progress
          .filter((p) => ids.has(p.student_id) && p.project_id === active)
          .map((p) => ({
            student_id: p.student_id,
            project_id: p.project_id,
            current_task_id: p.current_task_id,
            completed_task_ids: p.completed_task_ids,
            total_elapsed_ms: p.total_elapsed_ms,
            blocks_json: p.blocks_json,
            updated_at: p.updated_at,
          })),
        alerts: [],
      });
    }),
  );

  // ── POST /api/rooms/:id/students ────────────────────────────────────────
  r.post("/api/rooms/:id/students", (ctx) =>
    asTeacher(ctx, (tid) => {
      const room = owned(ctx, ctx.params.id, tid);
      if (!room) return err(404, "room not found");
      const list = parseStudents(ctx.body?.students);
      if (!list) return err(400, "invalid request body");
      const rows = addStudents(ctx, room, list);
      return json({
        students: rows.map((s) => ({ id: s.id, name: s.name, grade: s.grade, token: s.token, token_prefix: s.token_prefix, created_at: s.created_at })),
      });
    }),
  );

  // ── POST /api/rooms/:id/students/:studentId/regenerate ──────────────────
  r.post("/api/rooms/:id/students/:studentId/regenerate", (ctx) =>
    asTeacher(ctx, (tid) => {
      const room = owned(ctx, ctx.params.id, tid);
      if (!room) return err(404, "room not found");
      const s = ctx.db.students.find((x) => x.id === ctx.params.studentId && x.class_id === room.id);
      if (!s) return err(500, "JSON object requested, multiple (or no) rows returned");
      Object.assign(s, mintToken());
      ctx.store.dirty();
      ctx.log(`new link for ${s.name}: /play/${s.token}`);
      return json({ student: { id: s.id, name: s.name, token: s.token, token_prefix: s.token_prefix } });
    }),
  );

  // ── POST /api/rooms/:id/archive ─────────────────────────────────────────
  r.post("/api/rooms/:id/archive", (ctx) =>
    asTeacher(ctx, (tid) => {
      const room = owned(ctx, ctx.params.id, tid);
      if (room) {
        room.archived_at = new Date().toISOString();
        ctx.store.dirty();
      }
      return json({ ok: true });
    }),
  );

  // ── POST /api/rooms/:id/lesson { projectId } (set active + unlock) ──────
  r.post("/api/rooms/:id/lesson", (ctx) =>
    asTeacher(ctx, (tid) => {
      const room = owned(ctx, ctx.params.id, tid);
      if (!room) return err(404, "room not found");
      const projectId = ctx.body?.projectId;
      if (typeof projectId !== "string" || !projectId || projectId.length > 120) return err(400, "invalid request body");
      if (!room.unlocked_projects.includes(projectId)) room.unlocked_projects.push(projectId);
      room.project_id = projectId;
      ctx.store.dirty();
      ctx.log(`"${room.name}": active lesson is now ${projectId} (open: ${room.unlocked_projects.length})`);
      return json({ ok: true, projectId, unlocked: room.unlocked_projects });
    }),
  );

  // ── POST /api/rooms/:id/unlock { projectId } (unlock only) ──────────────
  r.post("/api/rooms/:id/unlock", (ctx) =>
    asTeacher(ctx, (tid) => {
      const room = owned(ctx, ctx.params.id, tid);
      if (!room) return err(404, "room not found");
      const projectId = ctx.body?.projectId;
      if (typeof projectId !== "string" || !projectId || projectId.length > 120) return err(400, "invalid request body");
      if (!room.unlocked_projects.includes(projectId)) {
        room.unlocked_projects.push(projectId);
        ctx.store.dirty();
        ctx.log(`"${room.name}": opened ${projectId} (open: ${room.unlocked_projects.length})`);
      }
      return json({ ok: true, unlocked: room.unlocked_projects });
    }),
  );

  // ── POST /api/rooms/:id/complete { projectId } ──────────────────────────
  // DEMO-ONLY. The client calls this (lib/api.ts apiCompleteRoomLesson), but
  // api/_routes/rooms.routes.ts has NO /complete route: on the real server
  // this request 404s. The demo answers like the old in-tab devRoomsMock
  // (a toggle) and says so in the log, so the gap stays visible.
  r.post("/api/rooms/:id/complete", (ctx) =>
    asTeacher(ctx, (tid) => {
      const room = owned(ctx, ctx.params.id, tid);
      if (!room) return err(404, "room not found");
      const projectId = String(ctx.body?.projectId ?? "");
      room.completed = room.completed.includes(projectId)
        ? room.completed.filter((p) => p !== projectId)
        : [...room.completed, projectId];
      ctx.store.dirty();
      ctx.log(`WARNING /complete is demo-only: the real API has no such route (it 404s on prod)`);
      return json({ ok: true, completed: room.completed });
    }),
  );

  // ── GET /api/rooms/:id/students/:studentId (peek panel) ─────────────────
  r.get("/api/rooms/:id/students/:studentId", (ctx) =>
    asTeacher(ctx, (tid) => {
      const room = owned(ctx, ctx.params.id, tid);
      if (!room) return err(404, "room not found");
      const s = ctx.db.students.find((x) => x.id === ctx.params.studentId && x.class_id === room.id);
      if (!s) return err(404, "student not in this room");
      const lesson = canonical(room.project_id);
      const p = ctx.db.progress.find((x) => x.student_id === s.id && x.project_id === lesson);
      const quizEvents = ctx.db.events
        .filter((e) => e.student_id === s.id && e.type === "quiz_answer")
        .slice(0, 300)
        .map((e) => ({ payload: e.payload, created_at: e.created_at }));
      const mod = /^(blip|doodle)-/.exec(lesson)?.[1];
      const carry: Record<string, { hatch?: unknown; doodle?: unknown }> = {};
      if (mod) {
        for (const row of ctx.db.progress) {
          if (row.student_id !== s.id || !row.project_id.startsWith(`${mod}-`) || row.project_id === lesson) continue;
          const v = mod === "blip" ? row.extra?.hatch : row.extra?.doodle;
          if (v != null) carry[row.project_id] = mod === "blip" ? { hatch: v } : { doodle: v };
        }
      }
      return json({
        student: { id: s.id, name: s.name, grade: s.grade },
        progress: p
          ? {
              project_id: p.project_id,
              current_task_id: p.current_task_id,
              completed_task_ids: p.completed_task_ids,
              total_elapsed_ms: p.total_elapsed_ms,
              blocks_json: p.blocks_json,
              blocks_by_task: p.blocks_by_task,
              extra: p.extra,
              updated_at: p.updated_at,
            }
          : null,
        quizEvents,
        carry,
        alerts: [],
      });
    }),
  );

  // ── teacher-in-room progress ────────────────────────────────────────────
  r.get("/api/rooms/:id/me/progress", (ctx) =>
    asTeacher(ctx, (tid) => {
      const room = owned(ctx, ctx.params.id, tid);
      if (!room) return err(404, "room not found");
      const p = ctx.db.teacherProgress[room.id];
      return json({
        progress: p
          ? {
              project_id: p.project_id,
              current_task_id: p.current_task_id,
              completed_task_ids: p.completed_task_ids,
              total_elapsed_ms: p.total_elapsed_ms,
              extra: p.extra,
              updated_at: p.updated_at,
            }
          : null,
      });
    }),
  );
  r.put("/api/rooms/:id/me/progress", (ctx) =>
    asTeacher(ctx, (tid) => {
      const room = owned(ctx, ctx.params.id, tid);
      if (!room) return err(404, "room not found");
      const { projectId, state } = ctx.body ?? {};
      if (typeof projectId !== "string" || !projectId || !state || typeof state !== "object") return err(400, "invalid request body");
      const st = state as Record<string, any>;
      const prev = ctx.db.teacherProgress[room.id];
      let completed_at = prev?.completed_at ?? null;
      if (typeof st.completedAt === "number") completed_at = completed_at ?? new Date().toISOString();
      else if (st.completedAt === null) completed_at = null;
      ctx.db.teacherProgress[room.id] = {
        room_id: room.id,
        project_id: projectId,
        current_task_id: st.currentTaskId ?? null,
        completed_task_ids: Array.isArray(st.completedTaskIds) ? st.completedTaskIds : [],
        total_elapsed_ms: typeof st.totalElapsedMs === "number" ? Math.round(st.totalElapsedMs) : 0,
        blocks_json: st.appLab?.blocks ?? null,
        rescued_friends: Array.isArray(st.rescuedFriends) ? st.rescuedFriends : [],
        extra: st,
        completed_at,
        updated_at: new Date().toISOString(),
      };
      ctx.store.dirty();
      return json({ ok: true });
    }),
  );
}
