// Lesson 3 learning deck: "Can a program use its answer?" (Make It Game-Ready). Visual-first (kids.mjs).
// Contract: ../../QUIZ-MASTER-M7-CORE-LEARNING.md, Lesson 3. Learning only: no story, no activities.
//   node lesson-03/build.mjs && node build-viewer.mjs lesson-03 && node shoot.mjs lesson-03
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
const flight = (icon, word, w = 170) => col(`${icon}${kArrow(w)}<p style="font-size:28px;font-weight:700;color:${K.muted}">${word}</p>`, "align-items:center;gap:4px");
const opt = (n, t) => row(`<p style="font-family:${F2.head};font-size:56px;font-weight:800;color:${K.coral};width:64px;flex:none">${n}</p>${kText(t, { size: 46, color: K.ink, weight: 700 })}`, "gap:24px;align-items:baseline");
const reveal = (t, color, top = 900, left = 120, n = 1) =>
  `<p data-build-in="pop ${n}" style="position:absolute;left:${left}px;top:${top}px;font-family:${F2.head};font-size:42px;font-weight:800;color:${color}">${t}</p>`;
// A needs.json file drawn small, sitting in the flow (the file is always drawn the same way).
const fileIcon = (w, h, lines = []) => `<div style="position:relative;width:${w}px;height:${h}px;flex:none">${filePage({ left: 0, top: 0, w, h, name: "needs.json", lines, size: 34 })}</div>`;
const big = (t, color = K.ink, size = 120) => `<p style="font-family:${F2.head};font-size:${size}px;font-weight:800;color:${color};line-height:1">${t}</p>`;
const lbl = (c, t) => `<p style="font-family:${F2.head};font-size:42px;font-weight:800;color:${c}">${t}</p>`;

// 1 · cover
add("cover", { bg: K.cream, gap: 24 }, `
${row(`${col(`${kEyebrow("Module 7 · Build an AI Agent · Lesson 3 of 10")}
<h1 style="font-family:${F2.head};font-size:112px;font-weight:800;line-height:1.02;color:${K.ink}">Can a program use its answer?</h1>
${kText("Today Quiz Master gains a question in an exact shape, checked by code.", { size: 40 })}`, "gap:20px;flex:1")}
${row(`${ICON.bubble(240)}${kArrow(80, K.muted)}${ICON.card(300)}`, "gap:12px")}`, "gap:48px;flex:1")}
${kText("Quiz Master, piece by piece", { size: 28, weight: 800, color: K.muted })}
${puzzlePath(3)}
`, `KEY: Today the students ask the AI for an exact shape, and write code that checks it before using it.
SAY: A quiz game can't use a paragraph. It needs a question, its options and the right answer, each in its own place. Today we ask for that, and then we don't trust it until our code has checked it.
SAY: The pieces at the bottom are the whole module. Today is piece 3, in orange: the shape.
TEACHER-ONLY: live today. The student's code calls ai.ask and parses the reply itself (outline, "Live or recorded today"). The person is the real person chosen in Lesson 2.`);

// 2 · today
const todayRow = (icon, t) => row(`<div style="width:220px;flex:none;display:flex;justify-content:center">${icon}</div>${kText(t, { size: 46, color: K.ink, weight: 700 })}`, "gap:36px");
add("today", { bg: K.sky, gap: 28 }, `
${kTitle("Today we will learn")}
${col(`
${todayRow(ICON.card(120), "A program needs a shape, not a paragraph.")}
${todayRow(ICON.recipe(120), "Asking for JSON helps. It does not guarantee.")}
${todayRow(ICON.shield(120), "Your code checks the shape before it uses the reply.")}
${todayRow(ICON.bellLoud(120), "Catch the error you expect. Not every error.")}
${todayRow(ICON.cardStray(120), "Right shape can still be a wrong answer.")}
`, "gap:20px;flex:1;justify-content:center")}
`, `KEY: Five things: shape, asking is not a guarantee, check the shape, catch the expected error, and check the content.
SAY: Read the five lines with them. Don't explain yet. Each gets its own part of the lesson.
TEACHER-ONLY: these are the lesson's key understandings 1-5 in student words.`);

// 3 · bridge
add("bridge", { bg: K.cream, gap: 28 }, `
${kEyebrow("You bring this from Lessons 1 and 2")}
${kTitle("What Quiz Master has so far")}
${row(`${fig(`<div style="height:260px;display:flex;align-items:center">${ICON.plane(110)}${ICON.chip(220)}</div>`, "the call to the AI", "a reply is text · Lesson 1", 480)}
${fig(`<div style="height:260px;display:flex;align-items:center">${[K.paper, K.mint, K.sky].map((c) => ICON.bubble(130, c)).join("")}</div>`, "replies can differ", "Lesson 1", 480)}
${fig(`<div style="height:260px;display:flex;align-items:center">${fileIcon(430, 230)}</div>`, "the needs file", "what a good quiz must be", 480)}`, "gap:32px;justify-content:center;flex:1;align-items:center")}
${row(`${ICON.card(100)}${kText("Now the AI's text has to become a quiz question.", { size: 50, color: K.coral, weight: 800 })}`, "gap:24px;justify-content:center")}
`, `KEY: Carry in: the call (L1), replies vary (L1), and the needs file (L2). The next job: turn the reply into something a program can use.
ASK: What did your person say a good question must have? (Answers come from the needs file, for example how many options.) What is the reply from ai.ask? (Text, a string.)
SAY: A person can read a paragraph. A program that builds a quiz can't. It needs the parts.
WATCH FOR students who missed Lessons 1-2: "ai.ask sends a prompt and gives back text. The needs file says what the person wants in a question."`);

// 4 · a paragraph is not data
add("paragraph", { bg: K.sand, pad: "96px 120px 150px", gap: 24 }, `
${kTitle("A paragraph is not data")}
${row(`${bubbleSlot("a real reply to 'write a quiz question', as a sentence or paragraph", { w: 880, h: 440, size: 34 })}
${col(`${row(`${ICON.question(110)}${kText("Where is the question?", { size: 44, color: K.ink, weight: 800, extra: "white-space:nowrap" })}`, "gap:16px")}
${row(`${ICON.question(110)}${kText("Where are the options?", { size: 44, color: K.ink, weight: 800, extra: "white-space:nowrap" })}`, "gap:16px")}
${row(`${ICON.question(110)}${kText("Which is the answer?", { size: 44, color: K.ink, weight: 800, extra: "white-space:nowrap" })}`, "gap:16px")}`, "gap:20px")}`, "gap:56px;flex:1")}
${kText("A person can find them. A program can't.", { size: 48, color: K.coral, weight: 800 })}
${kFooter("a real reply from the live AI to a plain quiz-question prompt, in sentences.")}
`, `KEY: The AI answers in sentences. A program needs exact parts in exact places.
SAY: Look at this reply. You can find the question and the options. Your program can't, unless it knows exactly where each part is.
ASK: What would your code have to do to pull the right answer out of a paragraph? (Hard to say. It would be guessing.)
PLACEHOLDER: the examples pass proves a plain prompt on the live staging route that returns a sentence reply, and shows it.
TEACHER-ONLY: this slide must show a real reply, not an invented one. Until then it stays a placeholder.`);

// 5 · the shape
const part = (colr, t, sub) => col(`${kText(t, { size: 54, color: colr, weight: 800 })}<p style="font-size:28px;font-weight:600;color:${K.muted}">${sub}</p>`);
add("shape", { bg: K.cream, gap: 24 }, `
${kTitle("A program needs a shape")}
${row(`${ICON.card(520)}
${col(`${part(K.blue, "question", "one line")}${part(K.teal, "options", "a list of four")}${part(K.green, "answer", "one of the options")}
${kText(`The <b style="color:${K.coral}">shape</b> is the exact form your program needs.`, { size: 44, color: K.ink, weight: 700, extra: "margin-top:12px" })}`, "gap:32px;flex:1")}`, "gap:72px;flex:1")}
${kNote()}
`, `KEY: New word: shape. It is the exact form the program needs: which parts, in which places, with which names.
SAY: This is a shape for a quiz question: a question, a list of options, and the answer. Each part has its own place.
ASK: Why is "options" a list? (A question has several options.)
WATCH FOR "shape means how the quiz looks on screen": "Here shape means the form of the data your code reads."
TEACHER-ONLY: the number of options comes from the person's needs file (Lesson 2). The parts shown are an example; the activity fixes the real names.`);

// 6 · the shape written as JSON
add("shape-json", { bg: K.sky, gap: 24 }, `
${kTitle("JSON is how we write a shape")}
${row(`${editor([`{`, `  ${ed.s('"question"')}: ${ed.s('"…"')},`, `  ${ed.s('"options"')}: [${ed.s('"…"')}, ${ed.s('"…"')}, ${ed.s('"…"')}, ${ed.s('"…"')}],`, `  ${ed.s('"answer"')}: ${ed.s('"…"')}`, `}`], { width: 1000, size: 38, file: "question.json" })}
${kArrow(100, K.muted)}${ICON.card(380)}`, "gap:32px;flex:1;justify-content:center")}
${kText("Exact parts, in exact places, with exact names.", { size: 46, color: K.ink, weight: 800, align: "center" })}
`, `KEY: The same shape, written as JSON: exact names for exact parts.
SAY: You know JSON from Module 5. This is the shape of the quiz question written the way a program reads it.
ASK: What type is "options"? (A list.)
TEACHER-ONLY: JSON and parsing are already known. The names question, options and answer are an example; the activity fixes the real ones.`);

// 7 · ask for it
add("ask", { bg: K.cream, gap: 28 }, `
${kTitle("Ask for the shape in the prompt")}
${row(`${col(`${ICON.recipe(220)}${kLabel("the prompt names the parts", { size: 32, color: K.muted })}`, "align-items:center;width:380px")}
${editor([`reply = ${ed.k("await")} ai.${ed.f("ask")}(PROMPT)`, `data = json.${ed.f("loads")}(reply)`], { width: 1200, size: 46 })}`, "gap:24px;flex:1;justify-content:center")}
${kText(`PROMPT says: give one question as JSON, with <b style="color:${K.coral}">question</b>, <b style="color:${K.coral}">options</b> and <b style="color:${K.coral}">answer</b>.`, { size: 42, color: K.ink, weight: 700 })}
${kText("json.loads turns the reply text into data your code can use.", { size: 40 })}
`, `KEY: We ask for the shape in the prompt, then parse the reply text with json.loads.
SAY: The prompt names the parts we want. The AI sends back text. Then json.loads turns that text into a dictionary, if the text is clean JSON.
ASK: What happens if the text isn't clean JSON? (json.loads raises an error. We will use that soon.)
TEACHER-ONLY: live today with ai.ask. The shim also has ask_json, which returns the raw string and may not parse; it is a recording so far (pythonShim.ts), so the slides use ai.ask.`);

// 8 · asking is not a guarantee
add("not-a-contract", { bg: K.sand, gap: 28 }, `
${kTitle("Asking is not a guarantee")}
${row(`${fig(row(`${ICON.server(240)}${ICON.card(200)}`, "gap:0"), "An API in Module 5", "its docs promise the exact shape", 600)}
${big("≠", K.coral, 150)}
${fig(row(`${ICON.chip(240)}${ICON.question(160)}`, "gap:0"), "The AI", "it follows an instruction, and has promised nothing", 640)}`, "gap:32px;justify-content:center;flex:1")}
${kText("The AI follows an instruction. It did not sign a contract.", { size: 46, color: K.ink, weight: 800, align: "center" })}
`, `KEY: Asking for JSON helps, but the AI is following an instruction, not keeping a promise.
SAY: In Module 5 an API had a documented shape. This AI only follows what you asked in the prompt. It might not.
ASK: What did the API docs promise in Module 5? (The exact shape of the response.) Does this AI promise that? (No.)
TEACHER-ONLY: the lesson AI's own instructions say to follow the student's wishes about the shape of the answer (LESSON_AI_SYSTEM, api/_liveai/lessonAi.ts). That is a request, not a guarantee. Do not give a success rate; it is still to be measured.`);

// 9 · predict
add("predict", { bg: K.cream, gap: 28 }, `
${kEyebrow("Predict first · write it down")}
${kTitle("You ask for JSON five times. Is every reply clean JSON?")}
${row(`${editor([`${ed.k("for")} i ${ed.k("in")} ${ed.f("range")}(${ed.n("5")}):`, `    reply = ${ed.k("await")} ai.${ed.f("ask")}(PROMPT)`, `    data = json.${ed.f("loads")}(reply)`], { width: 1000, size: 40 })}
${col(`${row(`${ICON.chip(170)}${kArrow(70)}${row(`${ICON.bubble(100)}${ICON.bubble(100)}${ICON.bubble(100)}`, "gap:0")}`, "gap:12px")}
${opt("A", "Every time")}${opt("B", "Not every time")}`, "gap:36px")}`, "gap:56px;flex:1")}
`, `KEY: Everyone commits to a prediction before any reply is shown. A prediction is never marked.
DO: Read the loop together. Then everyone writes A (every time) or B (not every time), or says it on the call.
ASK one student: why? Typical A: "I asked clearly." Typical B: "Last lesson it changed." Both are fair. Don't correct yet.
TEACHER-ONLY: do NOT say the answer before the run. The next slide shows real replies. How often it fails is not yet measured, so never state a rate.`);

// 10 · replies
add("replies", { bg: K.sky, pad: "96px 120px 150px", gap: 24 }, `
${kTitle("Replies to one JSON prompt")}
${row(`${col(`${ICON.plane(80)}${ICON.chip(180)}`, "align-items:center;gap:8px")}
${col(`${kArrow(120)}${kArrow(120)}${kArrow(120)}`, "gap:84px")}
${col([1, 2, 3].map((n) => bubbleSlot(`reply ${n}: a real reply to the JSON prompt`, { w: 1180, h: 130 })).join(""), "gap:22px")}`, "gap:28px;flex:1")}
${row(`${ICON.magnifier(70)}${kText("Does json.loads work on every one?", { size: 46, color: K.ink, weight: 800 })}`, "gap:20px")}
${kFooter("real replies to one JSON prompt, including one that does not parse cleanly if the live AI produces it, and one with a part missing or wrong.")}
`, `KEY: Real replies to a JSON request: some may be clean, some may not be.
SAY: Compare your prediction. Look at each reply, then run json.loads on it.
ASK: Which replies would your code accept? Which would crash it? (Whichever the real runs show.)
WATCH FOR "it's the AI's problem": "If our code uses a bad reply, it's our program's bug. The AI can only suggest."
PLACEHOLDER: the examples pass proves on the live staging route how often a "give it as JSON" reply arrives with extra words around it or parts missing, and picks real replies that show it. If a live run gives clean replies every time, say so honestly and show the labelled example.
TEACHER-ONLY: never claim a frequency until the examples pass measures it.`);

// 11 · a reply can miss the shape
add("shape-breaks", { bg: K.cream, gap: 28 }, `
${kTitle("A reply can miss the shape")}
${row(`${fig(ICON.cardWrapped(340), "extra words around it", "text before or after the JSON", 520)}${fig(ICON.cardMissing(340), "a part missing", "no options, or no answer", 520)}${fig(ICON.cardOneBlock(340), "a part wrong", "options came as text, not a list", 520)}`, "gap:24px;justify-content:center;flex:1")}
${kText("Your code must find out before it uses the reply.", { size: 46, color: K.coral, weight: 800, align: "center" })}
${kNote()}
`, `KEY: Three ways a reply can miss the shape: extra words around it, a part missing, a part wrong.
SAY: Any of these can happen when you ask for a shape. Your code has to find out before it uses the reply.
ASK: Which of these would json.loads catch on its own? (Extra words around the JSON make it fail. A missing part still parses, so a separate check is needed.)
TEACHER-ONLY: these are the ways a shape can fail, taught as what CAN happen (the core learning). The real examples are on the previous slide's placeholder. Do not say how often.`);

// 12 · check the shape before you use it
add("check-shape", { bg: K.sand, gap: 28 }, `
${kTitle("Check the shape before you use it")}
${row(`${fig(ICON.bubble(260), "the reply", "", 320)}${flight(`<div style="height:60px"></div>`, "parse", 130)}${fig(ICON.shield(260), "check it", "", 320)}${flight(ICON.tick(60), "passes", 130)}${fig(ICON.card(260, false), "use it", "", 320)}`, "gap:8px;justify-content:center;flex:1")}
${kText("It fails the check? Don't use it. Decide what to do instead.", { size: 44, color: K.ink, weight: 800, align: "center" })}
${kText("A bad reply that gets used is a bug in your program.", { size: 38, align: "center" })}
`, `KEY: The order is: parse, check, then use. If the check fails, the code decides what to do: ask again, skip it, or tell someone.
SAY: Your code is the gate. Nothing goes into the quiz until it passes.
ASK: What could we do when it fails? (Ask again, skip the question, show an error message.) Which is best for a quiz? (Let them choose; any one is fine if it is a decision.)
WATCH FOR "the AI's mistake isn't my problem": "If your program uses a bad reply, it's your program's bug."`);

add("check-shape-code", { bg: K.cream, gap: 24 }, `
${kTitle("The shape check, in code")}
${col(`${editor([`${ed.k("if")} (data ${ed.k("is")} ${ed.k("None")} ${ed.k("or")} ${ed.k("not")} ${ed.f("isinstance")}(data, ${ed.f("dict")})`, `        ${ed.k("or")} ${ed.k("not")} ${ed.f("isinstance")}(data.${ed.f("get")}(${ed.s('"options"')}), ${ed.f("list")})`, `        ${ed.k("or")} ${ed.s('"question"')} ${ed.k("not in")} data ${ed.k("or")} ${ed.s('"answer"')} ${ed.k("not in")} data):`, `    ${ed.f("hold_back")}(data)`], { width: 1500, size: 38 })}
${row(`${ICON.shield(260)}${kText("Check it is a dictionary, every part is there, and options is a list, before anything else uses it.", { size: 46, color: K.ink, weight: 700 })}`, "gap:40px")}`, "gap:48px;flex:1;justify-content:center")}
`, `KEY: The shape check is code too: every part is there, and options is a list.
SAY: json.loads only proves the text was JSON. This if checks the parts. If question or answer is missing, or options is missing or is text, the question is held back before any other line touches it.
ASK: What would happen later without this check? (A missing part crashes the program, or the later check compares against text instead of a list.)
TEACHER-ONLY: hold_back is a name for "do something safe with it": ask again, skip, or tell someone. The first line catches data = None (the JSON didn't parse; see the except on the next slide) and a reply that parsed into a list or a plain string. data.get returns None for a missing part, which isinstance rejects. This check goes before the content check on a later slide.`);

// 13 · catch the error you expect
add("catch-expected", { bg: K.sky, gap: 20 }, `
${kTitle("Catch the error you expect")}
${row(`${col(`${lbl(K.green, "✓ The one you expect")}${editor([`${ed.k("try")}:`, `    data = json.${ed.f("loads")}(reply)`, `${ed.k("except")} json.JSONDecodeError:`, `    data = ${ed.k("None")}`], { width: 800, size: 34 })}
${row(`${ICON.bellLoud(220)}${kText("other errors still ring", { size: 40, color: K.ink, weight: 700 })}`, "gap:16px")}`, "gap:28px;flex:1")}
${col(`${lbl(K.red, "✗ Every error")}${editor([`${ed.k("try")}:`, `    data = json.${ed.f("loads")}(reply)`, `${ed.k("except")}:`, `    data = ${ed.k("None")}`], { width: 800, size: 34 })}
${row(`${ICON.bellQuiet(200)}${ICON.bug(180)}${kText("hides every bug, even yours", { size: 38, color: K.ink, weight: 700 })}`, "gap:16px")}`, "gap:28px;flex:1")}`, "gap:48px;flex:1;align-items:center")}
`, `KEY: Catch the specific error you expect (JSONDecodeError). A bare except hides every error, including your own bugs.
SAY: You know try/except from Module 3. A bare except catches everything: a misspelled name, a missing file, a wrong type. Your program just carries on and you never see the bug. Naming the error means every other error still rings.
ASK: Why is hiding a bug bad? (You can't fix what you can't see.)
WATCH FOR "except: makes it safe": "It hides every bug, including yours. Catch the one you expect."
STRETCH (Grade 8): explain why catching every error hides real bugs, with an example. (A misspelled name inside the try becomes silent.)
TEACHER-ONLY: json.JSONDecodeError is the real error json.loads raises. The code is shown only to teach the idea; the child writes the content check on their own.`);

// 14 · check: except
add("check-except", { bg: K.cream, gap: 24 }, `
${kEyebrow("Check · hold up 1, 2 or 3 fingers")}
${kTitle("You misspelled a name inside the try, like json.lods. What happens?")}
${row(`${col(`${opt("1", "It is safe now. Nothing can go wrong.")}${opt("2", "The bare except hides it. The bug stays.")}${opt("3", "The AI's reply caused it, so it is not my bug.")}`, "gap:30px;flex:1")}
${editor([`${ed.k("try")}:`, `    data = json.${ed.f("lods")}(reply)`, `${ed.k("except")}:`, `    data = ${ed.k("None")}`], { width: 760, size: 32 })}`, "gap:40px;flex:1")}
${reveal("✓ 2. A bare except catches every error, so nothing warns you.", K.green)}
`, `KEY: A bare except catches everything, so a misspelled name or a real bug disappears.
DO: Fingers on "3, 2, 1", then reveal.
ANSWER: 2.
WATCH FOR 1 (except: makes it safe): "It hides every bug, including yours. Catch the one you expect." WATCH FOR 3 (the AI's mistake isn't my problem): "The misspelled name is in your code, not in the reply. Your program, your bug."
TEACHER-ONLY: a misspelled name is an AttributeError (or NameError) at run time, so a bare except does hide it. A syntax typo would be a SyntaxError before the program runs, which a bare except never hides, so the stem says "misspelled a name".`);

// 15 · right shape, wrong inside
add("right-shape", { bg: K.sand, gap: 24 }, `
${kTitle("Right shape can still be a wrong answer")}
${row(`${ICON.cardStray(500)}
${col(`${row(`${ICON.tick(70)}${kText("It parsed.", { size: 50, color: K.ink, weight: 800 })}`, "gap:20px")}
${row(`${ICON.tick(70)}${kText("Every part is there.", { size: 50, color: K.ink, weight: 800 })}`, "gap:20px")}
${row(`${ICON.cross(70)}${kText("The answer is not one of the options.", { size: 50, color: K.ink, weight: 800 })}`, "gap:20px")}`, "gap:28px;flex:1")}`, "gap:64px;flex:1")}
${kText("Check the content too. Parsing proves the shape, not the answer.", { size: 44, color: K.coral, weight: 800 })}
${kNote("A teaching picture: the loose bar is an answer that matches none of the options.")}
`, `KEY: A reply can have the right shape and still be wrong inside. For a quiz question, the answer must be one of the options.
SAY: The shape passed. But if the right answer isn't in the options, the question can't be played. Our code needs a second check about the content.
ASK: What is one more thing we could check? (There are the right number of options. The options are different from each other.)
WATCH FOR "it parsed, so it's correct": "Parsing proves the shape, not the content."
TEACHER-ONLY: whether the answer is also true is a different check (against the book, Lesson 1 and later Lesson 5). The next slide shows the check in code and holds the placeholder for a real example.`);

// 16 · the content check in code
add("content-check", { bg: K.cream, pad: "96px 120px 150px", gap: 24 }, `
${kTitle("The content check, in code")}
${row(`${col(`${editor([`${ed.k("if")} data[${ed.s('"answer"')}] ${ed.k("not in")} data[${ed.s('"options"')}]:`, `    ${ed.f("hold_back")}(data)`], { width: 1000, size: 36 })}
${kText("Hold back a question whose answer is not one of its options.", { size: 40, color: K.ink, weight: 700 })}`, "gap:28px;flex:1")}
${col(`${ICON.cardStray(280)}${bubbleSlot("a real reply: right shape, answer not among the options", { w: 600, h: 240, size: 28 })}`, "gap:16px;align-items:center")}`, "gap:56px;flex:1")}
${kFooter("one real reply that parses with every part, but whose answer is not one of its options.")}
`, `KEY: One more check in code: the answer must be one of the options. It runs after the shape check, so options is already known to be a list.
SAY: This is a content check. It is separate from the shape check.
PLACEHOLDER: the examples pass must find a real reply where the shape is right and the answer isn't among the options (or another real content slip), proved on the live staging route. Until then it stays a placeholder.
SHOWS IT BY (outline): refuses a question whose answer isn't one of its options.`);

// 17 · check: what does the code do?
const rowA = (t, ans, colr, n, top, icon) => `<div style="position:absolute;left:120px;top:${top}px;display:flex;flex-direction:row;align-items:center;gap:28px">${icon}<p style="font-size:46px;font-weight:700;color:${K.ink};width:900px">${t}</p></div>
<p data-build-in="pop ${n}" style="position:absolute;left:1280px;top:${top + 36}px;font-family:${F2.head};font-size:42px;font-weight:800;color:${colr}">${ans}</p>`;
add("check-content", { bg: K.sky, gap: 28 }, `
${kEyebrow("Your turn · say it: use it, hold it back, or check inside first")}
${kTitle("What does your code do with each reply?")}
${rowA("It is not clean JSON.", "hold it back", K.coral, 1, 380, ICON.bubble(110))}
${rowA("It parsed.", "check inside first", K.teal, 2, 550, ICON.bubble(110))}
${rowA("The answer is not one of the options.", "hold it back", K.coral, 3, 720, ICON.bubble(110))}
`, `KEY: Only a reply that passes both checks is used. "It parsed" is not the end.
DO: One line at a time. Students say their answer aloud, then click to reveal.
LINE 1: hold it back. It failed the shape check.
LINE 2: check inside first. Parsing proves the shape only. TRAP: a student says "use it, it parsed".
LINE 3: hold it back. The content is wrong, even though the shape was right.
WATCH FOR "it parsed, so it's correct": "Parsing proves the shape, not the content."
SHOWS IT BY (outline): survives a reply that isn't clean JSON, and refuses a question whose answer isn't one of its options.`);

// 18 · what we learned
const said = (icon, t) => row(`<div style="width:130px;flex:none;display:flex;justify-content:center">${icon}</div>${kText(t, { size: 44, color: K.ink, weight: 700 })}`, "gap:28px");
add("learned", { bg: K.sand, gap: 28 }, `
${kTitle("What we learned")}
${row(`${col(`${said(ICON.card(110), "Asking for JSON isn't enough. My code checks the shape before it uses it.")}
${said(ICON.bellLoud(110), "I catch the JSON error, not every error, so real bugs still show.")}
${said(ICON.cardStray(110), "Right shape isn't the same as right answer.")}`, "gap:40px;flex:1")}
${col(`${puzzle(240, "today")}${kLabel("Piece 3 is in", { size: 36, color: K.coral })}${kText("a question in an exact shape", { size: 30, align: "center" })}`, "align-items:center;gap:8px;width:360px")}`, "gap:48px;flex:1")}
`, `KEY: Students can say these three lines in their own words.
DO: Ask three students, one line each. They say it, then you point at the line.
SHOWS IT BY (outline): their code parses the AI's reply, survives a reply that is not clean JSON, and refuses a question whose answer isn't one of its options. Says: "Asking for JSON isn't enough. My code checks the shape before it uses it."
STRETCH (Grade 8 or a strong student): explain why catching every error hides real bugs.
HELP TAKEN AWAY LATER: today the parse is written with the child and the content check is theirs. From Lesson 5 the AI also gets a tool to read the book.`);

// 19 · next
add("next", { bg: K.cream, gap: 24 }, `
${kEyebrow("Next time · Lesson 4")}
${row(`${col(`${kTitle("What does the prompt change?")}${kText("Next Quiz Master gains its prompt recipe, written from your needs.", { size: 40 })}`, "gap:20px;flex:1")}${row(`${puzzle(220, "later")}${ICON.recipe(260)}`, "align-items:center;gap:16px")}`, "gap:48px;flex:1")}
${puzzlePath(4)}
`, `KEY: Bridge to Lesson 4: the shape is checked. Next we improve the prompt, and learn which prompt rule changes what.
SAY: Today Quiz Master got its shape and a check in code. Next time we make the prompt better, one prompt rule at a time, using your person's needs.
DO (before next class): keep your checked question code. Lesson 4 changes only the prompt.
TEACHER-ONLY: Lesson 4 is live with ai.ask.`);

writeKidsDeck(here, "Can a Program Use Its Answer?", S, {
  s1: { description: "Opening, and the bridge from Lessons 1 and 2.", start: "cover" },
  s2: { description: "A program needs a shape, and asking for one is not a guarantee.", start: "paragraph" },
  s3: { description: "Replies can miss the shape, so the code checks it.", start: "predict" },
  s4: { description: "Catch the error you expect, not every error.", start: "catch-expected" },
  s5: { description: "Right shape can still be a wrong answer.", start: "right-shape" },
  s6: { description: "What we learned, and what comes next.", start: "learned" },
});
