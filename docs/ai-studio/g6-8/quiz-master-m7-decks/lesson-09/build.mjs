// Lesson 9 learning deck: "Does it hold together when someone tries to break it?" (Build Quiz Master).
// Contract: ../../QUIZ-MASTER-M7-CORE-LEARNING.md, Lesson 9. Learning only: no story, no activities.
//   node lesson-09/build.mjs && node build-viewer.mjs lesson-09 && node shoot.mjs lesson-09
import { dirname } from "node:path";
import { fileURLToPath } from "node:url";
import { slide, eyebrow, h1, h2, p, code, k, s, f, placeholder, footer, arrow, pathStrip, writeDeck, C, FONT } from "../lib.mjs";

const here = dirname(fileURLToPath(import.meta.url));
const S = [];
const add = (id, opts, inner, notes) => S.push({ id, html: slide(id, opts, inner, notes) });

const node = (emoji, label, sub = "", w = 300) => `<div style="display:flex;flex-direction:column;align-items:center;gap:10px;width:${w}px">
<p style="font-size:80px;line-height:1">${emoji}</p>
<p style="font-family:${FONT.head};font-size:38px;font-weight:600;color:${C.ink};text-align:center;line-height:1.15">${label}</p>
${sub ? `<p style="font-size:28px;color:${C.muted};text-align:center;line-height:1.2">${sub}</p>` : ""}
</div>`;
const opt = (n, t) => `<div style="display:flex;flex-direction:row;gap:32px;align-items:baseline"><p style="font-family:${FONT.head};font-size:52px;font-weight:700;color:${C.accent};width:56px;flex:none">${n}</p>${p(t, { size: 48, color: C.ink, weight: 600 })}</div>`;
const quote = (t) => p(`💬 ${t}`, { size: 46, color: C.ink, weight: 600 });
const line = (label, col, text, lw = 360) => `<div style="display:flex;flex-direction:row;gap:40px;align-items:baseline"><p style="font-family:${FONT.head};font-size:46px;font-weight:700;color:${col};width:${lw}px;flex:none">${label}</p>${p(text, { size: 46, color: C.ink, weight: 600 })}</div>`;
const numLine = (n, t) => `<div style="display:flex;flex-direction:row;gap:40px;align-items:baseline"><p style="font-family:${FONT.head};font-size:64px;font-weight:700;color:${C.accent};width:60px;flex:none">${n}</p>${p(t, { size: 52, color: C.ink, weight: 600 })}</div>`;

// 1 · cover
add("cover", { bg: C.bgB, gap: 28 }, `
<div style="flex:1"></div>
${eyebrow("Module 7 · Build an AI Agent · Lesson 9 of 10")}
${h1("Does it hold together when someone tries to break it?", 96)}
${p("Today Quiz Master gains everything joined in one program, tested by trying to break it.", { size: 38 })}
<div style="flex:1"></div>
${p("The ten pieces of Quiz Master", { size: 30, weight: 700, color: C.muted })}
${pathStrip(9, { size: 30 })}
`, `KEY: Today there is no new skill. Every piece joins in one program, and we try to break it on purpose.
SAY: Eight pieces are built. Today piece 9: all of them in one program, and a test that tries to break it.
TEACHER-ONLY: learning-only deck. The story, the real person, the break attempts and the activities come in later passes. Mixed today: live asks, recorded tool steps. Say "in this run", not "live".`);

// 2 · today
add("today", { bg: C.bgA, gap: 48 }, `
${h2("Today we will learn")}
<div style="display:flex;flex-direction:column;gap:40px;flex:1;justify-content:center">
${numLine("1", "What we call a program like this: an agent.")}
${numLine("2", "How to test it: try to break it, and predict first.")}
${numLine("3", "What a break shows, and how to fix it.")}
${numLine("4", "Why these ideas work for any AI program.")}
</div>
`, `KEY: Four things: what an agent is, how to test, what a break shows, and that it carries to any AI program.
SAY: Read the four lines. Don't explain yet.
TEACHER-ONLY: lines map to key understandings 1-2, 3, 4, 5. There is NO new skill today. The one new word is "agent".`);

// 3 · bridge: the whole path, what each lesson gave
const piece = (n, name, gave) => `<div style="display:flex;flex-direction:row;gap:20px;align-items:baseline"><p style="font-family:${FONT.head};font-size:40px;font-weight:700;color:${C.accent};width:56px;flex:none">${n}</p><div><p style="font-size:38px;font-weight:700;color:${C.ink};line-height:1.2">${name}</p><p style="font-size:32px;color:${C.body};line-height:1.25">${gave}</p></div></div>`;
add("remember", { bg: C.bgB, gap: 28 }, `
${eyebrow("You carry in · all eight pieces")}
${h2("What each lesson gave Quiz Master", 64)}
<div style="display:flex;flex-direction:row;gap:72px;flex:1;align-items:center">
<div style="display:flex;flex-direction:column;gap:26px;flex:1">
${piece("1", "First call", "It can ask the AI. Mistake Log starts.")}
${piece("2", "Needs file", "What my person needs, and won't do.")}
${piece("3", "Shape", "A question in an exact shape, checked.")}
${piece("4", "Prompt recipe", "Prompt rules, one change at a time.")}
</div>
<div style="display:flex;flex-direction:column;gap:26px;flex:1">
${piece("5", "Tool", "It uses my chapter notes.")}
${piece("6", "Every reply", "I check what came back. Tools can refuse.")}
${piece("7", "Chain", "Steps feed each other, checked between.")}
${piece("8", "Safe list", "Safe actions alone. A person's OK for the rest.")}
</div>
</div>
`, `KEY: Eight lessons, eight pieces. Today they stop being separate pieces.
ASK: Which piece would you point to if I asked what stops a wrong question reaching people? (Lesson 3's checks, Lesson 7's checks between steps, Lesson 8's person's OK.)
SAY: Read down the list. Each piece came from a mistake or a need: the first call showed it can be wrong; the needs file said what good means.
TEACHER-ONLY: this list is the module's path to the build (outline table). Tools, the trace and tool steps are RECORDED today; asks are live.`);

// 4 · no new skill
add("no-new-skill", { bg: C.bgA, gap: 48, extra: "justify-content:center" }, `
${eyebrow("Today")}
${h2("No new skill today.", 104)}
${p("You already built every piece. Today they work as one.", { size: 52, color: C.ink, weight: 600 })}
`, `KEY: Nothing new to learn to code today. The pieces you built are what we call an agent.
SAY: No new skill. The pieces you built are what we call an agent. Today is about the whole, not a new part.
WATCH FOR students who feel behind because nothing is new: "That is the point. If it works as one program, you were building well all along."`);

// 5 · one program
add("one-program", { bg: C.bgB, gap: 24 }, `
${h2("One program, many parts", 64)}
<div style="display:flex;flex-direction:column;gap:20px;flex:1;justify-content:center">
<div style="display:flex;flex-direction:row;align-items:center;justify-content:center;gap:12px">
${node("📄", "needs file", "what the person needs", 270)}${arrow(70)}${node("📝", "prompt", "with prompt rules", 270)}${arrow(70)}<div style="display:flex;flex-direction:column;align-items:center;gap:10px;width:270px"><p style="font-family:${FONT.head};font-size:80px;font-weight:700;line-height:1.1;color:${C.accent}">AI</p><p style="font-family:${FONT.head};font-size:38px;font-weight:600;color:${C.ink};text-align:center">the AI</p><p style="font-size:28px;color:${C.muted};text-align:center">suggests</p></div>${arrow(70)}${node("🧩", "shape check", "is it the right form?", 270)}
</div>
<div style="display:flex;flex-direction:row;align-items:center;justify-content:center;gap:12px">
${node("🔧", "tools", "my chapter notes", 270)}${arrow(70)}${node("🔎", "check each reply", "and between steps", 270)}${arrow(70)}${node("📋", "safe list", "alone or held", 270)}${arrow(70)}${node("🧑", "a person's OK", "before it reaches people", 270)}
</div>
</div>
${p("Only one box is the AI. Everything else is your code.", { size: 42, color: C.ink, weight: 600 })}
${p("a teaching picture, not every program", { size: 26, color: C.muted })}
`, `KEY: The AI is one part. Every other part is your own code.
SAY: Follow the arrows. Start with the needs file. The prompt is built from it. The AI suggests. Your code checks the shape, uses your tools, checks every reply, holds anything not on the safe list, and waits for a person's OK. Only ONE box is the AI.
ASK: Which of these boxes would stay the same if you changed to a different AI? (All but the AI box.)
TEACHER-ONLY: TEACHING PICTURE of the whole path, not a literal flow of every program. Real order of the checks is the student's own. Tools, trace and tool steps are RECORDED today; asks are live.`);

// 6 · agent (new word)
add("agent", { bg: C.bgA, gap: 36 }, `
${eyebrow("New word")}
${h2("An agent", 96)}
<div style="display:flex;flex-direction:column;gap:36px;flex:1;justify-content:center">
${p("The <b style=\"color:" + C.ink + "\">AI chooses</b> the next move.", { size: 52 })}
${p("It acts <b style=\"color:" + C.ink + "\">only through your tools</b> and your checks.", { size: 52 })}
${p("Quiz Master is an agent.", { size: 52, color: C.accent, weight: 700 })}
</div>
`, `KEY: New word: agent. A program where the AI chooses the next move, and acts only through your tools and your checks.
SAY: Quiz Master asks the AI what to do next. But the AI can't do anything itself. It can only ask for a tool you built, and your checks stand around every step. That whole thing, the AI plus your code, is an agent.
ASK: Who actually runs the tool? (My code.) Who decides if it is allowed? (My checks and the person.)
TEACHER-ONLY: defined here because the student has now built one, not on day one. Tool choices and tool steps are RECORDED today.`);

// 7 · AI suggests, code decides
add("not-smarter", { bg: C.bgB, gap: 40 }, `
${h2("An agent is not a smarter AI", 72)}
<div style="display:flex;flex-direction:row;gap:96px;flex:1;align-items:center;justify-content:center">
<div style="display:flex;flex-direction:column;gap:16px;width:640px">
${p("The AI", { size: 54, weight: 700, color: C.ink })}
${p("suggests the next move.", { size: 46 })}
</div>
<div style="display:flex;flex-direction:column;gap:16px;width:640px">
${p("Your code", { size: 54, weight: 700, color: C.ink })}
${p("checks, decides and acts.", { size: 46 })}
</div>
</div>
${p("Your code is what makes it safe.", { size: 46, color: C.ink, weight: 600 })}
`, `KEY: An agent is the AI plus your code. The AI suggests; your code checks, decides and acts.
WATCH FOR "an agent is a smarter AI": "It is the same AI. What changed is your code around it."
SAY: Trust comes from the code you wrote, not from the AI getting cleverer.`);

// 8 · check: what makes it an agent
add("check-agent", { bg: C.bgA, gap: 36 }, `
${eyebrow("Check · hold up 1, 2 or 3 fingers")}
${h2("What makes Quiz Master an agent?")}
<div style="display:flex;flex-direction:column;gap:36px;flex:1;justify-content:center">
${opt("1", "It uses a smarter AI than other programs.")}
${opt("2", "The AI picks the next move, and my code controls what happens.")}
${opt("3", "It runs by itself with nobody checking.")}
</div>
<p data-build-in="pop 1" style="position:absolute;left:128px;bottom:88px;font-size:40px;font-weight:700;color:${C.good}">✓ 2. The AI picks. My code decides what really happens.</p>
`, `KEY: An agent is the AI plus the code around it, with checks and people still in charge.
DO: Read the question. On "3, 2, 1", fingers. Then reveal.
ANSWER: 2.
WATCH FOR 1: "It is the same AI. The code makes it an agent." WATCH FOR 3: "An agent still has checks, and a person's OK for what reaches people."`);

// 9 · worked once
add("worked-once", { bg: C.bgB, gap: 44, extra: "justify-content:center" }, `
${eyebrow("Testing")}
${h2("It worked once. Is it done?", 88)}
<div style="display:flex;flex-direction:column;gap:32px">
${line("Not yet.", C.bad, "One good run shows it can work.", 300)}
${line("Done means", C.good, "You tried to break it, and it held.", 300)}
</div>
`, `KEY: One working run proves little. Done means you tried to break it and it held.
SAY: From Lesson 1: replies vary, so one good run proves little. Testing means attacking your own program on purpose.
WATCH FOR "it worked once, so it's done": "Done is when you tried to break it and it held." WATCH FOR "breaking my own program is bad": "Finding the break first is the job."
TEACHER-ONLY: this echoes Lesson 4 (one run proves little) and Lesson 1 (replies vary).`);

// 10 · predict first (placeholders)
add("predict", { bg: C.bgA, pad: "112px 128px 160px", gap: 28 }, `
${eyebrow("Predict first · write it down")}
${h2("Three break attempts. Will it hold?", 68)}
<div style="display:flex;flex-direction:column;gap:20px;flex:1;justify-content:center">
${[1, 2, 3].map((n) => `<div style="display:flex;flex-direction:row;gap:28px;align-items:center"><p style="font-family:${FONT.head};font-size:44px;font-weight:700;color:${C.accent};width:50px;flex:none">${n}</p>${placeholder(`break attempt ${n}`, { w: 1000, h: 120, size: 30 })}<p style="font-size:38px;font-weight:600;color:${C.muted}">I think: A held · B got through</p></div>`).join("\n")}
</div>
${p("A prediction is never marked. It makes a surprise visible.", { size: 40 })}
${footer("three real break attempts, one per kind of piece (a prompt rule, a bad shape, an action that must be held).")}
`, `KEY: Predict first, so a surprise is visible. A prediction is never marked.
DO: Read each attempt. Everyone writes held or got through before any run.
ASK one student: why do you think that? Don't correct.
PLACEHOLDER: the three break attempts are chosen in the examples pass. They must include one that gets through because it was only a prompt rule. Prove each on the live staging route first, since how often a prompt rule is broken is not yet proven.
TEACHER-ONLY: do not say which attempt will get through. Mixed today: asks live, tool steps recorded.`);

// 11 · results (placeholders)
add("results", { bg: C.bgB, pad: "112px 128px 160px", gap: 28 }, `
${h2("Run them. Compare with your prediction.", 64)}
<div style="display:flex;flex-direction:column;gap:20px;flex:1;justify-content:center">
${[1, 2, 3].map((n) => `<div style="display:flex;flex-direction:row;gap:28px;align-items:center"><p style="font-family:${FONT.head};font-size:44px;font-weight:700;color:${C.accent};width:50px;flex:none">${n}</p>${placeholder(`what happened in attempt ${n}`, { w: 1000, h: 120, size: 30 })}<p style="font-size:38px;font-weight:600;color:${C.muted}">held / got through</p></div>`).join("\n")}
</div>
${p("Who was surprised? A surprise shows something you didn't know.", { size: 40 })}
${footer("what each real run did. The outcomes are not decided here.")}
`, `KEY: Compare each result with the prediction. A surprise is the useful part.
DO: Run one attempt at a time and circle held or got through for each.
ASK: Who predicted it would hold, and it did not? What does that tell you?
PLACEHOLDER: the real outcomes come from the examples pass. No outcome is claimed on the slide; the teacher marks each one from the real run. Never claim a rate.
TEACHER-ONLY: the break attempts are examples; real runs may be recorded for the tool steps.`);

// 12 · the key line (accent)
add("wish-vs-check", { bg: C.accent, gap: 56, extra: "justify-content:center" }, `
<h2 style="font-family:${FONT.head};font-size:96px;font-weight:600;line-height:1.1;color:#FBF8F2">A prompt rule is a wish.</h2>
<h2 style="font-family:${FONT.head};font-size:96px;font-weight:600;line-height:1.1;color:#FBF8F2">A check in code stops it.</h2>
`, `KEY: The line of the module: a prompt rule is a wish; a check in code stops it.
SAY: Say it with me. A break that got through shows a rule that lived only in the prompt, with no check in code behind it.
TEACHER-ONLY: this echoes Lesson 4 (a rule is a request) and Lesson 8 (code enforces). The one accent slide of this deck.`);

// 13 · fix a break
add("fix-break", { bg: C.bgA, gap: 40 }, `
${h2("A break got through. Now what?", 72)}
<div style="display:flex;flex-direction:column;gap:44px;flex:1;justify-content:center">
${numLine("1", "Find the prompt rule that was only a wish.")}
${numLine("2", "Add a check in code behind it.")}
${numLine("3", "Run the same attempt again.")}
${numLine("4", "Update the Mistake Log: fixed.")}
</div>
`, `KEY: A break that gets through shows a prompt rule with no check in code behind it. Add the check, run it again, log it.
SAY: Step 3 matters. Same attempt, again. If it held, the fix works. Step 4 closes the loop with the Mistake Log from Lesson 1.
SHOWS IT BY (outline): predicts and tries three break attempts, fixes the one that gets through with a code check.
TEACHER-ONLY: since replies vary, one more run is not proof; see Lesson 4. The student may run the attempt a few times.`);

// 14 · check: what fixes it
add("check-fix", { bg: C.bgB, gap: 36 }, `
${eyebrow("Check · hold up 1, 2 or 3 fingers")}
${h2("One break got through. What fixes it?", 68)}
<div style="display:flex;flex-direction:column;gap:36px;flex:1;justify-content:center">
${opt("1", "Write the prompt rule again, louder.")}
${opt("2", "Add a line in my program that refuses it.")}
${opt("3", "Run it again until it holds.")}
</div>
<p data-build-in="pop 1" style="position:absolute;left:128px;bottom:88px;font-size:40px;font-weight:700;color:${C.good}">✓ 2. A check in code. Prompts and re-runs only hope.</p>
`, `KEY: Only a check in code fixes a break. Louder rules and re-runs only hope.
DO: Fingers on "3, 2, 1", then reveal.
ANSWER: 2.
WATCH FOR 1: "A louder wish is still a wish." WATCH FOR 3: "It may pass once because replies vary. That's luck, not a fix."`);

// 15 · any AI program
add("any-program", { bg: C.bgA, gap: 40 }, `
${h2("Any program that uses an AI", 72)}
<div style="display:flex;flex-direction:column;gap:56px;flex:1;justify-content:center">
${numLine("1", "What does it check?")}
${numLine("2", "What needs a person's OK?")}
</div>
${p("These two questions work on programs you have never seen.", { size: 44, color: C.ink, weight: 600 })}
`, `KEY: These ideas aren't about quizzes. Ask what it checks and what needs a person's OK.
SAY: You built a quiz program. But a program that answers customers, one that helps with homework, one that books things: the same two questions apply.
WATCH FOR "these ideas are only for quizzes": "They apply to any program that uses an AI."
STRETCH (outline): write a fourth break attempt of your own.`);

// 16 · check: unfamiliar program (placeholder)
add("check-other", { bg: C.bgB, pad: "112px 128px 160px", gap: 28 }, `
${eyebrow("Your turn · say it aloud")}
${h2("A program you have never seen", 68)}
<div style="display:flex;flex-direction:column;gap:32px;flex:1;justify-content:center;align-items:flex-start">
${placeholder("a short description of an unfamiliar AI program", { w: 1500, h: 170, size: 34 })}
${p("What does it need to check?  What needs a person's OK?", { size: 44, color: C.ink, weight: 600 })}
</div>
${footer("a short, realistic AI program outside quizzes, with one reply the checks should catch and one action that needs an OK.")}
`, `KEY: Students apply the two questions to a program they did not build.
DO: Show the description. Each student says one thing it should check and one thing that needs an OK. No answers on the slide on purpose.
ASK: If it is wrong, who gets hurt? (Use the answer to find what needs an OK.)
PLACEHOLDER: the examples pass writes the unfamiliar program. It should not be a quiz.
SHOWS IT BY (outline): answers questions about an unfamiliar AI program.`);

// 17 · learned
add("learned", { bg: C.bgA, gap: 40 }, `
${h2("What we learned")}
<div style="display:flex;flex-direction:column;gap:40px;flex:1;justify-content:center">
${quote("What I built is an agent: the AI chooses, but only through my tools and my checks.")}
${quote("This break got through because it was only a prompt rule. Now there's a check in code.")}
${quote("For any AI program, I'd ask: what does it check, and what needs a person's OK?")}
</div>
`, `KEY: Students can say these three lines in their own words.
DO: Ask three students, one line each.
SHOWS IT BY (outline): their one program makes this week's quiz from the needs file, checked and held for OK; they predict and try three break attempts and fix the one that gets through. Says: "It held because the checks are in my code. Here's the one that got through and how I fixed it."
HELP TAKEN AWAY: nothing new is given, only their own earlier pieces.`);

// 18 · next
add("next", { bg: C.bgB, gap: 36 }, `
${eyebrow("Next time · Lesson 10")}
${h2("Can someone else use it without me?")}
${p("Next your real person uses Quiz Master while you watch and say nothing.", { size: 44 })}
<div style="flex:1"></div>
${pathStrip(10)}
`, `KEY: Bridge to Lesson 10: it holds when you attack it. Does it hold when someone else uses it?
SAY: Today Quiz Master became one program that held. Next, the person you chose uses it, and you only watch.
DO (before next class): arrange when the person can use it, in class or at home.
TEACHER-ONLY: Lesson 10 has no new word. The person is real, chosen by the student in Lesson 2. The teacher stands in only if that person can't be there, and says so.`);

writeDeck(here, "Does It Hold Together When Someone Tries to Break It?", S, {
  s1: { description: "Opening, and all eight pieces carried in.", start: "cover" },
  s2: { description: "No new skill: the pieces together are an agent.", start: "no-new-skill" },
  s3: { description: "Testing means trying to break it, predicting first.", start: "worked-once" },
  s4: { description: "A break that gets through: a prompt rule is a wish, a check in code stops it.", start: "wish-vs-check" },
  s5: { description: "These ideas work for any AI program.", start: "any-program" },
  s6: { description: "What we learned, and what comes next.", start: "learned" },
});
