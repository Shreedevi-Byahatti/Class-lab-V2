# Build an AI Agent (Quiz Master): module outline (learning only)

**Grades 6-8 (ages 11-13) · AI Studio Module 7 · 10 lessons (classes 66-75)**
Draft 1, 14 November 2026, G6-8 session. Step 1 of the Teach the Machine process. **Approved by Suneet, 14 Nov.**

**What this is:** what each lesson teaches, and how a child shows they learned it. It is the contract for the
build. It has no examples, story, activities or screens; those come later, in that order, from this.

**Decided so far:**
- **Module 7 goes first** (Suneet, 14 Nov).
- **The build stays Quiz Master** (Suneet, 14 Nov; first signed off 8 Oct in `redesign-quiz-master.md` v2.1). This
  outline re-derives the learning from the curriculum and checks it against that plan.
- **The ten lesson ids and signed-off titles are kept** (decision 10, 8 Oct).
- **Lesson 10 is a real lesson, not a placeholder.** Suneet, 4 Nov: the last class must produce a durable,
  child-owned portfolio project. This replaces "L10 is a placeholder" in v2.1 and `LESSON-RULES.md` §2.

---

## Where this module sits

- **Source:** the band's curriculum outline, `Curriculum · Grades 6-8 (Senior Champs).md` (CodeAI Studio folder in
  Downloads), Module 7.
- **Before it (classes 1-65):**
  - Modules 1-2: algorithms, and reading code, including judging AI-written code.
  - Modules 3-6, the Languages track: Python, a website, an app on a live API (JSON, requests, async, failures,
    keys and limits), and a web app with accounts and saved data.
  - **AI is restricted for all 50 classes of modules 3-6.** The child typed and explained their own code.
- **This is the first module with full command of AI** (curriculum). So the module does not teach "what is AI".
  It teaches what changes when an AI is **a part of your own program**.
- **AI Studio for Grades 6-8 is three modules:**
  - **7 Build an AI Agent** (this one);
  - **8 AI Inside Your Product** (Quiz Master becomes a quiz game with an AI feature and a test that proves it
    behaves);
  - **9 Longer-Form Media**.
- **The curriculum's outcome:** *"an agent that automates a real task and saves somebody real time each week."*
- **Ship day (curriculum):** *"A real person adopts it and reports back after a week."*
- **Quiz Master** is how this child meets that outcome. It is an agent that writes this week's revision quiz from a
  textbook chapter for a real person who sets quizzes. It reads the chapter instead of guessing, checks its own
  questions, and never puts a quiz in front of people without a person's OK.

## Who is who

| Who | Role |
|---|---|
| **Teacher** | Teaches every class live and is in charge. Classes are mostly 1:1, so the teacher is also the child's partner whenever a lesson needs a second person. |
| **Child** | The engineer. Builds Quiz Master in their own code and decides what it may do. |
| **The person it's for** | The real person whose weekly time Quiz Master saves, a quiz-setter. Who they are in the story is decided in the story pass. (The staging L1 uses Ms. Carter.) |
| **The AI** | The AI the child calls from their own code. Live: the child's own words reach it (LESSON-RULES R1). |
| **Quiz Master** | The agent: the child's code plus the AI. The AI suggests; the child's code checks, decides and acts. |
| **Concy (LabChat)** | The help chat for when no teacher is there and the child is stuck. It is an AI, so it can be wrong. It is not used in the live class, and it is not a character in the lessons (no mascot in Grades 6-8). |

## The big idea of the module

> An AI you call from code is a new kind of part. It answers in **sentences**, it can answer **differently every
> time**, and it can be **wrong without any error**. An **agent** is your code plus the AI: **the AI suggests, your
> code checks, decides and acts.** You make it trustworthy with code, not hope: ask for an exact shape and check
> it, give it your own source, check what came back, check between steps, and put checks in code and a person's OK
> around anything that reaches people. **An agent is only worth building if it does a real job for a real
> person**, and that person decides what "good" means.

**Agent** (the module's word): *a program that uses an AI to decide its next step, and can act through tools you
gave it.* The child builds one, so the word is earned in L9, when every piece is joined and they can see it is one,
not defined on day one. (L9 teaches no other new word.)

## The ten lessons

**Shows it by** = the evidence the teacher can see: what the child's own code or run proves, plus one sentence the
child can say. **Stretch** = what a stronger or older (Grade 8) child adds. Nobody has to type much prose.

| # | Lesson question (signed-off title) | What the child learns | The child shows it by… | Help we take away | Curriculum topic | Builds on → sets up |
|---|---|---|---|---|---|---|
| **1** | **Can my code talk to an AI?** (Ask It Anything) | Calling an AI from code is a request and a reply, like the APIs they used in Module 5. But **two things are new**. The same prompt can get **different answers**, and nothing is broken. A reply can be **wrong and still look fine**: no error, no warning. So the program's author **checks the answer against a real source**, and keeps a record of real mistakes (the Mistake Log). | Their own code calls the AI with their own prompt. They **predict** whether repeats will match, run the same prompt more than once, and compare. They find one reply that is wrong but raised no error, and **write their first Mistake Log entry** themselves: the reply and what was wrong. **Says:** "Same question, different answers, and Python didn't warn me when it was wrong. So I check it against the book." **Stretch:** explains why an AI that sometimes varies is still useful for a quiz, and when varying would be a problem. | Starter code with the call already written. The child writes the prompt and the repeat. | Calling a model from code; prompts inside a program | Module 5 (APIs) → every lesson; the Mistake Log runs to M8 L9 |
| **2** | **Who is it for, and what do they need?** (Who Is Quiz Master For?) | **An agent is worth building only if it saves a real person real time.** That person, not the coder and not the AI, decides what a good result is. **Guessing what they need is not knowing**: you ask, and some answers surprise you. Their answers are **their needs**, kept in **the needs file** the program reads, apart from the code so they can change. **Writing down what it will NOT do** is part of the design, and is what makes it trustworthy. | Writes their guess first, then compares it with the person's real answers and names one difference. Turns answers into the needs file their code reads, adding one idea of their own. Picks what Quiz Master will not do, each with a reason. **Says:** "The person who uses it decides what good means. I asked instead of guessing." **Stretch:** spots two needs that conflict, and decides which wins. | The questions to ask are given. The needs file format is given. | Ship day (a real person adopts it), done first | L1 (it can be wrong) → L4 (needs into the prompt), L8 (needs enforced by checks in code), L10 (the person uses it) |
| **3** | **Can a program use its answer?** (Make It Game-Ready) | The AI answers in **sentences**, but a program needs **exact data**: a question, its options, the right answer. Asking for a shape (JSON) **helps but does not guarantee it**: replies can arrive wrapped in extra words, or with the parts wrong. So the code **checks the shape before using it**, catches **the specific error it expects** (not every error), and checks that the content makes sense (the answer is one of the options). | Their code parses the AI's reply, survives a reply that is not clean JSON, and refuses a question whose answer isn't one of its options. **Says:** "Asking for JSON isn't enough. My code checks the shape before it uses it." **Stretch:** explains why catching every error hides real bugs. | The parse is written with the child; the content check is theirs. | Structure: getting reliable output you can use | Module 3 (try/except), Module 5 (JSON) → L7 (checks in a chain), M8 (the game card) |
| **4** | **What does the prompt change?** (Your Prompt Is the Recipe) | The prompt is **the recipe**, part of the program: vague in, vague out. Adding **specific prompt rules** changes every answer. To know **which rule caused which change, change one thing at a time** and compare. A second reader finds gaps you can't see. A rule in the prompt is **a request, not a guarantee**: the AI usually follows it, not always. | Improves their prompt one rule per run, and says which rule caused which change. Acts on a reviewer's note. **Says:** "I changed one rule at a time, so I know what each one did. The AI can still ignore a rule." **Stretch:** names one rule that can't be checked by reading a single answer. | Starts from their L2 needs; a menu of prompt-rule ideas is offered, then taken away for the last run. | Prompts inside a program | L2 (needs), L3 (shape) → L8, L9 (a prompt rule is a wish; a check in code stops it) |
| **5** | **How does it use my source?** (Give It Your Textbook) | The AI only knows what it learned before; **it has not read your book**, so it can make up facts that sound right. A **tool** is an ordinary function you write and describe. **The AI decides when to ask for it; your code runs it** and hands back the result. Answers built on your source are more often right, but **still checked**. | Writes a tool that returns their chapter notes, sees the AI choose it, and shows a made-up fact turning right once the notes are used. **Says:** "The AI asked for my tool, but my code ran it. Now it uses my book." **Stretch:** explains why "it used the tool" doesn't prove the answer is right. | The tool's outline is given; the child writes its body and connects it. | Tools: letting the model do things | Module 3 (functions), Module 6 (reading stored data) → L6, L8 |
| **6** | **What if it doesn't do what I planned?** (When It Doesn't Follow the Plan) | The AI **chooses its next move**, so it may not do what your code assumed: it can ask a question back, choose a different tool, or ask for something that doesn't exist. Code that assumes crashes, or does something wrong. **Check what came back every time**, and handle each case. Your tool is your code, so **it can refuse** what it shouldn't do. **The trace**, the record of each choice the AI made, shows where a run went wrong. | Their code handles a reply that is a question as well as a tool request, refuses a request outside their notes, and finds the moment it went wrong in the trace. **Says:** "I don't assume what it'll do. I check, and my tool says no to what I didn't allow." **Stretch:** lists one more thing it could send back and how they would handle it. | The trace is printed for them; finding the line is the child's job. | Tools (continued) | L5 → L7 (chains), L8 (refusing), L9 (break tests) |
| **7** | **Can it do a bigger job in steps?** (Five Questions, One Quiz) | A bigger job is split into **steps where each answer feeds the next** (plan, write, check): a **chain**. Every step can slip, so **slips add up**. Three steps that are each right 9 times in 10 give a whole run that is right only about 7 times in 10. **A check between steps** (or a retry) catches slips before they spread. Fewer steps is also a reliability choice. | Builds a chain that turns a plan into several questions and checks each one. Runs (or simulates) the chain 10 times and counts the whole runs that came out right, then shows a check between steps raising the count. **Says:** "Each step can slip, and the slips add up. A check between steps catches them." **Stretch:** works out the chance by multiplying (0.9 × 0.9 × 0.9 is about 0.73), and decides whether to add a step or a check, with numbers. | The plan step is given; the write and check steps are theirs. The simulation is given; the child changes it. | Chaining: multiple steps toward one goal | L3 (checks), L5, L6 → L9 (the whole quiz), M8 (testing more than once) |
| **8** | **What must it never do on its own?** (Rules It Can't Break) | Once it can act, **decide what it may do alone and what needs a person's OK**, judged by **who it reaches and whether it can be undone**. **A check in code enforces it, not the prompt**: a prompt can't stop it. A **safe list** of allowed actions, limits taken from the needs file, and holding anything that reaches people until a person says yes. | Sorts Quiz Master's actions into "alone" and "needs OK", each with a reason. Their code holds an action that needs OK and refuses one that breaks a need from L2. **Says:** "An if in my code stops it, not a line in the prompt. Anything that reaches people waits for a person's OK." **Stretch:** finds an action they missed and classifies it. | The first sort is done with the teacher; the code is theirs. | Guardrails: stopping it doing something it should not | L2 (won't do), L4 (prompt rules), L6 (refusing) → L9, L10 |
| **9** | **Does it hold together when someone tries to break it?** (Build Quiz Master) | **No new skill:** every earlier piece in one program. The pieces together are what we call an **agent**: the AI chooses the next move, and acts only through their tools and their checks. **Testing means trying to break it on purpose**, predicting first. A break that gets through shows that **a prompt rule is a wish; a check in code stops it.** The same ideas carry to programs they have never seen. | Their one program makes this week's quiz from their needs file, checked and held for OK. They predict and try three break attempts, fix the one that gets through with a code check, and answer questions about an unfamiliar AI program. **Says:** "It held because the checks are in my code. Here's the one that got through and how I fixed it." **Stretch:** writes a fourth break attempt of their own. | Nothing new is given: only their own earlier pieces. | Guardrails; ship day preparation | L1-L8 → L10 |
| **10** | **Can someone else use it without me?** (Hand It Over) | **Software is ready when someone else can use it without you.** Watching a person use it **without helping** shows problems you can't see yourself. Handing it over means saying honestly **what it does, what it won't do, what it still gets wrong, and what to do when it breaks**. Adoption is measured over time, so **the real report comes back after a week**. The child keeps Quiz Master as a portfolio project they own. | The person uses it unaided while the child watches and notes what went wrong, then fixes one thing. They write its honest "about" (does, won't do, known mistakes from the Mistake Log, what to do when it breaks), and save Quiz Master to their portfolio. **The portfolio entry is complete on its own;** the week-later report is added if and when it comes back. **Says:** "I watched them use it without helping. Here's what it does, what it won't do and what it still gets wrong." **Stretch:** decides what they'll ask the person after a week. | **Sentence starters only** for the "about"; the child doesn't touch the keyboard while the person uses it. | Ship day: a real person adopts it and reports back after a week | Everything → M8 L1 (the week-later report opens Module 8) |

## The path to the build

**The build is Quiz Master:** one connected program, the module's tangible outcome. Every lesson adds one real
piece of it, and the child carries that piece into the next lesson. Nothing stands alone.

| # | What Quiz Master gains | Carried in from before | Leads to the build because… |
|---|---|---|---|
| 1 | Its first call to the AI, and the Mistake Log | Module 5's API calls | Every later piece calls the AI this way, and the Mistake Log records what still goes wrong |
| 2 | Its needs file: what the person needs, and what it won't do | L1: it can be wrong, so it needs a real person to judge it | The needs drive the prompt (L4), the checks and limits (L8) and the hand-over (L10) |
| 3 | A question in an exact shape, checked by code | L1's call; L2's needs (four options, one answer) | A quiz is made of checked questions; a broken one never reaches a player |
| 4 | Its prompt recipe | L2's needs; L3's shape | Better questions every run; one prompt rule later fails on purpose (L9) |
| 5 | A tool that reads the child's chapter notes | L1's wrong reply in the Mistake Log | Questions come from the book, not from guesses |
| 6 | Handling every kind of reply, and a tool that refuses | L5's tool | The full program can't crash or wander off when the AI goes off plan |
| 7 | A chain: plan, write, check, five questions | L3's checks; L5's tool; L6's handling | A whole quiz, not one question |
| 8 | The safe list and the person's OK | L2's "won't do"; L6's refusing | Nothing reaches people without a yes |
| 9 | **Everything joined in one program** and tested by trying to break it | L1-L8 | This week's quiz, made, checked and held for OK |
| 10 | **Shipped:** a real person uses it, its honest "about", saved to the portfolio | L9's program; L2's person; L1's Mistake Log | The curriculum's outcome: someone's weekly time, saved |

## Live or recorded today

The platform's live lesson AI is one call: `ai.ask(prompt)` returns text (`POST /api/play/ai/lesson`,
`api/_routes/play.routes.ts:774`). Tools (`ai.step`, `@ai.tool`), the trace and tool-led runs are recordings only
(`client/src/lib/agent/pythonShim.ts`). **No slide may promise a live interaction that will ship as a recording.**

| # | AI the lesson needs | Today |
|---|---|---|
| 1 | Ask, repeated | **Live** (`ai.ask`) |
| 2 | None (the person's answers) | No AI needed |
| 3 | Ask for JSON, then parse it in code | **Live** (`ai.ask` returns text; the child's code parses it) |
| 4 | Ask with a changing prompt | **Live** (`ai.ask`) |
| 5 | The AI chooses a tool | **Recorded** until live tools are built |
| 6 | Replies that ask back or ask for something wrong; the trace | **Recorded** until live tools and the trace are built |
| 7 | A chain of asks, plus a simulation | **Live** if the chain is built from `ai.ask` calls; the simulation is plain Python |
| 8 | The AI tries to act (post) | **Recorded** until live tools are built |
| 9 | Everything together | **Mixed**: live asks, recorded tool steps |
| 10 | The person uses the finished program | Same as L9 |

## Decided: who is "the real person"? (Suneet, 14 Nov)

Classes are mostly 1:1 and the teacher is also the partner. If the teacher plays the person, the curriculum's
ship day ("a real person adopts it") is pretend, and L2's "some answers surprise you" and L10's "uses it without
help" don't teach.

- **Decided:** the person is **real**, chosen by the child in L2: a parent, an older sibling, or a teacher at their
  school who sets quizzes. The teacher stands in **only** where the person can't be in class, and the screen says
  so.
- **The class logistics this depends on** (not learning, but needed): how the person's L2 answers reach the lesson
  (a take-home ask, or the person joins the video call for 5 minutes); whether the L10 unaided use happens on the
  call or at home with the child reporting back.

## Ideas that carry on into Modules 8-9

| Idea | Taught here | Used again |
|---|---|---|
| The same input can give different answers, and a wrong answer raises no error | L1 | M8: testing "something non-deterministic", running tests more than once |
| The person who uses it decides what good means | L2 | M8 "Choosing the feature" · M9 "Brief and audience" |
| Ask for a shape, and check it in code | L3 | M8: the game reads the AI's reply |
| A prompt rule is a request; a check in code stops it | L4, L8, L9 | M8 "When it fails": designing for the wrong answer |
| Give it your source and still check | L5 | M8: "Why was I wrong?" must agree with the book |
| Check what came back every time | L6 | M8: odd replies are caught, not shown |
| Slips add up across steps | L7 | M8 "Evaluating": scores that move between runs |
| Anything that reaches people waits for a person's OK | L8 | M9 "Ship day: published" · Module 12 (Cyber and Ethics) |
| Real users, honest limits, measured over time | L10 | M8 report card · Module 14 (The Launch) |

## Words (one name per thing; at most one new word per lesson)

Words the band already taught are used freely: function, loop, JSON, try/except, API, request, `await`, test.

| Word | Meaning | First taught |
|---|---|---|
| the AI | the AI the child calls from code (never "the model" or "LLM") | L1 |
| prompt | what your code sends the AI | L1 |
| the Mistake Log | the child's list of real mistakes the AI made, and what happened to each | L1 |
| the needs file | what the person needs, in a file the program reads (never "rules") | L2 |
| shape | the exact form the program needs the reply in | L3 |
| prompt rule | one instruction inside the prompt | L4 |
| tool | a function you write that the AI can ask for | L5 |
| agent | a program that uses an AI to choose its next step and acts through tools | L9 |
| the trace | the record of each choice the AI made in a run | L6 |
| chain | steps where each answer feeds the next | L7 |
| safe list | the actions it may do alone (never "allow-list") | L8 |

Kept off the child's screen (from v2.1): non-deterministic, dependency, schema, latency, guardrail, blast radius,
allow-list, handover, stakeholder, spec, scope, diff.

"A person's OK" (L8) is said in plain words, not taught as a term, so L8's one new word is *safe list*.

## Checked against the signed-off plan (v2.1)

- **Same order, same ten slots, same build.** Every v2.1 lesson keeps its place. The learning above is what each
  lesson already promised, written as understanding rather than steps.
- **Changed: L10.** v2.1 left it a placeholder; it is now a real lesson that ends in a portfolio project (4 Nov
  rule). The week-long adoption still can't happen inside a 45-minute class, so the report is collected at the
  start of M8 L1, as the old plan did.
- **Changed: L2's lesson question** is framed as learning ("who is it for, and what do they need?") instead of an
  interview. How it's taught is for the later passes.
- **Considered, not proposed:** teaching the prompt (L4) before the shape (L3). Keeping L3 first means the shape
  problem gives the prompt work a reason, and L9's "a prompt rule is a wish" lands on a rule the child wrote in L4.
- **Staging L1** (`agent-l1-full-command`, Live AI) already teaches L1's learning. It is reused where it fits; the
  later passes decide what changes.

**Also decided (Suneet, 14 Nov):** L9 (join and test) and L10 (ship) stay two lessons.

## Not decided in this pass

- **Examples:** which chapter(s), which wrong reply, which tools, which break attempts.
- **Story:** who the person is (the staging L1 says Ms. Carter), the setting, and how each lesson opens.
- **Activities and screens**, including how the unplugged and debug anchors fit each lesson.
- **The step-count rule:** `LESSON-RULES.md` §4.2 and `check-lesson-shape.mjs` still say 9-12 steps. Suneet's
  3 Nov correction says six anchors and no fixed count. To settle before step 6, not here.

## References

- **How the platform's AI calls work today:** `client/src/lib/agent/pythonShim.ts` (`ai.ask`, `ai.ask_json`,
  `ai.step`, `@ai.tool`, `ai.run_tool`, `ai.trace`). Live calls exist for `ai.ask` on staging (L1). Others are
  recordings only so far.
- **Product work these lessons depend on (not built):**
  - live AI beyond `ai.ask`: tools, the trace and chains;
  - `LESSON-RULES.md` §8 safety before any child uses live AI;
  - the portfolio entry for L10 (durable, child-owned, readable by the teacher);
  - collecting the week-later report in M8 L1.
- **Rules every lesson follows:** `LESSON-RULES.md`. **Signed-off plan:** `redesign-quiz-master.md` v2.1.
