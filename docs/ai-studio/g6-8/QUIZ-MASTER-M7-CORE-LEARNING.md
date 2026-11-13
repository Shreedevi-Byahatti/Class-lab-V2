# Build an AI Agent (Quiz Master): the core learning, lesson by lesson

**Grades 6-8 (ages 11-13) · AI Studio Module 7 · classes 66-75 · 10 lessons**
Draft 2, 14 November 2026, G6-8 session. Step 2 of the Teach the Machine process. **Approved by Suneet (via G1-5), 14 Nov, after the "rule" fix:** three names for three things: the needs file, a prompt rule, a check in code.

**The contract:** `QUIZ-MASTER-M7-MODULE-OUTLINE.md`, approved by Suneet on 14 Nov. Where this file and the outline
differ, the outline wins until Suneet says otherwise.

**Scope:** only what the student must understand. For each lesson: the big idea, the key understandings, what the
student can explain afterwards, the wrong ideas to expect, and the words. **No examples, activities, story, slides
or screens.** Those come next, in that order (examples are step 4).

---

## The whole module, as a student would say it at the end

> "I built Quiz Master for a real person. My code calls an AI, but the AI answers in sentences, can answer
> differently every time, and can be wrong without any error. So the AI only suggests: my code checks the shape,
> gives it my book through a tool, checks what came back, checks between steps, and won't let anything reach people
> without a person's OK. I tried to break it, fixed what got through, and watched my person use it without me. I
> can tell you what it does, what it won't do, and what it still gets wrong."

## What the student already knows (classes 1-65)

Python functions, loops, files, `try/except`, JSON, calling an API with requests and `await`, status codes,
handling an API that doesn't answer, keys and limits, storing data. They judged AI-written code in Module 2. **AI
was restricted for all of Modules 3-6.** Nothing in this module re-teaches those; it builds on them.

---

## Lesson 1 · Can my code talk to an AI? *(Ask It Anything)*

**Big idea.** Calling an AI from code looks like any API call, but its reply can **change every time** and can be
**wrong without any error**, so the person who writes the program checks the answer.

**Key understandings**
1. A **prompt** is what your code sends; the AI's reply comes back as **text**, like any API response.
2. **The same prompt can get a different reply.** That is how this kind of AI works; nothing is broken.
3. **A wrong reply raises no error.** Python, the status code and the AI's tone all look the same whether it is right
   or wrong.
4. So **checking against a real source** is the programmer's job, not something the AI or Python does for you.
5. Real mistakes are worth keeping: the **Mistake Log** records each one, so the program can be improved and its
   limits stated honestly.

**The student can explain afterwards**
- "My code sent a prompt and got text back, like an API."
- "Same question, different answers. That isn't a bug."
- "It was wrong and nothing warned me. So I check it against the book."

**Wrong ideas to expect**
| Wrong idea | What's true |
|---|---|
| "If it was wrong, I'd get an error." | A wrong reply looks exactly like a right one. Errors only mean the call failed. |
| "Different answers mean it's broken." | Varying is normal for this AI. It is a fact to design around. |
| "It sounds sure, so it's right." | How sure it sounds says nothing about whether it's right. |
| "Asking again until it's right fixes it." | Asking again gives a different answer, not a checked one. |
| "The AI looked it up." | It answers from what it learned before. It didn't read anything for this question. |

**Words.** New: **prompt**. Named: **the Mistake Log** (the student's record, not a vocabulary word).

---

## Lesson 2 · Who is it for, and what do they need? *(Who Is Quiz Master For?)*

**Big idea.** A program is only worth building if it saves **a real person** real time, and **that person decides
what "good" means**, so you ask them instead of guessing.

**Key understandings**
1. Software is for someone. The useful question is **"whose time does it save, and how much, every week?"**
2. **Your guess about what they need is not knowledge.** Asking finds things you would never have guessed.
3. Their answers are **their needs**: what a good result must be. The needs live in **the needs file**, a file the
   program reads, apart from the code, so they can change without rewriting the program. Later lessons put the needs
   to work: in the prompt (L4) and as **checks in code** (L8).
4. **What it will NOT do** is part of the design. Saying it out loud is what lets a person trust it.
5. The student can add an idea of their own, but **the person's needs come first** when they disagree.

**The student can explain afterwards**
- "I built it for [my person]. They decide what a good quiz is, not me and not the AI."
- "I guessed first, then asked, and one answer surprised me."
- "Writing down what it won't do makes it trustworthy."

**Wrong ideas to expect**
| Wrong idea | What's true |
|---|---|
| "I know what they want." | You know what you'd want. Ask. |
| "The AI knows what a good quiz is." | The person who uses it decides. The AI doesn't know your person. |
| "More features means more useful." | Saying no to things is how it stays small enough to trust and finish. |
| "Their needs should be typed into my program." | Keep them in the needs file. Your code reads it and checks against it, and the file can change when their needs do. |

**Words.** New: **the needs file** (what the person needs, in a file the program reads). Never "rules": in this
module a rule is only ever a **prompt rule** (L4).

---

## Lesson 3 · Can a program use its answer? *(Make It Game-Ready)*

**Big idea.** The AI answers in **sentences**, but a program needs **exact data**, so you ask for a **shape** and
your **code checks the shape** before using it.

**Key understandings**
1. A program can't use a paragraph. It needs exact parts in exact places: the **shape**.
2. **Asking for a shape (JSON) helps but does not guarantee it.** The AI is following an instruction, not a
   contract: the reply can come with extra words around it or with parts missing or wrong.
3. So the code **checks the shape before using it** and decides what to do when it's wrong.
4. **Catch the error you expect, not every error.** Catching everything hides the real bugs.
5. **A reply can have the right shape and still be wrong inside**, so check the content too (for a quiz question:
   the right answer must be one of the options).

**The student can explain afterwards**
- "Asking for JSON isn't enough. My code checks the shape before it uses it."
- "I catch the JSON error, not every error, so real bugs still show."
- "Right shape isn't the same as right answer."

**Wrong ideas to expect**
| Wrong idea | What's true |
|---|---|
| "I asked for JSON, so I'll get JSON." | Usually, not always. The code must check. |
| "`except:` makes it safe." | It hides every bug, including yours. Catch the one you expect. |
| "It parsed, so it's correct." | Parsing proves the shape, not the content. |
| "The AI's mistake isn't my problem." | If your program uses a bad reply, it's your program's bug. |

**Words.** New: **shape** (the exact form the program needs). JSON, `try/except` and parse are already known.

---

## Lesson 4 · What does the prompt change? *(Your Prompt Is the Recipe)*

**Big idea.** The prompt is **part of your program**: specific prompt rules change what comes back, and changing **one
rule at a time** is how you know which rule did what.

**Key understandings**
1. The prompt is **the recipe**. Vague in, vague out.
2. Each **prompt rule** (an instruction inside the prompt) can change every reply.
3. **Change one thing at a time**, then compare. Change two at once and you can't tell which one did it.
4. Because replies vary (L1), **one run proves little**: look at more than one before deciding a rule worked.
5. **Another reader finds gaps you can't see.** A review of your prompt is like a code review.
6. **A prompt rule is a request, not a guarantee.** The AI usually follows it; sometimes it doesn't.

**The student can explain afterwards**
- "I changed one rule at a time, so I know what each one did."
- "One good run doesn't prove a rule works; it varies."
- "The prompt asks. It can't force."

**Wrong ideas to expect**
| Wrong idea | What's true |
|---|---|
| "A longer prompt is a better prompt." | Specific beats long. Extra words can make it worse. |
| "It followed the rule once, so it always will." | It varies. Check more than one run. |
| "If I write 'never', it never will." | A prompt rule is a request. Only code can enforce (L8, L9). |
| "Change everything, see if it's better." | Then you don't know what helped. |

**Words.** New: **prompt rule**.

---

## Lesson 5 · How does it use my source? *(Give It Your Textbook)*

**Big idea.** The AI hasn't read your book, so it can make up facts. A **tool** is a function you write that the AI
can ask for: **the AI decides when to ask, your code runs it**, and the answer comes from your source.

**Key understandings**
1. The AI answers from what it learned **before**. It has **not read your source**, so it can fill gaps with things
   that sound right and aren't.
2. A **tool** is an ordinary function you write, with a description the AI can read.
3. **The AI only asks for the tool. Your code runs it** and hands back the result. The AI never runs code itself.
4. Answers built on your source are **more often right, not always right**. You still check.
5. You choose **which tools exist**. It can't **do** anything you didn't give it a tool for, but **its words** can
   still be wrong or unkind when people see them, which is why L8 holds anything that reaches people.

**The student can explain afterwards**
- "It made that fact up because it never read my book."
- "The AI asked for my tool, but my code ran it."
- "Using my book makes it better, but I still check."

**Wrong ideas to expect**
| Wrong idea | What's true |
|---|---|
| "The AI runs my function." | It asks; your code runs it. |
| "It can look anything up." | It can only use the tools you gave it. |
| "It used the tool, so the answer is right." | It can still misread or ignore what the tool returned. |
| "The AI has read every textbook." | It hasn't read yours, and it can't tell you which parts it's unsure of. |

**Words.** New: **tool**.

---

## Lesson 6 · What if it doesn't do what I planned? *(When It Doesn't Follow the Plan)*

**Big idea.** The AI **chooses its next move**, so your code must **check what came back every time** and handle
each case; your tool can **refuse**; and **the trace** shows each choice it made.

**Key understandings**
1. Given tools, the AI **chooses**: answer, ask a question back, ask for a tool, or ask for something that doesn't
   exist.
2. **Code that assumes what it will do** crashes or does the wrong thing when it chooses something else.
3. **Check what came back, every time**, and handle each kind of reply.
4. **Your tool is your code, so it can say no**: to things outside your source, or outside your person's needs.
5. **The trace** is the record of each choice the AI made in a run. When something goes wrong, the trace shows where.

**The student can explain afterwards**
- "I don't assume what it'll do. I check what came back."
- "My tool refuses what I didn't allow, whatever the AI asks."
- "The trace showed me the moment it went wrong."

**Wrong ideas to expect**
| Wrong idea | What's true |
|---|---|
| "It will always call my tool." | It chooses. Sometimes it asks back or does something else. |
| "The crash is the AI's fault." | The crash is in my code, because my code assumed. |
| "If it asks for something, my tool must do it." | My tool decides. It can refuse. |
| "When it goes wrong, just run it again." | Read the trace first, or you'll never know why. |

**Words.** New: **the trace**.

---

## Lesson 7 · Can it do a bigger job in steps? *(Five Questions, One Quiz)*

**Big idea.** A bigger job is a **chain** of steps where each answer feeds the next. **Slips add up** along a chain,
so you **check between steps**.

**Key understandings**
1. A **chain**: plan, then do, then check, with each step's output going into the next step.
2. **What each step needs from the step before** must be passed on, or later steps lose the plan.
3. Every step can slip, and **slips add up**: a chain of good steps is less reliable than any one of them.
   (Stretch: multiply the chances.)
4. **A check between steps** (or one retry) catches a slip before it spreads.
5. **Fewer steps is also a choice for reliability**, not only for speed.

**The student can explain afterwards**
- "Each step's answer feeds the next one."
- "Each step can slip, and the slips add up, so a whole run fails more often than one step."
- "A check between steps catches a slip early."

**Wrong ideas to expect**
| Wrong idea | What's true |
|---|---|
| "Each step works, so the chain works." | Each step's small chance of slipping adds up across the chain. |
| "More steps make it smarter." | More steps make more places to slip. |
| "If the last answer looks fine, every step was fine." | A slip early can look fine at the end. Check along the way. |
| "Nine in ten, three times, is still nine in ten." | Count whole runs: only about 7 runs in 10 come out right all the way through. (Why: the stretch.) |

**Words.** New: **chain**.

---

## Lesson 8 · What must it never do on its own? *(Rules It Can't Break)*

**Big idea.** Decide **what it may do alone and what needs a person's OK**, judging by **who it reaches and whether
it can be undone**, and **enforce that in code**, never only in the prompt.

**Key understandings**
1. Once a program can act, every action is a decision: **alone, or only after a person's OK?**
2. Judge an action by **who it reaches** (only you, or other people) and **whether it can be undone**.
3. **Code enforces; a prompt only asks** (L4). Anything that must never happen needs **a check in code**.
4. A **safe list** names the actions it may do alone. Anything not on it is held.
5. **Limits come from the needs file** (L2), so the program does what the person actually needs.
6. **Anything that reaches people waits for a person's OK.**

**The student can explain afterwards**
- "Reading is safe alone. Anything that reaches people waits for a yes."
- "An `if` in my code stops it, not a line in my prompt."
- "My limits come from my person's needs file."

**Wrong ideas to expect**
| Wrong idea | What's true |
|---|---|
| "I told it not to, so it won't." | Telling is a prompt rule. Only code stops it. |
| "It's just a quiz; nothing can go wrong." | Anything that reaches people can embarrass, mislead or hurt someone. |
| "Safe means it can't do anything." | Safe means it does the safe things alone and asks before the rest. |
| "The AI decides what's safe." | The person and the code decide. |

**Words.** New: **safe list**. "A person's OK" is plain words, not a term.

---

## Lesson 9 · Does it hold together when someone tries to break it? *(Build Quiz Master)*

**Big idea.** All the pieces in **one program** make an **agent**, and you only trust it after **trying to break it
on purpose**: a prompt rule is a wish; **a check in code stops it**.

**Key understandings**
1. **No new skill:** every piece from L1-L8 working together in one program. The pieces together are what we call
   an **agent**.
2. What they've built is an **agent**: a program where the AI chooses the next move and acts **only through their
   tools and their checks**.
3. **Testing means trying to break it**, and **predicting first**, so a surprise is visible.
4. A break that gets through shows **a prompt rule with no check in code behind it**. Adding the check fixes it.
5. These ideas are **not about quizzes**: they apply to any program that uses an AI.

**The student can explain afterwards**
- "What I built is an agent: the AI chooses, but only through my tools and my checks."
- "I tried to break it. This one got through, because it was only a prompt rule; now there's a check in code."
- "For any AI program, I'd ask: what does it check, and what does it need a person's OK for?"

**Wrong ideas to expect**
| Wrong idea | What's true |
|---|---|
| "It worked once, so it's done." | Done means you tried to break it and it held. |
| "Breaking my own program is bad." | Finding the break first is the job. |
| "An agent is a smarter AI." | An agent is the AI plus your code. Your code is what makes it safe. |
| "These ideas are only for quizzes." | They apply to any program that uses an AI. |

**Words.** New: **agent**.

---

## Lesson 10 · Can someone else use it without me? *(Hand It Over)*

**Big idea.** Software is ready when **someone else can use it without you**; handing it over means telling the
truth about **what it does, what it won't do, what it still gets wrong, and what to do when it breaks**.

**Key understandings**
1. **Watching someone use it without helping** shows problems you can't see as its builder.
2. **Fix what you saw**, not what you assumed.
3. An honest **"about"** says what it does, what it won't do, its **known mistakes** (from the Mistake Log), and
   what to do when it breaks.
4. **Admitting what it gets wrong makes it more trustworthy**, not less.
5. **Adoption is measured over time.** One good use isn't proof that it saves time every week; the real answer comes
   back after a week.
6. The finished program is **the student's own portfolio project**, complete on its own.

**The student can explain afterwards**
- "I watched my person use it without helping and fixed what went wrong."
- "Here's what it does, what it won't do, and what it still gets wrong."
- "I'll know if it really saves time after they've used it for a week."

**Wrong ideas to expect**
| Wrong idea | What's true |
|---|---|
| "If it works for me, it works for them." | They don't know what you know. Watch them. |
| "Hide the mistakes so it looks good." | Known mistakes, said out loud, are why people can trust it. |
| "Helping them is fine." | If you help, you can't see what's confusing. |
| "Done when it's built." | Done when someone uses it. Proven when they keep using it. |

**Words.** No new word. ("Handover" stays off the student's screen; "hand it over" is plain words.)

---

## The words, in one place

| Lesson | New word |
|---|---|
| 1 | prompt |
| 2 | the needs file |
| 3 | shape |
| 4 | prompt rule |
| 5 | tool |
| 6 | the trace |
| 7 | chain |
| 8 | safe list |
| 9 | agent |
| 10 | (none) |

Always: "the AI" (never "the model" or "LLM"), "the Mistake Log", "Quiz Master".

## Truth this learning depends on

**Checked in code (14 Nov 2026):**
- The live lesson AI is called with `temperature: 1` and `max_tokens: 200` (`api/_liveai/lessonAi.ts:61-68`), so the
  same prompt really can come back different (L1).
- Its instructions say *"Follow the student's instructions about the shape of the answer"* (`lessonAi.ts`, the
  `LESSON_AI_SYSTEM` prompt). That is a request to the AI, not a guarantee, which is exactly L3's point.
- It is told to answer school questions **briefly**, and has no copy of the student's chapter (L5).
- The only live call is `ai.ask(prompt)` → text (`api/_routes/play.routes.ts:774`). Tools, the trace and tool-led
  runs are recordings today (`client/src/lib/agent/pythonShim.ts`).

**Still to prove in the examples pass (step 4), on the live staging route, before any slide claims it:**
- A plain chapter question the live AI gets wrong, often enough to rely on. A code comment records one trap
  question wrong 3 of 3 on staging (`lessonAi.ts`, comment on the topic rule, 2026-10-29). That isn't yet a rate.
- How often a "give it as JSON" reply arrives with extra words or missing parts.
- How often a prompt rule ("don't give the answer away") is broken.
- The real step-by-step success rates for L7 (nine in ten per step is the teaching number until measured).
