// Image generation via fal.ai (nano-banana-2) and OpenAI (gpt-image-1, optional).
// Uses the same POST→poll→GET pattern as videoGenerator, via the official @fal-ai/client SDK.
import { fal } from "@fal-ai/client";
import axios from "axios";
import { logFalRequest } from "../utils/falLog.js";
import { uploadToStorage } from "../utils/storage.js";

fal.config({ credentials: process.env.FAL_KEY ?? "" });

export type ImageModel = "nano-banana-2" | "nano-banana-2-edit" | "gpt-image-1";

export const IMAGE_MODEL_LABEL: Record<ImageModel, string> = {
  "nano-banana-2": "Nano Banana 2 (fal.ai, text→image)",
  "nano-banana-2-edit": "Nano Banana 2 Edit (fal.ai, image→image)",
  "gpt-image-1": "GPT Image 1 (OpenAI, edit/text)",
};

export const IMAGE_MODEL_COST_CENTS: Record<ImageModel, number> = {
  "nano-banana-2": 4,
  "nano-banana-2-edit": 4,
  "gpt-image-1": 2, // approx for 1024x1024
};

export async function generateImage(opts: {
  prompt: string;
  model?: ImageModel;
  imageUrls?: string[]; // for image-to-image / edit
  aspectRatio?: string;
}): Promise<{ url: string; model: ImageModel; costCents: number; requestId?: string }> {
  // Auto-select model if image refs provided and caller didn't override.
  const model: ImageModel =
    opts.model ?? (opts.imageUrls?.length ? "nano-banana-2-edit" : "nano-banana-2");

  if (model === "gpt-image-1") {
    return generateWithOpenAI(opts);
  }

  // fal.ai path (default)
  const endpoint =
    model === "nano-banana-2-edit"
      ? "fal-ai/nano-banana-2/edit"
      : "fal-ai/nano-banana-2";

  const input: any = {
    prompt: opts.prompt,
    num_images: 1,
    output_format: "png",
    aspect_ratio: opts.aspectRatio ?? "1:1",
  };
  if (opts.imageUrls?.length) input.image_urls = opts.imageUrls;

  const { request_id } = await fal.queue.submit(endpoint, { input });
  await logFalRequest({
    kind: "image",
    model,
    endpoint,
    requestId: request_id,
    promptHead: opts.prompt.slice(0, 120),
  });

  // Poll
  for (let i = 0; i < 120; i++) {
    await new Promise((r) => setTimeout(r, 1000));
    const status: any = await fal.queue.status(endpoint, { requestId: request_id, logs: false });
    if (status.status === "COMPLETED") {
      const result: any = await fal.queue.result(endpoint, { requestId: request_id });
      const url: string | undefined =
        result?.data?.images?.[0]?.url ?? result?.images?.[0]?.url;
      if (!url) throw new Error("fal returned no image URL");
      return { url, model, costCents: IMAGE_MODEL_COST_CENTS[model], requestId: request_id };
    }
    if (status.status === "FAILED") {
      throw new Error("fal image generation FAILED — see request_id in /tmp/class-lab-logs");
    }
  }
  throw new Error(
    `fal polling timed out for request_id ${request_id} — recoverable via queue.fal.run/<model>/requests/<id>`,
  );
}

async function generateWithOpenAI(opts: {
  prompt: string;
  imageUrls?: string[];
  aspectRatio?: string;
}): Promise<{ url: string; model: ImageModel; costCents: number }> {
  // Minimal OpenAI gpt-image-1 path; full edit-with-reference flow is in BAD's storyboardGenerator.
  const apiKey = process.env.OPENAI_API_KEY;
  if (!apiKey) throw new Error("OPENAI_API_KEY not set");

  const size = opts.aspectRatio === "9:16" ? "1024x1536" : "1024x1024";
  const body = {
    model: "gpt-image-1",
    prompt: opts.prompt,
    n: 1,
    size,
    quality: "auto",
  };
  const r = await axios.post("https://api.openai.com/v1/images/generations", body, {
    headers: { Authorization: `Bearer ${apiKey}`, "Content-Type": "application/json" },
    timeout: 60000,
  });
  const b64 = r.data?.data?.[0]?.b64_json;
  if (!b64) throw new Error("openai returned no image");
  // Convert b64 to a data URL the caller can store via downloadAndStoreImage.
  const dataUrl = `data:image/png;base64,${b64}`;
  return { url: dataUrl, model: "gpt-image-1", costCents: IMAGE_MODEL_COST_CENTS["gpt-image-1"] };
}

/**
 * Download a fal.media (or data:) image, upload to our bucket, return public URL.
 */
export async function downloadAndStoreImage(
  sourceUrl: string,
  storagePath: string,
): Promise<{ storagePath: string; publicUrl: string }> {
  let buffer: Buffer;

  if (sourceUrl.startsWith("data:")) {
    const b64 = sourceUrl.split(",")[1] ?? "";
    buffer = Buffer.from(b64, "base64");
  } else {
    const resp = await axios.get<ArrayBuffer>(sourceUrl, {
      responseType: "arraybuffer",
      timeout: 60000,
    });
    buffer = Buffer.from(resp.data);
  }
  return uploadToStorage(storagePath, buffer, "image/png");
}
