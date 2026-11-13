// Lesson 4 learning deck: "What does the prompt change?" (Your Prompt Is the Recipe).
// Contract: ../../QUIZ-MASTER-M7-CORE-LEARNING.md, Lesson 4. Learning only: no story, no activities.
//   node lesson-04/build.mjs && node build-viewer.mjs lesson-04 && node shoot.mjs lesson-04
import { dirname } from "node:path";
import { fileURLToPath } from "node:url";
import { slide, eyebrow, h1, h2, p, code, k, s, f, cm, placeholder, footer, arrow, pathStrip, writeDeck, C, FONT } from "../lib.mjs";

const here = dirname(fileURLToPath(import.meta.url));
const S = [];
const add = (id, opts, inner, notes) => S.push({ id, html: slide(id, opts, inner, notes) });

const opt = (letter, t) => `<div style="display:flex;flex-direction:row;gap:32px;align-items:baseline"><p style="font-family:${FONT.head};font-size:52px;font-weight:700;color:${C.accent};width:56px">${letter}</p>${p(t, { size: 48, color: C.ink, weight: 600 })}</div>`;
const quote = (t) => p(`💬 ${t}`, { size: 46, color: C.ink, weight: 600 });
const reveal = (n, t, col = C.good) => `<p data-build-in="pop ${n}" style="position:absolute;left:128px;bottom:88px;width:1664px;font-size:40px;font-weight:700;color:${col}">${t}</p>`;
const line = (label, t, w = 230) => `<div style="display:flex;flex-direction:row;gap:40px;align-items:baseline"><p style="font-size:36px;font-weight:700;color:${C.muted};width:${w}px">${label}</p>${p(t, { size: 48, color: C.ink, weight: 600 })}</div>`;

// 1 · cover
add("cover", { bg: C.bgB, gap: 28 }, `
<div style="flex:1"></div>
${eyebrow("Module 7 · Build an AI Agent · Lesson 4 of 10")}
${h1("What does the prompt change?", 120)}
${p("Today Quiz Master gains its prompt recipe, built one prompt rule at a time.", { size: 46 })}
<div style="flex:1"></div>
${p("The ten pieces of Quiz Master", { size: 30, weight: 700, color: C.muted })}
${pathStrip(4, { size: 30 })}
`, `KEY: Today the students treat the prompt as part of the program and learn to change it one prompt rule at a time.
SAY: Until now the prompt was one line. Today it becomes the recipe for every question Quiz Master makes. A recipe changes what you get, and we need a way to find out which part changed it.
SAY: The row at the bottom is the whole module. Today is piece 4: the prompt recipe.
TEACHER-ONLY: live today with ai.ask (outline, "Live or recorded today"). The person is the real person from Lesson 2.`);

// 2 · today
add("today", { bg: C.bgA, gap: 48 }, `
${h2("Today we will learn")}
<div style="display:flex;flex-direction:column;gap:36px;flex:1;justify-content:center">
${[["1", "The prompt is the recipe. Vague in, vague out."], ["2", "Change one prompt rule at a time. Then compare."], ["3", "One run proves little. Look at more than one."], ["4", "A prompt rule is a request. It is not a guarantee."], ["5", "Another reader finds gaps you can't see."]].map(([n, t]) => `<div style="display:flex;flex-direction:row;gap:40px;align-items:baseline"><p style="font-family:${FONT.head};font-size:60px;font-weight:700;color:${C.accent};width:60px">${n}</p>${p(t, { size: 50, color: C.ink, weight: 600 })}</div>`).join("\n")}
</div>
`, `KEY: Five things: the recipe, one rule at a time, more than one run, a rule is a request, a second reader.
SAY: Read the five lines with them. Don't explain yet.
TEACHER-ONLY: these are the lesson's key understandings 1-6 in student words (understanding 2, each prompt rule can change every reply, is taught with line 1 and the new word).`);

// 3 · bridge from Lessons 1-3
add("bridge", { bg: C.bgB, gap: 36 }, `
${eyebrow("You bring this from Lessons 1 to 3")}
${h2("What Quiz Master has so far")}
<div style="display:flex;flex-direction:column;gap:32px;flex:1;justify-content:center">
${line("Lesson 1", "Replies can differ. Wrong ones raise no error.")}
${line("Lesson 2", "The needs file says what the person needs.")}
${line("Lesson 3", "The shape, checked by code, before it is used.")}
</div>
${p("Today the prompt carries the needs. One prompt rule at a time.", { size: 46, color: C.accent, weight: 700 })}
`, `KEY: Carry in: replies vary (L1), the needs file (L2), the shape (L3). Today a need becomes a prompt rule in the prompt.
ASK: Why can't we judge a prompt from one run? (Last time the reply changed on the same prompt.) What does your person need that the prompt should say? (Answers come from their needs file.)
SAY: A need in the needs file does nothing until something uses it. Today we put needs into the prompt as prompt rules.
WATCH FOR students who missed earlier lessons: "A prompt is what the code sends to the AI. The needs file says what the person wants. The shape is the exact form of the reply."`);

// 4 · the recipe
add("recipe", { bg: C.bgA, pad: "112px 128px 160px", gap: 28 }, `
${h2("The prompt is the recipe")}
<div style="display:flex;flex-direction:row;gap:72px;flex:1;align-items:flex-start;padding-top:40px">
<div style="display:flex;flex-direction:column;gap:20px;width:790px">
<p style="font-size:44px;font-weight:700;color:${C.bad}">✗ Vague in</p>
${p(`"Write a quiz question."`, { size: 44, color: C.ink, weight: 600 })}
${placeholder("a real reply to the vague prompt", { w: 790, h: 200, size: 30 })}
</div>
<div style="display:flex;flex-direction:column;gap:20px;width:790px">
<p style="font-size:44px;font-weight:700;color:${C.good}">✓ Specific in</p>
${p(`"Write one multiple-choice question about [topic]."`, { size: 44, color: C.ink, weight: 600 })}
${placeholder("a real reply to the specific prompt", { w: 790, h: 200, size: 30 })}
</div>
</div>
${p("Vague in, vague out. The prompt is part of your program.", { size: 44, color: C.accent, weight: 700 })}
${footer("two real replies, one to a vague prompt and one to a specific prompt on the same topic.")}
`, `KEY: The prompt is the recipe. A vague prompt gets a vague reply; a specific one gets something closer to what you need.
SAY: You write the prompt, so the prompt is part of your program, like any other line of code.
ASK: What is missing from the vague prompt? (The topic, how many options, the kind of question.)
WATCH FOR "the AI will work it out": "It can't see what's in your head. It only has your words."
PLACEHOLDER: the examples pass picks a topic and proves two real replies on the live staging route. Replies vary (Lesson 1), so choose a pair where the difference is clear across more than one run.
TEACHER-ONLY: [topic] stays generic here. The chapter and topic are chosen in the examples pass.`);

// 5 · prompt rule (new word)
add("prompt-rule", { bg: C.bgB, gap: 32 }, `
${h2("A prompt rule is one instruction in the prompt")}
<div style="display:flex;flex-direction:row;gap:80px;align-items:center;flex:1">
<div style="display:flex;flex-direction:column;gap:18px">
${p("Write one question about [topic].", { size: 44, color: C.ink, weight: 600 })}
${p(`<b style="color:${C.accent}">Prompt rule 1</b>  Give four options.`, { size: 44 })}
${p(`<b style="color:${C.accent}">Prompt rule 2</b>  Use one sentence.`, { size: 44 })}
${p(`<b style="color:${C.accent}">Prompt rule 3</b>  Don't give the answer away.`, { size: 44 })}
</div>
</div>
${p("Each prompt rule can change every reply.", { size: 44, color: C.ink, weight: 600 })}
<p style="position:absolute;left:128px;bottom:56px;font-size:24px;color:${C.muted}">A teaching picture, not a real AI result.</p>
`, `KEY: New word: prompt rule. It is one instruction inside the prompt, and each one can change every reply.
SAY: The first line is the job. Each line after it is one prompt rule: one small instruction. You can add them, remove them, or change them.
ASK: Which prompt rule would your person care about most? (From their needs file in Lesson 2.)
WATCH FOR "rule" used for the needs file: "The needs file holds what the person needs. A prompt rule is one instruction inside the prompt. Different things."
TEACHER-ONLY: the three prompt rules shown are examples of how a prompt rule looks, not proven AI behaviour. The prompt rules to try come from each student's own needs file (Lesson 2); the activity offers a menu and then takes it away for the last run.`);

// 6 · specific beats long
add("specific", { bg: C.bgA, gap: 36 }, `
${h2("Specific beats long")}
<div style="display:flex;flex-direction:column;gap:56px;flex:1;justify-content:center">
<div style="display:flex;flex-direction:column;gap:14px">
<p style="font-size:44px;font-weight:700;color:${C.bad}">✗ Long and vague</p>
${p(`"Please write a really good, interesting, great quiz question that is nice and not too hard but not too easy."`, { size: 42 })}
</div>
<div style="display:flex;flex-direction:column;gap:14px">
<p style="font-size:44px;font-weight:700;color:${C.good}">✓ Short and specific</p>
${p(`"Write one question about [topic]. Give four options."`, { size: 42, color: C.ink, weight: 600 })}
</div>
</div>
${p("Every word should be an instruction the AI can follow.", { size: 44, color: C.accent, weight: 700 })}
<p style="position:absolute;left:128px;bottom:56px;font-size:24px;color:${C.muted}">A teaching picture, not a real AI result.</p>
`, `KEY: A longer prompt is not a better prompt. Specific prompt rules beat extra words.
SAY: "Really good" and "nice" are not instructions. The AI can't tell what you mean by them. "Four options" is an instruction it can follow or not follow.
ASK: Which words in the long prompt could you turn into a real prompt rule? ("Not too hard" could become "for a 12-year-old".)
WATCH FOR "a longer prompt is a better prompt": "Specific beats long."
TEACHER-ONLY: the two prompts are a teaching contrast, not AI results. We don't claim how the AI replies to either here.`);

// 7 · accent statement
add("one-at-a-time", { bg: C.accent, gap: 56, extra: "justify-content:center" }, `
<h2 style="font-family:${FONT.head};font-size:88px;font-weight:600;line-height:1.1;color:#FBF8F2">Change one prompt rule at a time.</h2>
<div style="display:flex;flex-direction:column;gap:36px">
<p style="font-size:56px;font-weight:600;line-height:1.3;color:#FBF8F2">Run it. Compare. Then change the next.</p>
</div>
`, `KEY: Change one prompt rule at a time, then compare. That is how you know which prompt rule did what.
SAY: If you change one thing, any difference came from that one thing. That is the whole method.
ASK: What would you tell a friend who changes five things at once? (You won't know which one helped.)`);

// 8 · why one at a time
const col = (title, mark, colr, lines) => `<div style="display:flex;flex-direction:column;gap:20px;width:790px"><p style="font-family:${FONT.head};font-size:48px;font-weight:600;color:${C.ink}">${title}</p><p style="font-size:52px;font-weight:700;color:${colr}">${mark}</p>${lines.map((l) => p(l, { size: 42, color: C.body })).join("")}</div>`;
add("why-one", { bg: C.bgB, gap: 36 }, `
${h2("Why one at a time?")}
<div style="display:flex;flex-direction:row;gap:80px;flex:1;align-items:flex-start;padding-top:60px">
${col("Change two", "✗", C.bad, ["Run 1: the first prompt.", "Run 2: add prompt rule A and prompt rule B.", "It got better. Which one helped?"])}
${col("Change one", "✓", C.good, ["Run 1: the first prompt.", "Run 2: add prompt rule A.", "Run 3: add prompt rule B.", "Now you can tell."])}
</div>
${p("Two changes at once, and you can't tell which one did it.", { size: 42 })}
<p style="position:absolute;left:128px;bottom:56px;font-size:24px;color:${C.muted}">A teaching picture, not a real AI result.</p>
`, `KEY: Changing two things at once hides which one made the difference. Changing one makes the cause visible.
SAY: Left: you changed two prompt rules and got a better reply. Which rule helped? You can't know. Right: one change per run, so each difference has one cause.
ASK: In the left column, what would you have to do now to find out? (Go back and try one rule at a time.)
WATCH FOR "change everything, see if it's better": "Then you don't know what helped. One rule at a time."
TEACHER-ONLY: this is a teaching picture about method, not an AI result.`);

// 9 · predict
add("predict", { bg: C.bgA, gap: 32 }, `
${eyebrow("Predict first · write it down")}
${h2("You add one prompt rule. Will every reply follow it?")}
<div style="display:flex;flex-direction:row;gap:96px;align-items:center;flex:1">
<div style="display:flex;flex-direction:column;gap:18px">
${p("Write one question about [topic].", { size: 44, color: C.ink, weight: 600 })}
${p(`<b style="color:${C.accent}">Prompt rule 1</b>  Give four options.`, { size: 44 })}
${p("Run it five times.", { size: 44, color: C.muted })}
</div>
<div style="display:flex;flex-direction:column;gap:28px">
${p("A  All five", { size: 46, color: C.ink, weight: 600 })}
${p("B  Not all five", { size: 46, color: C.ink, weight: 600 })}
</div>
</div>
`, `KEY: Everyone commits to a prediction before any reply is shown. A prediction is never marked.
DO: Read the prompt together. Everyone writes "all five" or "not all five", or shows A or B on the call.
ASK one student: why? Typical "all five": "I told it clearly." Typical "not all five": "It changed every time in Lesson 1." Both are fair. Don't correct yet.
TEACHER-ONLY: do NOT say the answer before the run. How often a prompt rule is broken is not yet measured, so never state a rate.`);

// 10 · runs
add("runs", { bg: C.bgB, pad: "112px 128px 160px", gap: 28 }, `
${h2("Runs of one prompt rule")}
<div style="display:flex;flex-direction:column;gap:14px;flex:1;justify-content:center">
${[1, 2, 3].map((n) => `<div style="display:flex;flex-direction:row;gap:32px;align-items:center"><p style="font-family:${FONT.mono};font-size:44px;font-weight:600;color:${C.muted};width:60px">${n}</p>${placeholder(`run ${n}: a real reply with the prompt rule`, { w: 1500, h: 120, size: 30 })}</div>`).join("\n")}
</div>
${p("One run proves little. Look at more than one.", { size: 44, color: C.ink, weight: 600 })}
${footer("real replies to one prompt with one prompt rule, run several times, showing whether the prompt rule is followed every time.")}
`, `KEY: One run proves little because replies vary. Look at several runs before deciding a prompt rule worked.
SAY: Compare your prediction. Count how many replies followed the prompt rule.
ASK: If the first run followed it, what could you say? (It followed it once. We don't know about the others.)
WATCH FOR "it followed the rule once, so it always will": "Replies vary. Check more than one run."
PLACEHOLDER: the examples pass proves on the live staging route how often the chosen prompt rule is followed, and picks real runs. If it is followed every time in a live run, say so honestly and show a labelled example of a broken one.
TEACHER-ONLY: never claim a rate until it is measured.`);

// 11 · check: runs
add("check-runs", { bg: C.bgA, gap: 36 }, `
${eyebrow("Check · hold up 1, 2 or 3 fingers")}
${h2("Your new prompt rule worked in the first run. What can you say?")}
<div style="display:flex;flex-direction:column;gap:36px;flex:1;justify-content:center">
${opt("1", "It works every time now.")}
${opt("2", "It worked once. I need more runs.")}
${opt("3", "It will never break that prompt rule.")}
</div>
${reveal(1, "✓ 2. Replies vary, so one run is only a start.")}
`, `KEY: One run proves little. Run it more than once before deciding.
DO: Fingers on "3, 2, 1", then reveal.
ANSWER: 2.
WATCH FOR 1: "It followed it once. Replies vary." WATCH FOR 3 (never): "A prompt rule is a request. 'Never' is only a hope."
SHOWS IT BY (outline): improves the prompt one prompt rule per run, and says which rule caused which change.`);

// 12 · request, not guarantee
add("request", { bg: C.bgB, gap: 36 }, `
${h2("A prompt rule is a request")}
<div style="display:flex;flex-direction:column;gap:52px;flex:1;justify-content:center">
${line("The AI", "usually follows it. Sometimes it doesn't.", 230)}
${line("The word never", "doesn't make it never.", 230)}
${line("What stops it", "only a check in code (Lessons 8 and 9).", 230)}
</div>
${p("Ask in the prompt. Don't depend on it.", { size: 46, color: C.accent, weight: 700 })}
`, `KEY: A prompt rule is a request, not a guarantee. The AI usually follows it, not always. Only a check in code can force it.
SAY: Writing "never" in the prompt feels strong. It isn't. The AI reads it as one more instruction. Later we put a check in code behind the prompt rules that matter.
ASK: If a prompt rule matters a lot, what could you add besides the prompt? (A check in code. We build that later.)
WATCH FOR "if I write 'never', it never will": "A prompt rule is a request. Only code can enforce."
TEACHER-ONLY: Lessons 8 and 9 build the check in code and show a prompt rule getting broken on purpose. Don't promise a break today; the real rate is still to be measured.`);

// 13 · another reader
add("reader", { bg: C.bgA, pad: "112px 128px 160px", gap: 32 }, `
${h2("Another reader finds gaps you can't see")}
<div style="display:flex;flex-direction:row;gap:72px;flex:1;align-items:center">
<div style="display:flex;flex-direction:column;gap:24px;width:620px">
<p style="font-size:38px;font-weight:700;color:${C.muted}">You read your prompt</p>
${p("It is clear to me.", { size: 46, color: C.ink, weight: 600 })}
</div>
<div style="display:flex;flex-direction:column;gap:24px">
<p style="font-size:38px;font-weight:700;color:${C.muted}">Someone else reads it</p>
${placeholder("a real reviewer's note on a student's prompt", { w: 900, h: 220, size: 32 })}
</div>
</div>
${p("Like a code review: a second pair of eyes.", { size: 44, color: C.ink, weight: 600 })}
${footer("a real note from a reviewer that finds a gap the writer could not see.")}
`, `KEY: A second reader finds gaps you can't see in your own prompt, like a code review.
SAY: You know what you meant. Your reader only knows what you wrote. That gap is what a review finds.
ASK: Have you had your code reviewed before? (Module 2 judged code. This is the same idea for a prompt.)
DO: A classmate, the teacher or a family member reads the prompt and says what is unclear.
WATCH FOR "my prompt is clear, I wrote it": "It is clear to you. A reader finds what is missing."
PLACEHOLDER: the examples pass writes a realistic reviewer note about a real student prompt.
SHOWS IT BY (outline): acts on a reviewer's note.`);

// 14 · check: review
add("check-review", { bg: C.bgB, gap: 36 }, `
${eyebrow("Check · hold up 1, 2 or 3 fingers")}
${h2("Why ask someone else to read your prompt?")}
<div style="display:flex;flex-direction:column;gap:36px;flex:1;justify-content:center">
${opt("1", "Because my own prompt is always fine.")}
${opt("2", "Words clear to me may be unclear to them.")}
${opt("3", "So the prompt gets longer.")}
</div>
${reveal(1, "✓ 2. You know what you meant. They only see what you wrote.")}
`, `KEY: Another reader sees what the page says, not what you meant.
DO: Fingers on "3, 2, 1", then reveal.
ANSWER: 2.
WATCH FOR 1: "You know what you meant. A reader finds what's missing." WATCH FOR 3: "Longer isn't better. A reader helps you make it clearer, not longer."`);

// 15 · check: never
add("check-never", { bg: C.bgA, gap: 36 }, `
${eyebrow("Check · hold up 1, 2 or 3 fingers")}
${h2("A prompt rule says never. One run broke it. What does that show?")}
<div style="display:flex;flex-direction:column;gap:36px;flex:1;justify-content:center">
${opt("1", "The AI is broken.")}
${opt("2", "The AI usually follows it, but not always.")}
${opt("3", "The prompt rule needs a stronger word.")}
</div>
${reveal(1, "✓ 2. A stronger word is still only a request. Code can enforce it.")}
`, `KEY: A prompt rule that is broken once is not a surprise. It is a request, not a guarantee.
DO: Fingers on "3, 2, 1", then reveal.
ANSWER: 2.
WATCH FOR 1 (broken): "Nothing failed. The AI chose not to follow the prompt rule this time." WATCH FOR 3 (stronger word): "Capital letters and 'never' are still a request. Only code enforces it."
STRETCH (Grade 8 or a strong student): name one prompt rule that you can't check by reading a single reply. (For example, "use a different topic each time" needs several replies to check.)
SHOWS IT BY (outline): "I changed one rule at a time, so I know what each one did. The AI can still ignore a rule."`);

// 16 · what we learned
add("learned", { bg: C.bgB, gap: 40 }, `
${h2("What we learned")}
<div style="display:flex;flex-direction:column;gap:40px;flex:1;justify-content:center">
${quote("I changed one prompt rule at a time, so I know what each one did.")}
${quote("One good run doesn't prove a prompt rule works. It varies.")}
${quote("The prompt asks. It can't force.")}
</div>
`, `KEY: Students can say these three lines in their own words.
DO: Ask three students, one line each. They say it, then you point at the line.
SHOWS IT BY (outline): improves their prompt one prompt rule per run and says which rule caused which change; acts on a reviewer's note. Says: "I changed one rule at a time, so I know what each one did. The AI can still ignore a rule."
STRETCH (Grade 8 or a strong student): name one prompt rule that can't be checked by reading a single answer.
HELP TAKEN AWAY LATER: today a menu of prompt-rule ideas is offered, then taken away for the last run. Lesson 8 and 9 add a check in code behind the prompt rules that matter.`);

// 17 · next
add("next", { bg: C.bgA, gap: 36 }, `
${eyebrow("Next time · Lesson 5")}
${h2("How does it use my source?")}
${p("Next Quiz Master gains a tool that reads your chapter notes.", { size: 44 })}
<div style="flex:1"></div>
${pathStrip(5)}
`, `KEY: Bridge to Lesson 5: a prompt can't give the AI facts from your book. A tool can.
SAY: Today Quiz Master got its prompt recipe. Next time the AI gets a way to ask for your chapter notes, so the questions come from the book, not from guesses.
DO (before next class): have your chapter notes ready, the book your person's quiz is about.
TEACHER-ONLY: Lesson 5 is a recording today (outline, "Live or recorded today"); say "a run", not "live", when you preview it.`);

writeDeck(here, "What Does the Prompt Change?", S, {
  s1: { description: "Opening, and the bridge from Lessons 1 to 3.", start: "cover" },
  s2: { description: "The prompt is the recipe, made of prompt rules.", start: "recipe" },
  s3: { description: "Change one prompt rule at a time, and look at more than one run.", start: "one-at-a-time" },
  s4: { description: "A prompt rule is a request, not a guarantee.", start: "request" },
  s5: { description: "Another reader finds gaps you can't see.", start: "reader" },
  s6: { description: "What we learned, and what comes next.", start: "learned" },
});
