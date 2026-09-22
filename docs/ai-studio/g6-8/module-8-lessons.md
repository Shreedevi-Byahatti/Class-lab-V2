# Module 8 · AI Inside Your Product — lesson outline

**Classes 76-85 · 10 lessons · 45 minutes each · Grades 6-8**

> **Ships:** their own app with a working AI feature, **and a test that proves
> it behaves.**

Framing and rules: [`DESIGN.md`](./DESIGN.md).

**The continuity that makes this module work:** in module 6 (classes 54-65) they
shipped *a web app with user accounts and saved data*. **This module puts the AI
feature into that app.** Not a new toy — their own product, with their own
users. The sales script pauses here; it is one of the band's two headline
outcomes.

**The spine:** *anyone can add an AI feature. You are going to prove yours
works.*

**Portfolio project:** the deployed app with the feature live, **plus the eval
suite and its published scores**. Built classes 83-85; the suite is created in
L3 so it cannot be cut.

**Reserved for Grades 9-12 module 6 and NOT taught here:** retrieval over their
own data · multi-step agents · prompt injection · drift · published benchmark
results. That module ships something that reads almost identically to this one,
over 13 classes; the difference has to be real.

---

### L1 · class 76 · **Where AI Actually Helps**

**Opens with the module-7 report-back.** Did the person use the agent? What
happened in the week? Five minutes, and it closes the previous module honestly.

**The beat.** Their own app, on screen. Where would AI genuinely help — and
where would it be decoration?

**Engineering idea.** Feature selection. The test: **does it remove work a user
is doing by hand?** If the honest answer is "it would look impressive", that is
decoration.

**They do.** Audit their module-6 app. Propose three features. **Kill two**,
with a written reason each. The killing is the lesson.

**Named here.** *Decoration · user job · feature selection.*

**Gate.** Three proposals, two killed with reasons, one chosen with the user
job named in a sentence.

**Leaves the room.** The one-page feature decision, including what they
rejected.

---

### L2 · class 77 · **Designing the Interaction**

**The beat.** The model takes three seconds and is sometimes wrong. Design for
that, before writing it.

**Engineering idea.** What the user sees while it thinks · what they control ·
what they can undo · what happens on a slow connection. **Latency is a design
problem before it is a cost problem.** Their module-4 accessibility and forms
habits apply directly.

**They do.** Sketch the states: idle, thinking, done, wrong, failed. Build the
loading and empty states *first*, before the feature works at all.

**Named here.** *Interaction states · undo · graceful latency.*

**Gate.** All five states exist and are reachable in their app — with the model
stubbed, which is the point.

**Leaves the room.** A screenshot of the five states.

---

### L3 · class 78 · **Ship It Rough, Then Say What Good Looks Like**

**The beat.** v1 works and is not good. Before touching it: write down what
good would mean.

**Engineering idea.** **The eval set.** 10-20 real cases with a known-good
outcome, written by the child, **before** any tuning. Tuning against your own
impressions is how teams fool themselves.

**★ The Eval Suite is created here** and grows for the rest of the module.

**They do.** Wire v1 end to end. Then write the cases: input, what a good
answer contains, what a bad one would look like. Real cases from their own app.

**Named here.** *Eval case · known-good · writing the test before the fix.*

**Gate.** v1 runs, and ≥10 cases exist with a known-good outcome each.

**Leaves the room.** The feature working roughly, and the case list.

---

### L4 · class 79 · **You Cannot Assert Equals**

**The beat.** They have written tests since module 3. `assertEqual` is useless
here. So what *can* you assert?

**Engineering idea.** Graders, and the honest failure mode of each: **exact
match** (brittle) · **contains** (cheap, fooled easily) · **a rubric** (what a
human would check) · **a model as judge** (scales, and can be wrong in the same
direction as the thing it is judging).

**They do.** Grade the same five outputs four ways and watch the four methods
disagree. Pick one per case type, with a reason.

**Named here.** *Grader · rubric · model-as-judge, and why it is not neutral.*

**Gate.** Every case has a grader chosen and justified; at least one case
demonstrates a grader disagreeing with their own judgement.

**Leaves the room.** The grader table.

---

### L5 · class 80 · **Run the Suite**

**The beat.** A number. The first honest fact their product has ever stated
about itself.

**Engineering idea.** Run all cases, score, read the failures. **The pass rate
is not the interesting part — the failures are.** Group them: is it one prompt
problem, one input shape, one grader that is wrong?

**They do.** Run. Score. Sort failures into categories. Choose one to fix.

**Named here.** *Pass rate · failure analysis.*

**Gate.** A full run, a recorded score, and failures grouped into named
categories.

**Leaves the room.** Their first pass rate, written down.

---

### L6 · class 81 · **The Regression** — *peer code review*

**The most professional habit in the band.**

**The beat.** Change the prompt. Re-run the suite. Sometimes the score goes
**down**.

**Engineering idea.** A change is not an improvement until the suite says so.
**Ship only if the suite holds.** This converts prompting from vibes into
engineering, and it is the thing almost no one this age is taught.

**They do.** Three prompt changes, three suite runs, three recorded scores. Keep
the one that wins. **Studio practice: a peer reviews their eval set** — are
these cases real, are the graders fair, what did you forget to test?

**Named here.** *Regression · the suite as the gate · reviewing a test set.*

**Gate.** Three scored runs with a kept/rejected decision each, plus three
review notes received and answered.

**Leaves the room.** The score history — three numbers and what changed between
them.

---

### L7 · class 82 · **Cost and Speed**

**The beat.** What does one user cost you a month?

**Engineering idea.** Cost per call → per user → per month at *their* real
usage. Latency budget. Caching the repeated call. Then the trade: **swap to a
cheaper model, re-run the suite, and measure exactly what you gave up.** Real
percentages, real money, in band.

**They do.** Compute it. Cache something. Run the suite on two models and put
the two numbers side by side with the two prices.

**Named here.** *Unit cost · latency budget · caching · the cost/quality trade.*

**Gate.** A cost model for their own feature, and a two-model comparison with
both scores and both prices.

**Leaves the room.** "My feature costs X per user per month" — a sentence no
twelve-year-old elsewhere is saying.

---

### L8 · class 83 · **Designing for the Wrong Answer** — *the debugging lesson*

**The beat.** The model will be wrong in front of a real user. That day is
every day.

**Engineering idea.** Fallbacks · a confidence threshold · "report this" ·
human-in-the-loop · graceful degradation. **The feature must be usable on the
day the model fails**, including when the API is down entirely.

**They do.** Break it deliberately — API down, timeout, garbage response,
plausible-but-wrong answer — and make the app survive each one with the user
still able to finish their task.

**Named here.** *Fallback · degradation · the report path.*

**Gate.** Four failure modes injected, four survived, the user's task still
completable in every one.

**Leaves the room.** A clip of the app behaving well while the AI is broken.

---

### L9 · class 84 · **Polish and Publish the Numbers**

**The beat.** The results are half the deliverable.

**They do.** Accessibility, empty states, error copy (module 4's habits on an
AI surface). Then build the **results panel**: what the feature does, what it
was tested on, the pass rate, the known failure categories, the cost. Written
for a user, not a marker.

**Gate.** The feature is accessible and the results panel is complete and
honest — including the failures.

**Leaves the room.** The published results panel.

---

### L10 · class 85 · **Ship Day** — *demo day*

**The beat.** Live, in their own app, with two real users — **default: family**
(D6) — doing a real task.

**They do.** Watch two people use it without help. Demo: here is the feature,
here is what it was tested on, here is where it fails, here is what it costs.

**Gate.** Two real users complete the task; the demo covers feature, evidence,
limits and cost.

**Portfolio artifact.** The deployed app **plus** the eval suite and its
scores, exported durably and declared through `outputs` (D4).

**Leaves the room.** The link to their app, and a one-page results sheet a
parent can read.

---

## Authoring checklist

1. **The suite is the deliverable, not the garnish.** The curriculum sells "a
   test that proves it behaves." Half the module is evaluation on purpose.
2. **Every gate tests the child's engineering** (R2), never the model's answer.
3. **Cassettes for every graded step** (R1) — including L8's four failure modes.
4. **Something leaves the room every lesson** (D5).
5. **The Eval Suite exists from L3** and is added to in L4, L5, L6 and L7.
6. **Do not teach the reserved five** (retrieval, agents, injection, drift,
   benchmarks) — they are Grades 9-12 module 6.
7. **Ship lesson capability first** (D3): the results panel, the export and the
   two-user surface are built before the middle lessons' tooling.
