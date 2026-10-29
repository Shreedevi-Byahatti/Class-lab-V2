// LOCAL DEMO ONLY. Teacher-side routes other than rooms: auth, settings,
// state (sandbox saves), library, tools, ai, whats-new, report, applab and
// health. Shapes follow api/_routes/*.routes.ts. Every AI / tools route
// returns a labelled placeholder: nothing here can reach OpenAI, fal or
// Anthropic, and nothing spends money.
import { randomUUID } from "node:crypto";
import { Router, json, err, asTeacher, type Ctx } from "../router";
import { placeholderSvg } from "../lib";
import { fileUrl } from "../store";
import type { DemoAsset } from "../types";

const DEMO_NOTE = "local demo: no AI was used";

function libraryAsset(ctx: Ctx, args: {
  projectId: string | null;
  filename: string;
  mime: string;
  kind: DemoAsset["kind"];
  source: DemoAsset["source"];
  data: Buffer;
}): DemoAsset {
  const id = randomUUID();
  const path = `${ctx.db.teacher.id}/${args.projectId ?? "library"}/${Date.now()}-${args.filename}`;
  ctx.store.putFile(id, path, args.mime, args.data);
  const asset: DemoAsset = {
    id,
    user_id: ctx.db.teacher.id,
    filename: args.filename,
    storage_path: path,
    public_url: fileUrl(id),
    mime_type: args.mime,
    kind: args.kind,
    source: args.source,
    source_project_id: args.projectId,
    cost_cents: 0,
    metadata: { demo: true },
    created_at: new Date().toISOString(),
  };
  ctx.db.assets.push(asset);
  ctx.store.dirty();
  return asset;
}

export function registerTeacher(r: Router): void {
  r.get("/api/health", () => json({ ok: true, demo: true }));

  // ── auth ────────────────────────────────────────────────────────────────
  r.get("/api/auth/whoami", (ctx) =>
    asTeacher(ctx, () => {
      const t = ctx.db.teacher;
      return json({
        userId: t.id,
        email: t.email,
        role: "teacher",
        displayName: t.display_name,
        isAdmin: t.isAdmin,
        canManageInvites: t.canManageInvites,
      });
    }),
  );
  r.post("/api/auth/send-link", () => json({ ok: true, emailConfigured: false }));
  r.get("/api/auth/invites", (ctx) =>
    asTeacher(ctx, () =>
      ctx.db.teacher.canManageInvites
        ? json({ invites: [], totalCount: 0, limit: 50, offset: 0, emailConfigured: false })
        : err(403, "not permitted to manage invites"),
    ),
  );

  // ── settings ────────────────────────────────────────────────────────────
  r.get("/api/settings/me", (ctx) =>
    asTeacher(ctx, () => {
      const t = ctx.db.teacher;
      return json({
        userId: t.id,
        email: t.email,
        role: t.isAdmin ? "admin" : "teacher",
        hasFalKey: false,
        hasOpenAIKey: false,
        canManageInvites: t.canManageInvites,
      });
    }),
  );

  // ── state (the teacher's sandbox saves, project_states) ─────────────────
  r.get("/api/state", (ctx) =>
    asTeacher(ctx, (tid) =>
      json({
        projectStates: ctx.db.projectStates
          .filter((p) => p.user_id === tid)
          .sort((a, b) => b.started_at.localeCompare(a.started_at)),
      }),
    ),
  );
  r.get("/api/state/:projectId", (ctx) =>
    asTeacher(ctx, (tid) =>
      json({ projectState: ctx.db.projectStates.find((p) => p.user_id === tid && p.project_id === ctx.params.projectId) ?? null }),
    ),
  );
  r.put("/api/state/:projectId", (ctx) =>
    asTeacher(ctx, (tid) => {
      const { state, totalCostCents, completed } = ctx.body ?? {};
      if (!state || typeof state !== "object") return err(400, "invalid request body");
      let row = ctx.db.projectStates.find((p) => p.user_id === tid && p.project_id === ctx.params.projectId);
      if (!row) {
        row = {
          id: randomUUID(),
          user_id: tid,
          project_id: ctx.params.projectId,
          state: {},
          started_at: new Date().toISOString(),
          completed_at: null,
          total_cost_cents: 0,
        };
        ctx.db.projectStates.push(row);
      }
      row.state = state;
      if (typeof totalCostCents === "number") row.total_cost_cents = totalCostCents;
      if (completed === true && !row.completed_at) row.completed_at = new Date().toISOString();
      else if (completed === false) row.completed_at = null;
      ctx.store.dirty();
      return json({ projectState: row });
    }),
  );

  // ── library ─────────────────────────────────────────────────────────────
  r.get("/api/library", (ctx) =>
    asTeacher(ctx, (tid) => {
      const kind = ctx.query.get("kind");
      const source = ctx.query.get("source");
      const projectId = ctx.query.get("projectId");
      const assets = ctx.db.assets
        .filter((a) => a.user_id === tid)
        .filter((a) => (!kind || a.kind === kind) && (!source || a.source === source) && (!projectId || a.source_project_id === projectId))
        .sort((a, b) => b.created_at.localeCompare(a.created_at));
      return json({ assets });
    }),
  );
  r.patch("/api/library/:id", (ctx) =>
    asTeacher(ctx, (tid) => {
      const a = ctx.db.assets.find((x) => x.id === ctx.params.id && x.user_id === tid);
      if (!a) return err(404, "not found");
      if (typeof ctx.body?.filename === "string" && ctx.body.filename) a.filename = ctx.body.filename;
      ctx.store.dirty();
      return json({ asset: a });
    }),
  );
  r.delete("/api/library/:id", (ctx) =>
    asTeacher(ctx, (tid) => {
      const a = ctx.db.assets.find((x) => x.id === ctx.params.id && x.user_id === tid);
      if (!a) return json({ ok: true, deletedIds: [] });
      ctx.db.assets = ctx.db.assets.filter((x) => x !== a);
      ctx.store.removeFile(a.id);
      return json({ ok: true, deletedIds: [a.id] });
    }),
  );

  // ── tools (placeholders) ────────────────────────────────────────────────
  r.post("/api/tools/image", (ctx) =>
    asTeacher(ctx, () => {
      const { prompt, projectId, filename } = ctx.body ?? {};
      if (typeof prompt !== "string" || !prompt || typeof filename !== "string") return err(400, "invalid request body");
      const asset = libraryAsset(ctx, {
        projectId: projectId ?? null,
        filename,
        mime: "image/svg+xml",
        kind: "image",
        source: "ai-image",
        data: placeholderSvg(prompt),
      });
      ctx.log(`AI image (placeholder, no provider called) for the teacher: "${prompt.slice(0, 60)}"`);
      return json({ asset, costCents: 0 });
    }),
  );
  r.post("/api/tools/upload", (ctx) =>
    asTeacher(ctx, () => {
      const { projectId, filename, mimeType, dataBase64, kind } = ctx.body ?? {};
      if (!filename || !mimeType || typeof dataBase64 !== "string") return err(400, "invalid request body");
      return json({
        asset: libraryAsset(ctx, { projectId: projectId ?? null, filename, mime: mimeType, kind: kind ?? "other", source: "upload", data: Buffer.from(dataBase64, "base64") }),
      });
    }),
  );
  r.post("/api/tools/output", (ctx) =>
    asTeacher(ctx, () => {
      const { projectId, filename, mimeType, dataBase64, kind, source } = ctx.body ?? {};
      if (!filename || !mimeType || typeof dataBase64 !== "string") return err(400, "invalid request body");
      return json({
        asset: libraryAsset(ctx, {
          projectId: projectId ?? null,
          filename,
          mime: mimeType,
          kind: kind ?? "other",
          source: source === "design-export" ? "design-export" : "code-output",
          data: Buffer.from(dataBase64, "base64"),
        }),
      });
    }),
  );
  r.post("/api/tools/snapshot", (ctx) =>
    asTeacher(ctx, () => {
      const { projectId, filename, dataBase64 } = ctx.body ?? {};
      if (!filename || typeof dataBase64 !== "string") return err(400, "invalid request body");
      const id = `snap-${randomUUID()}`;
      const storagePath = `${ctx.db.teacher.id}/${projectId ?? "snapshots"}/${filename}`;
      const b64 = dataBase64.replace(/^data:[^,]+,/, "");
      ctx.store.putFile(id, storagePath, "image/png", Buffer.from(b64, "base64"));
      return json({ url: fileUrl(id), storagePath });
    }),
  );
  r.post("/api/tools/video/submit", () =>
    json({ requestId: `demo-${randomUUID()}`, model: "demo", endpoint: "demo", costCents: 0 }),
  );
  r.post("/api/tools/video/poll", () =>
    json({ status: "error", error: "Video is not available in the local demo." }),
  );

  // ── ai (canned replies) ─────────────────────────────────────────────────
  r.post("/api/ai/prompt", (ctx) =>
    asTeacher(ctx, () => json({ prompt: `${String(ctx.body?.shortDesc ?? "a picture")} (${DEMO_NOTE})`, costCents: 0 })),
  );
  r.post("/api/ai/code", (ctx) =>
    asTeacher(ctx, () =>
      json({
        code: `# ${DEMO_NOTE}\n# You asked for: ${String(ctx.body?.description ?? "").slice(0, 120).replace(/\n/g, " ")}\n`,
        explanation: "The local demo does not call an AI model, so this is a placeholder.",
        costCents: 0,
      }),
    ),
  );
  r.post("/api/ai/explain", (ctx) =>
    asTeacher(ctx, () => json({ explanation: `The local demo does not call an AI model (${DEMO_NOTE}).`, costCents: 0 })),
  );
  r.post("/api/ai/chat", (ctx) =>
    asTeacher(ctx, () => json({ reply: "This is the local demo, so Concy can't really answer here. No AI is called.", costCents: 0 })),
  );

  // ── whats-new, report, applab ───────────────────────────────────────────
  r.post("/api/whats-new/track", (ctx) =>
    asTeacher(ctx, () => {
      ctx.log(`whats-new ${ctx.body?.event ?? "?"}: ${ctx.body?.slug ?? "?"}`);
      return json({ ok: true });
    }),
  );
  r.post("/api/whats-new/answers", (ctx) => asTeacher(ctx, () => json({ ok: true })));
  r.post("/api/report", (ctx) => {
    ctx.log(`bug report (teacher): ${JSON.stringify(ctx.body ?? {}).slice(0, 200)}`);
    return json({ ok: true });
  });
  // applab.routes.ts: share player disabled → 404 on the real server too
  r.get("/api/applab/:handle/:projectId", () => err(404, "share player is not available in this build"));
}
