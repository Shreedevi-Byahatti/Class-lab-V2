// Lesson 6 learning deck: "What if it doesn't do what I planned?" (When It Doesn't Follow the Plan). Visual-first (kids.mjs).
// Contract: ../../QUIZ-MASTER-M7-CORE-LEARNING.md, Lesson 6. Learning only: no story, no activities, no people.
//   node lesson-06/build.mjs && node build-viewer.mjs lesson-06 && node shoot.mjs lesson-06
import { dirname } from "node:path";
import { fileURLToPath } from "node:url";
import {
  K, F2, ICON, kArrow, puzzle, puzzlePath, editor, ed, bubbleSlot, kFooter, kNote,
  kSlide, kTitle, kEyebrow, kText, kLabel, fig, writeKidsDeck,
} from "../kids.mjs";
import { NOTES } from "./notes.mjs";

const here = dirname(fileURLToPath(import.meta.url));
const S = [];
const add = (id, opts, inner, notes) => S.push({ id, html: kSlide(id, opts, inner, notes ?? NOTES[id]) });
const row = (inner, extra = "") => `<div style="display:flex;flex-direction:row;align-items:center${extra ? ";" + extra : ""}">${inner}</div>`;
const col = (inner, extra = "") => `<div style="display:flex;flex-direction:column${extra ? ";" + extra : ""}">${inner}</div>`;
const opt = (n, t) => row(`<p style="font-family:${F2.head};font-size:56px;font-weight:800;color:${K.coral};width:64px">${n}</p>${kText(t, { size: 46, color: K.ink, weight: 700 })}`, "gap:24px;align-items:baseline");
const reveal = (t, color, top, left = 120, n = 1) =>
  `<p data-build-in="pop ${n}" style="position:absolute;left:${left}px;top:${top}px;font-family:${F2.head};font-size:42px;font-weight:800;color:${color}">${t}</p>`;
const big = (t, extra = {}) => kText(t, { size: 48, color: K.ink, weight: 800, ...extra });
const side = (icon, t) => row(`${icon}${kText(t, { size: 38, color: K.ink, weight: 700 })}`, "gap:24px");

// 1 · cover
add("cover", { bg: K.cream, gap: 24 }, `
${row(`${col(`${kEyebrow("Module 7 · Build an AI Agent · Lesson 6 of 10")}
<h1 style="font-family:${F2.head};font-size:104px;font-weight:800;line-height:1.02;color:${K.ink}">What if it doesn't do what I planned?</h1>
${kText("Today Quiz Master handles every kind of reply, and its tool can say no.", { size: 40 })}`, "gap:20px;flex:1")}
${row(`${ICON.chip(220)}${kArrow(60)}${ICON.branches(260)}`, "gap:8px")}`, "gap:48px;flex:1")}
${kText("Quiz Master, piece by piece", { size: 28, weight: 800, color: K.muted })}
${puzzlePath(6)}
`);

// 2 · today
const todayRow = (icon, t) => row(`<div style="width:200px;display:flex;justify-content:center">${icon}</div>${kText(t, { size: 48, color: K.ink, weight: 700 })}`, "gap:40px");
add("today", { bg: K.sky, gap: 28 }, `
${kTitle("Today we will learn")}
${col(`
${todayRow(ICON.branches(150), "The AI chooses its next move.")}
${todayRow(ICON.magnifier(150), "So your code checks what came back.")}
${todayRow(ICON.noEntry(130), "Your tool can say no.")}
${todayRow(ICON.trace(150), "The trace shows each choice it made.")}
`, "gap:20px;flex:1;justify-content:center")}
`);

// 3 · remember
add("remember", { bg: K.cream, gap: 28 }, `
${kEyebrow("You already have this · Lesson 5")}
${kTitle("Your tool, and the plan we had")}
${row(`${editor([`step = ${ed.k("await")} ai.${ed.f("step")}(prompt)`, `result = ai.${ed.f("run_tool")}(step.tool, step.args)`], { width: 1080, size: 38 })}
${col(`${ICON.wrench(260)}${kLabel("the plan: it always asks for the tool", { size: 36 })}`, "align-items:center;gap:8px;width:520px")}`, "gap:48px;flex:1;justify-content:center")}
`);

// 4 · it chooses
const kind = (icon, label, sub) => row(`<div style="width:170px;display:flex;justify-content:center">${icon}</div>${col(`${kText(label, { size: 46, color: K.ink, weight: 800 })}${kText(sub, { size: 32, color: K.muted })}`, "gap:2px")}`, "gap:24px");
add("chooses", { bg: K.sand, gap: 24 }, `
${kTitle("Given tools, the AI chooses")}
${row(`${ICON.branches(400)}
${col(`${kind(ICON.bubble(130), "It answers in words", "no tool needed")}
${kind(ICON.question(130), "It asks a question back", "it asks you for more")}
${kind(ICON.wrench(130), "It asks for your tool", "the plan we had")}
${kind(ICON.wrench(130, K.sun, true), "It asks for a tool you never wrote", "there is nothing to run")}`, "gap:28px;flex:1")}`, "gap:48px;flex:1")}
${kNote("A teaching picture, not a real result.")}
`);

// 5 · predict
add("predict", { bg: K.cream, gap: 28 }, `
${kEyebrow("Predict first · write it down")}
${kTitle("The AI answers in words. What happens to this code?")}
${row(`${editor([`step = ${ed.k("await")} ai.${ed.f("step")}(prompt)`, `result = ai.${ed.f("run_tool")}(step.tool, step.args)`, `${ed.f("print")}(result)`], { width: 1040, size: 35 })}
${col(`${row(`${ICON.chip(130)}${kArrow(60)}${ICON.bubble(130)}`, "gap:8px")}${opt("A", "It prints the notes.")}${opt("B", "It crashes.")}${opt("C", "It skips the line.")}`, "gap:24px")}`, "gap:56px;flex:1;justify-content:center")}
`);

// 6 · crash
add("crash", { bg: K.sky, pad: "96px 120px 150px", gap: 24 }, `
${kTitle("Code that assumes, crashes")}
${row(`${ICON.bellLoud(300)}${col(`${bubbleSlot("the real error from a run where the AI answered in words", { w: 1100, h: 260, size: 32 })}
${kText("The AI did what it was allowed to do.", { size: 44, color: K.ink, weight: 700 })}
${kText(`The crash is in your code. <b style="color:${K.coral}">Your code assumed.</b>`, { size: 44, color: K.ink, weight: 700 })}`, "gap:24px")}`, "gap:56px;flex:1")}
${kFooter("the real error message from a recorded run where the reply was words, not a tool request.")}
`);

// 7 · check what came back
add("check-every-time", { bg: K.cream, gap: 24 }, `
${kTitle("Check what came back, every time")}
${row(`${editor([`step = ${ed.k("await")} ai.${ed.f("step")}(prompt)`, `${ed.k("if")} step.type == ${ed.s('"tool_call"')}:`, `    result = ai.${ed.f("run_tool")}(step.tool, step.args)`, `${ed.k("elif")} step.type == ${ed.s('"text"')}:`, `    ${ed.f("print")}(step.text)`, `${ed.k("else")}:`, `    ${ed.f("print")}(${ed.s('"Not a kind I planned for"')})`], { width: 1140, size: 32 })}
${col(`${ICON.branches(260)}${kLabel("one branch for each kind of reply", { size: 38 })}`, "align-items:center;gap:12px;width:480px")}`, "gap:32px;flex:1;justify-content:center")}
`);

// 8 · invented tool
add("invented", { bg: K.sand, gap: 28 }, `
${kTitle("Asked for a tool that does not exist")}
${row(`${editor([`${ed.k("try")}:`, `    result = ai.${ed.f("run_tool")}(step.tool, step.args)`, `${ed.k("except")} ${ed.f("KeyError")}:`, `    ${ed.f("print")}(${ed.s('"No such tool"')})`], { width: 1140, size: 36 })}
${col(`${ICON.wrench(260, K.sun, true)}${kLabel("catch the error you expect, not every error", { size: 36 })}`, "align-items:center;gap:12px;width:500px")}`, "gap:32px;flex:1;justify-content:center")}
`);

// 9 · check: whose fault
add("check-fault", { bg: K.cream, gap: 28 }, `
${kEyebrow("Check · hold up 1, 2 or 3 fingers")}
${kTitle("The program crashed on a reply in words. Whose bug?")}
${row(`${col(`${opt("1", "The AI's. It should have asked for the tool.")}${opt("2", "Ours. The code expected one kind of reply.")}${opt("3", "Python's. It should skip lines it cannot run.")}`, "gap:32px;flex:1")}
${ICON.bellLoud(260)}`, "gap:40px;flex:1")}
${reveal("✓ 2. Our code did not plan for the AI's choice.", K.green, 900)}
`);

// 10 · tool refuses
add("tool-refuses", { bg: K.sky, gap: 28 }, `
${kTitle("Your tool is your code. It can say no.")}
${row(`${editor([`${ed.k("@")}ai.${ed.f("tool")}`, `${ed.k("def")} ${ed.f("get_notes")}(topic):`, `    ${ed.k("if")} topic ${ed.k("not in")} NOTES:`, `        ${ed.k("return")} ${ed.s('"No notes on that."')}`, `    ${ed.k("return")} NOTES[topic]`], { width: 1080, size: 36 })}
${col(`${row(`${ICON.wrench(200)}${ICON.noEntry(130)}`, "gap:8px")}${kLabel("whatever the AI asks, your tool decides", { size: 36 })}`, "align-items:center;gap:12px;width:540px")}`, "gap:32px;flex:1;justify-content:center")}
`);

// 11 · check: run or refuse
const jobRow = (icon, t, ans, color, ansIcon, n, top) => `<div style="position:absolute;left:120px;top:${top}px;display:flex;flex-direction:row;align-items:center;gap:28px">${icon}<p style="font-size:44px;font-weight:700;color:${K.ink};width:880px">${t}</p></div>
<div data-build-in="pop ${n}" style="position:absolute;left:1220px;top:${top + 8}px;display:flex;flex-direction:row;align-items:center;gap:20px">${ansIcon}<p style="font-family:${F2.head};font-size:42px;font-weight:800;color:${color}">${ans}</p></div>`;
add("check-refuse", { bg: K.sand, gap: 28 }, `
${kEyebrow("Your turn · say it: run it, or refuse")}
${kTitle("The AI asks for notes. What does the tool do?")}
${jobRow(ICON.wrench(110), "A topic that is in your chapter", "run it", K.teal, ICON.laptop(90), 1, 350)}
${jobRow(ICON.wrench(110), "A topic that is not in your chapter", "refuse it", K.red, ICON.noEntry(90), 2, 530)}
${jobRow(ICON.wrench(110, K.sun, true), "A tool you never wrote", "catch KeyError", K.coral, ICON.bellLoud(90), 3, 710)}
`);

// 12 · the trace
add("trace-is", { bg: K.cream, pad: "96px 120px 150px", gap: 24 }, `
${kTitle("The trace: a record of each choice")}
${row(`${col(`${ICON.trace(380)}${kLabel("the trace", { size: 46, color: K.coral })}`, "align-items:center;gap:8px;width:520px")}
${col(`${editor([`${ed.f("print")}(ai.${ed.f("trace")}())`], { width: 860, size: 40 })}
${bubbleSlot("a real trace from a run: one line for each step", { w: 900, h: 250, size: 32 })}`, "gap:28px")}`, "gap:48px;flex:1;justify-content:center")}
${kText("The trace lists each choice the AI made in a run.", { size: 44, color: K.ink, weight: 800 })}
${kFooter("the real printed trace of one run, so the format and its lines are true.")}
`);

// 13 · read the trace
const stepCol = (n, icon, label) => col(`<p style="font-family:${F2.head};font-size:84px;font-weight:800;color:${K.coral};line-height:1">${n}</p>${icon}${kLabel(label, { size: 42 })}`, "align-items:center;gap:16px;width:520px");
add("read-trace", { bg: K.sky, gap: 24 }, `
${kTitle("Read the trace to find the moment")}
${row(`${stepCol(1, ICON.trace(280), "Print the trace")}${stepCol(2, ICON.magnifier(280), "Read it from the top")}${stepCol(3, ICON.bellLoud(280), "Find the first line you did not plan")}`, "gap:0;justify-content:center;flex:1;align-items:flex-start")}
${kText("Read it first. Running again can hide the moment.", { size: 42, align: "center" })}
`);

// 14 · check: what first
add("check-first", { bg: K.cream, gap: 28 }, `
${kEyebrow("Check · hold up 1, 2 or 3 fingers")}
${kTitle("A run went wrong. What do you do first?")}
${row(`${col(`${opt("1", "Run it again and hope.")}${opt("2", "Look at the record of its choices.")}${opt("3", "Wrap everything in try/except.")}`, "gap:32px;flex:1")}
${row(`${ICON.trace(260)}${ICON.question(130)}`, "gap:8px")}`, "gap:40px;flex:1")}
${reveal("✓ 2. Read the trace, then fix the exact moment.", K.green, 900)}
`);

// 15 · learned
const said = (icon, t) => row(`<div style="width:130px;display:flex;justify-content:center">${icon}</div>${kText(t, { size: 40, color: K.ink, weight: 700 })}`, "gap:28px");
add("learned", { bg: K.sand, gap: 28 }, `
${kTitle("What we learned")}
${row(`${col(`${said(ICON.magnifier(110), "I don't assume what it'll do. I check what came back.")}
${said(ICON.noEntry(100), "My tool refuses what I didn't allow, whatever the AI asks.")}
${said(ICON.trace(110), "The trace showed me the moment it went wrong.")}`, "gap:40px;flex:1")}
${col(`${puzzle(240, "today")}${kLabel("Piece 6 is in", { size: 36, color: K.coral })}${kText("every reply handled", { size: 30, align: "center" })}`, "align-items:center;gap:8px;width:360px")}`, "gap:48px;flex:1")}
`);

// 16 · next
add("next", { bg: K.cream, gap: 24 }, `
${kEyebrow("Next time · Lesson 7")}
${row(`${col(`${kTitle("Can it do a bigger job in steps?")}${kText("Next Quiz Master gains a chain: plan, write, check, five questions.", { size: 40 })}`, "gap:20px;flex:1")}${row(`${puzzle(220, "later")}${ICON.chain(300)}`, "align-items:center;gap:16px")}`, "gap:48px;flex:1")}
${puzzlePath(7)}
`);

writeKidsDeck(here, "What If It Doesn't Do What I Planned?", S, {
  s1: { description: "Opening: what we will learn, and what we carry in.", start: "cover" },
  s2: { description: "The AI chooses its next move, so code that assumes crashes.", start: "chooses" },
  s3: { description: "Check what came back, every time, and handle each kind.", start: "check-every-time" },
  s4: { description: "Your tool can say no.", start: "tool-refuses" },
  s5: { description: "The trace shows each choice the AI made.", start: "trace-is" },
  s6: { description: "What we learned, and what comes next.", start: "learned" },
});
