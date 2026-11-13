// Lesson 5 learning deck: "How does it use my source?" (Give It Your Textbook). Visual-first (kids.mjs), 14 Nov.
// Contract: ../../QUIZ-MASTER-M7-CORE-LEARNING.md, Lesson 5. Learning only: no story, no activities, no people.
//   node lesson-05/build.mjs && node build-viewer.mjs lesson-05 && node shoot.mjs lesson-05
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
const flight = (icon, word, w = 170) => col(`${icon}${kArrow(w)}<p style="font-size:28px;font-weight:700;color:${K.muted}">${word}</p>`, "align-items:center;gap:4px");
const opt = (n, t) => row(`<p style="font-family:${F2.head};font-size:56px;font-weight:800;color:${K.coral};width:64px">${n}</p>${kText(t, { size: 46, color: K.ink, weight: 700 })}`, "gap:24px;align-items:baseline");
const reveal = (t, color, top, left = 120, n = 1) =>
  `<p data-build-in="pop ${n}" style="position:absolute;left:${left}px;top:${top}px;font-family:${F2.head};font-size:42px;font-weight:800;color:${color}">${t}</p>`;
const big = (t, extra = {}) => kText(t, { size: 48, color: K.ink, weight: 800, ...extra });
const spacer = `<div style="flex:1"></div>`;

// 1 · cover
add("cover", { bg: K.cream, gap: 24 }, `
${row(`${col(`${kEyebrow("Module 7 · Build an AI Agent · Lesson 5 of 10")}
<h1 style="font-family:${F2.head};font-size:112px;font-weight:800;line-height:1.02;color:${K.ink}">How does it use my source?</h1>
${kText("Today Quiz Master gains a tool that reads your chapter notes.", { size: 40 })}`, "gap:20px;flex:1")}
${row(`${ICON.chip(240)}${kArrow(80)}${ICON.wrench(240)}${kArrow(80)}${ICON.book(240)}`, "gap:8px")}`, "gap:48px;flex:1")}
${kText("Quiz Master, piece by piece", { size: 28, weight: 800, color: K.muted })}
${puzzlePath(5)}
`);

// 2 · today
const todayRow = (icon, t) => row(`<div style="width:260px;display:flex;justify-content:center">${icon}</div>${kText(t, { size: 54, color: K.ink, weight: 700 })}`, "gap:48px");
const aiOver = (cs = 330, ss = 300) => `<div style="position:relative;width:${Math.round(cs * 1.5)}px;height:${cs}px;flex:none"><div style="position:absolute;left:0;top:${Math.round(cs * 0.12)}px">${ICON.stack(ss)}</div><div style="position:absolute;left:${Math.round(cs * 0.42)}px;top:0">${ICON.chip(cs)}</div></div>`;
add("today", { bg: K.sky, gap: 28 }, `
${kTitle("Today we will learn")}
${col(`
${todayRow(aiOver(190, 170), "Where the AI's answers come from.")}
${todayRow(ICON.wrench(190), "What a tool is.")}
${todayRow(row(`${ICON.chip(110)}${ICON.laptop(110)}`, "gap:4px"), "Who asks for the tool, and who runs it.")}
${todayRow(ICON.book(190), "Why a book helps, and you still check.")}
`, "gap:16px;flex:1;justify-content:center")}
`);

// 3 · remember
add("remember", { bg: K.cream, gap: 28 }, `
${kEyebrow("You already have this · Lesson 1 and Module 3")}
${kTitle("What we carry in")}
${row(`${fig(ICON.notebook(480), "Your Mistake Log", "a reply that was wrong, and raised no error", 560)}
${col(`${editor([`${ed.k("def")} ${ed.f("add")}(a, b):`, `    ${ed.k("return")} a + b`], { width: 900, size: 52, file: "functions.py" })}${kLabel("A function: you write it, your code runs it", { size: 36 })}`, "gap:20px;align-items:center")}`, "gap:60px;justify-content:center;flex:1")}
`);

// 4 · where answers come from
add("never-read", { bg: K.sand, gap: 8 }, `
${kTitle("Where does the AI's answer come from?")}
${row(`${fig(aiOver(330, 300), "the AI, and what it learned before", "", 640)}${flight(ICON.bubble(90), "reply", 150)}${fig(ICON.bubble(290), "text", "", 320)}`, "gap:8px;justify-content:center;flex:0 0 380px")}
${row(`${ICON.book(340)}${ICON.cross(200)}${kText(`<b style="color:${K.red}">Your book.</b> It was never given to it.`, { size: 50, color: K.ink, weight: 700 })}`, "gap:24px;justify-content:center")}
${kNote("A teaching picture, not a real run.")}
`);

// 5 · fills gaps
add("fills-gaps", { bg: K.cream, pad: "96px 120px 150px", gap: 24 }, `
${kTitle("A gap gets filled with a guess")}
${row(`${col(`${row(`${ICON.plane(130)}${bubbleSlot("a real question the live AI gets wrong", { w: 880, h: 150, size: 32 })}`, "gap:20px")}
${row(`${ICON.chip(200)}${bubbleSlot("the real reply, with a made-up fact", { w: 880, h: 300, size: 32 })}`, "gap:20px")}`, "gap:28px")}
${col(`${row(`${ICON.bellQuiet(150)}${kText("no error", { size: 40, color: K.ink, weight: 700 })}`, "gap:16px")}
${row(`${ICON.sure(150)}${kText("sounds sure", { size: 40, color: K.ink, weight: 700 })}`, "gap:16px")}
${row(`${ICON.book(150)}<p data-build-in="pop 1" style="font-family:${F2.head};font-size:40px;font-weight:800;color:${K.red}">✗ not in your chapter</p>`, "gap:16px")}`, "gap:24px")}`, "gap:64px;flex:1;justify-content:center")}
${kFooter("one real chapter question the live AI gets wrong, and its reply.")}
`);

// 6 · check: why made up
add("check-made-up", { bg: K.sand, gap: 28 }, `
${kEyebrow("Check · hold up 1, 2 or 3 fingers")}
${kTitle("A fact is not in your book. Why?")}
${row(`${col(`${opt("1", "It looked in your book and read it wrong.")}${opt("2", "Your book was never handed to it.")}${opt("3", "Every textbook is already inside the AI.")}`, "gap:32px;flex:1")}
${ICON.bubble(320)}`, "gap:40px;flex:1")}
${reveal("✓ 2. It filled the gap with something that sounds right.", K.green, 900)}
`);

// 7 · what a tool is
add("tool-is", { bg: K.sky, gap: 28 }, `
${kTitle("A tool is a function you write")}
${row(`${editor([`${ed.k("@")}ai.${ed.f("tool")}`, `${ed.k("def")} ${ed.f("get_notes")}(topic):`, `    ${ed.s('"""Chapter notes on one topic."""')}`, `    ${ed.k("return")} NOTES[topic]`], { width: 1000, size: 40 })}
${col(`${ICON.wrench(400)}${kLabel("a tool", { size: 48, color: K.coral })}`, "align-items:center;gap:8px;width:420px")}`, "gap:48px;flex:1;justify-content:center")}
${big(`A <b style="color:${K.coral}">tool</b> is a function the AI can ask for.`, { align: "center" })}
${kNote("The words in quotes are a teaching picture of a description. Today only the function name is sent.")}
`);

// 8 · description
add("tool-desc", { bg: K.cream, gap: 28 }, `
${kTitle("A tool comes with a description")}
${row(`${fig(ICON.wrench(320), "your tool", "get_notes", 340)}${kArrow(90, K.muted)}${fig(ICON.tag(320), "its description", "what it does", 340)}${kArrow(90, K.muted)}${fig(ICON.chip(320), "the AI reads it", "to know when to ask", 400)}`, "gap:16px;justify-content:center;flex:1")}
${big("You write the words. The AI reads them.", { align: "center" })}
${kNote("A teaching picture. Today only the function name is sent, not a description.")}
`);

// 9 · asks / runs
add("asks-runs", { bg: K.sand, gap: 28 }, `
${kTitle("Who does what?")}
${row(`${fig(ICON.chip(380), "The AI asks", "for get_notes", 460)}${kArrow(150, K.coral)}${fig(ICON.laptop(380), "Your code runs it", "and hands back the notes", 520)}`, "gap:24px;justify-content:center;flex:1")}
${row(`${ICON.cross(90)}${big("The AI never runs code itself.")}`, "gap:24px;justify-content:center")}
${kNote("A teaching picture. Today the result of the tool is only recorded for the trace.")}
`);

// 10 · the loop: four moves
const move = (n, icon, label, sub) => col(`<p style="font-family:${F2.head};font-size:84px;font-weight:800;color:${K.coral};line-height:1">${n}</p>${icon}${kLabel(label, { size: 38 })}<p style="font-size:28px;font-weight:600;color:${K.muted};text-align:center">${sub}</p>`, "align-items:center;gap:12px;width:420px");
add("the-loop", { bg: K.cream, gap: 24 }, `
${kTitle("One run, in four moves")}
${row(`${move(1, ICON.laptop(270), "your code", "sends a prompt")}${move(2, row(`${ICON.chip(220)}${ICON.wrench(140)}`, "gap:0"), "the AI", "asks for get_notes")}${move(3, row(`${ICON.laptop(220)}${ICON.wrench(140)}`, "gap:0"), "your code", "runs get_notes")}${move(4, row(`${ICON.chip(220)}${ICON.book(140)}`, "gap:0"), "the AI", "gets the notes back")}`, "gap:0;justify-content:center;flex:1;align-items:center")}
${kNote("A teaching picture of one run. Tools are recorded today, so this run is a recording.")}
`);

// 11 · the loop in code
add("loop-code", { bg: K.sky, gap: 28 }, `
${kTitle("In code, the AI asks and you run")}
${row(`${editor([`step = ${ed.k("await")} ai.${ed.f("step")}(prompt)`, `${ed.k("if")} step.type == ${ed.s('"tool_call"')}:`, `    result = ai.${ed.f("run_tool")}(step.tool, step.args)`], { width: 1100, size: 36 })}
${col(`${row(`${ICON.chip(220)}${kText("the AI's request comes back as a step", { size: 36, color: K.ink, weight: 700 })}`, "gap:20px")}${row(`${ICON.laptop(220)}${kText("your code runs it", { size: 36, color: K.ink, weight: 700 })}`, "gap:20px")}`, "gap:32px;flex:1")}`, "gap:48px;flex:1;justify-content:center")}
${kNote("Move 4 is a teaching picture: today the tool result is only recorded, it is not sent back to the AI.")}
`);

// 12 · check: who does each job
const jobRow = (icon, t, ans, color, ansIcon, n, top) => `<div style="position:absolute;left:120px;top:${top}px;display:flex;flex-direction:row;align-items:center;gap:28px">${icon}<p style="font-size:46px;font-weight:700;color:${K.ink};width:900px">${t}</p></div>
<div data-build-in="pop ${n}" style="position:absolute;left:1200px;top:${top + 4}px;display:flex;flex-direction:row;align-items:center;gap:20px">${ansIcon}<p style="font-family:${F2.head};font-size:44px;font-weight:800;color:${color}">${ans}</p></div>`;
add("check-who", { bg: K.sand, gap: 28 }, `
${kEyebrow("Your turn · say it: the AI, my code, or me")}
${kTitle("Who does each job?")}
${jobRow(ICON.wrench(110), "Asks for get_notes", "the AI", K.coral, ICON.chip(90), 1, 350)}
${jobRow(ICON.wrench(110), "Runs get_notes", "my code", K.teal, ICON.laptop(90), 2, 530)}
${jobRow(ICON.wrench(110), "Decides which tools exist", "me", K.ink, "", 3, 710)}
`);

// 13 · only what you gave
const toolRow = (icon, name, t, mark) => row(`<div style="width:200px;display:flex;justify-content:center">${icon}</div><p style="font-family:${F2.mono};font-size:42px;font-weight:600;color:${K.ink};width:420px">${name}</p>${mark}${kText(t, { size: 44, color: K.ink, weight: 700 })}`, "gap:28px");
add("only-given", { bg: K.cream, gap: 24 }, `
${kTitle("It can only use the tools you gave it")}
${col(`${toolRow(ICON.wrench(170), "get_notes", "You wrote it. The AI can ask for it.", ICON.tick(70))}
${toolRow(ICON.wrench(170, K.sun, true), "search_web", "No tool, so it can't search the web.", ICON.cross(70))}
${toolRow(ICON.wrench(170, K.sun, true), "send_email", "No tool, so it can't send an email.", ICON.cross(70))}`, "gap:28px;flex:1;justify-content:center")}
`);

// 14 · its words can still be wrong
add("words-wrong", { bg: K.sky, gap: 24 }, `
${kTitle("Its words can still be wrong")}
${row(`${col(`${row(`${ICON.wrench(220, K.sun, true)}${ICON.noEntry(150)}`, "gap:8px")}${kLabel("Without a tool it can't do it", { size: 38 })}`, "align-items:center;gap:12px;flex:1")}
${col(`${ICON.sure(260)}${kLabel("Its words can still be wrong, or unkind", { size: 38 })}`, "align-items:center;gap:12px;flex:1")}`, "gap:48px;flex:1")}
${big("Lesson 8 holds anything that reaches people until a person says OK.", { size: 42, color: K.coral, align: "center" })}
`);

// 15 · better, not always
add("better", { bg: K.cream, pad: "96px 120px 150px", gap: 24 }, `
${kTitle("Using your book helps")}
${row(`${col(`${kLabel("Without the notes", { size: 44 })}${row(`${ICON.chip(150)}${bubbleSlot("the made-up reply from before", { w: 640, h: 220, size: 28 })}`, "gap:16px")}<p style="font-family:${F2.head};font-size:40px;font-weight:800;color:${K.red}">✗ not in the chapter</p>`, "gap:16px;align-items:center")}
${col(`${kLabel("With the get_notes tool", { size: 44 })}${row(`${col(`${ICON.chip(110)}${ICON.wrench(90)}`, "align-items:center")}${bubbleSlot("the reply built on the notes", { w: 640, h: 220, size: 28 })}`, "gap:16px")}<p style="font-family:${F2.head};font-size:40px;font-weight:800;color:${K.green}">✓ matches the chapter</p>`, "gap:16px;align-items:center")}`, "gap:48px;flex:1;justify-content:center")}
${big("More often right. Not always right.", { size: 44 })}
${kFooter("the same question answered without and with the notes tool (a recorded run), and the honest wording of what was shown.")}
`);

// 16 · check: used the tool
add("check-used-tool", { bg: K.sand, gap: 28 }, `
${kEyebrow("Check · hold up 1, 2 or 3 fingers")}
${kTitle("The AI used your tool. Is the answer right?")}
${row(`${col(`${opt("1", "Yes. It used the tool, so it is right.")}${opt("2", "Maybe. Put it next to your chapter.")}${opt("3", "Yes. It can look anything up anyway.")}`, "gap:32px;flex:1")}
${row(`${ICON.wrench(220)}${kArrow(70)}${ICON.bubble(260)}`, "gap:8px")}`, "gap:40px;flex:1")}
${reveal("✓ 2. It can still misread, or ignore, what the tool gave it.", K.green, 900)}
`);

// 17 · learned
const said = (icon, t) => row(`<div style="width:130px;display:flex;justify-content:center">${icon}</div>${kText(t, { size: 44, color: K.ink, weight: 700 })}`, "gap:28px");
add("learned", { bg: K.cream, gap: 28 }, `
${kTitle("What we learned")}
${row(`${col(`${said(ICON.book(110), "It made that fact up because it never read my book.")}
${said(ICON.wrench(110), "The AI asked for my tool, but my code ran it.")}
${said(ICON.magnifier(110), "Using my book makes it better, but I still check.")}`, "gap:40px;flex:1")}
${col(`${puzzle(240, "today")}${kLabel("Piece 5 is in", { size: 36, color: K.coral })}${kText("a tool for your notes", { size: 30, align: "center" })}`, "align-items:center;gap:8px;width:360px")}`, "gap:48px;flex:1")}
`);

// 18 · next
add("next", { bg: K.sky, gap: 24 }, `
${kEyebrow("Next time · Lesson 6")}
${row(`${col(`${kTitle("What if it doesn't do what I planned?")}${kText("Next Quiz Master handles every reply, and its tool can say no.", { size: 40 })}`, "gap:20px;flex:1")}${row(`${puzzle(220, "later")}${ICON.branches(200)}`, "align-items:center;gap:16px")}`, "gap:48px;flex:1")}
${puzzlePath(6)}
`);

writeKidsDeck(here, "How Does It Use My Source?", S, {
  s1: { description: "Opening: what we will learn, and what we carry in.", start: "cover" },
  s2: { description: "The AI has not read your book, so it can make up facts.", start: "never-read" },
  s3: { description: "A tool is a function you write; the AI asks, your code runs it.", start: "tool-is" },
  s4: { description: "You choose the tools, and your source helps but you still check.", start: "only-given" },
  s5: { description: "What we learned, and what comes next.", start: "learned" },
});
