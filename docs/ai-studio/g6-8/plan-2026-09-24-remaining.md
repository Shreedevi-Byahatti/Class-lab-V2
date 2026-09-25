# G6-8 AI Studio · the plan

**Status:** for review, 2026-09-25. No code until Suneet approves.

## The rules

1. **Parents buy credits.** For now we add credits from the backend when asked. A recharge
   screen for parents comes later.
2. **Credits are kept on the server.** Today they live only in the browser, so the backend
   has nothing to add them to.
3. **AI inside a lesson is free.** We pay for it, and pressing Run never costs credits.
4. **Pictures and videos cost credits,** as they do today. The price is shown on the button.
5. **No credits left:** the child can't make extras, and the lessons still work.
6. **Opening a lesson costs credits** (as today, 5 per new lesson). Paid students get credits to
   match what they paid, and later the same mechanism lets a child unlock lessons at their
   own pace (self-paced).
7. **Keep today's safety limits.** Only raise the per-Run call limit on the steps that need
   more (Module 8 runs a 10-case suite three times).

## The steps, in order

1. **Credits on the server, plus a backend script to add credits to a student.**
2. **Lesson unlock, pictures and videos take credits from the server balance.**
   - The "not enough credits" screen tells the truth. Today it says to refresh from the
     💎 pill, which does nothing; it should say to ask for more credits.
3. **Paid students get their credits** from the backend, to match what they paid.
4. **Live AI in lessons** ([ADR-003](./adr-003-live-model-calls.md)).
   - The child's program talks to the real model. The step is graded against saved answers,
     so grading stays reliable.
   - A safety check on what goes in and what comes out.
   - A teacher switch to turn live AI off for a class.
5. **Update the lessons for live AI.**
   - Module 8 uses the child's own test cases.
   - agent-l9 gets a fresh real recording.
   - Add a page where the child fills in their Agent Card and results sheet.
6. **Module 9 (film or EP):** decide its picture and video prices when we build it.
7. **Staging for review, then a PR.** The G6-8 lessons stay unpublished until step 4 is live.

## Questions for legal

- A child's typed text is sent to the AI company. Does that need the parent's permission
  (India's DPDP Act, US COPPA)?
- Once parents recharge, we hold their prepaid credits. Are there rules on refunds or on
  credits that go unused?

## Facts this plan relies on (checked in the code)

- Credits are stored only in the browser. Nothing under `api/` reads them, and
  `resetCredits` has no caller outside the store (`client/src/store.ts:800-880`).
- Opening a non-K-2 lesson costs 5 credits (added by Paul, `63726d6c`, 2026-05-24; on the
  production branch). Paid students currently get the same 25-credit browser wallet as demo
  students (`client/src/pages/ProjectWorkspacePage.tsx:366-390`,
  `client/src/lib/credits.ts:16`).
- A Run can make at most 12 model calls (`client/src/lib/agent/session.ts:78`). A student
  can make 30 AI calls an hour (`api/_utils/limits.ts:31`).
