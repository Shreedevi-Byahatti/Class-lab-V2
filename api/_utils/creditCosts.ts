// What each credit-spending action costs, in credits (1 credit ≈ 1¢ internal).
//
// A COPY of CREDIT_COST in client/src/lib/credits.ts. The api cannot import
// client code (separate package, separate bundle), so the table lives in
// both places, and creditCosts.test.ts fails if the two ever differ: the
// price a child is shown and the price the server charges must be the same
// number.
export const CREDIT_COST = {
  "image-basic": 4,
  "image-premium": 8,
  "video-fast-5s": 6,
  "video-pro-5s": 12,
  "video-fast-10s": 12,
  "video-pro-10s": 24,
  "ai-chat": 1,
  "ai-code": 1,
  "ai-prompt": 0,
  "ai-explain": 0,
  "project-unlock": 5,
} as const;

export type CreditOp = keyof typeof CREDIT_COST;

export const CREDIT_OPS = Object.keys(CREDIT_COST) as [CreditOp, ...CreditOp[]];
