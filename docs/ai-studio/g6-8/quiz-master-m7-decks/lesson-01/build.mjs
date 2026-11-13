// Lesson 1 learning deck: "Can my code talk to an AI?" (Ask It Anything).
// Contract: ../../QUIZ-MASTER-M7-CORE-LEARNING.md, Lesson 1. Learning only: no story, no activities.
//   node lesson-01/build.mjs && node build-viewer.mjs lesson-01 && node shoot.mjs lesson-01
import { dirname } from "node:path";
import { fileURLToPath } from "node:url";
import { slide, eyebrow, h1, h2, p, code, k, s, f, cm, placeholder, footer, arrow, pathStrip, writeDeck, C, FONT } from "../lib.mjs";

const here = dirname(fileURLToPath(import.meta.url));
const S = [];
const add = (id, opts, inner, notes) => S.push({ id, html: slide(id, opts, inner, notes) });

// A bare label + emoji node for flow diagrams (never boxed).
const node = (emoji, label, sub = "") => `<div style="display:flex;flex-direction:column;align-items:center;gap:10px;width:300px">
<p style="font-size:96px;line-height:1">${emoji}</p>
<p style="font-family:${FONT.head};font-size:44px;font-weight:600;color:${C.ink};text-align:center">${label}</p>
${sub ? `<p style="font-size:30px;color:${C.muted};text-align:center">${sub}</p>` : ""}
</div>`;
// "The AI" as a plain mark, not a magic or robot emoji (it is a program, not a character).
const aiMark = `<div style="display:flex;flex-direction:column;align-items:center;gap:10px;width:300px">
<p style="font-family:${FONT.head};font-size:88px;font-weight:700;line-height:1.1;color:${C.accent}">AI</p>
<p style="font-family:${FONT.head};font-size:44px;font-weight:600;color:${C.ink};text-align:center">the AI</p>
</div>`;
const flowLabel = (t) => `<div style="display:flex;flex-direction:column;align-items:center;gap:6px"><p style="font-size:30px;font-weight:600;color:${C.muted}">${t}</p>${arrow(170)}</div>`;

// 1 · cover
add("cover", { bg: C.bgB, gap: 28 }, `
<div style="flex:1"></div>
${eyebrow("Module 7 · Build an AI Agent · Lesson 1 of 10")}
${h1("Can my code talk to an AI?", 120)}
${p("Today Quiz Master gains its first call to the AI, and the Mistake Log.", { size: 46 })}
<div style="flex:1"></div>
${p("The ten pieces of Quiz Master", { size: 30, weight: 700, color: C.muted })}
${pathStrip(1, { size: 30 })}
`, `KEY: Today the students call an AI from their own code, and find out two things that are new about it.
SAY: For fifty classes you wrote every line yourself. From today, AI is allowed. Over ten lessons you will build Quiz Master, a program that uses an AI to write a weekly quiz for a real person.
SAY: The row at the bottom is the whole module. Each lesson adds one piece. Today is piece 1.
TEACHER-ONLY: learning-only deck. The story, the person and the activities come in later passes.`);

// 2 · today
add("today", { bg: C.bgA, gap: 48 }, `
${h2("Today we will learn")}
<div style="display:flex;flex-direction:column;gap:40px;flex:1;justify-content:center">
${[["1", "How your code sends a prompt to an AI."], ["2", "Why the same prompt can get different replies."], ["3", "Why a wrong reply raises no error, so you check it."]].map(([n, t]) => `<div style="display:flex;flex-direction:row;gap:40px;align-items:baseline"><p style="font-family:${FONT.head};font-size:64px;font-weight:700;color:${C.accent};width:60px">${n}</p>${p(t, { size: 52, color: C.ink, weight: 600 })}</div>`).join("\n")}
</div>
`, `KEY: Three things: send a prompt, replies can differ, a wrong reply raises no error.
SAY: Read the three lines with them. Don't explain yet. Each one gets its own part of the lesson.
TEACHER-ONLY: these are the lesson's key understandings 1-3. Understandings 4 (you check) and 5 (the Mistake Log) follow from number 3.`);

// 3 · remember (bridge from Module 5)
add("remember", { bg: C.bgB, gap: 32 }, `
${eyebrow("You already know this · Module 5")}
${h2("Calling an API")}
<div style="display:flex;flex-direction:row;align-items:center;justify-content:center;gap:24px;flex:1">
${node("💻", "your code")}
${flowLabel("request")}
${node("🌐", "an API", "e.g. weather data")}
${flowLabel("response")}
${node("💻", "your code")}
</div>
<div style="display:flex;flex-direction:row;gap:96px;justify-content:center">
${p(`<b style="color:${C.ink}">Same request</b> → the same data back.`, { size: 40 })}
${p(`<b style="color:${C.ink}">It fails</b> → you get an error.`, { size: 40 })}
</div>
`, `KEY: Recall Module 5: a request goes out, a response comes back; same request, same data; failure gives an error.
ASK: What happens when you call a weather API twice in a row for the same city? (The same data, unless the weather changed.) What happens when the server is down? (An error, a status code like 500, or a timeout.)
SAY: Keep those two facts in your head. Today we test whether they still hold for an AI.
WATCH FOR students who never finished Module 5: say "an API is a service your code asks for data. It answers with data, or with an error."`);

// 4 · prompt
add("prompt", { bg: C.bgA, gap: 32 }, `
${h2("Calling an AI looks the same")}
<div style="display:flex;flex-direction:row;align-items:center;justify-content:center;gap:24px">
${node("💻", "your code")}
${flowLabel("prompt")}
${aiMark}
${flowLabel("reply (text)")}
${node("💻", "your code")}
</div>
<div style="display:flex;flex-direction:row;gap:80px;align-items:center;flex:1">
${code([`reply = ${k("await")} ai.${f("ask")}(${s('"…your question…"')})`, `${f("print")}(reply)`], { size: 44 })}
${p(`A <b style="color:${C.ink}">prompt</b> is what your code sends to the AI.`, { size: 44, extra: "max-width:640px" })}
</div>
`, `KEY: New word: prompt. It is what your code sends; the reply comes back as text, like any API response.
SAY: The AI is called like an API. Your code sends a prompt. A reply comes back as text. await, because it takes a moment, just like fetching in Module 5.
ASK: What type is reply? (A string, text.) Where does it go? (Into the variable reply, then we print it.)
WATCH FOR "the AI runs inside my program": "It runs on a server. Your code sends a request and waits for the reply."
TEACHER-ONLY: ai.ask is the real call students use (client/src/lib/agent/pythonShim.ts). It is live in the lesson. Help we take away later: in Lesson 1 the call is given; from Lesson 3 they write it.`);

// 5 · two new things (the one accent statement slide)
add("two-new", { bg: C.accent, gap: 56, extra: "justify-content:center" }, `
<h2 style="font-family:${FONT.head};font-size:88px;font-weight:600;line-height:1.1;color:#FBF8F2">Two things are new.</h2>
<div style="display:flex;flex-direction:column;gap:36px">
<p style="font-size:56px;font-weight:600;line-height:1.3;color:#FBF8F2"><b>1</b>  The same prompt can get a different reply.</p>
<p style="font-size:56px;font-weight:600;line-height:1.3;color:#FBF8F2"><b>2</b>  A wrong reply raises no error.</p>
</div>
`, `KEY: The two facts from Module 5 break for an AI. Name them now; the next slides show each one.
SAY: Remember the two API facts: same request, same data; failure gives an error. For an AI, both change.
DO: Don't prove them yet. Students will predict on the next slide before they see a single reply.`);

// 6 · predict
add("predict", { bg: C.bgB, gap: 32 }, `
${eyebrow("Predict first · write it down")}
${h2("Same prompt, three times. Same reply each time?")}
<div style="display:flex;flex-direction:row;gap:96px;align-items:center;flex:1">
${code([`${k("for")} i ${k("in")} ${f("range")}(3):`, `    reply = ${k("await")} ai.${f("ask")}(PROMPT)`, `    ${f("print")}(i + 1, reply)`], { size: 44 })}
<div style="display:flex;flex-direction:column;gap:28px">
${p(`<b style="color:${C.accent}">A</b>   The same three times`, { size: 46, color: C.ink, weight: 600 })}
${p(`<b style="color:${C.accent}">B</b>   Different`, { size: 46, color: C.ink, weight: 600 })}
</div>
</div>
`, `KEY: Everyone commits to a prediction before any reply is shown. A prediction is never marked.
DO: Read the loop together: one prompt, sent three times, each reply printed with its number. Then everyone writes "same" or "different" on paper, or says "A" (same) or "B" (different) on the call.
ASK one student: why did you predict that? Typical "same" reason: "It's a computer; same input, same output." Typical "different" reason: "AI is random." Both are fair guesses. Don't correct yet.
TEACHER-ONLY: do NOT show or say the answer before the run. The next slide shows real replies.`);

// 7 · replies (placeholders for real replies)
add("replies", { bg: C.bgA, pad: "112px 128px 160px", gap: 28 }, `
${h2("One prompt, three replies")}
<div style="display:flex;flex-direction:column;gap:20px;flex:1;justify-content:center">
${[1, 2, 3].map((n) => `<div style="display:flex;flex-direction:row;gap:32px;align-items:center"><p style="font-family:${FONT.mono};font-size:44px;font-weight:600;color:${C.muted};width:60px">${n}</p>${placeholder(`reply ${n}: a real reply to the same prompt`, { w: 1500, h: 132, size: 30 })}</div>`).join("\n")}
</div>
${p("Nothing is broken. This AI's replies can differ every time.", { size: 44, color: C.ink, weight: 600 })}
${footer("three real replies to one prompt, where the difference is one a student would notice (a different fact or answer, not only different wording).")}
`, `KEY: Same prompt, different replies, and nothing is broken.
SAY: Compare your prediction. Who said different? Who said same? Both were reasonable. Now we know.
ASK: What is different between the replies: only the wording, or the actual answer? (Point to the difference.)
WATCH FOR "it's broken" or "it's lagging": "Nothing failed. Every call came back. This AI just doesn't promise the same reply twice."
PLACEHOLDER: the examples pass picks the prompt and proves on the live staging route that repeats differ in a way a student notices.
TEACHER-ONLY: the lesson AI runs with temperature 1 (api/_liveai/lessonAi.ts), so differences are expected. If a live run gives three near-identical replies, say so honestly and show the labelled example.`);

// 8 · why replies differ
const choice = (t, pct, col) => `<div style="display:flex;flex-direction:row;gap:24px;align-items:center"><p style="font-size:44px;font-weight:600;color:${col};width:260px">${t}</p><div style="height:28px;width:${pct * 7}px;background:${col};border-radius:14px"></div></div>`;
add("why-differ", { bg: C.bgB, gap: 32 }, `
${h2("Why can the replies differ?")}
<div style="display:flex;flex-direction:row;gap:56px;align-items:center;flex:1">
<p style="font-family:${FONT.head};font-size:56px;font-weight:600;color:${C.ink}">"Plants make food using …"</p>
${arrow(140)}
<div style="display:flex;flex-direction:column;gap:22px">
${choice("sunlight", 80, C.accent)}
${choice("light", 52, C.accent)}
${choice("energy", 36, C.accent)}
${p("longer bar = more likely · a teaching picture, not real numbers", { size: 30, color: C.muted })}
</div>
</div>
${p("It writes each reply one word at a time, picking from likely words.", { size: 44, color: C.ink, weight: 600 })}
${p("A different pick early on can change the whole reply.", { size: 40 })}
`, `KEY: The AI writes a reply word by word and picks from likely next words with some chance, so the same prompt can come out differently.
SAY: The AI doesn't look the answer up. It writes the reply fresh, one word after another. At each word there are several likely choices, and it picks one with some chance. A different pick early on can lead to a different sentence, and sometimes a different answer.
ASK: If it always picked the single most likely word, what would happen to repeats? (They would come out the same much more often.)
STRETCH: Why might a quiz writer actually want some variety? (Different questions each week.) When would variety be a problem? (When you need the same right answer every time, like a fact.)
WATCH FOR "the AI thinks of different answers" or "changes its mind": "It doesn't think. It picks words with some chance."
TEACHER-ONLY: this diagram is a teaching picture, not a real AI result; the bar lengths are illustrative (the slide says so too). All three words are right, on purpose: different is not wrong. "Word" simplifies tokens; that's fine at this level.`);

// 9 · check: differ
const opt = (letter, t) => `<div style="display:flex;flex-direction:row;gap:32px;align-items:baseline"><p style="font-family:${FONT.head};font-size:52px;font-weight:700;color:${C.accent};width:56px">${letter}</p>${p(t, { size: 48, color: C.ink, weight: 600 })}</div>`;
add("check-differ", { bg: C.bgA, gap: 36 }, `
${eyebrow("Check · hold up 1, 2 or 3 fingers")}
${h2("Your friend's reply is different from yours. Why?")}
<div style="display:flex;flex-direction:column;gap:36px;flex:1;justify-content:center">
${opt("1", "The AI is broken today.")}
${opt("2", "That is normal for this AI.")}
${opt("3", "Your friend is using a different AI.")}
</div>
<p data-build-in="pop 1" style="position:absolute;left:128px;bottom:88px;font-size:40px;font-weight:700;color:${C.good}">✓ 2. Nothing failed. Its replies can differ every time.</p>
`, `KEY: Different replies to the same prompt are normal, not a fault.
DO: Read the question. On "3, 2, 1", everyone shows fingers. Then click to reveal.
ANSWER: 2.
WATCH FOR 1 (broken): "Did any call fail? No. Every call came back." WATCH FOR 3 (a different AI): "Same lesson, same AI. Even your own three runs differed."
SHOWS IT BY (outline): predicts whether repeats will match, runs the same prompt more than once, compares. This check is the "says" half: "Same question, different answers. That isn't a bug."`);

// 10 · wrong looks right
const reply = (label) => `<div style="display:flex;flex-direction:column;gap:20px;align-items:flex-start">
<p style="font-family:${FONT.head};font-size:44px;font-weight:600;color:${C.ink}">${label}</p>
${placeholder(`${label.toLowerCase()}: a real reply`, { w: 720, h: 170, size: 30 })}
${p("✓ no error", { size: 40, color: C.body })}
${p("✓ sounds sure", { size: 40, color: C.body })}
</div>`;
add("wrong-looks-right", { bg: C.bgB, pad: "112px 128px 160px", gap: 28 }, `
${h2("A wrong reply looks just like a right one")}
<div style="display:flex;flex-direction:row;gap:96px;flex:1;align-items:center">
${reply("Reply A")}
${reply("Reply B")}
</div>
<p data-build-in="pop 1" style="position:absolute;left:128px;top:820px;width:720px;font-size:40px;font-weight:700;color:${C.good}">✓ matches the textbook</p>
<p data-build-in="pop 2" style="position:absolute;left:944px;top:820px;width:720px;font-size:40px;font-weight:700;color:${C.bad}">✗ does not match the textbook</p>
${footer("one real right reply and one real wrong reply to chapter questions, both from the live AI.")}
`, `KEY: From the outside, a right reply and a wrong reply look identical: no error, same confident tone.
SAY: Look at both. No error on either. Both sound sure. Which one is right? You can't tell from here.
DO: Let them guess, then click twice to reveal what the textbook says.
ASK: What would Python have shown if Reply B was wrong? (Nothing. It's just text.)
WATCH FOR "the wrong one would sound unsure": "It sounded just as sure. Sure is a tone, not a check."
PLACEHOLDER: the examples pass proves a chapter question the live AI gets wrong often enough to rely on (truth section of the core-learning doc). Until then, a labelled example.`);

// 11 · what an error means
add("error-means", { bg: C.bgA, gap: 44 }, `
${h2("What an error tells you, and what it doesn't")}
<div style="display:flex;flex-direction:column;gap:44px;flex:1;justify-content:center">
<div style="display:flex;flex-direction:row;gap:40px;align-items:baseline"><p style="font-family:${FONT.mono};font-size:44px;font-weight:600;color:${C.bad};width:380px">error</p>${p("The call failed. No reply came back.", { size: 48, color: C.ink, weight: 600 })}</div>
<div style="display:flex;flex-direction:row;gap:40px;align-items:baseline"><p style="font-family:${FONT.mono};font-size:44px;font-weight:600;color:${C.good};width:380px">no error</p>${p("A reply came back. Right or wrong, it can't say.", { size: 48, color: C.ink, weight: 600 })}</div>
<div style="display:flex;flex-direction:row;gap:40px;align-items:baseline"><p style="font-family:${FONT.mono};font-size:44px;font-weight:600;color:${C.muted};width:380px">sounds sure</p>${p("Tells you nothing about whether it's right.", { size: 48, color: C.ink, weight: 600 })}</div>
</div>
`, `KEY: An error only means the call failed. It never means the answer is wrong, and no error never means it's right.
SAY: In Module 5 an error was useful: it told you something went wrong. Here, the worst problem, a wrong answer, never raises one.
ASK: So if no error appears, what do you know? (Only that a reply came back.)
WATCH FOR "I'll add try/except to catch wrong answers": "try/except catches failed calls. A wrong answer isn't a failure to Python. It's just text."`);

// 12 · who checks
add("who-checks", { bg: C.bgB, gap: 36 }, `
${h2("So who checks the answer?")}
<div style="display:flex;flex-direction:row;align-items:center;justify-content:center;gap:48px;flex:1">
${node("💬", "the reply")}
<p style="font-family:${FONT.head};font-size:72px;font-weight:600;color:${C.muted}">vs</p>
${node("📖", "a real source", "your textbook")}
</div>
${p(`<b style="color:${C.ink}">You do.</b> Not the AI. Not Python. The person writing the program.`, { size: 46 })}
${p("Asking again gets a different reply, not a checked one.", { size: 40 })}
`, `KEY: Checking against a real source is the programmer's job. The AI and Python don't do it for you.
SAY: If neither the AI nor Python can tell you it's wrong, someone has to. That's you, the person who builds the program, checking against something you trust: the textbook.
ASK: Why doesn't "ask it again" fix a wrong answer? (You get a different reply, and you still don't know which one is right.)
WATCH FOR "I'll ask the AI if it's sure": "It can say yes and still be wrong. Check the book."
TEACHER-ONLY: Lesson 5 later gives the AI the textbook through a tool. Today the student does the checking by hand.`);

// 13 · check: what proves it right
add("check-proof", { bg: C.bgA, gap: 36 }, `
${eyebrow("Check · hold up 1, 2 or 3 fingers")}
${h2("Which of these shows a reply is right?")}
<div style="display:flex;flex-direction:column;gap:36px;flex:1;justify-content:center">
${opt("1", "No error appeared.")}
${opt("2", "You compared it with the chapter, and it agreed.")}
${opt("3", "It sounded very sure.")}
</div>
<p data-build-in="pop 1" style="position:absolute;left:128px;bottom:88px;font-size:40px;font-weight:700;color:${C.good}">✓ 2. Only a real source tells you.</p>
`, `KEY: Only comparing with a real source shows a reply is right.
DO: Fingers on "3, 2, 1", then reveal.
ANSWER: 2.
WATCH FOR 1: "No error means a reply came back. That's all." WATCH FOR 3: "Sure is a tone. Wrong replies sound sure too."
SHOWS IT BY (outline): "Python didn't warn me when it was wrong. So I check it against the book."`);

// 14 · the Mistake Log
const field = (label, body) => `<div style="display:flex;flex-direction:row;gap:32px;align-items:center"><p style="font-size:38px;font-weight:700;color:${C.muted};width:330px">${label}</p>${body}</div>`;
add("mistake-log", { bg: C.bgB, pad: "112px 128px 160px", gap: 28 }, `
${h2("Keep every real mistake: the Mistake Log")}
<div style="display:flex;flex-direction:column;gap:22px;flex:1;justify-content:center">
${field("Prompt", placeholder("the prompt you sent", { w: 1100, h: 90, size: 28 }))}
${field("Reply", placeholder("what the AI said", { w: 1100, h: 90, size: 28 }))}
${field("What was wrong", p("It said ___. The book says ___.", { size: 40, color: C.ink, weight: 600 }))}
${field("Status", p("🤔 still happens", { size: 40, color: C.warn, weight: 700 }))}
</div>
${p("You write each entry. Quiz Master's list of mistakes grows until Lesson 10.", { size: 38 })}
${footer("one real logged mistake from the live AI.")}
`, `KEY: The Mistake Log records each real mistake the AI made: the prompt, the reply, what was wrong, and its status.
SAY: Real mistakes are worth keeping. They show what to fix later, and at the end you'll tell your person honestly what Quiz Master still gets wrong.
DO: Walk through the four parts. Stress that the student writes the entry, in their own words.
ASK: Why write down what the book says, not only "wrong"? (So anyone can see exactly what was wrong.)
TEACHER-ONLY: later lessons change the status to "fixed" or "caught". Only "still happens" is needed today.
SHOWS IT BY (outline): finds one reply that is wrong but raised no error, and writes their first Mistake Log entry themselves.`);

// 15 · check: log it or not
const logRow = (t, ans, col, n, top) => `<p style="position:absolute;left:128px;top:${top}px;width:1180px;font-size:46px;font-weight:600;color:${C.ink}">${t}</p>
<p data-build-in="pop ${n}" style="position:absolute;left:1340px;top:${top}px;width:480px;font-size:44px;font-weight:700;color:${col}">${ans}</p>`;
add("check-log", { bg: C.bgA, gap: 36 }, `
${eyebrow("Your turn · say it: log it, don't log it, or check first")}
${h2("Does it go in the Mistake Log?")}
${logRow("A reply with a fact the book says is wrong", "✓ log it", C.good, 1, 440)}
${logRow("A right reply, in different words from yours", "✗ don't log it", C.bad, 2, 590)}
${logRow("A reply you haven't checked yet", "check the book first", C.warn, 3, 740)}
`, `KEY: Only real mistakes go in the Log. Different words is not a mistake; unchecked is not yet a mistake.
DO: One line at a time. Students say their answer aloud, then click to reveal.
LINE 1: log it. It's a real mistake.
LINE 2: don't log it. Different wording isn't wrong. TRAP: today's lesson made "different" feel bad.
LINE 3: check the book first. You can't log what you haven't checked.
WATCH FOR "every different reply is a mistake": "Different isn't wrong. Wrong is when the book disagrees."
STRETCH: Is a reply that's right but too long for a quiz a mistake? (Not a wrong fact. It might break a need later, Lesson 2.)`);

// 16 · what we learned
const quote = (t) => p(`💬 ${t}`, { size: 46, color: C.ink, weight: 600 });
add("learned", { bg: C.bgB, gap: 40 }, `
${h2("What we learned")}
<div style="display:flex;flex-direction:column;gap:40px;flex:1;justify-content:center">
${quote("My code sent a prompt and got text back, like an API.")}
${quote("Same question, different answers. That isn't a bug.")}
${quote("It was wrong and nothing warned me. So I check it against the book.")}
</div>
`, `KEY: Students can say these three lines in their own words.
DO: Ask three students, one line each, before revealing nothing: they say it, then you point at the line.
SHOWS IT BY (outline): their own code calls the AI with their own prompt; they predict, run, compare; they find and log one wrong reply. Says: "Same question, different answers, and Python didn't warn me when it was wrong. So I check it against the book."
STRETCH (Grade 8 or a strong student): explain why an AI that sometimes varies is still useful for a quiz, and when varying would be a problem.
HELP TAKEN AWAY LATER: today the call was given. From Lesson 3 they write the call themselves.`);

// 17 · next
add("next", { bg: C.bgA, gap: 36 }, `
${eyebrow("Next time · Lesson 2")}
${h2("It can be wrong. So who decides what a good quiz is?")}
${p("Next we meet the real person Quiz Master is for, and ask what they need.", { size: 44 })}
<div style="flex:1"></div>
${pathStrip(2)}
`, `KEY: Bridge to Lesson 2: a program that can be wrong needs a real person to say what "good" means.
SAY: Today Quiz Master got its first call and its Mistake Log. Next time it gets its needs file, from the real person it's for.
DO (before next class): each student thinks of a real person who writes quizzes or tests: a parent, a sibling, or a teacher at school. Lesson 2 starts from that person.
TEACHER-ONLY: the person is real, chosen by the student (Suneet, 14 Nov). You stand in only if that person can't join, and say so.`);

writeDeck(here, "Can My Code Talk to an AI?", S, {
  s1: { description: "Opening: what we will learn, and the bridge from Module 5 APIs.", start: "cover" },
  s2: { description: "A prompt is what your code sends; the reply comes back as text, like an API.", start: "prompt" },
  s3: { description: "The same prompt can get a different reply, and nothing is broken.", start: "two-new" },
  s4: { description: "A wrong reply raises no error, so the person who writes the program checks it against a real source.", start: "wrong-looks-right" },
  s5: { description: "Real mistakes go in the Mistake Log.", start: "mistake-log" },
  s6: { description: "What we learned, and what comes next.", start: "learned" },
});
