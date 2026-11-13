// Lesson 8 learning deck: "What must it never do on its own?" (Rules It Can't Break).
// Contract: ../../QUIZ-MASTER-M7-CORE-LEARNING.md, Lesson 8. Learning only: no story, no activities.
//   node lesson-08/build.mjs && node build-viewer.mjs lesson-08 && node shoot.mjs lesson-08
import { dirname } from "node:path";
import { fileURLToPath } from "node:url";
import { slide, eyebrow, h1, h2, p, code, k, s, f, placeholder, footer, arrow, pathStrip, writeDeck, C, FONT } from "../lib.mjs";

const here = dirname(fileURLToPath(import.meta.url));
const S = [];
const add = (id, opts, inner, notes) => S.push({ id, html: slide(id, opts, inner, notes) });

const node = (emoji, label, sub = "") => `<div style="display:flex;flex-direction:column;align-items:center;gap:10px;width:360px">
<p style="font-size:96px;line-height:1">${emoji}</p>
<p style="font-family:${FONT.head};font-size:44px;font-weight:600;color:${C.ink};text-align:center">${label}</p>
${sub ? `<p style="font-size:30px;color:${C.muted};text-align:center">${sub}</p>` : ""}
</div>`;
const opt = (n, t) => `<div style="display:flex;flex-direction:row;gap:32px;align-items:baseline"><p style="font-family:${FONT.head};font-size:52px;font-weight:700;color:${C.accent};width:56px">${n}</p>${p(t, { size: 48, color: C.ink, weight: 600 })}</div>`;
const quote = (t) => p(`💬 ${t}`, { size: 46, color: C.ink, weight: 600 });
const line = (label, col, text, lw = 360) => `<div style="display:flex;flex-direction:row;gap:40px;align-items:baseline"><p style="font-family:${FONT.head};font-size:46px;font-weight:700;color:${col};width:${lw}px;flex:none">${label}</p>${p(text, { size: 46, color: C.ink, weight: 600 })}</div>`;
const row = (t, ans, col, n, top) => `<p style="position:absolute;left:128px;top:${top}px;width:1000px;font-size:44px;font-weight:600;color:${C.ink}">${t}</p>
<p data-build-in="pop ${n}" style="position:absolute;left:1180px;top:${top}px;width:620px;font-size:42px;font-weight:700;color:${col}">${ans}</p>`;

// 1 · cover
add("cover", { bg: C.bgB, gap: 28 }, `
<div style="flex:1"></div>
${eyebrow("Module 7 · Build an AI Agent · Lesson 8 of 10")}
${h1("What must it never do on its own?", 112)}
${p("Today Quiz Master gains the safe list and a person's OK.", { size: 46 })}
<div style="flex:1"></div>
${p("The ten pieces of Quiz Master", { size: 30, weight: 700, color: C.muted })}
${pathStrip(8, { size: 30 })}
`, `KEY: Today Quiz Master learns what it may do alone, and what must wait for a person to say yes.
SAY: Seven pieces are built. Quiz Master can read, ask, check and chain. Today we decide what it is allowed to DO. Piece 8: the safe list.
TEACHER-ONLY: learning-only deck. The story, the real person and the activities come in later passes. Tool actions are RECORDED today, not live: say "in this run", never "watch it really post".`);

// 2 · today
add("today", { bg: C.bgA, gap: 48 }, `
${h2("Today we will learn")}
<div style="display:flex;flex-direction:column;gap:40px;flex:1;justify-content:center">
${[["1", "How to decide: alone, or after a person's OK."], ["2", "Why only a check in code can stop it."], ["3", "How the safe list and the needs file set the limits."]].map(([n, t]) => `<div style="display:flex;flex-direction:row;gap:40px;align-items:baseline"><p style="font-family:${FONT.head};font-size:64px;font-weight:700;color:${C.accent};width:60px;flex:none">${n}</p>${p(t, { size: 52, color: C.ink, weight: 600 })}</div>`).join("\n")}
</div>
`, `KEY: Three things: decide alone or OK, code enforces, the safe list plus the needs file set the limits.
SAY: Read the three lines. Don't explain yet.
TEACHER-ONLY: key understandings 1-2 are line 1; 3 is line 2; 4-6 are line 3 and the closing statement. "A person's OK" is plain words, not a new term. The one new word today is "safe list".`);

// 3 · remember
add("remember", { bg: C.bgB, gap: 36 }, `
${eyebrow("You carry in")}
${h2("Three things you already know")}
<div style="display:flex;flex-direction:column;gap:40px;flex:1;justify-content:center">
${line("Lesson 2", C.accent, "You wrote what it will not do.", 260)}
${line("Lesson 4", C.accent, "A prompt rule is a request, not a promise.", 260)}
${line("Lesson 6", C.accent, "Your tool can say no to the AI.", 260)}
</div>
${p("Today these three become checks in your code.", { size: 44, color: C.ink, weight: 600 })}
`, `KEY: Today's lesson pulls three earlier ideas together: the won't-do list, prompt rules only ask, tools can refuse.
ASK: In Lesson 4, what did we learn about a prompt rule? (It is a request. The AI usually follows it, not always.) In Lesson 6, who decides if a tool does what the AI asks? (My code. It can refuse.)
SAY: The won't-do list from Lesson 2 has been words so far. Today it turns into code.
WATCH FOR students who skipped a lesson: say "a prompt rule asks; code decides."`);

// 4 · it can act
add("can-act", { bg: C.bgA, gap: 36 }, `
${h2("Quiz Master can now do things")}
<div style="display:flex;flex-direction:row;gap:56px;align-items:center;flex:1;justify-content:center">
${node("📖", "read", "the chapter notes")}
${node("📝", "save", "a draft quiz")}
${node("📣", "send", "a quiz to people")}
</div>
${p("Every one of these is a decision. Who says it may happen?", { size: 44, color: C.ink, weight: 600 })}
${p("a teaching picture, not a real run", { size: 26, color: C.muted })}
`, `KEY: Once a program can act, every action is a decision.
SAY: Until now Quiz Master only made text. A tool lets it act. Each action is a choice: may it do this by itself, or must someone say yes first?
ASK: Which of these three would worry you most if it happened by mistake? (Usually "send": it reaches other people.) Why? (You can't take it back.)
TEACHER-ONLY: TEACHING PICTURE. These three actions are the idea, not the real tool list; the examples pass picks Quiz Master's real actions. Tool actions are RECORDED today, not live. Say "in this run it would send", not "it sends".`);

// 5 · two questions
add("two-questions", { bg: C.bgB, gap: 40 }, `
${h2("Two questions for every action")}
<div style="display:flex;flex-direction:column;gap:64px;flex:1;justify-content:center">
<div style="display:flex;flex-direction:row;gap:48px;align-items:baseline"><p style="font-family:${FONT.head};font-size:72px;font-weight:700;color:${C.accent};width:80px;flex:none">1</p><div>${p("Who does it reach?", { size: 60, color: C.ink, weight: 700 })}${p("Only you, or other people?", { size: 42 })}</div></div>
<div style="display:flex;flex-direction:row;gap:48px;align-items:baseline"><p style="font-family:${FONT.head};font-size:72px;font-weight:700;color:${C.accent};width:80px;flex:none">2</p><div>${p("Can it be undone?", { size: 60, color: C.ink, weight: 700 })}${p("Can you take it back?", { size: 42 })}</div></div>
</div>
`, `KEY: Judge an action by who it reaches and whether it can be undone.
SAY: Two questions. First: who sees or feels this action? Only me, or other people? Second: if it was a mistake, can I undo it?
ASK: You delete a draft only you can see. Who does it reach? (Only me.) Can it be undone? (Yes, make another draft.)
STRETCH: Is there an action that reaches only you but can't be undone? (Deleting your only copy of the chapter notes. Reaching only you is not enough; check both.)`);

// 6 · sort rule
add("sort-rule", { bg: C.bgA, gap: 40 }, `
${h2("The answers sort the action")}
<div style="display:flex;flex-direction:column;gap:56px;flex:1;justify-content:center">
${line("Alone", C.good, "Reaches only me, and I can undo it.", 600)}
${line("Needs a person's OK", C.bad, "Reaches other people, or can't be undone.", 600)}
</div>
${p("Not sure? Treat it as needing an OK.", { size: 44, color: C.ink, weight: 600 })}
`, `KEY: Alone only when it reaches just you AND can be undone. Otherwise a person says yes first.
SAY: Both answers must be safe for it to run alone. One bad answer is enough to hold it.
WATCH FOR "safe means it can't do anything": "Safe means it does the safe things alone, and asks before the rest."
WATCH FOR "the AI decides what's safe": "The person and your code decide. The AI only asks."
HELP TAKEN AWAY (outline): the first sort is done with the teacher; the code is the student's.`);

// 7 · check: sort (say it aloud)
add("check-sort", { bg: C.bgB, gap: 36 }, `
${eyebrow("Your turn · say it: alone, or needs a person's OK")}
${h2("Sort each action")}
${row("Read the chapter notes", "✓ alone", C.good, 1, 440)}
${row("Save a draft only you can open", "✓ alone", C.good, 2, 590)}
${row("Send the quiz to the whole class", "✗ needs a person's OK", C.bad, 3, 740)}
<p style="position:absolute;left:128px;bottom:56px;font-size:26px;color:${C.muted}">a teaching picture: the real actions come later</p>
`, `KEY: Reading and private drafts are safe alone. Reaching people needs a yes.
DO: One line at a time. Students say their answer aloud and give the reason with the two questions. Then click to reveal.
LINE 1: alone. Only me, nothing changes. LINE 2: alone. Only me, and I can undo it. LINE 3: needs OK. It reaches other people and can't be unsent.
WATCH FOR "it's just a quiz, nothing can go wrong": "A wrong question in front of a class can embarrass or mislead someone."
TEACHER-ONLY: TEACHING PICTURE, same three actions as before; real actions come in the examples pass. Recorded today, not live.
SHOWS IT BY (outline): sorts Quiz Master's actions into "alone" and "needs OK", each with a reason.`);

// 8 · asks vs stops
add("asks-vs-stops", { bg: C.bgA, gap: 36 }, `
${h2("A prompt asks. Code decides.")}
<div style="display:flex;flex-direction:row;gap:96px;flex:1;align-items:center">
<div style="display:flex;flex-direction:column;gap:24px;flex:1">
${p("In the prompt", { size: 40, weight: 700, color: C.muted })}
${p(`"Never send the quiz yourself."`, { size: 46, color: C.ink, weight: 600 })}
${p("A request. It usually follows it.", { size: 40, color: C.warn, weight: 700 })}
</div>
<div style="display:flex;flex-direction:column;gap:24px;flex:1">
${p("In your code", { size: 40, weight: 700, color: C.muted })}
${code([`${k("if")} action == ${s('"send"')}:`, `    ${f("hold")}(action)`], { size: 46 })}
${p("A check. It can't be skipped.", { size: 40, color: C.good, weight: 700 })}
</div>
</div>
`, `KEY: A prompt rule only asks. An if in your code stops it.
SAY: Two ways to say "don't send". In the prompt, you ask the AI. In code, your program holds the action no matter what the AI asked for.
ASK: In Lesson 4 we learned a prompt rule is a request. So can a prompt rule ever promise something never happens? (No. Only code can.)
WATCH FOR "I told it not to, so it won't": "Telling is a prompt rule. Only code stops it."
TEACHER-ONLY: hold() is the student's own function in their program, not a platform call; the real tool calls are @ai.tool and ai.run_tool (pythonShim.ts). It only has to show the idea: an if that holds an action. Recorded today.`);

// 9 · prompt rule broken (placeholder)
add("rule-broken", { bg: C.bgB, pad: "112px 128px 160px", gap: 32 }, `
${h2("What if the AI ignores the rule?")}
<div style="display:flex;flex-direction:column;gap:28px;flex:1;justify-content:center;align-items:center">
${placeholder("the prompt rule: a real line that says never do X", { w: 1500, h: 130, size: 32 })}
${placeholder("this run: the AI asked for X anyway", { w: 1500, h: 130, size: 32 })}
</div>
${p("Nothing was wrong with the prompt. A rule can only ask.", { size: 44, color: C.ink, weight: 600 })}
${footer("a real prompt rule and a real run where it was broken. Prove how often on staging first.")}
`, `KEY: A prompt rule can be broken even when it is written clearly.
SAY: Here is the rule we wrote. Here is a run where the AI asked for the action anyway. The rule was fine. A rule is only a request.
ASK: What would have stopped it? (A check in my code that refuses or holds the action.)
PLACEHOLDER: the examples pass supplies a real rule and a real broken run, and proves a break rate on the live staging route before any slide says it happens. Until then a labelled example.
TEACHER-ONLY: do NOT tell students the AI "breaks rules often". The truth section lists "how often a prompt rule is broken" as not yet proven. Tool requests are RECORDED today, not live, so this run is a recording: say "this run".`);

// 10 · check: what stops it
add("check-stops", { bg: C.bgA, gap: 36 }, `
${eyebrow("Check · hold up 1, 2 or 3 fingers")}
${h2("Which one makes sure it never posts?")}
<div style="display:flex;flex-direction:column;gap:36px;flex:1;justify-content:center">
${opt("1", "A line in the prompt, in capital letters.")}
${opt("2", "A line in my program that holds the post.")}
${opt("3", "Writing the prompt rule twice.")}
</div>
<p data-build-in="pop 1" style="position:absolute;left:128px;bottom:88px;font-size:40px;font-weight:700;color:${C.good}">✓ 2. Prompt rules ask. Only code holds it.</p>
`, `KEY: Only code enforces. Capital letters and repeats are still requests.
DO: Read the question. On "3, 2, 1", fingers. Then reveal.
ANSWER: 2.
WATCH FOR 1: "Capital letters are still words the AI may ignore." WATCH FOR 3: "Asking twice is still asking."
STRETCH: Could we do both 1 and 2? (Yes, the prompt rule can lower how often it asks. The check is what makes sure.)`);

// 11 · safe list
add("safe-list", { bg: C.bgB, gap: 36 }, `
${eyebrow("New word")}
${h2("The safe list")}
<div style="display:flex;flex-direction:row;gap:80px;align-items:center;flex:1">
${code([`SAFE_LIST = [${s('"read_notes"')}, ${s('"save_draft"')}]`, `&nbsp;`,`${k("if")} action ${k("not in")} SAFE_LIST:`, `    ${f("hold")}(action)`], { size: 34 })}
${p(`The <b style="color:${C.ink}">safe list</b> names what it may do alone. Anything not on it is held.`, { size: 44, extra: "max-width:540px;flex:none" })}
</div>
`, `KEY: New word: safe list. The actions it may do alone. Everything else is held for a person's OK.
SAY: A short list, written in code. If an action is on it, Quiz Master does it alone. If it is not on the list, it is held. So a new action is held by default, until you decide to put it on the list.
ASK: If the AI invents a new action tomorrow, what happens? (It isn't on the list, so it is held.)
WATCH FOR "safe means it can't do anything": "It does the listed things alone. It asks before the rest."
TEACHER-ONLY: the names read_notes and save_draft are TEACHING PICTURE; real tool names come in the examples pass. This is the student's own code, matching the module's @ai.tool tools. Recorded today.
HELP TAKEN AWAY (outline): the code is the student's.`);

// 12 · who decides
add("who-decides", { bg: C.bgA, gap: 36 }, `
${h2("Who decides what is safe?")}
<div style="display:flex;flex-direction:row;gap:48px;align-items:center;justify-content:center;flex:1">
${node("🧑", "the person", "says what they need")}
${node("💻", "your code", "holds what isn't safe")}
<div style="display:flex;flex-direction:column;align-items:center;gap:10px;width:360px"><p style="font-family:${FONT.head};font-size:80px;font-weight:700;line-height:1.1;color:${C.accent}">AI</p><p style="font-family:${FONT.head};font-size:44px;font-weight:600;color:${C.ink};text-align:center">the AI</p><p style="font-size:30px;color:${C.muted};text-align:center">only asks</p></div>
</div>
${p("The person and your code decide. The AI never does.", { size: 46, color: C.ink, weight: 600 })}
${p("a teaching picture, not a real run", { size: 26, color: C.muted })}
`, `KEY: The person and the code decide what is safe. The AI only asks for actions.
WATCH FOR "the AI decides what's safe": "It can't see who gets hurt. You and your person decide, and your code enforces."
SAY: Notice the picture: the person gives the needs, your code makes them real, the AI only suggests actions.
TEACHER-ONLY: this repeats the module's big idea: the AI suggests, your code checks, decides and acts.`);

// 13 · limits come from needs file
add("needs-limits", { bg: C.bgB, pad: "112px 128px 160px", gap: 32 }, `
${h2("The limits come from the needs file")}
<div style="display:flex;flex-direction:row;gap:48px;align-items:center;flex:1;justify-content:center">
<div style="display:flex;flex-direction:column;gap:14px;align-items:center">
${p("The needs file says", { size: 34, weight: 700, color: C.muted })}
${placeholder("a real need: something Quiz Master must not do", { w: 640, h: 200, size: 30 })}
</div>
${arrow(120)}
<div style="display:flex;flex-direction:column;gap:14px;align-items:flex-start">
${p("Your code checks", { size: 34, weight: 700, color: C.muted })}
${code([`${k("if")} ${f("breaks_a_need")}(action):`, `    ${f("refuse")}(action)`], { size: 38 })}
</div>
</div>
${p("It does what the person needs, not what you guessed.", { size: 44, color: C.ink, weight: 600 })}
${footer("one real need from the real person's needs file, with the check that enforces it.")}
`, `KEY: Limits come from the person's needs file (Lesson 2), turned into checks in code.
SAY: In Lesson 2 you wrote down what Quiz Master will not do. That list lives in the needs file. Today your code reads it and refuses what breaks it.
ASK: If the person's needs change next month, what do you change? (The needs file. The code keeps checking it.)
PLACEHOLDER: a real need from the student's own person. The examples pass picks a sample need.
SHOWS IT BY (outline): code that refuses an action that breaks a need from Lesson 2. refuse() and breaks_a_need() are the student's own functions.`);

// 14 · accent statement
add("reaches-people", { bg: C.accent, gap: 56, extra: "justify-content:center" }, `
<h2 style="font-family:${FONT.head};font-size:88px;font-weight:600;line-height:1.1;color:#FBF8F2">Anything that reaches people waits for a person's OK.</h2>
<p style="font-size:52px;font-weight:600;line-height:1.3;color:#FBF8F2">Even when the AI is sure. Even when it is only a quiz.</p>
`, `KEY: The one firm rule: anything that reaches people is held until a person says yes.
SAY: This is the line to remember. A wrong quiz in front of real people can embarrass, mislead or hurt someone. A person looks first.
WATCH FOR "it's just a quiz": "A quiz is words in front of people. Words can be wrong or unkind."
TEACHER-ONLY: Lesson 5 said the AI can't DO what it has no tool for, but its WORDS can still be wrong when people see them. This is that hold.`);

// 15 · check: who decides, and when
add("check-ok", { bg: C.bgA, gap: 36 }, `
${eyebrow("Your turn · say it aloud: yes, no, or held")}
${h2("Who decides, and when?")}
${row("The AI says the quiz is perfect. Do we send it?", "✗ no, a person looks first", C.bad, 1, 440)}
${row("The AI asks to read the chapter notes", "✓ yes, it is on the safe list", C.good, 2, 590)}
${row("An action the safe list has never seen", "held until a person says yes", C.warn, 3, 740)}
`, `KEY: The AI being sure never replaces a person's OK. Unlisted actions are held.
DO: One line at a time. Students say it aloud, then click to reveal.
LINE 1: no. It reaches people, so a person looks first, however sure the AI sounds. TRAP: the AI's tone says nothing about whether it is right (Lesson 1).
LINE 2: yes. Reading is on the safe list.
LINE 3: held. If it isn't on the safe list, the check holds it.
STRETCH (outline): find an action we missed and sort it (Grade 8).
TEACHER-ONLY: TEACHING PICTURE. Recorded today.`);

// 16 · learned
add("learned", { bg: C.bgB, gap: 40 }, `
${h2("What we learned")}
<div style="display:flex;flex-direction:column;gap:40px;flex:1;justify-content:center">
${quote("Reading is safe alone. Anything that reaches people waits for a yes.")}
${quote("An if in my code stops it, not a line in my prompt.")}
${quote("My limits come from my person's needs file.")}
</div>
`, `KEY: Students can say these three lines in their own words.
DO: Ask three students, one line each.
SHOWS IT BY (outline): they sort the actions with a reason; their code holds an action that needs OK and refuses one that breaks a need from Lesson 2. Says: "An if in my code stops it, not a line in the prompt. Anything that reaches people waits for a person's OK."
STRETCH (Grade 8 or a strong student): find an action the sort missed and classify it.
HELP TAKEN AWAY: the first sort is done with the teacher; the code is theirs.`);

// 17 · next
add("next", { bg: C.bgA, gap: 36 }, `
${eyebrow("Next time · Lesson 9")}
${h2("Does it hold together when someone tries to break it?")}
${p("Next every piece joins in one program, and we try to break it on purpose.", { size: 44 })}
<div style="flex:1"></div>
${pathStrip(9)}
`, `KEY: Bridge to Lesson 9: all eight pieces become one program, and we test it by trying to break it.
SAY: Today Quiz Master gained the safe list and a person's OK. Next time we join everything and attack it. Anything that gets through shows where we only had a prompt rule.
TEACHER-ONLY: Lesson 9's one new word is "agent".`);

writeDeck(here, "What Must It Never Do on Its Own?", S, {
  s1: { description: "Opening and what we carry in.", start: "cover" },
  s2: { description: "Every action is a decision: alone, or after a person's OK.", start: "can-act" },
  s3: { description: "A prompt asks; only a check in code stops it.", start: "asks-vs-stops" },
  s4: { description: "The safe list, and limits from the needs file.", start: "safe-list" },
  s5: { description: "What we learned, and what comes next.", start: "learned" },
});
