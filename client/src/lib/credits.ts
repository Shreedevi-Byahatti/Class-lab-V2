// Credits cost table — 1 credit ≈ $0.04 of real upstream spend, rounded to
// pedagogy-friendly whole numbers. The starter wallet (50) lets a student do
// ~3 image-heavy projects or ~2 with a video, before they need a refresh.
// Pedagogy-supporting AI helpers (prompt assist, explain-error) are FREE so
// students aren't disincentivized from learning.

export const STARTER_CREDITS = 50;

/** Stable keys for everything credit-spending. */
export type CreditOp =
  // Image generation tiers
  | "image-basic"     // nano-banana-2 / nano-banana-pro / nano-banana-edit (~$0.04)
  | "image-premium"   // gpt-image-1 / Flux pro (~$0.08–$0.15)
  // Video generation tiers (5s baseline; 10s = 2×)
  | "video-fast-5s"   // kling-fast / veo3-fast (~$0.25)
  | "video-pro-5s"    // kling-pro / veo3-pro (~$0.50)
  | "video-fast-10s"
  | "video-pro-10s"
  // LLM-backed assists
  | "ai-chat"         // chatbot reply
  | "ai-code"         // ✨ AI code-gen
  | "ai-prompt"       // ✨ AI prompt assist (FREE — encourages good prompts)
  | "ai-explain"      // ✨ AI explain-error (FREE — encourages debugging)
  // Project-level
  | "project-unlock"; // one-time when a student first opens a new project

export const CREDIT_COST: Record<CreditOp, number> = {
  "image-basic":   1,
  "image-premium": 3,
  "video-fast-5s":  6,
  "video-pro-5s":  12,
  "video-fast-10s": 12,
  "video-pro-10s": 24,
  "ai-chat":  1,
  "ai-code":  1,
  "ai-prompt":  0,
  "ai-explain": 0,
  "project-unlock": 5,
};

/** Friendly label for toasts + tooltips. */
export const CREDIT_LABEL: Record<CreditOp, string> = {
  "image-basic":   "Image",
  "image-premium": "Premium image",
  "video-fast-5s":  "Video (fast, 5s)",
  "video-pro-5s":   "Video (pro, 5s)",
  "video-fast-10s": "Video (fast, 10s)",
  "video-pro-10s":  "Video (pro, 10s)",
  "ai-chat":    "AI chat",
  "ai-code":    "AI code-gen",
  "ai-prompt":  "AI prompt assist",
  "ai-explain": "AI error explain",
  "project-unlock": "Project unlocked",
};

/** Choose the right credit-op for an image generation, based on model id. */
export function imageOpFor(model: string | undefined): CreditOp {
  if (!model) return "image-basic";
  if (/gpt-image|flux-pro|flux-1\.1-pro/i.test(model)) return "image-premium";
  return "image-basic";
}

/** Choose the right credit-op for a video generation. */
export function videoOpFor(model: string | undefined, durationSec: number): CreditOp {
  const isPro = !!model && /(pro|2-master|v3$|v3\.1$)/i.test(model);
  const is10s = durationSec >= 10;
  if (is10s) return isPro ? "video-pro-10s" : "video-fast-10s";
  return isPro ? "video-pro-5s" : "video-fast-5s";
}
