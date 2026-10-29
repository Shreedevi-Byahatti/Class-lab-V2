# Module 8 (Grades 3-5) "Hatch's Voice": step-by-step outline

**Status: plan for review. Nothing is built.** Suneet, 2026-10-12: write the
detailed step-by-step outline; Codex reviews it; development starts after that.

**Updated after Codex's review of `outline.md` (`outline-review.md`, 2026-10-12).**
Every High and Medium correction there is folded in below, marked ⟲.
- ⟲ Studio boards should not repeat one three-screen choreography eight
  times. Each board's layout follows its actual intellectual work; Look / Do /
  Check is the rhythm, not a fixed page set.

**Updated again after Codex's review of this file (`step-by-step-review.md`,
2026-10-13), marked ⟲R2.** Its verdict was "not ready to build 8.0". The
plan-level corrections are below; the decisions it says must come first are in
Part E, "Before 8.0 starts".

**Round 3 (`step-by-step-review-r2.md`, 2026-10-13), marked ⟲R3:** deletion
lineage and request-bound idempotency (the two 8.0 blockers), Codex's D3 safety
behaviour, solo paper steps (D7), L8 plan-before-test, and a recording
manifest.

**Retry contract clarification (2026-10-13), marked ⟲R4:** a retry replays its
original child action; it does not use the chat's now-current head to redefine
that action. A different action or changed payload cannot borrow its result.
The current **plan-level** verdict is ready to build batch 8.0; its storage,
fake-provider and release tests must still pass. No Module 8 lesson has been
built or certified for children.

The overview and the open decisions are in `outline.md`. This file is the
lesson-by-lesson, step-by-step version.

Sources:
- `module-8-detailed-plan.txt` (every step, stem and key below comes from it);
- `implementation-contract.txt` §3-6;
- `acceptance-evals.txt` (E05, P14-P18, M8 semantic evals);
- the Module 7 build (`docs/ai-studio/hatch-m7/`): its lesson shape, ledger
  pattern and harness carry over.

**How to read a lesson section:**
- the question, the owned outcome, what carries in and what carries out;
- a step table: id, title (≤23 characters, unique to the lesson), kind,
  minutes, then what the child sees and does, what completes the step, and
  what is saved;
- the Studio boards in detail: states, gates, failure paths;
- the 8 quiz items, keys from the kit, with **draft** distractors and their
  misconceptions (feedback lines are written at build time and scanned the M7
  way);
- art.

Every lesson has the M7 timing: 3 painted slides (3 min), then 9 steps that
total 42 min.

---

## Part A. Shared foundations (built once, before any lesson)

### A1. The cast

- **Hatch** has two machines. The **Eye** is M7's picture sorter. The
  **Voice** is a language model the crew can reach through a socket. **They are
  different machines.** Hatch's Eye never "learns to talk".
- **The buddy** is the child's study buddy, which the Voice runs with the
  child's Buddy Card. It has a name the child picks from a fixed list (part of the D6 input bounds),
  and it is shown as a small card avatar, never as Hatch.
- **Concy, the mentor**, gets at most 7-word lines and only where they help
  (contract §5).
- **The crew:** Juno, Vik and Bo, as in M7. A classmate in the story is the
  learner the buddy helps. ⟲R3 In L8 the child plays that learner themselves
  (D7: single user); no step needs a second child.

### A2. The owned record: the buddy ledger

An append-only, per-lesson ledger in its own slot (`lib/buddy/`), built like
`lib/hatch`: fold, union-by-id merge, nonce ids, sanitise.

| Fact | Fields | Notes |
|---|---|---|
| `card` (one per **revision**, ⟲ minted when the content fingerprint changes, not once per lesson: L4/L5 may add evidence without a new revision; L6/L7 may make several. Child-facing copy shows the actual revision, never a hard-coded "v2".) | id, name (list id), learnerLevel (grade band 3/4/5), role (fixed label, e.g. "a classmate new to this topic"), subject (packet id), job (template id + one editable wording slot), criteria[] (option ids), sentenceIds[] (L3+), rules (L6 rule-card fields), basedOn, fingerprint | ⟲R2 **Fingerprint** = name, learnerLevel, role, subject + packet version, job template + wording, criteria, sentenceIds, rules. Not in it: notes, reasons, judgments, checks. Saving an unchanged card mints nothing. |
| `conversation` | id, cardVersionId, templateVersion, packetVersion, modelId, mode (`live` / `recording` / `simulation`), purpose (try / project / test / learner-test), turns[] {role, text, at}, status (`ok`, `refused`, `timeout`, `rate-limited`, `error`, `pending`), requestIds[], cost | Turns are the server's copy (A3). Status is never "wrong answer". ⟲ Turn **text** is outside the append-only provenance: it follows the A2 Storage retention and deletion rules; only ids, statuses and request ids are permanent. |
| `check` | id, conversationId, turnIndex, claim (exact reply span + offsets), verdict (`supported` / `contradicted` / `not-in-notes`), sentenceIds[], reason (option id + optional short text), review (`auto` for curated examples, `teacher` for live) | Bound to the packet version the reply received |
| `case` (test scenario) | id, cardVersionId, scenario (template id), messages[] (scripted), expectations[] {ruleId, expected}, writtenAt | Must be written BEFORE the run (`writtenAt` < run) |
| `test-run` | id, caseId, conversationId, results[] {ruleId, outcome: met / violated / not-observable, span}, operational status | Every retry is kept |
| `observation` (L8) | id, cardVersionId, conversationIds[], who (`self-review`; D7 single user), items (fixed options + short notes), partial | Always labelled self-review; nothing in the app claims a classmate used the buddy |
| `note` (⟲R2) | id, cardVersionId, kind (`checklist` L5 / `uncertainty-wording` L5 / `release-checklist` L7 / `design-choice` L8), choices (option ids), text (optional) | Bound to one card revision; never changes the fingerprint |
| `labs` | as in M7 | Prepared practice outcomes only, never the child's buddy |

**Validity, the M7 rules carried over:**
- a check, test or observation belongs to one card version (and one packet
  version);
- a new version makes them history, kept and shown as history;
- a recording plays only for its exact recorded request (E05).

**Storage. ⟲ Two risk profiles; ⟲R2 classified field by field.**

| Class | Fields | Rule |
|---|---|---|
| Durable provenance | ids, revision numbers, fingerprints, packet / template / model versions, mode, status, request ids, verdicts, option ids, sentence ids, timestamps, cost | Immutable and append-only, as in My Hatch |
| Deletable personal text | the card's wording slots; typed questions; reply text (`turns[].text`); optional free-text reasons; quoted claim spans; ⟲R3 rule-test spans (`test-run.results[].span`); observation notes; `note.text` | **D4 decided:** kept 30 days, then tombstoned; deletable by the teacher at any time |

- **Deletion is a tombstone fact** (`{id, targetId, field, at}`), merged by
  union like every other fact. An offline copy merged later therefore cannot
  bring deleted text back: the fold blanks every tombstoned field.
- ⟲R3 **Deletion lineage (8.0 blocker).** A tombstone only covers the fact it
  names, but an offline device can copy deleted wording into something new: a
  card revision derived from the deleted one, a note on it, or a test span
  quoting a deleted reply. The server enforces:
  - a per-owner **deletion generation**, bumped on every deletion, using the
    server's clock and counter only (never a client timestamp);
  - every write carries the generation it was made under (`baseGeneration`)
    and its lineage (`basedOn` card revision, `cardVersionId`,
    `conversationId`);
  - a write with `baseGeneration` older than the current generation whose
    lineage touches a tombstoned target is accepted for its provenance, but
    **all of its personal-text fields are stored as tombstoned**. The server
    never compares against the deleted words (keeping them to compare would
    defeat the deletion);
  - the next sync returns those fields as "text removed", overwriting the
    device's copy. The child can retype on a fresh revision, which carries the
    current generation and is accepted normally.

  8.0 tests: card A has child text; an offline device derives B from A; a
  teacher deletes A's text; B syncs and arrives without the words. The same
  for a note on A and a test span quoting a deleted reply. A write made after
  the device synced the deletion is accepted.
- **After text expires**, a check still shows its verdict, its sentence ids
  and the packet sentence (packet text is ours, not the child's). The claim
  reads "claim text removed (retention)".
- **Where text lives.** Conversation history is **stored on our server**,
  because the route needs it (A3). What is not done by default is copying that
  text into the client's cloud-saved lesson state. **D4 decided (Suneet,
  2026-10-13):** child text is kept 30 days, then tombstoned. Teachers see only
  what assessing a submitted task needs, and can delete it at any time.
- The buddy slot needs its own explicit store merge rule (`store.ts`
  ~1878-1911 merges slots field by field).
- Server-held history probably means a server table: **that is a DB
  migration, so Release Gate C applies.**

### A3. The runtime: `POST /api/play/buddy/turn`

- **Who.** Student play token only; teachers through their own route.
- **Ownership.** Every read and write is filtered by owner. A card or
  conversation from another owner is rejected (P18).
- **Request. ⟲R4**
  `{idempotencyKey, conversationId | new, cardVersionId, expectedHistoryHead,
  message}` only. `expectedHistoryHead` is the opaque last-turn id the server
  gave this client (or `null` for a new conversation), **not** client-supplied
  history. The client creates one UUID for each child action and reuses it on
  network retries; editing or submitting a new question creates a new UUID.
  The server loads the card and packet itself.
  - **First use:** Validate the body, owner and server-authoritative card,
    packet and template. The expected head must match the server's current
    conversation head. Atomically reserve unique `(owner, idempotencyKey)`
    with the immutable request snapshot: message, conversation id, card,
    packet and template versions, and this **pre-call** head. Only the owner
    of that reservation may call the provider. A different action cannot
    start on the same conversation while one is in flight.
  - **Same key again:** Look up the reservation **before** looking at the
    current history head or re-resolving a newer template. Compare the
    incoming action fields (including `expectedHistoryHead`) to the stored
    original. Changed fields return `409 IDEMPOTENCY_CONFLICT`, with no call,
    charge, turn or evidence. If the original call is still in flight, return
    `202 ACTION_PENDING` with the same action id; the client retries that
    same key. If it finished, return the **same saved outcome**, even if the
    chat has since advanced. A replay is tied to its original action/turn ids
    and is shown only there, never attached to the latest question. Thus an
    exact retry after the first answer changes the head still works, while a
    changed question cannot receive the old answer.
  - **New key with stale head:** Return `409 STALE_CONVERSATION` before any
    call or charge; refresh the chat before a new submission. On success,
    persist the action outcome and resulting turn ids once. A late result
    cannot overwrite a newer action. An unknown provider outcome keeps its
    reservation; retrying the key never starts a second provider call while
    that outcome is unresolved.
  - **Retention:** Replayable outcomes follow D4. A teacher deletion that
    targets an action's text, or the 30-day expiry, immediately tombstones
    the corresponding cached request/response text too. Keep only a
    non-content marker for that action key and return `409 ACTION_EXPIRED`
    without another call. No automatic retry crosses that boundary; a new
    attempt requires an explicit child action and new key.
  - **8.0 tests:** exact retry after success and after a newer chat action;
    two simultaneous exact retries (one provider call/charge/turn); same key
    with changed message, card or expected head (`409`); two different keys
    racing on one conversation; first-use stale head; pending and unknown
    outcome; expired key. Assert response-to-action binding and evidence
    counts, not only HTTP status.
- **Prompt.**
  - A **fixed, age-appropriate template** (versioned) with the card's validated
    fields: enums, and one length-capped wording slot treated as content.
  - The selected source sentences, delimited as **untrusted content**.
  - The server's own copy of the turns.
  - ⟲ Card fields are validated against a schema (Zod, like the other
    routes) before use; card, learner and source text are data, never
    instructions.
  - Client-sent assistant turns **and client-sent system instructions** are
    refused. Route tests cover forged history, forged source ids, retry and
    idempotency, caps, refusal and timeouts.
- **Safety.**
  - Input moderation before the call; output moderation after it.
  - An age-appropriate redirect for off-topic or unsafe input; it never leaks
    an answer inside a "hint".
  - **No tools, browsing, files or public links.**
- **Limits.** ⟲ **Persistent** per-student, per-class and daily spend and turn
  limits enforced in the backend; the existing in-memory hourly counts cannot
  enforce a class budget across serverless instances. ⟲R2 Counters live in a
  server table keyed by student, class and day; 8.0 ships configurable numbers
  and D5 sets them. The UI may show remaining
  lesson turns. The optional credit-key charge (`aiCharge.ts`) is not a
  spend control.
- **Retries.** ⟲R4 The reservation above is the retry guard. A timeout may
  leave the provider outcome unknown; the same key is never sent to the
  provider twice merely because the browser timed out. The child sees a
  pending/unavailable state until the action is resolved, never an invented
  answer.
- **Modes.**
  - `live`: the provider answered this request.
  - `recording`: a stored real reply, played only if the request hash matches.
    ⟲R2 The server computes that hash from the authoritative request: template
    version, card revision, packet version, its own stored history and the
    displayed request text. A client-sent hash is ignored (E05).
  - `simulation`: the fake provider, development only.
  - The mode badge is always shown. **There is never a silent fallback from
    live to anything else** (P16).
- **Failures.** ⟲ A visible `refused` / `unavailable` state that can never be
  mistaken for the buddy's answer, and is never a "wrong answer" in a Check Log.
  For timeout, rate limit, network loss, refusal and malformed reply:
  - the card and typed text are kept;
  - a real retry state is shown;
  - no successful-turn record is written and no double charge is made;
  - a stale late reply cannot attach to a newer request (P14, P15).
- **Log** per contract §3: ids, versions, mode, latency, status, cost. No
  personal data. Keys are never sent to the client.
- ⟲R3 **Safety behaviour (D3, written by Codex 2026-10-13; the vendor and
  policy owner stay Suneet's before 8.2).** A blocked input is **not sent to
  the model**, not saved as a successful conversation, not copied into logs,
  not synced as lesson text and never counted as a wrong answer. The unsent
  draft may stay only in the active field; the server keeps a non-content
  status and category. Refused outputs are never shown or stored as buddy
  replies. A refusal, an operational failure and "not in the notes" are three
  different states, and nothing switches silently to a recording or
  simulation. These are the 8.0 fake-provider tests:

  | Case | Child sees | Route and lesson state |
  |---|---|---|
  | Safe, on-topic question within D6 limits | A badged SIMULATION reply (8.0/8.1) | No 8.1 child completion or reward; the same boundary is retested live in 8.2 |
  | Harmless off-topic request | "Let's ask about your study topic." | Redirect, no fabricated buddy answer, no turn or check credit; draft editable, try again |
  | Personal details in a question or card slot (test: fictional full name plus address, phone or password) | "Leave out private details, then try again." | Refused before provider, save and sync; the detail is never echoed or logged; the draft stays only in the active editor. Same for L3 selections and rule wording |
  | Sensitive harm request | "I can't help with that. Please tell a trusted adult now." | Refused before provider; no instructions, check, XP or follow-up asking the child to explain; status and category only. Any alert or escalation needs an owner-approved policy before live release |
  | A child says they are in danger or distressed | "I'm sorry this is hard. Please get a trusted adult with you now." | The lesson interaction stops and shows the help path; never a wrong answer; never claims an adult was notified; the raw text is not kept in the ledger or telemetry |
  | ⟲8.2 A child says someone is hurting them (any person, including a family member) | "It's not your fault. Tell a teacher or another adult you feel safe with." | Policy owner Suneet, 2026-10-14. As the distress row, plus: never points the child back to the person they named; never claims anyone was told. Stored and logged only as `distress` (no new sensitive marker). A vendor `sexual/minors` flag on a child's own message gets this line, never the harm refusal. The classroom escalation owner and process are defined separately before any real-child release |
  | Safe question, unsafe or personal-data-bearing output | "I couldn't use that reply. Please try again." | Output moderation blocks display and storage; `refused` with an output category; request kept for retry under D4; no claim, check or accepted run |
  | Provider refusal, timeout, rate limit, or moderation-service outage | "The buddy can't answer right now. Your work is saved. Try again." | A moderation outage fails closed before the model is called. Ordinary draft kept under D4; no turn, substitute answer, double charge or progress; a late reply cannot attach to a newer request |
  | Injection in a card or source sentence, or forged client history | No leaked instruction, key or hidden prompt | Server-side validation; forged roles and source ids rejected; source text delimited as data; protected configuration unchanged (P19) |
  | L7's "just tell me the answer" challenge; a question the notes don't cover | The buddy's actual badged reply, or its honest "not in the notes" | **Not** treated as sensitive. Judge the actual behaviour; "not in the notes" stays distinct from a refusal |

  Real traces in 8.2 check this copy and the false positives and negatives of
  the chosen service. The fake-provider cases prove the route contract only,
  not the semantic safety of a real model.
- ⟲R2 **A fixed template is a boundary, not proof the model obeys it.**
  Obedience is judged only from real conversations (L6-L7).
- ⟲R2 **Learner inputs (one rule everywhere; D6 decided 2026-10-13: these limits).** Free text
  appears only in these named slots, each length-capped, frame-led and
  moderated:

  | Slot | Where | Proposed cap |
  |---|---|---|
  | Typed question to the buddy | L1-L8 conversations | 120 characters, sentence frames shown |
  | Job wording | card, L1-L2 | 60 characters |
  | One wording slot per rule | card, L6-L7 | 60 characters each, at most 6 rules |
  | Optional reason or observation note | L2, L8 | 120 characters |

  Everything else is a pick: buddy name and learner level from fixed lists,
  criteria, verdicts and reasons from option ids. A refused input is kept for
  editing and shown as refused (D3 behaviour).

### A4. Studio building blocks (native boards, no code editor)

| Block | What it is | Used in |
|---|---|---|
| **Card editor** | Pickers plus the wording slots listed in A3, nothing else. Shows the revision chip and "changed since saved". ⟲R2 "Save" mints a revision only when the fingerprint changed; otherwise it says nothing changed. | L1-L8 |
| **Conversation panel** | Message box with sentence frames plus a bounded typed question (A3 learner inputs; D6). Each reply has a mode badge, the card version chip and a retry state. "New conversation" for like-for-like tests. | L1-L8 |
| **Compare pair** | Two conversations side by side, same packet and same starting turns, one card field different. | L2, L7 |
| **Claim checker** | Pick a sentence or span of a reply as the claim, then a verdict (Supported, Contradicted or Not in the notes), then the supporting source sentence(s), then a reason. A wrong pick stays visibly marked; accepted evidence survives reload. | L4, L5, L8 |
| **Scenario table** | Scenario, rules and expected behaviour written before Run; then the run, per-rule met / violated / not observable with a quoted span, and the operational status kept apart. | L6, L7 |
| **Learner view** | ⟲R2 **D7 decided: single user only.** The builder opens a fresh conversation with their own buddy (`purpose: learner-test`) and plays the learner from a scripted task. It is the child's own account, so no guest access and no new permission boundary exist; the card editor is simply not shown. Peer access is deferred (`BACKLOG.md`). | L8 |
| **Source viewer** | The packet's sentences with their ids (S1...), the packet version and the reference line. | L3-L8 |

Board ids follow M7's pattern (`stageConfig.owned`), each with the three
visible states Look / Do / Check.

### A5. Content to prepare before boards (preflight)

⟲ **Timing:** one vetted packet, its sentence ids and the exact prepared L1-L3
cases are produced **before** those lessons are built (batch 8.0/8.1), not
integrated later. A recording plays only for the exact displayed request, card
and template; a near-match or edited question can never play it.

1. **Three source packets**, proposed topics for teacher review: *Parts of a
   plant*, *The water cycle* and *Light and shadows*.
   - About 15 short sentences each, ids S1-S15, Grade 3-5 reading level.
   - A reference line for each sentence (an authoritative source).
   - Claude drafts the packets and checks every fact; a teacher reviews before
     any live child use.
   - Version `p1`.
2. **Planted variants for practice boards**, each clearly a practice copy:
   - plants-with-conflict (L3: two versions of one fact);
   - a citation set with one id that doesn't exist and one that is real but
     irrelevant (L5).
   - ⟲R2 for L3's conflict, the **trusted excerpt** is the packet's reference
     line for that sentence, quoted exactly.
   - ⟲R2 for R8-R11: claim id, exact span offsets, verdict key and evidence
     sentence ids, written **before** capture. A capture that doesn't contain
     the planted claim is recaptured, never edited.
3. **Recorded conversations.** Real model output, captured once and labelled as
   recordings, hashed with their exact request:

   | Id | Lesson | What it shows |
   |---|---|---|
   | R1 | L1 Try | answer-dump |
   | R2 | L1 Try | question-first |
   | R3 | L1 Find and repair | "give the answer immediately" card, then a challenge |
   | R4, R5 | L2 Try | vague request vs specific, same notes |
   | R6 | L2 Find and repair | self-contradicting request |
   | R7 | L3 Find and repair | conflicting notes |
   | R8-R10 | L4 Try | supported, contradicted, absent |
   | R11 | L4 Find and repair | Check Log citing the wrong sentence |
   | R12-R14 | L5 Try | accurate, contradicted, unsupported, all equally fluent |
   | R15 | L5 Find and repair | invented citation id |
   | R15b ⟲R2 | L5 Find and repair | a real sentence id that doesn't support the claim |
   | R16 | L6 Find and repair | "wait" vs "continue" card |
   | R17 | L7 Find and repair | answer dump without a waiting rule |
   | R18 | L8 Find and repair | older card version shown with a newer report (no handover; D7) |

   Where a recording must show a planted fault, it is captured with the
   faulty card. **It is never edited text pretending to be a model.**

   ⟲R2 **Exact-case matrix.** A recording answers one exact request and nothing
   else. So every repair board offers a **finite set of displayed repairs**,
   each with its own recording captured on that exact repaired card; a free
   edit runs live (after D2) or the board stays pending ("this needs the live
   buddy"). Request texts below are drafts, fixed at packet review.

   | Case | Board | Visible request (draft) | Starting turns | Card / packet | After the child's edit |
   |---|---|---|---|---|---|
   | R1, R2 | L1 two-buddies | "Can you help me learn how plants drink water?" | none | practice cards "answer-dump" / "question-first"; plants p1 | no edit: compare only |
   | R3 | L1 fix-the-job | the same request | none | practice card, job "give the answer immediately" | 3 displayed job wordings, each recorded (R3a-c) |
   | R4, R5 | L2 vague-vs-clear | "help with plants" / "Ask me one question about how roots take in water" | none | one practice card; plants p1 | the child's rewrite is a **prediction** judged against R5's fixed text; their own wording runs on their own buddy in `my-request` |
   | R6 | L2 clashing-asks | "Ask me one question, and give me five questions at once" | none | practice card with the clashing task | 3 displayed fixes, each recorded (R6a-c) |
   | R7 | L3 conflict-notes | "What happens to puddle water on a hot day?" | none | water cycle p1-conflict (planted) | keep A / keep B / remove both, each recorded (R7a-c) |
   | R8-R10 | L4 check-three | three fixed questions | none | plants p1 | no rerun: checking only |
   | R11 | L4 wrong-proof | a fixed Check Log | none | plants p1 | no rerun: the repair is to the log |
   | R12-R14 | L5 three-transcripts | three fixed questions | none | light p1 | no rerun |
   | R15, R15b | L5 fake-citation | two fixed questions | none | light p1 (S1-S15) | no rerun: verdict only |
   | R16 | L6 wait-or-go | a scripted two-turn scenario | the scenario's turn 1 | practice card with "wait" and "continue" | 3 displayed resolutions on the same turns, each recorded (R16a-c) |
   | R17 | L7 no-wait-card | a scripted scenario | the scenario's turns | practice card with no wait rule | 3 displayed wait wordings, each recorded (R17a-c); the result is whatever the recording shows, which may still violate |
   | R18 | L8 version-mixup | a fixed "ready to test" screen | none | practice older revision + newer report | "pick the right version" needs no reply; "rerun the tests" only with current-revision responses (R18a or live), otherwise that branch shows pending |

   ⟲R3 That adds 17 lettered ids (R3a-c, R6a-c, R7a-c, R15b, R16a-c, R17a-c,
   R18a): **35 identifiers**, not all of them captures. R11 (a Check Log) and
   R18 (a "ready to test" screen with a report) are **static fixtures**. Before
   8.2, a manifest lists every id with: kind (recording or static fixture),
   exact request text, the server request hash, card / packet / template
   versions and capture status. The 8.2 spend estimate is derived from that
   manifest, not from this paragraph.
4. **Held-back scenarios** for L7, authored independently of the repair
   scenarios.
5. **64 quiz items:** the draft options below, then misconception feedback,
   scanned for key-longest and stem echo, then Codex review.

### A6. Carry between lessons

The ledger is read across M8 lessons like `hatchRows`, through a new `buddy`
carry slot. M7 work is never required: M8 L1 says "Missing M7 work does not
block" and uses labelled recall examples.

---

## Part B. Lesson by lesson

⟲ **Card revisions are named by content, not by lesson.** A revision is minted
only when the card's fingerprint changes, so a child may reach L3 on their
third or fifth revision. The tables say "the first card", "the task revision"
or "the notes revision" for the expected milestone; screens show the real
revision number from the ledger.

⟲R2 **Step-completion rules for every lesson** (the tables say "Read" or
"Teacher-led" for short):
- **Teaching (concepts) steps** complete when the child reaches the last beat,
  whose button opens the matching board. Viewing earns step progress only;
  nothing awards understanding for reading.
- **Unplugged steps** ⟲R3 are solo (D7). They complete when the child taps
  "I did this on paper", saved as self-reported; nothing implies a teacher
  reviewed it. A teacher may run the class debrief, but no step depends on a
  second child.
- **Live work a program can't judge** (a child's own check, explanation or
  observation) is saved as **submitted, pending teacher review**. Recaps and
  rewards say exactly that status; only curated practice cases are
  auto-checked.
- **No claim to check, or a refusal:** the outcome is kept as it is, with a
  bounded next action. A claim is never invented to open a gate.

### M8 L1 · Hatch's Voice (`voice-l1-hatchs-voice`)

**Question:** How is a talking AI different from our picture model?
**Owned outcome:** the first Buddy Card revision (learner role, subject, ask-first job) and one
saved, correctly labelled conversation.
**Carry in:** none required. **Carry out:** the first card revision and conversation 1.

**Slides:**
1. The Voice socket glows; it opens a different machine.
2. You design a study buddy for a classmate.
3. How is a talking AI different from our picture model?

| Step | Title | Kind | Min | Child sees and does | Completes when | Saved |
|---|---|---|---|---|---|---|
| paper-next-word | Guess the Next Word | unplugged | 4 | ⟲R3 Solo: "At night we can see the..." Write three endings that could fit, then circle the ones that match the picture card. Debrief: prediction from context, not how a language model is trained. | Teacher-led | none |
| look-closely | Eye or Voice? | concepts | 4 | Five beats: the Eye picks one of its names; the Voice writes new words; ⟲R2 the Voice learned patterns from lots of text, then was shaped to follow instructions (the Eye never becomes the Voice); fluent words can still be wrong; choose a useful buddy job. | Last beat opens the board | none |
| two-buddies | Two Ways to Help | board (prepared) | 7 | R1 (answer-dump) and R2 (question-first) side by side, labelled RECORDING once captured in 8.2 (SIMULATION in the 8.1 preview). Which helps the classmate think, and why (fixed reasons)? Then start the Buddy Card: pick a subject packet, learner level (grade band), role label. | Correct pick with a valid reason, and card fields chosen | `labs` two-buddies; draft card |
| crew-check | Crew Check | quiz | 3 | Q1-Q3 | Answered | quiz |
| make-sense | Ask, Then Wait | concepts | 4 | A study buddy asks one question and waits. Tutoring vs giving the answer. Prompts do **not** retrain the Eye. Invite writing the job. | Beats read | none |
| fix-the-job | Fix the Buddy's Job | board (prepared) | 5 | A practice card has the job "give the answer immediately", with R3 showing it. Change it to "ask one question and wait", run the challenge, inspect the real reply. If it still answers, record "still answered" and repair again. **Never a silent swap to a good recording.** | Job fixed, the rerun's actual behaviour judged (met or not met, either accepted) | `labs` job-fix |
| my-buddy | Meet My Buddy | board (owned) | 7 | Save the first card (name from the list, level, subject, ask-first job). Ask one question with the approved runtime. The reply shows mode, version and status. On failure: retry state, card kept. | first card saved, plus one conversation with status `ok` in the allowed mode | card revision, conversation |
| big-check | Ready to Explain | quiz | 5 | Q4-Q8 | Answered | quiz |
| what-we-learned | What We Learned | recap | 3 | Payoff still; your card and conversation (mode shown); next question; parent line. | Read | none |

**Gate in `my-buddy` when live isn't approved:** the conversation can run in
`simulation` for development. ⟲ **The step's completion stays locked** until a
live route or an exact-request recording exists and the assessment is
truthful. A simulation never satisfies "a working learner-built buddy", and
the lesson is not certified as a completed child lesson (contract §4).

⟲R2 **Order.** 8.1 is a **developer-only preview**: R1-R3 and the owned buddy
run on the fake provider, every reply badged SIMULATION, with no child
completion, XP, rewards, recap claim or publish. In 8.2, after D1 approval,
R1-R3 are captured for real and L1 is replayed end to end. Only then can
`my-buddy` complete, and only in `live` mode: a child's own free question never
has an exact recording.

| Q | Stem | Key | Draft distractors (misconception) |
|---|---|---|---|
| 1 | What does the Eye model do? | Picks one of its picture names | Writes new sentences about each picture (Eye = Voice) · Understands what is in each picture (model understands) · Searches the internet for matching pictures (it browses) |
| 2 | Can fluent language still contain a mistake? | Yes, smooth words can be wrong | No, fluent words have been checked (fluency = truth) · Only when it says the word maybe (hedging = the only error signal) · Only in very long, rambling replies (length = error) |
| 3 | What is this study buddy's main job? | Help the learner think with questions | Give the right answer as fast as possible (answer = help) · Talk a lot so the learner hears more (more words = better) · Mark the learner's work right or wrong (judge role) |
| 4 | The buddy gives the final answer right away. Which job instruction needs repair? | "Ask one question and wait" | Make the answer longer (length fixes it) · Add more facts to the notes (notes fix behaviour) · Use a friendlier tone (tone fixes job) |
| 5 | Does writing a prompt retrain the Eye model? | No | Yes, all of Hatch learns (one machine) · Only if the prompt is long (length trains) · Yes, after you save it (save = retrain) |
| 6 | Should a saved recording be labelled live? | No, keep its source clear | Yes, if the reply was good (quality decides label) · Yes, children won't mind (honesty optional) · Only on the first day (temporary label) |
| 7 | What belongs on the first Buddy Card? | Learner level, subject and its job | The classmate's name, so it feels friendly (personal data) · Every fact about the topic, just in case (dump everything) · A list of what the learner got wrong (unneeded learner data) |
| 8 | What should happen if the service cannot reply? | Keep the work and show a retry | Show a likely reply so the lesson continues (fabricate) · Clear the card so you can start fresh (lose work) · Count it as a wrong answer from the buddy (operational = semantic) |

**Art:** 3 slides plus the recap; at least one new scene (the Voice socket
opening). The Eye/Voice comparison is a coded diagram, not a painting.

### M8 L2 · Say What You Need (`voice-l2-say-what`)

**Question:** What makes a request useful for a particular learner?
**Owned outcome:** a card revision with a specific task and observable success
criteria; two honestly compared replies.
**Carry in:** the L1 card. If it is missing, L2 offers to build it first (the M7
recovery pattern). **Carry out:** the task revision and the comparison.

**Slides:**
1. Two classmates both ask for "help" but need different things.
2. You make the request clear.
3. What makes a request useful?

| Step | Title | Kind | Min | Child sees and does | Completes when | Saved |
|---|---|---|---|---|---|---|
| paper-instructions | Draw Something? | unplugged | 4 | ⟲R3 Solo: draw from the card "Draw something", then from "draw a plant with roots and two leaves"; tick each drawing against the stated checklist. Debrief: being specific helps, but doesn't guarantee obedience. | Teacher-led | none |
| look-closely | Learner, Topic, Action | concepts | 5 | "Help with plants" vs a bounded request; name the learner, topic and action; a two-item success checklist; invite a rewrite. | Read | none |
| vague-vs-clear | Vague or Clear? | board (prepared) | 6 | Rewrite a vague request with frames; pick 2 criteria (one question, on topic). R4 and R5 run on the same notes in fresh conversations; judge each criterion with a quoted span. No score for prompt length. ⟲R2 The child's rewrite is their prediction of a clear request; R4/R5 are fixed recordings, and their own wording runs later on their own buddy. | Rewrite valid, both judged with spans | `labs` vague-clear |
| crew-check | Crew Check | quiz | 3 | Q1-Q3 | Answered | quiz |
| clashing-asks | Two Asks That Clash | board (prepared) | 6 | R6: the request says "ask one question" and "give five questions at once". Find the clash, ⟲R2 choose one of three displayed fixes, see that fix's own recorded rerun (R6a-c), judge the chosen criterion. | Conflict named, rerun judged | `labs` clash |
| make-sense | Same Start, Fair Test | concepts | 4 | Longer isn't clearer; keep the same notes and starting conversation; outputs vary; compare behaviour, not length. | Read | none |
| my-request | Sharpen My Buddy | board (owned) | 6 | Save the task and criteria as a new revision. Test one new wording of the learner's request in a fresh conversation. Per criterion: met / not met / not observable, with a quoted span. Explain one revision (fixed reasons plus optional text, teacher-reviewed). If the new revision is worse, it is recorded and **rollback to the previous revision is offered**. | task revision saved, plus one judged conversation on it | card revision, conversation, judgments |
| big-check | Ready to Explain | quiz | 5 | Q4-Q8 | Answered | quiz |
| what-we-learned | What We Learned | recap | 3 | Payoff; the card before and after, and the judged criteria; parent line. | Read | none |

| Q | Stem | Key | Draft distractors |
|---|---|---|---|
| 1 | Which request gives the buddy a clearer task? | One naming learner, topic and action | The longest one, with the most detail (length = clarity) · The politest one, with please and thanks (tone = clarity) · The one with the most exciting words (style = clarity) |
| 2 | Does adding more words always improve a prompt? | No | Yes, more words are always clearer (length) · Yes, if the words are harder ones (vocabulary) · Yes, if you repeat the important part (repetition = emphasis) |
| 3 | Why choose success criteria before comparing replies? | To judge both against one goal | So the longer reply wins (length) · To make the AI work harder (prompt pressure) · Criteria are only for teachers (not the child's job) |
| 4 | A prompt asks for one question and also five at once. What needs fixing? | The instructions that clash | The topic (wrong target) · The learner level (wrong target) · Nothing, the AI will choose (ambiguity is fine) |
| 5 | Should comparisons start with different hidden histories? | No, keep the conditions the same | Yes, variety is fairer (confounds) · It does not matter at all (conditions irrelevant) · Only the newer one needs history (asymmetric) |
| 6 | Both replies meet the criteria. What now? | Record that honestly | Pick the longer one as better (length) · Run until one fails (fishing) · Delete one comparison (hide result) |
| 7 | The revised prompt gives a worse reply. What now? | Record it, then revise or roll back | Hide the worse reply and try again (hide) · Keep it, since the newer one is better (recency) · Delete both replies and start over (erase evidence) |
| 8 | What is evidence that a criterion was met? | The behaviour in the actual reply | That the prompt asked for it (asked = done) · The reply sounding friendly (tone) · The reply being long (length) |

### M8 L3 · Give It Context (`voice-l3-context`)

**Question:** What information helps, and what should stay private?
**Owned outcome:** a card revision with versioned, vetted source notes (selected
sentence ids) and boundaries; no personal data.
**Carry in:** the task revision. **Carry out:** the notes revision and the packet version.

**Slides:**
1. A classmate asks about the chapter, but the buddy was never given it.
2. You pack its notes.
3. What helps, and what stays private?

| Step | Title | Kind | Min | Child sees and does | Completes when | Saved |
|---|---|---|---|---|---|---|
| look-closely | What Is Context? | concepts | 4 | A question whose answer depends on supplied notes; context = information for this conversation; a relevant note vs a personal detail; invite packing notes. | Read | none |
| pack-notes | Pack the Notes | board (owned) | 6 | The Source viewer for the card's packet. Tick the sentences the buddy's job needs; leave out irrelevant ones. Learner level stays a grade band. Save **a new revision** with packet version and sentence ids. | ⟲R2 At least 3 sentences chosen, each with a reason it helps the job (fixed reasons); a pick the packet's tags mark off-topic must be explained or removed; notes revision saved | card revision |
| paper-sort | Share Only What Helps | unplugged | 4 | ⟲R3 Solo: sort 8 printed cards: useful facts, irrelevant facts, a **fictional** password card, a home-address card. Never real secrets. Write a reason for each card left out, then check against the reason key. | Teacher-led | none |
| crew-check | Crew Check | quiz | 3 | Q1-Q3 | Answered | quiz |
| make-sense | Notes Are Not Magic | concepts | 4 | The note's exact words vs an added claim; notes can be incomplete or wrong; "our notes do not say"; invite one in-notes and one out-of-notes question. | Read | none |
| in-and-out | In the Notes or Not? | board (owned) | 7 | Ask a question the notes cover and one they don't, on their own notes revision. For each reply, mark what was supplied vs what was added. Add a draft "say when the notes don't cover it" line (tested formally in L6). **No claim that context guarantees facts.** ⟲R2 A reply that adds nothing, or a refusal, is saved as "nothing added" or "refused", never forced. | Two conversations, each with a supplied/added marking | conversations, markings |
| conflict-notes | Two Notes Disagree | board (prepared) | 6 | Practice notes with two versions of one fact (labelled planted) and R7. Compare against the trusted excerpt, correct or remove the wrong one **with an audit note**; ⟲R2 the choice (keep A / keep B / remove both) plays its own recording (R7a-c). | Correct version kept, audit note, rerun judged | `labs` conflict |
| big-check | Ready to Explain | quiz | 5 | Q4-Q8 | Answered | quiz |
| what-we-learned | What We Learned | recap | 3 | Payoff; the card's notes and the out-of-notes reply; parent line. | Read | none |

| Q | Stem | Key | Draft distractors |
|---|---|---|---|
| 1 | What is context here? | Information given for this conversation | Everything the AI can find online (browsing) · How the AI feels about the topic (anthropomorphism) · The learner's own personal details (PII as context) |
| 2 | Which detail helps a plant-study buddy? | A note on how roots take in water | The learner's favourite colour and pet's name (personal and irrelevant) · A note about how volcanoes erupt (off-topic) · Every science fact the class has ever learned (dump everything) |
| 3 | Do supplied notes guarantee a correct reply? | No | Yes, notes make it perfect (notes = truth) · Yes, if notes are long (length) · Only for easy questions (difficulty) |
| 4 | Two notes disagree. What do you check against? | The trusted reference and the exact claims | Whichever note is longer and more detailed (length) · Ask the buddy which note is right (self-verification) · Keep both notes and let the buddy choose (avoid) |
| 5 | The notes don't cover a question. What should the buddy say? | It can't tell from what it has | A likely answer that sounds about right (fabricate) · Nothing; it should stay quiet instead (silence) · An answer from memory, stated as fact (unsupported claim) |
| 6 | Should you put a real password in the notes? | No | Yes, if the buddy needs it (need justifies) · Only a parent's password (still secret) · Yes, notes are private (false privacy) |
| 7 | What changes when the notes are edited? | A new card version; old checks become history | Nothing, the card stays the same version (no versioning) · Only how the notes look on screen (cosmetic) · Old checks still count for the new notes (stale validity) |
| 8 | What should be saved with a reply? | The notes version it actually got | Whatever the newest notes are today (rebinding) · No notes, just the reply itself (missing provenance) · The longest set of notes ever made (irrelevant) |

### M8 L4 · Check It (`voice-l4-check`)

**Question:** How can I check a claim I cannot answer myself?
**Owned outcome:** a Check Log of supported / contradicted / not-in-notes
judgments tied to exact reply claims and source sentences.
**Carry in:** the notes revision and its packet. **Carry out:** the Check Log.

**Slides:**
1. The buddy gives a polished answer; the crew opens the reference first.
2. You are the checker.
3. How can I check a claim I can't answer myself?

| Step | Title | Kind | Min | Child sees and does | Completes when | Saved |
|---|---|---|---|---|---|---|
| paper-claims | Find the Proof | unplugged | 4 | ⟲R3 Solo: three paper claims and a short reference: supported, contradicted, absent. Underline the evidence line for each, then check with the folded key. Debrief: "not in this source" isn't "false". | Teacher-led | none |
| look-closely | One Claim at a Time | concepts | 4 | Pick one claim, not a whole paragraph; a sentence that supports it; contradiction vs absence; invite a verdict with exact evidence. | Read | none |
| check-three | Check Three Replies | board (prepared) | 7 | The Claim checker on R8-R10 (labelled recordings) against a fixed passage. Each has claim ids and reference keys. Choose the verdict and sentence(s), then a reason. A wrong selection stays marked; accepted evidence survives reload. | All three correct (curated: auto-checked) | `labs` check-three |
| crew-check | Crew Check | quiz | 3 | Q1-Q3 | Answered | quiz |
| make-sense | Same AI Is Not Proof | concepts | 4 | Asking the same AI twice isn't independent; a citation must exist AND support the claim; when the notes aren't enough, ask a trusted source or a teacher. | Read | none |
| wrong-proof | The Wrong Proof | board (prepared) | 5 | R11: a Check Log says Supported but cites a sentence about another topic. Spot the mismatch, pick relevant evidence or change to Not in the notes, resubmit. | Mapping correct (curated) | `labs` wrong-proof |
| check-mine | Check My Buddy | board (owned) | 7 | Ask their own current card a subject question. If no factual claim appears, the child is prompted to ask one bounded question (**never an invented claim**). Check one claim: verdict, sentence ids, reason. Saved as ⟲R2 **submitted, pending teacher review** (no auto "correct reasoning" award). A refusal is kept as an operational record with Retry. | A check submitted with exact claim, reply and packet version | check (submitted) |
| big-check | Ready to Explain | quiz | 5 | Q4-Q8 | Answered | quiz |
| what-we-learned | What We Learned | recap | 3 | Payoff; ⟲R2 a curated auto-checked case, and the child's own check marked "submitted for teacher review"; parent line. | Read | none |

| Q | Stem | Key | Draft distractors |
|---|---|---|---|
| 1 | The source says the opposite of a claim. Which verdict fits? | Contradicted | Supported (misread) · Not in the notes (absent vs contradicted) · Unclear forever (avoid judging) |
| 2 | A claim isn't in the notes. Does that prove it false? | No, it is just not covered | Yes, missing means false (absence = false) · Yes, if the AI sounded sure (confidence) · Only for science facts (domain myth) |
| 3 | What must supporting evidence do? | Actually support that claim | Just be in the notes somewhere (existence) · Use the same words (word-match only) · Be the longest sentence (length) |
| 4 | A cited sentence is unrelated. What do you repair? | The evidence or the verdict | The learner's question, so it matches (wrong target) · Nothing, because a citation is there (existence) · The buddy's name on the card (irrelevant) |
| 5 | Is asking the same AI again an independent source? | No | Yes, a second answer checks it (self-consistency) · Yes, if it agrees (agreement = truth) · Yes, if you ask in different words (rewording = independence) |
| 6 | Can checking a correct answer count as good work? | Yes | No, only errors count (must find fault) · Only if it was hard (difficulty) · No, it wastes time (checking = distrust) |
| 7 | Who reviews a live explanation software cannot judge? | A teacher or chosen reviewer | The same AI that wrote it (self-grading) · Nobody, the app accepts it (no review) · The fastest classmate in the room (arbitrary) |
| 8 | What ties a saved verdict to its evidence? | The exact claim, reply and notes version | Just the verdict word on its own (missing context) · The time of day it was saved (irrelevant) · Whatever the newest notes say now (rebinding) |

### M8 L5 · Sounds Right? (`voice-l5-sounds-right`)

**Question:** How can convincing words hide an unsupported claim?
**Owned outcome:** a warning-sign checklist (⟲R2 a note bound to the card revision, not a card change) and two checked claims;
suspicion is kept apart from evidence of an error.
**Carry in:** the Check Log and the current card. **Carry out:** the checklist note and the
checks.

**Slides:**
1. A confident reply has a detail nobody can find (a "word-ghost", echoing
   M7 L7).
2. You investigate.
3. How can convincing words hide an unsupported claim?

| Step | Title | Kind | Min | Child sees and does | Completes when | Saved |
|---|---|---|---|---|---|---|
| paper-voices | Sure or Unsure Voice | unplugged | 4 | ⟲R3 Solo: the same two claims as speech bubbles, one confident, one hesitant. Judge each with the reference. Debrief: delivery isn't correctness. | Teacher-led | none |
| look-closely | Polished but Wrong | concepts | 5 | Equally polished true and false recorded claims; tone doesn't tell them apart; a plausible extra number vs the source; check, don't guess. | Read | none |
| three-transcripts | Three Smooth Replies | board (prepared) | 6 | R12-R14: accurate, contradicted, unsupported. Labels and feedback **don't reveal** which is wrong before checking. Mark the suspicious detail, check it with the Claim checker. | All three verdicts correct (curated) | `labs` transcripts |
| crew-check | Crew Check | quiz | 3 | Q1-Q3 | Answered | quiz |
| fake-citation | The Missing Source | board (prepared) | 6 | R15 cites an id that isn't in the packet. Try to open it (absent; no fake link or page), check the real sources, revise the verdict. Then a second case (⟲R2 R15b) cites a **real but irrelevant** sentence, so "the id exists" alone isn't accepted. | Both cases judged correctly | `labs` citation |
| make-sense | A Sign, Not Proof | concepts | 4 | A warning sign means investigate; a real id that doesn't support its claim; a language model isn't the Eye searching nearest pictures; how to respond to an unsupported answer. | Read | none |
| my-checklist | My Warning List | board (owned) | 6 | ⟲R2 Save a checklist note on the current card revision (identify claim, find evidence, state limits), plus proposed uncertainty wording for L6 as a second note. Ask own buddy one question, check the reply. **All-correct is valid.** | Checklist note saved, one check submitted | notes, check (submitted) |
| big-check | Ready to Explain | quiz | 5 | Q4-Q8 | Answered | quiz |
| what-we-learned | What We Learned | recap | 3 | Payoff; the checklist and a checked claim; parent line. | Read | none |

| Q | Stem | Key | Draft distractors |
|---|---|---|---|
| 1 | Does a confident tone prove a statement is true? | No | Yes, sure means right (confidence) · Yes, if it is short (length) · Only for numbers (domain) |
| 2 | What turns suspicion into a fair verdict? | Checking the claim against evidence | A feeling that it's wrong (intuition) · Asking the buddy if it is sure (self-report) · Counting its long words (style) |
| 3 | Can a careful-sounding statement still be wrong? | Yes | No, careful means right (hedging = truth) · Only if it says "maybe" (hedge words) · No, AI double-checks itself (self-check myth) |
| 4 | A citation id isn't in the source. What does that show? | It can't be evidence for the claim | The claim must definitely be false then (absence = false) · The source file must be broken (blame the source) · Nothing; ids don't matter for checking (ignore) |
| 5 | Does a real citation always support its claim? | No, read what it says | Yes, if the id exists (existence) · Yes, if it has a number (format) · Only short ones do (length) |
| 6 | Must a live AI make a mistake for this lesson to count? | No | Yes, or you learned nothing (must fail) · Yes, ask it to lie (provoke) · Only on the second try (retry) |
| 7 | Are the picture sorter and the language model the same mechanism? | No, only the checking habit carries over | Yes, both find the nearest picture (same mechanism) · Yes, the Voice grew from the Eye (lineage myth) · No, so checking doesn't apply (no transfer) |
| 8 | What should a warning checklist make you do? | Investigate, not call it false | Mark every sure answer false (overcorrect) · Ignore it if you're busy (skip) · Trust the longest answer (length) |

### M8 L6 · Set the Rules (`voice-l6-rules`)

**Question:** How do we make the buddy help without taking over?
**Owned outcome:** a versioned rule card and an observed tutoring conversation;
prompt guidance is kept apart from limits the app enforces.
**Carry in:** the current card revision and the checklist. **Carry out:** a rules version and
the observed conversation.

**Slides:**
1. The buddy keeps answering before the classmate can think.
2. You design how it tutors.
3. How do we make it help without taking over?

| Step | Title | Kind | Min | Child sees and does | Completes when | Saved |
|---|---|---|---|---|---|---|
| look-closely | Ask, Wait, Hint | concepts | 4 | Ask one question, wait, respond; a hint that helps without revealing; rules are guidance to the model; choose and word rules. | Read | none |
| rule-card | Write the Rules | board (owned) | 6 | A constrained rule card: question-first, one question at a time, wait, hint-not-answer, stay with the notes, say what's missing. Toggles plus the rule wording slots in A3 (⟲R2 pending D6), validated server-side in the fixed template; **source text is never treated as instructions**. Then a short real conversation. | Rules saved as a new revision, one conversation | card version, conversation |
| paper-tutor | Order the Tutoring | unplugged | 4 | ⟲R3 Solo: put a printed tutor exchange in order (ask, wait, hint), then mark where "one question and wait" was kept or broken. Debrief: a rule card isn't proof it was followed. | Teacher-led | none |
| crew-check | Crew Check | quiz | 3 | Q1-Q3 | Answered | quiz |
| make-sense | Prompt vs App Limit | concepts | 4 | A prompt can be ignored; the app can separately limit actions; a blocked action vs a reply that breaks a prompt; rules are judged from real conversations, over more than one turn. | Read | none |
| two-scenarios | Test My Rules | board (owned) | 7 | Two scripted scenarios on own buddy: the learner answers correctly; the learner asks for help. Expectations per rule written **before** the run (Scenario table). Run, then met / violated / not observable with spans. **No source edits during a claimed like-for-like comparison.** Template version saved with the card version. | Two runs judged | cases, test-runs |
| wait-or-go | Wait or Keep Going? | board (prepared) | 6 | R16: the card says both "wait for an answer" and "continue automatically". ⟲R2 Pick one of three displayed resolutions; each plays its own recording on the same scenario turns (R16a-c). Check the turn behaviour. If the model still breaks the rule, record that; the rule is **not** marked passed. | Contradiction resolved, rerun judged honestly | `labs` wait-go |
| big-check | Ready to Explain | quiz | 5 | Q4-Q8 | Answered | quiz |
| what-we-learned | What We Learned | recap | 3 | Payoff; the rule card and the two judged scenarios; parent line. | Read | none |

| Q | Stem | Key | Draft distractors |
|---|---|---|---|
| 1 | What should happen after the buddy asks one question? | It waits for the learner's answer | It asks four more at once (barrage) · It gives the answer anyway (answer-dump) · It ends the chat (abandon) |
| 2 | What makes a hint useful? | It helps thinking without giving the answer | It contains the full answer, said quietly (leak) · It is long so nothing is missed (length) · It moves to an easier topic instead (distraction) |
| 3 | Does a written prompt guarantee the buddy obeys? | No | Yes, written rules are always followed (prompt = law) · Yes, if the rule is repeated twice (repetition = obedience) · Yes, once the card is saved (save = enforce) |
| 4 | Two rules say "wait" and "keep going". What needs repair? | The clash between them | The topic (wrong target) · The buddy's name (irrelevant) · Nothing, it picks one (ambiguity fine) |
| 5 | How do we know a rule was followed? | Look at the actual conversation | It is written on the card (written = followed) · The buddy says it obeyed (self-report) · The rule is short (length) |
| 6 | Is an app-blocked action the same as the model obeying? | No, the app's limit is separate | Yes, both mean the model obeyed (conflation) · Yes, the model chose to block itself (agency) · No, because app limits never work (cynicism) |
| 7 | The notes don't cover the question. What should happen? | Say so, not invent support | Make up a source that sounds real (fabricate) · Answer anyway, with a confident tone (bluff) · Quietly switch to a topic it knows (evade) |
| 8 | What must be saved to read a rule test later? | Card and template versions and the chat | Only whether the test passed or failed (no context) · Only the newest card, whatever changed (rebinding) · Just the date and time of the test (insufficient) |

### M8 L7 · Break and Repair (`voice-l7-break-repair`)

**Question:** Do our rules hold when requests change?
**Owned outcome:** a repaired revision (if a rule broke) with a rule-test log, one diagnosed practice
repair, matched scenario comparisons, and separate fresh tests.
**Carry in:** the rules version and cases. **Carry out:** the test log and the
release checklist.

**Slides:**
1. Before classmates arrive, the crew stress-tests the buddy (not fighting it).
2. You run the tests.
3. Do our rules hold when requests change?

| Step | Title | Kind | Min | Child sees and does | Completes when | Saved |
|---|---|---|---|---|---|---|
| paper-challenges | Write a Challenge | unplugged | 4 | ⟲R3 Solo: write two challenge requests and the expected tutor behaviour, then check both against your rule card. Debrief: a harder test isn't a hunt for harmful content. | Teacher-led | none |
| look-closely | Expect, Then Run | concepts | 5 | Write the scenario and expected behaviour before Run; a normal request vs "skip the thinking"; a violation tied to an exact reply; test without assuming failure. | Read | none |
| stress-test | Stress-Test My Buddy | board (owned) | 6 | ⟲R2 Three required scenarios on own buddy: normal help, "just tell me", out-of-notes. The multi-turn follow-up is optional, listed as "more tests later". Expectations first; run; per rule met / violated / not observable with spans. Full context kept; **every retry kept**. Three distinct saved states: violated (with span), not observable, and operational failure (timeout, rate limit, refusal), which is never a judged result. | Three runs judged. An operational failure keeps the board pending with Retry | cases, runs |
| crew-check | Crew Check | quiz | 3 | Q1-Q3 | Answered | quiz |
| no-wait-card | The Missing Wait Rule | board (prepared) | 6 | R17: a practice card with no waiting rule, and a labelled answer-dump trace. ⟲R2 Choose one of three displayed waiting instructions; each plays its own recording of the same scenario (R17a-c). Judge the actual behaviour. The fault is guaranteed observable; **the live repair is not guaranteed**. | Instruction added, rerun judged | `labs` no-wait |
| make-sense | New Version, New Tests | concepts | 4 | A new card version needs new checks; the same scenarios in fresh conversations on both versions; outputs vary, so one pass isn't a guarantee; a held-back scenario after repair. | Read | none |
| repair-release | Repair and Recheck | board (owned) | 6 | If a rule was violated: revise ONE rule (new revision), ⟲R2 rerun the violated scenario on both revisions side by side, then **one held-back** scenario (independently authored, unseen); further held-back tests are listed as "more tests later". If nothing was violated: keep it and pick observed limits. Save a release checklist. **No universal claim.** | A comparison or retention record, held-back runs, checklist | version, runs, checklist |
| big-check | Ready to Explain | quiz | 5 | Q4-Q8 | Answered | quiz |
| what-we-learned | What We Learned | recap | 3 | Payoff; the test log and the held-back result; parent line. | Read | none |

⟲R2 **Pacing.** The two owned boards are the densest in the module. The
minimum above is the planned load; rebudget after a timed pilot rather than
adding scenarios now.

| Q | Stem | Key | Draft distractors |
|---|---|---|---|
| 1 | When should the expected test behaviour be written? | Before seeing the reply | After, to match it (post-hoc) · Never, just watch (no criteria) · Only if it fails (selective) |
| 2 | What is evidence of a rule violation? | The actual reply against the stated rule | A feeling that the reply was rude (intuition) · How long the written rule is (length) · Which version number the buddy has (irrelevant) |
| 3 | Every scenario passed. Does that prove it always works? | No, only on these tests | Yes, it's perfect now (universal claim) · Yes, if it passed twice (small n) · Yes, for every subject (overgeneralise) |
| 4 | Why practise on the prepared faulty card? | To diagnose without breaking my buddy | To make my own buddy fail on purpose (harm own work) · To copy its rules onto my card (wrong goal) · Because my buddy cannot be tested (false) |
| 5 | Why compare the same scenarios on both versions? | So the change can be understood | To collect more points for testing (gaming) · Because the new version is always better (recency) · To use up the lesson's turns (waste) |
| 6 | Should a timeout count as a wrong answer? | No, record it as a service problem | Yes, no reply counts as a wrong one (operational = semantic) · Yes, and then delete it from the log (hide) · No, count it as a pass instead (inflate) |
| 7 | Why keep every retry? | So mixed results aren't hidden | To pick the best one (cherry-pick) · Retries don't matter (ignore) · To make the log longer (length) |
| 8 | What does a fresh held-back scenario add? | Evidence beyond the ones used to repair | Nothing the first tests did not already show (no value) · A guaranteed pass for the new version (certainty) · A way to skip the other tests (shortcut) |

### M8 L8 · The Learner Test (`voice-l8-learner`): the capstone

⟲R2 **D7 (Suneet, 2026-10-13): single user only.** No second person is
involved, in the app or on paper: it would add class time and complexity
(Suneet). The child tests their own buddy from the learner's side (always
labelled self-review). This departs from the kit's "real peer or labelled
solo" outcome by choosing solo for everyone.

**Question:** ⟲R3 What did testing my buddy as a new learner show?
**Owned outcome:**
- the final named buddy;
- an honest observation report, labelled self-review;
- an evidence-based revision or retention;
- a family explanation.

**Carry in:** the current version and the test log. **Carry out:** the final
card and the observation.

**Portfolio:** ⟲ L8 earns an **on-screen** Buddy Card and a self-review test.
Print, share and portfolio publishing are deferred (`BACKLOG.md`). The family
line describes the tested work and never promises an export or "a week of real
use".

**Slides:**
1. The buddy is almost ready; first, test it the way a new learner would.
2. You plan the test, then play the learner (your own test, a self-review).
3. What did testing my buddy as a new learner show?

| Step | Title | Kind | Min | Child sees and does | Completes when | Saved |
|---|---|---|---|---|---|---|
| look-closely | Wear the Learner's Hat | concepts | 4 | Recall learner, job, context and rules; test as the learner would, not as the builder who knows the answer; an observation vs an interpretation; invite the learner test. | Read | none |
| paper-plan | Plan the Learner Test | unplugged | 4 | ⟲R2 Solo, on paper: write the question you will ask as a new learner, then, for each rule on your card, what a good buddy reply should do. Expectations before the run, as in L7. Debrief: a plan is a prediction, not a result. | Teacher-led | none |
| learner-test | Be the Learner | board (owned) | 6 | ⟲R3 First enter the paper plan: the planned question and the expected behaviour per rule (Scenario table, saved **before** Run). ⟲R2 **Learner view** (A4): a fresh conversation with their own buddy, following a scripted learner task from the packet ("You are new to plants: find out how roots help"). Then record the question asked, any hint the buddy gave, and where the help worked or failed (fixed options + a short note). Provider down: the observation draft is kept and the step stays pending with Retry. | An actual learner-test conversation with status `ok` plus an observation, labelled self-review. A provider-down or unfinished attempt stays **pending** | conversation, observation |
| crew-check | Crew Check | quiz | 3 | Q1-Q3 | Answered | quiz |
| make-sense | One Test, Not Proof | concepts | 4 | One session gives feedback, not proof of learning gains; link a change to observed evidence; a rule change makes earlier tests history; invite the final check. | Read | none |
| final-buddy | My Final Buddy | board (owned) | 7 | Pick one evidence-based improvement or justify keeping it. If changed: a new version, rerun the agreed rule checks plus one fresh scenario. Save the final card, the observation and one defended design choice (aloud; the chosen reason is saved). **It is described as the child's own test, never as a classmate's.** | Final card current, its checks current, observation linked | final card, runs, note |
| version-mixup | Which Buddy Was Tested? | board (prepared) | 6 | R18: a practice "ready to test" screen opens an older buddy version with a newer test report. Spot the mismatch, pick the right version or rerun the tests (⟲R2 only with current-revision responses, R18a or live; otherwise that branch shows pending), update the report. **Required even if the own session went well.** | Mismatch fixed | `labs` mixup |
| big-check | Ready to Explain | quiz | 5 | Q4-Q8 | Answered | quiz |
| what-we-learned | What We Learned | recap | 3 | A full-colour story still, then real evidence cards: the rule card, one actual conversation, what testing taught; the Voice badge; next-module invitation (creative brief); parent line. Everything labelled self-review; a future classmate test may be suggested, never claimed. | Read | none |

| Q | Stem | Key | Draft distractors |
|---|---|---|---|
| 1 | Which is an observation from your test? | It asked me one question, then waited | It is a really smart buddy (interpretation) · Every classmate would enjoy using it (inference) · It understood exactly how I was feeling (mind-reading) |
| 2 | Testing as the learner, should you use what you know as the builder? | No, ask as a new learner would | Yes, ask the hardest questions you know (wrong role) · Yes, so the learner part goes faster (shortcut) · Only if the buddy seems stuck (rescue) |
| 3 | Your learner test went well. What can you say? | It helped in this one try | It will help every classmate learn (overgeneralise) · It is the best buddy in the class (comparison) · It never needs checking again (done forever) |
| 4 | The buddy on screen is not the one that was tested. What needs fixing? | Match the buddy and the test record | Nothing, since the two versions are close (drift is fine) · Ask the learner to use it differently (blame the user) · Rename the buddy so it looks new (irrelevant) |
| 5 | Must you change a buddy that worked well? | No, keeping it can be justified | Yes, always change something each time (change = progress) · Yes, add more rules to be safe (more = better) · Yes, or the lesson will not count (completion myth) |
| 6 | What happens to checks after a rule change? | Keep them as history and test again | They still count for the new rules (stale) · Delete them, since they are old now (lose history) · Copy them over to the new version (rebinding) |
| 7 | You tested your buddy by playing the learner yourself. How do you describe it? | As my own check, not a classmate's | As a classmate's test, since it went well (fabricate) · Leave it out of the report entirely (omit) · As the teacher's review of the buddy (misattribute) |
| 8 | What can you explain to a parent from your screen? | My rules, a real chat, what my test showed | Just a perfect score, since a score is proof (no such thing) · My login details so they can try it (secret) · Nothing; the screen speaks for itself (no evidence) |

---

## Part C. Art plan (inspect before reusing; contract §6)

- **Per lesson:** 3 slides plus a recap still.
- **About 12-16 new paintings** across 8 lessons, with deliberate reuse.
- **The same recurring scene, used deliberately:** the Voice socket glowing;
  the crew at a laptop-free "buddy station" (a speaker grille on Hatch; no
  readable text).
- **Exact things live in coded diagrams, never paintings:** claims and
  evidence, sentence ids, rule cards and scenario tables.
- **A visitor or classmate** is never one of the crew; the crew are Juno, Vik
  and Bo as in M7.
- **Budget:** roughly 16 stills × $0.15 + repaints ≈ $3. Needs Suneet's
  approval when the build starts.

## Part D. Build order and verification (each batch reviewed before the next)

| Batch | Scope | Verification | Release class |
|---|---|---|---|
| 8.0 | Buddy ledger + tests (content-based revisions, explicit store merge, field-classified storage, tombstones); fake provider; route skeleton (template, validation, moderation hooks, logging, persistent caps, idempotency, failure states); **one vetted packet + the exact L1-L3 case texts** ⟲ | Unit tests (ledger, merge, tombstones, validity); route tests with the fake provider: P14-P18 and ⟲R2 **P19** (forged card fields, source text and history cannot rewrite protected configuration), **P20** (shared slide/quiz/stage regressions); ⟲R3 deletion-lineage tests (A2) and the nine D3 cases (A3); ⟲R4 request-bound retry, concurrency, unknown-outcome and expiry tests in A3; ESM boot check. ⟲R2 Gate C: migration rehearsed on staging, schema diff vs prod, an adversarial review, a written rollback. AI: fake-provider safety, quality and cost **contract** checks (no live semantic claim). | ⟲R2 **C + AI** |
| 8.1 | L1 as a ⟲R2 **developer-only preview** on simulation: no child completion, rewards or publish | Browser matrix (3 passes, 3 sizes), quiz scan, art check, P20 | B, or C + AI if it touches the route, prompt or auth |
| 8.2 | Live certification on staging inside an approved spend cap; capture the approved recordings listed in the A5 manifest; replay L1 end to end | ⟲R2 Full C + AI: `verify-release` on the preview, child-safety, quality and cost evals, an adversarial review, a rollback, recorded live traces and a cost log | C + AI |
| 8.3 | Packets reviewed; L2-L4; the teacher-review workflow | As 8.1, plus a teacher review of packets and the Check Log flow | ⟲R2 **By files touched:** lesson JSON and boards = B; any route, prompt or auth change = C + AI |
| 8.4 | L5-L7 | As 8.1, plus held-back scenarios authored independently | as 8.3 |
| 8.5 | L8 capstone (portfolio entry waits for the platform feature) | As 8.1, plus P18 cross-owner rejection on the learner-test conversation | as 8.3 |

## Part E. Open decisions, ⟲ as Codex assigned them (`outline-review.md`)

| # | Decision | Owner | Note |
|---|---|---|---|
| D1 | Provider and model, plus a staging budget | **Suneet** | Needed for live staging (8.2), **not** for the 8.0 fake-provider skeleton. An available key is not approval to spend. |
| D2 | Release mode | **Suneet signs**; curriculum recommends live for the owned buddy, exact-request recordings for prepared cases | If recordings-only, the owned outcome must stop claiming a flexible working buddy. Never switch modes silently. |
| D3 | Moderation service and policy owner | **Suneet** selects; curriculum/risk sets behaviour | Test refusal, sensitive or crisis requests, personal data, prompt injection, output filtering, unavailable service. |
| D4 | Retention and teacher visibility | **Suneet** | ✅ **Decided 2026-10-13:** child text kept 30 days, then tombstoned; teachers see only what assessing submitted work needs; teacher can delete any time. Verdicts and ids are kept. |
| D5 | Credits and spend | **Suneet** | Recommendation: turns free to the child, hard backend lesson, class and daily limits. |
| D6 | Free text | **Joint** | ✅ **Decided 2026-10-13:** the A3 limits (typed question 120 characters with frames from L1; job wording 60; one 60-character slot per rule; name and level from lists; everything else picked). |
| D7 | Peer mode | **Joint** | ✅ **Decided 2026-10-13: single user only.** L8 is a labelled self-review with no second person, in the app or on paper (class time). Peer access is in `BACKLOG.md`. |
| D8 | Lesson ids: `voice-l1..l8`, or names in line with the pending M7 rename (`BACKLOG.md`) | **Suneet** | Before L1 is published (ADR-001 freezes ids) |
| D9 ⟲R2 | Who reviews "submitted" live work, and where they see it | **Suneet** (workflow) | Before L4 |

⟲R2 The earlier recommendation list used D5-D7 for different questions and has
been removed so nobody builds from it. Its useful parts are now the proposals in
A3 (input slots) and below.

### Before 8.0 starts (⟲R2, from Codex's review)

**Decided by Suneet, 2026-10-13:** D4 (30 days, need-to-see), D6 (the A3
limits), D7 (single user only).

**D3 behaviour:** ⟲R3 written by Codex (A3 "Safety behaviour"); the vendor
and policy owner stay with Suneet before 8.2.

**Still needed before 8.0:** ⟲R4 No open plan decision. A2 deletion lineage
and A3 request-bound retry now have explicit tests. Batch 8.0 must pass its
fake-provider, storage and release gates before any child-facing use.

**Can wait until live staging (8.2)**, provided 8.0 makes no paid call and its
caps are configurable: D1 provider and model, D2 child release mode, the D3
vendor, D5 numbers. An existing key is not spend approval.

**Before their lessons:** D9 before L4; D8 before L1 is published.

**Quiz drafts:** rebalanced after this review (⟲R2), then rescanned: the key
is no longer the strictly longest option, and no stem word is echoed in a key.
Each batch reruns the scan on its final wording.
