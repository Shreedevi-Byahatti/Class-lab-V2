// LOCAL DEMO ONLY. /api/play/* — the child's routes, answered from the demo db.
// Mirrors api/_routes/play.routes.ts: same paths, same gates (lesson_locked),
// same response shapes. AI routes return clearly-labelled placeholders and
// never reach a provider.
import { Router, json, err, asStudent, canonical, resolveStudent, type StudentCtx, type Ctx } from "../router";
import { CREDIT_COST, CREDIT_KEY_RE, REFUNDABLE_OPS, chargeAi, getCredits, placeholderSvg, refundCredits, spendCredits, kindOfMime } from "../lib";
import { fileUrl } from "../store";
import type { DemoProgress } from "../types";
import { ownStepOf, stepToStamp } from "../../../../api/_utils/stepStamp";

const PROGRESS_SUMMARY = (p: DemoProgress) => ({
  project_id: p.project_id,
  current_task_id: p.current_task_id,
  completed_task_ids: p.completed_task_ids,
  total_elapsed_ms: p.total_elapsed_ms,
  completed_at: p.completed_at,
  updated_at: p.updated_at,
});
const PROGRESS_ROW = (p: DemoProgress) => ({
  project_id: p.project_id,
  current_task_id: p.current_task_id,
  completed_task_ids: p.completed_task_ids,
  total_elapsed_ms: p.total_elapsed_ms,
  extra: p.extra,
  updated_at: p.updated_at,
});

const findProgress = (ctx: Ctx, sid: string, projectId: string) =>
  ctx.db.progress.find((p) => p.student_id === sid && p.project_id === canonical(projectId));

function event(ctx: Ctx, studentId: string, type: string, payload: Record<string, unknown>) {
  const events = ctx.db.events;
  events.push({ id: (events.at(-1)?.id ?? 0) + 1, student_id: studentId, type, payload, created_at: new Date().toISOString() });
  if (events.length > 2000) events.splice(0, events.length - 2000);
  ctx.store.dirty();
}

/** play.routes.ts lessonLocked: paid → unlocked only; demo → the room lesson. */
function lessonLocked(s: StudentCtx, projectId: string): boolean {
  if (s.type === "paid") return !s.unlockedProjects.includes(projectId);
  return canonical(projectId) !== canonical(s.projectId);
}

const outputsPrefix = (sid: string, pid: string) => `students/${sid}/${canonical(pid)}/outputs`;
const safeName = (raw: string) => {
  const cleaned = raw.replace(/[^a-zA-Z0-9._-]/g, "_").replace(/^\.+/, "_");
  return cleaned === "." || cleaned === ".." || cleaned.length === 0 ? "_" : cleaned;
};

export function registerPlay(r: Router): void {
  r.post("/api/play/hello", (ctx) => {
    const token = ctx.body?.token;
    if (typeof token !== "string" || token.length < 16 || token.length > 128) return err(400, "invalid_link_token");
    // play.routes.ts:84-87: an unknown token is 404 here (requireStudent's 401
    // is for the other routes)
    if (!resolveStudent(ctx.db, token)) return err(404, "invalid_or_revoked_link");
    ctx.token = token;
    return asStudent(ctx, (s) => {
      const p = findProgress(ctx, s.id, s.projectId);
      event(ctx, s.id, "session_open", {});
      const roster = ctx.db.students
        .filter((m) => m.class_id === s.classId)
        .sort((a, b) => a.created_at.localeCompare(b.created_at));
      return json({
        student: { id: s.id, name: s.name },
        classId: s.classId,
        grade: s.grade,
        roomName: s.room.name,
        teacher: { id: ctx.db.teacher.id, name: ctx.db.teacher.display_name || "Teacher" },
        members: roster.map((m) => ({ id: m.id, name: m.name, grade: m.grade ?? null })),
        projectId: s.projectId,
        studentType: s.type,
        unlocked: s.unlockedProjects,
        progress: p ? PROGRESS_ROW(p) : null,
      });
    });
  });

  r.post("/api/play/ping", (ctx) => asStudent(ctx, () => ({ status: 204, raw: "" })));

  r.get("/api/play/progress/all", (ctx) =>
    asStudent(ctx, (s) => json({ progress: ctx.db.progress.filter((p) => p.student_id === s.id).map(PROGRESS_SUMMARY) })),
  );

  r.get("/api/play/progress", (ctx) =>
    asStudent(ctx, (s) => {
      const want = ctx.query.get("projectId") || s.projectId;
      const p = findProgress(ctx, s.id, want);
      return json({ progress: p ? PROGRESS_ROW(p) : null });
    }),
  );

  r.put("/api/play/progress", (ctx) =>
    asStudent(ctx, (s) => {
      const { projectId, state } = ctx.body ?? {};
      if (typeof projectId !== "string" || !projectId || !state || typeof state !== "object" || Array.isArray(state)) {
        return err(400, "invalid request body");
      }
      if (s.type === "paid" && !s.unlockedProjects.includes(projectId)) return err(403, "lesson_locked");
      const st = state as Record<string, any>;
      const appLab = st.appLabProjects?.[projectId] ?? st.appLab ?? {};
      const blocks = appLab.blocks ?? null;
      const currentTaskId: string | null = st.currentTaskId ?? null;
      const now = new Date().toISOString();
      let row = findProgress(ctx, s.id, projectId);
      if (!row) {
        row = {
          student_id: s.id,
          room_id: s.classId,
          project_id: canonical(projectId),
          current_task_id: null,
          completed_task_ids: [],
          total_elapsed_ms: 0,
          blocks_json: null,
          blocks_by_task: null,
          rescued_friends: [],
          extra: {},
          completed_at: null,
          updated_at: now,
        };
        ctx.db.progress.push(row);
      }
      // Per-step snapshot: the real api's rule, the same code
      // (api/_utils/stepStamp.ts). The canvas's own step (appLab.blocksTaskId),
      // else the live step only when the blocks changed while the child stayed
      // on it. This used to read a field the client never sends (`ownStep`) and
      // stamp the live step on every save, so moving to the next level copied
      // the previous level's program onto it (QA1-02).
      const step = stepToStamp({ existing: row, blocks, ownStep: ownStepOf(appLab), currentTaskId });
      if (step) row.blocks_by_task = { ...(row.blocks_by_task ?? {}), [step]: blocks };
      if (typeof st.completedAt === "number") {
        if (!row.completed_at) row.completed_at = now;
      } else if (st.completedAt === null) {
        row.completed_at = null;
      }
      Object.assign(row, {
        room_id: s.classId,
        current_task_id: currentTaskId,
        completed_task_ids: Array.isArray(st.completedTaskIds) ? st.completedTaskIds : [],
        total_elapsed_ms: typeof st.totalElapsedMs === "number" ? Math.round(st.totalElapsedMs) : 0,
        blocks_json: blocks,
        rescued_friends: Array.isArray(appLab.rescuedFriends) ? appLab.rescuedFriends : Array.isArray(st.rescuedFriends) ? st.rescuedFriends : [],
        extra: st,
        updated_at: now,
      });
      ctx.store.dirty();
      ctx.log(`progress saved: ${s.name} ${row.project_id} step=${row.current_task_id ?? "-"} done=${row.completed_task_ids.length}${row.completed_at ? " (finished)" : ""}`);
      return json({ ok: true });
    }),
  );

  const EVENT_TYPES = new Set(["session_open", "task_start", "task_complete", "run", "win", "crash", "ai_call", "story_replay", "project_complete", "quiz_answer"]);
  r.post("/api/play/event", (ctx) =>
    asStudent(ctx, (s) => {
      const { type, payload } = ctx.body ?? {};
      if (!EVENT_TYPES.has(type)) return err(400, "invalid request body");
      event(ctx, s.id, type, payload && typeof payload === "object" ? payload : {});
      return json({ ok: true });
    }),
  );

  // ── credits ────────────────────────────────────────────────────────────
  r.get("/api/play/credits", (ctx) =>
    asStudent(ctx, (s) => {
      const c = getCredits(ctx.db, s);
      ctx.store.dirty();
      return json(c);
    }),
  );
  r.post("/api/play/credits/spend", (ctx) =>
    asStudent(ctx, (s) => {
      const { op, key, reason } = ctx.body ?? {};
      if (!(op in CREDIT_COST) || (key !== undefined && !CREDIT_KEY_RE.test(String(key)))) return err(400, "invalid request body");
      const r2 = spendCredits(ctx.db, s, op, key ?? null, reason ?? null);
      ctx.store.dirty();
      if (r2.status === "insufficient") return err(402, "not_enough_credits", { balance: r2.balance, cost: r2.cost });
      return json(r2);
    }),
  );
  r.post("/api/play/credits/refund", (ctx) =>
    asStudent(ctx, (s) => {
      const { op, key, reason } = ctx.body ?? {};
      if (!REFUNDABLE_OPS.includes(op) || !CREDIT_KEY_RE.test(String(key ?? ""))) return err(400, "invalid request body");
      const r2 = refundCredits(ctx.db, s, op, key, reason ?? null, "student");
      ctx.store.dirty();
      if (r2.status === "not_found") return err(404, "no_such_spend", { balance: r2.balance });
      return json(r2);
    }),
  );

  r.post("/api/play/report", (ctx) =>
    asStudent(ctx, (s) => {
      ctx.log(`bug report from ${s.name}: ${JSON.stringify(ctx.body ?? {}).slice(0, 200)}`);
      event(ctx, s.id, "bug_report", ctx.body ?? {});
      return json({ ok: true });
    }),
  );

  // ── AI (placeholders: zero network) ────────────────────────────────────
  r.post("/api/play/ai/image", (ctx) =>
    asStudent(ctx, (s) => {
      const { prompt, filename, projectId, credit } = ctx.body ?? {};
      if (typeof prompt !== "string" || !prompt || typeof filename !== "string" || !filename) return err(400, "invalid request body");
      if (projectId && s.type === "demo" && canonical(projectId) !== canonical(s.projectId)) return err(403, "demo_locked");
      const charge = chargeAi(ctx.db, s, "image-basic", credit, `picture: ${filename}`);
      if (charge.status === "insufficient") return err(402, "You need more credits for that.", { reason: "not_enough_credits", balance: charge.balance, cost: charge.cost });
      if (charge.status === "key_used") return err(409, "That request was already used. Please try again.", { reason: "credit_key_used", balance: charge.balance });
      const stamp = Date.now();
      const assetId = `play-${s.id}-${stamp}`;
      // /ai/image stores under the ROOM project (play.routes.ts:520)
      ctx.store.putFile(assetId, `students/${s.id}/${s.projectId}/${stamp}-${filename}`, "image/svg+xml", placeholderSvg(prompt));
      event(ctx, s.id, "ai_call", { kind: "image", costCents: 0, prompt: prompt.slice(0, 200), demo: true });
      ctx.log(`AI image (placeholder, no provider called) for ${s.name}: "${prompt.slice(0, 60)}"`);
      return json({
        asset: { id: assetId, public_url: fileUrl(assetId), filename, kind: "image", created_at: new Date().toISOString() },
        costCents: 0,
        ...(charge.status === "charged" ? { credits: { balance: charge.balance } } : {}),
      });
    }),
  );

  r.post("/api/play/ai/chat", (ctx) =>
    asStudent(ctx, (s) => {
      const { messages, credit } = ctx.body ?? {};
      if (!Array.isArray(messages) || messages.length === 0) return err(400, "invalid request body");
      const charge = chargeAi(ctx.db, s, "ai-chat", credit, "concy chat");
      if (charge.status === "insufficient") return err(402, "You need more credits for that.", { reason: "not_enough_credits", balance: charge.balance, cost: charge.cost });
      if (charge.status === "key_used") return err(409, "That request was already used. Please try again.", { reason: "credit_key_used", balance: charge.balance });
      ctx.log(`Concy chat (canned reply, no provider called) for ${s.name}`);
      return json({
        reply: "This is the local demo, so I can't really answer yet. Try the step again, or ask your teacher.",
        costCents: 0,
        ...(charge.status === "charged" ? { credits: { balance: charge.balance } } : {}),
      });
    }),
  );

  r.post("/api/play/ai/prompt", (ctx) =>
    asStudent(ctx, () => {
      const shortDesc = String(ctx.body?.shortDesc ?? "");
      if (!shortDesc) return err(400, "invalid request body");
      return json({ prompt: `${shortDesc}, bright colours, friendly style (local demo: no AI used)`, costCents: 0 });
    }),
  );

  // ── files: outputs, uploads ────────────────────────────────────────────
  r.post("/api/play/output", (ctx) =>
    asStudent(ctx, (s) => {
      const { projectId, filename, mimeType, dataBase64, kind } = ctx.body ?? {};
      if (!projectId || !filename || !mimeType || typeof dataBase64 !== "string") return err(400, "save failed");
      if (lessonLocked(s, projectId)) return err(403, "lesson_locked");
      const name = safeName(filename);
      const pid = canonical(projectId);
      const assetId = `play-out-${s.id}-${pid}-${name}`;
      ctx.store.putFile(assetId, `${outputsPrefix(s.id, pid)}/${name}`, mimeType, Buffer.from(dataBase64, "base64"));
      event(ctx, s.id, "output", { mime: mimeType, filename: name });
      return json({
        asset: {
          id: assetId,
          public_url: `${fileUrl(assetId)}?v=${Date.now()}`,
          filename: name,
          kind,
          mime_type: mimeType,
          source: "code-output",
          source_project_id: pid,
          created_at: new Date().toISOString(),
        },
      });
    }),
  );

  r.get("/api/play/outputs", (ctx) =>
    asStudent(ctx, (s) => {
      const raw = ctx.query.get("projectId") ?? "";
      if (!raw) return err(400, "projectId required");
      if (lessonLocked(s, raw)) return err(403, "lesson_locked");
      const pid = canonical(raw);
      const prefix = `${outputsPrefix(s.id, pid)}/`;
      const assets = ctx.db.files
        .filter((f) => f.path.startsWith(prefix))
        .map((f) => ({
          id: f.id,
          public_url: `${fileUrl(f.id)}?v=${Date.parse(f.updated_at)}`,
          filename: f.path.slice(prefix.length),
          kind: kindOfMime(f.mime),
          mime_type: f.mime,
          source: "code-output",
          source_project_id: pid,
          created_at: f.created_at,
        }));
      const folders = new Set([pid, canonical(s.projectId), s.projectId]);
      const library = ctx.db.files
        .filter((f) => {
          const m = /^students\/([^/]+)\/([^/]+)\/(\d{12,})-(.+)$/.exec(f.path);
          return !!m && m[1] === s.id && folders.has(m[2]);
        })
        .map((f) => {
          const m = /\/(\d{12,})-(.+)$/.exec(f.path)!;
          return {
            id: `play-${s.id}-${m[1]}`,
            stamp: Number(m[1]),
            public_url: fileUrl(f.id),
            filename: m[2],
            kind: kindOfMime(f.mime),
            mime_type: f.mime,
            created_at: f.created_at,
          };
        });
      return json({ assets, complete: true, library });
    }),
  );

  r.delete("/api/play/output", (ctx) =>
    asStudent(ctx, (s) => {
      const raw = ctx.query.get("projectId") ?? "";
      const rawName = ctx.query.get("filename") ?? "";
      if (!raw || !rawName) return err(400, "projectId and filename required");
      if (lessonLocked(s, raw)) return err(403, "lesson_locked");
      const name = safeName(rawName);
      ctx.store.removeFile(`play-out-${s.id}-${canonical(raw)}-${name}`);
      return json({ ok: true, filename: name });
    }),
  );

  r.post("/api/play/upload", (ctx) =>
    asStudent(ctx, (s) => {
      const { projectId, filename, mimeType, dataBase64, kind } = ctx.body ?? {};
      if (!projectId || !filename || typeof dataBase64 !== "string") return err(400, "upload failed");
      if (!/^image\/(png|jpe?g|gif|webp)$/.test(String(mimeType))) return err(400, "That file type isn't supported. Use a PNG or JPG picture.");
      if (s.type === "paid" && !s.unlockedProjects.includes(projectId)) return err(403, "lesson_locked");
      if (s.type === "demo" && canonical(projectId) !== canonical(s.projectId)) return err(403, "lesson_locked");
      const stamp = Date.now();
      const assetId = `play-${s.id}-${stamp}`;
      const safe = String(filename).replace(/[^a-zA-Z0-9._-]/g, "_");
      ctx.store.putFile(assetId, `students/${s.id}/${canonical(projectId)}/${stamp}-${safe}`, mimeType, Buffer.from(dataBase64, "base64"));
      event(ctx, s.id, "upload", { mime: mimeType });
      return json({
        asset: { id: assetId, public_url: fileUrl(assetId), filename, kind, mime_type: mimeType, created_at: new Date().toISOString() },
      });
    }),
  );
}
