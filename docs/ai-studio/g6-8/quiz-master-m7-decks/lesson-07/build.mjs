// Lesson 7 learning deck: "Can it do a bigger job in steps?" (Five Questions, One Quiz).
// Contract: ../../QUIZ-MASTER-M7-CORE-LEARNING.md, Lesson 7. Learning only: no story, no activities.
//   node lesson-07/build.mjs && node build-viewer.mjs lesson-07 && node shoot.mjs lesson-07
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
const opt = (letter, t) => `<div style="display:flex;flex-direction:row;gap:32px;align-items:baseline"><p style="font-family:${FONT.head};font-size:52px;font-weight:700;color:${C.accent};width:56px">${letter}</p>${p(t, { size: 48, color: C.ink, weight: 600 })}</div>`;
const quote = (t) => p(`💬 ${t}`, { size: 46, color: C.ink, weight: 600 });
const logRow = (t, ans, col, n, top) => `<p style="position:absolute;left:128px;top:${top}px;width:1100px;font-size:46px;font-weight:600;color:${C.ink}">${t}</p>
<p data-build-in="pop ${n}" style="position:absolute;left:1260px;top:${top}px;width:540px;font-size:44px;font-weight:700;color:${col}">${ans}</p>`;
const numbered = (items, size = 52) => items.map(([n, t]) => `<div style="display:flex;flex-direction:row;gap:40px;align-items:baseline"><p style="font-family:${FONT.head};font-size:64px;font-weight:700;color:${C.accent};width:60px">${n}</p>${p(t, { size, color: C.ink, weight: 600 })}</div>`).join("\n");
const link = (t) => `<p style="font-family:${FONT.head};font-size:52px;font-weight:600;color:${C.ink};text-align:center;width:360px">${t}</p>`;

// 1 · cover
add("cover", { bg: C.bgB, gap: 28 }, `
<div style="flex:1"></div>
${eyebrow("Module 7 · Build an AI Agent · Lesson 7 of 10")}
${h1("Can it do a bigger job in steps?", 120)}
${p("Today Quiz Master gains a chain: plan, write, check, five questions.", { size: 46 })}
<div style="flex:1"></div>
${p("The ten pieces of Quiz Master", { size: 30, weight: 700, color: C.muted })}
${pathStrip(7, { size: 30 })}
`, `KEY: Today the students build a chain of steps and find out why a long chain slips more often than one step.
SAY: Until now one call made one question. A quiz needs five. Today Quiz Master gets steps in a row. Piece 7 of 10.
TEACHER-ONLY: learning-only deck. The chain can be live: it is built from ai.ask calls (outline, "Live or recorded today"). The simulation is plain Python. Tools and the trace stay recorded.`);

// 2 · today
add("today", { bg: C.bgA, gap: 48 }, `
${h2("Today we will learn")}
<div style="display:flex;flex-direction:column;gap:36px;flex:1;justify-content:center">
${numbered([["1", "A chain: each step feeds the next."], ["2", "Each step can slip, and slips add up."], ["3", "A check between steps catches a slip."], ["4", "Fewer steps can be safer."]])}
</div>
`, `KEY: Four things: a chain, slips add up, a check between steps, and fewer steps can be safer.
SAY: Read the four lines. Don't explain yet.
TEACHER-ONLY: these are key understandings 1 to 5. Understandings 1 and 2 are taught together as part 1.`);

// 3 · bridge
add("remember", { bg: C.bgB, gap: 36 }, `
${eyebrow("You already have this · Lessons 3, 5 and 6")}
${h2("Three pieces become three steps")}
<div style="display:flex;flex-direction:column;gap:48px;flex:1;justify-content:center">
<div style="display:flex;flex-direction:row;gap:40px;align-items:baseline"><p style="font-family:${FONT.head};font-size:48px;font-weight:700;color:${C.accent};width:260px;white-space:nowrap">Lesson 3</p>${p("Check the shape before you use it.", { size: 46, color: C.ink, weight: 600 })}</div>
<div style="display:flex;flex-direction:row;gap:40px;align-items:baseline"><p style="font-family:${FONT.head};font-size:48px;font-weight:700;color:${C.accent};width:260px;white-space:nowrap">Lesson 5</p>${p("A tool gives it your chapter notes.", { size: 46, color: C.ink, weight: 600 })}</div>
<div style="display:flex;flex-direction:row;gap:40px;align-items:baseline"><p style="font-family:${FONT.head};font-size:48px;font-weight:700;color:${C.accent};width:260px;white-space:nowrap">Lesson 6</p>${p("Check what came back, every time.", { size: 46, color: C.ink, weight: 600 })}</div>
</div>
`, `KEY: Recall the three pieces: check the shape (L3), a tool for your notes (L5), and check what came back (L6). Today they sit inside steps.
ASK: What did Lesson 3 add? (A check on the shape.) Lesson 5? (A tool.) Lesson 6? (Check what came back.)
SAY: One question needs one call. Five questions need steps. Each step will use these pieces.
TEACHER-ONLY: path to the build: carried in = L3's checks, L5's tool, L6's handling.`);

// 4 · what a chain is
add("chain-is", { bg: C.bgA, gap: 32 }, `
${h2("A chain: each step feeds the next")}
<div style="display:flex;flex-direction:row;align-items:center;justify-content:center;gap:24px;flex:1">
${node("📝", "plan", "pick the topics")}
${arrow(150)}
${node("✍️", "write", "one question each")}
${arrow(150)}
${node("✅", "check", "does it hold up")}
</div>
${p(`A <b style="color:${C.ink}">chain</b> is steps where each answer goes into the next step.`, { size: 44 })}
${p("A teaching picture, not a real result.", { size: 28, color: C.muted })}
`, `KEY: New word: chain. Steps in a row, where each answer feeds the next step.
SAY: A bigger job is split up. First plan: which topics. Then write: a question for each topic. Then check: does each question hold up. Each answer goes into the next step.
ASK: Which step needs the answer from the one before? (All of them: write needs the plan, check needs the question.)
WATCH FOR "a chain is one long prompt": "A chain is separate calls. Each answer goes into the next one."
TEACHER-ONLY: teaching picture. The plan, write and check steps are the outline's chain. The plan step is given later; the child writes write and check.`);

// 5 · feed
add("feed", { bg: C.bgB, gap: 32 }, `
${h2("Each answer goes into the next call")}
<div style="display:flex;flex-direction:row;gap:72px;align-items:center;flex:1">
${code([`plan = ${k("await")} ai.${f("ask")}(${s('"Plan 5 quiz topics."')})`, `q = ${k("await")} ai.${f("ask")}(${s('"Write a question on: "')} + plan)`], { size: 38 })}
${p("Step 2 gets the answer from step 1.", { size: 44, color: C.ink, weight: 600, extra: "max-width:520px" })}
</div>
`, `KEY: The output of one call goes into the next call's prompt.
SAY: Look at line two. It adds plan to the prompt. That is how the first answer reaches the second step.
ASK: What is plan? (The text that came back from step 1.)
TEACHER-ONLY: ai.ask returns text (client/src/lib/agent/pythonShim.ts). Live today. The prompts here only show the shape of a chain; the real prompts come in the examples pass.`);

// 6 · pass it on
add("pass-on", { bg: C.bgA, gap: 36 }, `
${h2("Pass on what the next step needs")}
<div style="display:flex;flex-direction:column;gap:56px;flex:1;justify-content:center">
<div style="display:flex;flex-direction:column;gap:8px">
${p("✗ The plan is lost", { size: 44, weight: 700, color: C.bad })}
${code([`q = ${k("await")} ai.${f("ask")}(${s('"Write a question."')})`], { size: 38 })}
</div>
<div style="display:flex;flex-direction:column;gap:8px">
${p("✓ The plan is passed on", { size: 44, weight: 700, color: C.good })}
${code([`q = ${k("await")} ai.${f("ask")}(${s('"Write a question on: "')} + plan)`], { size: 38 })}
</div>
</div>
${p("Leave it out, and the step starts blank.", { size: 42 })}
`, `KEY: Whatever the next step needs from the step before must be passed in, or the plan is lost.
SAY: Same step, two versions. The first never mentions the plan, so the AI starts from nothing. The second passes it on.
ASK: What would the first version write about? (Anything. It has no topic.)
WATCH FOR "the AI remembers the earlier step": "Each call starts fresh. Only what you pass in goes in."
TEACHER-ONLY: the AI call has no memory of earlier calls unless the code puts it in the prompt. That is the lesson's key understanding 2.`);

// 7 · predict
add("predict", { bg: C.bgB, gap: 36 }, `
${eyebrow("Predict first · write a number from 0 to 10")}
${h2("Run the whole chain 10 times. How many come out right?")}
<div style="display:flex;flex-direction:column;gap:32px;flex:1;justify-content:center">
${p("The chain has 3 steps.", { size: 48, color: C.ink, weight: 600 })}
${p("Pretend each step is right 9 times in 10.", { size: 48, color: C.ink, weight: 600 })}
${p("A whole run is right only if all 3 steps are right.", { size: 48, color: C.ink, weight: 600 })}
</div>
`, `KEY: Everyone writes a number before seeing the answer. A prediction is never marked.
DO: Read the three lines. Make sure they see that a whole run needs ALL three steps right. Everyone writes a number from 0 to 10 on paper, or says it aloud one by one.
ASK one student: why that number? Typical: "9, because each step is 9." Don't correct yet.
TEACHER-ONLY: 9 in 10 is a TEACHING number, not a measured rate (core learning, "Still to prove"). Say "pretend". Do NOT show the answer before the next slide.`);

// 8 · count
const runRow = (n, marks) => `<div style="display:flex;flex-direction:row;gap:28px;align-items:baseline"><p style="font-family:${FONT.mono};font-size:36px;font-weight:600;color:${C.muted};width:150px">run ${n}</p><p style="font-size:44px;font-weight:700;letter-spacing:10px">${marks.split("").map((m) => `<span style="color:${m === "o" ? C.good : C.bad}">${m === "o" ? "✓" : "✗"}</span>`).join("")}</p></div>`;
const runs = ["ooo", "ooo", "oxo", "ooo", "ooo", "xoo", "ooo", "ooo", "oox", "ooo"];
add("count", { bg: C.bgA, gap: 28 }, `
${h2("Count the whole runs")}
<div style="display:flex;flex-direction:row;gap:140px;flex:1;justify-content:center;align-items:center">
<div style="display:flex;flex-direction:column;gap:22px">${runs.slice(0, 5).map((m, i) => runRow(i + 1, m)).join("\n")}</div>
<div style="display:flex;flex-direction:column;gap:22px">${runs.slice(5).map((m, i) => runRow(i + 6, m)).join("\n")}</div>
</div>
${p("A teaching picture: 10 pretend runs, 3 steps each.", { size: 30, color: C.muted })}
<p data-build-in="pop 1" style="position:absolute;left:128px;top:800px;font-size:46px;font-weight:700;color:${C.accent}">Right all the way through: 7 of 10. Not 9.</p>
`, `KEY: Count whole runs, not single steps. With 3 steps at 9 in 10, only about 7 whole runs in 10 come out right.
SAY: Each row is one whole run. A run counts only if all three marks are ticks. Count them with me.
DO: Let them count the rows with three ticks, then click to reveal.
ASK: Who said 9? What did you count? (One step, not the whole run.)
WATCH FOR "nine in ten, three times, is still nine in ten": "Count whole runs. A slip anywhere ruins the run."
TEACHER-ONLY: TEACHING PICTURE, not a real AI result. The 10 rows are invented to match "about 7 in 10". The real counts come from the simulation the student runs (plain Python). The maths behind it (0.9 x 0.9 x 0.9) is the stretch, not here.`);

// 9 · slips add up (bars)
const bar = (label, tenths, col) => `<div style="display:flex;flex-direction:row;gap:28px;align-items:center"><p style="font-size:44px;font-weight:600;color:${C.ink};width:300px">${label}</p><div style="height:36px;width:${tenths * 90}px;background:${col};border-radius:18px"></div><p style="font-size:44px;font-weight:700;color:${col}">about ${tenths}</p></div>`;
add("add-up", { bg: C.bgB, gap: 32 }, `
${h2("Slips add up")}
<div style="display:flex;flex-direction:column;gap:36px;flex:1;justify-content:center">
${p("Whole runs right, out of 10", { size: 34, weight: 700, color: C.muted })}
${bar("1 step", 9, C.accent)}
${bar("3 steps", 7, C.accent)}
${bar("5 steps", 6, C.accent)}
</div>
${p("More steps, more places to slip.", { size: 46, color: C.ink, weight: 600 })}
${p("A teaching picture with pretend numbers: each step is right 9 times in 10.", { size: 28, color: C.muted })}
`, `KEY: Each step can slip, and the slips add up: a chain of good steps is less reliable than any one of them.
SAY: One step: about 9 whole runs in 10. Three steps: about 7. Five steps: about 6. The steps did not get worse. There are just more of them.
ASK: Does more steps make it smarter? (No. More places to slip.)
WATCH FOR "more steps make it smarter": "More steps make more places to slip."
TEACHER-ONLY: TEACHING PICTURE with the teaching number 9 in 10. Not measured. The bars come from counting, not from a claim about the real AI. Put real measured counts in during the examples pass if they exist.`);

// 10 · check: say it true or false
add("check-ideas", { bg: C.bgA, gap: 36 }, `
${eyebrow("Your turn · say it aloud: true or false")}
${h2("Is it true?")}
${logRow("Each step works, so the whole chain works.", "✗ false", C.bad, 1, 440)}
${logRow("More steps make it smarter.", "✗ false", C.bad, 2, 590)}
${logRow("A slip early can look fine at the end.", "✓ true", C.good, 3, 740)}
`, `KEY: The three wrong ideas, said aloud: steps that each work do not make a chain that always works; more steps are not smarter; an early slip can hide.
DO: One line at a time. Students say true or false aloud, then click to reveal.
LINE 1: false. Each step's small chance of slipping adds up.
LINE 2: false. More steps, more places to slip.
LINE 3: true. A slip early can look fine at the end, so check along the way.
WATCH FOR line 3 "if the last answer looks fine, every step was fine": "A wrong plan can still give neat questions. Look along the way."
SHOWS IT BY (outline): runs the chain 10 times and counts the whole runs that came out right. Says: "Each step can slip, and the slips add up."`);

// 11 · check between steps
add("between", { bg: C.bgB, gap: 48 }, `
${h2("A check between steps")}
<div style="display:flex;flex-direction:row;align-items:center;justify-content:center;gap:20px">
${node("📝", "plan")}
${arrow(100)}
${node("✅", "check")}
${arrow(100)}
${node("✍️", "write")}
${arrow(100)}
${node("✅", "check")}
</div>
<div style="display:flex;flex-direction:row;gap:64px;align-items:center;flex:1">
${code([`plan = ${k("await")} ai.${f("ask")}(${s('"Plan 5 topics."')})`, `${k("if")} ${k("not")} ${f("plan_ok")}(plan):   ${cm("# check")}`, `    plan = ${k("await")} ai.${f("ask")}(${s('"Plan 5 topics."')})`], { size: 34 })}
${p("Catch a slip before it spreads.", { size: 42, color: C.ink, weight: 600, extra: "max-width:480px" })}
</div>
${p("A teaching picture, not a real run.", { size: 28, color: C.muted })}
`, `KEY: A check between steps (or one retry) catches a slip before it spreads to the next step.
SAY: After each step, ask: is this good enough to feed the next one? If not, fix it or try once more. Then the next step starts from something good.
ASK: Where would a check go in our chain? (After plan, and after write.) Why not only at the end? (By then a bad plan has already made bad questions.)
STRETCH: could the check itself slip? (Yes. A check is code, so you can make it exact.)
TEACHER-ONLY: plan_ok is a made-up name for the child's own check, like the shape check from Lesson 3. It is a check in code, not a prompt rule.`);

// 12 · check raises the count (placeholders)
add("check-raises", { bg: C.bgA, pad: "112px 128px 160px", gap: 28 }, `
${h2("A check raises the count")}
<div style="display:flex;flex-direction:row;gap:96px;flex:1;align-items:center">
<div style="display:flex;flex-direction:column;gap:20px;align-items:flex-start">
${p("No check between steps", { size: 44, weight: 700, color: C.ink })}
${placeholder("whole runs right out of 10", { w: 720, h: 190, size: 30 })}
</div>
<div style="display:flex;flex-direction:column;gap:20px;align-items:flex-start">
${p("A check between steps", { size: 44, weight: 700, color: C.ink })}
${placeholder("whole runs right out of 10", { w: 720, h: 190, size: 30 })}
</div>
</div>
${p("Same chain, same 10 runs. Count both.", { size: 42, color: C.ink, weight: 600 })}
${footer("the real counts from the simulation the student runs, without and with a check, and the honest wording of what they show.")}
`, `KEY: Run the same chain without and with a check, and count whole runs for each. The check raises the count.
SAY: Last slide was a picture. Now we count real runs from the simulation. First without a check, then with one.
ASK: What did the check change? (More whole runs came out right.) Is it perfect now? (No.)
PLACEHOLDER: the examples pass supplies real numbers from the simulation (plain Python). Do not use the pretend 7 or 9. If the counts are small, say "ten runs is a small sample".
TEACHER-ONLY: the chain itself can run live from ai.ask calls; the 10-run count is a simulation, plain Python.
SHOWS IT BY (outline): shows a check between steps raising the count.`);

// 13 · fewer steps
add("fewer", { bg: C.bgB, gap: 44 }, `
${h2("Fewer steps is a choice too")}
<div style="display:flex;flex-direction:column;gap:48px;flex:1;justify-content:center">
${p("Each step you add is one more place to slip.", { size: 52, color: C.ink, weight: 600 })}
${p("Ask of every step: is it worth it?", { size: 48 })}
${p("A shorter chain is not lazy. It can be more reliable.", { size: 48 })}
</div>
`, `KEY: Fewer steps is also a choice for reliability, not only for speed.
SAY: When you add a step, you add a place to slip. Sometimes two steps do the job of three. Choose on purpose.
ASK: Which step in our chain could we drop? (Discuss. Any answer is fine if the reason is given.)
WATCH FOR "more steps is always better": "Each step must earn its place."
STRETCH (outline): decide whether to add a step or a check, with numbers.`);

// 14 · stretch: multiply
add("stretch", { bg: C.bgA, gap: 36 }, `
${eyebrow("Stretch · Grade 8 or a strong student")}
${h2("Why about 7? Multiply the chances.")}
<div style="display:flex;flex-direction:column;gap:40px;flex:1;justify-content:center">
${code([`0.9 × 0.9 × 0.9 ≈ 0.73`], { size: 72 })}
${p("About 73 whole runs in 100, so about 7 in 10.", { size: 46, color: C.ink, weight: 600 })}
${p("9 in 10 per step is a teaching number until we measure it.", { size: 40 })}
</div>
`, `KEY: STRETCH only. Count first; multiplying explains why the count came out near 7.
SAY: Each step is right with chance 0.9. All three right: multiply. 0.9 times 0.9 times 0.9 is about 0.73.
ASK: What would five steps give? (0.9 to the power 5 is about 0.59, about 6 in 10.)
TEACHER-ONLY: skip if short on time. Counting whole runs is the core; multiplying is the stretch (outline, row 7). 9 in 10 per step is a teaching number, not a measured rate.`);

// 15 · check: where to look
add("check-look", { bg: C.bgB, gap: 36 }, `
${eyebrow("Check · hold up 1, 2 or 3 fingers")}
${h2("The finished quiz is bad. Where do you look?")}
<div style="display:flex;flex-direction:column;gap:36px;flex:1;justify-content:center">
${opt("1", "Only at the last step.")}
${opt("2", "At each step's answer, from the first.")}
${opt("3", "Ask the AI if it is sure.")}
</div>
<p data-build-in="pop 1" style="position:absolute;left:128px;bottom:88px;font-size:40px;font-weight:700;color:${C.good}">✓ 2. A slip early can hide until the end.</p>
`, `KEY: Look along the whole chain, from the first step, because an early slip can look fine at the end.
DO: Fingers on "3, 2, 1", then reveal.
ANSWER: 2.
WATCH FOR 1: "The last step may only be passing on a bad plan." WATCH FOR 3: "It can say yes and still be wrong (Lesson 1). Check the answers yourself."`);

// 16 · what we learned
add("learned", { bg: C.bgA, gap: 40 }, `
${h2("What we learned")}
<div style="display:flex;flex-direction:column;gap:40px;flex:1;justify-content:center">
${quote("Each step's answer feeds the next one.")}
${quote("Each step can slip, so a whole run fails more often than one step.")}
${quote("A check between steps catches a slip early.")}
</div>
`, `KEY: Students can say these three lines in their own words.
DO: Ask three students, one line each. They say it first, then you point at the line.
SHOWS IT BY (outline): builds a chain that turns a plan into several questions and checks each one; runs or simulates it 10 times, counts whole runs, then shows a check raising the count. Says: "Each step can slip, and the slips add up. A check between steps catches them."
STRETCH: work out the chance by multiplying, and decide whether to add a step or a check, with numbers.
HELP TAKEN AWAY LATER: the plan step and the simulation are given; the child writes the write and check steps and changes the simulation.`);

// 17 · next
add("next", { bg: C.bgB, gap: 36 }, `
${eyebrow("Next time · Lesson 8")}
${h2("What must it never do on its own?")}
${p("Next Quiz Master gains a safe list, and a person's OK.", { size: 44 })}
<div style="flex:1"></div>
${pathStrip(8)}
`, `KEY: Bridge to Lesson 8: the chain can now make a whole quiz. What may it do alone, and what needs a person's OK?
SAY: Today Quiz Master got a chain that makes five questions and checks between steps. Next time we decide what it may do alone.
TEACHER-ONLY: keep today's chain. Lesson 8 starts from it.`);

writeDeck(here, "Can It Do a Bigger Job in Steps?", S, {
  s1: { description: "Opening: what we will learn, and what we carry in.", start: "cover" },
  s2: { description: "A chain: each step's answer feeds the next.", start: "chain-is" },
  s3: { description: "Each step can slip, and slips add up.", start: "predict" },
  s4: { description: "A check between steps catches a slip early.", start: "between" },
  s5: { description: "Fewer steps is a choice, and the stretch.", start: "fewer" },
  s6: { description: "What we learned, and what comes next.", start: "learned" },
});
