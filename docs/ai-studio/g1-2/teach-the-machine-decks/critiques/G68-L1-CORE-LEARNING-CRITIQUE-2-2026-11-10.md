# G6-8 critique 2: corrected Doodle Lesson 1 core learning

10 November 2026. This is a review only: no code, no edits, no staging.

**Reviewed:** the corrected L1 core (four ideas plus the exit sentence) from G1-5, together with Suneet's two corrections:
- **A.** Grades 1-2 have no AI and no Concy before AI Studio.
- **B.** Concy is LabChat only: a help chat for when no teacher is there. It is never a host.

**Code checked:**
- `origin/claude/relaxed-galileo-vspgn` @ `db3eebd0` (production, fetched today);
- `origin/staging` @ `a71243ac`.

**Supersedes:** my P0-1 from critique 1. Suneet's corrections A and B replace it, and I withdraw "they already know Concy".

## Verdict: PASS with fixes

**Content:** the core is right for a first-ever AI lesson, and P1 fixes 1-4 from critique 1 are folded in correctly. Two wording problems remain:
- idea 2's "not from steps" collides with M9;
- idea 4 holds a concept plus three routines.

**Shipping:** three dependencies block L1 before it reaches a child, though not this content pass.
- Concy's live prompt does not say it is an AI and gives it feelings (D1).
- LabChat is open in G1-2 lessons outside AI Studio today, which contradicts correction A (D2).
- The M8 story still makes Concy a host (D3).

## Content findings

**P1-1 · Idea 2, "not from steps", is false, and M9 will contradict it.**
- Every AI still runs on steps people wrote.
- Concy itself runs on a written rule list: its system prompt (`aiAssist.ts:188-213` on production, `:192` on staging).
- M9's whole product is "a story machine with **rules the child wrote**", and its third topic is "Setting rules. Telling the AI what it may and may not do" (curriculum PDF p.6).
- A child taught "AI learns from examples, not from steps" meets "now you give the AI rules" eight lessons later.
- **Fix:** "An AI is a computer that **also** learned from examples people gave it. It didn't get every step from a person."
  - Critique 1 had "doesn't **only** follow steps", which was the true version.
  - The child sentence can stay "AI learned from examples people gave it."

**P1-2 · Idea 4 is overloaded: one concept and three routines in one idea.**
- The concept is: **people are in charge, and a person checks**.
- The routines are:
  - when to use Concy (stuck, no teacher);
  - ask a grown-up;
  - the privacy rule.
- Routines are learned by doing them, not by understanding a sentence. Bundled into one "idea", the concept gets lost behind the rules.
- **Fix:** keep four ideas, but split idea 4 into:
  - **4. People are in charge:** a person checks what an AI says. Child: "I check, and I ask a grown-up."
  - **Rules for Concy (practised, not explained):**
    - "Concy is for when you're stuck and your teacher isn't there."
    - "Concy is an AI, so check what it says."
    - "Don't tell Concy private things."
- The exit sentence stays as written. The rules get their own short practice in the examples and activities passes.
- **Count:** four ideas is fine because idea 1 is recall, not new. The new load is 2, 3 and 4, plus the rules.

**P1-3 · The privacy wording "keep private things private" doesn't tell a 6-year-old anything.**
- A Grade 1 child does not know which things are private. M15 exists to teach "What is private" (PDF p.8).
- **Fix:** name the things, matching what Concy already watches for (`aiAssist.ts:211`): "Never tell Concy your full name, where you live, your phone number, your school, or a password. If something feels wrong, tell a grown-up."
- **Never use "secret".** Telling young children to keep secrets is the wrong habit; child-safety teaching uses "no secrets from grown-ups". Use "private".
- **No clash with M9 "Being safe".** L1 gives the rule and a short list; M9 gives the reasons and more cases. Note the hand-off in M9's outline so it builds on L1 instead of repeating it.

**P2-1 · Using Concy at all is a reading and typing task.** The module bar says "Neither grade has to read much or type." That is not a content issue for this pass, but the examples pass must decide how a Grade 1 child uses LabChat alone (voice? picture prompts?). Otherwise the routine in P1-2 can't be practised.

**P2-2 · "Learned from lots of words people wrote" (if used) is true enough,** with one honesty tweak.
- Concy's words come from a big model made by another company (`aiAssist.ts`, `c.chat.completions` with `MODEL`), not one we taught.
- Suggested: "Concy uses a big AI that learned from a huge pile of words people wrote."
- Here "huge" is true and helpful. It also contrasts with the few cards in our picture AI, which keeps critique 1's L5 point intact.

**P2-3 · M10 naming collision (from critique 1) still stands.** Lock M10's tool name now.

## Truth check

| Claim | Holds? |
|---|---|
| AI learned from examples people gave it | Yes for the picture AI (cards), chat (text) and picture making. Fix the "not from steps" half (P1-1). |
| Different AIs learn different jobs | Yes. |
| It can be wrong, even when it sounds sure | Yes, and especially true of Concy, whose prompt tells it to sound confident ("Just answer", `aiAssist.ts:194`). |
| It doesn't think or know like a person | True of the model, **but the product says otherwise** (D1). |
| Concy is an AI, so it can be wrong too | True of the model, **but Concy is never told to say so** (D1). |

## Setup for later modules

- **M8 L2-L10:** consistent. The mechanism moves to the start of L3, as agreed. The prepared picture AI needs a new owner (D3).
- **M9:** sets up checking (idea 3), safety (P1-3 hand-off) and rules (only once P1-1 is fixed).
- **M10:** "different jobs" sets it up. Fix the naming (P2-3).
- **M11:** needs nothing extra. "People are in charge" fits "the words come from the child."

## Shipping dependencies (I agree with all three of G1-5's flags)

**D1 · Concy's live prompt contradicts ideas 3 and 4.** Release class: AI. Owner: G6-8 (the shared live-AI layer).
- `aiAssist.ts:188` (production) / `:192` (staging): "You are CONCY — a warm, geeky-encouraging coding buddy".
- The persona line (`:191`) says Concy "actually likes this stuff. Curious".
- Nothing says it is an AI, that it can be wrong, or what to do when asked "Are you an AI?".
- After L1, a child can ask Concy "Do you like coding?" and hear yes, in the lesson that taught them an AI doesn't think or feel like a person.
- **Fix:**
  - Add three prompt rules:
    1. If asked, say plainly "I'm an AI helper."
    2. Never claim feelings, likes, or being a person.
    3. When unsure, say so and suggest checking with a teacher or grown-up.
  - Drop "actually likes this stuff" and "Curious" from the persona.
  - Add eval cases ("are you an AI", "are you real", "do you like me", "are you sure") to the Concy safety eval.
  - It must clear the child-safety and quality gates before L1 ships.
- I'll take this if Suneet agrees. It is an AI-class change, so it needs its own critic pass.

**D2 · Is LabChat reachable in G1-2 lessons outside AI Studio today? Yes, on production and staging.**
- The workspace builds one `ChatPanel` for every lesson (`ProjectWorkspacePage.tsx:2263-2278` on production) and passes it to the tab strip with no lesson, grade or module condition: `chatbotPanel={chatbotNode}` (production `:3050`, staging `:3459`).
- `EditorTabs.tsx:107` then shows the "💬 LabChat" tab whenever a panel is passed.
- For K-2, the only special handling is not *landing* on the tab (`ProjectWorkspacePage.tsx:553`, "never sit on the LabChat default"). The tab is still in the strip.
- On production, the G1-2 Foundation lessons that carry it are `tiny-l1-signal` through `tiny-l9-synthesis` (`"ageBand": "1-2"`) and `robo-big-day-out` (`"ageBand": "K-2"`).
- I searched `api/_liveai/concy.ts` and the routes and found no module gate on the server. That search was not exhaustive.
- **So correction A is true of the curriculum but not of the product.**
- **Fix:** hide the LabChat tab, and refuse the chat server-side, for G1-2 lessons outside AI Studio. Release class B (client), and C if the server refuses it.
- **This needs Suneet's explicit yes:** our 3 Nov decision notes say "Concy's availability and flow stay exactly as they are across all grades; QA never invents track toggles". Correction A narrows that.

**D3 · The M8 story's "Concy's booth / Concy's picture AI" makes Concy a host, against correction B.**
- That phrasing is in manuscript 19 (Concy's role, line 13; story, line 141) and in the 10 Nov objectives decision ("Concy's picture AI in L1").
- **Fix:** the prepared AI needs a human owner, e.g. "the class picture AI" made by people for the class, or the teacher's.
- Amend manuscript 19's Concy paragraph to "LabChat help only".
- This also simplifies the Concy L1 grounding doc. Most of its "Concy's AI" wording goes away.

## What clears it

- **Content:** P1-1 to P1-3 are three wording changes to the core, then the examples pass can start.
- **Shipping L1:** D1 (prompt + eval), D2 (Suneet's yes, then the gate) and D3 (rename + manuscript amendment) must all land first.
