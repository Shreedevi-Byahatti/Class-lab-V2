// Image generation via fal.ai (nano-banana-2) and OpenAI (gpt-image-1, optional).
// Per-user keys: caller passes opts.falKey / opts.openaiKey resolved from user_profiles
// (or env-var fallback). fal.config() is set per-call to honor per-user keys.
import { fal } from "@fal-ai/client";
import axios from "axios";
import { logFalRequest } from "../_utils/falLog.js";
import { uploadToStorage } from "../_utils/storage.js";

export type ImageModel = "nano-banana-2" | "nano-banana-2-edit" | "gpt-image-1";

export const IMAGE_MODEL_LABEL: Record<ImageModel, string> = {
  "nano-banana-2": "Nano Banana 2 (fal.ai, text→image)",
  "nano-banana-2-edit": "Nano Banana 2 Edit (fal.ai, image→image)",
  "gpt-image-1": "GPT Image 1 (OpenAI, edit/text)",
};

export const IMAGE_MODEL_COST_CENTS: Record<ImageModel, number> = {
  "nano-banana-2": 4,
  "nano-banana-2-edit": 4,
  "gpt-image-1": 2,
};

/** Strip the background from a generated image via fal's rembg utility so the
 *  PNG carries REAL alpha (nano-banana "transparent background" prompts come
 *  back with a DRAWN checkerboard baked into the pixels instead). FAIL-SAFE:
 *  any error/timeout returns the ORIGINAL url — the caller never breaks, the
 *  image just keeps its baked background. Sub-cent per call. */
async function removeBackground(imageUrl: string, falKey: string): Promise<string> {
  try {
    fal.config({ credentials: falKey });
    const endpoint = "fal-ai/imageutils/rembg";
    const { request_id } = await fal.queue.submit(endpoint, {
      input: { image_url: imageUrl },
    });
    for (let i = 0; i < 30; i++) {
      await new Promise((r) => setTimeout(r, 1000));
      const status: any = await fal.queue.status(endpoint, { requestId: request_id, logs: false });
      if (status.status === "COMPLETED") {
        const result: any = await fal.queue.result(endpoint, { requestId: request_id });
        const url: string | undefined = result?.data?.image?.url ?? result?.image?.url;
        return url || imageUrl;
      }
      if (status.status === "FAILED") return imageUrl;
    }
    return imageUrl; // timed out → keep the original
  } catch {
    return imageUrl;
  }
}

export async function generateImage(opts: {
  prompt: string;
  model?: ImageModel;
  imageUrls?: string[];
  aspectRatio?: string;
  /** Post-process through background removal for REAL alpha (kit designer).
   *  Fail-safe: on any rembg error the original image is used unchanged. */
  transparent?: boolean;
  falKey: string;
  openaiKey?: string;
}): Promise<{ url: string; model: ImageModel; costCents: number; requestId?: string }> {
  const model: ImageModel =
    opts.model ?? (opts.imageUrls?.length ? "nano-banana-2-edit" : "nano-banana-2");

  if (model === "gpt-image-1") {
    return generateWithOpenAI(opts);
  }

  fal.config({ credentials: opts.falKey });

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

  for (let i = 0; i < 120; i++) {
    await new Promise((r) => setTimeout(r, 1000));
    const status: any = await fal.queue.status(endpoint, { requestId: request_id, logs: false });
    if (status.status === "COMPLETED") {
      const result: any = await fal.queue.result(endpoint, { requestId: request_id });
      let url: string | undefined =
        result?.data?.images?.[0]?.url ?? result?.images?.[0]?.url;
      if (!url) throw new Error("fal returned no image URL");
      if (opts.transparent) url = await removeBackground(url, opts.falKey);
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
  openaiKey?: string;
}): Promise<{ url: string; model: ImageModel; costCents: number }> {
  const apiKey = opts.openaiKey ?? process.env.OPENAI_API_KEY;
  if (!apiKey) throw new Error("No OpenAI API key — add yours in Settings (top-nav ⚙).");

  const size = opts.aspectRatio === "9:16" ? "1024x1536" : "1024x1024";
  const body = { model: "gpt-image-1", prompt: opts.prompt, n: 1, size, quality: "auto" };
  const r = await axios.post("https://api.openai.com/v1/images/generations", body, {
    headers: { Authorization: `Bearer ${apiKey}`, "Content-Type": "application/json" },
    timeout: 60000,
  });
  const b64 = r.data?.data?.[0]?.b64_json;
  if (!b64) throw new Error("openai returned no image");
  const dataUrl = `data:image/png;base64,${b64}`;
  return { url: dataUrl, model: "gpt-image-1", costCents: IMAGE_MODEL_COST_CENTS["gpt-image-1"] };
}

/** Download a fal.media (or data:) image, upload to our bucket, return public URL. */
export async function downloadAndStoreImage(
  sourceUrl: string,
  storagePath: string,
  /** Pass "0" when storagePath is STABLE across regenerations: the public URL
   *  does not change on upsert, so without it the browser keeps showing the
   *  previous image. Omitted = unchanged behaviour for timestamped paths. */
  cacheControl?: string,
): Promise<{ storagePath: string; publicUrl: string }> {
  let buffer: Buffer;
  if (sourceUrl.startsWith("data:")) {
    const b64 = sourceUrl.split(",")[1] ?? "";
    buffer = Buffer.from(b64, "base64");
  } else {
    const resp = await axios.get<ArrayBuffer>(sourceUrl, { responseType: "arraybuffer", timeout: 60000 });
    buffer = Buffer.from(resp.data);
  }
  return uploadToStorage(storagePath, buffer, "image/png", cacheControl);
}
