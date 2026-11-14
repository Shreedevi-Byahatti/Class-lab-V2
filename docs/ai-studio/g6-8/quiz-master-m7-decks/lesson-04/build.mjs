// Lesson 4 learning deck: "What does the prompt change?" (Your Prompt Is the Recipe). Visual-first (kids.mjs).
// Contract: ../../QUIZ-MASTER-M7-CORE-LEARNING.md, Lesson 4. Learning only: no story, no activities.
//   node lesson-04/build.mjs && node build-viewer.mjs lesson-04 && node shoot.mjs lesson-04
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
// A needs.json file drawn small, sitting in the flow (the file is always drawn the same way).
const fileIcon = (w, h, lines = []) => `<div style="position:relative;width:${w}px;height:${h}px;flex:none">${filePage({ left: 0, top: 0, w, h, name: "needs.json", lines, size: 34 })}</div>`;
const big = (t, color = K.ink, size = 120) => `<p style="font-family:${F2.head};font-size:${size}px;font-weight:800;color:${color};line-height:1">${t}</p>`;
const lbl = (c, t) => `<p style="font-family:${F2.head};font-size:42px;font-weight:800;color:${c}">${t}</p>`;
const bubbles = (n, size) => row(Array.from({ length: n }, (_, i) => ICON.bubble(size, [K.paper, K.mint, K.sky, K.sand, K.paper][i % 5])).join(""), "gap:0");
// A row of three dials; `turned` marks which ones are turned (coral pointer).
const dials = (turned, size = 220) => row([0, 1, 2].map((i) => ICON.dial(size, turned.includes(i) ? 55 : 0, turned.includes(i) ? K.coral : K.ink)).join(""), "gap:24px");

// 1 · cover
add("cover", { bg: K.cream, gap: 24 }, `
${row(`${col(`${kEyebrow("Module 7 · Build an AI Agent · Lesson 4 of 10")}
<h1 style="font-family:${F2.head};font-size:112px;font-weight:800;line-height:1.02;color:${K.ink}">What does the prompt change?</h1>
${kText("Today Quiz Master gains its prompt recipe, built one prompt rule at a time.", { size: 40 })}`, "gap:20px;flex:1")}
${row(`${ICON.recipe(260)}${kArrow(80, K.muted)}${ICON.chip(230)}`, "gap:12px")}`, "gap:48px;flex:1")}
${kText("Quiz Master, piece by piece", { size: 28, weight: 800, color: K.muted })}
${puzzlePath(4)}
`, `KEY: Today the students treat the prompt as part of the program and learn to change it one prompt rule at a time.
SAY: Until now the prompt was one line. Today it becomes the recipe for every question Quiz Master makes. A recipe changes what you get, and we need a way to find out which part changed it.
SAY: The pieces at the bottom are the whole module. Today is piece 4, in orange: the prompt recipe.
TEACHER-ONLY: live today with ai.ask (outline, "Live or recorded today"). The person is the real person from Lesson 2.`);

// 2 · today
const todayRow = (icon, t) => row(`<div style="width:220px;flex:none;display:flex;justify-content:center">${icon}</div>${kText(t, { size: 46, color: K.ink, weight: 700 })}`, "gap:36px");
add("today", { bg: K.sky, gap: 28 }, `
${kTitle("Today we will learn")}
${col(`
${todayRow(ICON.recipe(120), "The prompt is the recipe. Vague in, vague out.")}
${todayRow(ICON.dial(120, 55, K.coral), "Change one prompt rule at a time. Then compare.")}
${todayRow(bubbles(3, 56), "One run proves little. Look at more than one.")}
${todayRow(ICON.recipe(120), "A prompt rule is a request. It is not a guarantee.")}
${todayRow(ICON.magnifier(120), "Another reader finds gaps you can't see.")}
`, "gap:20px;flex:1;justify-content:center")}
`, `KEY: Five things: the recipe, one rule at a time, more than one run, a rule is a request, a second reader.
SAY: Read the five lines with them. Don't explain yet.
TEACHER-ONLY: these are the lesson's key understandings 1-6 in student words (understanding 2, each prompt rule can change every reply, is taught with the new word).`);

// 3 · bridge
add("bridge", { bg: K.cream, gap: 28 }, `
${kEyebrow("You bring this from Lessons 1 to 3")}
${kTitle("What Quiz Master has so far")}
${row(`${fig(`<div style="height:260px;display:flex;align-items:center">${bubbles(3, 100)}</div>`, "replies can differ", "Lesson 1", 480)}
${fig(`<div style="height:260px;display:flex;align-items:center">${fileIcon(430, 230)}</div>`, "the needs file", "Lesson 2", 480)}
${fig(`<div style="height:260px;display:flex;align-items:center">${ICON.card(240)}</div>`, "the shape, checked by code", "Lesson 3", 480)}`, "gap:32px;justify-content:center;flex:1;align-items:center")}
${row(`${ICON.recipe(100)}${kText("Today the prompt carries the needs. One prompt rule at a time.", { size: 48, color: K.coral, weight: 800 })}`, "gap:24px;justify-content:center")}
`, `KEY: Carry in: replies vary (L1), the needs file (L2), the shape (L3). Today a need becomes a prompt rule in the prompt.
ASK: Why can't we judge a prompt from one run? (Last time the reply changed on the same prompt.) What does your person need that the prompt should say? (Answers come from their needs file.)
SAY: A need in the needs file does nothing until something uses it. Today we put needs into the prompt as prompt rules.
WATCH FOR students who missed earlier lessons: "A prompt is what the code sends to the AI. The needs file says what the person wants. The shape is the exact form of the reply."`);

// 4 · vague in, vague out
add("vague-in", { bg: K.sand, pad: "96px 120px 150px", gap: 24 }, `
${kTitle("The prompt is the recipe: vague in, vague out")}
${recipeCard({ left: 120, top: 290, w: 720, h: 440, title: "My prompt", size: 50, lines: [{ label: "", text: "Write a quiz question." }] })}
<div style="position:absolute;left:870px;top:440px">${row(`${kArrow(100, K.muted)}${ICON.chip(200)}${kArrow(100, K.muted)}`, "gap:8px")}</div>
<div style="position:absolute;left:1380px;top:390px">${bubbleSlot("a real reply to the vague prompt", { w: 420, h: 300, size: 28 })}</div>
${kFooter("a real reply to the vague prompt, with a specific reply for the next slide on the same topic.")}
`, `KEY: The prompt is the recipe. A vague prompt gets a vague reply.
SAY: You write the prompt, so the prompt is part of your program, like any other line of code.
ASK: What is missing from the vague prompt? (The topic, how many options, the kind of question.)
WATCH FOR "the AI will work it out": "It can't see what's in your head. It only has your words."
PLACEHOLDER: the examples pass picks a topic and proves a real reply to the vague prompt on the live staging route. Replies vary (Lesson 1), so choose a pair where the difference is clear across more than one run.`);

// 5 · specific in
add("specific-in", { bg: K.cream, pad: "96px 120px 150px", gap: 24 }, `
${kTitle("A specific prompt gets a closer reply")}
${recipeCard({ left: 120, top: 290, w: 720, h: 440, title: "My prompt", size: 50, lines: [{ label: "", text: "Write one multiple-choice question about [topic]." }] })}
<div style="position:absolute;left:870px;top:440px">${row(`${kArrow(100, K.muted)}${ICON.chip(200)}${kArrow(100, K.muted)}`, "gap:8px")}</div>
<div style="position:absolute;left:1380px;top:390px">${bubbleSlot("a real reply to the specific prompt", { w: 420, h: 300, size: 28 })}</div>
${kFooter("a real reply to a specific prompt on the same topic as the vague one.")}
`, `KEY: A specific prompt gets a reply closer to what you need.
SAY: Same AI, same topic. Only the prompt changed.
ASK: What did the specific prompt tell the AI that the vague one did not? (The topic, one question, multiple choice.)
PLACEHOLDER: the examples pass supplies the real reply pair. [topic] stays generic here; the chapter is chosen in the examples pass.
TEACHER-ONLY: the two prompts are shown as prompts only; we make no claim about how the AI replies until real replies are chosen.`);

// 6 · prompt rule (new word)
add("prompt-rule", { bg: K.sky, pad: "96px 120px 130px", gap: 24 }, `
${kTitle("A prompt rule is one instruction")}
<div style="position:absolute;left:120px;top:230px;display:flex;flex-direction:row;align-items:center;gap:28px">${ICON.card(190, false)}${col(`${kText("the shape", { size: 44, color: K.ink, weight: 800 })}${kText("Lesson 3", { size: 32, color: K.muted })}`, "gap:2px")}</div>
${filePage({ left: 120, top: 450, w: 560, h: 380, name: "needs.json", size: 38, lines: [
  { label: "need:", text: "four options" },
  { label: "need:", text: "one sentence" },
  { label: "won't do:", text: "__________", color: "#B7321F" },
] })}
<div style="position:absolute;left:700px;top:310px">${kArrow(100, K.muted)}</div>
<div style="position:absolute;left:700px;top:600px">${kArrow(100, K.muted)}</div>
${recipeCard({ left: 820, top: 230, w: 980, h: 520, title: "My prompt", size: 38, lines: [
  { label: "the job:", text: "Write one question about [topic]." },
  { label: "prompt rule 1:", text: "Give four options.", color: "#C2410C" },
  { label: "prompt rule 2:", text: "Use one sentence.", color: "#C2410C" },
  { label: "prompt rule 3:", text: "Reply as JSON: question, options, answer.", color: "#C2410C" },
] })}
<div style="position:absolute;left:120px;top:880px;display:flex;flex-direction:column;gap:8px">${kText("Each prompt rule can change every reply.", { size: 44, color: K.coral, weight: 800 })}${kNote("A teaching picture, not a real AI result.")}</div>
`, `KEY: New word: prompt rule. It is one instruction inside the prompt, and each one can change every reply.
SAY: The first line is the job. Each line after it is one prompt rule: one small instruction. Two things feed the prompt. Your needs file (Lesson 2) says what the person needs. The shape (Lesson 3) is what your program needs back. You can add prompt rules, remove them, or change them.
ASK: Which prompt rule would your person care about most? (From their needs file in Lesson 2.) Where did the JSON rule come from? (The shape from Lesson 3, not from the person.)
WATCH FOR "rule" used for the needs file: "The needs file holds what the person needs. A prompt rule is one instruction inside the prompt. Different things."
TEACHER-ONLY: the shape is the program's need, so it is drawn as its own source, not inside needs.json. The "won't do" line stays in the file; it is not a prompt rule, and a later lesson enforces it with a check in code. The prompt rules shown are examples, not proven AI behaviour. The activity offers a menu and then takes it away for the last run.`);

// 7 · specific beats long
add("specific", { bg: K.sand, pad: "96px 120px 130px", gap: 24 }, `
${kTitle("A longer prompt is not a better prompt")}
${recipeCard({ left: 120, top: 230, w: 800, h: 560, title: "Short", size: 56, lines: [{ label: "", text: "Write one question about [topic]. Give four options." }] })}
${recipeCard({ left: 1000, top: 230, w: 800, h: 560, title: "Long", size: 56, lines: [{ label: "", text: "Please, if you can, kindly write one question about [topic]. It would be really great if you could give four options. Thank you so much." }] })}
<div style="position:absolute;left:120px;top:850px">${kText("Same two instructions. Count the instructions, not the words.", { size: 46, color: K.ink, weight: 800 })}</div>
`, `KEY: A longer prompt is not a better prompt. What counts is how many clear instructions it holds.
SAY: Both prompts give the same two instructions: one question about the topic, and four options. The long one only adds words. Extra words are not extra prompt rules.
ASK: How many instructions does each prompt give? (Two, both times.) Which words are instructions? ("Write one question", "give four options".)
WATCH FOR "a longer prompt is a better prompt": "Specific beats long. Count the instructions, not the words."
TEACHER-ONLY: only the length changes between the two prompts; the instructions are the same. We make no claim about how the AI replies to either here.`);

// 8 · change one prompt rule at a time
add("one-at-a-time", { bg: K.cream, gap: 24 }, `
${kTitle("Change one prompt rule at a time")}
${row(`${fig(ICON.dial(330, 0, K.ink), "prompt rule 1", "", 420)}${fig(ICON.dial(330, 55, K.coral), "prompt rule 2: turned", "", 420)}${fig(ICON.dial(330, 0, K.ink), "prompt rule 3", "", 420)}`, "gap:24px;justify-content:center;flex:1")}
${kText("Turn one dial. Run it. Compare. Then turn the next.", { size: 48, color: K.ink, weight: 800, align: "center" })}
${kNote("A teaching picture: each dial is one prompt rule.")}
`, `KEY: Change one prompt rule at a time, then compare. That is how you know which prompt rule did what.
SAY: If you change one thing, any difference came from that one thing. That is the whole method.
ASK: What would you tell a friend who changes five things at once? (You won't know which one helped.)`);

// 9 · why one at a time
add("why-one", { bg: K.sky, gap: 20 }, `
${kTitle("Why one at a time?")}
${col(`${col(`${lbl(K.red, "✗ Change two at once")}${row(`${dials([0, 1], 150)}${kArrow(70, K.muted)}${ICON.bubble(150, K.mint)}${row(`${ICON.question(120)}${kText("Which one helped?", { size: 46, color: K.ink, weight: 800 })}`, "gap:8px")}`, "gap:28px")}`, "gap:8px")}
${col(`${lbl(K.green, "✓ Change one at a time")}${row(`${dials([0], 150)}${kArrow(70, K.muted)}${ICON.bubble(150, K.mint)}<div style="width:30px"></div>${dials([1], 150)}${kArrow(70, K.muted)}${ICON.bubble(150, K.sand)}`, "gap:28px")}`, "gap:8px")}`, "gap:44px;flex:1;justify-content:center")}
${kText("With one change per run, you can tell which prompt rule did it.", { size: 42, color: K.ink, weight: 700 })}
${kNote()}
`, `KEY: Changing two things at once hides which one made the difference. Changing one makes the cause visible.
SAY: Top: you turned two dials and got a better reply. Which prompt rule helped? You can't know. Bottom: one change per run, so each difference has one cause.
ASK: In the top row, what would you have to do now to find out? (Go back and try one rule at a time.)
WATCH FOR "change everything, see if it's better": "Then you don't know what helped. One rule at a time."
TEACHER-ONLY: this is a teaching picture about method, not an AI result.`);

// 10 · predict
add("predict", { bg: K.cream, gap: 24 }, `
${kEyebrow("Predict first · write it down")}
${kTitle("You add one prompt rule. Will every reply follow it?")}
${recipeCard({ left: 120, top: 370, w: 860, h: 420, title: "My prompt", size: 44, lines: [{ label: "the job:", text: "Write one question about [topic]." }, { label: "prompt rule 1:", text: "Give four options.", color: "#C2410C" }] })}
<div style="position:absolute;left:1060px;top:400px">${col(`${row(`${ICON.chip(110)}${kArrow(60, K.muted)}${bubbles(5, 56)}`, "gap:8px")}${kText("Run it five times.", { size: 38, color: K.muted })}
${opt("A", "All five follow it")}${opt("B", "Not all five")}`, "gap:36px")}</div>
`, `KEY: Everyone commits to a prediction before any reply is shown. A prediction is never marked.
DO: Read the prompt together. Everyone writes A (all five) or B (not all five), or says it on the call.
ASK one student: why? Typical A: "I told it clearly." Typical B: "It changed every time in Lesson 1." Both are fair. Don't correct yet.
TEACHER-ONLY: do NOT say the answer before the run. How often a prompt rule is broken is not yet measured, so never state a rate.`);

// 11 · runs
add("runs", { bg: K.sand, pad: "96px 120px 150px", gap: 24 }, `
${kTitle("Runs of one prompt rule")}
${row(`${col(`${ICON.recipe(120)}${ICON.chip(180)}`, "align-items:center;gap:8px")}
${col(`${kArrow(120)}${kArrow(120)}${kArrow(120)}`, "gap:84px")}
${col([1, 2, 3].map((n) => bubbleSlot(`run ${n}: a real reply with the prompt rule`, { w: 1180, h: 130 })).join(""), "gap:22px")}`, "gap:28px;flex:1")}
${kText("One run proves little. Look at more than one.", { size: 46, color: K.ink, weight: 800 })}
${kFooter("real replies to one prompt with one prompt rule, run several times, showing whether the prompt rule is followed every time.")}
`, `KEY: One run proves little because replies vary. Look at several runs before deciding a prompt rule worked.
SAY: Compare your prediction. Count how many replies followed the prompt rule.
ASK: If the first run followed it, what could you say? (It followed it once. We don't know about the others.)
WATCH FOR "it followed the rule once, so it always will": "Replies vary. Check more than one run."
PLACEHOLDER: the examples pass proves on the live staging route how often the chosen prompt rule is followed, and picks real runs. If it is followed every time in a live run, say so honestly and show a labelled example of a broken one.
TEACHER-ONLY: never claim a rate until it is measured.`);

// 12 · check: runs
add("check-runs", { bg: K.cream, gap: 28 }, `
${kEyebrow("Check · hold up 1, 2 or 3 fingers")}
${kTitle("Your new prompt rule worked in the first run. What can you say?")}
${recipeCard({ left: 1000, top: 360, w: 800, h: 460, title: "My prompt", size: 38, lines: [{ label: "the job:", text: "Write one question about [topic]." }, { label: "prompt rule 1:", text: "Give four options.", color: "#C2410C" }] })}
${col(`${opt("1", "It worked once, so it will always work.")}${opt("2", "It worked once. I need more runs.")}${opt("3", "If it ever breaks, my prompt rule was badly written.")}`, "gap:30px;position:absolute;left:120px;top:400px;width:840px")}
${reveal("✓ 2. Replies vary, so one run is only a start.", K.green)}
`, `KEY: One run proves little. Run it more than once before deciding.
DO: Fingers on "3, 2, 1", then reveal.
ANSWER: 2.
WATCH FOR 1 (it followed it once, so it always will): "It followed it once. Replies vary." WATCH FOR 3 (a break means my rule was badly written): "A prompt rule is a request. Even a well-written one can be ignored sometimes. Only a check in code enforces it."
SHOWS IT BY (outline): improves the prompt one prompt rule per run, and says which rule caused which change.`);

// 13 · a prompt rule is a request
add("request", { bg: K.sky, gap: 24 }, `
${kTitle("A prompt rule is a request")}
${row(`${fig(ICON.recipe(300), "a prompt rule", "a request: the AI does not always follow it", 640)}${big("≠", K.coral, 150)}${fig(ICON.shield(300), "a check in code", "enforces it (Lessons 8 and 9)", 640)}`, "gap:24px;justify-content:center;flex:1")}
${kText("Ask in the prompt. Don't depend on it.", { size: 50, color: K.coral, weight: 800, align: "center" })}
`, `KEY: A prompt rule is a request, not a guarantee. The AI does not always follow it. Only a check in code can force it.
SAY: Writing "never" in the prompt feels strong. It isn't. The AI reads it as one more instruction. Later we put a check in code behind the prompt rules that matter.
ASK: If a prompt rule matters a lot, what could you add besides the prompt? (A check in code. We build that later.)
WATCH FOR "if I write 'never', it never will": "A prompt rule is a request. Only code can enforce."
TEACHER-ONLY: Lessons 8 and 9 build the check in code and show a prompt rule getting broken on purpose. Don't promise a break today; the real rate is still to be measured.`);

// 14 · another reader
add("reader", { bg: K.cream, pad: "96px 120px 150px", gap: 24 }, `
${kTitle("Another reader finds gaps you can't see")}
${recipeCard({ left: 120, top: 270, w: 760, h: 420, title: "My prompt", size: 48, lines: [{ label: "", text: "Write one short question about [topic]." }] })}
<div style="position:absolute;left:880px;top:340px">${ICON.magnifier(260)}</div>
<div style="position:absolute;left:1180px;top:330px">${bubbleSlot("a real reviewer's note on a student's prompt", { w: 620, h: 320, size: 30 })}</div>
<p style="position:absolute;left:120px;top:830px;font-family:${F2.head};font-size:44px;font-weight:800;color:${K.coral}">Like a code review: a second pair of eyes.</p>
${kFooter("a real note from a reviewer that finds a gap the writer could not see.")}
`, `KEY: A second reader finds gaps you can't see in your own prompt, like a code review.
SAY: You know what you meant. Your reader only knows what you wrote. That gap is what a review finds.
ASK: Have you had your code reviewed before? (Module 2 judged code. This is the same idea for a prompt.)
DO: A classmate, the teacher or a family member reads the prompt and says what is unclear.
WATCH FOR "my prompt is clear, I wrote it": "It is clear to you. A reader finds what is missing."
PLACEHOLDER: the examples pass writes a realistic reviewer note about a real student prompt.
SHOWS IT BY (outline): acts on a reviewer's note.`);

// 15 · check: review
add("check-review", { bg: K.sand, gap: 28 }, `
${kEyebrow("Check · hold up 1, 2 or 3 fingers")}
${kTitle("Why ask someone else to read your prompt?")}
${recipeCard({ left: 1000, top: 340, w: 800, h: 460, title: "My prompt", size: 40, lines: [{ label: "", text: "Write one short question about [topic]." }] })}
${col(`${opt("1", "Because my own prompt is always fine.")}${opt("2", "Words clear to me may be unclear to them.")}${opt("3", "So I can make the prompt longer.")}`, "gap:30px;position:absolute;left:120px;top:380px;width:840px")}
${reveal("✓ 2. You know what you meant. They only see what you wrote.", K.green)}
`, `KEY: Another reader sees what the page says, not what you meant.
DO: Fingers on "3, 2, 1", then reveal.
ANSWER: 2.
WATCH FOR 1: "You know what you meant. A reader finds what's missing." WATCH FOR 3: "Longer isn't better. A reader helps you make it clearer, not longer."`);

// 16 · check: never
add("check-never", { bg: K.cream, gap: 24 }, `
${kEyebrow("Check · hold up 1, 2 or 3 fingers")}
${kTitle("A prompt rule says never. One run broke it. What does that show?")}
${recipeCard({ left: 1000, top: 360, w: 800, h: 460, title: "My prompt", size: 40, lines: [{ label: "the job:", text: "Write one question about [topic]." }, { label: "prompt rule:", text: "Never give the answer away.", color: "#C2410C" }] })}
${col(`${opt("1", "The AI is broken.")}${opt("2", "It is a request. The AI does not always follow it.")}${opt("3", "The prompt rule needs a stronger word.")}`, "gap:30px;position:absolute;left:120px;top:400px;width:840px")}
${reveal("✓ 2. A stronger word is still a request. A check in code can enforce it.", K.green)}
`, `KEY: A prompt rule that is broken once is not a surprise. It is a request, not a guarantee.
DO: Fingers on "3, 2, 1", then reveal.
ANSWER: 2.
WATCH FOR 1 (broken): "Nothing failed. The AI chose not to follow the prompt rule this time." WATCH FOR 3 (stronger word): "Capital letters and 'never' are still a request. Only code enforces it."
STRETCH (Grade 8 or a strong student): name one prompt rule that you can't check by reading a single reply. (For example, "use a different topic each time" needs several replies to check.)
SHOWS IT BY (outline): "I changed one rule at a time, so I know what each one did. The AI can still ignore a rule."`);

// 17 · what we learned
const said = (icon, t) => row(`<div style="width:130px;flex:none;display:flex;justify-content:center">${icon}</div>${kText(t, { size: 44, color: K.ink, weight: 700 })}`, "gap:28px");
add("learned", { bg: K.sky, gap: 28 }, `
${kTitle("What we learned")}
${row(`${col(`${said(ICON.dial(110, 55, K.coral), "I changed one prompt rule at a time, so I know what each one did.")}
${said(bubbles(3, 40), "One good run doesn't prove a prompt rule works. It varies.")}
${said(ICON.recipe(110), "The prompt asks. It can't force.")}`, "gap:40px;flex:1")}
${col(`${puzzle(240, "today")}${kLabel("Piece 4 is in", { size: 36, color: K.coral })}${kText("the prompt recipe", { size: 30, align: "center" })}`, "align-items:center;gap:8px;width:360px")}`, "gap:48px;flex:1")}
`, `KEY: Students can say these three lines in their own words.
DO: Ask three students, one line each. They say it, then you point at the line.
SHOWS IT BY (outline): improves their prompt one prompt rule per run and says which rule caused which change; acts on a reviewer's note. Says: "I changed one rule at a time, so I know what each one did. The AI can still ignore a rule."
STRETCH (Grade 8 or a strong student): name one prompt rule that can't be checked by reading a single answer.
HELP TAKEN AWAY LATER: today a menu of prompt-rule ideas is offered, then taken away for the last run. Lesson 8 and 9 add a check in code behind the prompt rules that matter.`);

// 18 · next
add("next", { bg: K.cream, gap: 24 }, `
${kEyebrow("Next time · Lesson 5")}
${row(`${col(`${kTitle("How does it use my source?")}${kText("Next Quiz Master gains a tool that reads your chapter notes.", { size: 40 })}`, "gap:20px;flex:1")}${row(`${puzzle(220, "later")}${ICON.book(260)}`, "align-items:center;gap:16px")}`, "gap:48px;flex:1")}
${puzzlePath(5)}
`, `KEY: Bridge to Lesson 5: the AI hasn't read your book. Next, your code gives it a way to ask for your notes.
SAY: Today Quiz Master got its prompt recipe. Next time the AI gets a way to ask for your chapter notes, so the questions come from the book, not from guesses.
DO (before next class): have your chapter notes ready, the book your person's quiz is about.
TEACHER-ONLY: Lesson 5 is a recording today (outline, "Live or recorded today"); say "a run", not "live", when you preview it.`);

writeKidsDeck(here, "What Does the Prompt Change?", S, {
  s1: { description: "Opening, and the bridge from Lessons 1 to 3.", start: "cover" },
  s2: { description: "The prompt is the recipe, made of prompt rules.", start: "vague-in" },
  s3: { description: "Change one prompt rule at a time, and look at more than one run.", start: "one-at-a-time" },
  s4: { description: "A prompt rule is a request, not a guarantee.", start: "request" },
  s5: { description: "Another reader finds gaps you can't see.", start: "reader" },
  s6: { description: "What we learned, and what comes next.", start: "learned" },
});
