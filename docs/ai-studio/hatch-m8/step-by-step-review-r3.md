# Module 8 step-by-step plan: round-3 review and resolution

Review date: 2026-10-13. Document review only; no Module 8 code, assets, recordings, provider calls or browser tests were made. The concurrent Module 7 playtest was left untouched.

## Verdict

**Ready to build 8.0 at the plan level.** The A2 deletion-lineage rule resolves the offline-derived-card case: stale descendant writes keep provenance but lose personal-text fields, without retaining deleted words for comparison. The A3 retry contract now fixes the last High contradiction. Neither decision certifies an implementation; the named 8.0 fake-provider, storage and release gates remain mandatory.

| Former High issue | Resolution in `step-by-step.md` |
|---|---|
| A2 deleted text reappearing through an offline-derived fact | Server deletion generations and lineage-aware tombstoning, with card, note and reply-span tests in 8.0. |
| A3 an exact retry seeing a changed chat head, or a changed request borrowing an old answer | ⟲R4 binds an idempotency key to one immutable child action and its **pre-call** head. A repeat key is checked against that stored action before reading the chat's current head. Exact repeats replay the saved outcome, even after later chat activity, but carry the original action/turn ids so the client cannot attach an old reply to a new question. Changed action fields return `409`; an in-flight duplicate returns `202`; an atomic reservation prevents duplicate provider calls. |

**Why the R4 choice is better than rejecting an exact retry after newer activity:** the key represents the child's original action. Changing chat state cannot change what that action was. Replaying its saved result is safe when both server and UI bind it to the original action; treating a true retry as a new question is what caused the contradiction. A fresh question must use a fresh key and pass the current-head check.

**8.0 fake-provider tests:** exact retry immediately after success and after a newer chat action; two simultaneous exact retries; changed message, card or expected head on the same key; two different keys racing on one conversation; first-use stale head; pending/unknown outcome; and a key whose text was deleted by a teacher or expired at 30 days. Assert one provider call, charge, turn and evidence record where appropriate, plus response-to-action binding. A deleted or expired action keeps only a non-content marker and cannot replay text or silently reissue the call.

## Other round-3 folds

- **D4 deletion:** The generation/lineage rule and `test-run.results[].span` classification address the reported case. In 8.0, validate lineage and the server-issued generation rather than trusting a claimed client value; the specified stale-write tests should prove the behavior before release.
- **D3:** The nine fake-provider cases now distinguish private input, harmful or distressed input, unsafe output, provider failure, prompt injection and legitimate rule challenges. They are an appropriate 8.0 route contract. Selecting and validating the real moderation service remains due before 8.2.
- **D7 paper work:** Each of L1–L7 now has a concrete solo paper activity; acknowledgement says “I did this on paper.” No step requires a partner or observer.
- **L8:** The paper plan precedes the learner test, and its expectation is saved before Run. The question, slides, recap and quiz distinguish an observation from an inference and identify the result as self-review. This is a defensible **solo design test**, not evidence that another child learned.
- **Recordings:** The plan now distinguishes 35 identifiers from captures, marks R11 and R18 as static fixtures, and defers the 8.2 cost estimate to a manifest.
- **Quiz scan:** I independently counted 64 items, eight per lesson. No correct option is strictly longest; no meaningful stem word appears only in the key; no item contains an em dash. L8 Q8 now refers to evidence explained from the screen, without suggesting an export.

This verdict concerns the written 8.0 contract. It does **not** certify a working route, live-model safety, lesson timing or classroom readiness.
