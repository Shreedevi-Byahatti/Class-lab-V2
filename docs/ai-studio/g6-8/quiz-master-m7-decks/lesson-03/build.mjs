// Lesson 3 learning deck: "Can a program use its answer?" (Make It Game-Ready).
// Contract: ../../QUIZ-MASTER-M7-CORE-LEARNING.md, Lesson 3. Learning only: no story, no activities.
//   node lesson-03/build.mjs && node build-viewer.mjs lesson-03 && node shoot.mjs lesson-03
import { dirname } from "node:path";
import { fileURLToPath } from "node:url";
import { slide, eyebrow, h1, h2, p, code, k, s, f, cm, placeholder, footer, arrow, pathStrip, writeDeck, C, FONT } from "../lib.mjs";

const here = dirname(fileURLToPath(import.meta.url));
const S = [];
const add = (id, opts, inner, notes) => S.push({ id, html: slide(id, opts, inner, notes) });

const node = (emoji, label, sub = "", w = 360) => `<div style="display:flex;flex-direction:column;align-items:center;gap:10px;width:${w}px">
<p style="font-size:96px;line-height:1">${emoji}</p>
<p style="font-family:${FONT.head};font-size:44px;font-weight:600;color:${C.ink};text-align:center">${label}</p>
${sub ? `<p style="font-size:30px;color:${C.muted};text-align:center">${sub}</p>` : ""}
</div>`;
const opt = (letter, t) => `<div style="display:flex;flex-direction:row;gap:32px;align-items:baseline"><p style="font-family:${FONT.head};font-size:52px;font-weight:700;color:${C.accent};width:56px">${letter}</p>${p(t, { size: 48, color: C.ink, weight: 600 })}</div>`;
const quote = (t) => p(`💬 ${t}`, { size: 46, color: C.ink, weight: 600 });
const reveal = (n, t, col = C.good) => `<p data-build-in="pop ${n}" style="position:absolute;left:128px;bottom:88px;width:1664px;font-size:40px;font-weight:700;color:${col}">${t}</p>`;
const flowLabel = (t) => `<div style="display:flex;flex-direction:column;align-items:center;gap:6px"><p style="font-size:30px;font-weight:600;color:${C.muted}">${t}</p>${arrow(170)}</div>`;

// 1 · cover
add("cover", { bg: C.bgB, gap: 28 }, `
<div style="flex:1"></div>
${eyebrow("Module 7 · Build an AI Agent · Lesson 3 of 10")}
${h1("Can a program use its answer?", 120)}
${p("Today Quiz Master gains a question in an exact shape, checked by code.", { size: 46 })}
<div style="flex:1"></div>
${p("The ten pieces of Quiz Master", { size: 30, weight: 700, color: C.muted })}
${pathStrip(3, { size: 30 })}
`, `KEY: Today the students ask the AI for an exact shape, and write code that checks it before using it.
SAY: A quiz game can't use a paragraph. It needs a question, its options and the right answer, each in its own place. Today we ask for that, and then we don't trust it until our code has checked it.
SAY: The row at the bottom is the whole module. Today is piece 3: the shape.
TEACHER-ONLY: live today. The student's code calls ai.ask and parses the reply itself (outline, "Live or recorded today"). The person is the real person chosen in Lesson 2.`);

// 2 · today
add("today", { bg: C.bgA, gap: 48 }, `
${h2("Today we will learn")}
<div style="display:flex;flex-direction:column;gap:40px;flex:1;justify-content:center">
${[["1", "A program needs a shape, not a paragraph."], ["2", "Asking for JSON helps. It does not guarantee."], ["3", "Your code checks the shape before it uses the reply."], ["4", "Catch the error you expect. Not every error."], ["5", "Right shape can still be a wrong answer."]].map(([n, t]) => `<div style="display:flex;flex-direction:row;gap:40px;align-items:baseline"><p style="font-family:${FONT.head};font-size:60px;font-weight:700;color:${C.accent};width:60px">${n}</p>${p(t, { size: 50, color: C.ink, weight: 600 })}</div>`).join("\n")}
</div>
`, `KEY: Five things: shape, asking is not a guarantee, check the shape, catch the expected error, and check the content.
SAY: Read the five lines with them. Don't explain yet. Each gets its own part of the lesson.
TEACHER-ONLY: these are the lesson's key understandings 1-5 in student words.`);

// 3 · bridge from Lessons 1 and 2
add("bridge", { bg: C.bgB, gap: 36 }, `
${eyebrow("You bring this from Lessons 1 and 2")}
${h2("What Quiz Master has so far")}
<div style="display:flex;flex-direction:column;gap:36px;flex:1;justify-content:center">
<div style="display:flex;flex-direction:row;gap:40px;align-items:baseline"><p style="font-size:36px;font-weight:700;color:${C.muted};width:230px">Lesson 1</p>${p("The call to the AI. A reply is text.", { size: 48, color: C.ink, weight: 600 })}</div>
<div style="display:flex;flex-direction:row;gap:40px;align-items:baseline"><p style="font-size:36px;font-weight:700;color:${C.muted};width:230px">Lesson 1</p>${p("The same prompt can get a different reply.", { size: 48, color: C.ink, weight: 600 })}</div>
<div style="display:flex;flex-direction:row;gap:40px;align-items:baseline"><p style="font-size:36px;font-weight:700;color:${C.muted};width:230px">Lesson 2</p>${p("The needs file: what a good quiz must be.", { size: 48, color: C.ink, weight: 600 })}</div>
</div>
${p("Now the AI's text has to become a quiz question.", { size: 48, color: C.accent, weight: 700 })}
`, `KEY: Carry in: the call (L1), replies vary (L1), and the needs file (L2). The next job: turn the reply into something a program can use.
ASK: What did your person say a good question must have? (Answers come from the needs file, for example how many options.) What is the reply from ai.ask? (Text, a string.)
SAY: A person can read a paragraph. A program that builds a quiz can't. It needs the parts.
WATCH FOR students who missed Lessons 1-2: "ai.ask sends a prompt and gives back text. The needs file says what the person wants in a question."`);

// 4 · sentences vs data
add("paragraph", { bg: C.bgA, pad: "112px 128px 160px", gap: 32 }, `
${h2("A paragraph is not data")}
<div style="flex:1;display:flex;flex-direction:column;gap:36px;justify-content:center">
${placeholder("a real reply to 'write a quiz question', as a sentence or paragraph", { w: 1664, h: 200, size: 36 })}
<div style="display:flex;flex-direction:column;gap:14px">
${p("Where is the question?", { size: 46, color: C.ink, weight: 600 })}
${p("Where are the options?", { size: 46, color: C.ink, weight: 600 })}
${p("Which one is the right answer?", { size: 46, color: C.ink, weight: 600 })}
</div>
</div>
${p("A person can find them. A program can't.", { size: 44, color: C.accent, weight: 700 })}
${footer("a real reply from the live AI to a plain quiz-question prompt, in sentences.")}
`, `KEY: The AI answers in sentences. A program needs exact parts in exact places.
SAY: Look at this reply. You can find the question and the options. Your program can't, unless it knows exactly where each part is.
ASK: What would your code have to do to pull the right answer out of a paragraph? (Hard to say. It would be guessing.)
PLACEHOLDER: the examples pass proves a plain prompt on the live staging route that returns a sentence reply, and shows it.
TEACHER-ONLY: this slide must show a real reply, not an invented one. Until then it stays a placeholder.`);

// 5 · the shape
add("shape", { bg: C.bgB, gap: 32 }, `
${h2("A program needs a shape")}
<div style="display:flex;flex-direction:row;gap:96px;align-items:center;flex:1">
${code([`{`, `  ${s('"question"')}: ${s('"…"')},`, `  ${s('"options"')}: [${s('"…"')}, ${s('"…"')}, ${s('"…"')}, ${s('"…"')}],`, `  ${s('"answer"')}: ${s('"…"')}`, `}`], { size: 44 })}
${p(`The <b style="color:${C.ink}">shape</b> is the exact form your program needs.`, { size: 44, extra: "max-width:620px" })}
</div>
${p("Exact parts, in exact places, with exact names.", { size: 44, color: C.ink, weight: 600 })}
<p style="position:absolute;left:128px;bottom:56px;font-size:24px;color:${C.muted}">A teaching picture, not a real AI result.</p>
`, `KEY: New word: shape. It is the exact form the program needs: which parts, in which places, with which names.
SAY: This is a shape for a quiz question: a question, a list of options, and the answer. JSON is how we write it. You know JSON from Module 5.
ASK: What type is "options"? (A list.) Why a list? (A question has several options.)
WATCH FOR "shape means how the quiz looks on screen": "Here shape means the form of the data your code reads."
TEACHER-ONLY: JSON and parsing are already known. The number of options comes from the person's needs file (Lesson 2). The names question, options and answer are an example; the activity fixes the real ones.`);

// 6 · ask for it
add("ask", { bg: C.bgA, gap: 32 }, `
${h2("Ask for the shape in the prompt")}
<div style="display:flex;flex-direction:column;gap:40px;flex:1;justify-content:center">
${code([`reply = ${k("await")} ai.${f("ask")}(PROMPT)`, `data = json.${f("loads")}(reply)`], { size: 48 })}
${p(`PROMPT says: give one question as JSON, with <b style="color:${C.ink}">question</b>, <b style="color:${C.ink}">options</b> and <b style="color:${C.ink}">answer</b>.`, { size: 44 })}
</div>
${p("json.loads turns the reply text into data your code can use.", { size: 42, color: C.ink, weight: 600 })}
`, `KEY: We ask for the shape in the prompt, then parse the reply text with json.loads.
SAY: The prompt names the parts we want. The AI sends back text. Then json.loads turns that text into a dictionary, if the text is clean JSON.
ASK: What happens if the text isn't clean JSON? (json.loads raises an error. We will use that soon.)
TEACHER-ONLY: live today with ai.ask. The shim also has ask_json, which returns the raw string and may not parse; it is a recording so far (pythonShim.ts), so the slides use ai.ask.`);

// 7 · accent statement
add("not-a-contract", { bg: C.accent, gap: 56, extra: "justify-content:center" }, `
<h2 style="font-family:${FONT.head};font-size:88px;font-weight:600;line-height:1.1;color:#FBF8F2">Asking is not a guarantee.</h2>
<div style="display:flex;flex-direction:column;gap:36px">
<p style="font-size:56px;font-weight:600;line-height:1.3;color:#FBF8F2">The AI follows an instruction.</p>
<p style="font-size:56px;font-weight:600;line-height:1.3;color:#FBF8F2">It did not sign a contract.</p>
</div>
`, `KEY: Asking for JSON helps, but the AI is following an instruction, not keeping a promise.
SAY: In Module 5 an API had a documented shape. This AI only follows what you asked in the prompt. Usually it does. Not always.
ASK: What did the API docs promise in Module 5? (The exact shape of the response.) Does this AI promise that? (No.)
TEACHER-ONLY: the lesson AI's own instructions say to follow the student's wishes about the shape of the answer (LESSON_AI_SYSTEM, api/_liveai/lessonAi.ts). That is a request, not a guarantee. Do not give a success rate; it is still to be measured.`);

// 8 · predict
add("predict", { bg: C.bgB, gap: 32 }, `
${eyebrow("Predict first · write it down")}
${h2("You ask for JSON five times. Is every reply clean JSON?")}
<div style="display:flex;flex-direction:row;gap:96px;align-items:center;flex:1">
${code([`${k("for")} i ${k("in")} ${f("range")}(5):`, `    reply = ${k("await")} ai.${f("ask")}(PROMPT)`, `    data = json.${f("loads")}(reply)`], { size: 44 })}
<div style="display:flex;flex-direction:column;gap:28px">
${p("A  Every time", { size: 46, color: C.ink, weight: 600 })}
${p("B  Not every time", { size: 46, color: C.ink, weight: 600 })}
</div>
</div>
`, `KEY: Everyone commits to a prediction before any reply is shown. A prediction is never marked.
DO: Read the loop together. Then everyone writes "every time" or "not every time", or shows A or B on the call.
ASK one student: why? Typical "every time": "I asked clearly." Typical "not every time": "Last lesson it changed." Both are fair. Don't correct yet.
TEACHER-ONLY: do NOT say the answer before the run. The next slide shows real replies. How often it fails is not yet measured, so never state a rate.`);

// 9 · real replies
add("replies", { bg: C.bgA, pad: "112px 128px 160px", gap: 28 }, `
${h2("Replies to one JSON prompt")}
<div style="display:flex;flex-direction:column;gap:14px;flex:1;justify-content:center">
${[1, 2, 3].map((n) => `<div style="display:flex;flex-direction:row;gap:32px;align-items:center"><p style="font-family:${FONT.mono};font-size:44px;font-weight:600;color:${C.muted};width:60px">${n}</p>${placeholder(`reply ${n}: a real reply to the JSON prompt`, { w: 1500, h: 120, size: 30 })}</div>`).join("\n")}
</div>
${p("Does json.loads work on every one?", { size: 44, color: C.ink, weight: 600 })}
${footer("real replies to one JSON prompt, including one that does not parse cleanly if the live AI produces it, and one with a part missing or wrong.")}
`, `KEY: Real replies to a JSON request: some may be clean, some may not be.
SAY: Compare your prediction. Look at each reply, then run json.loads on it.
ASK: Which replies would your code accept? Which would crash it? (Whichever the real runs show.)
WATCH FOR "it's the AI's problem": "If our code uses a bad reply, it's our program's bug. The AI can only suggest."
PLACEHOLDER: the examples pass proves on the live staging route how often a "give it as JSON" reply arrives with extra words around it or parts missing, and picks real replies that show it. If a live run gives clean replies every time, say so honestly and show the labelled example.
TEACHER-ONLY: never claim a frequency until the examples pass measures it.`);

// 10 · what goes wrong
const row2 = (label, t) => `<div style="display:flex;flex-direction:row;gap:40px;align-items:baseline"><p style="font-family:${FONT.mono};font-size:40px;font-weight:600;color:${C.bad};width:520px">${label}</p>${p(t, { size: 46, color: C.ink, weight: 600 })}</div>`;
add("shape-breaks", { bg: C.bgB, gap: 44 }, `
${h2("A reply can miss the shape")}
<div style="display:flex;flex-direction:column;gap:56px;flex:1;justify-content:center">
${row2("extra words around it", "Text before or after the JSON.")}
${row2("a part missing", "No \"options\", or no \"answer\".")}
${row2("a part wrong", "\"options\" should be a list, but it is text.")}
</div>
${p("Your code must find out before it uses the reply.", { size: 44, color: C.accent, weight: 700 })}
<p style="position:absolute;left:128px;bottom:56px;font-size:24px;color:${C.muted}">A teaching picture, not a real AI result.</p>
`, `KEY: Three ways a reply can miss the shape: extra words around it, a part missing, a part wrong.
SAY: Any of these can happen when you ask for a shape. Your code has to find out before it uses the reply.
ASK: Which of these would json.loads catch on its own? (Extra words around the JSON make it fail. A missing part still parses, so a separate check is needed.)
TEACHER-ONLY: these are the ways a shape can fail, taught as what CAN happen (the core learning). The real examples are on the previous slide's placeholder. Do not say how often.`);

// 11 · check the shape (flow)
add("check-shape", { bg: C.bgA, gap: 32 }, `
${h2("Check the shape before you use it")}
<div style="display:flex;flex-direction:row;align-items:center;justify-content:center;gap:24px;flex:1">
${node("💬", "the reply")}
${flowLabel("parse")}
${node("🔍", "check it")}
${flowLabel("passes")}
${node("✅", "use it")}
</div>
${p("It fails the check? Don't use it. Decide what to do instead.", { size: 44, color: C.ink, weight: 600 })}
${p("A bad reply that gets used is a bug in your program.", { size: 40 })}
<p style="position:absolute;left:128px;bottom:56px;font-size:24px;color:${C.muted}">A teaching picture, not a real AI result.</p>
`, `KEY: The order is: parse, check, then use. If the check fails, the code decides what to do: ask again, skip it, or tell someone.
SAY: Your code is the gate. Nothing goes into the quiz until it passes.
ASK: What could we do when it fails? (Ask again, skip the question, show an error message.) Which is best for a quiz? (Let them choose; any one is fine if it is a decision.)
WATCH FOR "the AI's mistake isn't my problem": "If your program uses a bad reply, it's your program's bug."`);

// 12 · catch the error you expect
const catchBlock = (title, mark, colr, lines, why) => `<div style="display:flex;flex-direction:column;gap:20px;width:780px"><p style="font-family:${FONT.head};font-size:44px;font-weight:600;color:${C.ink}">${title}</p><p style="font-size:44px;font-weight:700;color:${colr}">${mark} ${why}</p>${code(lines, { size: 34 })}</div>`;
add("catch-expected", { bg: C.bgB, gap: 36 }, `
${h2("Catch the error you expect")}
<div style="display:flex;flex-direction:row;gap:72px;flex:1;align-items:center">
${catchBlock("The one you expect", "✓", C.good, [`${k("try")}:`, `    data = json.${f("loads")}(reply)`, `${k("except")} json.JSONDecodeError:`, `    data = ${k("None")}`], "finds only the JSON error")}
${catchBlock("Every error", "✗", C.bad, [`${k("try")}:`, `    data = json.${f("loads")}(reply)`, `${k("except")}:`, `    data = ${k("None")}`], "hides every bug, even yours")}
</div>
${p("Catch what you expect. Real bugs still show.", { size: 44, color: C.ink, weight: 600 })}
<p style="position:absolute;left:128px;bottom:56px;font-size:24px;color:${C.muted}">A teaching picture, not a real AI result.</p>
`, `KEY: Catch the specific error you expect (JSONDecodeError). A bare except hides every error, including your own bugs.
SAY: You know try/except from Module 3. A bare except catches everything: a typo, a missing file, a wrong name. Your program just carries on and you never see the bug.
ASK: Why is hiding a bug bad? (You can't fix what you can't see.)
WATCH FOR "except: makes it safe": "It hides every bug, including yours. Catch the one you expect."
STRETCH (Grade 8): explain why catching every error hides real bugs, with an example. (A typo in a variable name becomes silent.)
TEACHER-ONLY: json.JSONDecodeError is the real error json.loads raises. The code is shown here only to teach the idea; the child writes the content check on their own.`);

// 13 · check: except
add("check-except", { bg: C.bgA, gap: 36 }, `
${eyebrow("Check · hold up 1, 2 or 3 fingers")}
${h2("A bare except wraps your code. You have a typo in it. What happens?")}
<div style="display:flex;flex-direction:column;gap:36px;flex:1;justify-content:center">
${opt("1", "Python shows the typo's error, as normal.")}
${opt("2", "The typo is hidden. The bug stays.")}
${opt("3", "Only the JSON error is hidden.")}
</div>
${reveal(1, "✓ 2. A bare except catches every error, so nothing warns you.")}
`, `KEY: A bare except catches everything, so a typo or a real bug disappears.
DO: Fingers on "3, 2, 1", then reveal.
ANSWER: 2.
WATCH FOR 1: "A bare except catches every error. Python doesn't show it." WATCH FOR 3 (it only hides the JSON error): "Bare means everything. Only a named error, like JSONDecodeError, is limited to one."`);

// 14 · right shape, wrong inside
add("right-shape", { bg: C.bgB, pad: "112px 128px 160px", gap: 28 }, `
${h2("Right shape can still be a wrong answer")}
<div style="display:flex;flex-direction:row;gap:72px;flex:1;align-items:center">
${placeholder("a real reply with the right shape, where the answer is not one of the options", { w: 860, h: 300, size: 32 })}
<div style="display:flex;flex-direction:column;gap:28px">
${p("✓  It parsed.", { size: 46, color: C.body, weight: 600 })}
${p("✓  Every part is there.", { size: 46, color: C.body, weight: 600 })}
${code([`${k("if")} data[${s('"answer"')}] ${k("not in")} data[${s('"options"')}]:`, `    ${cm("# hold it back")}`], { size: 34 })}
</div>
</div>
${p("Check the content too. Parsing proves the shape, not the answer.", { size: 42, color: C.ink, weight: 600 })}
${footer("one real reply that parses with every part, but whose answer is not one of its options.")}
`, `KEY: A reply can have the right shape and still be wrong inside. For a quiz question, the answer must be one of the options.
SAY: The shape passed. But if the right answer isn't in the options, the question can't be played. Our code needs a second check about the content.
ASK: What is one more thing we could check? (There are the right number of options. The options are different from each other.)
WATCH FOR "it parsed, so it's correct": "Parsing proves the shape, not the content."
PLACEHOLDER: the examples pass must find a real reply where the shape is right and the answer isn't among the options (or another real content slip), proved on the live staging route. Until then it stays a placeholder.
TEACHER-ONLY: whether the answer is also true is a different check (against the book, Lesson 1 and later Lesson 5).
SHOWS IT BY (outline): refuses a question whose answer isn't one of its options.`);

// 15 · check: use it or not
const rowA = (t, ans, colr, n, top) => `<p style="position:absolute;left:128px;top:${top}px;width:1000px;font-size:46px;font-weight:600;color:${C.ink}">${t}</p>
<p data-build-in="pop ${n}" style="position:absolute;left:1180px;top:${top}px;width:620px;font-size:44px;font-weight:700;color:${colr}">${ans}</p>`;
add("check-content", { bg: C.bgA, gap: 36 }, `
${eyebrow("Your turn · say it: use it, hold it back, or check inside first")}
${h2("What does your code do with each reply?")}
${rowA("It is not clean JSON.", "✗ hold it back", C.bad, 1, 440)}
${rowA("It parsed.", "check inside first", C.warn, 2, 590)}
${rowA("The answer is not one of the options.", "✗ hold it back", C.bad, 3, 740)}
`, `KEY: Only a reply that passes both checks is used. "It parsed" is not the end.
DO: One line at a time. Students say their answer aloud, then click to reveal.
LINE 1: hold it back. It failed the shape check.
LINE 2: check inside first. Parsing proves the shape only. TRAP: a student says "use it, it parsed".
LINE 3: hold it back. The content is wrong, even though the shape was right.
WATCH FOR "it parsed, so it's correct": "Parsing proves the shape, not the content."
SHOWS IT BY (outline): survives a reply that isn't clean JSON, and refuses a question whose answer isn't one of its options.`);

// 16 · what we learned
add("learned", { bg: C.bgB, gap: 40 }, `
${h2("What we learned")}
<div style="display:flex;flex-direction:column;gap:40px;flex:1;justify-content:center">
${quote("Asking for JSON isn't enough. My code checks the shape before it uses it.")}
${quote("I catch the JSON error, not every error, so real bugs still show.")}
${quote("Right shape isn't the same as right answer.")}
</div>
`, `KEY: Students can say these three lines in their own words.
DO: Ask three students, one line each. They say it, then you point at the line.
SHOWS IT BY (outline): their code parses the AI's reply, survives a reply that is not clean JSON, and refuses a question whose answer isn't one of its options. Says: "Asking for JSON isn't enough. My code checks the shape before it uses it."
STRETCH (Grade 8 or a strong student): explain why catching every error hides real bugs.
HELP TAKEN AWAY LATER: today the parse is written with the child and the content check is theirs. From Lesson 5 the AI also gets a tool to read the book.`);

// 17 · next
add("next", { bg: C.bgA, gap: 36 }, `
${eyebrow("Next time · Lesson 4")}
${h2("What does the prompt change?")}
${p("Next Quiz Master gains its prompt recipe, written from your needs.", { size: 44 })}
<div style="flex:1"></div>
${pathStrip(4)}
`, `KEY: Bridge to Lesson 4: the shape is checked. Next we improve the prompt, and learn which prompt rule changes what.
SAY: Today Quiz Master got its shape and a check in code. Next time we make the prompt better, one prompt rule at a time, using your person's needs.
DO (before next class): keep your checked question code. Lesson 4 changes only the prompt.
TEACHER-ONLY: Lesson 4 is live with ai.ask.`);

writeDeck(here, "Can a Program Use Its Answer?", S, {
  s1: { description: "Opening, and the bridge from Lessons 1 and 2.", start: "cover" },
  s2: { description: "A program needs a shape, and asking for one is not a guarantee.", start: "paragraph" },
  s3: { description: "Replies can miss the shape, so the code checks it.", start: "predict" },
  s4: { description: "Catch the error you expect, not every error.", start: "catch-expected" },
  s5: { description: "Right shape can still be a wrong answer.", start: "right-shape" },
  s6: { description: "What we learned, and what comes next.", start: "learned" },
});
