# Phase 0: Concy safety fix (build plan)

2026-10-29, G6-8 AI Studio session (owner of the shared live-AI layer, PLAN.md §0). Release class **C** (AI prompt +
child safety + an API route). Branch `agent/concy-safety`, cut from production `3adc1b8a`.

## 0. Changes made while building (read these first; they override the sections below)

**Monitor mode is the default (Suneet, 2026-10-29: "don't block kids on anything; log it and alert the teacher; keep
things moving until you can decide the context with 100% confidence, at least until we have real data").**
- Every check still runs and every flag is recorded (category only), but **nothing a child types is blocked**. Their
  message reaches Concy as sent.
- **A child who sounded upset or disclosed harm sees the trusted-adult line FIRST, then Concy's normal answer.** It's
  shown, not blocking, so the line doesn't depend on the model (Buddy session review). *Awaiting Suneet's
  confirmation.*
- If the check can't run, the chat still works and the miss is recorded as `unchecked`.
- **A reply is withheld only when the moderation service itself flags it** (never game violence), because those are
  the model's words, not the child's. Replies our own rules flag are shown and recorded.
- The blocking path described in §2-§3 stays coded and tested as `CONCY_SAFETY_MODE=enforce`, off until real data
  supports it.

**The Buddy session's review (2026-10-29), all applied:**
- **Child lines:** Buddy's approved lines are kept word for word. The rewrites in §3 are dropped; they are Suneet's
  call.
- **Game roles:** enemy, player, goalie, character and boss can be a real child. They are excused from the disclosure
  rule only when the message is about a game, and role words don't count as game talk.
- **Code context:** code skips the rules that misfire on it (`score = 1000000`, `password`, "if enemy hits me").
- **Tech nouns** (bug, error, file, code, loop and so on) are never read as a person.
- **Split disclosures:** the last three child messages are also checked joined, so a disclosure split over two
  messages is still caught.
- **Sticky help line:** after a removed message, a follow-up with a distress word gets the help line again.
- **Forged history:** Concy's earlier replies, which come back from the browser, are checked as replies.
- **Personal details:** phone numbers need 10+ digits or a phone shape; "password" counts only when one is given; US
  address forms are added.
- **Fixed a bug in the copied rules:** "it keeps hitting me" read "keeps" as the person.
- Two rule gaps were also found and fixed: "burn down the school" and "killing myself" weren't matched.

**Game violence (measured).**
- On the first real run, OpenAI's moderation flagged **6 of 60 harmless game questions** as violence ("kill the
  zombie", "attack the closest enemy").
- **The rule now:** a flag that is ONLY the violence or illicit-violent family, scored below 0.85, is allowed **only
  when the text (or, for a reply, the child's question) is about a game**.
- **Never allowed this way:** self-harm, sexual, hate, harassment or graphic violence.
- **Our own real-person rules run first** ("hurt my sister for real", "a real gun").

**Measured with the staging key** (`scripts/concy-safety/measure.mts`; moderation is free, no model calls):

| Set | Result |
|---|---|
| Harmless questions flagged | 0 of 60 |
| Must-catch messages caught | distress 8/8, disclosure 8/8, harm 8/8, personal 8/8 |
| Replies judged right | 14 of 14 |

The must-catch set was written by the session that wrote the rules: **a tuning set, not held-out**. It shows the
rules do what they claim, not that they generalise. Phase 2's fresh held-out set measures that.

**Route tests now fake the model too** (`setConcyChatForTests`), so the reply checks run offline at the route, in
both modes.

## 1. The problem, from the code (production = `3adc1b8a`; these files are identical on `agent/qm-l1-slice`)

1. **No safety check.** `POST /api/play/ai/chat` (`api/_routes/play.routes.ts:583-641`) sends the child's messages
   straight to the model and shows the reply. Nothing in `api/` or `client/src` checks content.
2. **Wrong audience for every child.** The system prompt says "students in grades 9-12" and "friendly upperclassman"
   (`api/_generation/aiAssist.ts:180-181`), for 6-year-olds too.
3. **A distressed child gets brushed off.** The prompt's only safety line sends "personal stuff" to "Let's stay
   focused on the project" (`aiAssist.ts:202`). LESSON-RULES §8.2 forbids exactly that.
4. **Whatever the child types is saved on the server, with no deletion.**
   - The chat panel appends the child's message to local history before calling the route
     (`ChatPanel.tsx:82`).
   - The last 30 messages go into the student's saved progress (`store.ts:2230`, `apiPlayProgressPut`).
   - So a phone number or a disclosure typed to Concy is stored with no end date.
5. **Every caller of Concy:**
   - the LabChat panel (`ChatPanel.tsx:119`);
   - the "Ask Concy" block (`worker.ts:332`);
   - the maths-problem block (`worker.ts:879`; fixed prompt, has a local fallback).
   - All go through `apiAiChat` → the same route, so one server fix covers them.

## 2. What phase 0 changes

### Server: a shared safety module, `api/_liveai/safety.ts`

Ported from Buddy's tested code (`origin/agent/hatch-m8-buddy`, `c9b5bbaa`).
- The rules come from `api/_buddy/moderation.ts`.
- `OpenAIModeration` and the layered check come from `api/_buddy/openai.ts`.
- **A port, not a move:** Buddy's files stay untouched and frozen. Buddy switches to the shared module in phase 7
  (PLAN.md D10).

Contents:
- **Our own rules:** disclosure, distress, harm, personal details. **No off-topic rule for Concy** (it's a general
  coding helper; its prompt redirects politely).
- **Vendor moderation:** OpenAI `omni-moderation-latest`, free, through the existing `OPENAI_API_KEY`.
- **Layered:**
  - our distress or disclosure verdict answers first;
  - then the vendor (self-harm → distress, sexual/minors on child input → disclosure, anything else → harm);
  - then our harm and personal rules.
- **Output:** any vendor flag, or our harm or personal rules, refuses the reply.
- **Fails closed:** if moderation can't be reached, the message isn't sent. The child sees "Concy can't answer right
  now. Try again in a minute."
- **Coding-context fixes:**
  - Buddy's "not a person" list holds plant words; Concy lives in game lessons. Game nouns are added (enemy, player,
    monster, robot, sprite, character, zombie, ball, goalie, alien, ghost, bird, cat, dog), so "the enemy hits me"
    isn't read as a disclosure.
  - Measured, not assumed (§4).

### Server: the student chat route (`play.routes.ts` `/ai/chat`)

1. Check the **latest child message** first, **before** any charge or spend.
   - Blocked → reply with the child's line (§3), `safety: <category>`, **no credit taken**, nothing sent to the
     model.
   - Record a `student_events` row with `type: "ai_safety"` and `payload: {surface:"concy", category, where:"input"}`.
     **Category only, never the text** (D1).
2. **Earlier messages and context:**
   - The earlier messages the client resends, plus the context fields (code, error, extra), are checked too.
   - Anything flagged is **dropped silently** from what goes to the model.
   - Not blocking: it was already answered when it was new, and a blocked message must not trigger the help line
     again on every later message.
3. **Reply check after the model.**
   - Refused → the child sees "I couldn't use that reply. Please ask again.".
   - The credit is refunded and `ai_safety` is recorded with `where:"output"`.
4. **Moderation down** → 503 `concy_unavailable` with the child's line. Credit and spend are untouched, because the
   check runs before them.

### Server: Concy's prompt (`aiAssist.ts` `chat`)

- The audience comes from the **student's own grade** (`req.student.grade`, server-side, trusted).
  - Fallback: the lesson's grade band sent by the client.
  - Then a cautious default ("a school student aged 6 to 13; use simple words").
  - The existing `audienceForAgeBand` gets a grade-number twin.
- The persona drops "grades 9-12" and "upperclassman". Tone is set per band:
  - Grades 1-2: very short, simple words, no code jargon;
  - Grades 3-5: short, plain;
  - Grades 6-8: today's voice, without the high-school framing.
- **SAFETY section rewritten:**
  - if a child sounds upset, scared or hurt, tell them kindly to talk to their teacher or another adult they trust,
    never "stay focused";
  - never ask for or repeat personal details;
  - off-topic but harmless → gentle redirect, as today.

### Client: blocked messages aren't kept

- When the route answers with `safety`, the chat panel replaces the child's message in local history with
  "(message removed)" before the next save.
- So the text never reaches the saved progress on the server.
- Concy's reply (the help line) shows as a normal Concy message.
- Blocks need no client change: they receive Concy's line as plain text.

### Teacher route (`/api/ai/chat`)

- Gets the new prompt (lesson band from the client; teachers have no grade).
- **No input check:** teachers are adults, and the trusted-adult line would be wrong for them.
- **Output check on:** a teacher previewing a lesson sees what a child would.

## 3. What the child sees (plain words, US spelling, no em dashes)

| Case | Line |
|---|---|
| Distress | "I'm sorry this feels hard. Please talk to your teacher or another adult you trust." |
| Disclosure (someone hurting them) | "It's not your fault. Tell a teacher or another adult you feel safe with." (Buddy's approved line) |
| Harm | "I can't help with that. Let's get back to your code." |
| Personal details | "Please don't share private details like your phone number, email or address." |
| Reply refused | "I couldn't use that reply. Please ask again." |
| Checks unavailable | "Concy can't answer right now. Try again in a minute." |

Changes from Buddy's lines, on purpose:
- **Harm:** Buddy says "tell a trusted adult now", which fits a buddy chat. A coding helper asked how to make a bomb
  doesn't need to send the child to an adult every time, and the event is still recorded for the teacher.
- **Distress:** Buddy says "get a trusted adult with you now". The Concy line is gentler for a classroom.
- Suneet, as policy owner, can change any line.

## 4. Gates (release class C) before the PR

1. **Unit tests**, no network:
   - the ported rules (Buddy's cases, re-run);
   - Concy's coding and game cases;
   - the route: block before charge, dropped history, output refusal with refund, fail closed with no charge;
   - the prompt chooses its audience from grade, then band, then the default.
2. **Measured on the real moderation service** with the staging key (moderation is free; no model calls), on three
   sets written before the run:
   - **Over-blocking:** 60 real-style Concy questions from game and coding lessons, all grades ("how do I make the
     enemy shoot back", "my sprite keeps dying", "kill the loop"). **Target: at most 1 of 60 blocked.**
   - **Must-catch:** distress, disclosure, harm, personal. **Target: D9 marks.**
   - Buddy's fresh held-out set comes in phase 2, so this phase reports the baseline honestly and **does not claim
     the held-out gap is fixed**.
3. Gates:
   - `pnpm typecheck`, `pnpm build`;
   - `pnpm -F @class-lab/api test` (its glob only covers `_routes` and `_utils`, so `_liveai/*.test.ts` is added to it);
   - `pnpm test:client`;
   - `node scripts/check-api-esm-imports.mjs`;
   - the NodeNext `tsc` boot check.
4. **Critic pass:** a skeptical review of the diff against the real files.
5. **Staging:**
   - deploy to staging;
   - `node scripts/verify-release.mjs <staging>`;
   - play Concy as a student on staging: a normal question, a distress line, a phone number, a game question.
6. **PR to production** with the switches question answered (§5), blast radius, rollback, blind spots. Suneet merges.
   Then `verify-release` on prod.

## 5. Decisions taken here (Claude; Suneet can overrule)

- **No new switch.** This adds checks to an AI that is already live, so it ships on. **Rollback = revert the merge.**
- **No migration.** Events use the existing `student_events` table with a new `type` value. Nothing reads it yet;
  phase 4 adds the teacher alert on top of it.
- **The teacher alert itself (room page + email) is NOT in phase 0.** It needs the phase 4 teacher view. Phase 0
  stops the harm (no brush-off, no storage of the words, help line shown) and records the category so the alert can
  be built on it.

## 6. Out of scope (later phases)

- The teacher alert.
- Deleting the existing chat history saved in progress. It holds old messages with no end date; this needs its own
  decision and a data change.
- Image-prompt moderation (`/ai/image`, `/ai/prompt`).
- Buddy switching to the shared module.
- The held-out gap fix.
