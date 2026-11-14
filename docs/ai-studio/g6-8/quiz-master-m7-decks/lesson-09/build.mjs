// Lesson 9 learning deck: "Does it hold together when someone tries to break it?" (Build Quiz Master). Visual-first restyle, 14 Nov.
// Contract: ../../QUIZ-MASTER-M7-CORE-LEARNING.md, Lesson 9. Learning only: no story, no activities, no people.
//   node lesson-09/build.mjs && node build-viewer.mjs lesson-09 && node shoot.mjs lesson-09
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
const opt = (n, t) => row(`<p style="font-family:${F2.head};font-size:56px;font-weight:800;color:${K.coral};width:64px;flex:none">${n}</p>${kText(t, { size: 46, color: K.ink, weight: 700 })}`, "gap:24px;align-items:baseline");
const reveal = (t, color, top, left = 120, n = 1) =>
  `<p data-build-in="pop ${n}" style="position:absolute;left:${left}px;top:${top}px;font-family:${F2.head};font-size:42px;font-weight:800;color:${color}">${t}</p>`;
const ALONE = K.teal, NEEDS = "#D9532B";
const tag = (t, c) => `<p style="font-family:${F2.head};font-size:44px;font-weight:800;color:${c};text-align:center">${t}</p>`;
const cap = (t, size = 46) => kText(t, { size, color: K.ink, weight: 800, align: "center" });
const picRow = (inner, extra = "") => row(inner, `gap:24px;justify-content:center;flex:1${extra ? ";" + extra : ""}`);
const said = (icon, t) => row(`<div style="width:170px;display:flex;justify-content:center;flex:none">${icon}</div>${kText(t, { size: 44, color: K.ink, weight: 700 })}`, "gap:32px");
const numRow = (icon, t) => row(`<div style="width:190px;display:flex;justify-content:center;flex:none">${icon}</div>${kText(t, { size: 50, color: K.ink, weight: 700 })}`, "gap:44px");
const TP = kNote("A teaching picture, not a real run.");

// 1 · cover
add("cover", { bg: K.cream, gap: 24 }, `
${row(`${col(`${kEyebrow("Module 7 · Build an AI Agent · Lesson 9 of 10")}
<h1 style="font-family:${F2.head};font-size:96px;font-weight:800;line-height:1.02;color:${K.ink}">Does it hold together when someone tries to break it?</h1>
${kText("Today Quiz Master gains everything joined in one program, tested by trying to break it.", { size: 36 })}`, "gap:20px;flex:1")}
${row(`${puzzle(270, "today")}${ICON.hammer(250)}`, "gap:8px")}`, "gap:48px;flex:1")}
${kText("Quiz Master, piece by piece", { size: 28, weight: 800, color: K.muted })}
${puzzlePath(9)}
`, `KEY: Today there is no new skill. Every piece joins in one program, and we try to break it on purpose.
SAY: Eight pieces are built. Today piece 9: all of them in one program, and a test that tries to break it.
TEACHER-ONLY: learning-only deck. The story, the real person, the break attempts and the activities come in later passes. Mixed today: live asks, recorded tool steps. Say "in this run", not "live".`);

// 2 · today
add("today", { bg: K.sky, gap: 36 }, `
${kTitle("Today we will learn")}
${col(`
${numRow(puzzle(150, "done"), "What we call a program like this: an agent.")}
${numRow(ICON.hammer(150), "How to test it: try to break it, and predict first.")}
${numRow(ICON.shield(150), "What a break shows, and how to fix it.")}
${numRow(ICON.chip(150), "Why these ideas work for any AI program.")}
`, "gap:32px;flex:1;justify-content:center")}
`, `KEY: Four things: what an agent is, how to test, what a break shows, and that it carries to any AI program.
SAY: Read the four lines. Don't explain yet.
TEACHER-ONLY: lines map to key understandings 1-2, 3, 4, 5. There is NO new skill today. The one new word is "agent".`);

// 3 · remember: what each lesson gave (two slides of four so each picture is big)
const gave = (icon, n, name, t) => col(`${icon}${kLabel(`${n} · ${name}`, { size: 36 })}${kText(t, { size: 30, color: K.muted, align: "center" })}`, "align-items:center;gap:10px;width:420px");
add("remember-a", { bg: K.cream, gap: 28 }, `
${kEyebrow("You carry in · pieces 1 to 4")}
${kTitle("What each lesson gave Quiz Master")}
${picRow(`${gave(ICON.plane(240), "1", "First call", "It can ask the AI. The Mistake Log starts.")}${gave(ICON.file(240), "2", "Needs file", "What my person needs, and won't do.")}${gave(ICON.braces(240), "3", "Shape", "A question in an exact shape, checked.")}${gave(ICON.recipe(240), "4", "Prompt recipe", "Prompt rules, one change at a time.")}`, "gap:16px")}
`, `KEY: Eight lessons, eight pieces. Today they stop being separate pieces.
SAY: Read across. Each piece came from a mistake or a need: the first call showed it can be wrong; the needs file said what good means.
TEACHER-ONLY: this is the module's path to the build (outline table). Asks are live today; tools, the trace and tool steps are RECORDED.`);
add("remember-b", { bg: K.sky, gap: 28 }, `
${kEyebrow("You carry in · pieces 5 to 8")}
${kTitle("What each lesson gave Quiz Master")}
${picRow(`${gave(ICON.wrench(240), "5", "Tool", "It uses my chapter notes.")}${gave(ICON.shield(240), "6", "Every reply", "I check what came back. Tools can refuse.")}${gave(ICON.chain(240), "7", "Chain", "Steps feed each other, checked between.")}${gave(ICON.list(240), "8", "Safe list", "Safe actions alone. A person's OK for the rest.")}`, "gap:16px")}
`, `KEY: Pieces 5 to 8: the tool, checking every reply, the chain, the safe list.
ASK: Which piece would you point to if I asked what stops a wrong question reaching people? (Lesson 3's checks, Lesson 7's checks between steps, Lesson 8's person's OK.)
TEACHER-ONLY: tools, the trace and tool steps are RECORDED today; asks are live.`);

// 4 · no new skill: eight pieces already together
add("no-new-skill", { bg: K.sand, gap: 28 }, `
${kTitle("No new skill today.", 96)}
${picRow(`${[1, 2, 3, 4, 5, 6, 7, 8].map((n) => `<div style="margin-left:${n === 1 ? 0 : -30}px">${puzzle(210, "done")}</div>`).join("")}`, "gap:0")}
${cap("You already built every piece. Today they work as one.", 50)}
`, `KEY: Nothing new to learn to code today. The pieces you built are what we call an agent.
SAY: No new skill. The pieces you built are what we call an agent. Today is about the whole, not a new part.
WATCH FOR students who feel behind because nothing is new: "That is the point. If it works as one program, you were building well all along."`);

// 5-7 · one program: all eight pieces in one continuous flow
const pn = (icon, label, sub) => col(`${icon}${kLabel(label, { size: 30 })}<p style="font-size:24px;font-weight:600;color:${K.muted};text-align:center;line-height:1.2">${sub}</p>`, "align-items:center;gap:6px;width:290px;flex:none");
const arrR = `<div style="flex:none">${kArrow(56, K.muted)}</div>`;
const arrL = `<div style="flex:none;transform:scaleX(-1)">${kArrow(56, K.muted)}</div>`;
add("program", { bg: K.cream, gap: 34 }, `
${kTitle("All eight pieces, one program", 68)}
${row(`${pn(ICON.file(190), "2 · needs file", "what the person needs")}${arrR}${pn(ICON.recipe(190), "4 · prompt rules", "ask the AI")}${arrR}${pn(ICON.chip(190), "1 · the AI", "the first call")}${arrR}${pn(ICON.shield(190), "3 · shape check", "a check in code")}${arrR}${pn(ICON.chain(190), "7 · chain", "checked between steps")}`, "justify-content:center;gap:4px")}
<div style="align-self:flex-end;margin-right:150px;transform:rotate(90deg)">${kArrow(70, K.muted)}</div>
${row(`${pn(ICON.notebook(170), "Mistake Log", "kept beside the whole flow")}<div style="width:40px;flex:none"></div>${pn(ICON.wrench(190), "5 · tool acts", "only after the checks")}${arrL}${pn(ICON.okStamp(190), "a person's OK", "before it reaches people")}${arrL}${pn(ICON.file(190), "8 · safe list", "alone, or held")}${arrL}${pn(ICON.shield(190), "6 · check every reply", "a check in code")}`, "justify-content:center;gap:4px")}
${TP}
`, `KEY: The eight pieces are one flow, and every check comes BEFORE the tool acts. Follow it: needs file, prompt rules, the AI, shape check, chain (checked between steps), then check every reply, the safe list, a person's OK, and only then does the tool act. The Mistake Log sits beside it.
SAY: Read the top row left to right, then the bottom row right to left. Each number is the lesson that gave us the piece. The AI is only one box. Notice the tool is last: nothing acts until the checks have looked at it.
ASK: Which boxes are checks in code? (Shape check, the checks between steps, check every reply, the safe list.) Which box is a person? (A person's OK.) Which box acts? (The tool, last.)
TEACHER-ONLY: TEACHING PICTURE of the whole path, not a literal flow of every program. Real order of the checks is the student's own, but the tool never acts before the checks (Lessons 6, 8 and the agent slide). Asks are live; tools, trace and tool steps are RECORDED today.`);

add("one-ai-box", { bg: K.sand, gap: 24 }, `
${kTitle("Only one part is the AI")}
${picRow(`${fig(ICON.chip(330), "the AI", "one part", 520)}${kText("+", { size: 100, color: K.muted, extra: "padding:0 24px" })}${fig(ICON.laptop(330), "your code", "every other part", 520)}`, "gap:16px")}
${cap("Everything else is your code.", 50)}
${TP}
`, `KEY: The AI is one part. Every other part is your own code.
ASK: Which of these parts would stay the same if you changed to a different AI? (All but the AI part.)
TEACHER-ONLY: TEACHING PICTURE.`);

// 8 · agent (new word)
add("agent", { bg: K.cream, gap: 24 }, `
${kEyebrow("New word")}
${kTitle("An agent", 100)}
${picRow(`${fig(ICON.chip(250), "the AI chooses", "the next move", 400)}${kArrow(70, K.muted)}${fig(ICON.shield(250), "your checks", "look at it first", 400)}${kArrow(70, K.muted)}${fig(ICON.wrench(250), "your tools", "the only way it acts", 400)}`, "gap:8px")}
${cap(`Quiz Master is an <span style="color:${K.coral}">agent</span>.`, 54)}
`, `KEY: New word: agent. A program where the AI chooses the next move, and acts only through your tools and your checks.
SAY: Quiz Master asks the AI what to do next. But the AI can't do anything itself. Your checks look at the choice first. Only then can a tool you built act. That whole thing, the AI plus your code, is an agent.
ASK: Who actually runs the tool? (My code.) Who decides if it is allowed? (My checks and the person.)
TEACHER-ONLY: defined here because the student has now built one, not on day one. The checks come BEFORE the tool acts, as in Lesson 8. Tool choices and tool steps are RECORDED today.`);

// 9 · not a smarter AI
add("not-smarter", { bg: K.sky, gap: 24 }, `
${kTitle("An agent is not a smarter AI")}
${picRow(`${fig(ICON.chip(300), "The AI", "suggests the next move", 560)}${fig(ICON.laptop(300), "Your code", "checks, decides and acts", 560)}`, "gap:48px")}
${cap("Your code is what makes it safe.", 48)}
`, `KEY: An agent is the AI plus your code. The AI suggests; your code checks, decides and acts.
WATCH FOR "an agent is a smarter AI": "It is the same AI. What changed is your code around it."
SAY: Trust comes from the code you wrote, not from the AI getting cleverer.`);

// 10 · check: what makes it an agent
add("check-agent", { bg: K.sand, gap: 28 }, `
${kEyebrow("Check · hold up 1, 2 or 3 fingers")}
${kTitle("What makes Quiz Master an agent?")}
${row(`${col(`${opt("1", "It uses a smarter AI than other programs.")}${opt("2", "The AI picks the next move, and my code controls what happens.")}${opt("3", "It runs by itself with nobody checking.")}`, "gap:32px;flex:1")}${puzzle(240, "done")}`, "gap:32px;flex:1")}
${reveal("✓ 2. The AI picks. My code decides what really happens.", K.green, 900)}
`, `KEY: An agent is the AI plus the code around it, with checks and people still in charge.
DO: Read the question. On "3, 2, 1", fingers. Then reveal.
ANSWER: 2.
WATCH FOR 1: "It is the same AI. The code makes it an agent." WATCH FOR 3: "An agent still has checks, and a person's OK for what reaches people."`);

// 11 · worked once
add("worked-once", { bg: K.cream, gap: 24 }, `
${kEyebrow("Testing")}
${kTitle("It worked once. Is it done?")}
${picRow(`${col(`${ICON.question(260)}${tag("Not yet", NEEDS)}${cap("One good run shows it can work.", 40)}`, "gap:12px;align-items:center;width:760px")}${col(`${row(`${ICON.hammer(240)}${ICON.shield(240)}`, "gap:8px")}${tag("Done means", ALONE)}${cap("You tried to break it, and it held.", 40)}`, "gap:12px;align-items:center;width:900px")}`, "gap:32px")}
`, `KEY: One working run proves little. Done means you tried to break it and it held.
SAY: From Lesson 1: replies vary, so one good run proves little. Testing means attacking your own program on purpose.
WATCH FOR "it worked once, so it's done": "Done is when you tried to break it and it held." WATCH FOR "breaking my own program is bad": "Finding the break first is the job."
TEACHER-ONLY: this echoes Lesson 4 (one run proves little) and Lesson 1 (replies vary).`);

// 12 · predict first (placeholders)
add("predict", { bg: K.sky, pad: "96px 120px 150px", gap: 24 }, `
${kEyebrow("Predict first · write it down")}
${kTitle("Three break attempts. Will it hold?")}
${col([1, 2, 3].map((n) => row(`<p style="font-family:${F2.head};font-size:56px;font-weight:800;color:${K.coral};width:50px;flex:none">${n}</p>${ICON.hammer(130)}${bubbleSlot(`break attempt ${n}`, { w: 820, h: 120 })}${kText("I think: A held · B got through", { size: 34, color: K.ink, weight: 700 })}`, "gap:24px")).join(""), "gap:24px;flex:1;justify-content:center")}
${kText("A prediction is never marked. It makes a surprise visible.", { size: 38 })}
${kFooter("three real break attempts, one per kind of piece (a prompt rule, a bad shape, an action that must be held).")}
`, `KEY: Predict first, so a surprise is visible. A prediction is never marked.
DO: Read each attempt. Everyone writes A (held) or B (got through) before any run.
ASK one student: why do you think that? Don't correct.
PLACEHOLDER: the three break attempts are chosen in the examples pass. They must include one that gets through because it was only a prompt rule. Prove each on the live staging route first, since how often a prompt rule is broken is not yet proven.
TEACHER-ONLY: do not say which attempt will get through. Mixed today: asks live, tool steps recorded.`);

// 13 · results (placeholders, no marks)
add("results", { bg: K.cream, pad: "96px 120px 150px", gap: 24 }, `
${kTitle("Run them. Compare with your prediction.")}
${col([1, 2, 3].map((n) => row(`<p style="font-family:${F2.head};font-size:56px;font-weight:800;color:${K.coral};width:50px;flex:none">${n}</p>${ICON.hammer(130)}${bubbleSlot(`what happened in attempt ${n}`, { w: 820, h: 120 })}${kText("held / got through", { size: 38, color: K.muted, weight: 700 })}`, "gap:24px")).join(""), "gap:24px;flex:1;justify-content:center")}
${kText("Who was surprised? A surprise shows something you didn't know.", { size: 38 })}
${kFooter("what each real run did. The outcomes are not decided here.")}
`, `KEY: Compare each result with the prediction. A surprise is the useful part.
DO: Run one attempt at a time and circle held or got through for each.
ASK: Who predicted it would hold, and it did not? What does that tell you?
PLACEHOLDER: the real outcomes come from the examples pass. No outcome is claimed on the slide; the teacher marks each one from the real run. Never claim a rate.
TEACHER-ONLY: the break attempts are examples; real runs may be recorded for the tool steps.`);

// 14 · the key line (big picture)
add("wish-vs-check", { bg: K.sand, gap: 24 }, `
${kTitle("A wish and a check")}
${picRow(`${col(`${ICON.recipe(300)}${tag("A prompt rule is a wish.", "#B7791F")}${kText("It asks. The AI may not.", { size: 34, color: K.muted, align: "center" })}`, "gap:14px;align-items:center;width:760px")}${col(`${ICON.shield(300)}${tag("A check in code stops it.", ALONE)}${kText("It holds for what it checks.", { size: 34, color: K.muted, align: "center" })}`, "gap:14px;align-items:center;width:760px")}`, "gap:48px")}
`, `KEY: The line of the module: a prompt rule is a wish; a check in code stops it.
SAY: Say it with me. A break that got through shows a rule that lived only in the prompt, with no check in code behind it.
TEACHER-ONLY: this echoes Lesson 4 (a rule is a request) and Lesson 8 (code enforces). It is a big-picture slide, not a coloured statement slide.`);

// 15 · fix a break
add("fix-break", { bg: K.cream, gap: 28 }, `
${kTitle("A break got through. Now what?")}
${col(`
${numRow(ICON.recipe(150), "Find the prompt rule that was only a wish.")}
${numRow(ICON.shield(150), "Add a check in code behind it.")}
${numRow(ICON.hammer(150), "Run the same attempt again.")}
${numRow(ICON.notebook(150), "Update the Mistake Log: fixed.")}
`, "gap:28px;flex:1;justify-content:center")}
`, `KEY: A break that gets through shows a prompt rule with no check in code behind it. Add the check, run it again, log it.
SAY: Step 3 matters. Same attempt, again. If it held, the fix works. Step 4 closes the loop with the Mistake Log from Lesson 1.
SHOWS IT BY (outline): predicts and tries three break attempts, fixes the one that gets through with a code check.
TEACHER-ONLY: since replies vary, one more run is not proof; see Lesson 4. The student may run the attempt a few times.`);

// 16 · check: what fixes it
add("check-fix", { bg: K.sky, gap: 28 }, `
${kEyebrow("Check · hold up 1, 2 or 3 fingers")}
${kTitle("One break got through. What fixes it?")}
${row(`${col(`${opt("1", "Write the prompt rule again, louder.")}${opt("2", "Add a line in my program that refuses it.")}${opt("3", "Run it again until it holds.")}`, "gap:32px;flex:1")}${ICON.hammer(280)}`, "gap:32px;flex:1")}
${reveal("✓ 2. A check in code. Prompts and re-runs only hope.", K.green, 900)}
`, `KEY: Only a check in code fixes a break. Louder rules and re-runs only hope.
DO: Fingers on "3, 2, 1", then reveal.
ANSWER: 2.
WATCH FOR 1: "A louder wish is still a wish." WATCH FOR 3: "It may pass once because replies vary. That's luck, not a fix."`);

// 17 · any AI program
add("any-program", { bg: K.cream, gap: 24 }, `
${kTitle("Any program that uses an AI")}
${picRow(`${fig(ICON.shield(290), "What does it check?", "", 700)}${fig(ICON.okStamp(290), "What needs a person's OK?", "", 700)}`, "gap:48px")}
${cap("These two questions work on programs you have never seen.", 44)}
`, `KEY: These ideas aren't about quizzes. Ask what it checks and what needs a person's OK.
SAY: You built a quiz program. But a program that answers customers, one that helps with homework, one that books things: the same two questions apply.
WATCH FOR "these ideas are only for quizzes": "They apply to any program that uses an AI."
STRETCH (outline): write a fourth break attempt of your own.`);

// 18 · check: unfamiliar program (placeholder)
add("check-other", { bg: K.sand, pad: "96px 120px 150px", gap: 24 }, `
${kEyebrow("Your turn · say it aloud")}
${kTitle("A program you have never seen")}
${picRow(`${ICON.chip(240)}${bubbleSlot("a short description of an unfamiliar AI program", { w: 1200, h: 240, size: 34 })}`, "gap:40px")}
${row(`${row(`${ICON.shield(110)}${kText("What does it need to check?", { size: 42, color: K.ink, weight: 800 })}`, "gap:16px")}${row(`${ICON.okStamp(110)}${kText("What needs a person's OK?", { size: 42, color: K.ink, weight: 800 })}`, "gap:16px")}`, "gap:80px;justify-content:center")}
${kFooter("a short, realistic AI program outside quizzes, with one reply the checks should catch and one action that needs an OK.")}
`, `KEY: Students apply the two questions to a program they did not build.
DO: Show the description. Each student says one thing it should check and one thing that needs an OK. No answers on the slide on purpose.
ASK: If it is wrong, who gets hurt? (Use the answer to find what needs an OK.)
PLACEHOLDER: the examples pass writes the unfamiliar program. It should not be a quiz.
SHOWS IT BY (outline): answers questions about an unfamiliar AI program.`);

// 19 · learned
add("learned", { bg: K.sky, gap: 28 }, `
${kTitle("What we learned")}
${row(`${col(`${said(ICON.chip(130), "What I built is an agent: the AI chooses, but only through my tools and my checks.")}
${said(ICON.hammer(130), "This break got through because it was only a prompt rule. Now there's a check in code.")}
${said(ICON.shield(130), "For any AI program, I'd ask: what does it check, and what needs a person's OK?")}`, "gap:40px;flex:1")}
${col(`${puzzle(240, "today")}${kLabel("Piece 9 is in", { size: 36, color: K.coral })}${kText("everything joined, and tested", { size: 30, align: "center" })}`, "align-items:center;gap:8px;width:380px")}`, "gap:48px;flex:1")}
`, `KEY: Students can say these three lines in their own words.
DO: Ask three students, one line each.
SHOWS IT BY (outline): their one program makes this week's quiz from the needs file, checked and held for OK; they predict and try three break attempts and fix the one that gets through. Says: "It held because the checks are in my code. Here's the one that got through and how I fixed it."
HELP TAKEN AWAY: nothing new is given, only their own earlier pieces.`);

// 20 · next
add("next", { bg: K.cream, gap: 24 }, `
${kEyebrow("Next time · Lesson 10")}
${row(`${col(`${kTitle("Can someone else use it without me?")}${kText("Next your real person uses Quiz Master while you watch and say nothing.", { size: 40 })}`, "gap:20px;flex:1")}${row(`${puzzle(220, "later")}${ICON.eye(220)}`, "gap:8px")}`, "gap:48px;flex:1")}
${puzzlePath(10)}
`, `KEY: Bridge to Lesson 10: it holds when you attack it. Does it hold when someone else uses it?
SAY: Today Quiz Master became one program that held. Next, the person you chose uses it, and you only watch.
DO (before next class): arrange when the person can use it, in class or at home.
TEACHER-ONLY: Lesson 10 has no new word. The person is real, chosen by the student in Lesson 2. The teacher stands in only if that person can't be there, and says so.`);

writeKidsDeck(here, "Does It Hold Together When Someone Tries to Break It?", S, {
  s1: { description: "Opening, and all eight pieces carried in.", start: "cover" },
  s2: { description: "No new skill: the pieces together are an agent.", start: "no-new-skill" },
  s3: { description: "Testing means trying to break it, predicting first.", start: "worked-once" },
  s4: { description: "A break that gets through: a prompt rule is a wish, a check in code stops it.", start: "wish-vs-check" },
  s5: { description: "These ideas work for any AI program.", start: "any-program" },
  s6: { description: "What we learned, and what comes next.", start: "learned" },
});
