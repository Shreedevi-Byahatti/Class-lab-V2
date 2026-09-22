# Module 7 · Build an AI Agent — lesson outline

**Classes 66-75 · 10 lessons · 45 minutes each · Grades 6-8**

> **Ships:** an agent that automates a real task and saves somebody real time
> each week. **Ship day: a real person adopts it and reports back after a week.**

Framing, calibration and the rules: [`DESIGN.md`](./DESIGN.md). Platform work:
[`engineering-track.md`](./engineering-track.md).

**The spine:** *you already know how to call an API. This one lies to you and
never returns an error. Engineer around that.*

**Portfolio project** (D1-D4): the running agent, **the Agent Card** — its
handover doc — and the week-later report. Built classes 73-75, with the Agent
Card created in L2 so it cannot be cut.

**Every lesson names what leaves the room that day** (D5, the churn window).

> **Not authorable yet.** The model bridge, structured output and tool calling
> do not exist. Each lesson names the capability it needs; the capability ships
> first. Grades 3-5 wrote specs against a surface that was never built and has
> been frozen at 5 of 9 lessons since.

---

### L1 · class 66 · **Full Command**

**The beat.** Fifty classes with AI restricted. Today it is switched on, and
the first thing they do is call it **from their own code**, not from a chat box.

**Engineering idea.** A model is a dependency you call. And then: run the
identical call three times and get three different answers. Nothing is broken.
The API contract they have trusted since module 5 does not hold here.

**They do.** `ask("...")` from Python. Print the response. Loop it three times,
diff the outputs. Then a deliberate one: ask it something factual they can
check, and catch it being confidently wrong.

**Named here.** *Non-determinism · temperature (one line) · the model as an
untrusted dependency.* And the band's ethic, once: **Junior will not write your
code; the model in your program will do anything you ask, and you own the
result.**

**Gate.** Three runs captured and the differences described in their own words.
Gate is on their code and their observation, never on what the model said (R2).

**Leaves the room.** A screenshot of three different answers to one identical
question.

**Needs.** `classlab.ai.ask()` from Pyodide · call ceiling · hard timeout.

---

### L2 · class 67 · **Text Is Not Data**

**The beat.** Their program cannot use a paragraph. It needs a field.

**Engineering idea.** Structured output. Ask for JSON, get JSON **plus an
apology sentence wrapped around it**. Define a schema, validate, retry once,
then fail loudly. This is their module-3 exception handling against a caller
that is wrong without ever erroring.

**They do.** Write a schema. Parse. Then run against the cassette's malformed
responses — trailing prose, a missing field, a number as a string — and make
the parser survive all of them.

**★ The Agent Card is created here.** One line to start: *what this agent is
for.* It is on screen for the rest of the module and grows every lesson.

**Named here.** *Schema · validation · retry · fail loudly rather than
silently.*

**Gate.** Their parser handles every malformed fixture in the cassette. Fully
deterministic, runs offline in CI (R1).

**Leaves the room.** The Agent Card, line one. A passing parse of a response
that broke it ten minutes ago.

**Needs.** `ask_json(schema)` **that can also return a bad response** — the
failure path is the lesson, so the API must not hide it. The cassette layer.

---

### L3 · class 68 · **The Prompt Is Source Code**

**The beat.** The prompt is not a message. It is an artifact in their repo:
versioned, diffed, reviewed.

**Engineering idea.** A system prompt is code. Change one line, measure what
moved. They have reviewed code since module 2 — now they review a prompt with
the same eye: is it specific, is it testable, does it say what to do when
unsure.

**They do.** Take a vague prompt and a sharp one, run both over the same
cassette inputs, and tabulate the difference. Then write v2 of their own and
record what changed and why.

**Named here.** *System prompt · prompt versioning · specificity.*

**Gate.** Two prompt versions saved with a written reason for the change, and
the output difference recorded.

**Leaves the room.** A before/after diff of their prompt and its effect.

---

### L4 · class 69 · **Give It Hands** — the centrepiece

**The beat.** Until now it could only talk. Now it can do.

**Engineering idea.** Tool calling. They write an ordinary Python function.
They describe it to the model. **The model decides to call it**, the runtime
runs it, and the result goes back. The first time a child watches the model
choose their function is the module's best moment — protect it.

**They do.** Register one tool (something real and checkable —
`get_time(city)`, `word_count(text)`). Watch the trace: the model's decision,
the arguments, the return, the final answer. Then register a second tool and
watch it choose between them.

**Named here.** *Tool · function calling · the trace.*

**Gate.** A tool registered, called by the model, and the trace read back
correctly — which tool, which arguments, why.

**Leaves the room.** A 20-second clip of the model calling their function.
(The single most parent-legible artifact in the whole module.)

**Needs.** Tool registration + dispatch in the Pyodide sandbox + **the trace
view**, without which L5 and L6 are unteachable.

---

### L5 · class 70 · **The Wrong Tool** — *the debugging lesson*

**The beat.** It calls the wrong tool. It passes a city where a number goes.
It invents a tool that does not exist.

**Engineering idea.** **Treat the model as an untrusted caller.** Validate
every argument at the boundary; handle the unknown-tool case; never let a
hallucinated argument reach the function body. This is a genuine security habit
and the one that carries furthest.

**They do.** Run against the cassette's misbehaviours, which arrive guaranteed
(R1), and harden the boundary until every one is caught and reported.

**Named here.** *Argument validation · boundary · untrusted input.*

**Gate.** Every bad fixture is caught, named and handled. No crash, no silent
pass.

**Agent Card gains:** *what it may touch.*

**Leaves the room.** A log of four caught misbehaviours.

---

### L6 · class 71 · **Chaining, and Why It Decays**

**The beat.** One call is a toy. An agent plans, acts and checks.

**Engineering idea.** Multi-step work — and then the arithmetic that explains
every failed agent demo they will ever see: **90% reliable, four steps, is
66%.** Reliability is multiplicative. In band, and load-bearing.

**They do.** Build a three-step chain. Measure each step's reliability over the
cassette. Compute the chain's. Then reduce the step count and watch the number
move.

**Named here.** *Chain · compounding error · fewer steps is a reliability
decision.*

**Gate.** A working chain plus their own computed end-to-end reliability, with
the arithmetic shown.

**Leaves the room.** Their reliability calculation — the line a parent can be
told: *"she worked out her agent was only 66% reliable and made it simpler."*

---

### L7 · class 72 · **Guardrails**

**The beat.** It can act now. What must it never do?

**Engineering idea.** Allow-lists, argument bounds, a spend ceiling, a kill
switch, and **the approval gate** — which actions must stop and ask a human?
Blast radius as a design input. Their "keys and limits" habit from module 5,
with teeth.

**They do.** Classify their own tools: safe to run · needs confirmation · never
automatic. Implement the gate. Then attack their own agent with the cassette's
adversarial inputs and see what gets through.

**Named here.** *Guardrail · approval gate · blast radius · kill switch.*

**Gate.** Every tool classified with a reason, the approval gate implemented,
and the adversarial fixtures blocked.

**Agent Card gains:** *what it will refuse to do on its own.*

**Leaves the room.** The tool classification table.

---

### L8 · class 73 · **Find the Real Task** — ship begins

**The beat.** Whose time are you actually saving? Name them.

**Engineering idea.** Problem selection and scope discipline. Interview a real
person — **default: a family member** (D6) — about something that wastes their
time every week. Then cut it down to what can ship in two classes.

**They do.** A structured interview (what do you do, how often, how long, what
is annoying). Write the one-sentence job. Scope: what is in, what is out, what
would be nice and is not happening.

**Named here.** *Scoping · the one-sentence job · out of scope is a decision.*

**Gate.** A named person, a one-sentence job, and an explicit out-of-scope list.

**Leaves the room.** The scoped brief, with a real name on it. *(This is also
the retention lever: the parent has now been consulted about the project.)*

---

### L9 · class 74 · **Build** — *peer code review*

**The beat.** Their agent. Their task. Their tools. Their guardrails.

**They do.** Build. The teacher is a reviewer, not a driver. **Studio practice:
a peer reviews their agent's tool boundary and gives three useful notes** —
exactly the skill module 2 taught, applied to someone else's agent.

**Gate.** The agent completes the real task end to end against its own fixtures,
and three review notes are received and answered (**taking a review without
defending** — module 2's hardest bullet).

**Leaves the room.** A working run, plus the review they received.

---

### L10 · class 75 · **Handover** — *demo day, ship day*

**The beat.** The person from L8 sits down and uses it **unaided**. The child
does not touch the keyboard.

**Engineering idea.** A handover is a document, not a demonstration. **The
Agent Card, completed**, is the deliverable: what it does · what it will not do
· what it costs · what to do when it breaks · who to tell.

**They do.** Watch someone else use their software without helping — the single
most instructive fifteen minutes in the module. Fix what that reveals. Hand
over the card.

**Gate.** The named person completes the task unaided, and the Agent Card is
complete with every section evidenced.

**Portfolio artifact.** The agent + the Agent Card, exported durably and
declared through `outputs` (D4).

**The week-later report.** Did they use it? How many times? Did it save time?
What broke? **This lands outside the 45 minutes** and is collected at the start
of module 8 lesson 1 — named here so it is not discovered late. It is what
converts *"an agent"* into the outcome the curriculum actually sells:
**somebody's time, saved, every week.**

**Leaves the room.** The Agent Card, and a photo or clip of a real person using
their software.

---

## Authoring checklist

1. **Cassette first.** Record the real responses — including the bad ones —
   author the fixtures, prove the lesson's outcome offline, *then* write the
   lesson.
2. **Every gate tests the child's code** (R2). A gate that depends on what the
   model said is rejected.
3. **Something leaves the room every lesson** (D5). It is listed above; if a
   redesign loses it, the redesign is wrong.
4. **The Agent Card exists from L2** and gains a line in L5, L7 and L10.
5. **Reserved for Grades 9-12:** retrieval, multi-step agent frameworks, prompt
   injection, drift, published benchmarks.
6. **Ship lesson capability first** (D3): the Agent Card, its export and the
   report-back surface are built before the middle lessons' tooling.
