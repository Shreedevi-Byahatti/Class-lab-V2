# Hatch Module 8 outline: independent review

Review date: 2026-10-12. This is a review of `outline.md` against the Grades 3–5 implementation kit and current ClassLab code. Module 8 has not been built, played, piloted, or approved for live child use.

## Verdict

The progression is sound: children move from recognising that a language model generates text, through requesting help, giving bounded context, checking claims, setting rules and testing failures, to observing whether a classmate can use their Buddy. Keep the illustrated, paced beat format for this age group. The three recurring Studio *roles* provide a useful rhythm, but their interaction and visual composition should vary with the actual intellectual work; do not copy the same three-screen choreography eight times. The outline is ready to guide a technical prototype after the corrections below. It is **not** a release specification for children yet.

## Corrections required before implementation is signed off

| Priority | Outline point | Correction and why |
| --- | --- | --- |
| High | §2, append-only buddy ledger | Make card versions and event metadata immutable. Do not make raw child prompts and replies an indefinite append-only transcript or sync them to cloud by default. Specify bounded retention, deletion, access controls, redaction/minimisation, and what a teacher can see before storing live conversations. The My Hatch ledger pattern is useful for provenance, but conversational personal data has a different risk profile. |
| High | §3, server route | Keep the dedicated route. Construct authoritative role, template, source packet and history on the server; validate card fields against a schema and treat learner/card/source text as data. Do not accept client-provided assistant history or system instructions. Add persistent per-student/class spend and turn limits, idempotency for retries, and a visible `refused`/`unavailable` state that cannot be mistaken for the Buddy's answer. Existing in-memory hourly limits cannot enforce a class-wide budget across serverless instances. |
| High | §5, Batch 8.1 | An end-to-end `simulation` slice can prove UI, state, provenance and failure handling. It cannot satisfy L1's owned outcome, “one saved, correctly labelled conversation” with a **working learner-built Buddy**, nor be certified as a completed child lesson. Keep those outcomes blocked until a real live route or exact-request recording exists and the assessment is truthful. |
| High | §7, same-device peer mode | Hiding builder controls is insufficient if the builder's token and records remain accessible. Define a scoped guest session or equivalent server-enforced permission boundary, with a clear exit that restores the builder. A peer must not see the builder's private conversation history or alter the card. |
| Medium | §1, “one version per lesson” | Version the card when its content changes, using the fingerprint. L4's Check Log and L5's warning checklist may create evidence without a new card; L6/L7 can create more than one revision. Separate card revisions from checks and test runs. Do not hard-code “v2” in L7's child-facing copy if the actual revision differs. |
| Medium | §4–5, content preflight | Bring one vetted source packet, stable sentence IDs and the exact prepared L1–L3 cases ahead of their lesson build, rather than treating content as a later integration detail. A recording must be tied to the exact displayed request/card/template; a near-matched or edited question cannot play it as its answer. Mark recordings, live output and simulations wherever a child sees them. |
| Medium | §3, “No moderation of any kind exists” | Narrow this to “no app-level input/output moderation was found in the surveyed `api/` and `client/src` paths.” Provider-side behaviour was not established by this repo review. The new route still needs an explicit, tested child-safety policy and age-appropriate refusal path. |
| Medium | §1, capstone | Say plainly that L8 earns an on-screen Buddy Card and observed test; print/share/portfolio publishing is deferred. A family line can describe tested work but must not promise an unavailable export or a week of real use. |

The route recommendation is supported by the current code: `api/_generation/aiAssist.ts` uses a grades 9–12 persona (around line 180), puts client `context.extra` into a system message (around line 178), and forwards recent client history (around line 209). `api/_utils/limits.ts` holds hourly counts in process memory (around lines 30–65), while `api/_utils/aiCharge.ts` charges only a request carrying a credit key (around lines 33–40). `client/src/store.ts` merges selected state slots explicitly (around lines 1878–1911), so the Buddy slot needs an explicit merge. These observations support a new route; they do not establish that the route is safe before it exists.

## Seven decisions, assigned

1. **Provider/model — Suneet.** Choose a provider/model and a staging budget before live certification. A fake-provider interface, ledger and route contract can start without this choice; the current §5 table makes it an unnecessary blocker for Batch 8.0. Do not infer that an available key is approval to spend it.
2. **Live versus recordings — Suneet signs the release mode; curriculum recommendation: live for the learner's owned Buddy, exact-request recordings for prepared teaching cases.** If the first release is recordings-only, change the owned outcome so it does not claim a flexible working Buddy. Never switch modes silently.
3. **Moderation — Suneet selects the service and policy owner; curriculum/risk sets the required behaviour.** Test age-appropriate refusal, crisis/sensitive requests, personal data, prompt injection, output filtering and unavailable-service recovery. A refusal is evidence of a refusal, never a failed answer in the Check Log.
4. **Retention/teacher visibility — Suneet owns the policy.** Recommendation: minimise stored prompt/reply text, apply a short explicit retention limit, provide deletion, and restrict teacher visibility to what is needed to assess the saved task. Keep only immutable identifiers and checks long term if that policy permits.
5. **Credits/spend — Suneet.** Recommendation: lesson turns are free to the child with hard backend per-lesson, class and daily spend limits; the UI can show remaining lesson turns. The existing optional credit-key charge is not a spend-control mechanism.
6. **Free text — joint.** Let a child author a bounded question by L1/L2 with sentence frames and examples, since designing a question is part of the learning. Suneet signs the privacy and live-release risk; curriculum supplies safe prompts, teacher guidance and checks. A fixed prompt picker alone would reduce the Buddy to a demo.
7. **Peer mode — joint.** Suneet chooses the classroom workflow. The technical condition is scoped guest access enforced at the server, with no builder editing/history access; the curriculum condition is a real peer observation or a clearly labelled solo alternative.

## Recommended build order and release gates

1. Approve this corrected product contract, including data retention, peer boundary, response modes and cost ceiling. Final provider selection is needed for live staging, not for a fake-provider skeleton.
2. Build the Buddy card/ledger with content-based revisions, explicit store merge, schema and deletion/retention path. Build the dedicated route against a fake provider and test forged history, source IDs, retry/idempotency, caps, refusal and timeouts.
3. Produce a reviewed source packet and a few exact-request prepared cases; build L1 as a labelled simulation prototype. Its working-Buddy completion stays locked.
4. Certify the live route on staging with Suneet's provider/spend approval, moderation, safety and cost evals. Then play L1 end to end with real learner controls at desktop and landscape tablet, and inspect saved/reloaded evidence.
5. Build L2–L4, then L5–L7, then the L8 peer capstone. Review each batch's quiz misconceptions, source grounding, story art, 45-minute pacing assumptions and on-screen evidence. No classroom timing or learning gain is claimed until a pilot.

The kit's 45-minute maps and quiz keys are a planning basis. Final distractors, feedback, artwork, packets and live responses still need production and evaluation. This review does not authorise paid calls or deployment.
