// Lesson 2 learning deck: "Who is it for, and what do they need?" (Who Is Quiz Master For?). Visual-first (kids.mjs).
// Contract: ../../QUIZ-MASTER-M7-CORE-LEARNING.md, Lesson 2. Learning only: no story, no activities, no people drawn.
//   node lesson-02/build.mjs && node build-viewer.mjs lesson-02 && node shoot.mjs lesson-02
import { dirname } from "node:path";
import { fileURLToPath } from "node:url";
import {
  K, F2, ICON, kArrow, puzzle, puzzlePath, editor, ed, bubbleSlot, kFooter, kNote, notebookPage,
  kSlide, kTitle, kEyebrow, kText, kLabel, fig, writeKidsDeck, filePage, recipeCard,
} from "../kids.mjs";

const here = dirname(fileURLToPath(import.meta.url));
const S = [];
const add = (id, opts, inner, notes) => S.push({ id, html: kSlide(id, opts, inner, notes) });
const row = (inner, extra = "") => `<div style="display:flex;flex-direction:row;align-items:center${extra ? ";" + extra : ""}">${inner}</div>`;
const col = (inner, extra = "") => `<div style="display:flex;flex-direction:column${extra ? ";" + extra : ""}">${inner}</div>`;
const opt = (n, t) => row(`<p style="font-family:${F2.head};font-size:56px;font-weight:800;color:${K.coral};width:64px;flex:none">${n}</p>${kText(t, { size: 46, color: K.ink, weight: 700 })}`, "gap:24px;align-items:baseline");
const reveal = (t, color, top = 900, left = 120, n = 1) =>
  `<p data-build-in="pop ${n}" style="position:absolute;left:${left}px;top:${top}px;font-family:${F2.head};font-size:42px;font-weight:800;color:${color}">${t}</p>`;
// An icon with a cross over it: "not this one".
const crossed = (icon, size) => `<div style="position:relative;display:flex">${icon}<div style="position:absolute;left:${Math.round(size * 0.18)}px;top:${Math.round(size * 0.18)}px">${ICON.cross(Math.round(size * 0.64))}</div></div>`;
// A needs.json file drawn small, sitting in the flow (the file is always drawn the same way).
const fileIcon = (w, h, lines = []) => `<div style="position:relative;width:${w}px;height:${h}px;flex:none">${filePage({ left: 0, top: 0, w, h, name: "needs.json", lines, size: 34 })}</div>`;
const handLine = (n, size = 64, w = "") => `<p style="font-family:${F2.hand};font-size:${size}px;font-weight:600;color:#2A3F7A">${n}  ______________________${w}</p>`;
const big = (t, color = K.ink, size = 120) => `<p style="font-family:${F2.head};font-size:${size}px;font-weight:800;color:${color};line-height:1">${t}</p>`;

// 1 · cover
add("cover", { bg: K.cream, gap: 24 }, `
${row(`${col(`${kEyebrow("Module 7 · Build an AI Agent · Lesson 2 of 10")}
<h1 style="font-family:${F2.head};font-size:112px;font-weight:800;line-height:1.02;color:${K.ink}">Who is it for, and what do they need?</h1>
${kText("Today Quiz Master gains its needs file: what the person needs, and what it won't do.", { size: 40 })}`, "gap:20px;flex:1")}
${row(`${ICON.quiz(300)}${ICON.clock(220)}`, "gap:8px")}`, "gap:48px;flex:1")}
${kText("Quiz Master, piece by piece", { size: 28, weight: 800, color: K.muted })}
${puzzlePath(2)}
`, `KEY: Today the students find out who Quiz Master is for, and write down what that person needs.
SAY: Last time your code called an AI, and you saw it can be wrong. Today we answer a bigger question first: who is this program for?
SAY: The pieces at the bottom are the whole module. Today is piece 2, in orange: the needs file.
TEACHER-ONLY: no AI is needed in this lesson (outline, "Live or recorded today"). The person is a real person the student chooses today: a parent, an older sibling, or a teacher at their school who sets quizzes. No people are drawn on slides; the story pass names and draws people.`);

// 2 · today
const todayRow = (icon, t) => row(`<div style="width:420px;flex:none;display:flex;justify-content:center">${icon}</div>${kText(t, { size: 46, color: K.ink, weight: 700 })}`, "gap:40px");
add("today", { bg: K.sky, gap: 36 }, `
${kTitle("Today we will learn")}
${col(`
${todayRow(ICON.clock(130), "Quiz Master is for a real person, and saves their time.")}
${todayRow(ICON.thought(130), "Your guess about what they need is not knowing. Ask.")}
${todayRow(fileIcon(400, 170), "Their needs go in the needs file.")}
${todayRow(ICON.stop(130), "Say out loud what it will not do.")}
`, "gap:30px;flex:1;justify-content:center")}
`, `KEY: Four things: a real person, ask don't guess, the needs file, and what it won't do.
SAY: Read the four lines with them. Don't explain yet.
TEACHER-ONLY: these are the lesson's key understandings 1-4. Understanding 5 (their idea, the person's needs first) comes near the end.`);

// 3 · bridge from Lesson 1
add("bridge", { bg: K.cream, gap: 28 }, `
${kEyebrow("You bring this from Lesson 1")}
${kTitle("Quiz Master can be wrong")}
${row(`${fig(ICON.chip(270), "first call to the AI", "", 440)}${fig(ICON.bellQuiet(270), "a wrong reply: no error", "", 440)}${fig(ICON.notebook(270), "the Mistake Log", "", 440)}`, "gap:40px;justify-content:center;flex:1")}
${row(`${ICON.question(90)}${kText("So who says what a good quiz is?", { size: 52, color: K.coral, weight: 800 })}`, "gap:24px;justify-content:center")}
`, `KEY: Lesson 1 left a gap: a program that can be wrong needs someone to say what "good" means.
ASK: Last time, who checked the reply? (We did, against a real source.) Who decides what a good quiz even looks like? (Let them guess. Don't answer yet.)
SAY: A quiz can be correct and still useless to the person who has to use it. Today we find out who decides that.
WATCH FOR students who missed Lesson 1: "Quiz Master is the program we are building. The AI can write a quiz, and it can be wrong."`);

// 4 · software is for someone: it saves their time
add("time-saved", { bg: K.sand, gap: 28 }, `
${kTitle("Software is for someone")}
${row(`${fig(ICON.quiz(400, false), "a weekly quiz", "someone has to make it", 520)}${kArrow(160, K.muted)}${fig(ICON.clock(400), "their time", "saved by Quiz Master", 520)}`, "gap:24px;justify-content:center;flex:1")}
${kText("Whose time does it save?", { size: 54, color: K.ink, weight: 800, align: "center" })}
`, `KEY: Software is worth building only if it saves a real person real time.
SAY: Before any code, ask: whose time does it save? Quiz Master writes a weekly quiz. Someone spends time on that quiz.
ASK: Who do you know who writes quizzes or tests? (A parent, a sibling, a teacher.)
WATCH FOR "it is for me, because I want to build it": "You are the builder. Today we pick the person it is for."`);

// 5 · how much, how often
add("how-much", { bg: K.cream, gap: 28 }, `
${kTitle("How much time? How often?")}
${row(`${fig(ICON.clock(400), "how many minutes?", "", 520)}${big("×", K.muted)}${fig(ICON.calendar(400), "every week", "", 520)}`, "gap:24px;justify-content:center;flex:1")}
${kText("A program that saves nobody's time is not worth building.", { size: 48, color: K.ink, weight: 800, align: "center" })}
`, `KEY: Ask two more things: how much time, and how often. Every week is what makes it worth building.
SAY: Saving one minute once is nothing. Saving twenty minutes every week adds up.
ASK: How long might your person spend on a weekly quiz? (Let them guess. We will check.)`);

// 6 · who decides what good means
add("who-decides", { bg: K.sky, gap: 28 }, `
${kTitle("Your person decides what good means")}
${row(`${fig(crossed(ICON.laptop(300), 300), "not your code", "", 440)}${fig(crossed(ICON.chip(300), 300), "not the AI", "", 440)}${fig(fileIcon(400, 300), "your person's answers", "what a good quiz is, to them", 560)}`, "gap:40px;justify-content:center;flex:1")}
${kText("Pick one real person: a parent, an older sibling, or a teacher at your school.", { size: 42, color: K.ink, weight: 700, align: "center" })}
`, `KEY: The person it is for is real, chosen by the student, and that person decides what a good quiz is.
SAY: Pick one real person who sets quizzes. They will use Quiz Master. At the end of the module you will watch them use it.
ASK: Why not you? (You are not the one using it every week.) Why not the AI? (The AI has never met your person.)
WATCH FOR "the AI knows what a good quiz is": "The AI can write a quiz. Only your person can say if it is good for them."
TEACHER-ONLY (outline, Suneet 14 Nov): the person is real. The class teacher stands in only if that person cannot be reached, and says so. No person is drawn here on purpose: the storyline pass does that. The file stands for what the person tells us. How their answers reach the lesson (a take-home ask, or a short visit to the call) is for later passes.`);

// 7 · guess first (the notebook the student writes)
add("predict", { bg: K.cream, gap: 24 }, `
${kEyebrow("Guess first · write it down")}
${kTitle("What does your person need from a weekly quiz?")}
${row(`${ICON.thought(440)}${col(`${handLine("1")}${handLine("2")}${handLine("3")}`, "gap:44px")}`, "gap:72px;flex:1;justify-content:center")}
${kText("Write three needs. Your guess is never marked.", { size: 40, color: K.muted })}
`, `KEY: Everyone commits to a guess before they ask. A guess is never marked.
DO: Each student writes three things they think their person needs from a weekly quiz. On paper, or in the chat.
ASK one student: why those three? Don't correct. Their reasons are the point.
TEACHER-ONLY: keep the guesses. The next slide puts them next to the person's real answers, and the student names one difference.`);

// 8 · real answers
add("answers", { bg: K.sky, pad: "96px 120px 150px", gap: 24 }, `
${kEyebrow("Now ask them")}
${kTitle("Your guess next to their real answers")}
${row(`${col(`${ICON.thought(300)}${handLine("1", 44)}${handLine("2", 44)}${handLine("3", 44)}`, "gap:14px;align-items:flex-start;width:700px")}
${col(`${kLabel("Their real answers", { size: 38, color: K.muted })}${bubbleSlot("the real person's answers to a few questions about their weekly quiz", { w: 900, h: 400, size: 32 })}`, "gap:16px")}`, "gap:64px;flex:1;align-items:center")}
${kText("Find one difference. Say it aloud.", { size: 46, color: K.coral, weight: 800 })}
${kFooter("the questions to ask and a real set of answers, with one that would surprise a student.")}
`, `KEY: Put the guess beside the real answers and find one difference.
DO: Show the person's answers (the examples pass supplies them; the questions to ask are given to the student). The student says one difference aloud.
ASK: Which answer did you not expect? Would you ever have guessed it? (Often not.)
WATCH FOR "my guess was close enough": "Look at the one thing you missed. Would your quiz have worked for them without it?"
PLACEHOLDER: the examples pass writes the questions and real example answers that a student would not guess.
SHOWS IT BY (outline): writes their guess first, then compares it with the person's real answers and names one difference.`);

// 9 · your guess is not knowing
add("guess-not-know", { bg: K.sand, gap: 28 }, `
${kTitle("Your guess is not knowing")}
${row(`${fig(ICON.thought(380), "what you would want", "your guess", 560)}${big("≠", K.coral, 180)}${fig(fileIcon(440, 340), "what they need", "only they know", 600)}`, "gap:24px;justify-content:center;flex:1")}
${kText("So ask.", { size: 64, color: K.coral, weight: 800, align: "center" })}
`, `KEY: A guess is about you. Their answer is about them. Ask, because asking finds things you would never guess.
SAY: You guessed what they need. But you only know what you would want. Only they know what they need.
WATCH FOR "I know what they want": "You know what you would want. Ask."`);

// 10 · check: surprise
add("check-surprise", { bg: K.cream, gap: 28 }, `
${kEyebrow("Check · hold up 1, 2 or 3 fingers")}
${kTitle("Their answer is not what you guessed. What now?")}
${row(`${col(`${opt("1", "Keep my guess. I know best.")}${opt("2", "Build for what they said.")}${opt("3", "Ask the AI who is right.")}`, "gap:36px;flex:1")}
${row(`${ICON.thought(260)}${big("≠", K.coral, 130)}${fileIcon(430, 280)}`, "gap:8px")}`, "gap:48px;flex:1")}
${reveal("✓ 2. They will use it, so their answer is the one that counts.", K.green)}
`, `KEY: When the person's answer differs from your guess, build for the person's answer.
DO: Read the question. On "3, 2, 1", everyone shows fingers. Then click to reveal.
ANSWER: 2.
WATCH FOR 1 (I know best): "You know what you would want. They know what they need." WATCH FOR 3 (ask the AI): "The AI has never met your person. Only they can say."
SHOWS IT BY (outline): the student names a real difference between their guess and the real answer, then builds for the answer.`);

// 11 · the needs file (drawn as the page the student writes)
add("needs-file", { bg: K.sky, pad: "96px 120px 150px", gap: 24 }, `
${kTitle("Their needs go in the needs file")}
${filePage({ left: 120, top: 240, w: 1100, h: 500, name: "needs.json", size: 56, lines: [
  { label: "need 1:", text: "______________" },
  { label: "need 2:", text: "______________" },
  { label: "won't do:", text: "__________, because ______", color: "#B7321F" },
] })}
<div style="position:absolute;left:1250px;top:440px">${kArrow(110, K.muted)}</div>
<div style="position:absolute;left:1390px;top:320px">${fig(ICON.laptop(280), "your program", "reads the file", 400)}</div>
${kFooter("the person's real needs and 'won't do' lines, written in the student's words (given format, one idea of their own).")}
`, `KEY: New word: the needs file. It holds what the person needs, and what it will not do, in a file the program reads, apart from the code.
SAY: Your person's answers become the needs file. Your program reads that file. The needs are not mixed into the code.
ASK: Have you read a file from Python before? (Yes, files and JSON from earlier modules.) So what is new here? (What is in the file: the person's needs and limits.)
WATCH FOR "a rule": "In this module a rule is only ever a prompt rule, later. These are the person's needs, in the needs file."
TEACHER-ONLY: the file is drawn the same way in every lesson. The real file format is given to students in the activity. Later lessons use it: in the prompt (Lesson 4) and as checks in code (Lesson 8).`);

// 12 · the program reads it
add("read-file", { bg: K.cream, gap: 28 }, `
${kTitle("Your code reads the file")}
${row(`${fileIcon(400, 300)}${kArrow(130, K.muted)}${editor([`needs = json.${ed.f("load")}(${ed.f("open")}(${ed.s('"needs.json"')}))`], { width: 1000, size: 36, file: "quiz_master.py" })}`, "gap:24px;justify-content:center;flex:1")}
${kText("A file your program reads, apart from your code.", { size: 48, color: K.ink, weight: 800, align: "center" })}
`, `KEY: The program reads the needs file as data. The needs stay apart from the code.
SAY: json.load and open are things you already know. What is new is what is inside the file: the person's needs.
TEACHER-ONLY: the file name and format here only show the idea; the real needs file format is given in the activity.`);

// 13 · why keep them apart
add("why-apart", { bg: K.sand, gap: 24 }, `
${kTitle("Why keep the needs apart from the code?")}
${row(`${col(`${kLabel("✗ Needs typed in the code", { size: 44, color: K.red })}${editor([`options = ${ed.n("4")}`, `answers = ${ed.n("1")}`, `${ed.c("# a need changes: edit the program")}`], { width: 820, size: 32 })}`, "gap:28px;align-items:center;flex:1")}
${col(`${kLabel("✓ Needs in the needs file", { size: 44, color: K.green })}${row(`${fileIcon(430, 290)}${kArrow(90, K.muted)}${ICON.laptop(290)}`, "gap:8px")}${kText("A need changes: edit one file.", { size: 42, color: K.ink, weight: 700, align: "center" })}`, "gap:28px;align-items:center;flex:1")}`, "gap:64px;flex:1;align-items:center")}
${kText("Later, the prompt and the checks in code read the needs file.", { size: 40, align: "center" })}
`, `KEY: The needs live in a file so they can change without rewriting the program.
SAY: Next week your person may say "five options, not four". If the needs are in a file, you change one line in the file. Nothing else changes.
ASK: What else could read the same file? (The prompt in Lesson 4, the checks in code in Lesson 8.)
WATCH FOR "I'll just type the needs into my program": "Then every change means editing the program. Keep them in the needs file. Your code reads it."
TEACHER-ONLY: the code on the left is a teaching picture of the idea, not a real needs file.`);

// 14 · check: where do needs change
add("check-where", { bg: K.cream, gap: 28 }, `
${kEyebrow("Check · hold up 1, 2 or 3 fingers")}
${kTitle("Your person's needs change next week. What do you change?")}
${row(`${col(`${opt("1", "The lines in my program that hold them.")}${opt("2", "The needs file.")}${opt("3", "Nothing. The AI will work it out.")}`, "gap:36px;flex:1")}
${ICON.quiz(280, false)}`, "gap:48px;flex:1")}
${reveal("✓ 2. Your code reads the file again, so the change reaches it.", K.green)}
`, `KEY: When a need changes, edit the needs file. The program reads it again.
DO: Fingers on "3, 2, 1", then reveal.
ANSWER: 2.
WATCH FOR 1: "Then you edit the program every time. Keep the needs in the file." WATCH FOR 3: "The AI has never seen the file unless your code puts it there."`);

// 15 · what it will NOT do
add("wont-do", { bg: K.sky, pad: "96px 120px 150px", gap: 24 }, `
${kTitle("What it will NOT do is part of the plan")}
${row(`${ICON.stop(300)}${kArrow(110, K.muted)}
<div style="position:relative;width:1040px;height:540px;flex:none">${filePage({ left: 0, top: 0, w: 1040, h: 540, name: "needs.json", size: 52, lines: [
  { label: "need 1:", text: "______________" },
  { label: "need 2:", text: "______________" },
  { label: "won't do:", text: "__________", color: "#B7321F" },
  { label: "because:", text: "__________", color: "#B7321F" },
] })}</div>`, "gap:36px;flex:1;justify-content:center")}
${kText("Say it out loud. Then write it in the needs file.", { size: 46, color: K.ink, weight: 800 })}
${kFooter("real 'will not do' lines with reasons, drawn from what the person said.")}
`, `KEY: Writing down what it will NOT do is part of the design, and it is what lets a person trust it.
SAY: A program that tries to do everything is hard to finish and hard to trust. A short list of things it will never do tells your person where they stand.
ASK: Which is easier to trust: a program that says what it won't do, or one that says nothing? (The one that says it.)
WATCH FOR "more features means more useful": "Each extra feature is one more place to go wrong. Saying no keeps it small."
PLACEHOLDER: the examples pass picks real "will not do" lines that fit this person.
TEACHER-ONLY: the "won't do" line is written into the same needs file. Lesson 8 later enforces these with checks in code. Today they only say the lines out loud and write them down.
SHOWS IT BY (outline): picks what Quiz Master will not do, each with a reason.`);

// 16 · check: trust
add("check-trust", { bg: K.cream, gap: 28 }, `
${kEyebrow("Check · hold up 1, 2 or 3 fingers")}
${kTitle("What makes your person trust Quiz Master more?")}
${row(`${col(`${opt("1", "More things it can do.")}${opt("2", "Being told what it will never do.")}${opt("3", "A cleverer AI choosing for them.")}`, "gap:36px;flex:1")}
${ICON.quiz(300, false)}`, "gap:48px;flex:1")}
${reveal("✓ 2. A clear limit tells them where they stand.", K.green)}
`, `KEY: Trust comes from clear limits, not from more features.
DO: Fingers on "3, 2, 1", then reveal.
ANSWER: 2.
WATCH FOR 1 (more is better): "Each extra thing is one more way to be wrong. A clear limit lets them rely on it." WATCH FOR 3 (the AI decides): "The person decides what good is. The AI doesn't know your person."`);

// 17 · your idea vs their need
add("your-idea", { bg: K.sand, gap: 28 }, `
${kEyebrow("Say it aloud · whose one wins?")}
${kTitle("You can add an idea of your own")}
${kText("Which one does Quiz Master follow?", { size: 50, color: K.ink, weight: 800 })}
${row(`${fig(ICON.thought(340), "your idea", "", 480)}${big("≠", K.coral, 160)}${fig(fileIcon(420, 320), "their need", "", 560)}`, "gap:24px;justify-content:center;flex:1")}
${reveal("✓ Their need comes first. Keep your idea for later, or ask them about it.", K.green)}
`, `KEY: The student may add an idea of their own, but the person's needs come first when they disagree.
DO: Students say their answer aloud, then reveal.
ANSWER: their need.
WATCH FOR "it's my program, so my idea wins": "It is for them. Ask them about your idea. If they say yes, add it."
STRETCH (Grade 8 or a strong student): two needs from the person conflict with each other. Which wins, and how would you decide? (Ask the person which matters more.)
SHOWS IT BY (outline): adds one idea of their own to the needs file.`);

// 18 · what we learned
const said = (icon, t) => row(`<div style="width:130px;flex:none;display:flex;justify-content:center">${icon}</div>${kText(t, { size: 44, color: K.ink, weight: 700 })}`, "gap:28px");
add("learned", { bg: K.sky, gap: 28 }, `
${kTitle("What we learned")}
${row(`${col(`${said(ICON.quiz(110, false), "I built it for my person. They decide what a good quiz is, not me and not the AI.")}
${said(ICON.thought(110), "I guessed first, then asked, and one answer surprised me.")}
${said(ICON.stop(110), "Writing down what it won't do makes it trustworthy.")}`, "gap:40px;flex:1")}
${col(`${puzzle(240, "today")}${kLabel("Piece 2 is in", { size: 36, color: K.coral })}${kText("the needs file", { size: 30, align: "center" })}`, "align-items:center;gap:8px;width:360px")}`, "gap:48px;flex:1")}
`, `KEY: Students can say these three lines in their own words.
DO: Ask three students, one line each. They say it, then you point at the line.
SHOWS IT BY (outline): guess first, then the real answers and one named difference; their needs file with one idea of their own; what it won't do, each with a reason. Says: "The person who uses it decides what good means. I asked instead of guessing."
HELP TAKEN AWAY LATER: today the questions to ask and the file format are given. Lesson 4 puts the needs into the prompt; Lesson 8 enforces them with checks in code.`);

// 19 · next
add("next", { bg: K.cream, gap: 24 }, `
${kEyebrow("Next time · Lesson 3")}
${row(`${col(`${kTitle("Can a program use its answer?")}${kText("Next Quiz Master gains a question in an exact shape, checked by code.", { size: 40 })}`, "gap:20px;flex:1")}${row(`${puzzle(220, "later")}${ICON.card(260)}`, "align-items:center;gap:16px")}`, "gap:48px;flex:1")}
${puzzlePath(3)}
`, `KEY: Bridge to Lesson 3: the AI answers in sentences, but a program needs exact parts.
SAY: Today Quiz Master got its needs file. Next time we ask the AI for a question the program can really use.
DO (before next class): keep your needs file. Lesson 3 uses what a good question must hold.
TEACHER-ONLY: Lesson 3 uses the live AI call ai.ask; the child's own code parses the reply.`);

writeKidsDeck(here, "Who Is It For, and What Do They Need?", S, {
  s1: { description: "Opening, and the bridge from Lesson 1.", start: "cover" },
  s2: { description: "Software is for a real person, who decides what good means.", start: "time-saved" },
  s3: { description: "A guess is not knowing: guess first, then ask.", start: "predict" },
  s4: { description: "Their needs go in the needs file, apart from the code.", start: "needs-file" },
  s5: { description: "What it will not do, and the person's needs first.", start: "wont-do" },
  s6: { description: "What we learned, and what comes next.", start: "learned" },
});
