// Lesson 1 learning deck: "Can my code talk to an AI?" (Ask It Anything). Visual-first restyle, 14 Nov.
// Contract: ../../QUIZ-MASTER-M7-CORE-LEARNING.md, Lesson 1. Learning only: no story, no activities.
// Suneet, 14 Nov: visual first, not too kiddish (Grades 6-8), more slides if needed, the idea must be clear.
//   node lesson-01/build.mjs && node build-viewer.mjs lesson-01 && node shoot.mjs lesson-01
import { dirname } from "node:path";
import { fileURLToPath } from "node:url";
import {
  K, F2, ICON, kArrow, puzzle, puzzlePath, editor, ed, bubbleSlot, kFooter, kNote,
  kSlide, kTitle, kEyebrow, kText, kLabel, fig, writeKidsDeck,
} from "../kids.mjs";

const here = dirname(fileURLToPath(import.meta.url));
const S = [];
const add = (id, opts, inner, notes) => S.push({ id, html: kSlide(id, opts, inner, notes) });
const row = (inner, extra = "") => `<div style="display:flex;flex-direction:row;align-items:center${extra ? ";" + extra : ""}">${inner}</div>`;
const col = (inner, extra = "") => `<div style="display:flex;flex-direction:column${extra ? ";" + extra : ""}">${inner}</div>`;
// An arrow with a small drawn thing riding on it (the message in flight) and a word under it.
const flight = (icon, word, w = 170) => col(`${icon}${kArrow(w)}<p style="font-size:28px;font-weight:700;color:${K.muted}">${word}</p>`, "align-items:center;gap:4px");
const opt = (n, t) => row(`<p style="font-family:${F2.head};font-size:56px;font-weight:800;color:${K.coral};width:64px">${n}</p>${kText(t, { size: 46, color: K.ink, weight: 700 })}`, "gap:24px;align-items:baseline");
const reveal = (t, color, top, left = 120, n = 1) =>
  `<p data-build-in="pop ${n}" style="position:absolute;left:${left}px;top:${top}px;font-family:${F2.head};font-size:42px;font-weight:800;color:${color}">${t}</p>`;

// 1 · cover: the first call, and the ten pieces of Quiz Master
add("cover", { bg: K.cream, gap: 24 }, `
${row(`${col(`${kEyebrow("Module 7 · Build an AI Agent · Lesson 1 of 10")}
<h1 style="font-family:${F2.head};font-size:112px;font-weight:800;line-height:1.02;color:${K.ink}">Can my code talk to an AI?</h1>
${kText("Today Quiz Master gains its first call to the AI, and the Mistake Log.", { size: 40 })}`, "gap:20px;flex:1")}
${row(`${ICON.laptop(190)}${flight(ICON.plane(70), "prompt", 150)}${ICON.chip(190)}`, "gap:12px")}`, "gap:48px;flex:1")}
${kText("Quiz Master, piece by piece", { size: 28, weight: 800, color: K.muted })}
${puzzlePath(1)}
`, `KEY: Today the students call an AI from their own code, and find out two things that are new about it.
SAY: For fifty classes you wrote every line yourself. From today, AI is allowed. Over ten lessons you will build Quiz Master, a program that uses an AI to write a weekly quiz for a real person.
SAY: The pieces at the bottom are the whole module. Each lesson adds one piece. Today is piece 1, in orange.
TEACHER-ONLY: learning-only deck. The story, the person and the activities come in later passes.`);

// 2 · today
const todayRow = (icon, t) => row(`${icon}${kText(t, { size: 50, color: K.ink, weight: 700 })}`, "gap:48px");
const three = row([K.paper, K.mint, K.sky].map((c) => ICON.bubble(78, c)).join(""), "gap:4px;width:250px");
add("today", { bg: K.sky, gap: 40 }, `
${kTitle("Today we will learn")}
${col(`
${todayRow(`<div style="width:250px;display:flex;justify-content:center">${ICON.plane(120)}</div>`, "How your code sends a prompt to an AI.")}
${todayRow(three, "Why the same prompt can get different replies.")}
${todayRow(`<div style="width:250px;display:flex;justify-content:center">${ICON.bellQuiet(120)}</div>`, "Why a wrong reply raises no error, so you check it.")}
`, "gap:44px;flex:1;justify-content:center")}
`, `KEY: Three things: send a prompt, replies can differ, a wrong reply raises no error.
SAY: Read the three lines with them. Don't explain yet. Each one gets its own part of the lesson.
TEACHER-ONLY: these are the lesson's key understandings 1-3. Understandings 4 (you check) and 5 (the Mistake Log) follow from number 3.`);

// 3 · remember: an API call, from Module 5
add("remember", { bg: K.cream, gap: 28 }, `
${kEyebrow("You already know this · Module 5")}
${kTitle("Calling an API")}
${row(`${fig(ICON.laptop(210), "your code")}${flight(ICON.plane(80), "request")}${fig(ICON.server(210), "an API", "for example, weather data")}${flight(ICON.data(80), "response")}${fig(ICON.laptop(210), "your code")}`, "gap:8px;justify-content:center;flex:1")}
${row(`${row(`${ICON.data(70)}${ICON.data(70)}${kText(`<b style="color:${K.ink}">Same request,</b> same data back.`, { size: 40 })}`, "gap:8px")}${row(`${ICON.bellLoud(84)}${kText(`<b style="color:${K.ink}">It fails?</b> You get an error.`, { size: 40 })}`, "gap:16px")}`, "gap:120px;justify-content:center")}
`, `KEY: Recall Module 5: a request goes out, a response comes back; same request, same data; failure gives an error.
ASK: What happens when you call a weather API twice in a row for the same city? (The same data, unless the weather changed.) What happens when the server is down? (An error, a status code like 500, or a timeout.)
SAY: Keep those two facts in your head. Today we test whether they still hold for an AI.
WATCH FOR students who never finished Module 5: say "an API is a service your code asks for data. It answers with data, or with an error."`);

// 4 · calling an AI looks the same
add("prompt-flow", { bg: K.sand, gap: 28 }, `
${kTitle("Calling an AI looks the same")}
${row(`${fig(ICON.laptop(210), "your code")}${flight(ICON.plane(80), "prompt")}${fig(ICON.chip(210), "the AI")}${flight(ICON.bubble(80), "reply (text)")}${fig(ICON.laptop(210), "your code")}`, "gap:8px;justify-content:center;flex:1")}
${kText(`A <b style="color:${K.coral}">prompt</b> is what your code sends to the AI.`, { size: 52, color: K.ink, weight: 700, align: "center" })}
`, `KEY: New word: prompt. It is what your code sends; the reply comes back as text, like any API response.
SAY: The AI is called like an API. Your code sends a prompt. A reply comes back as text.
ASK: What comes back? (Text: a reply in words.) Where does the AI run? (On a server, not inside your program.)
WATCH FOR "the AI runs inside my program": "It runs on a server. Your code sends a request and waits for the reply."`);

// 5 · the call in code (its own slide: the code is the student's own editor)
add("prompt-code", { bg: K.cream, gap: 36 }, `
${kTitle("In your code, it's two lines")}
${row(`${editor([`reply = ${ed.k("await")} ai.${ed.f("ask")}(${ed.s('"…your question…"')})`, `${ed.f("print")}(reply)`], { width: 1080, size: 38 })}
${col(`${row(`${ICON.plane(72)}${kText("the prompt goes out", { size: 38, color: K.ink, weight: 700 })}`, "gap:20px")}${row(`${ICON.bubble(72)}${kText("the reply comes back as text", { size: 38, color: K.ink, weight: 700 })}`, "gap:20px")}`, "gap:36px")}`, "gap:64px;flex:1")}
`, `KEY: The real call: await ai.ask(prompt) returns the reply as a string.
SAY: await, because it takes a moment, just like fetching in Module 5. The reply goes into the variable reply, then we print it.
ASK: What type is reply? (A string.)
TEACHER-ONLY: ai.ask is the real call students use (client/src/lib/agent/pythonShim.ts). It is live in the lesson. HELP TAKEN AWAY LATER: in Lesson 1 the call is given; from Lesson 3 they write it.`);

// 6 · two things are new (a picture for each)
const newCol = (n, pic, t) => col(`<p style="font-family:${F2.head};font-size:96px;font-weight:800;color:${K.coral};line-height:1">${n}</p>${row(pic, "gap:16px;height:360px")}${kText(t, { size: 46, color: K.ink, weight: 800 })}`, "gap:20px;flex:1");
add("two-new", { bg: K.sky, gap: 36 }, `
${kTitle("For an AI, two things are new")}
${row(`${newCol("1", `${ICON.plane(110)}${kArrow(80)}${ICON.chip(200)}${kArrow(80)}${col([K.paper, K.mint, K.sun].map((c) => ICON.bubble(110, c)).join(""), "gap:0")}`, "The same prompt can get a different reply.")}
${newCol("2", `${ICON.bubble(240)}${ICON.bellQuiet(200)}`, "A wrong reply raises no error.")}`, "gap:96px;flex:1;align-items:flex-start")}
`, `KEY: The two Module 5 facts break for an AI. Name them now; the next slides show each one.
SAY: Remember the two API facts: same request, same data; failure gives an error. For an AI, both change.
DO: Don't prove them yet. Students predict on the next slide before they see a single reply.
TEACHER-ONLY: the three bubbles are drawn in different colours to mean "different", not "wrong".`);

// 7 · predict
add("predict", { bg: K.cream, gap: 28 }, `
${kEyebrow("Predict first · write it down")}
${kTitle("Same prompt, three times. Same reply each time?")}
${row(`${editor([`${ed.k("for")} i ${ed.k("in")} ${ed.f("range")}(${ed.n("3")}):`, `    reply = ${ed.k("await")} ai.${ed.f("ask")}(PROMPT)`, `    ${ed.f("print")}(i + ${ed.n("1")}, reply)`], { width: 940, size: 36 })}
${col(`${row(`${ICON.chip(110)}${kArrow(70)}${col(`${ICON.question(56)}${ICON.question(56)}${ICON.question(56)}`, "gap:0")}`, "gap:12px")}
${opt("A", "The same three times")}${opt("B", "Different")}`, "gap:28px")}`, "gap:80px;flex:1")}
`, `KEY: Everyone commits to a prediction before any reply is shown. A prediction is never marked.
DO: Read the loop together: one prompt, sent three times, each reply printed with its number. Then everyone writes A (same) or B (different) on paper, or says it on the call.
ASK one student: why did you predict that? Typical A reason: "It's a computer; same input, same output." Typical B reason: "AI is random." Both are fair guesses. Don't correct yet.
TEACHER-ONLY: do NOT show or say the answer before the run. The next slide shows real replies.`);

// 8 · one prompt, three replies
add("replies", { bg: K.sky, pad: "96px 120px 150px", gap: 24 }, `
${kTitle("One prompt, three replies")}
${row(`${col(`${ICON.plane(80)}${ICON.chip(180)}`, "align-items:center;gap:8px")}
${col(`${kArrow(120)}${kArrow(120)}${kArrow(120)}`, "gap:84px")}
${col([1, 2, 3].map((n) => bubbleSlot(`reply ${n}: a real reply to the same prompt`, { w: 1180, h: 130 })).join(""), "gap:22px")}`, "gap:28px;flex:1")}
${kText("Nothing is broken. This AI's replies can differ every time.", { size: 46, color: K.ink, weight: 800 })}
${kFooter("three real replies to one prompt, where the difference is one a student would notice (a different fact or answer, not only wording).")}
`, `KEY: Same prompt, different replies, and nothing is broken.
SAY: Compare your prediction. Who said A? Who said B? Both were reasonable. Now we know.
ASK: What is different between the replies: only the wording, or the actual answer? (Point to the difference.)
WATCH FOR "it's broken" or "it's lagging": "Nothing failed. Every call came back. This AI just doesn't promise the same reply twice."
PLACEHOLDER: the examples pass picks the prompt and proves on the live staging route that repeats differ in a way a student notices.
TEACHER-ONLY: the lesson AI runs with temperature 1 (api/_liveai/lessonAi.ts), so differences are expected. If a live run gives three near-identical replies, say so honestly and show the labelled example.`);

// 9 · why replies differ: a sentence that forks
const fork = `<svg aria-label="one sentence splitting into three paths" width="360" height="420" viewBox="0 0 360 420" style="flex:none" xmlns="http://www.w3.org/2000/svg" fill="none" stroke-linecap="round">
<path d="M10 210 C 150 210, 170 60, 350 60" stroke="${K.coral}" stroke-width="26"/>
<path d="M10 210 C 150 210, 200 210, 350 210" stroke="${K.coral}" stroke-width="15"/>
<path d="M10 210 C 150 210, 170 360, 350 360" stroke="${K.coral}" stroke-width="8"/></svg>`;
add("why-differ", { bg: K.cream, gap: 24 }, `
${kTitle("Why can the replies differ?")}
${row(`<p style="font-family:${F2.head};font-size:58px;font-weight:800;color:${K.ink};width:460px;line-height:1.1">Plants make food using …</p>${fork}
${col(["sunlight", "light", "energy"].map((w) => `<p style="font-family:${F2.head};font-size:60px;font-weight:800;color:${K.ink};height:150px;display:flex;align-items:center">${w}</p>`).join(""), "gap:0")}`, "gap:24px;flex:1")}
${kText("It writes a reply one word at a time, picking from likely words.", { size: 44, color: K.ink, weight: 800 })}
${kNote("A teaching picture: a thicker path means a more likely word. Not real numbers. All three words are right.")}
`, `KEY: The AI writes a reply word by word and picks from likely next words with some chance, so the same prompt can come out differently.
SAY: The AI doesn't look the answer up. It writes the reply fresh, one word after another. At each word there are several likely choices, and it picks one with some chance. A different pick early on can lead to a different sentence, and sometimes a different answer.
ASK: If it always picked the single most likely word, what would happen to repeats? (They would come out the same much more often.)
STRETCH: Why might a quiz writer actually want some variety? (Different questions each week.) When would variety be a problem? (When you need the same right answer every time, like a fact.)
WATCH FOR "the AI thinks of different answers" or "changes its mind": "It doesn't think. It picks words with some chance."
TEACHER-ONLY: a teaching picture, not a real AI result (the slide says so). All three words are right, on purpose: different is not wrong. "Word" simplifies tokens; that's fine at this level.`);

// 10 · check: your friend's reply is different
add("check-differ", { bg: K.sand, gap: 28 }, `
${kEyebrow("Check · hold up 1, 2 or 3 fingers")}
${kTitle("Your friend's reply is different from yours. Why?")}
${row(`${col(`${opt("1", "The AI is broken today.")}${opt("2", "That is normal for this AI.")}${opt("3", "Your friend is using a different AI.")}`, "gap:32px;flex:1")}
${row(`${col(`${ICON.bubble(120, K.mint)}${ICON.person(150, K.teal)}`, "align-items:center")}${col(`${ICON.bubble(120, K.sun)}${ICON.person(150, K.blue)}`, "align-items:center")}`, "gap:40px")}`, "gap:48px;flex:1")}
${reveal("✓ 2. Nothing failed. Its replies can differ every time.", K.green, 900)}
`, `KEY: Different replies to the same prompt are normal, not a fault.
DO: Read the question. On "3, 2, 1", everyone shows fingers. Then click to reveal.
ANSWER: 2.
WATCH FOR 1 (broken): "Did any call fail? No. Every call came back." WATCH FOR 3 (a different AI): "Same lesson, same AI. Even your own three runs differed."
SHOWS IT BY (outline): predicts whether repeats will match, runs the same prompt more than once, compares. This check is the "says" half: "Same question, different answers. That isn't a bug."`);

// 11 · a wrong reply looks just like a right one
const replyCol = (label) => col(`${kLabel(label, { size: 40 })}${bubbleSlot(`${label}: a real reply`, { w: 760, h: 300, size: 32 })}
${row(`${ICON.bellQuiet(90)}${kText("no error", { size: 38, color: K.ink, weight: 700 })}`, "gap:16px")}
${row(`${ICON.megaphone(90)}${kText("sounds sure", { size: 38, color: K.ink, weight: 700 })}`, "gap:16px")}`, "gap:16px;align-items:flex-start");
add("wrong-looks-right", { bg: K.cream, pad: "96px 120px 150px", gap: 24 }, `
${kTitle("A wrong reply looks just like a right one")}
${row(`${replyCol("Reply A")}${replyCol("Reply B")}`, "gap:120px;flex:1;align-items:flex-start;padding-top:16px")}
${reveal("✓ matches the textbook", K.green, 860, 120, 1)}
${reveal("✗ does not match the textbook", K.red, 860, 1000, 2)}
${kFooter("one real right reply and one real wrong reply to chapter questions, both from the live AI.")}
`, `KEY: From the outside, a right reply and a wrong reply look identical: no error, same confident tone.
SAY: Look at both. No error on either. Both sound sure. Which one is right? You can't tell from here.
DO: Let them guess, then click twice to reveal what the textbook says.
ASK: What would Python have shown if Reply B was wrong? (Nothing. It's just text.)
WATCH FOR "the wrong one would sound unsure": "It sounded just as sure. Sure is a tone, not a check."
PLACEHOLDER: the examples pass proves a chapter question the live AI gets wrong often enough to rely on (truth section of the core-learning doc). Until then, a labelled example.`);

// 12 · what an error tells you
const errRow = (icon, word, color, t) => row(`<div style="width:150px;display:flex;justify-content:center">${icon}</div><p style="font-family:${F2.mono};font-size:42px;font-weight:600;color:${color};width:330px">${word}</p>${kText(t, { size: 46, color: K.ink, weight: 700 })}`, "gap:32px");
add("error-means", { bg: K.sky, gap: 32 }, `
${kTitle("What an error tells you, and what it doesn't")}
${col(`${errRow(ICON.bellLoud(120), "error", K.red, "The call failed. No reply came back.")}
${errRow(ICON.bellQuiet(120), "no error", K.green, "A reply came back. Right or wrong, it can't say.")}
${errRow(ICON.megaphone(120), "sounds sure", K.muted, "Tells you nothing about whether it's right.")}`, "gap:36px;flex:1;justify-content:center")}
`, `KEY: An error only means the call failed. It never means the answer is wrong, and no error never means it's right.
SAY: In Module 5 an error was useful: it told you something went wrong. Here, the worst problem, a wrong answer, never raises one.
ASK: So if no error appears, what do you know? (Only that a reply came back.)
WATCH FOR "I'll add try/except to catch wrong answers": "try/except catches failed calls. A wrong answer isn't a failure to Python. It's just text."`);

// 13 · so who checks?
add("who-checks", { bg: K.cream, gap: 24 }, `
${kTitle("So who checks the answer?")}
${row(`${fig(ICON.bubble(190), "the reply")}${kArrow(110, K.muted)}${col(`${row(`${ICON.person(210, K.coral)}${ICON.magnifier(120)}`, "align-items:flex-end;gap:0")}${kLabel("you", { size: 44, color: K.coral })}`, "align-items:center")}${kArrow(110, K.muted)}${fig(ICON.book(190), "a real source", "your textbook")}`, "gap:24px;justify-content:center;flex:1")}
${kText(`<b style="color:${K.coral}">You do.</b> Not the AI. Not Python. The person writing the program.`, { size: 46, color: K.ink, weight: 700, align: "center" })}
`, `KEY: Checking against a real source is the programmer's job. The AI and Python don't do it for you.
SAY: If neither the AI nor Python can tell you it's wrong, someone has to. That's you, the person who builds the program, checking against something you trust: the textbook.
WATCH FOR "I'll ask the AI if it's sure": "It can say yes and still be wrong. Check the book."
TEACHER-ONLY: Lesson 5 later gives the AI the textbook through a tool. Today the student does the checking by hand.`);

// 14 · asking again isn't checking (its own idea, its own slide)
add("ask-again", { bg: K.sand, gap: 24 }, `
${kTitle("Asking again isn't checking")}
${row(`${col(`${ICON.bubble(150, K.paper)}${kLabel("first reply", { size: 32, color: K.muted })}`, "align-items:center")}
${kArrow(110, K.muted)}${col(`${ICON.plane(90)}${kLabel("ask again", { size: 32, color: K.muted })}`, "align-items:center")}${kArrow(110, K.muted)}
${col(`${ICON.bubble(150, K.mint)}${kLabel("a different reply", { size: 32, color: K.muted })}`, "align-items:center")}
<p style="font-family:${F2.head};font-size:120px;font-weight:800;color:${K.coral};padding-left:40px">?</p>`, "gap:28px;justify-content:center;flex:1")}
${kText("Now you have two replies, and you still don't know which is right.", { size: 46, color: K.ink, weight: 800, align: "center" })}
`, `KEY: Asking again gives a different reply, not a checked one.
SAY: Lots of people's first move is "ask it again". That gives you a second reply, not an answer you can trust.
ASK: What would actually settle which one is right? (Checking the book.)
WATCH FOR "ask it if it's sure": "It can say yes and still be wrong."`);

// 15 · check: which one shows a reply is right?
add("check-proof", { bg: K.cream, gap: 28 }, `
${kEyebrow("Check · hold up 1, 2 or 3 fingers")}
${kTitle("Which of these shows a reply is right?")}
${row(`${col(`${opt("1", "No error appeared.")}${opt("2", "You compared it with the chapter, and it agreed.")}${opt("3", "It sounded very sure.")}`, "gap:32px;flex:1")}
${row(`${ICON.book(170)}${ICON.magnifier(120)}`, "gap:0;align-items:flex-end")}`, "gap:48px;flex:1")}
${reveal("✓ 2. Only a real source tells you.", K.green, 900)}
`, `KEY: Only comparing with a real source shows a reply is right.
DO: Fingers on "3, 2, 1", then reveal.
ANSWER: 2.
WATCH FOR 1: "No error means a reply came back. That's all." WATCH FOR 3: "Sure is a tone. Wrong replies sound sure too."
SHOWS IT BY (outline): "Python didn't warn me when it was wrong. So I check it against the book."`);

// 16 · the Mistake Log: a notebook page
const ruled = (label, body) => col(`<p style="font-family:${F2.head};font-size:30px;font-weight:800;color:${K.muted}">${label}</p>${body}<div style="height:3px;background:${K.sand};width:100%"></div>`, "gap:8px");
add("mistake-log", { bg: K.sky, pad: "96px 120px 150px", gap: 24 }, `
${kTitle("Keep every real mistake: the Mistake Log")}
${row(`${col(`${ICON.notebook(300)}${kLabel("Mistake Log", { size: 36 })}`, "align-items:center;gap:8px;width:360px")}
${col(`${ruled("prompt", bubbleSlot("the prompt you sent", { w: 1080, h: 84, size: 26 }))}
${ruled("reply", bubbleSlot("what the AI said", { w: 1080, h: 84, size: 26 }))}
${ruled("what was wrong", kText("It said ___. The book says ___.", { size: 40, color: K.ink, weight: 700 }))}
${ruled("status", kText("still happens", { size: 40, color: "#B7791F", weight: 800 }))}`, "gap:14px;flex:1")}`, "gap:56px;flex:1")}
${kFooter("one real logged mistake from the live AI.")}
`, `KEY: The Mistake Log records each real mistake the AI made: the prompt, the reply, what was wrong, and its status.
SAY: Real mistakes are worth keeping. They show what to fix later, and at the end you'll tell your person honestly what Quiz Master still gets wrong.
DO: Walk through the four parts. Stress that the student writes the entry, in their own words.
ASK: Why write down what the book says, not only "wrong"? (So anyone can see exactly what was wrong.)
TEACHER-ONLY: later lessons change the status to "fixed" or "caught". Only "still happens" is needed today.
SHOWS IT BY (outline): finds one reply that is wrong but raised no error, and writes their first Mistake Log entry themselves.`);

// 17 · check: log it or not?
const logRow = (t, ans, color, n, top) => `<div style="position:absolute;left:120px;top:${top}px;display:flex;flex-direction:row;align-items:center;gap:28px">${ICON.bubble(84)}<p style="font-size:46px;font-weight:700;color:${K.ink};width:1060px">${t}</p></div>
<p data-build-in="pop ${n}" style="position:absolute;left:1400px;top:${top + 18}px;font-family:${F2.head};font-size:42px;font-weight:800;color:${color}">${ans}</p>`;
add("check-log", { bg: K.cream, gap: 28 }, `
${kEyebrow("Your turn · say it: log it, don't log it, or check first")}
${kTitle("Does it go in the Mistake Log?")}
${logRow("A reply with a fact the book says is wrong", "✓ log it", K.green, 1, 400)}
${logRow("A right reply, in different words from yours", "don't log it", K.red, 2, 560)}
${logRow("A reply you haven't checked yet", "check the book first", "#B7791F", 3, 720)}
`, `KEY: Only real mistakes go in the Log. Different words is not a mistake; unchecked is not yet a mistake.
DO: One line at a time. Students say their answer aloud, then click to reveal.
LINE 1: log it. It's a real mistake.
LINE 2: don't log it. Different wording isn't wrong. TRAP: today's lesson made "different" feel bad.
LINE 3: check the book first. You can't log what you haven't checked.
WATCH FOR "every different reply is a mistake": "Different isn't wrong. Wrong is when the book disagrees."
STRETCH: Is a reply that's right but too long for a quiz a mistake? (Not a wrong fact. It might break a need later, Lesson 2.)`);

// 18 · what we learned: piece 1 in place
const said = (icon, t) => row(`${icon}${kText(t, { size: 44, color: K.ink, weight: 700 })}`, "gap:28px");
add("learned", { bg: K.sand, gap: 28 }, `
${kTitle("What we learned")}
${row(`${col(`${said(ICON.plane(90), "My code sent a prompt and got text back, like an API.")}
${said(row([K.paper, K.mint, K.sun].map((c) => ICON.bubble(44, c)).join(""), "width:90px;justify-content:center"), "Same question, different answers. That isn't a bug.")}
${said(ICON.book(90), "It was wrong and nothing warned me. So I check it against the book.")}`, "gap:40px;flex:1")}
${col(`${puzzle(240, "today")}${kLabel("Piece 1 is in", { size: 36, color: K.coral })}${kText("first call + Mistake Log", { size: 30, align: "center" })}`, "align-items:center;gap:8px;width:360px")}`, "gap:48px;flex:1")}
`, `KEY: Students can say these three lines in their own words.
DO: Ask three students, one line each: they say it, then you point at the line.
SHOWS IT BY (outline): their own code calls the AI with their own prompt; they predict, run, compare; they find and log one wrong reply. Says: "Same question, different answers, and Python didn't warn me when it was wrong. So I check it against the book."
STRETCH (Grade 8 or a strong student): explain why an AI that sometimes varies is still useful for a quiz, and when varying would be a problem.
HELP TAKEN AWAY LATER: today the call was given. From Lesson 3 they write the call themselves.`);

// 19 · next
add("next", { bg: K.sky, gap: 24 }, `
${kEyebrow("Next time · Lesson 2")}
${row(`${col(`${kTitle("It can be wrong. So who decides what a good quiz is?")}${kText("Next we meet the real person Quiz Master is for, and ask what they need.", { size: 40 })}`, "gap:20px;flex:1")}${row(`${ICON.person(200, K.blue)}${ICON.question(110)}`, "align-items:flex-start")}`, "gap:48px;flex:1")}
${puzzlePath(2)}
`, `KEY: Bridge to Lesson 2: a program that can be wrong needs a real person to say what "good" means.
SAY: Today Quiz Master got its first call and its Mistake Log. Next time it gets its needs file, from the real person it's for.
DO (before next class): each student thinks of a real person who writes quizzes or tests: a parent, a sibling, or a teacher at school. Lesson 2 starts from that person.
TEACHER-ONLY: the person is real, chosen by the student (Suneet, 14 Nov). You stand in only if that person can't join, and say so.`);

writeKidsDeck(here, "Can My Code Talk to an AI?", S, {
  s1: { description: "Opening: what we will learn, and the bridge from Module 5 APIs.", start: "cover" },
  s2: { description: "A prompt is what your code sends; the reply comes back as text, like an API.", start: "prompt-flow" },
  s3: { description: "The same prompt can get a different reply, and nothing is broken.", start: "two-new" },
  s4: { description: "A wrong reply raises no error, so the person who writes the program checks it against a real source.", start: "wrong-looks-right" },
  s5: { description: "Real mistakes go in the Mistake Log.", start: "mistake-log" },
  s6: { description: "What we learned, and what comes next.", start: "learned" },
});
