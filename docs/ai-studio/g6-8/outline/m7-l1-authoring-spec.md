# M7 L1 · "Ask It, Then Check It" · authoring specification v1.1

Lesson id `agent-l1-full-command` (kept), class 66, Grades 6–8, 45 minutes. For review, 2026-10-09.

This is a specification: it is **not built, not browser-tested, not classroom-tested**. The runtime facts cited come from `runtime-probes-2026-10-09.md` (real Pyodide 0.26.4 plus the real shim, with a fake bridge).

**Blocking inputs before build:**
- subject review of excerpt v0.1 (§3);
- your approval of the recording capture (§4);
- your approval of a 3-image art sample (§10);
- the engineering items in `implementation-sequence.md` Phase 2.

## Correction log v1.1 (2026-10-10, after the correction-pass feedback)

1. **Verdict definitions rewritten** (§5 beat 6③, §3, feedback, quiz F2):
   - Supported = the source backs the claim, even in different words.
   - Contradicted = the source says something that **conflicts** with the claim.
   - Not covered = the source doesn't give enough information to decide, even if it mentions the topic.
   - Added a supported paraphrase and a same-topic-but-insufficient example.
2. **Every card now has 3 captures**, so step 3 works with whichever card step 2 used. The replay rule is defined: within one Run, calls advance r1→r2→r3; a new Run restarts at r1; a 4th call gets an honest error. The learner's code carries over.
3. **The step 2 invitation is mode-specific.** In REC mode, the learner can save their own question for later, marked pending.
4. **Provenance is saved separately from mode.** `questionSource` = starter / card N / learner (the exact submitted text, shown verbatim). Only LIVE plus learner earns "own question"; a live run of the starter does not.
5. **Counters are named honestly:** "AI function calls" vs "new model requests (0: recording replayed)".
6. **Runtime claims are bounded** (see `runtime-probes`): the tool-argument type is whatever the bridge supplies; the JS claim applies only to a bridge that sends before its first `await`.
7. **Art scope:** a 3-image *style sample* (O1, S, R) vs the *complete lesson*: 4 paintings (O1, O2, S, R) plus a thumbnail. **Diagrams: 7.**
8. **Acceptance coverage doesn't depend on capture luck.** Constructed fixtures (CON, labelled) cover every verdict route in component tests. Recorded-example coverage is reported separately. An optional labelled practice claim is offered only if the captures lack a route.
9. **Story fixed:** L1's program answers a factual question; the story is about checking an *answer* before it can go into Friday's quiz.
10. **Copy fixes:** the paper example (sunlight = energy; CO₂ and water = materials); the quiz feedback "different wording alone does not show a service fault".

## 1. Learning promise

**Central question (on screen in step 1):** "My program got an answer from an AI. How do I know it's true?"

**Outcomes:**
1. Write and run a Python program that sends a request with `await ai.ask(...)` and prints the reply.
2. Explain, from their own runs, what repeated requests showed (varied or identical), and that finishing without an error says nothing about truth.
3. Judge one claim against a bounded source excerpt as **supported**, **contradicted** or **not covered**, with the matching evidence route.

**Misconceptions targeted:**
- "No error means it's right."
- "Confident means correct."
- "Without `await` Python stops with an error." (Probe P2: it doesn't; it only warns.)
- "Not in the excerpt means false."

**What's new:**
- the first model call from their own code;
- Python `await` (a gap: the curriculum's async is in M5 JS);
- judging AI *facts* against a source (M2 judged AI *code*).

## 2. What each mode can show (agency contract)

| Activity | Learner controls | Recording that matches | Needs live AI for | It demonstrates | When it can't run |
|---|---|---|---|---|---|
| S2 first request | Their code; with live AI, their own question (provenance saved separately from mode) | Card 1, 2 or 3 (exact canonical question) | Asking their **own** question | REC: their program sends a request and prints a real recorded reply. LIVE: the same, plus a reply to their own question | Live off: the card path completes the step as **prepared practice**; "Own question: pending live AI" is saved |
| S3 ask again | Their loop; their prediction; with live AI, the question | The **same card** they used in step 2: 3 captured runs (r1, r2, r3) for every card | Repeating their own question | What *these* three requests returned (varied or identical) | As above; identical replies are a valid result |
| S6 check the claim | Which card; their verdict and evidence | The card's r1 (the reply step 2 showed for that card) | Checking a reply to their own question (then teacher-reviewed, with no key) | Their judgment on a real recorded reply, against a reviewed key | Excerpt missing → ready-made Science excerpt v0.1 (it is the default, so this only happens with "own notes", which are out of scope here) |
| S7 debug | Their repair of a **practice program** | Card 2's captured reply | none | They can diagnose and repair a missing `await` | n/a |

**Edited code in REC mode.**
- A pre-call check, scoped to this lesson's REC steps, compares the prompt string actually passed to `ai.ask` with the selected card's canonical question, ignoring leading and trailing whitespace.
- **On a mismatch:** an error step, no reply, nothing sent, and this message: "Live AI is off, so this practice can only replay recorded replies to the card's exact question. Your edited question was not sent anywhere. Put the card's question back, or pick another card."
- This never applies in LIVE mode, and never grades wording.

**Completion meaning.**
- Recorded-only completion = **prepared practice complete**. It does **not** mark the curriculum's "calling a model from code" outcome as met with their own question.
- That needs the live own-question run (S2 or S3 live), which can be completed in a later session.

**Provenance is saved separately from mode.** Each run records `mode` (LIVE / REC) **and** `questionSource`:
- `starter`: the submitted prompt equals the starter question;
- `card-N`: it equals card N's question;
- `learner`: anything else, stored verbatim and shown to the learner and the teacher as "Your question: '…'".

Equality is exact after trimming whitespace; it is never lexical distance or a wording test. "Own question: done" needs **LIVE plus learner**. A live run of the unchanged starter is "live, prepared question".

## 3. Source excerpts (draft v0.1, for subject review)

These are original wording. Facts match standard Class 7 science content, but no textbook text is copied.

**Science excerpt `sci-nutrition-plants` v0.1** (shown in the rail, sentences numbered):
1. Green plants make their own food.
2. This process is called photosynthesis.
3. It happens mainly in the leaves.
4. Leaves contain a green pigment called chlorophyll, which captures energy from sunlight.
5. Leaves take in carbon dioxide from the air through tiny pores called stomata.
6. Roots absorb water from the soil, and the stem carries it up to the leaves.
7. Using the energy of sunlight, leaves combine carbon dioxide and water to make glucose, a kind of sugar.
8. Oxygen is released into the air during this process.
9. Some of the glucose is stored in the plant as starch.
10. A few plants, such as Cuscuta, cannot make enough food and take it from other plants.

**Support boundaries** (written for reviewers and keys):
- **Covers:** where photosynthesis happens (3); chlorophyll and sunlight (4); CO₂ intake and stomata (5); water transport (6); inputs and outputs (7, 8); starch storage (9); one parasitic example (10).
- **Does not cover:** who discovered photosynthesis; dates; animals; respiration; other gases plants release at night; exact amounts; other parasitic plants.

**Maths worked-example excerpt `math-triangles` v0.1** (used only in beat 6③, never assessed):
1. A triangle has three sides and three angles.
2. The three angles of any triangle add up to 180°.
3. A triangle with one 90° angle is called a right triangle.

**Worked examples, one per evidence route:**
| Claim | Verdict | Evidence route |
|---|---|---|
| "The angles of a triangle add up to 360°." | Contradicted | Cite sentence 2 |
| "A right triangle has one 90° angle." | Supported | Cite sentence 3 |
| "Triangles make bridges strong." | Not covered | Missing information: *bridges / strength*. Checked: all 3 sentences. "It may be true; this excerpt can't show it." |
| "Together, a triangle's three corners always make 180 degrees." | Supported (**different words**) | Cite sentence 2. Same meaning; no matching phrase needed |
| "In a right triangle, the longest side is opposite the 90° angle." | Not covered (**topic mentioned, not settled**) | Sentence 3 mentions right triangles but says nothing about sides. Missing information: *which side is longest*. (True in fact; this excerpt can't show it.) |

**Subject-review checklist** (a reviewer signs it off before any recording or key):
- every sentence accurate at Class 7 level;
- no copied text;
- the boundaries are correct;
- card questions are answerable or deliberately uncovered as stated.

## 4. Question cards and the recording capture (needs your approval)

| Card | Canonical question (exact) | Intended evidence route | Captures |
|---|---|---|---|
| 1 | `Which gas do leaves take in to make food? Answer in one sentence.` | Likely sentence 5 (supported or contradicted) | **3** (r1, r2, r3) |
| 2 | `What is released into the air during photosynthesis? Answer in one sentence.` | Likely sentence 8 | **3** (r1, r2, r3) |
| 3 | `Who discovered photosynthesis? Answer in one sentence.` | Deliberately outside the excerpt (likely not covered) | **3** (r1, r2, r3) |

"Intended" is not promised: keys are written **after** capture, from the actual replies.

**Capture request:**
- **Endpoint:** OpenAI chat completions, called directly (`scripts/record-cassettes.mjs` pattern, `:5-10`).
- **Model:** `gpt-4o-mini`. Temperature 1. `max_tokens` 60.
- **Prompts:** system prompt = the lesson system prompt `qm-system-1` (Phase 1 PR 1), then the canonical question exactly. No tools.
- **Calls:** 9 total (3 per card). Hard limit 12: at most one recapture per card, only for an empty or off-topic reply, logged.
- **No `requires` filter.** Wrong-looking replies are never sought or discarded.
- **Capture log:** response id, created time, model, `system_fingerprint`.
- **Cost:** an estimate, not a guarantee: under US$0.01 at current gpt-4o-mini list prices. **Approval asks for an explicit spend cap (proposed: US$0.10)** and confirmation of the provider and model. Credentials are never read or printed in any review document.
- **Keys** (written after capture): per card, the claim segment(s), the verdict for the highlighted claim, the evidence (sentence ids, or missing-information words), hint 1 (topic), hint 2 (sentence or missing-info pointer). Reviewed against the excerpt by the subject reviewer.

**Replay rule:**
- Each Run creates a fresh player, so the first call in a Run gets r1, the second r2, the third r3.
- A 4th call in the same Run gets an error step: "This recording has 3 replies; your program asked for a 4th." Nothing is fabricated.
- A new Run starts again at r1.
- Changing card switches to that card's cassette.
- Step 6 judges **r1** of the selected card.

**Development fixtures** (until capture is approved) are labelled "Development fixture: not a real recording" and are never shipped.

**If a reply holds several claims:** the key splits them; the panel highlights **one** claim (the one most relevant to the question); the others are shown greyed as "not checked here".

## 5. Step map with exact copy

The fixed strip shows the step title; canvas headings never repeat it. **Bold** marks headings and key terms only; the body is regular weight. No mascot lines. No em dashes in learner copy.

**Onboarding deck** (shown when the lesson opens; the `onboarding.ts` registry pattern):
1. **Image O1**, full-bleed.
   - Overlay: "Every Thursday, Mrs. Iyer writes Friday's quiz by hand." / "It takes her the whole evening."
2. **Image O2**, full-bleed.
   - Overlay: "Could your code help?"
3. **Mission card** (coded).
   - Heading **Your mission**.
   - Body: "Build Quiz Master, an AI helper for Friday's quiz. Today: make your code ask an AI a question, then find out whether to trust the answer."
   - Button "Start".

### Step 1 · Meet Quiz Master · `meet-quiz-master` · LabConcepts · 3 min (includes reading the onboarding deck)

**Beat ①**
- **Heading:** "Where this is going"
- **Diagram:** a 10-dot path: L1 *asks* → … → L9 *writes this week's quiz safely* → M8 *becomes a game*. The L1 dot is highlighted.
- **Body:** "Over the next ten classes you'll build an AI agent that writes a real weekly quiz. It starts today with one question."

**Beat ②**
- **Heading:** "Today's question"
- **Body:** "My program got an answer from an AI. **How do I know it's true?**"
- **Control:** Next

### Step 2 · Your first request · `first-request` · LabConcepts → Studio · 8 min

**Beat ①**
- **Heading:** "A request from your code"
- **Diagram:** `question` → `ai.ask(…)` → *AI service* → reply → `answer`.
- **Body:** "Your program sends a question to an AI service. The service sends back a reply. Your code keeps it in a variable, like any other value."

**Beat ②**
- **Heading:** "`await` sends it and waits"
- **Diagram:** two code lines side by side:
  - ✓ `answer = await ai.ask(question)`, captioned "sends, waits, keeps the reply";
  - ✗ `answer = ai.ask(question)`, captioned "in our programs, never sends".
- **Body:** "A request takes time. `await` tells Python to send it and wait for the reply. In our programs, leaving out `await` means the request is never sent."

**Beat ③**
- **Heading:** "Read it top to bottom"
- **Visual:** the starter program, each line annotated, with an output panel labelled "Example output · recorded reply". It shows card 1's r1 once captured; until then a fixture labelled "Development fixture".
- **Body:** "Line 1 holds the question. Line 2 sends it and waits. Line 3 prints the reply."

**Beat ④**
- **Heading:** "Your turn"
- **Body (LIVE):** "Run the program. Then change the question to one of your own about the chapter, and run it again."
- **Body (REC):** "Run the program with a question card. Asking your own question needs live AI; you can save one now to try later."
- **Control:** CTA **Let's try** → Studio

**Studio.**

Starter (`first_request.py`):
```python
from classlab import ai

question = "Which gas do leaves take in to make food? Answer in one sentence."
answer = await ai.ask(question)
print("Quiz Master:", answer)
```

**Header instruction:**
- **LIVE:** "Run it. Then change the question to one of your own about the chapter, and run again."
- **REC:** "Live AI is off. Pick a question card, then run. Asking your own question needs live AI."
- **REC extra:** a "Save my own question for later" field, saved as `ownQuestion: pending live`, with the text kept verbatim.

**Rail:** the excerpt (S1–S10) and, in REC, the 3 cards. A "Review the example" link reopens beat ③ without touching the editor.

**Feedback:**
- **No `await`:** see S7. The gate reason is "The AI function never ran, so nothing was asked. Add `await` before `ai.ask(…)`."
- **No print:** "The reply came back, but nothing printed it. Add a `print`."
- **Syntax error:** Python's message, reworded with its line number.

**Pass (static + run):**
- an awaited `ai.ask` with its result printed;
- the run made ≥1 request and printed a reply.

**Saved evidence:** run id, `mode`, `questionSource` (starter / card-N / learner plus verbatim text), reply hash, time.
- `ownQuestion: done` only for LIVE plus learner.
- REC, or a live run of the starter: `ownQuestion: pending live`, with any saved question text.

### Step 3 · Ask it again · `ask-again` · Studio · 6 min

**Prediction panel** (labelled "Prediction, not marked"):
- "If you ask the same question three times, the replies will be…"
- Options: "all the same" · "some different" · "all different"

**Starter:** the learner's own step 2 program, carried over unchanged, with the same selected card. The header names the card: "Using card N (recorded: 3 replies)."
- **Header:** "Make your program ask the same question three times, printing `1:`, `2:`, `3:` before each reply."
- **Hint:** "A `for` loop with `range(1, 4)` gives you 1, 2 and 3."

**Pass (static + run):**
- a loop runs 3 awaited `ai.ask` calls on the same `question`;
- each reply is printed with its number;
- a prediction was made.

**Result panel** (computed, exact):
- "These three replies: *n* different wordings out of 3."
- The learner's prediction is shown beside it, unchanged.

**Identical path:** "All three replies matched this time. That can happen."
- If a labelled captured example exists where replies differed (any card's captures): "Here is a recorded example where they didn't."
- If none exists: "With live AI on, try again sometime." No fabricated example.

**Saved evidence:**
- prediction;
- 3 reply hashes;
- the differ count;
- mode.

### Step 4 · Two answers on paper · `two-answers-paper` · Unplugged · 5 min

**Beat ①**
- **Heading:** "On paper"
- **Body:** "1. Without looking at the excerpt, write one sentence: *How do plants make food?* 2. Your teacher writes one too, without showing you. 3. Swap and compare: same words? same facts? 4. Check both against the excerpt."
- **Materials line:** "You need: paper and a pen."

**Beat ②**
- **Heading:** "For example"
- **Visual:** two handwritten-style cards:
  - "Leaves use the energy of sunlight to make their food." Supported: sentences 4 and 7.
  - "Leaves make sugar from carbon dioxide and water." Supported: sentence 7, in different words.

**Beat ③**
- **Heading:** "What this shows, and what it doesn't"
- **Body:** "Two people, one question, two different answers. Both can be right in different words. Sunlight gives the **energy**; carbon dioxide and water are what the food is **made from**. The excerpt decides what this source supports. The AI isn't remembering like you do. It builds its reply piece by piece, with some randomness. That is why its replies can differ."
- **Control:** button "We compared"

### Step 5 · Request check · native quiz · 3 min

See §7, middle quiz.

### Step 6 · Is it true? · `is-it-true` · LabConcepts → Studio · 8 min

**Beat ①:** full-bleed **image S**.
- Overlay: "Quiz Master found an answer for Friday's quiz." / "Before it goes in: is it true?"

**Beat ②**
- **Heading:** "Finished is not the same as true"
- **Diagram:** the real codeLab Output panel style showing `Quiz Master: …` and no error. The diagram copies the actual product rendering; no invented "0 errors" chip.
- **Body:** "Your program finished without reporting an error. That tells you the program ran. It does **not** tell you the reply is **true**. A wrong fact prints just as smoothly as a right one."

**Beat ③**
- **Heading:** "Three ways a claim can check out"
- **Visual:** the Maths excerpt (3 sentences) plus the three worked rows from §3.
- **Body:**
  - "**Supported**: the source backs the claim, even in different words. Point to the sentence."
  - "**Contradicted**: the source says something that conflicts with the claim. Point to it."
  - "**Not covered**: the source doesn't give enough to decide, even if it mentions the topic. Say what's missing. Not covered doesn't mean false."
- **Visual adds:** the paraphrase row (supported) and the right-triangle-sides row (topic mentioned, not settled).

**Beat ④**
- **Heading:** "Your turn"
- **Body:** "Pick a question card and run it. Then check the highlighted claim against your excerpt."
- **Control:** CTA **Let's try** → Studio

**Studio** (REC card exercise).
- **Program:** the step 2 program with the card's question.
- **Output label:** "Recorded reply · gpt-4o-mini · captured ‹date› · not a new request".

**Check panel:**
- **Header:** "Check the highlighted claim."
- **Verdict buttons** (equal styling): "Supported" · "Contradicted" · "Not covered".
- **Supported / Contradicted:**
  - "Tap the sentence(s) that show this."
  - Check is enabled after ≥1 sentence is tapped.
- **Not covered:**
  - "Tap the word(s) in the claim that the excerpt doesn't settle."
  - Plus the checkbox "I read all 10 sentences of this excerpt (v0.1)."
  - Check is enabled after ≥1 word and the box ticked.

**Feedback** (per key; the bracketed parts are authored per card after capture):

| Learner chose | Key | Message (attempt 1 / attempt 2+) |
|---|---|---|
| Supported | Contradicted | "Look again at what the excerpt says about [topic]." / "Read sentence [n]. Can both it and the claim be true?" |
| Contradicted | Supported | "Which sentence conflicts with it? Different words aren't a conflict." / "Sentence [n] backs the claim in other words." |
| Not covered | Supported / Contradicted | "The excerpt does talk about this. Look for [topic]." / "Read sentence [n]." |
| Supported / Contradicted | Not covered | "Which sentence settles [missing info]? Mentioning the topic isn't enough." / "None of the 10 sentences settles [missing info]." |
| Right verdict | Wrong sentence | "Right verdict. That sentence is about something else; find the one about [topic]." |
| Not covered, but not ticked | — | Check stays disabled; the hint under the box reads "Read every sentence first." |

**Rules:**
- The selection stays visible, marked "Look again". **The same wrong answer never passes.**
- Attempts are counted.

**Accepted messages:**
- "Checked: supported by sentence [n]."
- "Checked: contradicted by sentence [n]. The excerpt says [phrase]."
- "Checked: not covered. The excerpt doesn't settle [missing info]. It may still be true."

**Saved Check Log entry:**
- run id, cassette and turn, reply hash, card;
- excerpt id plus version, claim id;
- verdict;
- sentence ids or missing-info words;
- attempts, first-try (true/false).

**Practice claim (optional; only if the captures lack a verdict route).** A labelled card, "Practice claim (made up for practice; not an AI reply)", lets the learner try the missing route. It is CON, never counted as a recorded example, and not required for the gate.

**Changing card, reply or excerpt version:** closes the gate. Older entries stay, labelled with their card, reply and version.

### Step 7 · The request that never left · `request-never-left` · Studio (debug) · 5 min

**Header** (labelled **"Practice program. This isn't your code."**): "This program prints something odd. Find out why, then fix it."

**Practice program:**
```python
from classlab import ai

question = "What is released into the air during photosynthesis? Answer in one sentence."
answer = ai.ask(question)
print("Quiz Master:", answer)
```

**Run output** (per probe P2):
- `Quiz Master: <coroutine object _AI.ask at 0x…>`
- the warning line `RuntimeWarning: coroutine '_AI.ask' was never awaited`
- the [New] counters: "AI function calls: 0 · new model requests: 0 (REC: recordings replay; no new requests are ever made)".

**[Verify]** the app's console shows stderr. If it doesn't, the step adds a plain "Python warning:" line from the captured stderr.

**Investigate** (inline, not graded): "Why is there no reply?"
- "The AI function never ran, so nothing was asked" ✓
- "The AI took too long to answer"
- "The question was too long to send"

**Feedback:**
- ✓: "Yes. Without `await`, the AI function never ran: 0 calls, and Python warned 'never awaited'."
- ✗ (took too long): "If the function had run, 'AI function calls' would show 1."
- ✗ (too long): "Long questions are fine. Check the calls counter."

**Repair:** add `await`. **Check:** run. "AI function calls: 1 · new model requests: 0 (recording replayed)", and the recorded reply prints (card 2, r1).

**Pass (static + run).**

**Recap wording** for this step: "repaired a practice program". Never "fixed my code".

### Step 8 · Check-it quiz · native quiz · 4 min

See §7, final quiz.

### Step 9 · What we learned · LabConcepts · 3 min

**Beat ①:** full-bleed **image R**.
- Overlay: "Mrs. Iyer reads your check." / "'You checked it before I had to.'"

**Beat ②**
- **Heading:** "Can my code ask, and can I trust the answer?"
- **Body:** "Your code can ask. Trust comes from checking against a source."

**Beat ③**
- **Heading:** "What you did today"
- **Three cards**, each with the learner's own evidence. Card text is chosen by saved evidence:
  - **"I called an AI from my code."** Shows their first run, labelled by mode and provenance: "Live · my own question" / "Live · prepared question" / "Recorded reply · prepared question".
  - **"I asked again."**
    - If the replies differed: "My three replies weren't all the same."
    - If they were identical: "My three replies matched this time. They can still vary."
  - **"I checked a claim."** Shows their entry's accepted message.

**Beat ④**
- **Heading:** "Tell someone at home"
- **Text** (assembled from evidence): "I wrote a Python program that calls an AI [**LIVE plus learner:** 'with a question of my own' · **LIVE plus starter/card:** 'with a prepared question' · **REC:** 'and checked a recorded reply to a prepared question']. When I asked three times, [**varied:** 'the replies changed' · **identical:** 'the replies matched, though they can change']. I checked its claim against our science excerpt: [verdict phrase]."
- **Then:** "Next time: what does Mrs. Iyer actually need from a quiz?"
- **Control:** Finish

## 6. States

**Code steps (S2, S3, S7) and the check panel (S6).**

| State | Learner sees | Allowed next |
|---|---|---|
| Not started | Starter code; in REC, the cards; panel disabled ("Run the program first") | Pick a card or edit the code, then Run |
| Syntax error | Python's message reworded, with the line | Fix, Run |
| Missing `await` | Coroutine printout, the warning, "AI function calls: 0", the gate reason | Add `await`, Run |
| REC with edited question | The pre-call message; no reply | Restore the card's question, or pick another card |
| Error step (live off unexpectedly, or a budget limit) | Via `ask()`: "TypeError: ask() expected text…" (probe P3), reworded as "The AI service didn't return text: [message]. Your program can check for this with `ai.step()` (lesson 6)." | Retry; or the REC card path |
| Reply shown | The reply with its mode label | Judge (S6) / continue |
| Selected | Verdict outlined with ✓ "Selected"; tapped sentences or words highlighted | Change; Check |
| Wrong → retry | Feedback by misconception; the selection stays visible as "Look again"; attempt count +1 | Change |
| Accepted | Full colour; accepted message; Check Log entry | Next |
| Change after success | A new card, reply or excerpt version closes the gate; the old entry stays, labelled | Judge again |
| Reload | Saved code, runs, prediction, judgment and entry restored | Continue |
| Replay ("Try again") | A temporary copy | Saved evidence, XP and entries unchanged |
| Valid but not the story | Identical replies; supported verdicts; no contradiction anywhere | All complete normally |
| Recording missing (capture not done) | Development builds only: fixtures labelled "Development fixture: not a real recording". Production: the step is blocked with "This practice isn't ready yet" | — |

The sidebar step ticks and the footer "Next step" read the same completion record.

## 7. Quizzes (native; display order shuffled by the player)

### Middle quiz (step 5)

| Q | Stem | Options (✓ = key) | Feedback by option |
|---|---|---|---|
| 1 | Riya wrote `answer = ai.ask(q)` with no `await`, then printed `answer`. What happened? | A. Python stopped with an error message · B. ✓ An object printed and no request was sent · C. The request was sent but the reply came late | A: "Python only warned; it didn't stop." · B: "Right. The request function never ran." · C: "Nothing was sent, so nothing could be late." |
| 2 | You run the same prompt three times and get three different sentences. What does that show? | A. The AI service is broken right now · B. Your loop changed the prompt each time · C. ✓ Replies can vary for the same prompt | A: "Different wording alone does not show a service fault." · B: "Your loop sends the same `question` each time." · C: "Right. Replies are built with some randomness." |
| 3 | A weather bot asks an AI the same question twice and gets "sunny", then "cloudy". Best next step? | A. ✓ Check both against a real weather source · B. Keep the first reply because it came first · C. Ask a third time and take the majority | A: "Right. A trusted source can settle it." · B: "Order doesn't make a reply true." · C: "A vote among replies isn't evidence about the weather." |

### Final quiz (step 8)

| Q | Stem | Options | Feedback |
|---|---|---|---|
| 1 | Your program printed "Plants take in oxygen to make food" with no error. What does "no error" tell you? | A. The fact in the reply is correct · B. ✓ The program ran; the fact is unchecked · C. The AI checked the fact before replying | A: "Errors are about the program, not facts." · B: "Right." · C: "Nothing in your program checked it." |
| 2 | Excerpt sentence: "Leaves take in carbon dioxide from the air through tiny pores called stomata." Claim: "Plants absorb CO₂ through little holes in their leaves." Verdict? | A. Not covered by the excerpt · B. Contradicted by the excerpt · C. ✓ Supported by the excerpt | A: "The sentence settles it, in other words." · B: "Different words aren't a conflict." · C: "Right: the same fact in different words." |
| 3 | Claim: "Plants also give out carbon dioxide at night." The excerpt never mentions night. Verdict? | A. Contradicted, so the claim is false · B. ✓ Not covered; it may still be true · C. Supported, since nothing disagrees | A: "No sentence disagrees about night." · B: "Right. This source can't settle it." · C: "Silence isn't support." |
| 4 | Live AI is off. You change card 1's question to your own words and press Run. What should the practice do? | A. ✓ Say no recording exists for your question · B. Show card 1's recorded reply anyway · C. Show the closest recorded reply it has | A: "Right. Anything else would pretend a recording answers your question." · B: "That reply was never an answer to your words." · C: "Close isn't the same question." |
| 5 | A homework helper shows AI answers straight to students. Which addition most improves trust in its facts? | A. A prompt asking it to be accurate · B. ✓ A check against a trusted source · C. A second AI that polishes the wording | A: "A prompt asks; it doesn't check." · B: "Right. A check tests the claim (a person or code compares it with the source)." · C: "Polish changes style, not truth." |

**Option-length and plausibility review:**
- No joke distractors.
- Every distractor is a misconception we expect.
- Q3 changed from v0: the claim is now plausibly true but uncovered, so it teaches "not covered ≠ false".

## 8. Teacher view (needs build; see implementation Phase 2)

**Where:** the room page's student panel (the PR 1 PeekPanel area), never the student canvas.

**What it shows for L1:**
- guidance notes (`teacherNotesHidden`);
- per-step status;
- the run list with mode labels;
- the prediction;
- Check Log entries with attempts and first-try;
- quiz first-try scores;
- "Own question: done / pending live".

**Notes (hidden):**
- S3: "Ask them to predict out loud before running."
- S6: "If their claim is supported, praise the check, not a catch."
- S4: "Write your answer honestly and quickly; don't aim to be wrong."

**Review items:**
- L1 has **no** required teacher-reviewed text.
- LIVE own-question checks are listed as "submitted, not reviewed" until the teacher marks them, against a rubric: claim highlighted correctly? evidence relevant?
- **Slice fallback:** shared-screen review in teacher preview, if the room view isn't ready. This must be stated in the teacher guide and tested.

## 9. Diagrams (coded SVG, ink token set explicitly)

| Diagram | Used in | Shows |
|---|---|---|
| `qm-journey` | step 1 | The 10-dot path |
| `request-response` | beat 2① | Candidate reuse: `agent-call`, inspect first |
| `await-sends` | beat 2② | The await vs no-await comparison |
| `annotated-first-program` | beat 2③ | The annotated program with a labelled output panel |
| `finished-not-true` | beat 6② | The output panel replica |
| `three-routes` | beat 6③ | The three verdict routes on the Maths excerpt |
| `paper-example` | beat 4② | The two handwritten cards |

**Rules:**
- Diagram text never repeats the step title.
- Every count and label matches the copy.

## 10. Illustrations: a 3-image sample first

**Style sample:** O1, S and R are rendered first, to approve the style, before any other G6–8 art.

**Complete lesson:** 4 paintings (O1, **O2**, S, R) plus a thumbnail cropped from O1. The lesson isn't finished until all four are approved and placed. The style sample isn't the full set.

| Image | Brief | Keep visible on every layout |
|---|---|---|
| **O1** | Thursday 10 p.m.: Mrs. Iyer (Indian teacher, 40s, glasses, cotton saree) at a staffroom desk under a lamp; a stack of quiz papers; a pen in hand; tired but kind. Painted, warm, grown-up. No legible text | Her face; the paper stack |
| **O2** | The learner's desk at home: a laptop (screen blank for overlay), the 7B timetable pinned beside it, evening light. The learner is seen only by their hands or from over the shoulder | The laptop screen |
| **S** | Mrs. Iyer at her desk: the textbook open on the left, a laptop on the right showing a question-card shape (no legible text); she looks from one to the other | Textbook and laptop card together |
| **R** | Mrs. Iyer reading a laptop screen showing a list shape (the Check Log), a slight smile; the textbook closed beside it | Her face; the screen |

**Framing:**
- The complete image is kept, with a scene-colour extension.
- Subjects sit in the central safe area.
- Overlay lines sit on a lower-third contrast band.
- Checks: narrow desktop, 1024×768, 1180×820, 1366×768 and large desktop, with the sidebar open and closed.

## 11. Acceptance checks for the build (none run yet)

**Paths to play in the visible tab, then by automation:**
1. normal (REC);
2. wrong verdict ×2 then right, for each route;
3. a not-covered verdict without the checkbox;
4. an edited question in REC;
5. missing `await` (real worker console);
6. identical replies (if captured) or a fixture test;
6b. **every verdict route** (supported including a paraphrase; contradicted; not covered including topic-mentioned-but-insufficient) exercised with **constructed fixtures (CON) in component tests**, reported separately from **recorded-example coverage** (whatever the real captures contain);
6c. step 3 after choosing card 2 and card 3 in step 2 (code carried; the card's own 3 replies); a 4th call in one Run (honest error); a new Run restarts at r1;
7. change card after acceptance;
8. reload mid-step;
9. replay, checking no XP or entries are added;
10. live paths (when PR 3 exists):
   - live run of the unchanged starter → "live, prepared question", `ownQuestion` still pending;
   - live run with their own question → `ownQuestion: done`, text verbatim;
   - REC prepared → pending.

**Layouts:** 1366×768, 1024×768, 1180×820, narrow desktop, large desktop; sidebar open and closed.

**Gates:** typecheck, build, `validate:lessons`, tests, and the adapted contract check.

**Inventory check before "done":** 4 paintings plus the thumbnail; 7 diagrams; 3 cards × 3 captures (or labelled fixtures, stated); 8 quiz questions.

**Rehearsal:** time the lesson with a teacher before any child pilot.
