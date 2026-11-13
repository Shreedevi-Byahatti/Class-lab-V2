// Lesson 5 learning deck: "How does it use my source?" (Give It Your Textbook).
// Contract: ../../QUIZ-MASTER-M7-CORE-LEARNING.md, Lesson 5. Learning only: no story, no activities.
//   node lesson-05/build.mjs && node build-viewer.mjs lesson-05 && node shoot.mjs lesson-05
import { dirname } from "node:path";
import { fileURLToPath } from "node:url";
import { slide, eyebrow, h1, h2, p, code, k, s, f, cm, placeholder, footer, arrow, pathStrip, writeDeck, C, FONT } from "../lib.mjs";

const here = dirname(fileURLToPath(import.meta.url));
const S = [];
const add = (id, opts, inner, notes) => S.push({ id, html: slide(id, opts, inner, notes) });

const node = (emoji, label, sub = "") => `<div style="display:flex;flex-direction:column;align-items:center;gap:10px;width:300px">
<p style="font-size:96px;line-height:1">${emoji}</p>
<p style="font-family:${FONT.head};font-size:44px;font-weight:600;color:${C.ink};text-align:center">${label}</p>
${sub ? `<p style="font-size:30px;color:${C.muted};text-align:center">${sub}</p>` : ""}
</div>`;
const aiNode = (sub = "") => `<div style="display:flex;flex-direction:column;align-items:center;gap:10px;width:300px">
<p style="font-family:${FONT.head};font-size:88px;font-weight:700;line-height:1.1;color:${C.accent}">AI</p>
<p style="font-family:${FONT.head};font-size:44px;font-weight:600;color:${C.ink};text-align:center">the AI</p>
${sub ? `<p style="font-size:30px;color:${C.muted};text-align:center">${sub}</p>` : ""}
</div>`;
const flowLabel = (t) => `<div style="display:flex;flex-direction:column;align-items:center;gap:6px"><p style="font-size:30px;font-weight:600;color:${C.muted}">${t}</p>${arrow(170)}</div>`;
const opt = (letter, t) => `<div style="display:flex;flex-direction:row;gap:32px;align-items:baseline"><p style="font-family:${FONT.head};font-size:52px;font-weight:700;color:${C.accent};width:56px">${letter}</p>${p(t, { size: 48, color: C.ink, weight: 600 })}</div>`;
const quote = (t) => p(`💬 ${t}`, { size: 46, color: C.ink, weight: 600 });
const logRow = (t, ans, col, n, top) => `<p style="position:absolute;left:128px;top:${top}px;width:1100px;font-size:46px;font-weight:600;color:${C.ink}">${t}</p>
<p data-build-in="pop ${n}" style="position:absolute;left:1260px;top:${top}px;width:540px;font-size:44px;font-weight:700;color:${col}">${ans}</p>`;

// 1 · cover
add("cover", { bg: C.bgB, gap: 28 }, `
<div style="flex:1"></div>
${eyebrow("Module 7 · Build an AI Agent · Lesson 5 of 10")}
${h1("How does it use my source?", 120)}
${p("Today Quiz Master gains a tool that reads your chapter notes.", { size: 46 })}
<div style="flex:1"></div>
${p("The ten pieces of Quiz Master", { size: 30, weight: 700, color: C.muted })}
${pathStrip(5, { size: 30 })}
`, `KEY: Today the AI gets your book through a tool, and the students find out who asks and who runs it.
SAY: Four lessons ago the AI gave you a wrong reply and nothing warned you. Today Quiz Master gets a way to use your own book. Piece 5 of 10.
TEACHER-ONLY: learning-only deck. Tools are RECORDED today, not live (outline, "Live or recorded today"). Say "this run" and "a run", never "you will watch it ask live".`);

// 2 · today
add("today", { bg: C.bgA, gap: 48 }, `
${h2("Today we will learn")}
<div style="display:flex;flex-direction:column;gap:36px;flex:1;justify-content:center">
${[["1", "Where the AI's answers come from."], ["2", "What a tool is."], ["3", "Who asks for the tool, and who runs it."], ["4", "Why a book helps, and you still check."]].map(([n, t]) => `<div style="display:flex;flex-direction:row;gap:40px;align-items:baseline"><p style="font-family:${FONT.head};font-size:64px;font-weight:700;color:${C.accent};width:60px">${n}</p>${p(t, { size: 52, color: C.ink, weight: 600 })}</div>`).join("\n")}
</div>
`, `KEY: Four things: where answers come from, what a tool is, who asks and who runs, and a book helps but you still check.
SAY: Read the four lines. Don't explain yet. Each gets its own part of the lesson.
TEACHER-ONLY: these are key understandings 1 to 4. Understanding 5 (you choose which tools exist) sits inside part 3.`);

// 3 · bridge
add("remember", { bg: C.bgB, gap: 36 }, `
${eyebrow("You already have this · Lesson 1 and Module 3")}
${h2("What we carry in")}
<div style="display:flex;flex-direction:column;gap:56px;flex:1;justify-content:center">
<div style="display:flex;flex-direction:row;gap:48px;align-items:center"><p style="font-size:84px;line-height:1">📒</p><div style="display:flex;flex-direction:column;gap:8px">${p("Your Mistake Log", { size: 48, color: C.ink, weight: 700 })}${p("A reply that was wrong, and raised no error.", { size: 42 })}</div></div>
<div style="display:flex;flex-direction:row;gap:48px;align-items:center"><p style="font-size:84px;line-height:1">🧩</p><div style="display:flex;flex-direction:column;gap:8px">${p("Functions", { size: 48, color: C.ink, weight: 700 })}${p("You write them. Your code runs them.", { size: 42 })}</div></div>
</div>
`, `KEY: Recall two things: the wrong reply in the Mistake Log (Lesson 1) and writing functions (Module 3).
ASK: What did the Mistake Log hold? (A reply that was wrong with no error, and what the book said.) How do you run a function? (You call it by name.)
SAY: Today the first one gets a fix, and the second one becomes the fix.
WATCH FOR students who skipped the Log: "It is your list of real mistakes: the prompt, the reply, what was wrong."
TEACHER-ONLY: path to the build: carried in = Lesson 1's wrong reply in the Mistake Log.`);

// 4 · where answers come from
add("never-read", { bg: C.bgA, gap: 32 }, `
${h2("Where does the AI's answer come from?")}
<div style="display:flex;flex-direction:row;align-items:center;justify-content:center;gap:24px;flex:1">
${node("🌍", "what it learned before")}
${flowLabel("answers from")}
${aiNode()}
${flowLabel("reply")}
${node("💬", "text")}
</div>
<div style="display:flex;flex-direction:row;gap:48px;align-items:center;justify-content:center">
<p style="font-size:84px;line-height:1">📖</p>
${p(`<b style="color:${C.bad}">✗ Your book.</b> It has not read it.`, { size: 48, color: C.ink, weight: 600 })}
</div>
${p("A teaching picture, not a real run.", { size: 28, color: C.muted })}
`, `KEY: The AI answers from what it learned before. It has not read your source.
SAY: The AI did not look anything up for you. It answers from what it learned earlier. Your chapter was never given to it.
ASK: Where is your textbook in this picture? (Nowhere. The AI never got it.)
WATCH FOR "the AI has read every textbook": "Maybe some books. Not yours, and it can't say which parts it is unsure about."
WATCH FOR "the AI looked it up": "It did not look at anything. It wrote the answer from what it already learned."
TEACHER-ONLY: teaching picture, not a real AI result. The lesson AI has no copy of the student's chapter (core learning, "Truth this learning depends on").`);

// 5 · fills gaps
add("fills-gaps", { bg: C.bgB, pad: "112px 128px 160px", gap: 28 }, `
${h2("A gap gets filled with a guess")}
<div style="display:flex;flex-direction:row;gap:96px;flex:1;align-items:center;justify-content:center">
<div style="display:flex;flex-direction:column;gap:20px;align-items:flex-start">
${p("A question about your chapter", { size: 40, weight: 700, color: C.ink })}
${placeholder("a real question the live AI gets wrong", { w: 720, h: 130, size: 28 })}
${p("A reply", { size: 40, weight: 700, color: C.ink })}
${placeholder("the real reply, with a made-up fact", { w: 720, h: 170, size: 28 })}
</div>
<div style="display:flex;flex-direction:column;gap:30px">
${p("✓ no error", { size: 44, color: C.body })}
${p("✓ sounds sure", { size: 44, color: C.body })}
<p data-build-in="pop 1" style="font-size:44px;font-weight:700;color:${C.bad}">✗ not in your chapter</p>
</div>
</div>
${footer("one real chapter question the live AI gets wrong, and its reply.")}
`, `KEY: With no book to read, the AI can fill a gap with a fact that sounds right and is not in your chapter.
SAY: Here is a question about your chapter. The AI never read it. Look at the reply: no error, and it sounds sure. Now check it against the chapter.
DO: Let them check the reply against the chapter, then click to reveal.
ASK: What would Python have shown? (Nothing. It is just text. This is Lesson 1 again.)
PLACEHOLDER: the examples pass proves a plain chapter question the live AI gets wrong often enough to rely on. A code comment records one trap question wrong 3 of 3 on staging, which is not yet a rate.
TEACHER-ONLY: until proven, show a clearly labelled example. Never print a made-up reply as a real result.`);

// 6 · check: why made up
add("check-made-up", { bg: C.bgA, gap: 36 }, `
${eyebrow("Check · hold up 1, 2 or 3 fingers")}
${h2("A fact is not in your book. Why?")}
<div style="display:flex;flex-direction:column;gap:36px;flex:1;justify-content:center">
${opt("1", "It looked in your book and read it wrong.")}
${opt("2", "Your book was never handed to it.")}
${opt("3", "Every textbook is already inside the AI.")}
</div>
<p data-build-in="pop 1" style="position:absolute;left:128px;bottom:88px;font-size:40px;font-weight:700;color:${C.good}">✓ 2. It filled the gap with something that sounds right.</p>
`, `KEY: The made-up fact came from a gap: the AI never had your book.
DO: Read the question. On "3, 2, 1" everyone shows fingers. Then reveal.
ANSWER: 2.
WATCH FOR 1 (looked it up): "It never looked at your book. It had no way to." WATCH FOR 3 (has every book): "It has not read yours."
SHOWS IT BY (outline): the made-up fact. This check is the "says" half: "It made that fact up because it never read my book."`);

// 7 · what a tool is
add("tool-is", { bg: C.bgB, gap: 32 }, `
${h2("A tool is a function you write")}
<div style="display:flex;flex-direction:row;gap:80px;align-items:center;flex:1">
${code([k("@") + "ai." + f("tool"), `${k("def")} ${f("get_notes")}(topic):`, `    ${s('"""Chapter notes on one topic."""')}`, `    ${k("return")} NOTES[topic]`], { size: 44 })}
<div style="display:flex;flex-direction:column;gap:28px;max-width:640px">
${p(`A <b style="color:${C.ink}">tool</b> is a function the AI can ask for.`, { size: 44 })}
${p("It comes with a short description the AI can read.", { size: 40 })}
</div>
</div>
`, `KEY: New word: tool. A tool is an ordinary function you write, plus a short description of what it does.
SAY: You have written functions since Module 3. A tool is the same. The line @ai.tool marks it as one the AI is allowed to ask for. The words inside say what it does.
ASK: What does get_notes return? (The notes for the topic you pass in.) Where do NOTES come from? (Your chapter. You write them in.)
WATCH FOR "a tool is something the AI brings": "A tool is yours. You wrote it. You decide what it does."
TEACHER-ONLY: @ai.tool and ai.tools are real (client/src/lib/agent/pythonShim.ts). The shim registers a tool by function name only; it does not read a description. The docstring here is the teaching picture for "a description the AI can read". Flagged in the report.
HELP TAKEN AWAY LATER: the tool's outline is given in the lesson; the child writes the body and connects it.`);

// 8 · asks vs runs (accent statement)
add("asks-runs", { bg: C.accent, gap: 56, extra: "justify-content:center" }, `
<h2 style="font-family:${FONT.head};font-size:96px;font-weight:600;line-height:1.1;color:#FBF8F2">The AI asks.</h2>
<h2 style="font-family:${FONT.head};font-size:96px;font-weight:600;line-height:1.1;color:#FBF8F2">Your code runs it.</h2>
<p style="font-size:48px;font-weight:600;line-height:1.3;color:#FBF8F2">The AI never runs code itself.</p>
`, `KEY: The AI only asks for a tool. Your code runs it.
SAY: This is the most important line today. Say it with me. The AI asks. Your code runs it.
ASK: Why is that safer? (The AI cannot do anything you did not write.)
WATCH FOR "the AI runs my function": "It asks. Your code runs it. The AI cannot run anything."
TEACHER-ONLY: this is the lesson's one accent statement slide.`);

// 9 · the loop
add("the-loop", { bg: C.bgA, gap: 56 }, `
${h2("One run, in four moves")}
<div style="display:flex;flex-direction:row;align-items:center;justify-content:center;gap:16px">
${node("💻", "your code", "sends a prompt")}
${arrow(120)}
${aiNode("asks for get_notes")}
${arrow(120)}
${node("💻", "your code", "runs get_notes")}
${arrow(120)}
${aiNode("gets the notes back")}
</div>
<div style="display:flex;flex-direction:row;gap:80px;align-items:center;flex:1">
${code([`step = ${k("await")} ai.${f("step")}(prompt)`, `${k("if")} step.type == ${s('"tool_call"')}:`, `    result = ai.${f("run_tool")}(step.tool, step.args)`], { size: 38 })}
${p("The AI's request comes back as a step. Your code runs it.", { size: 40, extra: "max-width:640px" })}
</div>
${p("A teaching picture, not a real run.", { size: 28, color: C.muted })}
`, `KEY: The AI's request comes back to your code as a step; your code calls run_tool and sends the result back.
SAY: Follow the four moves. Your code sends the prompt. The AI asks for get_notes. Your code runs get_notes. The notes go back to the AI, which writes its reply using them.
ASK: In move three, who is running the function? (Your code.)
WATCH FOR students saying "the AI called get_notes": "It asked. Your code called it."
TEACHER-ONLY: RECORDED today. ai.step, step.type == "tool_call" and ai.run_tool are real, but the tool request in a run is a recording, not a live AI choice (pythonShim.ts; outline row 5). Say "in this run", never "watch it ask live". The last arrow (notes back to the AI) is the teaching picture of the full loop.`);

// 10 · check: who does what
add("check-who", { bg: C.bgB, gap: 36 }, `
${eyebrow("Your turn · say it: the AI, my code, or me")}
${h2("Who does each job?")}
${logRow("Asks for get_notes", "the AI", C.accent, 1, 440)}
${logRow("Runs get_notes", "💻 my code", C.good, 2, 590)}
${logRow("Decides which tools exist", "🧑 me", C.warn, 3, 740)}
`, `KEY: The AI asks, my code runs, and I choose which tools exist.
DO: One line at a time. Students say it aloud, then click to reveal.
LINE 1: the AI. It only asks.
LINE 2: my code. The AI never runs code.
LINE 3: me. The AI can only ask for tools you wrote.
WATCH FOR "the AI picks its own tools": "You wrote the list. It can only ask from that list."
SHOWS IT BY (outline): sees the AI choose the tool, and their own code runs it. Says: "The AI asked for my tool, but my code ran it."`);

// 11 · only what you gave
add("only-given", { bg: C.bgA, gap: 36 }, `
${h2("It can only use the tools you gave it")}
<div style="display:flex;flex-direction:column;gap:44px;flex:1;justify-content:center">
<div style="display:flex;flex-direction:row;gap:40px;align-items:baseline"><p style="font-family:${FONT.mono};font-size:44px;font-weight:600;color:${C.good};width:520px">✓ get_notes</p>${p("You wrote it. The AI can ask for it.", { size: 46, color: C.ink, weight: 600 })}</div>
<div style="display:flex;flex-direction:row;gap:40px;align-items:baseline"><p style="font-family:${FONT.mono};font-size:44px;font-weight:600;color:${C.bad};width:520px">✗ search_web</p>${p("No tool, so it can't search the web.", { size: 46, color: C.ink, weight: 600 })}</div>
<div style="display:flex;flex-direction:row;gap:40px;align-items:baseline"><p style="font-family:${FONT.mono};font-size:44px;font-weight:600;color:${C.bad};width:520px">✗ send_email</p>${p("No tool, so it can't send an email.", { size: 46, color: C.ink, weight: 600 })}</div>
</div>
${p("It can't do anything you gave no tool for.", { size: 42 })}
`, `KEY: The AI can only act through tools you wrote. No tool, no action.
SAY: The tool list is yours. If you wrote no search_web, it cannot search the web, even if it asks.
ASK: What would you have to write for it to send an email? (A tool. Then you decide what that tool really does.)
WATCH FOR "it can look anything up": "Only through tools you gave it."
TEACHER-ONLY: search_web and send_email are only examples of tools that do not exist. Lesson 6 covers what happens when the AI asks for one anyway.`);

// 12 · words can still be wrong
add("words-wrong", { bg: C.bgB, gap: 40 }, `
${h2("Its words can still be wrong")}
<div style="display:flex;flex-direction:column;gap:48px;flex:1;justify-content:center">
${p(`No tool means it can't <b style="color:${C.ink}">do</b> anything you didn't allow.`, { size: 50 })}
${p(`But its <b style="color:${C.ink}">words</b> can still be wrong, or unkind, when people read them.`, { size: 50 })}
${p("Lesson 8 holds anything that reaches people until a person says OK.", { size: 44, color: C.eyebrow, weight: 700 })}
</div>
`, `KEY: Tools limit what the AI can do. They do not make its words right or kind.
SAY: A short tool list is a good start. It does not check what the AI says. A wrong or unkind sentence is still just text, and people could read it.
ASK: So is a small tool list enough to make Quiz Master safe? (No. Lesson 8 adds a person's OK.)
TEACHER-ONLY: key understanding 5. This is the plant for Lesson 8's safe list and the person's OK; do not teach Lesson 8 here.`);

// 13 · better not always
add("better", { bg: C.bgA, pad: "112px 128px 160px", gap: 28 }, `
${h2("Using your book helps")}
<div style="display:flex;flex-direction:row;gap:96px;flex:1;align-items:center">
<div style="display:flex;flex-direction:column;gap:20px;align-items:flex-start">
${p("Without the notes", { size: 44, weight: 700, color: C.ink })}
${placeholder("the made-up reply from before", { w: 720, h: 190, size: 28 })}
${p("✗ not in the chapter", { size: 40, weight: 700, color: C.bad })}
</div>
<div style="display:flex;flex-direction:column;gap:20px;align-items:flex-start">
${p("With the get_notes tool", { size: 44, weight: 700, color: C.ink })}
${placeholder("the reply built on the notes", { w: 720, h: 190, size: 28 })}
${p("✓ matches the chapter", { size: 40, weight: 700, color: C.good })}
</div>
</div>
${p("More often right. Not always right.", { size: 44, color: C.ink, weight: 600 })}
${footer("the same question answered without and with the notes tool (a recorded run), and the honest wording of what was shown.")}
`, `KEY: With your notes the AI is more often right, but not always right.
SAY: Same question. On the left no notes. On the right, a run where the tool gave the AI your notes. Compare each with the chapter.
ASK: Does the right side prove the AI is always right now? (No. This is one run.)
PLACEHOLDER: the examples pass supplies the real pair. These are RECORDED runs today, so say "this run". Do not claim a rate.
TEACHER-ONLY: the ticks and crosses must be true for the chosen pair. A tool run that still gets a fact wrong is also worth showing in the examples pass.`);

// 14 · check: used the tool, is it right
add("check-used-tool", { bg: C.bgB, gap: 36 }, `
${eyebrow("Check · hold up 1, 2 or 3 fingers")}
${h2("The AI used your tool. Is the answer right?")}
<div style="display:flex;flex-direction:column;gap:36px;flex:1;justify-content:center">
${opt("1", "Yes. It used the tool, so it is right.")}
${opt("2", "Maybe. Put it next to your chapter.")}
${opt("3", "Yes. It can look anything up anyway.")}
</div>
<p data-build-in="pop 1" style="position:absolute;left:128px;bottom:88px;font-size:40px;font-weight:700;color:${C.good}">✓ 2. It can still misread, or ignore, what the tool gave it.</p>
`, `KEY: Using a tool does not prove the answer is right. You still check.
DO: Fingers on "3, 2, 1", then reveal.
ANSWER: 2.
WATCH FOR 1: "It can still misread the notes, or ignore them." WATCH FOR 3: "It can only use the tools you gave it."
STRETCH (outline): explain why "it used the tool" does not prove the answer is right.
SHOWS IT BY (outline): shows a made-up fact turning right once the notes are used, and says what is still checked.`);

// 15 · what we learned
add("learned", { bg: C.bgA, gap: 40 }, `
${h2("What we learned")}
<div style="display:flex;flex-direction:column;gap:40px;flex:1;justify-content:center">
${quote("It made that fact up because it never read my book.")}
${quote("The AI asked for my tool, but my code ran it.")}
${quote("Using my book makes it better, but I still check.")}
</div>
`, `KEY: Students can say these three lines in their own words.
DO: Ask three students, one line each. They say it first, then you point at the line.
SHOWS IT BY (outline): they write a tool that returns their chapter notes, see the AI choose it in this run, and show a made-up fact turning right once the notes are used.
HELP TAKEN AWAY LATER: the tool's outline is given now. In later lessons the child writes more of it alone.
TEACHER-ONLY: Lesson 6 builds on this: what if the AI asks for something else?`);

// 16 · next
add("next", { bg: C.bgB, gap: 36 }, `
${eyebrow("Next time · Lesson 6")}
${h2("What if it doesn't do what I planned?")}
${p("Next Quiz Master handles every kind of reply, and its tool can say no.", { size: 44 })}
<div style="flex:1"></div>
${pathStrip(6)}
`, `KEY: Bridge to Lesson 6: you have a tool, but the AI may not ask for it the way you planned.
SAY: Today Quiz Master got a tool that reads your chapter notes. Next time we find out what happens when the AI does something we didn't plan.
TEACHER-ONLY: keep today's tool code. Lesson 6 starts from it.`);

writeDeck(here, "How Does It Use My Source?", S, {
  s1: { description: "Opening: what we will learn, and what we carry in.", start: "cover" },
  s2: { description: "The AI has not read your book, so it can make up facts.", start: "never-read" },
  s3: { description: "A tool is a function you write; the AI asks, your code runs it.", start: "tool-is" },
  s4: { description: "You choose the tools, and your source helps but you still check.", start: "only-given" },
  s5: { description: "What we learned, and what comes next.", start: "learned" },
});
