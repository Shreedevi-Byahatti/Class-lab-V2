// Model prices for the buddy's spend estimates and cost booking (batch 8.2
// preparation). Prices are USD per 1M tokens, standard tier, read from the
// vendors' own pricing pages on 2026-10-14:
//   https://developers.openai.com/api/docs/pricing
//   https://platform.claude.com/docs/en/about-claude/pricing
// They change; re-read the page before any approval that quotes them.
//
// Unit rule (from 8.0's schema): buddy_actions books INTEGER cents, and one
// real turn costs well under a cent. So the per-day CAPS book every turn as
// ceil(cents), which over-counts and never under-counts. The exact cost is
// kept separately in micro-dollars for the cost log.

export type ModelPrice = { inputPerM: number; outputPerM: number; vendor: "openai" | "anthropic" };

export const PRICES: Record<string, ModelPrice> = {
  "gpt-4o-mini": { inputPerM: 0.15, outputPerM: 0.6, vendor: "openai" },
  "gpt-4.1-mini": { inputPerM: 0.4, outputPerM: 1.6, vendor: "openai" },
  "gpt-4.1-nano": { inputPerM: 0.1, outputPerM: 0.4, vendor: "openai" },
  "claude-haiku-4-5": { inputPerM: 1, outputPerM: 5, vendor: "anthropic" },
};

/** OpenAI's moderation endpoint (omni-moderation-latest) is listed as free. */
export const MODERATION_PRICE_PER_CALL_USD = 0;

/** Hard output bound sent with every live request; also the worst case the
 *  reservation books before the call (an unknown outcome is charged this). */
export const MAX_OUTPUT_TOKENS = 250;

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
