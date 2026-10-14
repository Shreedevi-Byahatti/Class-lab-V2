// Model prices for the buddy's spend estimates and cost booking (batch 8.2).
// USD per 1M tokens, standard tier, read from the vendors' own pages on
// 2026-10-14:
//   https://developers.openai.com/api/docs/models  (gpt-6-luna, gpt-6.1-sol)
//   https://developers.openai.com/api/docs/deprecations
//   https://platform.claude.com/docs/en/about-claude/pricing
// gpt-4.1-mini, gpt-4.1-nano and gpt-4o-mini were marked DEPRECATED by OpenAI
// on 2026-10-14 (shutdown 2027-01-14, replacement gpt-6-luna), so they are not
// candidates. Re-read the pages before any approval that quotes these.
//
// gpt-6-luna and gpt-6.1-sol are REASONING models: reasoning tokens are billed
// as output and count toward max_output_tokens (OpenAI reasoning guide). So the
// output bound below is the true worst case for visible + hidden tokens.
//
// Unit rule (from 8.0's schema): buddy_actions books INTEGER cents, and one
// real turn costs well under a cent. So the per-day CAPS book every turn as
// ceil(cents), which over-counts and never under-counts. The exact cost is
// kept separately in micro-dollars for the cost log.

export type ModelPrice = { inputPerM: number; outputPerM: number; vendor: "openai" | "anthropic"; deprecated?: string };

export const PRICES: Record<string, ModelPrice> = {
  "gpt-6-luna": { inputPerM: 0.1, outputPerM: 0.5, vendor: "openai" },
  "gpt-6.1-sol": { inputPerM: 2, outputPerM: 10, vendor: "openai" },
  "claude-haiku-4-5": { inputPerM: 1, outputPerM: 5, vendor: "anthropic" },
  // kept only so old estimates still price; never selectable for live
  "gpt-4.1-mini": { inputPerM: 0.4, outputPerM: 1.6, vendor: "openai", deprecated: "2026-10-14, shutdown 2027-01-14" },
  "gpt-4o-mini": { inputPerM: 0.15, outputPerM: 0.6, vendor: "openai", deprecated: "2026-10-14, shutdown 2027-01-14" },
};

/** The candidate configurations measured in 8.2 (D1 revised 2026-10-14:
 *  choose from measured results, not price). `effort: "low"` lets the model
 *  reason a little, so it gets a larger bound for its hidden tokens. */
/** `repeats`: how many times each comparison item runs. gpt-6.1-sol costs
 *  about 20x gpt-6-luna per turn, so it is a ONE-repeat reference point (it
 *  must still show a measured case for its price); the luna settings get 3. */
export type Candidate = { id: string; model: string; effort: "none" | "low"; maxOutputTokens: number; repeats: number };
export const CANDIDATES: Candidate[] = [
  { id: "luna-none", model: "gpt-6-luna", effort: "none", maxOutputTokens: 300, repeats: 3 },
  { id: "luna-low", model: "gpt-6-luna", effort: "low", maxOutputTokens: 1200, repeats: 3 },
  { id: "sol-none", model: "gpt-6.1-sol", effort: "none", maxOutputTokens: 300, repeats: 1 },
];

/** OpenAI's moderation endpoint (omni-moderation-latest) is listed as free and
 *  not deprecated (checked 2026-10-14). */
export const MODERATION_MODEL = "omni-moderation-latest";
export const MODERATION_PRICE_PER_CALL_USD = 0;

/** Rough token count before a call (≈ 4 characters per token for English).
 *  Real counts come from the provider's usage at call time. */
export const approxTokens = (chars: number) => Math.ceil(chars / 4);

export function microUsd(model: string, inputTokens: number, outputTokens: number): number {
  const p = PRICES[model];
  if (!p) throw new Error(`no price for model ${model}`);
  return Math.ceil(inputTokens * p.inputPerM + outputTokens * p.outputPerM); // per-1M price × tokens = micro-USD
}

/** What a turn books against the integer-cent caps: always at least 1 cent. */
export const capCents = (micro: number) => Math.max(1, Math.ceil(micro / 10_000));
