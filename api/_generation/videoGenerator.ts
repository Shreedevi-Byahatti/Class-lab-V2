// Salvaged + adapted from /Users/paul/Documents/new_ad_analyzer/server/src/generation/videoGenerator.ts
// All 7 image-to-video models exposed via a single model picker in the client.
import { fal } from "@fal-ai/client";
import axios from "axios";
import { logFalRequest } from "../_utils/falLog.js";
import { uploadToStorage } from "../_utils/storage.js";

export type VideoModel =
  | "kling-3.0"
  | "kling-2.6-pro"
  | "veo-3.1"
  | "veo-3.1-fast"
  | "wan-2.2"
  | "minimax-standard"
  | "minimax-pro";

export const VIDEO_MODEL_ENDPOINTS: Record<VideoModel, string> = {
  "kling-3.0": "fal-ai/kling-video/v3/standard/image-to-video",
  "kling-2.6-pro": "fal-ai/kling-video/v2.6/pro/image-to-video",
  "veo-3.1": "fal-ai/veo3/image-to-video",
  "veo-3.1-fast": "fal-ai/veo3/fast/image-to-video",
  "wan-2.2": "fal-ai/wan/v2.2/image-to-video",
  "minimax-standard": "fal-ai/minimax/hailuo-2.3/standard/image-to-video",
  "minimax-pro": "fal-ai/minimax/hailuo-2.3/pro/image-to-video",
};

// Rough cost estimates in cents (5-second clip).
export const VIDEO_MODEL_COST_CENTS: Record<VideoModel, number> = {
  "kling-3.0": 50,
  "kling-2.6-pro": 80,
  "veo-3.1": 60,
  "veo-3.1-fast": 30,
  "wan-2.2": 40,
  "minimax-standard": 35,
  "minimax-pro": 70,
};

export async function submitVideo(opts: {
  imageUrl: string;
  prompt: string;
  duration?: number;
  model?: VideoModel;
  falKey: string;
}): Promise<{ requestId: string; model: VideoModel; endpoint: string }> {
  const model: VideoModel = opts.model ?? "veo-3.1-fast";
  const endpoint = VIDEO_MODEL_ENDPOINTS[model];
  fal.config({ credentials: opts.falKey });

  const noTextPrompt =
    opts.prompt +
    " ABSOLUTE RULE: Do NOT render any text, letters, words, captions, titles, watermarks, or logos.";

  const { request_id } = await fal.queue.submit(endpoint, {
    input: {
      image_url: opts.imageUrl,
      prompt: noTextPrompt,
      duration: String(opts.duration ?? 5),
    },
  });

  await logFalRequest({
    kind: "video",
    model,
    endpoint,
    requestId: request_id,
    promptHead: opts.prompt.slice(0, 120),
  });

  return { requestId: request_id, model, endpoint };
}

export async function pollVideo(
  requestId: string,
  model: VideoModel,
  falKey: string,
): Promise<
  | { status: "queued" | "processing" }
  | { status: "complete"; videoUrl: string }
  | { status: "error"; error: string }
> {
  const endpoint = VIDEO_MODEL_ENDPOINTS[model];
  fal.config({ credentials: falKey });
  try {
    const statusResp: any = await fal.queue.status(endpoint, { requestId, logs: false });
    if (statusResp.status === "COMPLETED") {
      const result: any = await fal.queue.result(endpoint, { requestId });
      const videoUrl: string | undefined =
        result?.data?.video?.url ?? result?.video?.url ?? result?.data?.video_url;
      if (!videoUrl) return { status: "error", error: "no video url in result" };
      return { status: "complete", videoUrl };
    }
    if (statusResp.status === "IN_QUEUE") return { status: "queued" };
    if (statusResp.status === "IN_PROGRESS") return { status: "processing" };
    return { status: "error", error: `unknown fal status: ${statusResp.status}` };
  } catch (e: any) {
    return { status: "error", error: e?.message ?? "poll failed" };
  }
}

/**
 * Download a video from fal CDN, upload to our Supabase bucket, return public URL.
 */
export async function downloadAndStoreVideo(
  sourceUrl: string,
  storagePath: string,
): Promise<{ storagePath: string; publicUrl: string }> {
  const resp = await axios.get<ArrayBuffer>(sourceUrl, {
    responseType: "arraybuffer",
    timeout: 120000,
  });
  const buffer = Buffer.from(resp.data);
  return uploadToStorage(storagePath, buffer, "video/mp4");
}
