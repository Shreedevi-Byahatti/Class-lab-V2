# Module 8 step-by-step plan: round-3 review

Review date: 2026-10-13. Document review only; no Module 8 code, assets, recordings, provider calls or browser tests were made. The concurrent Module 7 playtest was left untouched.

## Verdict

**Not yet ready to build 8.0. One High contract issue remains.** The deletion-lineage rule now resolves the offline-derived-card case from round 2: the server keeps the later fact's provenance, tombstones its personal-text fields when its stale lineage reaches a deleted source, and does not retain deleted words merely to compare them. The named card, note and reply-span tests belong in 8.0. The request-bound retry rule fixes changed-question/card reuse, but its treatment of chat history makes an *exact* retry after a successful call ambiguous or contradictory. The route contract needs the small clarification and tests below before implementation.

| Severity | Section | Change required |
|---|---|---|
| **High — blocks 8.0** | A3 `POST /api/play/buddy/turn`, idempotency; Part D 8.0 tests | The stored request digest includes the server's **history head**. Suppose the first request uses key K and head H0. On success, its own user/reply turns move the head to H2. A byte-for-byte retry of K now sees H2, so recomputing the listed digest would produce a different value and return 409, although A3 promises to return the original result for an exact repeat. Conversely, skipping the digest check for an existing key could return that result for a changed question. Specify how the server binds K to the **pre-call** head and recognizes its **own resulting** head, while rejecting a genuinely newer intervening action. For example, atomically reserve `(owner, K)` with the authoritative request fields and pre-call head, record the resulting head, and compare a retry against that stored action rather than digesting the current head as if it were a new request. Add tests for (1) exact retry after success returns the original result once, (2) same key with changed message/card returns 409, (3) same key after another action changes history returns 409, and (4) two simultaneous exact retries cause only one provider call, charge, turn and evidence record. |

### Exact replacement contract for A3

The client sends `{idempotencyKey, conversationId | new, cardVersionId, expectedHistoryHead, message}`. `expectedHistoryHead` is the opaque turn id last issued by the server for this conversation (or an empty sentinel for a new conversation); it is not client-supplied chat history. On a **new** `(owner, idempotencyKey)`, the server verifies that head against its authoritative conversation, then atomically reserves the key and a digest of the immutable request: message, authoritative card/packet/template versions, conversation id and the verified **pre-call** head. One reservation owns the provider call. On success, it stores the response and the **resulting** head with that reservation.

On a **repeat** key, look up the reservation **before** using the conversation's now-current head to construct a new request. Compare the incoming immutable fields and `expectedHistoryHead` with the stored original request. A changed field returns `409` without a call, charge, turn or evidence. An exact repeat while the first call is in flight joins that call; after completion it returns the stored result if the current head is the action's own resulting head. If a different action has advanced the conversation, return `409 superseded` and never attach the old reply to the newer action. A first-time request with a stale `expectedHistoryHead` also returns `409`. Reservations must be atomic so simultaneous retries cannot each call the provider.

**8.0 fake-provider tests:** exact retry immediately after success; exact simultaneous retries; changed message; changed card; stale or changed expected head; and exact retry after a *different* completed action. Assert provider invocation count, charge count, turn count, response binding and evidence count for each. This resolves the apparent H0-to-H2 contradiction without letting a changed question borrow the old answer.

## Other round-3 folds

- **D4 deletion:** The generation/lineage rule and `test-run.results[].span` classification address the reported case. In 8.0, validate lineage and the server-issued generation rather than trusting a claimed client value; the specified stale-write tests should prove the behavior before release.
- **D3:** The nine fake-provider cases now distinguish private input, harmful or distressed input, unsafe output, provider failure, prompt injection and legitimate rule challenges. They are an appropriate 8.0 route contract. Selecting and validating the real moderation service remains due before 8.2.
- **D7 paper work:** Each of L1–L7 now has a concrete solo paper activity; acknowledgement says “I did this on paper.” No step requires a partner or observer.
- **L8:** The paper plan precedes the learner test, and its expectation is saved before Run. The question, slides, recap and quiz distinguish an observation from an inference and identify the result as self-review. This is a defensible **solo design test**, not evidence that another child learned.
- **Recordings:** The plan now distinguishes 35 identifiers from captures, marks R11 and R18 as static fixtures, and defers the 8.2 cost estimate to a manifest.
- **Quiz scan:** I independently counted 64 items, eight per lesson. No correct option is strictly longest; no meaningful stem word appears only in the key; no item contains an em dash. L8 Q8 now refers to evidence explained from the screen, without suggesting an export.

This verdict concerns the written 8.0 contract. It does **not** certify a working route, live-model safety, lesson timing or classroom readiness.
