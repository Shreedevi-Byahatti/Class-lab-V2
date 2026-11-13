// Lesson 6 learning deck: "What if it doesn't do what I planned?" (When It Doesn't Follow the Plan).
// Contract: ../../QUIZ-MASTER-M7-CORE-LEARNING.md, Lesson 6. Learning only: no story, no activities.
//   node lesson-06/build.mjs && node build-viewer.mjs lesson-06 && node shoot.mjs lesson-06
import { dirname } from "node:path";
import { fileURLToPath } from "node:url";
import { slide, eyebrow, h1, h2, p, code, k, s, f, cm, placeholder, footer, arrow, pathStrip, writeDeck, C, FONT } from "../lib.mjs";

const here = dirname(fileURLToPath(import.meta.url));
const S = [];
const add = (id, opts, inner, notes) => S.push({ id, html: slide(id, opts, inner, notes) });

const opt = (letter, t) => `<div style="display:flex;flex-direction:row;gap:32px;align-items:baseline"><p style="font-family:${FONT.head};font-size:52px;font-weight:700;color:${C.accent};width:56px">${letter}</p>${p(t, { size: 48, color: C.ink, weight: 600 })}</div>`;
const quote = (t) => p(`💬 ${t}`, { size: 46, color: C.ink, weight: 600 });
const logRow = (t, ans, col, n, top) => `<p style="position:absolute;left:128px;top:${top}px;width:1080px;font-size:46px;font-weight:600;color:${C.ink}">${t}</p>
<p data-build-in="pop ${n}" style="position:absolute;left:1240px;top:${top}px;width:560px;font-size:44px;font-weight:700;color:${col}">${ans}</p>`;
const numbered = (items, size = 52) => items.map(([n, t]) => `<div style="display:flex;flex-direction:row;gap:40px;align-items:baseline"><p style="font-family:${FONT.head};font-size:64px;font-weight:700;color:${C.accent};width:60px">${n}</p>${p(t, { size, color: C.ink, weight: 600 })}</div>`).join("\n");
const kind = (emoji, label, sub) => `<div style="display:flex;flex-direction:row;gap:44px;align-items:center"><p style="font-size:80px;line-height:1;width:100px">${emoji}</p><div style="display:flex;flex-direction:column;gap:4px">${p(label, { size: 48, color: C.ink, weight: 700 })}${p(sub, { size: 36, color: C.muted })}</div></div>`;

// 1 · cover
add("cover", { bg: C.bgB, gap: 28 }, `
<div style="flex:1"></div>
${eyebrow("Module 7 · Build an AI Agent · Lesson 6 of 10")}
${h1("What if it doesn't do what I planned?", 112)}
${p("Today Quiz Master handles every kind of reply, and its tool can say no.", { size: 44 })}
<div style="flex:1"></div>
${p("The ten pieces of Quiz Master", { size: 30, weight: 700, color: C.muted })}
${pathStrip(6, { size: 30 })}
`, `KEY: Today the students learn that the AI chooses its next move, so their code must check what came back.
SAY: Last time you gave the AI a tool. Today we find out what happens when it does not do what you planned. Piece 6 of 10.
TEACHER-ONLY: learning-only deck. Tools and the trace are RECORDED today, not live (outline, "Live or recorded today"). Say "a run" or "this run". Never promise the student will watch a live tool request.`);

// 2 · today
add("today", { bg: C.bgA, gap: 48 }, `
${h2("Today we will learn")}
<div style="display:flex;flex-direction:column;gap:36px;flex:1;justify-content:center">
${numbered([["1", "The AI chooses its next move."], ["2", "So your code checks what came back."], ["3", "Your tool can say no."], ["4", "The trace shows each choice it made."]])}
</div>
`, `KEY: Four things: it chooses, you check, your tool can refuse, and the trace shows the choices.
SAY: Read the four lines. Don't explain yet.
TEACHER-ONLY: these are key understandings 1 to 5. Understandings 2 and 3 are taught together as part 2.`);

// 3 · bridge
add("remember", { bg: C.bgB, gap: 32 }, `
${eyebrow("You already have this · Lesson 5")}
${h2("Your tool, and the plan we had")}
<div style="display:flex;flex-direction:row;gap:80px;align-items:center;flex:1">
${code([`step = ${k("await")} ai.${f("step")}(prompt)`, `result = ai.${f("run_tool")}(step.tool, step.args)`], { size: 40 })}
<div style="display:flex;flex-direction:column;gap:28px;max-width:640px">
${p("You wrote a tool. The AI asks, your code runs it.", { size: 42 })}
${p("This code <b style=\"color:" + C.bad + "\">plans</b> that it always asks.", { size: 42, color: C.ink, weight: 600 })}
</div>
</div>
`, `KEY: Recall Lesson 5's tool and its happy path. That code assumes the AI always asks for the tool.
ASK: In Lesson 5, who asks for the tool and who runs it? (The AI asks. My code runs it.) Is there any line here that handles the AI doing something else? (No.)
SAY: Today we test that plan.
TEACHER-ONLY: path to the build: carried in = Lesson 5's tool. ai.step and ai.run_tool are real names (client/src/lib/agent/pythonShim.ts). In a run today the AI's choice is a recording.`);

// 4 · it chooses
add("chooses", { bg: C.bgA, gap: 40 }, `
${h2("Given tools, the AI chooses")}
<div style="display:flex;flex-direction:column;gap:44px;flex:1;justify-content:center">
${kind("💬", "It answers in words", "no tool needed")}
${kind("❓", "It asks a question back", "it asks you for more")}
${kind("🔧", "It asks for your tool", "the plan we had")}
${kind("👻", "It asks for a tool you never wrote", "there is nothing to run")}
</div>
${p("A teaching picture, not a real result.", { size: 28, color: C.muted })}
`, `KEY: With tools available, the AI picks its next move. Only one of the four is the move we planned.
SAY: In Lesson 5 we saw it ask for get_notes. That is one choice. It can also answer in words, ask a question back, or ask for a tool that does not exist.
ASK: Which of the four did our code plan for? (Only the third.)
WATCH FOR "it will always call my tool": "It chooses. Sometimes it asks back or does something else."
TEACHER-ONLY: teaching picture. In the shim a step has a type: text (an answer or a question back), tool_call, json or error (pythonShim.ts, class Step). A question back is just text. These four moves are RECORDED in a run today. Say "in a run", not "you will see it live".`);

// 5 · predict
add("predict", { bg: C.bgB, gap: 32 }, `
${eyebrow("Predict first · write it down")}
${h2("The AI answers in words. What happens to this code?")}
<div style="display:flex;flex-direction:row;gap:96px;align-items:center;flex:1">
${code([`step = ${k("await")} ai.${f("step")}(prompt)`, `result = ai.${f("run_tool")}(step.tool, step.args)`, `${f("print")}(result)`], { size: 40 })}
<div style="display:flex;flex-direction:column;gap:28px">
${opt("1", "It prints the notes.")}
${opt("2", "It crashes.")}
${opt("3", "It skips the line.")}
</div>
</div>
`, `KEY: Everyone commits to a prediction first. A prediction is never marked.
DO: Read the three lines. Point out that the code never looks at what kind of reply came back. Everyone writes 1, 2 or 3, or shows fingers.
ASK one student: why? Don't correct yet.
TEACHER-ONLY: do NOT say the answer before the next slide. The real shim raises a TypeError here because step.tool is None for a reply in words (pythonShim.ts, run_tool). The traceback itself is a placeholder on the next slide until the examples pass records it.`);

// 6 · crash
add("crash", { bg: C.bgA, pad: "112px 128px 160px", gap: 28 }, `
${h2("Code that assumes, crashes")}
<div style="display:flex;flex-direction:column;gap:32px;flex:1;justify-content:center;align-items:flex-start">
${placeholder("the real error from a run where the AI answered in words", { w: 1500, h: 200, size: 32 })}
${p("The AI did what it was allowed to do.", { size: 46, color: C.ink, weight: 600 })}
${p("The crash is in your code. Your code assumed.", { size: 46, color: C.ink, weight: 600 })}
</div>
${footer("the real error message from a recorded run where the reply was words, not a tool request.")}
`, `KEY: The crash is a bug in our code, because our code assumed one kind of reply.
SAY: Here is what the run did. The AI answered in words, which is allowed. Our code expected a tool request and broke.
ASK: Whose line is the bug in? (Ours. We assumed.)
WATCH FOR "the AI broke it": "Answering in words is allowed. Our code did not plan for it."
PLACEHOLDER: the examples pass records the real traceback from a recorded run. Do not print a traceback that has not been recorded. A real shim message exists (run_tool needs a tool name when the step was not a tool call), but show what the recording gives.
TEACHER-ONLY: RECORDED run today.`);

// 7 · check what came back
add("check-every-time", { bg: C.bgB, gap: 32 }, `
${h2("Check what came back, every time")}
<div style="display:flex;flex-direction:row;gap:72px;align-items:center;flex:1">
${code([`step = ${k("await")} ai.${f("step")}(prompt)`, `${k("if")} step.type == ${s('"tool_call"')}:`, `    result = ai.${f("run_tool")}(step.tool, step.args)`, `${k("elif")} step.type == ${s('"text"')}:`, `    ${f("print")}(step.text)`, `${k("else")}:`, `    ${f("print")}(${s('"Not a kind I planned for"')})`], { size: 34 })}
${p("One branch for each kind of reply.", { size: 44, color: C.ink, weight: 600, extra: "max-width:520px" })}
</div>
`, `KEY: Look at step.type first, then handle each kind of reply in its own branch, including a branch for the ones you did not plan.
SAY: Same call. Now the code reads the kind before it does anything. Tool request, words, or something else, each has a branch. The last branch is for the surprises.
ASK: Why keep the else branch? (So an unplanned reply never crashes the program.)
STRETCH (outline): name one more thing it could send back and say how you would handle it.
TEACHER-ONLY: step.type values text, json, tool_call and error are real (pythonShim.ts). The code is longer than the usual six lines because the branches are the point; keep it at this size.`);

// 8 · invented tool
add("invented", { bg: C.bgA, gap: 32 }, `
${h2("Asked for a tool that does not exist")}
<div style="display:flex;flex-direction:row;gap:72px;align-items:center;flex:1">
${code([`${k("try")}:`, `    result = ai.${f("run_tool")}(step.tool, step.args)`, `${k("except")} ${f("KeyError")}:`, `    ${f("print")}(${s('"No such tool"')})`], { size: 38 })}
<div style="display:flex;flex-direction:column;gap:24px;max-width:560px">
${p("Catch the error you expect.", { size: 44, color: C.ink, weight: 600 })}
${p("Not every error.", { size: 40 })}
</div>
</div>
`, `KEY: If the AI names a tool you never wrote, run_tool raises KeyError. Catch that one error and handle it.
SAY: The AI can name a tool that is not there. Python tells us with a KeyError. We catch that one, and say no.
ASK: Why KeyError and not a bare except? (Lesson 3: a bare except hides real bugs, including ours.)
WATCH FOR "the program should just ignore it": "It should say so. Silent failure hides the problem."
TEACHER-ONLY: run_tool raises KeyError for an unregistered name (pythonShim.ts, run_tool). The shim does this on purpose so the child writes the handler. Recorded run today.`);

// 9 · check: whose fault
add("check-fault", { bg: C.bgB, gap: 36 }, `
${eyebrow("Check · hold up 1, 2 or 3 fingers")}
${h2("The program crashed on a reply in words. Whose bug?")}
<div style="display:flex;flex-direction:column;gap:36px;flex:1;justify-content:center">
${opt("1", "The AI's. It should have asked for the tool.")}
${opt("2", "Ours. The code expected one kind of reply.")}
${opt("3", "Python's. It should skip lines it cannot run.")}
</div>
<p data-build-in="pop 1" style="position:absolute;left:128px;bottom:88px;font-size:40px;font-weight:700;color:${C.good}">✓ 2. Our code did not plan for the AI's choice.</p>
`, `KEY: A crash caused by an unplanned reply is a bug in our code.
DO: Read the question. On "3, 2, 1", everyone shows fingers. Then reveal.
ANSWER: 2.
WATCH FOR 1 (the AI's fault): "The AI chooses. Our code has to cope with any choice." WATCH FOR 3 (Python's): "Python did what the code said. The code was the problem."
SHOWS IT BY (outline): handles a reply that is a question as well as a tool request. This check is the "says" half: "I don't assume what it'll do. I check what came back."`);

// 10 · tool refuses
add("tool-refuses", { bg: C.bgA, gap: 32 }, `
${h2("Your tool is your code. It can say no.")}
<div style="display:flex;flex-direction:row;gap:72px;align-items:center;flex:1">
${code([k("@") + "ai." + f("tool"), `${k("def")} ${f("get_notes")}(topic):`, `    ${k("if")} topic ${k("not in")} NOTES:`, `        ${k("return")} ${s('"No notes on that."')}`, `    ${k("return")} NOTES[topic]`], { size: 40 })}
<div style="display:flex;flex-direction:column;gap:24px;max-width:560px">
${p("Whatever the AI asks, your tool decides.", { size: 44, color: C.ink, weight: 600 })}
${p("Outside your notes? It refuses.", { size: 40 })}
</div>
</div>
`, `KEY: A tool is our code, so it can refuse. The AI asks; the tool decides.
SAY: The AI can ask for notes on any topic. Our tool only has notes on the topics in the chapter. If the topic is not there, the tool says no.
ASK: Who decides whether the notes are handed over? (My tool, my code.) Could we also refuse something the person's needs file says no to? (Yes. The same if-and-return works.)
WATCH FOR "if it asks, my tool must do it": "Your tool decides. It can refuse."
STRETCH: name one more thing the tool should refuse.
TEACHER-ONLY: helps Lesson 8, where the needs file turns into checks in code. Do not teach Lesson 8 here.
HELP TAKEN AWAY LATER: in the lesson the child writes the refusal; the tool shell is given.`);

// 11 · check: run or refuse
add("check-refuse", { bg: C.bgB, gap: 36 }, `
${eyebrow("Your turn · say it: run it, or refuse")}
${h2("The AI asks for notes. What does the tool do?")}
${logRow("A topic that is in your chapter", "run it", C.good, 1, 440)}
${logRow("A topic that is not in your chapter", "refuse it", C.bad, 2, 590)}
${logRow("A tool you never wrote", "catch KeyError", C.warn, 3, 740)}
`, `KEY: The tool runs what is allowed, refuses what is outside the notes, and a tool that does not exist is caught in code.
DO: One line at a time. Students say it aloud, then click to reveal.
LINE 1: run it. It is inside your notes.
LINE 2: refuse it. Say no, whatever the AI asks.
LINE 3: nothing to run. The except KeyError branch catches it.
WATCH FOR "refuse means crash": "Refuse means return a clear 'no'. The program keeps going."
SHOWS IT BY (outline): refuses a request outside their notes. Says: "My tool says no to what I didn't allow."`);

// 12 · the trace
add("trace-is", { bg: C.bgA, pad: "112px 128px 160px", gap: 28 }, `
${h2("The trace: a record of each choice")}
<div style="display:flex;flex-direction:column;gap:32px;flex:1;justify-content:center;align-items:flex-start">
${code([`${f("print")}(ai.${f("trace")}())`], { size: 44 })}
${placeholder("a real trace from a run: one line for each step", { w: 1500, h: 260, size: 32 })}
${p("The trace lists each choice the AI made in a run.", { size: 44, color: C.ink, weight: 600 })}
</div>
${footer("the real printed trace of one run, so the format and its lines are true.")}
`, `KEY: New word: the trace. It is the record of each choice the AI made in a run, one line per step.
SAY: A run can have many steps. The trace writes down each one: what was asked, what the AI chose, what came back.
ASK: What kinds of lines would you expect to see? (A tool request, a result, a reply in words.)
WATCH FOR "the trace is the output of my program": "No. The trace is the record of the AI's choices, not the answer."
PLACEHOLDER: the examples pass supplies the real trace text. Do not invent its format.
TEACHER-ONLY: ai.trace() is real (pythonShim.ts: "Every step this run made, one per line"). It is RECORDED today, so say "this run's trace".`);

// 13 · read the trace
add("read-trace", { bg: C.bgB, gap: 48 }, `
${h2("Read the trace to find the moment")}
<div style="display:flex;flex-direction:column;gap:44px;flex:1;justify-content:center">
${numbered([["1", "Print the trace."], ["2", "Read it from the top."], ["3", "Find the first line you did not plan."]], 54)}
</div>
${p("Read it first. Running again can hide the moment.", { size: 42 })}
`, `KEY: When something goes wrong, read the trace from the top and find the first line you did not plan for.
SAY: The trace shows where it went wrong. The first surprise is usually the moment. Everything after it may only be a result of that moment.
ASK: Why read it before running again? (A new run may take a different path and you lose the evidence.)
WATCH FOR "just run it again": "You might never find out why."
SHOWS IT BY (outline): finds the moment it went wrong in the trace. Says: "The trace showed me the moment it went wrong."
HELP TAKEN AWAY LATER: the trace is printed for the child; finding the line is the child's job.`);

// 14 · check: what first
add("check-first", { bg: C.bgA, gap: 36 }, `
${eyebrow("Check · hold up 1, 2 or 3 fingers")}
${h2("A run went wrong. What do you do first?")}
<div style="display:flex;flex-direction:column;gap:36px;flex:1;justify-content:center">
${opt("1", "Run it again and hope.")}
${opt("2", "Look at the record of its choices.")}
${opt("3", "Wrap everything in try/except.")}
</div>
<p data-build-in="pop 1" style="position:absolute;left:128px;bottom:88px;font-size:40px;font-weight:700;color:${C.good}">✓ 2. Read the trace, then fix the exact moment.</p>
`, `KEY: Read the trace first. It shows where the run went wrong.
DO: Fingers on "3, 2, 1", then reveal.
ANSWER: 2.
WATCH FOR 1: "Another run may take a different path. You lose the evidence." WATCH FOR 3: "A bare try/except hides the real bug (Lesson 3)."`);

// 15 · what we learned
add("learned", { bg: C.bgB, gap: 40 }, `
${h2("What we learned")}
<div style="display:flex;flex-direction:column;gap:40px;flex:1;justify-content:center">
${quote("I don't assume what it'll do. I check what came back.")}
${quote("My tool refuses what I didn't allow, whatever the AI asks.")}
${quote("The trace showed me the moment it went wrong.")}
</div>
`, `KEY: Students can say these three lines in their own words.
DO: Ask three students, one line each. They say it first, then you point at the line.
SHOWS IT BY (outline): their code handles a reply that is a question as well as a tool request, refuses a request outside their notes, and finds the moment in the trace.
STRETCH: list one more thing it could send back and how they would handle it.
TEACHER-ONLY: all of today's runs are RECORDED. Say "this run".`);

// 16 · next
add("next", { bg: C.bgA, gap: 36 }, `
${eyebrow("Next time · Lesson 7")}
${h2("Can it do a bigger job in steps?")}
${p("Next Quiz Master gains a chain: plan, write, check, five questions.", { size: 44 })}
<div style="flex:1"></div>
${pathStrip(7)}
`, `KEY: Bridge to Lesson 7: one step is handled. Now a bigger job has many steps.
SAY: Today Quiz Master learned to handle every kind of reply, and its tool can say no. Next time we put steps in a row to make a whole quiz.
TEACHER-ONLY: keep today's checking code. Lesson 7 starts from it.`);

writeDeck(here, "What If It Doesn't Do What I Planned?", S, {
  s1: { description: "Opening: what we will learn, and what we carry in.", start: "cover" },
  s2: { description: "The AI chooses its next move, so code that assumes crashes.", start: "chooses" },
  s3: { description: "Check what came back, every time, and handle each kind.", start: "check-every-time" },
  s4: { description: "Your tool can say no.", start: "tool-refuses" },
  s5: { description: "The trace shows each choice the AI made.", start: "trace-is" },
  s6: { description: "What we learned, and what comes next.", start: "learned" },
});
