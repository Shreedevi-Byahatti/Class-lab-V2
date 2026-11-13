// Lesson 2 learning deck: "Who is it for, and what do they need?" (Who Is Quiz Master For?).
// Contract: ../../QUIZ-MASTER-M7-CORE-LEARNING.md, Lesson 2. Learning only: no story, no activities.
//   node lesson-02/build.mjs && node build-viewer.mjs lesson-02 && node shoot.mjs lesson-02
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

// 1 · cover
add("cover", { bg: C.bgB, gap: 28 }, `
<div style="flex:1"></div>
${eyebrow("Module 7 · Build an AI Agent · Lesson 2 of 10")}
${h1("Who is it for, and what do they need?", 120)}
${p("Today Quiz Master gains its needs file: what the person needs, and what it won't do.", { size: 46 })}
<div style="flex:1"></div>
${p("The ten pieces of Quiz Master", { size: 30, weight: 700, color: C.muted })}
${pathStrip(2, { size: 30 })}
`, `KEY: Today the students find out who Quiz Master is for, and write down what that person needs.
SAY: Last time your code called an AI, and you saw it can be wrong. Today we answer a bigger question first: who is this program for?
SAY: The row at the bottom is the whole module. Today is piece 2: the needs file.
TEACHER-ONLY: no AI is needed in this lesson (outline, "Live or recorded today"). The person is a real person the student chooses today: a parent, an older sibling, or a teacher at their school who sets quizzes. No names on slides; the story pass names people.`);

// 2 · today
add("today", { bg: C.bgA, gap: 48 }, `
${h2("Today we will learn")}
<div style="display:flex;flex-direction:column;gap:40px;flex:1;justify-content:center">
${[["1", "Quiz Master is for a real person, and saves their time."], ["2", "Your guess about what they need is not knowing. Ask."], ["3", "Their needs go in the needs file."], ["4", "Say out loud what it will not do."]].map(([n, t]) => `<div style="display:flex;flex-direction:row;gap:40px;align-items:baseline"><p style="font-family:${FONT.head};font-size:64px;font-weight:700;color:${C.accent};width:60px">${n}</p>${p(t, { size: 52, color: C.ink, weight: 600 })}</div>`).join("\n")}
</div>
`, `KEY: Four things: a real person, ask don't guess, the needs file, and what it won't do.
SAY: Read the four lines with them. Don't explain yet.
TEACHER-ONLY: these are the lesson's key understandings 1-4. Understanding 5 (their idea, the person's needs first) comes near the end.`);

// 3 · bridge from Lesson 1
add("bridge", { bg: C.bgB, gap: 36 }, `
${eyebrow("You bring this from Lesson 1")}
${h2("Quiz Master can be wrong")}
<div style="display:flex;flex-direction:column;gap:32px;flex:1;justify-content:center">
${p("✓  It has its first call to the AI.", { size: 48, color: C.ink, weight: 600 })}
${p("✓  A wrong reply raises no error.", { size: 48, color: C.ink, weight: 600 })}
${p("✓  It has a Mistake Log for real mistakes.", { size: 48, color: C.ink, weight: 600 })}
</div>
${p("So who says what a good quiz is?", { size: 52, color: C.accent, weight: 700 })}
`, `KEY: Lesson 1 left a gap: a program that can be wrong needs someone to say what "good" means.
ASK: Last time, who checked the reply? (We did, against a real source.) Who decides what a good quiz even looks like? (Let them guess. Don't answer yet.)
SAY: A quiz can be correct and still useless to the person who has to use it. Today we find out who decides that.
WATCH FOR students who missed Lesson 1: "Quiz Master is the program we are building. The AI can write a quiz, and it can be wrong."`);

// 4 · whose time
const wt = (label, q) => `<div style="display:flex;flex-direction:row;gap:48px;align-items:baseline"><p style="font-size:36px;font-weight:700;color:${C.muted};width:230px">${label}</p><p style="font-family:${FONT.head};font-size:64px;font-weight:600;color:${C.ink}">${q}</p></div>`;
add("whose-time", { bg: C.bgA, gap: 44 }, `
${h2("Software is for someone")}
<div style="display:flex;flex-direction:column;gap:56px;flex:1;justify-content:center">
${wt("Who?", "Whose time does it save?")}
${wt("How much?", "How many minutes?")}
${wt("How often?", "Every week.")}
</div>
${p("A program that saves nobody's time is not worth building.", { size: 44, color: C.ink, weight: 600 })}
`, `KEY: Software is worth building only if it saves a real person real time, every week.
SAY: Before any code, ask three things: who, how much time, how often. Quiz Master writes a weekly quiz. Someone spends time on that every week.
ASK: Who do you know who writes quizzes or tests? (A parent, a sibling, a teacher.) How long might that take them? (Let them guess. We will check.)
WATCH FOR "it is for me, because I want to build it": "You are the builder. Today we pick the person it is for."`);

// 5 · the person decides
add("person", { bg: C.bgB, gap: 36 }, `
${h2("Your person decides what good means")}
<div style="display:flex;flex-direction:row;align-items:center;justify-content:center;gap:40px;flex:1">
${node("👪", "a parent", "", 480)}
${node("🧒", "an older sibling", "", 480)}
${node("🏫", "a teacher at your school", "", 560)}
</div>
${p("Pick one who sets quizzes. Real, not pretend.", { size: 44, color: C.ink, weight: 600 })}
${p("Not you. Not the AI. Your person says what a good quiz is.", { size: 40 })}
`, `KEY: The person it is for is real, chosen by the student, and that person decides what a good quiz is.
SAY: Pick one real person who sets quizzes. They will use Quiz Master. At the end of the module you will watch them use it.
ASK: Why not you? (You are not the one using it every week.) Why not the AI? (The AI has never met your person.)
WATCH FOR "the AI knows what a good quiz is": "The AI can write a quiz. Only your person can say if it is good for them."
TEACHER-ONLY (outline, Suneet 14 Nov): the person is real. The class teacher stands in only if that person cannot be reached, and says so. How their answers reach the lesson (a take-home ask, or a short visit to the call) is a logistics question for later passes.`);

// 6 · guess first
add("predict", { bg: C.bgA, gap: 36 }, `
${eyebrow("Guess first · write it down")}
${h2("What does your person need from a weekly quiz?")}
<div style="display:flex;flex-direction:column;gap:36px;flex:1;justify-content:center">
${["1", "2", "3"].map((n) => `<div style="display:flex;flex-direction:row;gap:36px;align-items:baseline"><p style="font-family:${FONT.head};font-size:56px;font-weight:700;color:${C.accent};width:56px">${n}</p><p style="font-size:56px;color:${C.line}">________________________________</p></div>`).join("\n")}
</div>
${p("Write three needs. Your guess is never marked.", { size: 40 })}
`, `KEY: Everyone commits to a guess before they ask. A guess is never marked.
DO: Each student writes three things they think their person needs from a weekly quiz. On paper, or in the chat.
ASK one student: why those three? Don't correct. Their reasons are the point.
TEACHER-ONLY: keep the guesses. The next slide puts them next to the person's real answers, and the student names one difference.`);

// 7 · real answers
add("answers", { bg: C.bgB, pad: "112px 128px 160px", gap: 32 }, `
${eyebrow("Now ask them")}
${h2("Your guess next to their real answers")}
<div style="display:flex;flex-direction:row;gap:72px;flex:1;align-items:center">
<div style="display:flex;flex-direction:column;gap:20px;width:520px"><p style="font-size:38px;font-weight:700;color:${C.muted}">Your guess</p><p style="font-size:44px;font-weight:600;color:${C.ink};line-height:1.35">The three needs you wrote.</p></div>
<div style="display:flex;flex-direction:column;gap:20px"><p style="font-size:38px;font-weight:700;color:${C.muted}">Their answers</p>${placeholder("the real person's answers to a few questions about their weekly quiz", { w: 1080, h: 300, size: 32 })}</div>
</div>
${p("Find one difference. Say it aloud.", { size: 44, color: C.ink, weight: 600 })}
${footer("the questions to ask and a real set of answers, with one that would surprise a student.")}
`, `KEY: Put the guess beside the real answers and find one difference.
DO: Show the person's answers (the examples pass supplies them; the questions to ask are given to the student). The student says one difference aloud.
ASK: Which answer did you not expect? Would you ever have guessed it? (Often not.)
WATCH FOR "my guess was close enough": "Look at the one thing you missed. Would your quiz have worked for them without it?"
PLACEHOLDER: the examples pass writes the questions and real example answers that a student would not guess.
SHOWS IT BY (outline): writes their guess first, then compares it with the person's real answers and names one difference.`);

// 8 · accent statement
add("guess-not-know", { bg: C.accent, gap: 56, extra: "justify-content:center" }, `
<h2 style="font-family:${FONT.head};font-size:88px;font-weight:600;line-height:1.1;color:#FBF8F2">Your guess is not knowing.</h2>
<div style="display:flex;flex-direction:column;gap:36px">
<p style="font-size:56px;font-weight:600;line-height:1.3;color:#FBF8F2">You know what you would want.</p>
<p style="font-size:56px;font-weight:600;line-height:1.3;color:#FBF8F2">They know what they need.</p>
<p style="font-size:56px;font-weight:700;line-height:1.3;color:#FBF8F2">So ask.</p>
</div>
`, `KEY: A guess is about you. Their answer is about them. Ask, because asking finds things you would never guess.
SAY: You guessed what they need. But you only know what you would want. Only they know what they need.
WATCH FOR "I know what they want": "You know what you would want. Ask."`);

// 9 · check: surprise
add("check-surprise", { bg: C.bgA, gap: 36 }, `
${eyebrow("Check · hold up 1, 2 or 3 fingers")}
${h2("Their answer is not what you guessed. What now?")}
<div style="display:flex;flex-direction:column;gap:36px;flex:1;justify-content:center">
${opt("1", "Keep my guess. I know best.")}
${opt("2", "Build for what they said.")}
${opt("3", "Ask the AI who is right.")}
</div>
${reveal(1, "✓ 2. They will use it, so their answer is the one that counts.")}
`, `KEY: When the person's answer differs from your guess, build for the person's answer.
DO: Read the question. On "3, 2, 1", everyone shows fingers. Then click to reveal.
ANSWER: 2.
WATCH FOR 1 (I know best): "You know what you would want. They know what they need." WATCH FOR 3 (ask the AI): "The AI has never met your person. Only they can say."
SHOWS IT BY (outline): the student names a real difference between their guess and the real answer, then builds for the answer.`);

// 10 · the needs file
add("needs-file", { bg: C.bgB, gap: 32 }, `
${h2("Their needs go in the needs file")}
<div style="display:flex;flex-direction:row;align-items:center;justify-content:center;gap:40px;flex:1">
${node("📄", "the needs file", "what the person needs")}
${arrow(170)}
${node("💻", "your program", "reads it")}
</div>
${code([`needs = json.${f("load")}(${f("open")}(${s('"needs.json"')}))`], { size: 44 })}
${p("A file your program reads, apart from your code.", { size: 44, color: C.ink, weight: 600 })}
<p style="position:absolute;left:128px;bottom:56px;font-size:24px;color:${C.muted}">A teaching picture, not a real AI result.</p>
`, `KEY: New word: the needs file. It holds what the person needs, in a file the program reads, apart from the code.
SAY: Your person's answers become the needs file. Your program reads that file. The needs are not mixed into the code.
ASK: Have you read a file from Python before? (Yes, files and JSON from earlier modules.) So what is new here? (What is in the file: the person's needs.)
WATCH FOR "a rule": "In this module a rule is only ever a prompt rule, later. These are the person's needs, in the needs file."
TEACHER-ONLY: json.load and open are known from earlier modules. The file name and format here only show the idea; the real needs file format is given to students in the activity. Later lessons use it: in the prompt (Lesson 4) and as checks in code (Lesson 8).`);

// 11 · why apart
const col = (title, mark, colr, line) => `<div style="display:flex;flex-direction:column;gap:24px;width:760px;align-self:flex-start;margin-top:120px"><p style="font-family:${FONT.head};font-size:48px;font-weight:600;color:${C.ink}">${title}</p><p style="font-size:52px;font-weight:700;color:${colr}">${mark}</p><p style="font-size:44px;font-weight:500;line-height:1.35;color:${C.body};min-height:120px">${line}</p></div>`;
add("why-apart", { bg: C.bgA, gap: 36 }, `
${h2("Why keep the needs apart from the code?")}
<div style="display:flex;flex-direction:row;gap:112px;flex:1;align-items:center">
${col("Needs typed in the code", "✗", C.bad, "A need changes. You edit the program.")}
${col("Needs in the needs file", "✓", C.good, "A need changes. You edit one file.")}
</div>
${p("Later, the prompt and the checks in code read the needs file.", { size: 40 })}
<p style="position:absolute;left:128px;bottom:56px;font-size:24px;color:${C.muted}">A teaching picture, not a real AI result.</p>
`, `KEY: The needs live in a file so they can change without rewriting the program.
SAY: Next week your person may say "five options, not four". If the needs are in a file, you change one line in the file. Nothing else changes.
ASK: What else could read the same file? (The prompt in Lesson 4, the checks in code in Lesson 8.)
WATCH FOR "I'll just type the needs into my program": "Then every change means editing the program. Keep them in the needs file. Your code reads it."`);

// 12 · check: where do needs change
add("check-where", { bg: C.bgB, gap: 36 }, `
${eyebrow("Check · hold up 1, 2 or 3 fingers")}
${h2("Your person's needs change next week. What do you change?")}
<div style="display:flex;flex-direction:column;gap:36px;flex:1;justify-content:center">
${opt("1", "The lines in my program that hold them.")}
${opt("2", "The needs file.")}
${opt("3", "Nothing. The AI keeps up.")}
</div>
${reveal(1, "✓ 2. The program reads the file again, so nothing else changes.")}
`, `KEY: When a need changes, edit the needs file. The program does not change.
DO: Fingers on "3, 2, 1", then reveal.
ANSWER: 2.
WATCH FOR 1: "Then you edit the program every time. Keep the needs in the file." WATCH FOR 3: "The AI has never seen the file unless your code puts it there."`);

// 13 · what it will NOT do
add("wont-do", { bg: C.bgA, pad: "112px 128px 160px", gap: 32 }, `
${h2("What it will NOT do is part of the plan")}
${p(`Quiz Master will not <b style="color:${C.ink}">________</b>, because <b style="color:${C.ink}">________</b>.`, { size: 52 })}
<div style="flex:1;display:flex;align-items:center">${placeholder("two or three real 'will not' lines for Quiz Master, each with a reason", { w: 1664, h: 260, size: 36 })}</div>
${p("Say it out loud. Saying no keeps it small enough to finish and trust.", { size: 42, color: C.ink, weight: 600 })}
${footer("real 'will not do' lines with reasons, drawn from what the person said.")}
`, `KEY: Writing down what it will NOT do is part of the design, and it is what lets a person trust it.
SAY: A program that tries to do everything is hard to finish and hard to trust. A short list of things it will never do tells your person where they stand.
ASK: Which is easier to trust: a program that says what it won't do, or one that says nothing? (The one that says it.)
WATCH FOR "more features means more useful": "Each extra feature is one more place to go wrong. Saying no keeps it small."
PLACEHOLDER: the examples pass picks real "will not do" lines that fit this person.
TEACHER-ONLY: Lesson 8 later enforces these with checks in code. Today they only say the lines out loud.
SHOWS IT BY (outline): picks what Quiz Master will not do, each with a reason.`);

// 14 · check: trust
add("check-trust", { bg: C.bgB, gap: 36 }, `
${eyebrow("Check · hold up 1, 2 or 3 fingers")}
${h2("What makes your person trust Quiz Master more?")}
<div style="display:flex;flex-direction:column;gap:36px;flex:1;justify-content:center">
${opt("1", "More things it can do.")}
${opt("2", "Being told what it will never do.")}
${opt("3", "A longer list of features.")}
</div>
${reveal(1, "✓ 2. A clear limit tells them where they stand.")}
`, `KEY: Trust comes from clear limits, not from more features.
DO: Fingers on "3, 2, 1", then reveal.
ANSWER: 2.
WATCH FOR 1 or 3 (more is better): "Each extra thing is one more way to be wrong. A clear limit lets them rely on it."`);

// 15 · your idea vs their need
add("your-idea", { bg: C.bgA, gap: 36 }, `
${eyebrow("Say it aloud · whose one wins?")}
${h2("You can add an idea of your own")}
<div style="display:flex;flex-direction:column;gap:40px;flex:1;justify-content:center">
${p(`<b style="color:${C.ink}">Your idea</b>  and  <b style="color:${C.ink}">their need</b>  say different things.`, { size: 52 })}
${p("Which one does Quiz Master follow?", { size: 52, color: C.ink, weight: 600 })}
</div>
${reveal(1, "✓ Their need comes first. Keep your idea for later, or ask them about it.")}
`, `KEY: The student may add an idea of their own, but the person's needs come first when they disagree.
DO: Students say their answer aloud, then reveal.
ANSWER: their need.
WATCH FOR "it's my program, so my idea wins": "It is for them. Ask them about your idea. If they say yes, add it."
STRETCH (Grade 8 or a strong student): two needs from the person conflict with each other. Which wins, and how would you decide? (Ask the person which matters more.)
SHOWS IT BY (outline): adds one idea of their own to the needs file.`);

// 16 · what we learned
add("learned", { bg: C.bgB, gap: 40 }, `
${h2("What we learned")}
<div style="display:flex;flex-direction:column;gap:40px;flex:1;justify-content:center">
${quote("I built it for my person. They decide what a good quiz is, not me and not the AI.")}
${quote("I guessed first, then asked, and one answer surprised me.")}
${quote("Writing down what it won't do makes it trustworthy.")}
</div>
`, `KEY: Students can say these three lines in their own words.
DO: Ask three students, one line each. They say it, then you point at the line.
SHOWS IT BY (outline): guess first, then the real answers and one named difference; their needs file with one idea of their own; what it won't do, each with a reason. Says: "The person who uses it decides what good means. I asked instead of guessing."
HELP TAKEN AWAY LATER: today the questions to ask and the file format are given. Lesson 4 puts the needs into the prompt; Lesson 8 enforces them with checks in code.`);

// 17 · next
add("next", { bg: C.bgA, gap: 36 }, `
${eyebrow("Next time · Lesson 3")}
${h2("Can a program use its answer?")}
${p("Next Quiz Master gains a question in an exact shape, checked by code.", { size: 44 })}
<div style="flex:1"></div>
${pathStrip(3)}
`, `KEY: Bridge to Lesson 3: the AI answers in sentences, but a program needs exact parts.
SAY: Today Quiz Master got its needs file. Next time we ask the AI for a question the program can really use.
DO (before next class): keep your needs file. Lesson 3 uses what a good question must hold.
TEACHER-ONLY: Lesson 3 uses the live AI call ai.ask; the child's own code parses the reply.`);

writeDeck(here, "Who Is It For, and What Do They Need?", S, {
  s1: { description: "Opening, and the bridge from Lesson 1.", start: "cover" },
  s2: { description: "Software is for a real person, who decides what good means.", start: "whose-time" },
  s3: { description: "A guess is not knowing: guess first, then ask.", start: "predict" },
  s4: { description: "Their needs go in the needs file, apart from the code.", start: "needs-file" },
  s5: { description: "What it will not do, and the person's needs first.", start: "wont-do" },
  s6: { description: "What we learned, and what comes next.", start: "learned" },
});
