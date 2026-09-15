import { Router } from "express";
import { z } from "zod";
import { requireAuth } from "../_utils/auth.js";
import {
  generateImage,
  downloadAndStoreImage,
} from "../_generation/imageGenerator.js";
import {
  submitVideo,
  pollVideo,
  downloadAndStoreVideo,
  VIDEO_MODEL_COST_CENTS,
} from "../_generation/videoGenerator.js";
import { buildStoragePath, uploadToStorage } from "../_utils/storage.js";
import { getEffectiveKey } from "../_utils/userKeys.js";
import supabase from "../_utils/supabase.js";
import { reserveTeacherAi } from "../_utils/limits.js";

const router = Router();

// ──────────────────────────────────────────────────────────────────────────────
// POST /api/tools/image — generate AI image, persist to bucket + library_assets
// ──────────────────────────────────────────────────────────────────────────────
const ImageBody = z.object({
  prompt: z.string().min(1).max(2000),
  model: z.enum(["nano-banana-2", "nano-banana-2-edit", "gpt-image-1"]).optional(),
  imageUrls: z.array(z.string().url()).optional(),
  aspectRatio: z.string().optional(),
  projectId: z.string(),
  filename: z.string(),
  /** Post-process through fal background-removal for real alpha (kit designer).
   *  Additive + optional; old clients simply never send it. */
  transparent: z.boolean().optional(),
});
router.post("/image", requireAuth, async (req, res) => {
  // Server-side budget + rate gate (combined teacher daily $ cap). Reserve the
  // basic image cost up front; settle the actual after the call. This is what
  // makes the refillable client wallet harmless.
  const guard = await reserveTeacherAi(req.userId!, 4);
  if (!guard.ok) {
    if (guard.retryAfterSec) res.setHeader("Retry-After", String(guard.retryAfterSec));
    return res.status(guard.status).json({ error: guard.error, reason: guard.reason });
  }
  try {
    const body = ImageBody.parse(req.body);
    const useOpenAI = body.model === "gpt-image-1";
    const falKey = useOpenAI ? "" : await getEffectiveKey(req.userId!, "fal_key", "FAL_KEY");
    const openaiKey = useOpenAI
      ? await getEffectiveKey(req.userId!, "openai_key", "OPENAI_API_KEY")
      : undefined;
    const result = await generateImage({
      prompt: body.prompt,
      model: body.model,
      imageUrls: body.imageUrls,
      aspectRatio: body.aspectRatio,
      transparent: body.transparent,
      falKey,
      openaiKey,
    });
    const storagePath = buildStoragePath({
      userId: req.userId!,
      projectId: body.projectId,
      folder: "assets",
      filename: body.filename,
    });
    // buildStoragePath is STABLE per (user, project, filename), so a regenerated
    // strip.png overwrites the same object at the same URL. Without Cache-Control
    // 0 and a version marker the Files preview kept serving the PREVIOUS image
    // after a re-prompt -- "the same wrong picture again" produced by us, not by
    // the model. Same fix as the accepted one for code outputs.
    const stored = await downloadAndStoreImage(result.url, storagePath, "0");
    const publicUrl = `${stored.publicUrl}?v=${Date.now()}`;

    // One row per (project, filename) for AI images too: each regeneration used
    // to INSERT another row on the same storage path, and the input loader then
    // walked those rows oldest-first. Replace the existing rows' metadata rather
    // than adding a sibling; existing ids stay valid.
    const { data: priorRows } = await supabase
      .from("library_assets")
      .select("id")
      .eq("user_id", req.userId)
      .eq("source_project_id", body.projectId)
      .eq("filename", body.filename)
      .eq("source", "ai-image");
    const priorIds = Array.isArray(priorRows) ? priorRows.map((r) => r.id) : [];
    const rowPatch = {
      storage_path: stored.storagePath,
      public_url: publicUrl,
      mime_type: "image/png",
      kind: "image",
      cost_cents: result.costCents,
      metadata: { model: result.model, prompt: body.prompt },
    };
    const q = priorIds.length
      ? supabase.from("library_assets").update(rowPatch).in("id", priorIds)
      : supabase.from("library_assets").insert({
          user_id: req.userId,
          filename: body.filename,
          source: "ai-image",
          source_project_id: body.projectId,
          ...rowPatch,
        });
    const { data: rows, error } = await q.select();
    if (error) throw new Error(error.message);
    const rowList = Array.isArray(rows) ? rows : rows ? [rows] : [];
    const row = rowList[0];

    guard.settle(result.costCents);
    // `assets` = every reconciled row, so the client can refresh each cached
    // alias (the E1 lesson): updating rows is not enough while the browser
    // still holds their previous URLs.
    res.json({ asset: row, assets: rowList, costCents: result.costCents });
  } catch (e: any) {
    guard.settle(0); // refund the reservation — no actual spend on failure
    // Bare 'Forbidden' / 'Unauthorized' from FAL is opaque to a kid +
    // parent — annotate so the diagnostic banner is self-explanatory.
    const raw = String(e?.message ?? "failed");
    let msg = raw;
    if (/^(Forbidden|forbidden)$/i.test(raw)) {
      msg = "FAL rejected the API key (Forbidden). Check the FAL_KEY env var in Vercel matches your fal.ai dashboard key, and that your FAL account isn't out of credits.";
    } else if (/^(Unauthorized|unauthorized)$/i.test(raw)) {
      msg = "FAL says the API key is invalid (Unauthorized). Rotate FAL_KEY in Vercel.";
    } else if (/no.*api.*key.*for.*fal/i.test(raw)) {
      msg = "FAL_KEY is not set in the Vercel environment for Production. Add it under Settings → Environment Variables and redeploy.";
    }
    console.error("[/api/tools/image] error:", raw);
    res.status(400).json({ error: msg });
  }
});

// ──────────────────────────────────────────────────────────────────────────────
// POST /api/tools/video/submit — start a video gen; client polls /api/tools/video/poll
// ──────────────────────────────────────────────────────────────────────────────
const VideoSubmitBody = z.object({
  prompt: z.string().min(1).max(2000),
  imageUrl: z.string().url(),
  duration: z.number().int().min(2).max(10).optional(),
  model: z
    .enum([
      "kling-3.0",
      "kling-2.6-pro",
      "veo-3.1",
      "veo-3.1-fast",
      "wan-2.2",
      "minimax-standard",
      "minimax-pro",
    ])
    .optional(),
});
router.post("/video/submit", requireAuth, async (req, res) => {
  // Video is the most expensive path (25–50¢). Reserve a conservative 50¢ up
  // front against the combined daily cap; this is a two-step async flow, so on
  // success we LEAVE the reservation standing (the real cost is booked via the
  // library_assets row written at /video/poll, and the 60s cache reconciles).
  // On submit failure we refund.
  const guard = await reserveTeacherAi(req.userId!, 50);
  if (!guard.ok) {
    if (guard.retryAfterSec) res.setHeader("Retry-After", String(guard.retryAfterSec));
    return res.status(guard.status).json({ error: guard.error, reason: guard.reason });
  }
  try {
    const body = VideoSubmitBody.parse(req.body);
    const falKey = await getEffectiveKey(req.userId!, "fal_key", "FAL_KEY");
    const r = await submitVideo({
      imageUrl: body.imageUrl,
      prompt: body.prompt,
      duration: body.duration,
      model: body.model,
      falKey,
    });
    res.json({ ...r, costCents: VIDEO_MODEL_COST_CENTS[r.model] });
  } catch (e: any) {
    guard.settle(0); // submit failed — refund the reservation
    res.status(400).json({ error: e?.message ?? "failed" });
  }
});

const VideoPollBody = z.object({
  requestId: z.string(),
  model: z.enum([
    "kling-3.0",
    "kling-2.6-pro",
    "veo-3.1",
    "veo-3.1-fast",
    "wan-2.2",
    "minimax-standard",
    "minimax-pro",
  ]),
  projectId: z.string(),
  filename: z.string(),
});
router.post("/video/poll", requireAuth, async (req, res) => {
  try {
    const body = VideoPollBody.parse(req.body);
    const falKey = await getEffectiveKey(req.userId!, "fal_key", "FAL_KEY");
    const poll = await pollVideo(body.requestId, body.model, falKey);
    if (poll.status !== "complete") return res.json(poll);

    // Persist
    const storagePath = buildStoragePath({
      userId: req.userId!,
      projectId: body.projectId,
      folder: "assets",
      filename: body.filename,
    });
    const stored = await downloadAndStoreVideo(poll.videoUrl, storagePath);
    const { data: row, error } = await supabase
      .from("library_assets")
      .insert({
        user_id: req.userId,
        filename: body.filename,
        storage_path: stored.storagePath,
        public_url: stored.publicUrl,
        mime_type: "video/mp4",
        kind: "video",
        source: "ai-video",
        source_project_id: body.projectId,
        cost_cents: VIDEO_MODEL_COST_CENTS[body.model],
        metadata: { model: body.model, requestId: body.requestId },
      })
      .select()
      .single();
    if (error) throw new Error(error.message);
    res.json({ status: "complete", asset: row });
  } catch (e: any) {
    res.status(400).json({ error: e?.message ?? "failed" });
  }
});

// ──────────────────────────────────────────────────────────────────────────────
// POST /api/tools/upload — multipart-ish: client sends base64; we store + register
// ──────────────────────────────────────────────────────────────────────────────
const UploadBody = z.object({
  projectId: z.string(),
  filename: z.string(),
  mimeType: z.string(),
  dataBase64: z.string(),
  kind: z.enum(["image", "video", "audio", "design", "code", "pdf", "document", "other"]),
});
// Content types a browser executes or renders as a document. The bucket is
// public-read, so a stored text/html or SVG would be a live page hosted on
// the storage domain under our name — refuse these; everything else
// (raster images, video, audio, pdf, office docs, archives) serves inert.
// SVG is included deliberately: it can carry script. Export to PNG instead.
const ACTIVE_CONTENT_MIME =
  /^(text\/html|text\/xml|application\/xml|text\/javascript|application\/(javascript|ecmascript|x-javascript)|[a-z0-9.-]+\/[a-z0-9.-]+\+xml)\b/i;
router.post("/upload", requireAuth, async (req, res) => {
  try {
    const body = UploadBody.parse(req.body);
    if (ACTIVE_CONTENT_MIME.test(body.mimeType.trim())) {
      return res.status(400).json({
        error: "This file type can't be uploaded because browsers run it as a page. Export it as PNG/JPG (or another regular file) and try again.",
      });
    }
    const buffer = Buffer.from(body.dataBase64, "base64");
    const storagePath = buildStoragePath({
      userId: req.userId!,
      projectId: body.projectId,
      folder: "assets",
      filename: body.filename,
    });
    const stored = await uploadToStorage(storagePath, buffer, body.mimeType);
    const { data: row, error } = await supabase
      .from("library_assets")
      .insert({
        user_id: req.userId,
        filename: body.filename,
        storage_path: stored.storagePath,
        public_url: stored.publicUrl,
        mime_type: body.mimeType,
        kind: body.kind,
        source: "upload",
        source_project_id: body.projectId,
        cost_cents: 0,
        metadata: {},
      })
      .select()
      .single();
    if (error) throw new Error(error.message);
    res.json({ asset: row });
  } catch (e: any) {
    res.status(400).json({ error: e?.message ?? "failed" });
  }
});

// ──────────────────────────────────────────────────────────────────────────────
// POST /api/tools/output — register a code-generated or design-exported output
// ──────────────────────────────────────────────────────────────────────────────
const OutputBody = z.object({
  projectId: z.string(),
  filename: z.string(),
  mimeType: z.string(),
  dataBase64: z.string(),
  kind: z.enum(["image", "video", "audio", "design", "code", "pdf", "document", "other"]),
  source: z.enum(["code-output", "design-export"]),
});
router.post("/output", requireAuth, async (req, res) => {
  try {
    const body = OutputBody.parse(req.body);
    // Same public-bucket rule as /upload: never store browser-executable types.
    if (ACTIVE_CONTENT_MIME.test(body.mimeType.trim())) {
      return res.status(400).json({
        error: "This file type can't be saved because browsers run it as a page. Export it as PNG/JPG or PDF instead.",
      });
    }
    const buffer = Buffer.from(body.dataBase64, "base64");
    const storagePath = buildStoragePath({
      userId: req.userId!,
      projectId: body.projectId,
      folder: "output",
      filename: body.filename,
    });
    // Cache-Control 0 + a version marker, for the same reason the student route
    // needs them: buildStoragePath is STABLE per (user, project, filename), so
    // the upsert replaces the bytes while the public URL stays identical.
    // Without both, a teacher who corrects their code keeps being served the
    // PREVIOUS artifact from cache -- in the Files preview and, worse, as the
    // input staged for the next program, so the correction silently does not
    // take even though storage holds the new bytes.
    const stored = await uploadToStorage(storagePath, buffer, body.mimeType, "0");
    const publicUrl = `${stored.publicUrl}?v=${Date.now()}`;
    // One artifact per (project, filename), matching the student contract: a
    // corrected save REPLACES its row instead of adding a second entry for the
    // same storage path. Two rows aliasing one object also left deletion and
    // recovery ambiguous, and re-pointing the existing row is what refreshes a
    // URL the browser has already cached.
    const { data: existing } = await supabase
      .from("library_assets")
      .select("id")
      .eq("user_id", req.userId)
      .eq("source_project_id", body.projectId)
      .eq("filename", body.filename)
      .eq("source", body.source);
    // EVERY matching row, not just one. A project saved before replacement
    // existed can hold several rows aliasing the same storage object, and
    // refreshing only one leaves the others pointing at a bare, cacheable URL
    // that still serves the version before this correction. They are not
    // harmless aliases: the stale sibling is what the Files panel may render.
    // Metadata is reconciled rather than rows deleted, so nothing that
    // references an existing id breaks.
    const priorIds = Array.isArray(existing) ? existing.map((r) => r.id) : [];
    const q = priorIds.length
      ? supabase.from("library_assets")
          .update({
            storage_path: stored.storagePath,
            public_url: publicUrl,
            mime_type: body.mimeType,
            kind: body.kind,
          })
          .in("id", priorIds)
      : supabase.from("library_assets").insert({
          user_id: req.userId,
          filename: body.filename,
          storage_path: stored.storagePath,
          public_url: publicUrl,
          mime_type: body.mimeType,
          kind: body.kind,
          source: body.source,
          source_project_id: body.projectId,
          cost_cents: 0,
          metadata: {},
        });
    const { data: rows, error } = await q.select();
    if (error) throw new Error(error.message);
    const list = Array.isArray(rows) ? rows : rows ? [rows] : [];
    // `asset` stays the first row so existing callers are unaffected, but the
    // client needs ALL of them: updating every database row is not enough while
    // the browser still holds the other aliases' previous URLs in its cache,
    // and it would keep rendering the pre-correction version from one of them.
    res.json({ asset: list[0], assets: list });
  } catch (e: any) {
    res.status(400).json({ error: e?.message ?? "failed" });
  }
});

// ──────────────────────────────────────────────────────────────────────────────
// POST /api/tools/snapshot — upload a whiteboard / LabBoard PNG snapshot.
// Unlike /upload, snapshots are NOT registered in library_assets — they're
// scratchpad artifacts that live alongside the project state and shouldn't
// pollute the cross-project Library. We just store the file and return the
// public URL so the client can persist it as a reference.
// ──────────────────────────────────────────────────────────────────────────────
const SnapshotBody = z.object({
  projectId: z.string(),
  filename: z.string(),
  dataBase64: z.string(),
});
router.post("/snapshot", requireAuth, async (req, res) => {
  try {
    const body = SnapshotBody.parse(req.body);
    const buffer = Buffer.from(body.dataBase64, "base64");
    const storagePath = buildStoragePath({
      userId: req.userId!,
      projectId: body.projectId,
      folder: "snapshots",
      filename: body.filename,
    });
    const stored = await uploadToStorage(storagePath, buffer, "image/png");
    res.json({ url: stored.publicUrl, storagePath: stored.storagePath });
  } catch (e: any) {
    res.status(400).json({ error: e?.message ?? "failed" });
  }
});

export default router;
